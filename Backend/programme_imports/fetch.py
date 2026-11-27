"""Credential-free HTTP client with DNS-pinned connections and redirect/robots validation."""
import gzip
import hashlib
import http.client
import ipaddress
import re
import socket
import ssl
import threading
import tempfile
import time
from dataclasses import dataclass
from urllib.parse import parse_qsl, urljoin, urlsplit, urlunsplit
from urllib.robotparser import RobotFileParser

from django.conf import settings
from django.core.cache.backends.filebased import FileBasedCache

USER_AGENT = 'NextStepGuideProgrammeIndexer/1.0'
_lock = threading.Lock()
_last_request = {}
_cache_directory = None


def private_cache_directory():
    global _cache_directory
    with _lock:
        if _cache_directory is None:
            # Atomic, private, per-process directory. Avoid sharing Windows ACLs across worker identities.
            _cache_directory = tempfile.TemporaryDirectory(prefix='nextstepguide-programmes-')
        return _cache_directory.name


class FetchError(Exception):
    """Only fixed, credential-free reason codes may leave this module."""


def validated_url(url):
    if not isinstance(url, str) or len(url) > 1500 or re.search(r'[\x00-\x20\\]', url):
        raise FetchError('invalid_source_url')
    try:
        parsed = urlsplit(url)
        host = (parsed.hostname or '').encode('idna').decode('ascii').lower().rstrip('.')
        port = parsed.port
    except (ValueError, UnicodeError):
        raise FetchError('invalid_source_url') from None
    if parsed.scheme not in ('http', 'https') or not host or parsed.username is not None or parsed.password is not None:
        raise FetchError('unsafe_url_or_embedded_credentials')
    if port not in (None, 443 if parsed.scheme == 'https' else 80):
        raise FetchError('nonstandard_port_blocked')
    if '.' not in host or host.endswith(('.local', '.localhost', '.internal', '.test', '.invalid')):
        raise FetchError('internal_hostname_blocked')
    try:
        ipaddress.ip_address(host)
    except ValueError:
        pass
    else:
        raise FetchError('ip_literal_blocked')
    for key, _ in parse_qsl(parsed.query):
        if re.search(r'token|secret|password|api.?key|credential|signature|session|authorization|access.?key|(?:^|[_-])auth(?:$|[_-])', key, re.I):
            raise FetchError('credential_query_blocked')
    if any(re.search(r'%0[ad]|%00', value, re.I) for value in (parsed.path, parsed.query, host)):
        raise FetchError('invalid_source_url')
    return urlunsplit((parsed.scheme, host, parsed.path or '/', parsed.query, ''))


def host_allowed(url, allowed_hosts):
    host = urlsplit(validated_url(url)).hostname
    return any(host == item or host.endswith('.' + item) for item in allowed_hosts)


def public_addresses(host, port):
    try:
        values = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    except OSError:
        raise FetchError('dns_lookup_failed') from None
    if not values:
        raise FetchError('dns_lookup_failed')
    for family, _, _, _, address in values:
        ip = ipaddress.ip_address(address[0].split('%')[0])
        if not ip.is_global or ip.is_multicast or (getattr(ip, 'ipv4_mapped', None) and not ip.ipv4_mapped.is_global):
            raise FetchError('private_or_reserved_address_blocked')
    return values


class PinnedConnection(http.client.HTTPConnection):
    def __init__(self, host, port, addresses, secure, timeout):
        super().__init__(host, port, timeout=timeout)
        self.addresses, self.secure = addresses, secure

    def connect(self):
        last_error = None
        for family, socktype, protocol, _, address in self.addresses:
            connection = socket.socket(family, socktype, protocol)
            connection.settimeout(self.timeout)
            try:
                connection.connect(address)  # Never resolve the hostname a second time (DNS rebinding).
                if self.secure:
                    connection = ssl.create_default_context().wrap_socket(connection, server_hostname=self.host)
                self.sock = connection
                return
            except OSError as error:
                connection.close()
                last_error = error
        raise last_error or OSError()


@dataclass
class Document:
    url: str
    body: bytes
    content_type: str
    status: int = 200


class SafeFetcher:
    def __init__(self, allowed_hosts, refresh=False, timeout=10, delay=0.75):
        self.allowed_hosts = {h.lower().rstrip('.') for h in allowed_hosts}
        self.refresh, self.timeout, self.delay = refresh, timeout, delay
        self.robots = {}
        self.cache = FileBasedCache(private_cache_directory(), {'TIMEOUT': 21600, 'OPTIONS': {'MAX_ENTRIES': 5000}})

    def throttle(self, host, delay=None):
        delay = max(self.delay, delay or 0)
        with _lock:
            now = time.monotonic()
            target = max(now, _last_request.get(host, 0) + delay)
            _last_request[host] = target
        if target > now:
            time.sleep(target - now)

    def _raw(self, url, max_bytes=12 * 1024 * 1024, check_redirect_robots=False):
        url = validated_url(url)
        for _ in range(5):
            if not host_allowed(url, self.allowed_hosts):
                raise FetchError('redirect_or_host_not_approved')
            parts = urlsplit(url)
            host, port = parts.hostname, (443 if parts.scheme == 'https' else 80)
            if self.cache.get('rate-limit-' + host, 0) > time.time():
                raise FetchError('source_rate_limited_retry_later')
            addresses = public_addresses(host, port)
            self.throttle(host)
            connection = PinnedConnection(host, port, addresses, parts.scheme == 'https', self.timeout)
            try:
                # Fixed headers only: no environment proxies, cookies, Authorization or application credentials.
                connection.request('GET', urlunsplit(('', '', parts.path or '/', parts.query, '')), headers={
                    'User-Agent': USER_AGENT, 'Accept': 'text/html,application/pdf,text/plain,application/xml',
                    'Accept-Encoding': 'identity', 'Connection': 'close',
                })
                response = connection.getresponse()
                if response.status in (301, 302, 303, 307, 308):
                    target = response.getheader('Location', '')
                    if not target:
                        raise FetchError('invalid_redirect')
                    url = validated_url(urljoin(url, target))
                    if check_redirect_robots:
                        if not host_allowed(url, self.allowed_hosts):
                            raise FetchError('redirect_or_host_not_approved')
                        self.allowed_by_robots(url)
                    continue
                if response.status in (401, 403):
                    raise FetchError('source_access_restricted')
                if response.status == 429:
                    retry = response.getheader('Retry-After', '3600')
                    delay = int(retry) if str(retry).isdigit() else 3600
                    delay = max(60, min(delay, 86400))
                    self.cache.set('rate-limit-' + host, time.time() + delay, delay)
                    raise FetchError('source_rate_limited_retry_later')
                if response.status != 200:
                    raise FetchError(f'http_{response.status}')
                length = response.getheader('Content-Length')
                if length and int(length) > max_bytes:
                    raise FetchError('document_size_limit')
                chunks, size, deadline = [], 0, time.monotonic() + self.timeout * 2
                while True:
                    if time.monotonic() > deadline:
                        raise FetchError('response_time_limit')
                    chunk = response.read1(min(65536, max_bytes + 1 - size))
                    if not chunk:
                        break
                    size += len(chunk)
                    if size > max_bytes:
                        raise FetchError('document_size_limit')
                    chunks.append(chunk)
                body = b''.join(chunks)
                encoding = response.getheader('Content-Encoding', '').lower()
                if encoding:
                    # Do not decompress unbounded attacker-controlled content.
                    raise FetchError('unsupported_content_encoding')
                return Document(url, body, response.getheader('Content-Type', '').lower())
            except FetchError:
                raise
            except (OSError, ValueError, http.client.HTTPException):
                raise FetchError('connection_tls_or_response_failed') from None
            finally:
                connection.close()
        raise FetchError('redirect_limit')

    def allowed_by_robots(self, url):
        parts = urlsplit(url)
        origin = f'{parts.scheme}://{parts.netloc}'
        if origin not in self.robots:
            key = 'robots-' + hashlib.sha256(origin.encode()).hexdigest()
            text = None if self.refresh else self.cache.get(key)
            if text == '__restricted__':
                raise FetchError('robots_unavailable_or_restricted')
            if text is None:
                try:
                    text = self._raw(origin + '/robots.txt', max_bytes=256000).body.decode('utf-8', 'replace')
                except FetchError as error:
                    if str(error) in ('http_404', 'http_410'):
                        text = ''
                    else:
                        self.cache.set(key, '__restricted__', 600)
                        raise FetchError('robots_unavailable_or_restricted') from None
                self.cache.set(key, text, 3600)
            robot = RobotFileParser()
            robot.parse(text.splitlines())
            self.robots[origin] = robot
        robot = self.robots[origin]
        delay = robot.crawl_delay(USER_AGENT) or robot.crawl_delay('*') or 0
        rate = robot.request_rate(USER_AGENT) or robot.request_rate('*')
        if rate and rate.requests:
            delay = max(delay, rate.seconds / rate.requests)
        if delay > 20:
            raise FetchError('robots_crawl_delay_requires_review')
        if not robot.can_fetch(USER_AGENT, url):
            raise FetchError('robots_disallowed')
        if delay:
            self.throttle(parts.hostname, delay)

    def fetch(self, url):
        url = validated_url(url)
        if not host_allowed(url, self.allowed_hosts):
            raise FetchError('host_not_approved')
        self.allowed_by_robots(url)
        key = 'document-' + hashlib.sha256(url.encode()).hexdigest()
        cached = None if self.refresh else self.cache.get(key)
        if cached:
            return cached
        for attempt in range(2):
            try:
                document = self._raw(url, check_redirect_robots=True)
                # Also check the final redirect target's robots rules.
                self.allowed_by_robots(document.url)
                self.cache.set(key, document)
                return document
            except FetchError as error:
                if attempt == 0 and str(error) in ('http_500', 'http_502', 'http_503', 'http_504', 'connection_tls_or_response_failed'):
                    time.sleep(1)
                    continue
                raise
