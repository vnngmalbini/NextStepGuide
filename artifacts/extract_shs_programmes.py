"""Extract the school cards, including both programme columns, from the supplied PDF."""
import argparse
import json
import re
from pathlib import Path

import fitz


def extract(pdf):
    schools = []
    with fitz.open(pdf) as document:
        for number, page in enumerate(document, 1):
            lines = [line.strip() for line in page.get_text().splitlines() if line.strip()]
            headings = [i for i, line in enumerate(lines) if ' |  Programmes:' in line]
            for index, heading in enumerate(headings):
                metadata = re.fullmatch(r'Category (.*?)\s*\|\s*(.*?)\s*\|\s*Programmes:\s*(\d+)', lines[heading])
                category, location, count = metadata.groups()
                end = headings[index + 1] - 1 if index + 1 < len(headings) else len(lines) - 2
                entries = lines[heading + 1:end]
                if any(not entry.startswith('\u2022 ') for entry in entries):
                    raise ValueError((number, lines[heading - 1], entries))
                schools.append({
                    'name': lines[heading - 1],
                    'category': category,
                    'location': location,
                    'count': int(count),
                    'programmes': [entry[2:].strip() for entry in entries],
                    'page': number,
                })
    return schools


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pdf', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    schools = extract(args.pdf)
    args.output.write_text(json.dumps(schools, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(len(schools), sum(len(school['programmes']) for school in schools))
    for school in schools:
        if school['count'] != len(school['programmes']):
            print(school)
