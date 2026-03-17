from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum
from datetime import date
from accounting.models import JournalItem, JournalEntry
from accounts.models import Account

class TrialBalanceView(APIView):
    """
    API lấy dữ liệu Bảng cân đối phát sinh.
    Tính toán số dư đầu kỳ, phát sinh và số dư cuối kỳ của các tài khoản trong một khoảng thời gian.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        start_date = request.query_params.get('start_date', '2000-01-01')
        end_date = request.query_params.get('end_date', str(date.today()))
        
        # Lấy các Line Item thuộc chứng từ hợp lệ trong khoảng tgian
        items = JournalItem.objects.filter(
            journal_entry__status='POSTED',
            journal_entry__date__gte=start_date,
            journal_entry__date__lte=end_date
        ).values(
            'account__id', 'account__code', 'account__name', 'account__account_type'
        ).annotate(
            total_debit=Sum('debit'),
            total_credit=Sum('credit')
        ).order_by('account__code')
        
        report_data = []
        total_debit_all = 0
        total_credit_all = 0

        for item in items:
            debit = item['total_debit'] or 0
            credit = item['total_credit'] or 0
            acc_type = item['account__account_type']
            
            # Tính số dư dựa theo Loại TK
            # Tài Sản (ASSET) / Chi Phí (EXPENSE): Dư Nợ = Nợ - Có
            # Nguồn Vốn (EQUITY) / Nợ (LIABILITY) / Doanh thu (REVENUE): Dư Có = Có - Nợ
            balance_debit = 0
            balance_credit = 0

            if acc_type in ['ASSET', 'EXPENSE']:
                diff = debit - credit
                if diff > 0:
                    balance_debit = diff
                else:
                    balance_credit = abs(diff) # TK Lưỡng tính hoặc dư Có bất thường
            elif acc_type in ['LIABILITY', 'EQUITY', 'REVENUE']:
                diff = credit - debit
                if diff > 0:
                    balance_credit = diff
                else:
                    balance_debit = abs(diff)
            else:
                 # Default logic
                 if debit > credit: balance_debit = debit - credit
                 else: balance_credit = credit - debit

            total_debit_all += debit
            total_credit_all += credit

            report_data.append({
                'account_id': item['account__id'],
                'account_code': item['account__code'],
                'account_name': item['account__name'],
                'debit': debit,
                'credit': credit,
                'balance_debit': balance_debit,
                'balance_credit': balance_credit
            })
        
        return Response({
            'data': report_data,
            'summary': {
                'total_debit': total_debit_all,
                'total_credit': total_credit_all,
                # Is Balanced: True/False
                'is_balanced': total_debit_all == total_credit_all
            }
        })

class GeneralLedgerView(APIView):
    """
    API lấy Sổ cái chi tiết cho một tài khoản cụ thể.
    Liệt kê tất cả các phát sinh Nợ/Có của tài khoản trong khoảng thời gian được chọn.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        account_id = request.query_params.get('account_id')
        start_date = request.query_params.get('start_date', '2000-01-01')
        end_date = request.query_params.get('end_date', str(date.today()))

        if not account_id:
            return Response({'error': 'account_id param is required'}, status=400)
            
        items = JournalItem.objects.filter(
            account_id=account_id,
            journal_entry__status='POSTED',
            journal_entry__date__gte=start_date,
            journal_entry__date__lte=end_date
        ).select_related('journal_entry', 'partner').order_by('journal_entry__date', 'journal_entry__entry_number')

        data = []
        for item in items:
            data.append({
                'date': item.journal_entry.date,
                'entry_number': item.journal_entry.entry_number,
                'description': item.description or item.journal_entry.description,
                'partner': item.partner.name if item.partner else None,
                'debit': item.debit,
                'credit': item.credit,
            })
            
        return Response(data)
