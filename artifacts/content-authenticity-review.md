# Content authenticity review

Reviewed on 15 November 2026. This is a source and presentation audit, not certification that every fact is correct.

## Changes implemented

- Removed blanket admissions verification and accreditation claims from institution listings.
- Added explicit cut-off source fields and labelled 166 matching UG/UCC records as transcriptions from supplied PDFs. A referenced publisher URL is not presented as independent verification.
- Withheld 22 stored cut-off figures without recorded sources from public API responses, including nested course lists. Values remain available to administrators for review.
- Changed admission wording from required/latest to reported and the applicable published year/category. Missing years remain unknown.
- Removed inherited subject requirements from UG/UCC imports when the supplied documents do not support them.
- Added source notes to admissions pages and source-review labels to scholarship cards and detail pages. Seven scholarship records with incomplete evidence are flagged for review and not marked verified.
- Added validation so a changed cut-off or academic year does not silently inherit its old source. Scholarship verification requires a named source, URL, and review date.
- Removed unsupported Help Centre encryption/expert-review claims, an invented scholarship-fund example, unsubstantiated About-page impact counts, and broad sponsorship confidentiality promises.
- Identified AI as AI, disclosed external AI processing, and strengthened prompts against fabricated funding, contacts, requirements, or outcome guarantees.
- Changed donation confirmation to require a successful server verification response before showing payment received.
- Added a public Sources & information standards page and a correction-reporting link.

## Inventory

The database contains 269 courses, 792 institutions, 18 scholarships, one opportunity, and two stories. Of the course records, 166 have matching supplied-document evidence; 103 have no recorded cut-off evidence, including records without a cut-off. Twenty-two of those have a stored cut-off that is withheld publicly pending review.

UG's supplied document does not state an academic year. UCC's document states 2026/2027 and AWAITING (2025). The KNUST guide's cut-offs are historical 2024/2025 data. No current-year verification date has been fabricated.

## Primary sources consulted

- University of Ghana: https://admissions.ug.edu.gh/undergraduate/cut-off
- University of Cape Coast: https://admissions.ucc.edu.gh/catalogue/programme/cut-off-points

The UG page publishes the same categories and unexplained bracket notation. The UCC page identifies 103 programs and 2026/2027; its interactive table was not fully available through text extraction. Neither visit justifies a claim that every platform record has been verified.

## Remaining editorial work

- Review the 22 withheld cut-offs against dated publisher documents before restoring public figures.
- Resolve the seven scholarship evidence gaps in the JSON inventory.
- Independently check institution accreditation, program descriptions/durations, full subject requirements, fees, career earnings and certification claims, and mentor credentials.
- Verify story identities, consent evidence, narratives, outcomes, and photo provenance. Consent status alone does not prove authenticity.
- Review all remaining learning resources, contact details, opportunity availability, partnership claims, and public copy against dated primary sources.

Do not replace this review with a blanket "all information verified" claim. Unknown information must remain unknown until evidence is available.

## Validation

Production frontend build and lint completed (existing unrelated lint warnings remain). Backend admissions-source, scholarship, donation, and Help Centre tests passed. Database migration applied; schema checks reported no missing migrations. The JSON inventory is reproducible with `python manage.py audit_content_sources --output <path>`; use `--record-document-sources` only when applying matching document provenance and incomplete scholarship review flags.
