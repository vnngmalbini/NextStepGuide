import re
import unicodedata

from django.db import migrations, models


def normalize_name(name):
    normalized = unicodedata.normalize('NFKD', name).casefold()
    normalized = ''.join(character for character in normalized if not unicodedata.combining(character))
    return ''.join(re.findall(r'[a-z0-9]+', normalized))


def expected_category(name):
    compact_name = normalize_name(name)
    if 'nursing' in compact_name or 'midwifery' in compact_name:
        return 'nursing_training_college'
    if 'technicaluniversity' in compact_name:
        return 'technical_university'
    if 'collegeofeducation' in compact_name:
        return 'college_of_education'
    if any(term in compact_name for term in ('seniorhigh', 'secondaryschool', 'shs', 'shts')):
        return 'school'
    if 'university' in compact_name:
        return 'university'
    return None


def move_many_to_many(apps, database, duplicate, canonical):
    related_model = type(duplicate)
    for model in apps.get_models():
        for field in model._meta.local_many_to_many:
            through = field.remote_field.through
            source_name = field.m2m_field_name()
            target_name = field.m2m_reverse_field_name()
            source_field = through._meta.get_field(source_name)
            target_field = through._meta.get_field(target_name)
            if model == related_model:
                related_ids = list(
                    through.objects.using(database)
                    .filter(**{source_field.attname: duplicate.pk})
                    .values_list(target_field.attname, flat=True)
                )
                additions = [
                    through(**{
                        source_field.attname: canonical.pk,
                        target_field.attname: related_id,
                    })
                    for related_id in related_ids
                ]
                through.objects.using(database).bulk_create(additions, ignore_conflicts=True)
                through.objects.using(database).filter(**{source_field.attname: duplicate.pk}).delete()
            elif field.remote_field.model == related_model:
                related_ids = list(
                    through.objects.using(database)
                    .filter(**{target_field.attname: duplicate.pk})
                    .values_list(source_field.attname, flat=True)
                )
                additions = [
                    through(**{
                        source_field.attname: related_id,
                        target_field.attname: canonical.pk,
                    })
                    for related_id in related_ids
                ]
                through.objects.using(database).bulk_create(additions, ignore_conflicts=True)
                through.objects.using(database).filter(**{target_field.attname: duplicate.pk}).delete()


def merge_fee(apps, database, duplicate, canonical):
    Fee = apps.get_model('accounts', 'AdmissionApplicationFee')
    existing = Fee.objects.using(database).filter(
        institution_id=canonical.pk,
        intake=duplicate.intake,
        applicant_category=duplicate.applicant_category,
    ).first()
    if existing is None:
        Fee.objects.using(database).filter(pk=duplicate.pk).update(institution_id=canonical.pk)
        return

    notes = [note for note in (existing.notes, duplicate.notes) if note]
    if duplicate.source_url != existing.source_url:
        notes.append(f'Additional source from merged duplicate: {duplicate.source_url}')
    if duplicate.application_url and duplicate.application_url != existing.application_url:
        notes.append(f'Additional application URL from merged duplicate: {duplicate.application_url}')

    status = existing.status
    if duplicate.status == 'conflict' or existing.status == 'conflict':
        status = 'conflict'
    elif duplicate.status == 'current' or existing.status == 'current':
        status = 'current'
    if existing.amount is not None and duplicate.amount is not None and (
        existing.amount != duplicate.amount or existing.currency != duplicate.currency
    ):
        status = 'conflict'
        notes.append(
            f'Conflicting merged fees: {existing.amount} {existing.currency} and '
            f'{duplicate.amount} {duplicate.currency}.'
        )

    Fee.objects.using(database).filter(pk=existing.pk).update(
        status=status,
        amount=existing.amount if existing.amount is not None else duplicate.amount,
        currency=existing.currency or duplicate.currency,
        application_url=existing.application_url or duplicate.application_url,
        checked_on=max(existing.checked_on, duplicate.checked_on),
        notes='\n'.join(dict.fromkeys(notes)),
    )
    duplicate.delete(using=database)


def merge_institution_source(apps, database, duplicate, canonical):
    Source = apps.get_model('programme_imports', 'InstitutionSource')
    source = Source.objects.using(database).filter(institution_id=duplicate.pk).first()
    if source is None:
        return
    existing = Source.objects.using(database).filter(institution_id=canonical.pk).first()
    if existing is None:
        Source.objects.using(database).filter(pk=source.pk).update(institution_id=canonical.pk)
        return

    approval_rank = {'review': 0, 'pending': 1, 'stored': 2, 'approved': 3}
    approval = max((existing.approval, source.approval), key=lambda value: approval_rank.get(value, 0))
    candidate_urls = list(dict.fromkeys([
        *existing.candidate_urls,
        *source.candidate_urls,
        *([source.official_url] if source.official_url and source.official_url != existing.official_url else []),
    ]))
    notes = [note for note in (existing.note, source.note) if note]
    Source.objects.using(database).filter(pk=existing.pk).update(
        official_url=existing.official_url or source.official_url,
        approval=approval,
        seed_urls=list(dict.fromkeys([*existing.seed_urls, *source.seed_urls])),
        allowed_hosts=list(dict.fromkeys([*existing.allowed_hosts, *source.allowed_hosts])),
        candidate_urls=candidate_urls,
        note='\n'.join(dict.fromkeys(notes)),
        approved_by_id=existing.approved_by_id or source.approved_by_id,
        updated_at=max(existing.updated_at, source.updated_at),
    )
    source.delete(using=database)


def merge_import_job(apps, database, duplicate, canonical):
    ImportJob = apps.get_model('programme_imports', 'ImportJob')
    ImportPage = apps.get_model('programme_imports', 'ImportPage')
    ImportAttempt = apps.get_model('programme_imports', 'ImportAttempt')
    ImportIssue = apps.get_model('programme_imports', 'ImportIssue')
    ImportRun = apps.get_model('programme_imports', 'ImportRun')
    jobs = list(
        ImportJob.objects.using(database)
        .filter(institution_id=duplicate.pk)
        .order_by('run_id', 'pk')
    )
    status_rank = {
        'pending': 0, 'failed': 1, 'processing': 2,
        'awaiting_review': 3, 'partially_completed': 4, 'completed': 5,
    }

    for job in jobs:
        existing = ImportJob.objects.using(database).filter(
            run_id=job.run_id, institution_id=canonical.pk,
        ).first()
        if existing is None:
            ImportJob.objects.using(database).filter(pk=job.pk).update(institution_id=canonical.pk)
            continue

        pages = ImportPage.objects.using(database).filter(job_id=job.pk).order_by('pk')
        for page in pages:
            existing_page = ImportPage.objects.using(database).filter(
                job_id=existing.pk, url=page.url,
            ).first()
            if existing_page is None:
                ImportPage.objects.using(database).filter(pk=page.pk).update(job_id=existing.pk)
                continue
            latest = max((existing_page, page), key=lambda item: item.checked_at)
            ImportPage.objects.using(database).filter(pk=existing_page.pk).update(
                status=latest.status,
                reason=latest.reason or existing_page.reason or page.reason,
                content_hash=latest.content_hash or existing_page.content_hash or page.content_hash,
                programmes_found=max(existing_page.programmes_found, page.programmes_found),
                checked_at=max(existing_page.checked_at, page.checked_at),
            )
            page.delete(using=database)

        next_attempt = (
            ImportAttempt.objects.using(database)
            .filter(job_id=existing.pk)
            .order_by('-number')
            .values_list('number', flat=True)
            .first() or 0
        )
        for attempt in ImportAttempt.objects.using(database).filter(job_id=job.pk).order_by('number', 'pk'):
            next_attempt += 1
            ImportAttempt.objects.using(database).filter(pk=attempt.pk).update(
                job_id=existing.pk, number=next_attempt,
            )
        ImportIssue.objects.using(database).filter(job_id=job.pk).update(job_id=existing.pk)

        merged_counts = dict(existing.counts or {})
        for key, value in (job.counts or {}).items():
            previous = merged_counts.get(key)
            if previous is None:
                merged_counts[key] = value
            elif isinstance(previous, (int, float)) and isinstance(value, (int, float)):
                merged_counts[key] = max(previous, value)
        merged_state = {**(job.state or {}), **(existing.state or {})}
        reasons = [reason for reason in (existing.reason, job.reason) if reason]
        fields = {
            'status': max(
                (existing.status, job.status),
                key=lambda value: status_rank.get(value, 0),
            ),
            'attempts': existing.attempts + job.attempts,
            'state': merged_state,
            'counts': merged_counts,
            'reason': '\n'.join(dict.fromkeys(reasons)),
            'lease_token': existing.lease_token or job.lease_token,
            'lease_until': max(
                (value for value in (existing.lease_until, job.lease_until) if value),
                default=None,
            ),
            'started_at': min(
                (value for value in (existing.started_at, job.started_at) if value),
                default=None,
            ),
            'finished_at': max(
                (value for value in (existing.finished_at, job.finished_at) if value),
                default=None,
            ),
            'updated_at': max(existing.updated_at, job.updated_at),
        }
        ImportJob.objects.using(database).filter(pk=existing.pk).update(**fields)
        job.delete(using=database)
        run = ImportRun.objects.using(database).filter(pk=job.run_id).first()
        if run:
            ImportRun.objects.using(database).filter(pk=run.pk).update(total=max(0, run.total - 1))


def merge_course_group(apps, database, courses, institution):
    Course = apps.get_model('careers', 'Course')
    ProgrammeRecord = apps.get_model('programme_imports', 'ProgrammeRecord')
    ProgrammeOffering = apps.get_model('programme_imports', 'ProgrammeOffering')
    career_path_ids = {course.career_path_id for course in courses}
    canonical = max(
        courses,
        key=lambda course: (
            course.institution_id == institution.pk,
            sum(bool(getattr(course, field)) for field in (
                'faculty', 'department', 'description', 'entry_requirements',
                'core_requirements', 'elective_requirements', 'cutoff_point',
                'cutoff_source_url',
            )),
            course.pk,
        ),
    )

    merge_fields = [
        field.name for field in Course._meta.concrete_fields
        if not field.primary_key and field.name not in {'institution', 'career_path'}
    ]
    for duplicate in courses:
        if duplicate.pk == canonical.pk:
            continue
        for field in merge_fields:
            existing_value = getattr(canonical, field)
            duplicate_value = getattr(duplicate, field)
            if not existing_value and duplicate_value:
                setattr(canonical, field, duplicate_value)
            elif field == 'career_opportunities':
                canonical.career_opportunities = list(dict.fromkeys([
                    *(existing_value or []),
                    *(duplicate_value or []),
                ]))
        move_many_to_many(apps, database, duplicate, canonical)

        duplicate_record = ProgrammeRecord.objects.using(database).filter(course_id=duplicate.pk).first()
        existing_record = ProgrammeRecord.objects.using(database).filter(course_id=canonical.pk).first()
        if duplicate_record and existing_record:
            snapshot = {**(duplicate_record.managed_snapshot or {}), **(existing_record.managed_snapshot or {})}
            status = 'published' if 'published' in (existing_record.publication_status, duplicate_record.publication_status) else existing_record.publication_status
            ProgrammeRecord.objects.using(database).filter(pk=existing_record.pk).update(
                institution_id=institution.pk,
                qualification=existing_record.qualification or duplicate_record.qualification,
                managed_snapshot=snapshot,
                last_checked_at=max(existing_record.last_checked_at, duplicate_record.last_checked_at),
                publication_status=status,
                created_by_import=existing_record.created_by_import or duplicate_record.created_by_import,
            )
            duplicate_record.delete(using=database)
        elif duplicate_record:
            ProgrammeRecord.objects.using(database).filter(pk=duplicate_record.pk).update(
                course_id=canonical.pk, institution_id=institution.pk,
            )

        for offering in ProgrammeOffering.objects.using(database).filter(course_id=duplicate.pk):
            existing_offering = ProgrammeOffering.objects.using(database).filter(
                course_id=canonical.pk, identity=offering.identity,
            ).first()
            if existing_offering is None:
                ProgrammeOffering.objects.using(database).filter(pk=offering.pk).update(course_id=canonical.pk)
                continue
            offering_fields = [
                field.name for field in ProgrammeOffering._meta.concrete_fields
                if not field.primary_key and field.name not in {'course', 'identity', 'source_urls', 'specialisations', 'managed_snapshot', 'last_checked_at'}
            ]
            updates = {
                field: getattr(existing_offering, field) or getattr(offering, field)
                for field in offering_fields
            }
            updates.update({
                'source_urls': list(dict.fromkeys([*existing_offering.source_urls, *offering.source_urls])),
                'specialisations': list(dict.fromkeys([*existing_offering.specialisations, *offering.specialisations])),
                'managed_snapshot': {**(offering.managed_snapshot or {}), **(existing_offering.managed_snapshot or {})},
                'last_checked_at': max(existing_offering.last_checked_at, offering.last_checked_at),
            })
            ProgrammeOffering.objects.using(database).filter(pk=existing_offering.pk).update(**updates)
            offering.delete(using=database)

        for model in apps.get_models():
            if model in (ProgrammeRecord, ProgrammeOffering):
                continue
            for field in model._meta.local_fields:
                if field.remote_field and field.remote_field.model == Course:
                    model.objects.using(database).filter(
                        **{field.attname: duplicate.pk}
                    ).update(**{field.attname: canonical.pk})
        duplicate.delete(using=database)

    for path_id in career_path_ids:
        CareerPath = apps.get_model('careers', 'CareerPath')
        path = CareerPath.objects.using(database).filter(pk=path_id).first()
        if path:
            path.institutions.add(institution)
    Course.objects.using(database).filter(pk=canonical.pk).update(
        institution_id=institution.pk,
        **{field: getattr(canonical, field) for field in merge_fields},
    )


def merge_courses(apps, database, duplicate, canonical):
    Course = apps.get_model('careers', 'Course')
    ProgrammeRecord = apps.get_model('programme_imports', 'ProgrammeRecord')
    groups = {}
    for course in Course.objects.using(database).filter(
        institution_id__in=(duplicate.pk, canonical.pk)
    ):
        record = ProgrammeRecord.objects.using(database).filter(course_id=course.pk).first()
        key = ('programme', record.identity) if record else (
            'course', normalize_name(course.title), course.level, course.career_path_id,
        )
        groups.setdefault(key, []).append(course)

    for courses in groups.values():
        if len(courses) > 1:
            merge_course_group(apps, database, courses, canonical)
    Course.objects.using(database).filter(institution_id=duplicate.pk).update(institution_id=canonical.pk)


def merge_related_records(apps, database, duplicate, canonical):
    Fee = apps.get_model('accounts', 'AdmissionApplicationFee')
    for fee in list(Fee.objects.using(database).filter(institution_id=duplicate.pk)):
        merge_fee(apps, database, fee, canonical)
    merge_institution_source(apps, database, duplicate, canonical)
    merge_import_job(apps, database, duplicate, canonical)
    merge_courses(apps, database, duplicate, canonical)


def merge_institutions(apps, schema_editor):
    database = schema_editor.connection.alias
    Institution = apps.get_model('accounts', 'Institution')
    groups = {}
    institutions = list(Institution.objects.using(database).order_by('created_at', 'pk'))

    for institution in institutions:
        key = normalize_name(institution.name)
        groups.setdefault(key, []).append(institution)

    for group in groups.values():
        expected_type = expected_category(group[0].name)
        ordered = sorted(
            group,
            key=lambda item: (
                item.type == expected_type if expected_type else True,
                '\ufffd' not in item.name,
                sum(bool(getattr(item, field)) for field in (
                    'region', 'location', 'logo_url', 'description',
                    'website_url', 'application_url', 'verification_source',
                )),
                item.created_at,
            ),
            reverse=True,
        )
        canonical = ordered[0]

        if expected_type:
            canonical.type = expected_type
        canonical.name = ' '.join(max(
            group,
            key=lambda item: ('\ufffd' not in item.name, len(item.name), item.created_at),
        ).name.split())

        fields = [
            field.name for field in Institution._meta.concrete_fields
            if not field.primary_key and field.name not in {'created_at', 'normalized_name', 'type', 'name'}
        ]
        for field in fields:
            if getattr(canonical, field):
                continue
            for item in ordered[1:]:
                value = getattr(item, field)
                if value:
                    setattr(canonical, field, value)
                    break

        Institution.objects.using(database).filter(pk=canonical.pk).update(
            name=canonical.name,
            type=canonical.type,
            **{field: getattr(canonical, field) for field in fields},
        )

        for duplicate in ordered[1:]:
            merge_related_records(apps, database, duplicate, canonical)
            move_many_to_many(apps, database, duplicate, canonical)
            for model in apps.get_models():
                for field in model._meta.local_fields:
                    if field.remote_field and field.remote_field.model == Institution:
                        model.objects.using(database).filter(
                            **{field.attname: duplicate.pk}
                        ).update(**{field.attname: canonical.pk})
            duplicate.delete(using=database)

    for institution in Institution.objects.using(database).iterator():
        Institution.objects.using(database).filter(pk=institution.pk).update(
            normalized_name=normalize_name(institution.name)
        )


def flush_deferred_constraints(apps, schema_editor):
    if schema_editor.connection.vendor == 'postgresql':
        with schema_editor.connection.cursor() as cursor:
            cursor.execute('SET CONSTRAINTS ALL IMMEDIATE')


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0015_admission_application_fees'),
        ('careers', '0011_quizresponse_answers_quizresponse_profile_and_more'),
        ('programme_imports', '0003_programmerecord_publication'),
    ]

    operations = [
        migrations.AddField(
            model_name='institution',
            name='normalized_name',
            field=models.CharField(blank=True, default='', editable=False, max_length=255),
        ),
        migrations.RunPython(merge_institutions, migrations.RunPython.noop),
        migrations.RunPython(flush_deferred_constraints, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='institution',
            name='normalized_name',
            field=models.CharField(editable=False, max_length=255, unique=True),
        ),
    ]
