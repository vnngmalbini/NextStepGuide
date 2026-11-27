import json
import re
from pathlib import Path
import fitz

document = fitz.open(r'C:\Users\Perfect Deal Tech\Downloads\Bolgatanga_Technical_University_Programmes.pdf')
rows = []
degree_rows = re.findall(r'([^\n]+)\n(BSc|BTech)\n(Yes|No)\n(Yes|No)(?=\n|$)', document[0].get_text())
assert len(degree_rows) == 21
for name, degree, fulltime, topup in degree_rows:
    for pathway, available in [('fulltime', fulltime), ('topup', topup)]:
        if available != 'Yes':
            continue
        title = f'{degree} {name}' + (' (Weekend Top-up)' if pathway == 'topup' else '')
        options = ''
        if name == 'Industrial Art':
            options = ('Options: Graphic Design, Fashion Design and Textiles, Sculpture, Ceramics, and Painting and Decorating.' if pathway == 'topup' else
                       'Options: Graphics/Communication Design, Fashion Design and Textiles, Sculpture, Ceramics, and Painting and Decorating.')
        rows.append(dict(title=title, level='bachelors', pathway=pathway, duration='4 Years' if pathway == 'fulltime' else '',
                         campus='Sumbrungu', options=options, evening=False, source_url='https://bolgatu.edu.gh/degree-programmes/'))
masters = re.findall(r'\d+\. (MSc in [^\n]+)', document[1].get_text())
assert len(masters) == 5
for title in masters:
    rows.append(dict(title=title, level='masters', pathway='masters', duration='2 Years', campus='', options='', evening=False,
                     source_url='https://bolgatu.edu.gh/post-graduate-programmes/'))
hnd_rows = re.findall(r'([^\n]+)\n(Yes|No)\n(Yes|No)(?=\n|$)', document[2].get_text())
assert len(hnd_rows) == 17
for name, fulltime, evening in hnd_rows:
    assert fulltime == 'Yes'
    options = 'Options: Graphic Design, Fashion Design and Textiles, Ceramics, Leather Work, Sculpture, and Painting and Decorating.' if name == 'Industrial Art' else ''
    rows.append(dict(title='HND ' + name, level='hnd', pathway='hnd', duration='', campus='Sumbrungu', options=options,
                     evening=evening == 'Yes', source_url='https://bolgatu.edu.gh/diploma-programmes/'))
assert len(rows) == len({r['title'] for r in rows}) == 57
assert sum(r['pathway'] == 'fulltime' for r in rows) == 18
assert sum(r['pathway'] == 'topup' for r in rows) == 17
Path('Backend/data/bolgatanga_programmes.json').write_text(json.dumps(rows, indent=2) + '\n', encoding='utf-8')
print('Extracted 57 distinct program/pathway listings: 18 full-time degrees, 17 top-ups, 5 masters, 17 HNDs.')
