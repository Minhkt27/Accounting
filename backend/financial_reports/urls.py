from django.urls import path
from . import views

urlpatterns = [
    path('balance-sheet/', views.balance_sheet_view, name='balance_sheet'),
    path('income-statement/', views.income_statement_view, name='income_statement'),
    path('general-ledger/', views.general_ledger_view, name='general_ledger'),
]
