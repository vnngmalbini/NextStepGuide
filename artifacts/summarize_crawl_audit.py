import csv, json, re
from pathlib import Path
from collections import Counter
p = Path(__file__).parent
summary = json.loads((p/'audit-summary.json').read_text())
programmes = json.loads((p/'audit-programmes.json').read_text())
existing = json.loads((p/'existing-programmes.json').read_text())
def norm(value):
    return re.sub(r'[^a-z0-9]+',' ',value.lower()).strip()
known = {(str(x['institution_id']),norm(x['title'])) for x in existing}
for x in programmes:
    x['existing_exact_title_match'] = (x['institution_id'],norm(x['title'])) in known
    flags=[]
    if x.get('conflicts'): flags.append('conflicting_extracted_fields')
    if any('://archive.' in u for u in x['source_urls']): flags.append('historical_archive_source')
    if re.search(r'Undergraduate|Postgraduate|\bfrom UCC\b|—|\b(?:MBA MSc|BSc BSc)\b',x['title'],re.I): flags.append('title_needs_cleanup')
    if len(x['title'].split()) < 3: flags.append('short_or_ambiguous_title')
    if re.search(r'\b(?:semester|year\s*\d|block\s*\d|academic.calendar)\b',x['title'],re.I): flags.append('calendar_text_in_title')
    if x.get('qualification')=='Foundation': flags.append('possible_module_instead_of_programme')
    x['review_flags']=flags
with (p/'programme-candidates.csv').open('w',newline='',encoding='utf-8-sig') as f:
    fields=['institution_id','institution_name','title','qualification','level','campus','study_mode','entry_route','duration','admission_year','minimum_aggregate','competitive_cutoff','existing_exact_title_match','review_status','review_flags','source_urls','conflicts']
    writer=csv.DictWriter(f,fieldnames=fields,extrasaction='ignore'); writer.writeheader()
    for x in programmes:
        writer.writerow({k:json.dumps(v,ensure_ascii=False) if isinstance(v,(list,dict)) else v for k,v in x.items()})
with (p/'institution-crawl-coverage.csv').open('w',newline='',encoding='utf-8-sig') as f:
    fields=['id','name','type','domains','pages_considered','pages_scanned','programmes','offerings','match_evidence','issues']
    writer=csv.DictWriter(f,fieldnames=fields,extrasaction='ignore'); writer.writeheader()
    for x in summary: writer.writerow({k:json.dumps(v,ensure_ascii=False) if isinstance(v,(list,dict)) else v for k,v in x.items()})
stats={'institutions':len(summary),'matched':sum(bool(x['domains']) for x in summary),'with_programmes':sum(x['programmes']>0 for x in summary),'pages_scanned':sum(x['pages_scanned'] for x in summary),'programme_titles_per_institution':sum(x['programmes'] for x in summary),'offering_candidates':len(programmes),'exact_existing_title_matches':sum(x['existing_exact_title_match'] for x in programmes),'with_conflicts':sum(bool(x.get('conflicts')) for x in programmes),'match_methods':dict(Counter(e['method'] for x in summary for e in x['match_evidence']))}
stats['review_flags']=dict(Counter(flag for x in programmes for flag in x['review_flags']))
stats['distinct_existing_institution_title_matches']=len({(x['institution_id'],norm(x['title'])) for x in programmes if x['existing_exact_title_match']})
stats['distinct_matched_domain_groups']=len({d for x in summary for d in x['domains']})
stats['distinct_domain_and_title_candidates']=len({(tuple(next(r['domains'] for r in summary if r['id']==x['institution_id'])),norm(x['title'])) for x in programmes})
(p/'audit-programmes-reviewed.json').write_text(json.dumps(programmes,indent=2))
(p/'audit-statistics.json').write_text(json.dumps(stats,indent=2))
print(json.dumps(stats,indent=2))
for x in sorted(summary,key=lambda x:x['programmes'],reverse=True)[:15]: print(x['name'],x['programmes'])
print('UNMATCHED_TERTIARY',[(x['name']) for x in summary if not x['domains'] and x['type'] in ('university','technical_university')])
