from django.db import models
from core.models import AuditModel
from accounts.models import Account, Partner
from core.utils import generate_date_based_code

from django.core.exceptions import ValidationError

class AccountingPeriod(AuditModel):
    """
    Quản lý các kỳ kế toán (Tháng/Năm) và trạng thái Khóa sổ.
    """
    STATUS_CHOICES = (
        ('OPEN', 'Đang mở'),
        ('CLOSED', 'Đã khóa sổ'),
    )
    month = models.IntegerField()
    year = models.IntegerField()
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='OPEN')
    closed_at = models.DateTimeField(null=True, blank=True)
    closed_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        unique_together = ('month', 'year')
        ordering = ['-year', '-month']

    def __str__(self):
        return f"Kỳ {self.month}/{self.year} ({self.get_status_display()})"

class JournalEntry(AuditModel):
    """
    Model đại diện cho một Chứng từ kế toán (Bút toán tổng hợp).
    Mỗi chứng từ bao gồm nhiều dòng định khoản (JournalItem).
    """
    STATUS_CHOICES = (
        ('DRAFT', 'Nháp'),
        ('POSTED', 'Đã ghi sổ'),
        ('VOIDED', 'Hủy bỏ'),
    )
    
    entry_type = models.CharField(max_length=50, help_text="Loại chứng từ (PC, PT, PK, ...)")
    entry_number = models.CharField(max_length=100, unique=True, blank=True, help_text="Số chứng từ sinh tự động")
    date = models.DateField(db_index=True, help_text="Ngày hạch toán")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    description = models.TextField(blank=True, null=True, help_text="Diễn giải chung")

    def clean(self):
        # Kiểm tra xem ngày hạch toán có nằm trong kỳ đã khóa sổ hay không
        closed_period = AccountingPeriod.objects.filter(
            year=self.date.year, 
            month=self.date.month, 
            status='CLOSED'
        ).exists()
        
        if closed_period:
            raise ValidationError(f"Không thể thực hiện thay đổi vì kỳ kế toán {self.date.month}/{self.date.year} đã được khóa sổ.")

    def save(self, *args, **kwargs):
        self.full_clean()
        if not self.entry_number:
            self.entry_number = generate_date_based_code(JournalEntry, 'entry_number', self.entry_type, self.date)
        
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        self.clean() # Re-use clean to prevent deletion in closed period
        super().delete(*args, **kwargs)

    def __str__(self):
        return f"{self.entry_number} ({self.date})"


class JournalItem(models.Model):
    """
    Chi tiết từng dòng định khoản trong một chứng từ.
    Quản lý việc ghi Nợ/Có vào các tài khoản cụ thể.
    """
    journal_entry = models.ForeignKey(JournalEntry, on_delete=models.CASCADE, related_name='items')
    account = models.ForeignKey(Account, on_delete=models.PROTECT, help_text="Tài khoản ghi sổ")
    partner = models.ForeignKey(Partner, null=True, blank=True, on_delete=models.PROTECT, help_text="Đối tượng pháp nhân (Bắt buộc nếu TK công nợ)")
    
    description = models.CharField(max_length=255, blank=True, null=True, help_text="Diễn giải chi tiết dòng")
    debit = models.DecimalField(max_digits=18, decimal_places=4, default=0)
    credit = models.DecimalField(max_digits=18, decimal_places=4, default=0)
    
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text="Thuế suất % (VD: 10, 8)")
    tax_amount = models.DecimalField(max_digits=18, decimal_places=4, default=0, help_text="Số tiền thuế GTGT")
    
    def __str__(self):
        return f"{self.journal_entry.entry_number} - {self.account.code}"
