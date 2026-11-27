"""Durable, leased database queue. No network work runs in an HTTP request."""
import hashlib
import json
import re
import time
import uuid
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from urllib.parse import quote, urljoin, urlsplit
from xml.etree import ElementTree

from django.db import close_old_connections, transaction
from django.conf import settings
from django.db.models import Q
from django.utils import timezone

from accounts.models import Institution
from careers.models import Course, CareerPath
from .extract import extract, RELEVANT
from .fetch import FetchError, SafeFetcher, host_allowed, validated_url
from .models import ImportIssue, ImportJob, ImportPage, ImportRun, ImportSchedule, InstitutionSource, Status, ImportAttempt, WorkerHeartbeat
from .storage import issue, save_candidate


def configure_sources(institutions):
    current = set(InstitutionSource.objects.values_list('institution_id', flat=True))
    sources = []
    programme_urls = {}
    for institution_id, url in Course.objects.exclude(cutoff_source_url='').values_list('institution_id', 'cutoff_source_url'):
        try:
            programme_urls.setdefault(institution_id, set()).add(validated_url(url))
        except FetchError:
            continue
    for institution in institutions:
        if institution.pk in current:
            continue
        try:
            url = validated_url(institution.website_url) if institution.website_url else ''
            source = InstitutionSource(institution=institution, official_url=url, approval='stored' if url else 'pending')
            if url:
                host = urlsplit(url).hostname.removeprefix('www.')
                source.seed_urls = [item for item in sorted(programme_urls.get(institution.pk, set())) if host_allowed(item, {host})][:20]
            else:
                source.candidate_urls = sorted(programme_urls.get(institution.pk, set()))[:6]
        except FetchError as error:
            source = InstitutionSource(institution=institution, approval='review', note=str(error))
        sources.append(source)
    InstitutionSource.objects.bulk_create(sources, ignore_conflicts=True)


@transaction.atomic
def create_run(institution_ids=None, user=None, max_pages=20, refresh=False):
    institutions = list(Institution.objects.filter(pk__in=institution_ids).order_by('pk') if institution_ids else Institution.objects.all().order_by('pk'))
    if institution_ids and len(institutions) != len(set(institution_ids)):
        raise ValueError('One or more institutions do not exist.')
    configure_sources(institutions)
    if not CareerPath.objects.filter(title='Institution programme listings', trait__isnull=True).exists():
        CareerPath.objects.create(title='Institution programme listings', trait=None)
    run = ImportRun.objects.create(created_by=user, total=len(institutions), max_pages=max(1, min(max_pages, 100)), refresh=refresh)
    ImportJob.objects.bulk_create([ImportJob(run=run, institution=institution) for institution in institutions], batch_size=500)
    return run


def run_summary(run):
    statuses = dict(Counter(run.jobs.values_list('status', flat=True)))
    counts = Counter()
    for values in run.jobs.values_list('counts', flat=True):
        counts.update({key: value for key, value in values.items() if isinstance(value, int)})
    return dict(id=str(run.id), status=run.status, total=run.total, accounted_for=sum(statuses.values()),
                statuses=statuses, counts=dict(counts), created_at=run.created_at.isoformat(),
                finished_at=run.finished_at.isoformat() if run.finished_at else None)


def update_run(run_id):
    run = ImportRun.objects.get(pk=run_id)
    statuses = set(run.jobs.values_list('status', flat=True))
    if Status.PROCESSING in statuses:
        run.status = Status.PROCESSING
    elif Status.PENDING in statuses:
        run.status = Status.PENDING
    else:
        run.status = Status.COMPLETED if statuses == {Status.COMPLETED} else Status.PARTIAL
        run.finished_at = timezone.now()
    run.save(update_fields=['status', 'finished_at'])
    return run


@transaction.atomic
def claim_jobs(run_id=None, limit=4):
    now = timezone.now()
    queryset = ImportJob.objects.filter(Q(status=Status.PENDING) | Q(status=Status.PROCESSING, lease_until__lt=now))
    if run_id:
        queryset = queryset.filter(run_id=run_id)
    # PostgreSQL workers can claim distinct batches. SQLite tests use its transaction lock.
    from django.db import connection
    queryset = queryset.select_for_update(skip_locked=True) if connection.features.has_select_for_update_skip_locked else queryset.select_for_update()
    jobs = list(queryset.order_by('id')[:limit])
    for job in jobs:
        job.status, job.lease_token, job.lease_until = Status.PROCESSING, uuid.uuid4(), now + timedelta(minutes=5)
        job.started_at = job.started_at or now
        job.attempts += 1
        job.save(update_fields=['status', 'lease_token', 'lease_until', 'started_at', 'attempts', 'updated_at'])
        ImportAttempt.objects.get_or_create(job=job, number=job.attempts)
    if jobs:
        ImportRun.objects.filter(pk__in={j.run_id for j in jobs}).update(status=Status.PROCESSING, finished_at=None)
    return [(job.pk, str(job.lease_token)) for job in jobs]


def identity_matches(name, extraction):
    words = re.findall(r'[a-z0-9]+', name.lower())
    ignored = {'the', 'of', 'and', 'university', 'college', 'technical', 'school', 'senior', 'high', 'training', 'institute'}
    significant = [word for word in words if word not in ignored and len(word) > 2]
    text = extraction.identity_text.lower()
    acronym = ''.join(word[0] for word in words if word not in {'the', 'of', 'and'})
    return (bool(significant) and sum(word in text for word in significant) / len(significant) >= 0.6) or (len(acronym) >= 3 and bool(re.search(r'\b' + re.escape(acronym) + r'\b', text)))


def discover_missing(source):
    candidates = list(source.candidate_urls)
    application = source.institution.application_url
    if application:
        try:
            candidate = validated_url(application)
            candidates.append(candidate)
        except FetchError:
            pass
    for candidate in list(dict.fromkeys(candidates))[:6]:
        try:
            host = urlsplit(validated_url(candidate)).hostname
            if host.endswith('.edu.gh'):
                root_host = re.sub(r'^(?:admissions?|application|apply|apps?|btuapps|portal)\.', '', host)
                root_url = 'https://' + root_host + '/'
                document = SafeFetcher({root_host}).fetch(root_url)
                identity = extract(document)
                significant = [word for word in re.findall(r'[a-z]+', source.institution.name.lower()) if word not in {'the', 'of', 'and', 'university', 'college', 'technical', 'training', 'senior', 'high', 'school', 'institute'} and len(word) > 2]
                exact_name = re.sub(r'[^a-z0-9]', '', source.institution.name.lower()) in re.sub(r'[^a-z0-9]', '', identity.identity_text.lower())
                if exact_name or (len(significant) >= 2 and all(word in identity.identity_text.lower() for word in significant)):
                    source.official_url, source.approval = document.url, 'stored'
                    source.note = 'identity_confirmed_on_existing_application_organisation_domain'
                    source.candidate_urls = list(dict.fromkeys(candidates))
                    source.seed_urls = [url for url in candidates if host_allowed(url, {root_host})]
                    source.save(update_fields=['official_url', 'approval', 'note', 'candidate_urls', 'seed_urls', 'updated_at'])
                    return ''
        except FetchError:
            pass
    # Search output is a suggestion only; never auto-authorise an unknown domain.
    search = SafeFetcher({'www.bing.com', 'bing.com'})
    try:
        document = search.fetch('https://www.bing.com/search?format=rss&q=' + quote(source.institution.name + ' Ghana official website'))
        root = ElementTree.fromstring(document.body)
        for item in root.findall('.//item')[:5]:
            value = item.findtext('link')
            try:
                candidates.append(validated_url(value))
            except FetchError:
                continue
        reason = 'official_website_missing_candidates_require_identity_review'
    except (FetchError, ElementTree.ParseError, ValueError):
        reason = 'official_website_missing_search_unavailable_admin_verification_required'
    source.candidate_urls = list(dict.fromkeys(candidates))[:6]
    source.approval, source.note = 'review', reason
    source.save(update_fields=['candidate_urls', 'approval', 'note', 'updated_at'])
    return reason


def checkpoint(job, token):
    return ImportJob.objects.filter(pk=job.pk, lease_token=token, status=Status.PROCESSING).update(
        state=job.state, counts=job.counts, lease_until=timezone.now() + timedelta(minutes=5), updated_at=timezone.now())


def process_job(job_id, token, site_seconds=90):
    close_old_connections()
    job = ImportJob.objects.select_related('institution', 'run').get(pk=job_id)
    source = InstitutionSource.objects.select_related('institution').get(institution_id=job.institution_id)
    job.counts = job.counts or dict(created=0, updated=0, unchanged=0, flagged=0, failed=0, pages=0)
    job.counts['failed'] = 0
    job.counts['failed_programmes'] = 0
    status, reason = Status.REVIEW, ''
    try:
        if not source.official_url:
            reason = discover_missing(source)
        if not source.official_url:
            issue(job, 'official_website_missing', reason)
            job.counts['flagged'] = max(job.counts.get('flagged', 0), 1)
        elif source.approval == 'review':
            reason = source.note or 'official_website_requires_administrator_review'
            issue(job, 'official_identity', reason)
            job.counts['flagged'] = max(job.counts.get('flagged', 0), 1)
        else:
            root = validated_url(source.official_url)
            host = urlsplit(root).hostname.removeprefix('www.')
            allowed = {host, *source.allowed_hosts}
            fetcher = SafeFetcher(allowed, refresh=job.run.refresh)
            state = job.state
            signature = hashlib.sha256(json.dumps([root, source.seed_urls, sorted(source.allowed_hosts)], sort_keys=True).encode()).hexdigest()
            legacy_source_changed = state and 'source_signature' not in state and job.started_at and source.updated_at > job.started_at
            if legacy_source_changed or state.get('source_signature', signature) != signature:
                state = {}  # A corrected source must not resume an obsolete site's queue or identity check.
            if not state:
                state = {'queue': [root, *source.seed_urls], 'visited': [], 'identity_checked': source.approval == 'approved', 'candidates': 0}
            state['source_signature'] = signature
            job.state = state
            job.counts = job.counts or dict(created=0, updated=0, unchanged=0, flagged=0, failed=0, pages=0)
            deadline, processed = time.monotonic() + site_seconds, 0
            while state['queue'] and processed < job.run.max_pages and time.monotonic() < deadline:
                if not checkpoint(job, token):
                    return  # Lease ownership was lost; this worker may not write further progress.
                raw_url = state['queue'][0]
                try:
                    url = validated_url(raw_url)
                    if not host_allowed(url, allowed):
                        raise FetchError('discovered_cross_domain_source_requires_approval')
                    if url in state['visited']:
                        state['queue'].pop(0)
                        continue
                    document = fetcher.fetch(url)
                    extracted = extract(document, expected=state.get('programme_links', {}).get(url))
                    state.setdefault('programme_links', {}).update({key: value for key, value in extracted.programme_links.items() if len(key) < 1500})
                    if 'javascript_rendering_or_manual_source_required' in extracted.issues and getattr(settings, 'PROGRAMME_IMPORT_BROWSER_ENABLED', False):
                        from .render import render_official
                        extracted = extract(render_official(fetcher, document))
                    if not state['identity_checked']:
                        if not identity_matches(job.institution.name, extracted):
                            issue(job, 'identity_mismatch', 'Stored website could not be matched confidently to the institution name. Administrator confirmation required.', url)
                            source.approval, source.note = 'review', 'stored_website_identity_mismatch'
                            source.save(update_fields=['approval', 'note', 'updated_at'])
                            reason = 'stored_website_identity_mismatch'
                            break
                        state['identity_checked'] = True
                        if source.approval == 'pending':
                            source.approval, source.note = 'stored', 'institution_page_identity_confirmed'
                            source.save(update_fields=['approval', 'note', 'updated_at'])
                    page_status = 'completed'
                    content_hash = hashlib.sha256(document.body).hexdigest()
                    progress = state.setdefault('candidate_progress', {}).setdefault(url, {'hash': content_hash, 'offset': 0})
                    if progress['hash'] != content_hash:
                        progress.update(hash=content_hash, offset=0)
                    interrupted = False
                    for index, candidate in enumerate(extracted.candidates[progress['offset']:], start=progress['offset']):
                        if time.monotonic() >= deadline:
                            interrupted = True
                            break
                        try:
                            outcome = save_candidate(job, candidate)
                            job.counts[outcome] = job.counts.get(outcome, 0) + 1
                            state['candidates'] += 1
                        except Exception as error:
                            issue(job, 'candidate_storage_failed', f'A programme candidate could not be stored ({type(error).__name__}); other records were preserved.', url)
                            job.counts['failed_programmes'] = job.counts.get('failed_programmes', 0) + 1
                        progress['offset'] = index + 1
                        if index % 10 == 0 and not checkpoint(job, token):
                            return
                    if interrupted:
                        checkpoint(job, token)
                        break
                    for problem in extracted.issues:
                        issue(job, problem, 'This source needs an alternative accessible document or manual review.', url)
                        job.counts['flagged'] += 1
                    known = set(state['visited']) | set(state['queue'])
                    for link in extracted.links:
                        try:
                            link = validated_url(link)
                            if not host_allowed(link, allowed):
                                if RELEVANT.search(urlsplit(link).path):
                                    issue(job, 'external_source_link', 'Relevant linked host needs explicit administrator approval before fetching.', link)
                                continue
                            if link not in known:
                                if len(state['queue']) < 400:
                                    state['queue'].append(link)
                                    known.add(link)
                                else:
                                    issue(job, 'discovery_queue_limit', 'Discovery queue reached its limit; add focused official seed URLs for uncovered faculties or programmes.', url)
                        except FetchError:
                            continue
                    if processed == 0 and '/sitemap.xml' not in url and not state.get('sitemap_queued'):
                        sitemap = urljoin(root, '/sitemap.xml')
                        if sitemap not in known:
                            state['queue'].append(sitemap)
                        state['sitemap_queued'] = True
                    ImportPage.objects.update_or_create(job=job, url=url, defaults=dict(status=page_status,
                        content_hash=content_hash, programmes_found=len(extracted.candidates), reason=''))
                except FetchError as error:
                    safe_reason = str(error)  # FetchError only contains fixed codes, never credentials or response text.
                    ImportPage.objects.update_or_create(job=job, url=raw_url[:1500], defaults=dict(status='failed', reason=safe_reason))
                    job.counts['failed'] += 1
                    if not state['identity_checked']:
                        reason = safe_reason
                        break
                except Exception:
                    # Do not log exception values: DB drivers and third-party parsers may include credentials or document text.
                    ImportPage.objects.update_or_create(job=job, url=raw_url[:1500], defaults=dict(status='failed', reason='document_parse_or_storage_failed'))
                    job.counts['failed'] += 1
                state['visited'].append(raw_url)
                state['queue'].pop(0)
                processed += 1
                job.counts['pages'] += 1
                checkpoint(job, token)
            issues = job.issues.filter(resolved=False).count()
            job.counts['flagged'] = max(job.counts['flagged'], issues)
            if reason == 'stored_website_identity_mismatch':
                status = Status.REVIEW
            elif not state['identity_checked']:
                status = Status.FAILED
                reason = reason or 'official_website_unreachable'
            elif not state['candidates']:
                if job.counts['failed'] and not job.pages.filter(status='completed').exists():
                    status, reason = Status.FAILED, 'all_source_requests_failed_check_page_history'
                else:
                    status = Status.REVIEW
                    reason = 'no_confident_programme_data_found_review_sources_or_rendered_page'
            elif state['queue'] or job.counts['failed'] or issues:
                status = Status.PARTIAL
                reason = 'crawl_budget_remaining_resume_available' if state['queue'] else 'some_sources_or_conflicts_require_review'
            else:
                status, reason = Status.COMPLETED, ''
    except FetchError as error:
        status, reason = Status.REVIEW, str(error)
    except Exception:
        status, reason = Status.FAILED, 'internal_job_error_details_withheld_for_credential_safety'
    finally:
        ImportAttempt.objects.filter(job_id=job_id, number=job.attempts).update(status=status, reason=reason[:1000], counts=job.counts, finished_at=timezone.now())
        ImportJob.objects.filter(pk=job_id, lease_token=token).update(status=status, reason=reason[:1000],
            counts=job.counts, state=job.state, finished_at=timezone.now(), lease_until=None, lease_token=None, updated_at=timezone.now())
        close_old_connections()


def tick_schedules():
    for schedule_id in ImportSchedule.objects.filter(enabled=True, next_run_at__lte=timezone.now()).values_list('id', flat=True):
        with transaction.atomic():
            schedule = ImportSchedule.objects.select_for_update().get(pk=schedule_id)
            if not schedule.enabled or schedule.next_run_at > timezone.now():
                continue
            if schedule.last_run_id and schedule.last_run.jobs.filter(status__in=[Status.PENDING, Status.PROCESSING]).exists():
                continue
            schedule.last_run = create_run([schedule.institution_id] if schedule.institution_id else None, refresh=True)
            schedule.next_run_at = timezone.now() + timedelta(days=schedule.interval_days)
            schedule.save(update_fields=['last_run', 'next_run_at'])


def work_batch(run_id=None, batch_size=4, workers=4, site_seconds=90):
    WorkerHeartbeat.objects.update_or_create(name='programme-worker', defaults={'last_seen_at': timezone.now()})
    claims = claim_jobs(run_id, min(batch_size, 20))
    def work_one(job_id, token):
        from django.db import connections
        try:
            process_job(job_id, token, site_seconds)
        except Exception:
            ImportJob.objects.filter(pk=job_id, lease_token=token).update(status=Status.FAILED, reason='worker_setup_or_database_error_retry_available', lease_until=None, lease_token=None, finished_at=timezone.now())
        finally:
            # Thread pools are recreated per batch. Do not leak remote DB connections from retired threads.
            connections.close_all()
    with ThreadPoolExecutor(max_workers=max(1, min(workers, 8))) as executor:
        futures = [executor.submit(work_one, job_id, token) for job_id, token in claims]
        for future in futures:
            future.result()
    for run in set(ImportJob.objects.filter(pk__in=[claim[0] for claim in claims]).values_list('run_id', flat=True)):
        update_run(run)
    return len(claims)
