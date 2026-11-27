import json
from pathlib import Path
p=Path(__file__).parent
summary=json.loads((p/'primary-audit-summary.json').read_text())
programmes=json.loads((p/'primary-audit-programmes.json').read_text())
if (p/'remaining-audit-summary.json').exists():
    remaining=json.loads((p/'remaining-audit-summary.json').read_text())
    seen={x['id'] for x in summary}
    new_ids={x['id'] for x in remaining if x['id'] not in seen}
    summary.extend(x for x in remaining if x['id'] in new_ids)
    programmes.extend(x for x in json.loads((p/'remaining-audit-programmes.json').read_text()) if x['institution_id'] in new_ids)
supplement=json.loads((p/'supplement-audit-summary.json').read_text())
# A university homepage can mention an affiliated school without hosting that
# school's own programme catalogue. Keep broad body matches limited to tertiary
# institution candidates; every such match still requires editorial review.
accepted={x['id']:x for x in supplement if x['domains'] and x['type'] in ('university','technical_university')}
for i,old in enumerate(summary):
    if not old['domains'] and old['id'] in accepted: summary[i]=accepted[old['id']]
ids={x['id'] for x in summary if any(e['method']=='homepage_body_name_match_requires_review' for e in x['match_evidence'])}
programmes.extend(x for x in json.loads((p/'supplement-audit-programmes.json').read_text()) if x['institution_id'] in ids)
assert len(summary)==792 and len({x['id'] for x in summary})==792
(p/'audit-summary.json').write_text(json.dumps(summary,indent=2))
(p/'audit-programmes.json').write_text(json.dumps(programmes,indent=2))
errors=json.loads((p/'primary-audit-errors.json').read_text())+json.loads((p/'supplement-audit-errors.json').read_text())
if (p/'remaining-audit-errors.json').exists(): errors+=json.loads((p/'remaining-audit-errors.json').read_text())
(p/'audit-errors.json').write_text(json.dumps(errors,indent=2))
print('Merged',len(summary),'institutions;',len(ids),'supplementary identity matches;',len(programmes),'offering candidates')
