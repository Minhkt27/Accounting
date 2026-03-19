from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.db.models import Sum, Q, F
from django.db.models.functions import Coalesce
from accounts.models import Account
from accounting.models import JournalItem
from datetime import date
from decimal import Decimal

@api_view(['GET'])
def balance_sheet_view(request):
    as_of_date_str = request.query_params.get('as_of_date')
    as_of_date = as_of_date_str if as_of_date_str else str(date.today())

    valid_je_filter = Q(journalitem__journal_entry__status='POSTED', journalitem__journal_entry__date__lte=as_of_date)

    accounts = Account.objects.filter(account_type__in=['ASSET', 'LIABILITY', 'EQUITY']).annotate(
        total_debit=Coalesce(Sum('journalitem__debit', filter=valid_je_filter), Decimal('0.0')),
        total_credit=Coalesce(Sum('journalitem__credit', filter=valid_je_filter), Decimal('0.0'))
    ).order_by('code')

    data = {'ASSET': [], 'LIABILITY': [], 'EQUITY': []}
    total_assets, total_liabilities, total_equity = Decimal('0'), Decimal('0'), Decimal('0')

    for acc in accounts:
        if acc.account_type == 'ASSET':
            balance = acc.total_debit - acc.total_credit
            if balance != 0:
                data['ASSET'].append({'id': acc.id, 'code': acc.code, 'name': acc.name, 'balance': balance})
                total_assets += balance
        else:
            balance = acc.total_credit - acc.total_debit
            if balance != 0:
                data[acc.account_type].append({'id': acc.id, 'code': acc.code, 'name': acc.name, 'balance': balance})
                if acc.account_type == 'LIABILITY':
                    total_liabilities += balance
                else:
                    total_equity += balance

    # Retained Earnings = Revenue - Expense
    rev_exp_accs = Account.objects.filter(account_type__in=['REVENUE', 'EXPENSE']).annotate(
        total_debit=Coalesce(Sum('journalitem__debit', filter=valid_je_filter), Decimal('0.0')),
        total_credit=Coalesce(Sum('journalitem__credit', filter=valid_je_filter), Decimal('0.0'))
    )
    retained_earnings = Decimal('0')
    for acc in rev_exp_accs:
        if acc.account_type == 'REVENUE':
            retained_earnings += (acc.total_credit - acc.total_debit)
        else:
            retained_earnings -= (acc.total_debit - acc.total_credit)
    
    if retained_earnings != 0:
        data['EQUITY'].append({
            'id': 'retained_earnings', 'code': '421', 'name': 'Lợi nhuận chưa phân phối (Calculated)', 'balance': retained_earnings
        })
        total_equity += retained_earnings

    return Response({
        'as_of_date': as_of_date,
        'assets': data['ASSET'],
        'liabilities': data['LIABILITY'],
        'equity': data['EQUITY'],
        'total_assets': total_assets,
        'total_liabilities': total_liabilities,
        'total_equity': total_equity,
        'total_liabilities_and_equity': total_liabilities + total_equity
    })

@api_view(['GET'])
def income_statement_view(request):
    start_date = request.query_params.get('start_date')
    end_date = request.query_params.get('end_date')

    if not start_date or not end_date:
        return Response({'error': 'Vui lòng cung cấp start_date và end_date.'}, status=400)

    # Lọc các bút toán trong kỳ (POSTED)
    valid_je_filter = Q(journalitem__journal_entry__status='POSTED', journalitem__journal_entry__date__gte=start_date, journalitem__journal_entry__date__lte=end_date)

    accounts = Account.objects.filter(account_type__in=['REVENUE', 'EXPENSE']).annotate(
        total_debit=Coalesce(Sum('journalitem__debit', filter=valid_je_filter), Decimal('0.0')),
        total_credit=Coalesce(Sum('journalitem__credit', filter=valid_je_filter), Decimal('0.0'))
    ).order_by('code')

    revenues = []
    expenses = []
    total_revenue = Decimal('0')
    total_expense = Decimal('0')

    for acc in accounts:
        if acc.account_type == 'REVENUE':
            balance = acc.total_credit - acc.total_debit
            if balance != 0:
                revenues.append({'id': acc.id, 'code': acc.code, 'name': acc.name, 'balance': balance})
                total_revenue += balance
        elif acc.account_type == 'EXPENSE':
            balance = acc.total_debit - acc.total_credit
            if balance != 0:
                expenses.append({'id': acc.id, 'code': acc.code, 'name': acc.name, 'balance': balance})
                total_expense += balance

    net_income = total_revenue - total_expense

    return Response({
        'start_date': start_date,
        'end_date': end_date,
        'revenues': revenues,
        'expenses': expenses,
        'total_revenue': total_revenue,
        'total_expense': total_expense,
        'net_income': net_income
    })

@api_view(['GET'])
def general_ledger_view(request):
    account_id = request.query_params.get('account_id')
    start_date = request.query_params.get('start_date')
    end_date = request.query_params.get('end_date')

    if not account_id or not start_date or not end_date:
        return Response({'error': 'Vui lòng cung cấp account_id, start_date và end_date.'}, status=400)

    try:
        account = Account.objects.get(id=account_id)
    except Account.DoesNotExist:
        return Response({'error': 'Tài khoản không tồn tại.'}, status=404)

    # Tính Số dư đầu kỳ (Trước start_date)
    opening_filter = Q(journal_entry__status='POSTED', journal_entry__date__lt=start_date)
    opening_agg = JournalItem.objects.filter(account=account).aggregate(
        total_debit=Coalesce(Sum('debit', filter=opening_filter), Decimal('0.0')),
        total_credit=Coalesce(Sum('credit', filter=opening_filter), Decimal('0.0'))
    )
    
    if account.account_type in ['ASSET', 'EXPENSE']:
        opening_balance = opening_agg['total_debit'] - opening_agg['total_credit']
    else:
        opening_balance = opening_agg['total_credit'] - opening_agg['total_debit']

    # Lấy các dòng phát sinh trong kỳ
    items = JournalItem.objects.filter(
        account=account, 
        journal_entry__status='POSTED', 
        journal_entry__date__gte=start_date, 
        journal_entry__date__lte=end_date
    ).select_related('journal_entry').order_by('journal_entry__date', 'journal_entry__id')

    transactions = []
    current_balance = opening_balance
    total_debit_period = Decimal('0')
    total_credit_period = Decimal('0')

    for item in items:
        # Tùy chiều tài khoản
        if account.account_type in ['ASSET', 'EXPENSE']:
            current_balance += (item.debit - item.credit)
        else:
            current_balance += (item.credit - item.debit)

        total_debit_period += item.debit
        total_credit_period += item.credit

        transactions.append({
            'date': item.journal_entry.date,
            'journal_number': item.journal_entry.entry_number,
            'description': item.description or item.journal_entry.description,
            'debit': item.debit,
            'credit': item.credit,
            'balance': current_balance
        })

    return Response({
        'account': {'id': account.id, 'code': account.code, 'name': account.name, 'type': account.account_type},
        'opening_balance': opening_balance,
        'closing_balance': current_balance,
        'total_debit_period': total_debit_period,
        'total_credit_period': total_credit_period,
        'transactions': transactions
    })
