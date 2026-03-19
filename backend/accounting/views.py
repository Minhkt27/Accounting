from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from datetime import date
from .models import JournalEntry, JournalItem, AccountingPeriod
from .serializers import JournalEntrySerializer, AccountingPeriodSerializer
from users.permissions import IsChiefAccountantOrAdmin
from accounts.models import Account
from django.db import transaction
from django.db.models import Sum, Q
from django.utils import timezone
from decimal import Decimal

class AccountingPeriodViewSet(viewsets.ModelViewSet):
    """
    API quản lý kỳ kế toán và thực hiện Khóa sổ.
    """
    queryset = AccountingPeriod.objects.all()
    serializer_class = AccountingPeriodSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ['close_period']:
            return [IsChiefAccountantOrAdmin()]
        return super().get_permissions()

    @action(detail=True, methods=['post'])
    def close_period(self, request, pk=None):
        """
        Thực hiện quy trình khóa sổ:
        1. Kiểm tra chứng từ nháp.
        2. Kết chuyển Doanh thu/Chi phí -> 911.
        3. Kết chuyển 911 -> 421.
        4. Khóa kỳ.
        """
        period = self.get_object()
        if period.status == 'CLOSED':
            return Response({'error': 'Kỳ kế toán này đã được khóa sổ.'}, status=400)

        # 1. Kiểm tra chứng từ nháp trong kỳ
        draft_entries = JournalEntry.objects.filter(
            date__year=period.year,
            date__month=period.month,
            status='DRAFT'
        )
        if draft_entries.exists():
            return Response({
                'error': f'Còn {draft_entries.count()} chứng từ đang ở trạng thái NHÁP. Vui lòng Duyệt hoặc Hủy trước khi khóa sổ.'
            }, status=400)

        with transaction.atomic():
            # Đảm bảo tài khoản 911 và 421 tồn tại
            acc_911, _ = Account.objects.get_or_create(code='911', defaults={'name': 'Xác định kết quả kinh doanh', 'account_type': 'EQUITY'})
            acc_421, _ = Account.objects.get_or_create(code='421', defaults={'name': 'Lợi nhuận chưa phân phối', 'account_type': 'EQUITY'})

            # 2. Lấy dữ liệu kết chuyển
            closing_date = date(period.year, period.month, 1) # Temporary for filter
            # Logic: Tìm tất cả JournalItem của các tài khoản loại REVENUE và EXPENSE trong kỳ
            # Tính tổng Nợ - Có và kết chuyển để về 0.
            
            from calendar import monthrange
            last_day = monthrange(period.year, period.month)[1]
            period_end_date = date(period.year, period.month, last_day)

            # --- KẾT CHUYỂN DOANH THU/CHI PHÍ ---
            accounts_to_close = Account.objects.filter(account_type__in=['REVENUE', 'EXPENSE'])
            
            closing_items = []
            total_revenue = Decimal('0')
            total_expense = Decimal('0')

            for acc in accounts_to_close:
                # Tính số dư phát sinh trong kỳ
                agg = JournalItem.objects.filter(
                    account=acc,
                    journal_entry__status='POSTED',
                    journal_entry__date__year=period.year,
                    journal_entry__date__month=period.month
                ).aggregate(net=Sum('debit') - Sum('credit'))
                
                net_balance = agg['net'] or Decimal('0')
                if net_balance == 0: continue

                if acc.account_type == 'REVENUE':
                    # Doanh thu thường dư Có (net < 0). Để về 0: Nợ Doanh thu / Có 911
                    closing_items.append({'account': acc, 'debit': abs(net_balance), 'credit': 0, 'description': f'Kết chuyển doanh thu {acc.code}'})
                    total_revenue += abs(net_balance)
                else:
                    # Chi phí thường dư Nợ (net > 0). Để về 0: Nợ 911 / Có Chi phí
                    closing_items.append({'account': acc, 'debit': 0, 'credit': abs(net_balance), 'description': f'Kết chuyển chi phí {acc.code}'})
                    total_expense += abs(net_balance)

            if closing_items:
                # Tạo bút toán kết chuyển 1: DT/CP -> 911
                je_closing_1 = JournalEntry.objects.create(
                    entry_type='CL',
                    date=period_end_date,
                    status='POSTED',
                    description=f'Bút toán kết chuyển DT - CP kỳ {period.month}/{period.year}',
                    created_by=request.user
                )
                
                for item in closing_items:
                    JournalItem.objects.create(journal_entry=je_closing_1, **item)
                
                # Dòng đối ứng vào 911 cho DT/CP
                if total_revenue > 0:
                    JournalItem.objects.create(journal_entry=je_closing_1, account=acc_911, debit=0, credit=total_revenue, description='Kết chuyển tổng doanh thu')
                if total_expense > 0:
                    JournalItem.objects.create(journal_entry=je_closing_1, account=acc_911, debit=total_expense, credit=0, description='Kết chuyển tổng chi phí')

            # --- KẾT CHUYỂN LÃI LỖ (911 -> 421) ---
            net_profit = total_revenue - total_expense
            if net_profit != 0:
                je_closing_2 = JournalEntry.objects.create(
                    entry_type='CL',
                    date=period_end_date,
                    status='POSTED',
                    description=f'Bút toán kết chuyển Lãi/Lỗ kỳ {period.month}/{period.year}',
                    created_by=request.user
                )
                if net_profit > 0:
                    # Lãi: Nợ 911 / Có 421
                    JournalItem.objects.create(journal_entry=je_closing_2, account=acc_911, debit=net_profit, credit=0, description='Kết chuyển lãi trong kỳ')
                    JournalItem.objects.create(journal_entry=je_closing_2, account=acc_421, debit=0, credit=net_profit, description='Kết chuyển lãi vào lợi nhuận chưa phân phối')
                else:
                    # Lỗ: Nợ 421 / Có 911
                    JournalItem.objects.create(journal_entry=je_closing_2, account=acc_421, debit=abs(net_profit), credit=0, description='Kết chuyển lỗ trong kỳ')
                    JournalItem.objects.create(journal_entry=je_closing_2, account=acc_911, debit=0, credit=abs(net_profit), description='Kết chuyển lỗ từ 911')

            # 4. Khóa kỳ
            period.status = 'CLOSED'
            period.closed_at = timezone.now()
            period.closed_by = request.user
            period.save()

        return Response({'message': f'Khóa sổ kỳ {period.month}/{period.year} thành công. Đã thực hiện các bút toán kết chuyển.'})

class JournalEntryViewSet(viewsets.ModelViewSet):
    """
    API để quản lý các Bút toán kế toán (Journal Entries).
    Hỗ trợ hạch toán thủ công các nghiệp vụ kế toán tổng hợp.
    """
    queryset = JournalEntry.objects.all().order_by('-created_at')
    serializer_class = JournalEntrySerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def get_permissions(self):
        # Các hành động nhạy cảm yêu cầu quyền Kế toán trưởng/Admin
        if self.action in ['post_entry', 'void_entry', 'destroy']:
            return [IsChiefAccountantOrAdmin()]
        return super().get_permissions()

    @action(detail=True, methods=['post'])
    def post_entry(self, request, pk=None):
        """Duyệt (Ghi sổ) chứng từ"""
        instance = self.get_object()
        if instance.status == 'POSTED':
            return Response({'error': 'Chứng từ này đã được ghi sổ rồi.'}, status=400)
        
        instance.status = 'POSTED'
        instance.save()
        return Response({'message': 'Ghi sổ chứng từ thành công.', 'status': instance.status})

    @action(detail=True, methods=['post'])
    def void_entry(self, request, pk=None):
        """Hủy chứng từ"""
        instance = self.get_object()
        instance.status = 'VOIDED'
        instance.save()
        return Response({'message': 'Đã hủy chứng từ thành công.', 'status': instance.status})

    def perform_destroy(self, instance):
        # Override delete action to perform soft-delete/voiding
        instance.status = 'VOIDED'
        instance.save()
