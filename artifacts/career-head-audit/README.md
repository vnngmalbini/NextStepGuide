# Career image audit

## Root cause and changes

- Economist's man-computer-640.webp already excludes the entire head. Source and responsive thumbnails were inspected; CSS cannot restore it.
- Reviewed all 142 existing 640px assets in contact sheets, then visually reviewed all 88 mapped career image selections in six additional contact sheets.
- 24 unsuitable source references now resolve to reviewed alternatives (see replacements.json). The mapping also applies to quiz choices and field/detail images using photo().
- New Economist, Dentist and Lawyer sources were downloaded and visually inspected before use. First dental candidate rejected because its source excluded the clinician's head.
- Economist: Susan Athey portrait, Cmichel67, CC BY-SA 4.0.
- Dentist: Nancy Okeke treating a patient, Leonard Adams Jr./U.S. Navy, public domain.
- Lawyer: Ketanji Brown Jackson portrait, H2rty, CC BY-SA 4.0.
- Attribution and license links are stored in imageCredits.json and shown on the existing Image Credits page. Reused assets retain their existing attribution or user-provided permission metadata. Alt text describes the actual replacement photograph.
- 384px and 640px variants preserve the same composition. Added generate-career-variants.mjs: width-only resize with no extraction, cover fitting, or fixed output height.
- Shared media-frame uses identical aspect-ratio boxes, contain/center, no transforms or clip paths. Image padding provides a visual buffer without fabricating missing source content.
- No backend cropping pipeline found for the statically served career images.

## Verification limits and remaining sources

- Source inspection is not rendered-browser verification. Desktop and mobile page checks remain pending until browser access is available. Do not treat this task as fully visually verified.
- All 88 mapped source files were readable and their responsive ratios matched before the last three source substitutions; final file check is run separately.
- The Dentist replacement shows the principal dentist's full head and equipment, but an incidental assistant at the far right is cut by the original photo edge. A stricter photo with every incidental person completely in frame is still desirable.
- Classroom/group scenes retain incidental edge participants. Main workers were reviewed; not every incidental background face can be guaranteed complete.
- Many existing user-uploaded stock images have visible watermarks and permission recorded only as user-provided; independent proof of their stock licenses was not available. New downloads have explicit public reuse terms.
- Source comparison sheets under this directory are inspection artifacts, not screenshots of the website. The six career-selection sheets predate the final Lawyer/Teacher/Statistician substitutions; their selected source files were separately inspected in the original source sheets/new portrait preview.
