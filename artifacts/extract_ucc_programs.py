import json
import re
from pathlib import Path
import fitz

document = fitz.open(r'C:\Users\Perfect Deal Tech\Downloads\UCC_Cut-off_Points.pdf')
rows = []
for page in document:
    for number, title, cutoff in re.findall(r'(?:^|\n)(\d+)\n([^\n]+)\nDegree\n(\d+)(?=\n|$)', page.get_text()):
        rows.append({'number': int(number), 'title': title.strip(), 'cutoff_point': cutoff})
assert [row['number'] for row in rows] == list(range(1, 104))
assert len({row['title'] for row in rows}) == 103
Path('Backend/data/ucc_undergraduate_cutoffs.json').write_text(
    json.dumps(rows, indent=2) + '\n', encoding='utf-8')
print('Extracted and validated all 103 numbered programs.')
