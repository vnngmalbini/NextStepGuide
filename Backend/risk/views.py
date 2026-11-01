from datetime import timedelta

from django.conf import settings
from django.db.models import Avg, Count, Q
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import YouthProfile
from common.permissions import IsCounselorOrAdmin

from . import dropout_model
from .dropout_schema import EDUCATION_LEVELS
from .ml import registry
from .models import (
    AcademicRecord,
    AttendanceRecord,
    CounselingSession,
    DropoutRiskAssessment,
    Intervention,
    RiskAssessment,
    RiskIndicator,
)
from .serializers import (
    AcademicRecordSerializer,
    AttendanceRecordSerializer,
    CounselingSessionSerializer,
    InterventionSerializer,
    RiskAssessmentSerializer,
    RiskIndicatorSerializer,
    DropoutAssessmentFollowUpSerializer,
    DropoutPredictionSerializer,
    DropoutRiskAssessmentSerializer,
    split_indicators,
)

# Score bands used to translate a RiskAssessment's numeric risk_score into
# the plain-language level the counselor dashboards display.
_RISK_LEVEL_BANDS = [(75, 'Critical'), (50, 'High'), (25, 'Moderate')]


def _risk_level_for_score(score):
    if score is None:
        return None
    score = float(score)
    for threshold, label in _RISK_LEVEL_BANDS:
        if score >= threshold:
            return label
    return 'Low'


def _attendance_rate(youth, since):
    records = AttendanceRecord.objects.filter(youth=youth, date__gte=since)
    total = records.count()
    if total == 0:
        return None
    present = records.filter(present=True).count()
    return round(present / total * 100, 1)


def _roster_entry(youth):
    latest_assessment = youth.risk_assessments.order_by('-assessed_at').first()
    since = timezone.now().date() - timedelta(days=30)
    return {
        'id': str(youth.id),
        'full_name': youth.full_name,
        'education_level': youth.education_level,
        'institution_name': youth.institution.name if youth.institution_id else None,
        'region': youth.region,
        'district': youth.district,
        'latest_risk_score': latest_assessment.risk_score if latest_assessment else None,
        'risk_level': _risk_level_for_score(latest_assessment.risk_score) if latest_assessment else None,
        'assessed_at': latest_assessment.assessed_at if latest_assessment else None,
        'attendance_rate_30d': _attendance_rate(youth, since),
        'open_interventions_count': Intervention.objects.filter(
            assessment__youth=youth, status__in=[Intervention.Status.PENDING, Intervention.Status.IN_PROGRESS]
        ).count(),
    }


def _roster_entries_bulk(youths):
    """Same shape as _roster_entry, but for a whole roster in ~4 queries
    total instead of ~4 per youth. _roster_entry did a fresh latest-
    assessment lookup + 2 attendance counts + an intervention count for
    every row, which meant a counselor with 50 assigned youth triggered
    ~200 queries just to load their overview page.
    """
    youths = list(youths)
    youth_ids = [y.id for y in youths]
    if not youth_ids:
        return []

    since = timezone.now().date() - timedelta(days=30)

    # Latest assessment per youth: one query for everything, ordered so the
    # first row seen per youth_id (via dict insertion) is the newest.
    latest_by_youth = {}
    for assessment in RiskAssessment.objects.filter(youth_id__in=youth_ids).order_by('-assessed_at').only(
        'youth_id', 'risk_score', 'assessed_at'
    ):
        latest_by_youth.setdefault(assessment.youth_id, assessment)

    attendance_by_youth = {
        row['youth_id']: row
        for row in AttendanceRecord.objects.filter(youth_id__in=youth_ids, date__gte=since)
        .values('youth_id')
        .annotate(total=Count('id'), present=Count('id', filter=Q(present=True)))
    }

    open_interventions_by_youth = {
        row['assessment__youth_id']: row['count']
        for row in Intervention.objects.filter(
            assessment__youth_id__in=youth_ids,
            status__in=[Intervention.Status.PENDING, Intervention.Status.IN_PROGRESS],
        )
        .values('assessment__youth_id')
        .annotate(count=Count('id'))
    }

    entries = []
    for youth in youths:
        latest_assessment = latest_by_youth.get(youth.id)
        attendance = attendance_by_youth.get(youth.id)
        attendance_rate = round(attendance['present'] / attendance['total'] * 100, 1) if attendance else None
        entries.append({
            'id': str(youth.id),
            'full_name': youth.full_name,
            'education_level': youth.education_level,
            'institution_name': youth.institution.name if youth.institution_id else None,
            'region': youth.region,
            'district': youth.district,
            'latest_risk_score': latest_assessment.risk_score if latest_assessment else None,
            'risk_level': _risk_level_for_score(latest_assessment.risk_score) if latest_assessment else None,
            'assessed_at': latest_assessment.assessed_at if latest_assessment else None,
            'attendance_rate_30d': attendance_rate,
            'open_interventions_count': open_interventions_by_youth.get(youth.id, 0),
        })
    return entries


def _roster_queryset(request):
    """Assigned youth for the requesting counselor, or everyone for an admin."""
    if request.user.role == 'admin':
        return YouthProfile.objects.all()
    counselor_profile = getattr(request.user, 'counselor_profile', None)
    if counselor_profile is None:
        return YouthProfile.objects.none()
    return counselor_profile.assigned_youth.all()


def _ensure_youth_in_roster(request, youth):
    """Guards every risk-data *write*. `get_queryset()` on these viewsets
    already scopes reads (and therefore retrieve/update/destroy, which go
    through it via get_object()) to `_roster_queryset()`, but `create` has
    no existing row to filter against, so without this a counselor could
    POST a risk_score/attendance/academic record, or a RiskIndicator/
    Intervention, against a youth (or a youth's assessment) outside their
    roster just by knowing the UUID.
    """
    if not _roster_queryset(request).filter(pk=youth.pk).exists():
        raise PermissionDenied("You don't have access to this youth's record.")


class CounselorRosterView(APIView):
    """A counselor's real assigned-youth roster, enriched with their latest
    risk level and attendance, backs the Counselor Overview and Assigned
    Youth pages, replacing what used to be hardcoded sample rows there.
    """

    permission_classes = [IsCounselorOrAdmin]

    def get(self, request):
        youths = _roster_queryset(request).select_related('institution').order_by('full_name')
        return Response(_roster_entries_bulk(youths))


class CounselorRosterDetailView(APIView):
    permission_classes = [IsCounselorOrAdmin]

    def get(self, request, youth_id):
        try:
            youth = YouthProfile.objects.select_related('institution').get(id=youth_id)
        except YouthProfile.DoesNotExist:
            raise NotFound('Youth not found.')

        if request.user.role != 'admin' and youth not in _roster_queryset(request):
            raise PermissionDenied("You don't have access to this youth's record.")

        entry = _roster_entry(youth)
        entry['risk_assessments'] = RiskAssessmentSerializer(
            youth.risk_assessments.order_by('-assessed_at'), many=True
        ).data
        entry['academic_records'] = AcademicRecordSerializer(
            youth.academic_records.order_by('-recorded_at')[:20], many=True
        ).data
        entry['attendance_records'] = AttendanceRecordSerializer(
            youth.attendance_records.order_by('-date')[:30], many=True
        ).data
        entry['interventions'] = InterventionSerializer(
            Intervention.objects.filter(assessment__youth=youth).order_by('-id'), many=True
        ).data
        return Response(entry)


class CounselorReportsView(APIView):
    """Aggregate, real numbers for the Counselor Reports page: subject-score
    averages, risk-indicator category counts, and a daily attendance rate -
    all computed from this counselor's assigned youth rather than invented.
    """

    permission_classes = [IsCounselorOrAdmin]

    def get(self, request):
        youth_ids = list(_roster_queryset(request).values_list('id', flat=True))

        academic_qs = AcademicRecord.objects.filter(youth_id__in=youth_ids)
        subject_averages = list(
            academic_qs.values('subject').annotate(avg_score=Avg('score')).order_by('-avg_score')
        )

        indicator_qs = RiskIndicator.objects.filter(assessment__youth_id__in=youth_ids)
        risk_indicator_categories = list(
            indicator_qs.values('category').annotate(count=Count('id')).order_by('-count')
        )

        since = timezone.now().date() - timedelta(days=30)
        daily = (
            AttendanceRecord.objects.filter(youth_id__in=youth_ids, date__gte=since)
            .values('date')
            .annotate(present=Count('id', filter=Q(present=True)), total=Count('id'))
            .order_by('date')
        )
        attendance_by_day = [
            {'date': row['date'].isoformat(), 'rate': round(row['present'] / row['total'] * 100, 1)}
            for row in daily
        ]

        return Response({
            'assigned_youth_count': len(youth_ids),
            'subject_averages': subject_averages,
            'risk_indicator_categories': risk_indicator_categories,
            'attendance_by_day': attendance_by_day,
            'recent_academic_records': AcademicRecordSerializer(
                academic_qs.order_by('-recorded_at')[:10], many=True
            ).data,
        })


class DropoutPredictionView(APIView):
    """Run a dropout early-warning assessment for a youth on the requester's
    roster. The response's `assessment_status` says whether it came from an
    approved model, the preliminary checklist, or could not be produced."""

    permission_classes = [IsCounselorOrAdmin]

    def post(self, request):
        serializer = DropoutPredictionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        youth = _roster_queryset(request).filter(id=serializer.validated_data['youth_id']).first()
        if youth is None:
            raise PermissionDenied("You don't have access to this youth's record.")

        level = serializer.validated_data['education_level']
        data = serializer.validated_data['data']
        result = dropout_model.assess(level, data)
        if result['assessment_status'] == dropout_model.UNAVAILABLE:
            # Nothing was assessed, so nothing is recorded.
            return Response({**result, 'id': None, 'saved': False}, status=status.HTTP_200_OK)

        counselor = getattr(request.user, 'counselor_profile', None)
        if counselor is None:
            # Admins can review assessments but do not impersonate a counselor.
            counselor = youth.assigned_counselor
        if counselor is None:
            raise PermissionDenied('Assign a counselor before recording an assessment.')
        if result['model']:
            metadata = {'model': result['model']}
        else:
            metadata = {'checklist': result['model_version']}
        assessment = DropoutRiskAssessment.objects.create(
            youth=youth,
            counselor=counselor,
            education_level=level,
            assessment_type=result['assessment_status'],
            input_data=data,
            risk_probability=result['risk_probability'],
            risk_level=result['risk_category'],
            prediction_horizon_days=result['prediction_horizon_days'],
            risk_factors=result['contributing_indicators'] + result['observed_circumstances'],
            recommendations=result['recommendations'],
            limitations=result['limitations'],
            model_version=result['model_version'],
            assessment_metadata=metadata,
        )
        response = DropoutRiskAssessmentSerializer(assessment).data
        response['status_message'] = result['status_message']
        response['saved'] = True
        return Response(response, status=status.HTTP_201_CREATED)


class DropoutAssessmentViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, mixins.UpdateModelMixin,
                               viewsets.GenericViewSet):
    """Assessment history for the requester's roster, plus counsellor
    follow-up (notes and whether the suggested support was appropriate).
    Assessments themselves are immutable; create them via dropout/predict/."""

    permission_classes = [IsCounselorOrAdmin]
    filterset_fields = ['youth', 'education_level', 'assessment_type']
    http_method_names = ['get', 'patch', 'head', 'options']

    def get_queryset(self):
        return DropoutRiskAssessment.objects.filter(
            youth__in=_roster_queryset(self.request)
        ).select_related('youth').order_by('-assessed_at')

    def get_serializer_class(self):
        if self.request.method == 'PATCH':
            return DropoutAssessmentFollowUpSerializer
        return DropoutRiskAssessmentSerializer

    def perform_update(self, serializer):
        serializer.save(follow_up_recorded_at=timezone.now())

    def update(self, request, *args, **kwargs):
        super().update(request, *args, **kwargs)
        return Response(DropoutRiskAssessmentSerializer(self.get_object()).data)


class DropoutModelStatusView(APIView):
    """Which kind of assessment each education level will currently get, so
    the counsellor knows before entering any student data."""

    permission_classes = [IsCounselorOrAdmin]

    def get(self, request):
        no_model_status = (dropout_model.PRELIMINARY_HEURISTIC if settings.DROPOUT_HEURISTIC_ENABLED
                           else dropout_model.UNAVAILABLE)
        levels = {}
        for level in EDUCATION_LEVELS:
            try:
                _, metadata, approval = registry.load_approved_model(level)
            except registry.NoApprovedModel:
                levels[level] = {'status': no_model_status, 'model': None}
            except registry.ModelLoadError:
                levels[level] = {'status': dropout_model.UNAVAILABLE, 'model': None}
            else:
                levels[level] = {
                    'status': dropout_model.MODEL_PREDICTION,
                    'model': dropout_model.model_summary(metadata, approval),
                }
        return Response({'levels': levels})


class DropoutRiskSummaryView(APIView):
    """Latest assessment per rostered youth, counted by what produced it.
    Checklist results are never counted as risk categories."""

    permission_classes = [IsCounselorOrAdmin]

    def get(self, request):
        queryset = DropoutRiskAssessment.objects.filter(youth__in=_roster_queryset(request))
        latest = {}
        for assessment in queryset.order_by('-assessed_at'):
            latest.setdefault(assessment.youth_id, assessment)

        def empty():
            return {'assessed': 0, 'model_predictions': 0, 'elevated': 0, 'not_elevated': 0,
                    'preliminary_checklists': 0, 'with_warning_signs': 0, 'follow_up_recorded': 0}

        totals = empty()
        by_level = {level: empty() for level in EDUCATION_LEVELS}
        for assessment in latest.values():
            for bucket in (totals, by_level[assessment.education_level]):
                bucket['assessed'] += 1
                if assessment.assessment_type == DropoutRiskAssessment.AssessmentType.MODEL_PREDICTION:
                    bucket['model_predictions'] += 1
                    bucket['elevated' if assessment.risk_level == 'ELEVATED' else 'not_elevated'] += 1
                else:
                    bucket['preliminary_checklists'] += 1
                    if split_indicators(assessment.risk_factors)[1]:
                        bucket['with_warning_signs'] += 1
                if assessment.follow_up_recorded_at:
                    bucket['follow_up_recorded'] += 1
        return Response({
            'total_assessed': totals['assessed'],
            'model_predictions': {k: totals[k] for k in ('model_predictions', 'elevated', 'not_elevated')},
            'preliminary_checklists': {k: totals[k] for k in ('preliminary_checklists', 'with_warning_signs')},
            'follow_up_recorded': totals['follow_up_recorded'],
            'by_education_level': by_level,
        })


class RiskAssessmentViewSet(viewsets.ModelViewSet):
    serializer_class = RiskAssessmentSerializer
    permission_classes = [IsCounselorOrAdmin]
    filterset_fields = ['youth', 'counselor']

    def get_queryset(self):
        return RiskAssessment.objects.filter(youth__in=_roster_queryset(self.request)).order_by('-assessed_at')

    def perform_create(self, serializer):
        counselor_profile = getattr(self.request.user, 'counselor_profile', None)
        if counselor_profile is None:
            raise PermissionDenied('Only counselor accounts can create risk assessments.')
        _ensure_youth_in_roster(self.request, serializer.validated_data['youth'])
        serializer.save(counselor=counselor_profile)


class RiskIndicatorViewSet(viewsets.ModelViewSet):
    serializer_class = RiskIndicatorSerializer
    permission_classes = [IsCounselorOrAdmin]
    filterset_fields = ['assessment', 'category']

    def get_queryset(self):
        return RiskIndicator.objects.filter(assessment__youth__in=_roster_queryset(self.request))

    def perform_create(self, serializer):
        _ensure_youth_in_roster(self.request, serializer.validated_data['assessment'].youth)
        serializer.save()


class InterventionViewSet(viewsets.ModelViewSet):
    serializer_class = InterventionSerializer
    permission_classes = [IsCounselorOrAdmin]
    filterset_fields = ['assessment', 'status']

    def get_queryset(self):
        return Intervention.objects.filter(assessment__youth__in=_roster_queryset(self.request))

    def perform_create(self, serializer):
        _ensure_youth_in_roster(self.request, serializer.validated_data['assessment'].youth)
        serializer.save()


class CounselingSessionViewSet(viewsets.ModelViewSet):
    serializer_class = CounselingSessionSerializer
    filterset_fields = ['youth', 'status', 'session_type']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsAuthenticated()]
        return [IsCounselorOrAdmin()]

    def get_queryset(self):
        CounselingSession.objects.filter(
            status=CounselingSession.Status.UPCOMING, scheduled_at__lt=timezone.now()
        ).update(status=CounselingSession.Status.COMPLETED)

        role = self.request.user.role
        if role == 'admin':
            return CounselingSession.objects.all()
        if role == 'counselor':
            counselor_profile = getattr(self.request.user, 'counselor_profile', None)
            if counselor_profile is None:
                return CounselingSession.objects.none()
            return CounselingSession.objects.filter(counselor=counselor_profile)
        if role == 'youth':
            return CounselingSession.objects.filter(youth__user=self.request.user)
        return CounselingSession.objects.none()

    def perform_create(self, serializer):
        counselor_profile = getattr(self.request.user, 'counselor_profile', None)
        if counselor_profile is None:
            raise PermissionDenied('Only counselor accounts can schedule sessions.')

        youth = serializer.validated_data['youth']
        # An unassigned youth may be legitimately "claimed" by whichever
        # counselor schedules their first session, that's the intended
        # onboarding path, so it isn't gated by _roster_queryset (which
        # would only ever contain youth already assigned to this counselor,
        # rejecting every first session). What must be blocked is scheduling
        # with, and thereby gaining standing access to, a youth who is
        # already assigned to a *different* counselor.
        if youth.assigned_counselor_id not in (None, counselor_profile.id):
            raise PermissionDenied('This youth is already assigned to another counselor.')

        session = serializer.save(counselor=counselor_profile)
        if youth.assigned_counselor_id is None:
            youth.assigned_counselor = counselor_profile
            youth.save(update_fields=['assigned_counselor'])


class AttendanceRecordViewSet(viewsets.ModelViewSet):
    serializer_class = AttendanceRecordSerializer
    permission_classes = [IsCounselorOrAdmin]
    filterset_fields = ['youth', 'date', 'present']

    def get_queryset(self):
        return AttendanceRecord.objects.filter(youth__in=_roster_queryset(self.request))

    def perform_create(self, serializer):
        _ensure_youth_in_roster(self.request, serializer.validated_data['youth'])
        serializer.save()


class AcademicRecordViewSet(viewsets.ModelViewSet):
    serializer_class = AcademicRecordSerializer
    permission_classes = [IsCounselorOrAdmin]
    filterset_fields = ['youth', 'subject']

    def get_queryset(self):
        return AcademicRecord.objects.filter(youth__in=_roster_queryset(self.request))

    def perform_create(self, serializer):
        _ensure_youth_in_roster(self.request, serializer.validated_data['youth'])
        serializer.save()
