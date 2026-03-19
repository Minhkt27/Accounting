from django.db import models
from core.models import AuditModel
from accounts.models import Account
from accounting.models import JournalEntry, JournalItem
from datetime import date
from decimal import Decimal
from django.db import transaction
from core.utils import generate_sequence_code

class FixedAsset(AuditModel):
    """
    Model quản lý Tài sản cố định và quá trình trích khấu hao.
    """
    DEPRECIATION_METHODS = (
        ('STRAIGHT_LINE', 'Đường thẳng'),
    )

    asset_code = models.CharField(max_length=50, unique=True, blank=True, help_text="Mã tài sản (VD: TS001)")
    name = models.CharField(max_length=255, help_text="Tên tài sản cố định")
    purchase_date = models.DateField(default=date.today)
    
    original_cost = models.DecimalField(max_digits=18, decimal_places=4, default=0, help_text="Nguyên giá")
    useful_life = models.IntegerField(help_text="Thời gian sử dụng hữu ích (tháng)")
    depreciation_method = models.CharField(max_length=20, choices=DEPRECIATION_METHODS, default='STRAIGHT_LINE')

    asset_account = models.ForeignKey(Account, on_delete=models.PROTECT, related_name='asset_accounts', help_text="TK Nguyên giá (VD: 211)")
    depreciation_account = models.ForeignKey(Account, on_delete=models.PROTECT, related_name='dep_accounts', help_text="TK Khấu hao lũy kế (VD: 214)")
    expense_account = models.ForeignKey(Account, on_delete=models.PROTECT, related_name='exp_accounts', help_text="TK Chi phí khấu hao (VD: 642, 627)")

    def save(self, *args, **kwargs):
        if not self.asset_code:
            self.asset_code = generate_sequence_code(FixedAsset, 'asset_code', 'FA-')
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.asset_code} - {self.name}"

    def run_depreciation(self, target_date):
        """
        Thực hiện nghiệp vụ tính và trích khấu hao tháng.
        Tự động sinh bút toán Nợ TK Chi phí / Có TK Khấu hao lũy kế.
        """
        if self.useful_life <= 0:
            raise ValueError(f"Tài sản {self.asset_code} có thời gian sử dụng hữu ích không hợp lệ.")

        # 1. Kiểm tra xem đã chạy khấu hao cho tháng/năm này chưa?
        # Dựa trên diễn giải chứng từ có chứa mã tài sản và tháng/năm
        duplicate_exists = JournalEntry.objects.filter(
            description__icontains=f"Khấu hao Tự động tháng {target_date.month}/{target_date.year} cho {self.asset_code}"
        ).exists()
        
        if duplicate_exists:
            raise ValueError(f"Tài sản {self.asset_code} đã được trích khấu hao cho kỳ {target_date.month}/{target_date.year}.")

        # 2. Kiểm tra kỳ kế toán có bị khóa không?
        from core.fiscal_models import FiscalPeriod
        is_closed = FiscalPeriod.objects.filter(
            start_date__lte=target_date, 
            end_date__gte=target_date, 
            is_closed=True
        ).exists()
        
        if is_closed:
            raise ValueError(f"Ngày {target_date.strftime('%d/%m/%Y')} thuộc kỳ kế toán đã khóa sổ.")

        monthly_expense = self.original_cost / Decimal(self.useful_life)
        
        with transaction.atomic():
            je = JournalEntry.objects.create(
                entry_type='PK', 
                date=target_date,
                status='DRAFT', # Quy tắc 4.41: Mặc định là Draft
                description=f"Khấu hao Tự động tháng {target_date.month}/{target_date.year} cho {self.asset_code}"
            )
            
            # Ghi nhận Nợ Chi Phí
            JournalItem.objects.create(
                journal_entry=je,
                account=self.expense_account,
                description=f"Chi phí khấu hao {self.name}",
                debit=monthly_expense,
                credit=0
            )
            
            # Ghi nhận Có Khấu Hao Lũy Kế
            JournalItem.objects.create(
                journal_entry=je,
                account=self.depreciation_account,
                description=f"Khấu hao lũy kế {self.name}",
                debit=0,
                credit=monthly_expense
            )
            return je
