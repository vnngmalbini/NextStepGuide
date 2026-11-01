"""
Checks each scholarship's official links and pages, and FLAGS anything that
needs a human to re-verify. It never edits a listing's dates, eligibility,
benefits, or links, a changed or unreachable official page is a reason to
look again, not evidence of what the new facts are.

For every scholarship it:
- requests application_url, official_website, and source_url (public http/
  https addresses only, respecting robots.txt, 15 s timeout, 2 MB cap);
- records link_status: ok / broken (404/410) / unreachable (timeout, 5xx,
  connection error) / blocked (401/403/429 or robots.txt disallows);
- flags needs_review when a link is broken, or unreachable on two checks in
  a row (one failure is often temporary), or when the official source
  page's text has changed since the last check (possible new deadline or
  eligibility).

Intended to run on a schedule (e.g. daily) once NextStepGuide has one; there is no
scheduler in this project yet, so run it manually or via the host's cron.

Run with: python manage.py check_scholarship_sources [--id <uuid>] [--dry-run]
"""

import hashlib
import ipaddress
import re
import socket
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser

import requests
from django.core.management.base import BaseCommand
from django.utils import timezone

from careers.models import Scholarship

USER_AGENT = 'NextStepGuide-ScholarshipChecker/1.0 (official-link verification for a student scholarship directory)'
TIMEOUT_SECONDS = 15
MAX_BYTES = 2 * 1024 * 1024
MAX_REDIRECTS = 5

OK, BROKEN, UNREACHABLE, BLOCKED = 'ok', 'broken', 'unreachable', 'blocked'


class UnsafeURL(Exception):
    pass


def _assert_public_http_url(url):
    parts = urlsplit(url)
    if parts.scheme not in ('http', 'https') or not parts.hostname:
        raise UnsafeURL(f'not an http(s) URL: {url}')
    try:
        infos = socket.getaddrinfo(parts.hostname, parts.port or (443 if parts.scheme == 'https' else 80))
    except socket.gaierror as exc:
        raise UnsafeURL(f'cannot resolve {parts.hostname}') from exc
    for info in infos:
        if not ipaddress.ip_address(info[4][0]).is_global:
            raise UnsafeURL(f'{parts.hostname} resolves to a non-public address')


def _get(url):
    """GET with redirects followed manually so every hop is re-checked
    against the public-address rule. Returns (status_code, text or None)."""
    for _ in range(MAX_REDIRECTS + 1):
        _assert_public_http_url(url)
        response = requests.get(
            url, headers={'User-Agent': USER_AGENT}, timeout=TIMEOUT_SECONDS, allow_redirects=False, stream=True
        )
        if response.is_redirect or response.status_code in (301, 302, 303, 307, 308):
            location = response.headers.get('Location')
            response.close()
            if not location:
                return response.status_code, None
            url = urljoin(url, location)
            continue
        body = b''
        for chunk in response.iter_content(chunk_size=65536):
            body += chunk
            if len(body) > MAX_BYTES:
                break
        response.close()
        return response.status_code, body.decode(response.encoding or 'utf-8', errors='replace')
    return 310, None  # too many redirects


_robots_cache = {}


def _robots_allows(url):
    parts = urlsplit(url)
    origin = f'{parts.scheme}://{parts.netloc}'
    if origin not in _robots_cache:
        parser = RobotFileParser()
        try:
            status, text = _get(f'{origin}/robots.txt')
            parser.parse(text.splitlines() if status == 200 and text else [])
        except (requests.RequestException, UnsafeURL):
            parser.parse([])  # no readable robots.txt → no restrictions declared
        _robots_cache[origin] = parser
    return _robots_cache[origin].can_fetch(USER_AGENT, url)


def _page_fingerprint(html):
    text = re.sub(r'(?is)<(script|style|noscript)[^>]*>.*?</\1>', ' ', html)
    text = re.sub(r'(?s)<[^>]+>', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip().lower()
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def check_url(url):
    """Returns (link_status, page_text_or_None, detail)."""
    try:
        if not _robots_allows(url):
            return BLOCKED, None, 'robots.txt disallows automated checks'
        status, text = _get(url)
    except UnsafeURL as exc:
        return BLOCKED, None, str(exc)
    except requests.RequestException as exc:
        return UNREACHABLE, None, exc.__class__.__name__
    if status in (404, 410):
        return BROKEN, None, f'HTTP {status}'
    if status in (401, 403, 429):
        return BLOCKED, None, f'HTTP {status}'
    if status >= 300:
        return UNREACHABLE, None, f'HTTP {status}'
    return OK, text, f'HTTP {status}'


class Command(BaseCommand):
    help = 'Checks scholarship official links/pages and flags listings that need re-verification (never edits facts).'

    def add_arguments(self, parser):
        parser.add_argument('--id', help='Only check one scholarship (UUID).')
        parser.add_argument('--dry-run', action='store_true', help='Report findings without saving anything.')

    def handle(self, *args, **options):
        queryset = Scholarship.objects.all().order_by('title')
        if options['id']:
            queryset = queryset.filter(id=options['id'])
        today = timezone.localdate().isoformat()
        flagged = 0

        for scholarship in queryset:
            urls = []
            for url in (scholarship.application_url, scholarship.official_website, scholarship.source_url):
                if url and url not in urls:
                    urls.append(url)
            if not urls:
                continue

            results = {url: check_url(url) for url in urls}
            statuses = [r[0] for r in results.values()]
            if BROKEN in statuses:
                overall = BROKEN
            elif UNREACHABLE in statuses:
                overall = UNREACHABLE
            elif all(s == BLOCKED for s in statuses):
                overall = BLOCKED
            else:
                overall = OK

            notes = []
            for url, (status, _, detail) in results.items():
                if status == BROKEN:
                    notes.append(f'{today}: official link broken ({detail}): {url}')
                elif status == UNREACHABLE and scholarship.link_status == UNREACHABLE:
                    notes.append(f'{today}: official link unreachable on two checks in a row ({detail}): {url}')

            # Change detection on the page the listing's facts came from.
            fingerprint_url = scholarship.source_url or scholarship.official_website
            new_hash = scholarship.source_content_hash
            if fingerprint_url in results and results[fingerprint_url][0] == OK and results[fingerprint_url][1]:
                new_hash = _page_fingerprint(results[fingerprint_url][1])
                if scholarship.source_content_hash and new_hash != scholarship.source_content_hash:
                    notes.append(
                        f'{today}: the official source page changed since the last check, re-check the '
                        'deadline, eligibility, and benefits.'
                    )

            summary = ', '.join(statuses)
            self.stdout.write(f'{scholarship.title}: {overall} [{summary}]' + (', FLAGGED' if notes else ''))

            if options['dry_run']:
                continue
            scholarship.link_status = overall
            scholarship.link_checked_at = timezone.now()
            scholarship.source_content_hash = new_hash
            update_fields = ['link_status', 'link_checked_at', 'source_content_hash']
            if notes:
                flagged += 1
                scholarship.needs_review = True
                scholarship.review_note = '\n'.join(filter(None, [scholarship.review_note, *notes]))
                update_fields += ['needs_review', 'review_note']
            scholarship.save(update_fields=update_fields)

        self.stdout.write(f'Done. {flagged} listing(s) flagged for review.' + (' (dry run, nothing saved)' if options['dry_run'] else ''))
