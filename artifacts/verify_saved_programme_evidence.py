"""Check literal programme/award evidence in saved HTML without modifying it."""
import hashlib, json, re, sys, zipfile
from pathlib import Path
from collections import defaultdict, Counter
sys.path.insert(0, '/root/temp_serv/programme-audit')
from bs4 import BeautifulSoup
from extract import programme_name

ROOT=Path('/root/temp_serv/data').resolve()
OUT=Path('/root/temp_serv/programme-audit')
with zipfile.ZipFile(OUT/'staging-input.zip') as z:
    candidates=json.loads(z.read('audit-programmes-reviewed.json'))
    summary=json.loads(z.read('audit-summary.json'))
institutions={r['id']:r for r in summary}
domain_counts=Counter(d for r in summary for d in r['domains'])
def norm(s): return re.sub(r'[^a-z0-9]','',s.lower())
def archived(url): return bool(re.search(r'://archive\.|\b(?:201\d|202[0-5])(?:[/-]|\b)',url))
pending=defaultdict(list); result={}; errors=[]
for i,c in enumerate(candidates):
    reasons=[]; row=institutions[c['institution_id']]
    if len(row['domains']) != 1 or any(domain_counts[d]>1 for d in row['domains']): reasons.append('institution_domain_alias_requires_resolution')
    if any(e['method']=='homepage_body_name_match_requires_review' for e in row['match_evidence']): reasons.append('institution_identity_requires_review')
    reasons.extend(f for f in c.get('review_flags',[]) if f in {'conflicting_extracted_fields','title_needs_cleanup','calendar_text_in_title','possible_module_instead_of_programme'})
    if not 6<=len(c['title'])<=255: reasons.append('invalid_title_length')
    if c.get('qualification') in ('Foundation','WASSCE'): reasons.append('qualification_requires_review')
    sources=[(f,u) for f,u in zip(c['source_files'],c['source_urls']) if not archived(u)]
    if not sources: reasons.append('historical_sources_only')
    result[str(i)]={'eligible':False,'reasons':reasons}
    if reasons: continue
    for f,u in sources:
        p=Path(f).resolve()
        if p.is_relative_to(ROOT) and p.suffix=='.html': pending[str(p)].append((i,u))
for n,(filename,items) in enumerate(pending.items()):
    if all(result[str(i)]['eligible'] for i,_ in items): continue
    p=Path(filename)
    if not p.exists() or p.stat().st_size>3*1024*1024: continue
    body=p.read_bytes()
    soup=BeautifulSoup(body,'lxml')
    for node in soup.select('script,style,noscript,nav,footer,header,aside,form'): node.decompose()
    main=soup.find('main') or soup.find('article') or soup.body or soup
    literal={}
    for node in main.find_all(['h1','h2','h3','h4','h5','li','a','p','tr'])[:10000]:
        text=node.get_text(' ',strip=True)
        if len(text)>300: continue
        parsed=programme_name(text)
        if parsed: literal[(norm(parsed[0]),parsed[1])]=text
    for i,url in items:
        c=candidates[i]; key=(norm(c['title']),c['qualification'])
        if key in literal and not result[str(i)]['eligible']:
            result[str(i)]={'eligible':True,'reasons':[], 'source_url':url,'source_file':filename,
                            'content_hash':hashlib.sha256(body).hexdigest(),'literal_text':literal[key]}
    if n%100==0: print('pages',n,'eligible',sum(x['eligible'] for x in result.values()),flush=True)
for item in result.values():
    if not item['eligible'] and not item['reasons']: item['reasons']=['explicit_award_and_title_not_confirmed_in_page_node']
(OUT/'staging-evidence.json').write_text(json.dumps(result,indent=2))
print('DONE',json.dumps({'candidates':len(candidates),'eligible_offering_candidates':sum(x['eligible'] for x in result.values()),'rejection_reasons':dict(Counter(r for x in result.values() for r in x['reasons']))}),flush=True)
