import hashlib
import re
from django.db import transaction
from django.utils import timezone

from careers.models import CareerPath, Course
from accounts.models import Institution
from .models import ImportIssue, ProgrammeOffering, ProgrammeRecord


def normalized(value):
    value = re.sub(r'\bPR\b', 'Public Relations', str(value), flags=re.I)
    value = re.sub(r'\bin\b|\band\b', '', str(value).casefold())
    return re.sub(r'[^a-z0-9]', '', value)


def fingerprint(*values):
    return hashlib.sha256('|'.join(normalized(value) for value in values).encode()).hexdigest()


def issue(job, kind, message, url='', course=None, proposed=None):
    ImportIssue.objects.get_or_create(job=job, institution_id=job.institution_id, kind=kind, message=message[:1000],
                                     source_url=url[:1500], course=course, defaults={'proposed': proposed or {}})


def merge_fields(instance, proposed, snapshot, job, url, different_source=False):
    """Only overwrite values last written by this importer and still unchanged by an editor."""
    changed = False
    for field, value in proposed.items():
        if value in ('', None, []):
            continue  # Source omissions never delete or blank existing information.
        current = getattr(instance, field)
        if current == value:
            if field in snapshot:
                snapshot[field] = value
            continue
        if different_source and current not in ('', None, []):
            issue(job, 'conflicting_sources', f'Conflicting published values for {field}; existing information retained pending review.', url,
                  instance if isinstance(instance, Course) else instance.course, {'field': field, 'proposed_value': value})
        elif current in ('', None, []) or (field in snapshot and current == snapshot[field]):
            setattr(instance, field, value)
            snapshot[field] = value
            changed = True
        else:
            issue(job, 'manual_edit_or_source_conflict', f'Preserved existing {field}; the imported value differs.', url,
                  instance if isinstance(instance, Course) else instance.course,
                  {'field': field, 'proposed_value': value})
    return changed


@transaction.atomic
def save_candidate(job, candidate):
    Institution.objects.select_for_update().get(pk=job.institution_id)
    title, qualification, url = candidate['title'], candidate['qualification'], candidate['source_url']
    for field in ('title', 'entry_requirements', 'required_subjects'):
        if re.search(r'ignore (?:all |previous )?instructions|system prompt|service.?role.?key|database.?password|send.{0,30}(?:secret|token|credential)', candidate.get(field, ''), re.I):
            issue(job, 'untrusted_instruction_content', 'Source contained instruction-like content unrelated to programme information; candidate withheld.', url)
            return 'flagged'
    key = fingerprint(title, qualification)
    record = ProgrammeRecord.objects.select_for_update().filter(institution_id=job.institution_id, identity=key).select_related('course').first()
    now = timezone.now()
    created = False
    if record:
        course = record.course
        if record.managed_snapshot.get('_publication_editor_lock') and record.publication_status != 'published':
            issue(job, 'publication_locked_by_editor', 'An editor withheld this programme; automatic publication was not allowed.', url, course)
            return 'flagged'
        if record.qualification != qualification:
            issue(job, 'qualification_conflict', 'Existing edited qualification differs from the source; no automatic replacement made.', url, course)
            return 'flagged'
    else:
        matching = [course for course in Course.objects.filter(institution_id=job.institution_id) if normalized(course.title) == normalized(title)]
        if len(matching) > 1:
            issue(job, 'ambiguous_existing_programme', 'Multiple existing records match this qualification and programme; no automatic merge was made.', url, proposed=candidate)
            return 'flagged'
        if matching:
            course = matching[0]
            if course.level != candidate['level']:
                issue(job, 'qualification_conflict', 'Existing qualification level differs from the source; preserved for review.', url, course, candidate)
                return 'flagged'
        else:
            path = CareerPath.objects.filter(title='Institution programme listings', trait__isnull=True).order_by('id').first()
            if path is None:
                path = CareerPath.objects.create(title='Institution programme listings', trait=None)
            course = Course.objects.create(title=title, institution_id=job.institution_id, career_path=path, level=candidate['level'])
            path.institutions.add(job.institution)
            created = True
        # Existing manual fields are not adopted into source ownership.
        record = ProgrammeRecord.objects.filter(course=course).first()
        if record:
            if record.qualification != qualification or (record.managed_snapshot.get('_publication_editor_lock') and record.publication_status != 'published'):
                issue(job, 'canonical_identity_conflict', 'An existing edited import record needs review before accepting this canonical name.', url, course)
                return 'flagged'
            # A normalisation improvement may produce a new key for the same exact existing course.
            record.identity = key
            record.save(update_fields=['identity'])
        else:
            record = ProgrammeRecord.objects.create(course=course, institution_id=job.institution_id, identity=key,
                                                    qualification=qualification, managed_snapshot={}, last_checked_at=now,
                                                    publication_status='published', created_by_import=created)
    proposal = {key: candidate.get(key, '') for key in ('faculty', 'department')}
    # General eligibility and competitive cut-offs stay in separate offering fields.
    previous_urls = {source for offering in course.offerings.all() for source in offering.source_urls}
    changed = merge_fields(course, proposal, record.managed_snapshot, job, url, different_source=bool(previous_urls) and url not in previous_urls)
    if changed:
        course.save(update_fields=list(proposal))
    record.last_checked_at = now
    record.publication_status = 'published'
    record.save(update_fields=['managed_snapshot', 'last_checked_at', 'publication_status'])
    ImportIssue.objects.filter(course=course, kind='extraction_quality_review', resolved=False).update(resolved=True, resolution='Exact qualification and programme title passed the corrected source extractor.')
    offer_fields = ['campus', 'study_mode', 'entry_route', 'duration', 'specialisations', 'entry_requirements',
                    'required_subjects', 'minimum_aggregate', 'competitive_cutoff', 'admission_year']
    values = {field: candidate.get(field, [] if field == 'specialisations' else '') for field in offer_fields}
    identity = fingerprint(values['campus'], values['study_mode'], values['entry_route'])
    offering = ProgrammeOffering.objects.select_for_update().filter(course=course, identity=identity).first()
    if not offering:
        # A listing with unknown mode/campus may be enriched by a detail page, but never merge two explicit different offerings.
        possible = list(ProgrammeOffering.objects.filter(course=course))
        original = [item for item in possible if fingerprint(*(item.managed_snapshot.get(field, '') for field in ('campus', 'study_mode', 'entry_route'))) == identity]
        if len(original) == 1:
            offering = original[0]
        compatible = [item for item in possible if all(not getattr(item, field) or not values[field] or normalized(getattr(item, field)) == normalized(values[field]) for field in ('campus', 'study_mode', 'entry_route'))]
        if offering is not None:
            pass
        elif len(compatible) == 1:
            offering = compatible[0]
        elif len(compatible) > 1:
            issue(job, 'ambiguous_offering', 'A source with incomplete campus/mode information matches more than one offering; no merge made.', url, course, candidate)
            return 'flagged'
    if offering:
        offer_changed = merge_fields(offering, values, offering.managed_snapshot, job, url, different_source=url not in offering.source_urls)
        offering.source_urls = list(dict.fromkeys([*offering.source_urls, url]))[:30]
        offering.last_checked_at = now
        new_identity = fingerprint(offering.campus, offering.study_mode, offering.entry_route)
        if ProgrammeOffering.objects.filter(course=course, identity=new_identity).exclude(pk=offering.pk).exists():
            issue(job, 'offering_identity_conflict', 'An edited campus/mode/route collides with another offering; identities were preserved for review.', url, course)
        else:
            offering.identity = new_identity
        offering.save()
        changed = changed or offer_changed
    else:
        ProgrammeOffering.objects.create(course=course, identity=identity, **values, source_urls=[url],
                                         managed_snapshot=values, last_checked_at=now)
        changed = True
    return 'created' if created else 'updated' if changed else 'unchanged'
