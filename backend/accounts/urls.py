from rest_framework.routers import DefaultRouter
from .views import AccountViewSet, PartnerViewSet

router = DefaultRouter()
router.register(r'accounts', AccountViewSet)
router.register(r'partners', PartnerViewSet)

urlpatterns = router.urls
