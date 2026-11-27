import json
from pathlib import Path
import fitz

source = Path('Frontend/public/documents/university-of-ghana-undergraduate-cut-off-points.pdf')
groups = [
    'College of Basic & Applied Sciences', 'College of Health Sciences',
    'College of Education', 'Distance Education', 'College of Humanities', 'Accra City Campus',
]
rows = []
group_index = 0
for page in fitz.open(source):
    for table in page.find_tables().tables:
        group = groups[group_index]
        group_index += 1
        for cells in table.extract()[1:]:
            title, first, fee, second, subjects = [' '.join((c or '').split()) for c in cells]
            clean = lambda value: '' if value in ('\ufffd', '-', '–', '—') else value
            rows.append(dict(title=title, faculty=group, first_choice=clean(first),
                             fee_paying=clean(fee), second_choice=clean(second),
                             subjects=clean(subjects)))
assert group_index == 6
assert len(rows) == 63, len(rows)
Path('Backend/data/ug_undergraduate_cutoffs.json').write_text(
    json.dumps(rows, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
print(f'Extracted {len(rows)} program listings across {group_index} groups.')
