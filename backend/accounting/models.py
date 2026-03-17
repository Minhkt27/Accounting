from django.db import models
from core.models import AuditModel
from accounts.models import Account, Partner
from core.utils import generate_date_based_code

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
    entry_number = models.CharField(max_length=100, unique=True, help_text="Số chứng từ sinh tự động")
    date = models.DateField(db_index=True, help_text="Ngày hạch toán")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    description = models.TextField(blank=True, null=True, help_text="Diễn giải chung")

    def save(self, *args, **kwargs):
        if not self.entry_number:
            self.entry_number = generate_date_based_code(JournalEntry, 'entry_number', self.entry_type, self.date)
        
        super().save(*args, **kwargs)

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
