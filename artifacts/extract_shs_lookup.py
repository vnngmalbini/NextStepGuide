"""Extract and validate the follow-up lookup against its numbered directory list."""
import json
import re
import sys
from pathlib import Path

import fitz


with fitz.open(sys.argv[1]) as pdf:
    pages = ['\n'.join(page.get_text().splitlines()[2:]) for page in pdf]
text = '\n'.join(pages)
records = re.split(r'^([0-9]+)\. (.+)$', text, flags=re.M)
directory = {' '.join(line.split()) for line in Path('artifacts/shs-without-programmes.md').read_text(encoding='utf-8').splitlines()}
rows = []
for record, name, body in zip(records[1::3], records[2::3], records[3::3]):
    lines = body.strip().splitlines()
    region = lines[0].split(' | ')[0].removeprefix('Directory region: ')
    assert ' '.join(f'{record}. {name} ({region})'.split()) in directory, (record, name, region)
    listing = re.search(r'^(\d+) listed: (.*?)(?=\n(?:Same |This |Programmes from |Records needing )|\Z)', body.strip(), re.M | re.S)
    titles = []
    if listing:
        titles = [' '.join(title.split()) for title in listing[2].split('\u2022')]
        assert len(titles) == len(set(titles)) == int(listing[1]), (record, titles)
    review = ''
    if not titles:
        review = 'Programme list unverified in the supplied lookup.'
    elif int(record) in {23, 24, 25, 73}:
        review = 'The PDF flags multiple directory records for the same source school.'
    elif int(record) == 114:
        review = 'The PDF asks for confirmation of the offerings reported in 2023.'
    rows.append(dict(record=int(record), name=name, region=region, programmes=titles,
                     source=lines[0].split(' | ')[1], review=review))
assert sorted(row['record'] for row in rows) == list(range(1, 138))
assert sum(bool(row['programmes']) for row in rows) == 57
Path('Backend/data/shs_programme_lookup.json').write_text(
    json.dumps(sorted(rows, key=lambda row: row['record']), ensure_ascii=False, indent=2) + '\n',
    encoding='utf-8',
)
