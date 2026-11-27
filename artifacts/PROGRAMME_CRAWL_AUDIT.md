# Saved-crawl programme audit

This audit reads institution records from the application's configured database and compares them with `/root/temp_serv/data` on the SSH server. It does not insert, update, publish, or delete database records.

## Outputs

- `institutions-crawl-input.json`: institution IDs, names, types, source URLs, and regions from the database.
- `existing-programmes.json`: existing programme IDs, institution IDs, and titles for comparison.
- `institution-crawl-coverage.csv`: a row for every database institution, including unmatched records, domain matching evidence, pages scanned, extraction counts, and issues.
- `programme-candidates.csv`: extracted programme/offering candidates, original source URLs, conflicts, and review flags.
- `audit-programmes.json`: raw extraction results with saved-file paths and source URLs.
- `audit-programmes-reviewed.json`: extraction results with additional review flags and exact-title comparisons.
- `audit-statistics.json`: totals for the completed audit.
- `audit-errors.json`: page processing exceptions, if any.

## Method

The audit groups saved host folders by their `.edu.gh` domain, uses stored institution website/application URLs when available, and otherwise looks for institution names in saved homepage titles and headings. Homepage matches are discovery evidence and require identity review. A supplementary pass normalizes ampersands and the words and/of/for/the to find name variants.

It reads `.crawl_state.json` filename-to-URL maps, selects URLs containing programme/admission/academic/course/entry-requirement terms, excludes selected unrelated hosts and paths, and runs the project's existing deterministic `programme_imports.extract.extract_html` function. It skips files over 3 MB, missing mappings, and identical page bytes within each institution. It does not scan every HTML file or fetch missing live pages. Dates in crawl metadata are crawl dates, not admissions years.

Titles are grouped within each institution; campus, study mode, and entry route distinguish offering candidates. Conflicting extracted values are retained for review. Existing-title comparisons normalize punctuation and case only; an unmatched title is not proof that a programme is new. Existing programmes with different abbreviations or qualification formatting may still be duplicates.

## Interpretation

All results are candidates requiring review. Known issues include historical announcements, short courses, catalogue labels included in titles, qualification context crossing table rows, and unrelated related-programme links. Archive content is flagged. A small set of title-pattern warnings helps triage but does not detect every extraction error. No candidate should be automatically treated as a current accredited programme or a verified current cut-off.

Separate database institution records can match the same domain. Per-institution totals include those records; domain/title totals help expose this duplication but are still candidate counts. Unmatched institutions may have missing source URLs, name variants, or no representation in this crawl; zero candidates does not establish that an institution offers no programmes.

The SSH server contains the working audit files under `/root/temp_serv/programme-audit/`. The local scripts and bundle are audit artifacts, not changes to the production importer.
