from rest_framework.routers import DefaultRouter
from .views import FixedAssetViewSet

router = DefaultRouter()
router.register(r'assets', FixedAssetViewSet)
urlpatterns = router.urls
