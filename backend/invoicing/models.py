from django.db import models
from django.db import transaction
from core.models import AuditModel
from accounts.models import Partner, Account
from accounting.models import JournalEntry, JournalItem
from datetime import date

from core.utils import generate_date_based_code

class Invoice(AuditModel):
    INVOICE_TYPES = (
        ('SALE', 'Hóa đơn bán ra (AR)'),
        ('PURCHASE', 'Hóa đơn mua vào (AP)'),
    )
    STATUS_CHOICES = (
        ('DRAFT', 'Nháp'),
        ('POSTED', 'Đã duyệt'),
        ('VOIDED', 'Đã hủy'),
    )

    invoice_type = models.CharField(max_length=20, choices=INVOICE_TYPES)
    invoice_number = models.CharField(max_length=50, unique=True, blank=True, help_text="Số hóa đơn (VD: HD-001)")
    partner = models.ForeignKey(Partner, on_delete=models.PROTECT, help_text="Khách hàng hoặc Nhà cung cấp")
    invoice_date = models.DateField(default=date.today)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    
    total_amount = models.DecimalField(max_digits=18, decimal_places=4, default=0, help_text="Tổng tiền trước thuế")
    tax_amount = models.DecimalField(max_digits=18, decimal_places=4, default=0, help_text="Tổng tiền thuế")
    
    # Tracking Journal
    journal_entry = models.OneToOneField(JournalEntry, null=True, blank=True, on_delete=models.SET_NULL, related_name='invoice_doc')

    def __str__(self):
        return f"{self.invoice_number} ({self.get_invoice_type_display()})"

    def recalculate_totals(self):
        """
        Tính toán lại tổng tiền và thuế dựa trên các dòng chi tiết.
        """
        self.total_amount = sum(line.amount for line in self.lines.all())
        self.tax_amount = sum(line.amount * line.tax_rate / 100 for line in self.lines.all())
        self.save()

    def save(self, *args, **kwargs):
        with transaction.atomic():
            if not self.invoice_number:
                prefix = 'HD' if self.invoice_type == 'SALE' else 'MH'
                self.invoice_number = generate_date_based_code(Invoice, 'invoice_number', prefix, self.invoice_date)

            is_new = self.pk is None
            old_status = None
            if not is_new:
                old_invoice = Invoice.objects.get(pk=self.pk)
                old_status = old_invoice.status

            super().save(*args, **kwargs)

            # Logic Auto-Posting: Tự động hạch toán khi hóa đơn được Duyệt
            if self.status == 'POSTED' and old_status != 'POSTED' and not self.journal_entry:
                je = JournalEntry.objects.create(
                    entry_type='BH' if self.invoice_type == 'SALE' else 'MH',
                    date=self.invoice_date,
                    status='POSTED',
                    description=f"Hạch toán tự động từ hóa đơn {self.invoice_number}"
                )
                
                # Cập nhật link JE vào bản ghi mà không gọi lại save()
                Invoice.objects.filter(pk=self.pk).update(journal_entry=je)
                self.journal_entry = je

                ar_ap_account_code = '131' if self.invoice_type == 'SALE' else '331'
                ar_ap_account = Account.objects.filter(code=ar_ap_account_code).first()
                if not ar_ap_account:
                     ar_ap_account = Account.objects.filter(code__startswith=ar_ap_account_code).first()
                
                if not ar_ap_account:
                    raise ValueError(f"Không tìm thấy tài khoản công nợ mặc định ({ar_ap_account_code})")

                # Header Line: Tổng thanh toán cho đối tượng
                JournalItem.objects.create(
                    journal_entry=je,
                    account=ar_ap_account,
                    partner=self.partner,
                    description=f"{'Phải thu KH' if self.invoice_type == 'SALE' else 'Phải trả NCC'} - {self.partner.name}",
                    debit=(self.total_amount + self.tax_amount) if self.invoice_type == 'SALE' else 0,
                    credit=(self.total_amount + self.tax_amount) if self.invoice_type == 'PURCHASE' else 0
                )

                # Detail Lines: Ghi nhận Doanh thu / Chi Phí
                for line in self.lines.all():
                    JournalItem.objects.create(
                        journal_entry=je,
                        account=line.account,
                        debit=line.amount if self.invoice_type == 'PURCHASE' else 0,
                        credit=line.amount if self.invoice_type == 'SALE' else 0
                    )
                
                # Tax Line: Ghi nhận Thuế GTGT
                if self.tax_amount > 0:
                    tax_account_code = '3331' if self.invoice_type == 'SALE' else '1331'
                    tax_account = Account.objects.filter(code=tax_account_code).first()
                    if not tax_account:
                        tax_account = Account.objects.filter(code__startswith=tax_account_code).first()
                    
                    if tax_account:
                        JournalItem.objects.create(
                            journal_entry=je,
                            account=tax_account,
                            debit=self.tax_amount if self.invoice_type == 'PURCHASE' else 0,
                            credit=self.tax_amount if self.invoice_type == 'SALE' else 0
                        )
            
            # Logic Auto-Voiding
            elif self.status == 'VOIDED' and old_status == 'POSTED' and self.journal_entry:
                self.journal_entry.status = 'VOIDED'
                self.journal_entry.save()

class InvoiceLine(models.Model):
    """
    Chi tiết từng dòng hàng hóa/dịch vụ trong một Hóa đơn.
    Mỗi dòng sẽ được hạch toán vào tài khoản Doanh thu hoặc Chi phí tương ứng.
    """
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='lines')
    description = models.CharField(max_length=255, help_text="Mô tả hàng hóa dịch vụ")
    account = models.ForeignKey(Account, on_delete=models.PROTECT, help_text="Tài khoản Doanh thu (nếu Sale) / Chi phí (nếu Purchase)")
    amount = models.DecimalField(max_digits=18, decimal_places=4, default=0)
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    def __str__(self):
        return f"{self.invoice.invoice_number} - {self.description}"
