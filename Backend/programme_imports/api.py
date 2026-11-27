from urllib.parse import urlsplit
from django.db.models import Count
from django.utils import timezone
from rest_framework import serializers, viewsets, status
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import APIException
from datetime import timedelta

from common.permissions import IsAdmin
from .fetch import FetchError, validated_url
from .models import ImportIssue, ImportJob, ImportPage, ImportRun, ImportSchedule, InstitutionSource, ProgrammeOffering, Status, WorkerHeartbeat
from .runner import create_run, run_summary, update_run


class SourceSerializer(serializers.ModelSerializer):
    institution_name = serializers.CharField(source='institution.name', read_only=True)

    class Meta:
        model = InstitutionSource
        fields = ['id', 'institution', 'institution_name', 'official_url', 'approval', 'seed_urls', 'allowed_hosts', 'candidate_urls', 'note', 'updated_at']
        read_only_fields = ['institution', 'candidate_urls', 'note', 'updated_at']

    def validate(self, attrs):
        try:
            if attrs.get('official_url'):
                attrs['official_url'] = validated_url(attrs['official_url'])
            seeds = attrs.get('seed_urls', [])
            if not isinstance(seeds, list) or len(seeds) > 30 or not all(isinstance(url, str) for url in seeds):
                raise serializers.ValidationError({'seed_urls': 'Provide at most 30 public source URLs.'})
            if 'seed_urls' in attrs:
                attrs['seed_urls'] = [validated_url(url) for url in seeds]
            hosts = attrs.get('allowed_hosts', [])
            if not isinstance(hosts, list) or len(hosts) > 10 or not all(isinstance(host, str) for host in hosts):
                raise serializers.ValidationError({'allowed_hosts': 'Provide at most 10 explicitly approved hostnames.'})
            if 'allowed_hosts' in attrs:
                attrs['allowed_hosts'] = [urlsplit(validated_url('https://' + host + '/')).hostname for host in hosts]
        except FetchError as error:
            raise serializers.ValidationError({'official_url': str(error)}) from None
        if 'official_url' in attrs and attrs['official_url'] != self.instance.official_url:
            attrs['approval'] = 'approved' if attrs.get('approval') == 'approved' else 'pending'
        if attrs.get('approval') == 'approved' and not attrs.get('official_url', self.instance.official_url):
            raise serializers.ValidationError({'official_url': 'An approved source needs a URL.'})
        return attrs

    def update(self, instance, validated_data):
        if validated_data.get('approval') == 'approved':
            instance.approved_by = self.context['request'].user
        return super().update(instance, validated_data)


class SafeImportErrors:
    def handle_exception(self, error):
        if isinstance(error, APIException):
            return super().handle_exception(error)
        return Response({'detail': 'Import operation could not complete. Existing data is preserved; check run history or retry.'}, status=503)


class SourceViewSet(SafeImportErrors, viewsets.ModelViewSet):
    permission_classes = [IsAdmin]
    serializer_class = SourceSerializer
    queryset = InstitutionSource.objects.select_related('institution').order_by('institution__name', 'id')
    http_method_names = ['get', 'patch', 'head', 'options']
    filterset_fields = ['institution', 'approval']


class JobSerializer(serializers.ModelSerializer):
    institution_name = serializers.CharField(source='institution.name', read_only=True)
    source = SourceSerializer(source='institution.programme_source', read_only=True)

    class Meta:
        model = ImportJob
        fields = ['id', 'run', 'institution', 'institution_name', 'status', 'attempts', 'counts', 'reason', 'started_at', 'finished_at', 'updated_at', 'source']


class JobViewSet(SafeImportErrors, viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAdmin]
    serializer_class = JobSerializer
    queryset = ImportJob.objects.select_related('institution', 'institution__programme_source').order_by('id')
    filterset_fields = ['run', 'institution', 'status']

    @action(detail=True, methods=['post'])
    def retry(self, request, pk=None):
        job = self.get_object()
        if job.status == Status.PROCESSING:
            return Response({'detail': 'This institution is currently processing.'}, status=409)
        if job.status == Status.COMPLETED:
            run = create_run([job.institution_id], user=request.user, refresh=True)
            return Response(run_summary(run), status=202)
        if job.status in (Status.REVIEW, Status.FAILED):
            job.state = {}
        job.status, job.reason, job.finished_at = Status.PENDING, '', None
        job.save(update_fields=['status', 'state', 'reason', 'finished_at', 'updated_at'])
        update_run(job.run_id)
        return Response({'detail': 'Queued; the background worker will resume this institution.'}, status=202)

    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):
        job = self.get_object()
        return Response({'pages': list(job.pages.values('url', 'status', 'reason', 'programmes_found', 'checked_at')),
                         'attempts': list(job.history.order_by('-number').values('number', 'status', 'reason', 'counts', 'started_at', 'finished_at')),
                         'issues': list(job.issues.values('id', 'course_id', 'course__title', 'kind', 'message', 'source_url', 'proposed', 'resolved', 'resolution'))})


class RunViewSet(SafeImportErrors, viewsets.ViewSet):
    permission_classes = [IsAdmin]

    def list(self, request):
        return Response([run_summary(run) for run in ImportRun.objects.order_by('-created_at')[:30]])

    def create(self, request):
        ids = request.data.get('institution_ids')
        if ids is not None and (not isinstance(ids, list) or not ids or len(ids) > 2000):
            raise serializers.ValidationError({'institution_ids': 'Provide a non-empty list, or omit it to import every institution.'})
        if ImportRun.objects.filter(status__in=[Status.PENDING, Status.PROCESSING]).exists():
            return Response({'detail': 'An import is already queued or running; use its progress and retry controls.'}, status=409)
        try:
            max_pages = int(request.data.get('max_pages', 20))
            run = create_run(ids, request.user, max_pages=max_pages, refresh=bool(request.data.get('refresh', False)))
        except (ValueError, TypeError):
            raise serializers.ValidationError({'institution_ids': 'Invalid institution identifiers or page budget.'}) from None
        return Response(run_summary(run), status=202)

    def retrieve(self, request, pk=None):
        from django.shortcuts import get_object_or_404
        return Response(run_summary(get_object_or_404(ImportRun, pk=pk)))

    @action(detail=True, methods=['post'])
    def retry_failed(self, request, pk=None):
        jobs = ImportJob.objects.filter(run_id=pk, status=Status.FAILED)
        count = jobs.update(status=Status.PENDING, reason='', state={}, finished_at=None)
        update_run(pk)
        return Response({'queued': count}, status=202)

    @action(detail=True, methods=['post'])
    def resume(self, request, pk=None):
        # Completed institutions are deliberately not restarted.
        count = ImportJob.objects.filter(run_id=pk, status=Status.PARTIAL).update(status=Status.PENDING, reason='', finished_at=None)
        update_run(pk)
        return Response({'queued': count}, status=202)


class IssueSerializer(serializers.ModelSerializer):
    programme_title = serializers.CharField(source='course.title', read_only=True, default='')
    class Meta:
        model = ImportIssue
        fields = ['id', 'institution', 'job', 'course', 'programme_title', 'kind', 'message', 'source_url', 'proposed', 'resolved', 'resolution', 'created_at']
        read_only_fields = ['institution', 'job', 'course', 'kind', 'message', 'source_url', 'proposed', 'created_at']

    def validate(self, attrs):
        if attrs.get('resolved') and not attrs.get('resolution', self.instance.resolution).strip():
            raise serializers.ValidationError({'resolution': 'Record the editorial decision before resolving an issue. Resolution does not automatically overwrite a manual record.'})
        return attrs


class IssueViewSet(SafeImportErrors, viewsets.ModelViewSet):
    permission_classes = [IsAdmin]
    serializer_class = IssueSerializer
    queryset = ImportIssue.objects.order_by('-created_at', '-id')
    http_method_names = ['get', 'patch', 'head', 'options']
    filterset_fields = ['institution', 'job', 'resolved', 'kind']


class ScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImportSchedule
        fields = ['id', 'institution', 'enabled', 'interval_days', 'next_run_at', 'last_run']
        read_only_fields = ['last_run']

    def validate_interval_days(self, value):
        if not 1 <= value <= 365:
            raise serializers.ValidationError('Choose an interval between 1 and 365 days.')
        return value


class ScheduleViewSet(SafeImportErrors, viewsets.ModelViewSet):
    permission_classes = [IsAdmin]
    serializer_class = ScheduleSerializer
    queryset = ImportSchedule.objects.order_by('id')


class OfferingSerializer(serializers.ModelSerializer):
    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['source_urls'] = []
        for url in instance.source_urls:
            try:
                data['source_urls'].append(validated_url(url))
            except FetchError:
                continue
        return data

    class Meta:
        model = ProgrammeOffering
        fields = ['id', 'campus', 'study_mode', 'entry_route', 'duration', 'specialisations', 'entry_requirements',
                  'required_subjects', 'minimum_aggregate', 'competitive_cutoff', 'admission_year', 'source_urls', 'last_checked_at']
        read_only_fields = fields


class ImportHealthView(SafeImportErrors, APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        heartbeat = WorkerHeartbeat.objects.first()
        return Response({'worker_available': bool(heartbeat and heartbeat.last_seen_at > timezone.now() - timedelta(minutes=5)),
                         'last_seen_at': heartbeat.last_seen_at if heartbeat else None})
