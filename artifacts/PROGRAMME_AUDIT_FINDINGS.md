# Institution programme crawl findings

Audit date: 17 November 2026. Database access was read-only. No programme, institution, or publication records were changed.

## Coverage

| Measure | Result |
| --- | ---: |
| Database institutions checked | 792 |
| Existing database programmes fetched for comparison | 616 |
| Institution records matched to crawl domains | 45 |
| Distinct matched domain groups | 39 |
| Institution records with extracted programme candidates | 41 |
| Institution records without a match | 747 |
| Pages scanned, including repeated scans for duplicate institution records | 17,467 |
| Distinct candidate titles per institution, summed | 5,087 |
| Candidate titles deduplicated by domain group and normalized title | 4,644 |
| Offering candidates, including campus/mode/entry-route variations | 5,699 |
| Distinct institution/title pairs matching existing database titles | 333 |
| Offering candidates with conflicting extracted fields | 524 |
| Page processing exceptions | 0 |

These are raw extraction counts, not validated programme counts. Exact existing-title matches normalize punctuation and case; other title variants can still represent existing programmes. Subtracting exact matches does not produce a reliable count of new programmes.

All 45 matched records are universities or technical universities. This crawl does not currently provide confirmed matches for the database's 538 schools, 114 colleges of education, or 31 nursing colleges. Among 109 university/technical-university records, 64 remain unmatched. Missing matches are a mixture of absent crawl coverage, missing source URLs, and name/branding differences; they do not establish that an institution has no programmes.

## Examples worth reviewing

| Institution | Programme candidate | Saved original source URL |
| --- | --- | --- |
| University of Health and Allied Sciences | MPhil Midwifery | https://sonam.uhas.edu.gh/admission/postgraduate/mphil-midwifery/mphil-midwifery |
| University of Health and Allied Sciences | MPhil Nursing Studies | https://sonam.uhas.edu.gh/admission/postgraduate/mphil-nursing-studies/mphil-nursing-studies |
| University of Health and Allied Sciences | PhD Toxicology | https://sop.uhas.edu.gh/admission/postgraduate/entry-requirements/phd-toxicology/admission-requirements-phd-toxicology |
| University of Energy and Natural Resources | Diploma Geoinformation Science | https://sog.uenr.edu.gh/all-programs/ |
| University of Energy and Natural Resources | MSc Mining and Extractive Resource Policy Planning | https://smbe.uenr.edu.gh/our-programs/ |
| Ashesi University | BSc Biological Engineering | https://ashesi.edu.gh/new-biological-engineering-program/ |

These source URLs were recovered from the saved crawl. They were not freshly fetched or verified as current admissions offerings.

## Extraction problems found

- Qualification context can cross table rows: for example, a UCC candidate was labelled `BMus Religion and Human Values`. The title and award need checking against the table's actual columns.
- Catalogue labels can leak into titles, such as `Undergraduate` and dash placeholders.
- Calendar text appears as programme names, including Ashesi semester/year descriptions.
- Individual modules can be mistaken for programmes, such as `Foundation of Design & Entrepreneurship I`.
- Real programmes can be missed when a card names the programme without explicitly stating its qualification.
- Historical archive pages and past short-course announcements can describe genuine past offerings without proving current availability.
- Existing institution records include aliases/duplicates, including UPSA, Academic City, Presbyterian, Central, and SDD-UBIDS. Separate records inflate per-institution totals.
- Full-homepage name matching can identify an affiliate or referenced institution. Six supplementary matches require identity review; the GIJ/NAFTI shared domain is especially unsuitable as an automatic independent-institution assignment.

## Recommended next implementation

1. Resolve institution aliases and approve domain mappings. Prioritize unmatched tertiary institutions whose domains are already in the crawl, such as AAMUSTED/USTED and CK Tedam/CKT-UTAS.
2. Add a saved-crawl input adapter to the existing programme importer, preserving original URLs and content hashes.
3. Implement focused parsers for programme detail pages and table column layouts. Separate awards, programme titles, modules, modes, entry routes, and academic years. Use index/listing pages for discovery rather than automatically treating all linked titles as programme evidence.
4. Re-run extraction and compare programme identities with existing records, including qualification abbreviations and aliases.
5. Stage proposed additions/updates for review using the existing import review models. Preserve manually maintained data and publish only reviewed records through the existing institution API.

The directory frontend can keep its existing `/institutions/?view=directory` contract. The immediate work belongs in institution identity mapping and programme extraction.

See `PROGRAMME_CRAWL_AUDIT.md` for methodology and file descriptions. `institution-crawl-coverage.csv` contains all 792 institutions, and `programme-candidates.csv` contains source-linked candidates and review flags.
