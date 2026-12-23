from rest_framework.pagination import PageNumberPagination
from programme_imports.visibility import public_course_query, with_institution_counts
from django.db import transaction
from django.db.models import Prefetch
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, permissions, status, viewsets
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError
from rest_framework.response import Response

from common.permissions import IsAdminOrReadOnly

WELCOME_MESSAGE = 'Automated welcome: I can connect you with a human career counsellor. Open Career Counselling to send a request and Messages to receive expert replies.'
from .models import (
    Career,
    CareerMatch,
    CareerPath,
    CounsellorConversation,
    CounsellorMessage,
    Course,
    Opportunity,
    ProgrammeCareerPathway,
    QuizResponse,
    Scholarship,
)
from .serializers import (
    CareerMatchSerializer,
    CareerPathSerializer,
    CareerSerializer,
    CareerCardSerializer,
    CounsellorMessageSerializer,
    CourseDirectorySerializer,
    CourseSerializer,
    OpportunitySerializer,
    QuizCareerPathSerializer,
    QuizResponseSerializer,
    ScholarshipSerializer,
)


class CounsellorUnavailable(APIException):
    status_code = 503
    default_detail = 'The AI counsellor is temporarily unavailable. Please try again in a moment.'
    default_code = 'counsellor_unavailable'


class CounsellorMessageViewSet(viewsets.ModelViewSet):
    serializer_class = CounsellorMessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ['get', 'post', 'head', 'options']
    pagination_class = None

    def get_queryset(self):
        youth_profile = getattr(self.request.user, 'youth_profile', None)
        if youth_profile is None:
            return CounsellorMessage.objects.none()
        return CounsellorMessage.objects.filter(conversation__youth=youth_profile)

    def list(self, request, *args, **kwargs):
        youth_profile = getattr(request.user, 'youth_profile', None)
        if youth_profile is not None:
            conversation, _ = CounsellorConversation.objects.get_or_create(youth=youth_profile)
            if not conversation.messages.exists():
                CounsellorMessage.objects.create(
                    conversation=conversation, role=CounsellorMessage.Role.ASSISTANT, content=WELCOME_MESSAGE
                )
        return super().list(request, *args, **kwargs)

    def create(self, request, *args, **kwargs):
        youth_profile = getattr(request.user, 'youth_profile', None)
        if youth_profile is None:
            raise PermissionDenied('Only youth accounts can use the career counsellor.')

        content = str(request.data.get('content', '')).strip()
        if not content:
            raise ValidationError({'content': 'This field is required.'})

        conversation, _ = CounsellorConversation.objects.get_or_create(youth=youth_profile)
        user_message = CounsellorMessage.objects.create(
            conversation=conversation, role=CounsellorMessage.Role.USER, content=content
        )

        from workflows.services import route
        from workflows.models import Conversation
        c = Conversation.objects.filter(owner=request.user, kind='career').exclude(status='resolved').first()
        if c:
            from workflows.services import add_message
            add_message(c, content, request.user)
        else:
            c = route(request.user, 'career', 'Career counselling', content)
        reply_text = 'Automated assistant: your message has been sent to the human counselling team. Open Messages for replies.'

        assistant_message = CounsellorMessage.objects.create(
            conversation=conversation, role=CounsellorMessage.Role.ASSISTANT, content=reply_text
        )

        serializer = self.get_serializer([user_message, assistant_message], many=True)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class CareerPathViewSet(viewsets.ModelViewSet):
    # Every nested list (and career_count/course_count, which read the
    # prefetched cache) is loaded up front, otherwise each path costs
    # several extra queries, and each nested course another for its
    # institution.
    queryset = CareerPath.objects.exclude(title='Institution programme listings', trait__isnull=True).prefetch_related(
        'institutions',
        'scholarships',
        'careers',
        Prefetch('courses', queryset=Course.objects.filter(public_course_query()).select_related('institution', 'import_record').prefetch_related('offerings', 'career_pathways__career')),
    ).order_by('title')
    serializer_class = CareerPathSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ['trait']
    pagination_class = None  # 5 trait buckets total; the quiz result screen needs the full filtered list at once

    def quiz_view(self):
        return self.action == 'list' and self.request.query_params.get('view') == 'quiz'

    def get_serializer_class(self):
        return QuizCareerPathSerializer if self.quiz_view() else super().get_serializer_class()

    def get_queryset(self):
        if self.quiz_view():
            courses = Course.objects.filter(public_course_query()).select_related('institution').prefetch_related('career_pathways__career').order_by('title', 'id')
            return self.queryset.prefetch_related(None).prefetch_related(
                'institutions', 'careers', Prefetch('courses', queryset=courses),
            )
        return super().get_queryset()


class CareerViewSet(viewsets.ModelViewSet):
    queryset = Career.objects.select_related('career_path').prefetch_related(Prefetch(
        'programme_pathways',
        queryset=ProgrammeCareerPathway.objects.filter(public_course_query('course__'))
        .select_related('course__institution', 'course__import_record')
        .prefetch_related('course__offerings', 'course__career_pathways__career'),
    )).order_by('title')
    serializer_class = CareerSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ['career_path']
    pagination_class = None  # small dataset; a career's detail page needs the whole record at once


    def get_serializer_class(self):
        if self.action == 'list' and self.request.query_params.get('view') == 'cards':
            return CareerCardSerializer
        return super().get_serializer_class()

    def get_queryset(self):
        if self.action == 'list' and self.request.query_params.get('view') == 'cards':
            return Career.objects.select_related('career_path').defer('day_to_day').order_by('title', 'id')
        return super().get_queryset()

    def paginate_queryset(self, queryset):
        # Opt-in: existing dropdown and API clients keep their complete response.
        if self.action == 'list' and self.request.query_params.get('view') == 'cards':
            self._card_paginator = PageNumberPagination()
            self._card_paginator.page_size = 18
            return self._card_paginator.paginate_queryset(queryset, self.request, view=self)
        return super().paginate_queryset(queryset)

    def get_paginated_response(self, data):
        if hasattr(self, '_card_paginator'):
            return self._card_paginator.get_paginated_response(data)
        return super().get_paginated_response(data)


class CourseViewSet(viewsets.ModelViewSet):
    queryset = with_institution_counts(Course.objects.all()).select_related('institution', 'career_path', 'import_record').prefetch_related('career_pathways__career', 'offerings').order_by('title', 'id')
    serializer_class = CourseSerializer
    permission_classes = [IsAdminOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['career_path', 'institution', 'level', 'faculty']
    search_fields = ['title', 'faculty', 'department', 'description', 'institution__name']
    pagination_class = None

    def directory_summary(self):
        return self.action == 'list' and self.request.query_params.get('view') == 'directory' and self.request.query_params.get('summary') == '1'

    def get_serializer_class(self):
        return CourseDirectorySerializer if self.directory_summary() else super().get_serializer_class()

    def get_queryset(self):
        if self.directory_summary():
            queryset = Course.objects.select_related('institution').only(
                'id', 'title', 'institution__name', 'level', 'duration', 'faculty',
                'cutoff_point', 'cutoff_source_kind', 'career_opportunities',
                # Every CourseDirectorySerializer field must be listed, or each
                # card fetches the missing column with its own query.
                'tuition_fee', 'tuition_academic_year', 'tuition_source_url',
                'verification_status', 'unverified_fields', 'verification_notes', 'last_verified_at',
            ).prefetch_related('career_pathways__career').order_by('title', 'id')
        else:
            queryset = super().get_queryset()
        if getattr(self.request.user, 'role', None) != 'admin':
            queryset = queryset.filter(public_course_query())
        from django.db.models import Q
        if self.request.query_params.get('qualification'):
            value = self.request.query_params['qualification']
            queryset = queryset.filter(Q(import_record__qualification__icontains=value) | Q(title__istartswith=value))
        for parameter, field in [('campus', 'offerings__campus'), ('mode', 'offerings__study_mode')]:
            if self.request.query_params.get(parameter):
                queryset = queryset.filter(**{field + '__icontains': self.request.query_params[parameter]})
        return queryset.distinct()

    def paginate_queryset(self, queryset):
        if self.action == 'list' and self.request.query_params.get('view') == 'directory':
            self._directory_paginator = PageNumberPagination()
            self._directory_paginator.page_size = 24
            return self._directory_paginator.paginate_queryset(queryset, self.request, view=self)
        return super().paginate_queryset(queryset)

    def get_paginated_response(self, data):
        if hasattr(self, '_directory_paginator'):
            return self._directory_paginator.get_paginated_response(data)
        return super().get_paginated_response(data)


class ScholarshipViewSet(viewsets.ModelViewSet):
    queryset = Scholarship.objects.select_related('career_path').order_by('deadline', 'title')
    serializer_class = ScholarshipSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ['education_level', 'career_path', 'destination', 'funding_type', 'is_featured']
    # The Scholarship Hub filters, sorts, and splits listings into
    # featured/closing-soon/closed sections client-side, and previously read
    # only the first page, so every listing is returned in one response.
    pagination_class = None


class OpportunityViewSet(viewsets.ModelViewSet):
    queryset = Opportunity.objects.all().order_by('deadline', 'title')
    serializer_class = OpportunitySerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ['region', 'tag']


class QuizResponseViewSet(viewsets.ModelViewSet):
    serializer_class = QuizResponseSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ['get', 'post', 'head', 'options']

    def get_queryset(self):
        user = self.request.user
        base = QuizResponse.objects.prefetch_related('matches')
        if user.role == 'admin':
            return base.order_by('-submitted_at')
        if user.role == 'counselor':
            return base.filter(youth__assigned_counselor__user=user).order_by('-submitted_at')
        youth_profile = getattr(user, 'youth_profile', None)
        if youth_profile is None:
            return QuizResponse.objects.none()
        return base.filter(youth=youth_profile).order_by('-submitted_at')

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        youth = getattr(request.user, 'youth_profile', None)
        if youth is None:
            raise PermissionDenied('Only youth accounts can submit the career quiz.')
        key = request.data.get('submission_key')
        if key:
            import uuid
            try:
                key = uuid.UUID(str(key))
            except ValueError:
                raise ValidationError('Invalid submission key.') from None
            # Lock the owner so concurrent retries cannot both create a result.
            type(youth).objects.select_for_update().only('pk').get(pk=youth.pk)
            previous = self.get_queryset().filter(youth=youth, submission_key=key).first()
            if previous:
                return Response(self.get_serializer(previous).data)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        youth_profile = getattr(self.request.user, 'youth_profile', None)
        if youth_profile is None:
            raise PermissionDenied('Only youth accounts can submit the career quiz.')
        serializer.save(youth=youth_profile)


class CareerMatchViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = CareerMatchSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['quiz_response', 'career_path']

    def get_queryset(self):
        user = self.request.user
        if user.role in ('counselor', 'admin'):
            return CareerMatch.objects.all()
        youth_profile = getattr(user, 'youth_profile', None)
        if youth_profile is None:
            return CareerMatch.objects.none()
        return CareerMatch.objects.filter(quiz_response__youth=youth_profile)
