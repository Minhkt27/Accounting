from django.urls import path
from .views import TrialBalanceView, GeneralLedgerView

urlpatterns = [
    path('trial-balance/', TrialBalanceView.as_view(), name='trial_balance'),
    path('general-ledger/', GeneralLedgerView.as_view(), name='general_ledger'),
]
