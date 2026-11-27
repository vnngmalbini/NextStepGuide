"""Optional browser rendering. Every browser request is fulfilled by the credential-free safe fetcher."""
import os
from .fetch import FetchError, Document, host_allowed


def render_official(fetcher, document):
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        raise FetchError('browser_rendering_not_installed') from None
    allowed_env = {key: value for key, value in os.environ.items() if key.upper() in {'PATH', 'SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP', 'HOME', 'USERPROFILE', 'LOCALAPPDATA'}}
    try:
        with sync_playwright() as runtime:
            browser = runtime.chromium.launch(headless=True, env=allowed_env, chromium_sandbox=True)
            context = browser.new_context(service_workers='block', accept_downloads=False)
            count = 0
            def intercept(route):
                nonlocal count
                count += 1
                request = route.request
                if count > 50 or request.method != 'GET' or not host_allowed(request.url, fetcher.allowed_hosts):
                    route.abort()
                    return
                try:
                    resource = document if request.url.rstrip('/') == document.url.rstrip('/') else fetcher.fetch(request.url)
                    route.fulfill(status=200, body=resource.body, content_type=resource.content_type.split(';')[0] or 'text/html')
                except FetchError:
                    route.abort()
            context.route('**/*', intercept)
            context.route_web_socket('**/*', lambda route: route.close())
            page = context.new_page()
            page.goto(document.url, wait_until='domcontentloaded', timeout=25000)
            page.wait_for_timeout(1500)
            html = page.content().encode('utf-8')
            browser.close()
            if len(html) > 3 * 1024 * 1024:
                raise FetchError('rendered_html_size_limit')
            return Document(document.url, html, 'text/html')
    except FetchError:
        raise
    except Exception:
        raise FetchError('browser_rendering_failed_or_browser_unavailable') from None
