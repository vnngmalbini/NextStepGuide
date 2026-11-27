import json, re, sys, hashlib, time
from pathlib import Path
from urllib.parse import urlsplit
from collections import Counter
from bs4 import BeautifulSoup
from extract import extract_html

ROOT = Path('/root/temp_serv/data')
OUT = Path(__file__).parent
rows = json.loads((OUT / 'institutions-crawl-input.json').read_text())
def norm(s):
    return re.sub(r'[^a-z0-9]+', ' ', s.lower()).strip()
def base(host):
    host = host.lower().removeprefix('www.')
    return '.'.join(host.split('.')[-3:]) if host.endswith('.edu.gh') else host
groups = {}
for folder in ROOT.iterdir():
    if folder.is_dir() and not folder.name.startswith('.'):
        groups.setdefault(base(folder.name), []).append(folder)
identities = {}
for domain, folders in groups.items():
    texts = []
    for folder in sorted(folders, key=lambda p: (p.name != domain, len(p.name)))[:8]:
        page = folder / 'index.html'
        if page.exists():
            soup = BeautifulSoup(page.read_bytes()[:3000000], 'html.parser')
            texts.append(' '.join(x.get_text(' ', strip=True) for x in soup.select('title,h1,h2')[:12]))
    identities[domain] = norm(' '.join(texts))
summary = []; candidates = []; errors = []; started = time.time()
for row in rows:
    domains = set(); evidence = []
    for field in ('website_url', 'application_url'):
        if row.get(field):
            domain = base(urlsplit(row[field]).hostname or '')
            if domain in groups:
                domains.add(domain); evidence.append({'method': field, 'domain': domain, 'value': row[field]})
    name = norm(row['name'])
    if not domains:
        for domain, identity in identities.items():
            if len(name) >= 12 and re.search(r'(?<!\w)' + re.escape(name) + r'(?!\w)', identity):
                domains.add(domain); evidence.append({'method': 'homepage_name_match', 'domain': domain})
    record = dict(row, domains=sorted(domains), match_evidence=evidence, pages_considered=0, pages_scanned=0, programmes=0, offerings=0, issues={})
    found = {}; issues = Counter(); hashes = set()
    for domain in sorted(domains):
        for folder in groups[domain]:
            state = folder / '.crawl_state.json'
            if not state.exists(): continue
            try: mapping = json.loads(state.read_text()).get('used_names', {})
            except Exception as exc:
                errors.append({'file': str(state), 'error': type(exc).__name__}); continue
            if re.search(r'^(?:journal|journals|repository|ir|scholar|directory|git|mail|webmail|cpanel)\.', folder.name): continue
            for filename, url in mapping.items():
                path = urlsplit(url).path
                if not re.search(r'program|programme|admission|cut.off|entry.requirement|undergrad|postgrad|academic|course', path, re.I): continue
                if re.search(r'/(?:staff|people|profile|news|event|tag|category|login|wp-admin|catalogue/course)/',path,re.I): continue
                record['pages_considered'] += 1
                page = folder / filename
                if page.parent != folder or not page.is_file(): issues['missing_or_invalid_file'] += 1; continue
                if page.stat().st_size > 3*1024*1024: issues['oversize_html'] += 1; continue
                body = page.read_bytes(); digest = hashlib.sha256(body).hexdigest()
                if digest in hashes: continue
                hashes.add(digest)
                try: extraction = extract_html(body, url)
                except Exception as exc:
                    errors.append({'file': str(page), 'error': type(exc).__name__}); continue
                record['pages_scanned'] += 1; issues.update(extraction.issues)
                for c in extraction.candidates:
                    key = (norm(c['title']), norm(c.get('campus','')), norm(c.get('study_mode','')), norm(c.get('entry_route','')))
                    if key not in found:
                        found[key] = dict(c, institution_id=row['id'], institution_name=row['name'], source_files=[str(page)], source_urls=[url], review_status='candidate_requires_review')
                    else:
                        item = found[key]
                        if url not in item['source_urls']: item['source_urls'].append(url); item['source_files'].append(str(page))
                        conflicts = item.setdefault('conflicts', [])
                        for field,value in c.items():
                            if field == 'source_url' or not value: continue
                            if not item.get(field): item[field] = value
                            elif item[field] != value:
                                conflict = {'field':field,'value':value,'source_url':url}
                                if conflict not in conflicts: conflicts.append(conflict)
    record['programmes'] = len({norm(c['title']) for c in found.values()})
    record['offerings'] = len(found); record['issues'] = dict(issues)
    summary.append(record); candidates.extend(found.values())
    if domains: print(json.dumps({k:record[k] for k in ('name','domains','pages_scanned','programmes','offerings')}),flush=True)
    (OUT/'audit-summary.json').write_text(json.dumps(summary,indent=2))
    (OUT/'audit-programmes.json').write_text(json.dumps(candidates,indent=2))
    (OUT/'audit-errors.json').write_text(json.dumps(errors,indent=2))
print('DONE',json.dumps({'institutions':len(rows),'matched':sum(bool(r['domains']) for r in summary),'with_programmes':sum(r['programmes']>0 for r in summary),'programmes':sum(r['programmes'] for r in summary),'offerings':len(candidates),'seconds':round(time.time()-started)}),flush=True)
