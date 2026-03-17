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
        monthly_expense = self.original_cost / Decimal(self.useful_life)
        
        with transaction.atomic():
            je = JournalEntry.objects.create(
                entry_type='PK', # Phiếu Kế Toán
                date=target_date,
                status='POSTED',
                description=f"Khấu hao Tự động tháng {target_date.month}/{target_date.year} cho {self.asset_code}"
            )
            
            # Ghi nhận Nợ Chi Phí (VD 642)
            JournalItem.objects.create(
                journal_entry=je,
                account=self.expense_account,
                description=f"Chi phí khấu hao {self.name}",
                debit=monthly_expense,
                credit=0
            )
            
            # Ghi nhận Có Khấu Hao Lũy Kế (VD 214)
            JournalItem.objects.create(
                journal_entry=je,
                account=self.depreciation_account,
                description=f"Khấu hao lũy kế {self.name}",
                debit=0,
                credit=monthly_expense
            )
            return je
