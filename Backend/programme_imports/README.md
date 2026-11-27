# Automatic institution programme imports

This Django app uses existing `Institution` and `Course` records. A separate database worker fetches public official sources; HTTP import controls only enqueue work. No Redis, external scraping service, or AI API is required.

## Start

1. Install `Backend/requirements.txt` in the server virtual environment.
2. Apply `python manage.py migrate`.
3. Run `python manage.py programme_import_worker --loop --workers 4 --batch-size 4` under the host's process supervisor as a **separate server worker**. It uses the same server-side environment as Django. Do not pass credentials in command arguments.
4. Open `/dashboard/admin/programme-imports` with an administrator account. Use “Import programmes for all institutions”, a single-institution import, failed-source retry, or partial-run resume.

For a one-off CLI run: `python manage.py programme_import --max-pages 20`, followed by `python manage.py programme_import_worker --run RUN_ID`. Export history with `python manage.py programme_import --report-run RUN_ID --output PATH`.

Only a configured server worker can run queued or scheduled jobs. The admin dashboard reports its recent heartbeat. Schedules are disabled by default and can be enabled/disabled by administrators; a null institution means all current database institutions. New institutions are included in the next all-institution run.

## Coverage and review

An all-institution run snapshots **the entire database queryset**, not the first API page. Every institution has a persistent pending, processing, completed, partially completed, failed, or awaiting-review job. “Completed” means the configured discoverable source queue finished without reported failures or conflicts; it is not a certification that every fact or programme on the internet has been verified.

Existing website URLs are reused and checked against the institution's page identity. Existing publisher URLs and official application domains can suggest missing sites. Search results are candidates only: uncertain identity matches remain awaiting review. Administrators can correct the website, approve additional institution hosts, and add specific faculty, admissions, programme-detail, or official PDF seed URLs. A domain without reliable supporting identity is not guessed.

The crawler follows relevant navigation, faculty, department and detail links, plus sitemaps. It respects approved domain boundaries and robots rules. Page, queue, size and time limits can produce a partially completed run; resume preserves the queue and candidate offsets. Missing sites, unavailable search, blocks, cross-domain links, scanned PDFs, conflicts, and unrecognised pages appear in job history rather than being silently skipped.

Programme qualifications are inferred from literal page text or an explicit qualification heading, never the URL. The extractor favours precision: unfamiliar layouts need a focused source or review. Source-wide general eligibility is not copied into every programme without clear scope. Unknown values remain empty in the database and show “Not published” in offering details. Competitive cut-offs and minimum aggregates have separate fields. Unknown admission years and top-up durations remain unknown.

## Data preservation

`ProgrammeRecord` identifies a qualification and programme within an existing institution. `ProgrammeOffering` records campus, mode, entry route, duration, subjects, specialisations, minimum aggregate, competitive cut-off, admission year, sources and checked date. Explicit campuses, study modes and top-up routes remain separate offerings.

The importer records the last values it wrote. It updates a field only if it remains source-managed or is empty. Existing manual values, and edits made after an import, are preserved and conflicting proposed values are queued for review. Different source URLs with conflicting values are also flagged. A source omission never blanks a field; a failed or incomplete scan never deletes a course or offering. Existing manual offerings encoded in older course titles are not destructively merged. Ambiguous existing duplicates need editorial review.

Changing an official source URL, seed list, or approved host list invalidates the old crawl queue on the next retry. Ordinary interruption recovery retains candidate offsets and finished institutions. Bare programme names are accepted only in narrowly scoped lists/tables with an explicit qualification; uncertain prose and staff biographies are withheld. Administrators can also withhold an automatic record in Django admin; an editorial publication hold is preserved by future imports.

During the initial implementation run, 81 earlier automatic candidates were archived after stricter title validation, with complete recovery snapshots in review issues. These were corrective removals of newly generated candidates, not removals due to a programme disappearing from a source. All 395 original manual programme records were retained. The normal import path never deletes programmes.

Database uniqueness and per-institution transaction locks prevent repeated page scans, retrying a run and concurrent workers from creating the same imported programme or offering twice. Workers lease jobs; expired jobs are reclaimable without restarting completed institutions. Each attempt is retained in history.

## Fetching and security

Fetches send only fixed public request headers. They never forward Django tokens, cookies, database credentials, environment secrets, proxy credentials, or administrator browser state. Sources must be HTTP(S), have no embedded credentials or secret query parameters, and use standard ports. Private, loopback, link-local, reserved and IPv4-mapped private addresses are blocked, including mixed DNS responses. Connections use the already-validated resolved address with TLS hostname verification, preventing a second DNS resolution from bypassing validation. Every redirect is revalidated, restricted to approved institution hosts, and checked against robots before its document is fetched.

Responses are bounded, rate-limited per host, cached in an atomically created private worker temporary directory, and retried at most once for transient failures. Source pages are parsed deterministically as untrusted data. No source instructions are executed or sent to an AI provider. Exceptions use fixed reason codes; response bodies and credential-bearing exception strings are not logged.

Official PDFs run in a separate time-limited parser process with a credential-free environment; POSIX workers also apply CPU/address-space limits. Scanned or encrypted PDFs require review rather than invented OCR results. Production hosts should apply their normal container/worker memory limits, particularly on Windows where POSIX resource limits are unavailable.

Optional JavaScript rendering is disabled by default. On a suitable server install `requirements-import-rendering.txt`, install Playwright Chromium, and set server-only `PROGRAMME_IMPORT_BROWSER_ENABLED=True`. It is attempted only on pages detected as needing rendering. The browser has no account credentials, blocks service workers/websockets, and every request is fulfilled through the same public safe fetcher and source restrictions. Browser unavailability is an explicit failure/review reason. No frontend environment variable enables secret access.

## Public pages

`/institutions?view=directory` is consumed by the paginated public institution page; existing API dropdown callers retain the unpaginated lookup response. `/programmes` uses the paginated course-directory API, with search and qualification, level, campus and mode filters. Existing institution pages and course pages show imported offerings, source URLs and checked dates. Public site search includes programmes and institutions. Import-only metadata, conflicts, source controls and queue details require administrator permissions.

## Validation and credential audits

Run `python manage.py test programme_imports careers.tests careers.tests_content_sources careers.tests_performance` and the frontend build/lint. Security tests cover private-address blocking, redirect validation, credential-free headers, robots restrictions, content-based qualifications, thresholds, manual edits, duplicates, leases, failures, admin permissions and directory pagination.

Run `python artifacts/check_import_credentials.py` from the repository root after generating frontend bundles. It checks tracked files and frontend source/public/bundles against current server secret values **in memory** and reports only variable names and paths. Review `artifacts/import-credential-audit.json`. A pre-existing exposed Django `SECRET_KEY` was removed from tracked settings and compiled bytecode during implementation. **Replace the server's `SECRET_KEY` in its secret manager/environment and review existing signed sessions/tokens.** The existing environment was not silently rotated. Removing source copies does not invalidate historical exposure or remove the key from Git history.

No production website deployment or production worker provisioning is implied by applying database migrations or running a local worker. Deploy the code and configure the separate worker on the intended host.

For this Windows development environment, `artifacts/start-programme-worker.ps1` starts the local worker in a hidden process and avoids starting another copy for the same virtual environment. Its ignored log files are under `Backend/`. This helper is not a production supervisor; reboot recovery and production service configuration remain hosting tasks.
