import json
from pathlib import Path
import fitz

document = fitz.open(r'C:\Users\Perfect Deal Tech\Downloads\Academic_City_Undergraduate_Programmes (1).pdf')
rows = []
for page in document:
    lines = [line.strip() for line in page.get_text().splitlines() if line.strip()]
    links = [link['uri'] for link in page.get_links() if '/undergraduate/' in link.get('uri', '')]
    faculty = department = ''
    page_rows = []
    for index, line in enumerate(lines):
        if line.startswith('Faculty of '):
            faculty = line
        elif line.startswith('Department of '):
            department = line
        elif line.startswith(('BBA in ', 'BA in ', 'BSc in ')):
            aggregate = lines[index + 1] == '36 or better'
            page_rows.append(dict(
                title=line, faculty=faculty, department=department,
                wassce='36 or better' if aggregate else 'C6 or better in six required subjects',
                sssce='24 or better' if aggregate else 'D or better in six required subjects',
                aggregate_stated=aggregate,
            ))
    assert len(page_rows) == len(links)
    for row, url in zip(page_rows, links):
        row['source_url'] = url
        rows.append(row)
assert len(rows) == 22
assert len({row['title'] for row in rows}) == 22
Path('Backend/data/academic_city_undergraduate_programmes.json').write_text(json.dumps(rows, indent=2) + '\n', encoding='utf-8')
print('Extracted all 22 programs with faculty, department, separate qualification thresholds, and individual source links.')
