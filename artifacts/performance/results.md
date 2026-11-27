# Loading performance implementation and verification

## Measured results

- Local SQLite fixture: 36 careers, 3 linked courses each.
- Original complete career list: 172,945 bytes and 3 queries.
- New Explore Careers card request, page 1: 6,560 bytes and 2 queries (count + select_related page query), 18 records. Payload reduction: 96.2%.
- Service-worker precache: 433 entries / 11,629.43 KiB before; 149 entries / 4,001.55 KiB after (65.6% less). Career media now loads on demand with stale-while-revalidate caching; the PDF worker is explicitly excluded. Unvisited catalogue images are no longer guaranteed offline.
- Detail endpoint and original list contract remain unchanged. Page 2 has no duplicates.
- API-client simulated latency: 150ms per network request. Cold request: 158-165ms; warm read: 0.02-0.10ms, zero additional requests.
- This is a controlled API benchmark, not a measured production LCP, CLS, mobile bandwidth test, or live database timing.

## Validation

- 46 Django tests passed: careers.tests_performance, careers.tests, helpcentre.
- Node API-client checks: simultaneous-request deduplication, explicit refresh, 60-second expiry, successful-mutation invalidation, account isolation, logout clearing, failure recovery, uncached private endpoints, request timeout.
- Frontend lint passed with existing warnings. Vite compiled successfully.
- Browser UI and throttled desktop/mobile verification were unavailable: browser host unavailable and previous native-browser approval timed out. No visual viewport verification is claimed.

## Behavior and scope

- Bounded in-memory catalogue cache: 100 entries, 60-second TTL, keyed by access token and complete URL. No persistent storage of API payloads. Successful JSON writes and multipart uploads clear it. Private/dashboard endpoints remain uncached. Explicit retry bypasses cached values.
- Cache-aware resource hook hydrates synchronously, rejects superseded responses, retains same-page data on failure. Previous-page records are kept only for explicitly opted-in pagination/filter lists.
- Explore Careers uses compact paginated responses; career/course/field detail, institutions, learning and book catalogues use the shared hook.
- Institution profile and courses render independently; book tabs load independently. Search and dashboard refreshes preserve successful content. Dashboard failures now reach error/retry UI instead of becoming empty success responses.
- Dashboard headings render before data, image skeleton backgrounds preserve frames, career-detail skeleton matches the photo banner, and motion is disabled for reduced-motion preferences.
- Assistant message rendering loads separately only when needed; pages and PDF reader were already lazy-loaded.
- Standard JSON requests and token refresh time out after 20 seconds; unreadable responses produce actionable errors. Anonymous GETs no longer send an unnecessary Content-Type header.

## Remaining bottlenecks

- Remote database connection latency was not benchmarked. Existing keepalive and prefetching were retained.
- Other legacy large-list APIs still return complete data because dropdowns and summaries depend on that contract; the compact paginated career endpoint is opt-in to avoid silently truncating those consumers.
- Dashboards still aggregate multiple endpoints and wait for their summary. A server-side aggregate endpoint would reduce their request count and allow correct totals without fetching full lists.
- Expired cache refreshes on the next read or explicit retry, rather than background polling. Other users' edits can remain visible for up to 60 seconds on a repeat read.
- Existing source images and regenerated WebP thumbnails retain full-image composition. Image bytes and actual page Core Web Vitals need a live throttled-browser run.
