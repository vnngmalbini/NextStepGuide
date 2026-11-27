"""Stage source-evidenced crawl candidates atomically; preserve existing data."""
import hashlib, json, re, uuid
from collections import Counter, defaultdict
from pathlib import Path
from django.db import connection, transaction
from django.utils import timezone
from accounts.models import Institution
from careers.models import CareerPath, Course
from programme_imports.models import ImportRun, ImportJob, ImportIssue, ProgrammeRecord, ProgrammeOffering, Status
from programme_imports.storage import fingerprint, normalized
from programme_imports.extract import programme_name
from programme_imports.fetch import validated_url, FetchError
from programme_imports.visibility import public_course_query

APPLY=globals().get('APPLY',False)
ROOT=Path(__file__).resolve().parent
raw=(ROOT/'audit-programmes-reviewed.json').read_bytes()
candidates=json.loads(raw)
evidence=json.loads((ROOT/'staging-evidence.json').read_text())
summary=json.loads((ROOT/'audit-summary.json').read_text())
batch_hash=hashlib.sha256(raw+(ROOT/'staging-evidence.json').read_bytes()+b'staging-policy-v1').hexdigest()
run_id=uuid.uuid5(uuid.NAMESPACE_URL,'dera-saved-crawl:'+batch_hash)
def snapshot(rows):
    return hashlib.sha256(json.dumps(sorted(rows,key=lambda r:str(r['id'])),sort_keys=True,default=str).encode()).hexdigest()
def title_keys(title):
    parsed=programme_name(title)
    return {normalized(title),normalized(parsed[0]) if parsed else normalized(title)}
offering_fields=['campus','study_mode','entry_route','duration','specialisations','entry_requirements','required_subjects','minimum_aggregate','competitive_cutoff','admission_year']
report={'run_id':str(run_id),'batch_hash':batch_hash,'applied':APPLY,'candidate_count':len(candidates),
        'new_programmes':0,'new_offerings':0,'existing_candidate_offerings':0,'withheld_candidate_offerings':0,
        'reasons':{},'per_institution':{},'publication_status':'awaiting_review'}
with transaction.atomic():
    if not APPLY:
        with connection.cursor() as cursor: cursor.execute('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY')
    else:
        with connection.cursor() as cursor: cursor.execute('SELECT pg_advisory_xact_lock(1748817209)')
    if ImportRun.objects.filter(pk=run_id).exists():
        raise RuntimeError('This deterministic staging batch already exists; no changes made. See its import run.')
    institution_ids={c['institution_id'] for c in candidates}
    institution_qs=Institution.objects.filter(pk__in=institution_ids).order_by('id')
    if APPLY: institution_qs=institution_qs.select_for_update()
    institutions={str(r.pk):r for r in institution_qs}
    assert set(institutions)==institution_ids, 'An audited institution no longer exists.'
    before_institutions=list(Institution.objects.filter(pk__in=institution_ids).values())
    course_qs=Course.objects.all().order_by('id')
    offering_qs=ProgrammeOffering.objects.all().order_by('id')
    if APPLY: course_qs=course_qs.select_for_update(); offering_qs=offering_qs.select_for_update()
    old_courses=list(course_qs.values()); old_offerings=list(offering_qs.values())
    old_records=list(ProgrammeRecord.objects.all().values())
    courses_by_id={str(r['id']):r for r in old_courses}
    records_by_key={(str(r['institution_id']),r['identity']):str(r['course_id']) for r in old_records}
    existing=defaultdict(list)
    for row in old_courses:
        for key in title_keys(row['title']): existing[(str(row['institution_id']),key)].append(row)
    groups={}; decisions=[]; reasons=Counter()
    for i,c in enumerate(candidates):
        e=evidence[str(i)]; rejection=list(e['reasons'])
        matches={str(r['id']):r for key in title_keys(c['title']) for r in existing.get((c['institution_id'],key),[])}
        record_course=records_by_key.get((c['institution_id'],fingerprint(c['title'],c['qualification'])))
        if record_course: matches[record_course]=courses_by_id[record_course]
        existing_course=next(iter(matches.values())) if len(matches)==1 else None
        values={f:c.get(f,[] if f=='specialisations' else '') for f in offering_fields}
        if e['eligible']:
            try:
                source=validated_url(e['source_url'])
                for f,value in values.items():
                    field=ProgrammeOffering._meta.get_field(f)
                    if f=='specialisations':
                        if not isinstance(value,list) or any(not isinstance(v,str) for v in value): rejection.append('invalid_specialisations')
                    elif not isinstance(value,str) or (field.max_length and len(value)>field.max_length): rejection.append('invalid_field_'+f)
                if c['level'] not in Course.Level.values: rejection.append('invalid_qualification_level')
                if len(c['qualification'])>120: rejection.append('invalid_qualification')
                if re.search(r'ignore (?:all |previous )?instructions|system prompt|service.?role.?key|database.?password|send.{0,30}(?:secret|token|credential)',json.dumps(c),re.I): rejection.append('instruction_like_source_content')
            except FetchError: rejection.append('invalid_source_url')
        else: source=c['source_urls'][0]
        decision={'index':i,'institution_id':c['institution_id'],'course_id':existing_course['id'] if existing_course else None,'reasons':sorted(set(rejection))}
        if matches:
            decision['outcome']='existing_programme_proposal'; report['existing_candidate_offerings']+=1
            if len(matches)>1: decision['reasons'].append('ambiguous_existing_programme')
        elif rejection or not e['eligible']:
            decision['outcome']='withheld'; report['withheld_candidate_offerings']+=1
        else:
            key=(c['institution_id'],fingerprint(c['title'],c['qualification']))
            group=groups.setdefault(key,{'id':uuid.uuid4(),'candidate':c,'offerings':{},'evidence':e})
            decision['course_id']=group['id']; decision['outcome']='new_awaiting_review'
            offerkey=fingerprint(values['campus'],values['study_mode'],values['entry_route'])
            if offerkey not in group['offerings']: group['offerings'][offerkey]={'values':values,'source_urls':[source]}
            elif group['offerings'][offerkey]['values']!=values:
                decision['outcome']='withheld'; decision['reasons'].append('normalized_offering_conflict'); report['withheld_candidate_offerings']+=1
            elif source not in group['offerings'][offerkey]['source_urls']: group['offerings'][offerkey]['source_urls'].append(source)
        reasons.update(decision['reasons']); decisions.append(decision)
    report['new_programmes']=len(groups); report['new_offerings']=sum(len(g['offerings']) for g in groups.values())
    report['reasons']=dict(reasons); report['existing_programmes_before']=len(old_courses)
    counts=defaultdict(Counter)
    for d in decisions: counts[d['institution_id']][d['outcome']]+=1
    for (institution_id,_),g in groups.items(): counts[institution_id]['programmes_created']+=1
    report['per_institution']={k:dict(v) for k,v in counts.items()}
    if APPLY:
        now=timezone.now()
        run=ImportRun.objects.create(id=run_id,status=Status.REVIEW,total=len(institutions),max_pages=1,finished_at=now)
        jobs={}
        for institution_id,instance in institutions.items():
            counter=counts[institution_id]
            jobs[institution_id]=ImportJob.objects.create(run=run,institution=instance,status=Status.REVIEW,finished_at=now,
                counts={'created':counter['programmes_created'],'updated':0,'flagged':sum(counter[k] for k in ('new_awaiting_review','existing_programme_proposal','withheld'))},
                reason='Saved crawl staged for editorial review. Existing programme values preserved.',
                state={'saved_crawl_batch':batch_hash,'policy':'staging-policy-v1','historical_crawl':True})
        path=None
        if groups:
            path=CareerPath.objects.filter(title='Institution programme listings',trait__isnull=True).order_by('id').first()
            if path is None: path=CareerPath.objects.create(title='Institution programme listings',trait=None)
        new_courses=[]; records=[]; offerings=[]
        for (institution_id,identity),g in groups.items():
            c=g['candidate']; e=g['evidence']
            new_courses.append(Course(id=g['id'],institution_id=institution_id,career_path=path,title=c['title'],level=c['level']))
            records.append(ProgrammeRecord(course_id=g['id'],institution_id=institution_id,identity=identity,qualification=c['qualification'],
                publication_status='awaiting_review',created_by_import=True,last_checked_at=now,
                managed_snapshot={'_publication_editor_lock':True,'_saved_crawl_batch':batch_hash,'_saved_source_file':e['source_file'],'_saved_content_hash':e['content_hash']}))
            for offer_identity,o in g['offerings'].items():
                offerings.append(ProgrammeOffering(course_id=g['id'],identity=offer_identity,**o['values'],source_urls=o['source_urls'][:30],last_checked_at=now,
                    managed_snapshot={**o['values'],'_saved_crawl_batch':batch_hash}))
        Course.objects.bulk_create(new_courses,batch_size=200)
        ProgrammeRecord.objects.bulk_create(records,batch_size=200)
        ProgrammeOffering.objects.bulk_create(offerings,batch_size=200)
        if path:
            through=CareerPath.institutions.through
            through.objects.bulk_create([through(careerpath_id=path.pk,institution_id=k) for k in {k[0] for k in groups}],ignore_conflicts=True)
        issues=[]
        for d in decisions:
            c=candidates[d['index']]; e=evidence[str(d['index'])]
            kind='extraction_quality_review' if d['outcome']=='new_awaiting_review' else 'saved_crawl_existing_proposal' if d['outcome']=='existing_programme_proposal' else 'saved_crawl_candidate_withheld'
            issues.append(ImportIssue(job=jobs[d['institution_id']],institution_id=d['institution_id'],course_id=d['course_id'],kind=kind,
                message=('Saved crawl: '+d['outcome']+'. '+', '.join(d['reasons']))[:1000],source_url=e.get('source_url',c['source_urls'][0])[:1500],
                proposed={'batch_hash':batch_hash,'candidate_index':d['index'],'outcome':d['outcome'],'reasons':d['reasons'],'candidate':c,'evidence':e}))
        ImportIssue.objects.bulk_create(issues,batch_size=100)
        new_ids=[g['id'] for g in groups.values()]
        assert Course.objects.filter(pk__in=new_ids).count()==len(groups)
        assert ProgrammeRecord.objects.filter(course_id__in=new_ids,publication_status='awaiting_review').count()==len(groups)
        assert not Course.objects.filter(pk__in=new_ids).filter(public_course_query()).exists(), 'Unreviewed new programme became public.'
        assert snapshot(old_courses)==snapshot(list(Course.objects.filter(pk__in=[r['id'] for r in old_courses]).values())), 'Existing course changed.'
        assert snapshot(old_offerings)==snapshot(list(ProgrammeOffering.objects.filter(pk__in=[r['id'] for r in old_offerings]).values())), 'Existing offering changed.'
        assert snapshot(old_records)==snapshot(list(ProgrammeRecord.objects.filter(pk__in=[r['id'] for r in old_records]).values())), 'Existing programme record changed.'
        assert snapshot(before_institutions)==snapshot(list(Institution.objects.filter(pk__in=institution_ids).values())), 'Existing institution changed.'
        assert ImportIssue.objects.filter(job__run=run).count()==len(candidates)
        report['existing_data_preserved']=True; report['new_public_programmes']=0
        report['programme_ids']=[str(k) for k in new_ids]
        report['issues_created']=len(issues); report['jobs_created']=len(jobs)
    else:
        report['note']='Read-only preflight; no database records changed.'
target=ROOT/('saved-crawl-staging-result.json' if APPLY else 'saved-crawl-staging-plan.json')
target.write_text(json.dumps(report,indent=2,default=str))
print(json.dumps({k:v for k,v in report.items() if k not in ('programme_ids','per_institution')},indent=2,default=str))
print('REPORT='+str(target))
