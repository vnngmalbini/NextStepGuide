# Programme import implementation and initial run

Implemented in the existing Django/DRF, PostgreSQL and React/Vite application. The configured database received the migrations and initial import writes. Production code deployment and production worker provisioning were not performed.

## Initial run outcome

Run: `b0f2ca12-1af0-4e69-b5f3-26c4aa996899`.

| Institution status | Count |
| --- | ---: |
| Accounted for / attempted | 792 |
| Completed without outstanding coverage or review issues | 0 |
| Partially completed | 9 |
| Awaiting review | 778 |
| Failed | 5 |
| Pending or processing at report time | 0 |

An attempted institution is not a successful programme import. Coverage remains incomplete for every institution; the system records the reasons and supports correction, retry and continuation.

| Data result | Count |
| --- | ---: |
| Original manually maintained programme records preserved | 395 |
| New automatically imported programmes currently published | 221 |
| Existing programmes linked or enriched by the importer | 54 |
| Published offerings with source URLs and checked dates | 281 |
| Total public programme records | 616 |
| Incorrect programme-to-institution links | 0 |
| Unresolved candidate storage failures | 0 |
| Duplicate current imported programme or offering identities | 0 |

The latest job counters report 130 creation operations, 49 updates, 117 unchanged candidates, 988 flags, 7 failed requests and zero failed candidate writes. These are operation/review counters, not distinct programme totals. Focused technical revalidation reset some job counters; attempt history remains available. Use the distinct database counts above for the actual published result.

During validation, 81 earlier automatic candidates were removed from the public catalogue after stricter title checks, with full recovery snapshots retained in review issues. These were corrective repairs to newly generated candidates. None of the 395 original manual records was removed. Ordinary imports never delete programmes when sources fail or omit them.

## Specific blockers

* **775 institutions:** no verified official website was available, and public search discovery requests were unavailable/restricted. Their records await administrator-confirmed URLs or an accessible discovery source. No replacement domains were guessed. The machine-readable report identifies every institution.
* **Four sources failed closed because robots rules were unavailable or restrictive:** Kwame Nkrumah University of Science and Technology; Korle Bu Nursing and Midwifery Training College; Ho Nurses' Training College; Ghana Institute of Management and Public Administration.
* **University of Mines and Technology:** source access restricted. Existing programme data remains available.
* **Three institutions need more focused programme sources, layout support or permitted browser rendering:** Ashesi University; Catholic University of Ghana; Accra College of Education. Their official-site scans produced no confidently classified new programme candidates.
* **Nine institutions have resumable crawl queues or outstanding source reviews:** Academic City University; Accra Technical University; Wesley College of Education; University for Development Studies; University of Cape Coast; University of Ghana; University of Education, Winneba; Kumasi Technical University; University of Professional Studies. The initial bounded batches are not exhaustive scans.
* Some relevant links use additional hosts requiring explicit approval. JavaScript rendering is optional and disabled by default; Playwright/Chromium is not installed in this environment. Scanned PDFs require OCR/editorial review. No missing qualification, cutoff, year or requirement was fabricated.

## Delivered controls and behavior

* Administrator dashboard: `/dashboard/admin/programme-imports`. Queue all current database institutions, refresh one institution, retry failures, resume partial work, inspect attempts/pages/issues, correct official sources, approve additional hosts, and enable optional schedules.
* Durable database jobs, per-institution leases, bounded threaded batches, saved crawl queues and candidate offsets. Completed jobs are not restarted during ordinary continuation.
* Existing manual fields and later editorial edits are preserved. Source-owned values update only under the ownership rules; conflicts are retained for review. Different campuses, modes and entry routes use separate offerings. Database identities and institution locks prevent repeat-import duplicates.
* Public `/institutions` directory uses server pagination, search and filters. Every database institution was reached across **33 real API pages**. All published imports were also reached across **26 public programme-directory API pages**. Public `/programmes`, institution detail pages, programme detail pages and search use published imports and existing manual records.
* Source credentials are never forwarded. Fetching validates public DNS addresses, pins connections, revalidates redirects and robots permissions, blocks private networks and embedded credentials, rate-limits requests, bounds response sizes, caches privately and limits retries. PDF parsing uses an isolated, time-limited process without the server credential environment.
* The Windows development background worker was started with `artifacts/start-programme-worker.ps1`. It is a local process; it is not a production service or reboot supervisor. Schedules remain administrator-controlled.

## Validation

The backend suite passed 60 tests, followed by focused security/extraction and search checks after the final small changes. Checks cover qualification inference, minimum versus competitive aggregates, mode/campus identities, repeat imports, manual edits, source failures, interrupted jobs, admin permissions, safe URLs/redirects and directory pagination. Frontend production build passed. Lint completed with existing warnings. Django reported no pending model migrations.

The final verification JSON records the complete institution list, status reasons, actual public directory coverage, published programme directory coverage and duplicate identity checks. This verifies routing/data integration, not a claim that every university's programme catalogue has been completely extracted.

## Credential finding requiring replacement

A pre-existing exposed **`SECRET_KEY`** was found in `Backend/config/settings.py` and tracked `Backend/config/__pycache__/settings.cpython-313.pyc`. The hard-coded source fallback was replaced and the exposed bytecode copy removed; any regenerated bytecode uses the corrected source. The audit checks tracked files and generated frontend bundles without printing secret values. The latest audit reports no current findings.

**Replace the server `SECRET_KEY` in the hosting secret manager/environment and review signed sessions/tokens.** The environment key was not silently rotated, and historical Git exposure is not made safe by removing the current source copies. No secret values are included in this report. Production deployment and secret-manager access are still required to finish those hosting actions.

## Supporting files

* `artifacts/programme-import-final-verification.json`: final database, directory and per-institution results.
* `artifacts/initial-programme-import.json`: initial run and per-institution counters/reasons.
* `artifacts/import-credential-audit.json`: credential scan, names/locations only.
* `Backend/programme_imports/README.md`: operation, security, optional rendering and production worker instructions.
