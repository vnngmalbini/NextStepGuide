from rest_framework.routers import DefaultRouter
from .views import ConversationViewSet, FormSponsorshipViewSet, ActivityViewSet
router = DefaultRouter()
router.register('conversations', ConversationViewSet, basename='conversation')
router.register('form-sponsorships', FormSponsorshipViewSet, basename='form-sponsorship')
router.register('platform-activity', ActivityViewSet, basename='platform-activity')
urlpatterns = router.urls
