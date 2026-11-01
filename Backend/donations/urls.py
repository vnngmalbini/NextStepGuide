from rest_framework.routers import DefaultRouter

from .views import DonationViewSet, ImpactReportViewSet, PartnershipApplicationViewSet, PartnerViewSet, ProjectViewSet

router = DefaultRouter()
router.register('donations', DonationViewSet, basename='donation')
router.register('projects', ProjectViewSet, basename='project')
router.register('impact-reports', ImpactReportViewSet, basename='impact-report')
router.register('partners', PartnerViewSet, basename='partner')
router.register('partnership-applications', PartnershipApplicationViewSet, basename='partnership-application')

urlpatterns = router.urls
