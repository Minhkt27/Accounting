from django.urls import path
from .views import TrialBalanceView
from financial_reports.views import balance_sheet_view, income_statement_view, general_ledger_view

urlpatterns = [
    path('trial-balance/', TrialBalanceView.as_view(), name='trial_balance'),
    path('general-ledger/', general_ledger_view, name='general_ledger'),
    path('balance-sheet/', balance_sheet_view, name='balance_sheet'),
    path('income-statement/', income_statement_view, name='income_statement'),
]
