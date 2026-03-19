from rest_framework.routers import DefaultRouter
from .views import JournalEntryViewSet, AccountingPeriodViewSet

router = DefaultRouter()
router.register(r'journals', JournalEntryViewSet)
router.register(r'periods', AccountingPeriodViewSet)

urlpatterns = router.urls
