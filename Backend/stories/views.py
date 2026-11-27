from django.db.models import Prefetch
from rest_framework import permissions, viewsets

from careers.models import Course
from common.permissions import IsCounselorOrAdmin

from .models import Story
from .serializers import StorySerializer, StoryCardSerializer


class StoryViewSet(viewsets.ModelViewSet):
    serializer_class = StorySerializer
    filterset_fields = ['region', 'career_path', 'consent_status']

    def get_serializer_class(self):
        if self.action == 'list' and self.request.query_params.get('view') == 'cards': return StoryCardSerializer
        return StorySerializer

    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [permissions.AllowAny()]
        return [IsCounselorOrAdmin()]

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and getattr(user, 'role', None) in ('counselor', 'admin'):
            queryset = Story.objects.all()
        else:
            queryset = Story.objects.filter(consent_status=Story.ConsentStatus.GRANTED)
        if self.action == 'list' and self.request.query_params.get('view') == 'cards':
            return queryset.select_related('career_path').order_by('title','id')
        # StorySerializer nests the full CareerPathSerializer, so load its
        # nested lists up front rather than per story.
        return queryset.select_related('career_path').prefetch_related(
            'career_path__institutions',
            'career_path__scholarships',
            'career_path__careers',
            Prefetch('career_path__courses', queryset=Course.objects.select_related('institution')),
        ).order_by('title')
