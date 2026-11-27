from rest_framework.routers import DefaultRouter
from .api import RunViewSet, JobViewSet, SourceViewSet, IssueViewSet, ScheduleViewSet, ImportHealthView
from django.urls import path

router = DefaultRouter()
router.register('programme-imports/runs', RunViewSet, basename='programme-import-run')
router.register('programme-imports/jobs', JobViewSet, basename='programme-import-job')
router.register('programme-imports/sources', SourceViewSet, basename='programme-import-source')
router.register('programme-imports/issues', IssueViewSet, basename='programme-import-issue')
router.register('programme-imports/schedules', ScheduleViewSet, basename='programme-import-schedule')
urlpatterns = [path('programme-imports/health/', ImportHealthView.as_view()), *router.urls]
