"""Reconcile the supplied summary with ATU's official 2026/2027 admissions publication."""
import json
import re
from pathlib import Path
import fitz

document = fitz.open(r'C:\Users\Perfect Deal Tech\Downloads\Accra_Technical_University_Programmes_and_CutOffs.pdf')
rows = []
renames = {
    'BTech Electrical & Electronic Engineering (Power/Automation & Telecom)': 'BTech Electrical and Electronic Engineering',
    'BTech Water & Sanitation Engineering': 'BTech Water and Sanitation Engineering',
    'BTech Accounting & Finance Analytics': 'BTech Accounting and Finance Analytics',
    'BTech Banking & Finance': 'BTech Banking and Finance (Top-up)',
    'BTech Procurement & Supply Chain Management': 'BTech Procurement and Supply Chain Management',
    'BTech Logistics & Transport Management': 'BTech Logistics and Transport Management',
    'BTech Secretaryship & Administrative Practice': 'BTech Secretaryship and Administrative Practice',
    'BTech Interior Design & Technology': 'BTech Interior Design and Technology',
    'BTech Building Technology': 'BTech Building Technology (Top-up)',
    'BTech Fashion Design & Textiles Technology': 'BTech Fashion Design and Textiles',
    'BTech Data Science & Analytics': 'BTech Data Science and Analytics',
    'BTech Science Laboratory Technology (Analytical Chem, Env. Tech, Biochem, Food)': 'BTech Science Laboratory Technology',
}
for faculty, programs, _ in document[0].find_tables().tables[0].extract()[1:]:
    for entry in re.split(r'[^\w\s]\s*(?=BTech)', programs):
        entry = ' '.join(entry.split())
        if not entry:
            continue
        titles = ['BTech Computer Science', 'BTech Informatics'] if entry == 'BTech Computer Science & Applied Informatics' else [renames.get(entry, entry)]
        for title in titles:
            topup = title.endswith('(Top-up)')
            rows.append(dict(title=title, level='bachelors', duration='2 Years' if topup else '4 Years',
                             faculty=' '.join(faculty.split()), pathway='topup' if topup else 'btech', pdf_title=entry))
assert len(rows) == 29, len(rows)

hnd_groups = {
    'Faculty of Business': ['Accountancy', 'Marketing', 'Purchasing and Supply', 'Secretaryship and Management Studies', 'Bilingual Secretaryship and Management Studies'],
    'Faculty of Applied Arts': ['Hotel, Catering and Institutional Management (HCIM)', 'Fashion Design and Textiles'],
    'Faculty of Engineering': ['Civil Engineering', 'Mechanical Engineering', 'Electrical and Electronic Engineering'],
    'Faculty of Built Environment': ['Building Technology', 'Interior Design and Technology'],
    'Faculty of Applied Sciences': ['Science Laboratory Technology', 'Statistics', 'Computer Science'],
}
for faculty, fields in hnd_groups.items():
    for field in fields:
        rows.append(dict(title='HND ' + field, level='hnd', duration='3 Years', faculty=faculty, pathway='hnd', pdf_title=field))
for title in ['Business Administration (DBA)', 'Banking Technology and Accounting', 'Computerized Accounting', 'Marketing', 'Public Relations', 'Logistics and Transport (DILT)']:
    professional = title.endswith('(DILT)')
    rows.append(dict(title='Diploma in ' + title, level='diploma', duration='2 semesters' if professional else '2 Years',
                     faculty='Faculty of Business', pathway='professional_diploma' if professional else 'diploma', pdf_title=title))
for title in ['Electrical and Electronic Engineering', 'Computer Science']:
    rows.append(dict(title='BTech ' + title + ' (ATU–NUIST Dual Degree)', level='bachelors', duration='4 Years',
                     faculty='Faculty of Engineering' if 'Engineering' in title else 'Faculty of Applied Sciences',
                     pathway='dual', pdf_title='International collaboration: ' + title))
assert len(rows) == 52
assert len({r['title'] for r in rows}) == 52
Path('Backend/data/atu_undergraduate_programmes.json').write_text(json.dumps(rows, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
print('Reconciled 52 program/pathway listings; no estimated program cut-offs imported.')
