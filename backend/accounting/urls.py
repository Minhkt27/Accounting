from rest_framework.routers import DefaultRouter
from .views import JournalEntryViewSet

router = DefaultRouter()
router.register(r'journals', JournalEntryViewSet)

urlpatterns = router.urls
