from django.db import models
from django.db import transaction
from core.models import AuditModel
from accounts.models import Partner, Account
from accounting.models import JournalEntry, JournalItem
from datetime import date
from core.utils import generate_date_based_code

class Payment(AuditModel):
    """
    Model quản lý các Phiếu Thu (RECEIPT) và Phiếu Chi (DISBURSEMENT).
    Mỗi phiếu thu/chi sẽ tự động sinh một Bút toán kế toán tương ứng khi lưu.
    """
    PAYMENT_TYPES = (
        ('RECEIPT', 'Thu tiền'),
        ('DISBURSEMENT', 'Chi tiền'),
    )
    METHODS = (
        ('CASH', 'Tiền mặt'),
        ('BANK', 'Chuyển khoản'),
    )

    payment_type = models.CharField(max_length=20, choices=PAYMENT_TYPES)
    payment_number = models.CharField(max_length=50, unique=True, blank=True, help_text="Số phiếu (VD: PT001)")
    date = models.DateField(default=date.today)
    partner = models.ForeignKey(Partner, null=True, blank=True, on_delete=models.PROTECT)
    amount = models.DecimalField(max_digits=18, decimal_places=4, default=0)
    method = models.CharField(max_length=20, choices=METHODS)
    description = models.TextField(blank=True, null=True)
    account = models.ForeignKey(Account, on_delete=models.PROTECT, help_text="Tài khoản đối ứng", null=True, blank=True)

    # 1 Phiếu thu/chi ánh xạ 1 Bút toán kép
    journal_entry = models.OneToOneField(JournalEntry, null=True, blank=True, on_delete=models.SET_NULL)

    def __str__(self):
        return f"{self.payment_number} ({self.get_payment_type_display()})"

    def save(self, *args, **kwargs):
        with transaction.atomic():
            is_new = self.pk is None
            if not self.payment_number:
                prefix = 'PT' if self.payment_type == 'RECEIPT' else 'PC'
                self.date = self.date or date.today()
                self.payment_number = generate_date_based_code(Payment, 'payment_number', prefix, self.date)
            
            super().save(*args, **kwargs)

            if is_new and not self.journal_entry:
                # Tự động sinh Bút toán kế toán cho phiếu Thu/Chi mới
                je = JournalEntry.objects.create(
                    entry_type='PT' if self.payment_type == 'RECEIPT' else 'PC',
                    date=self.date,
                    status='POSTED',
                    description=self.description or f"Thanh toán {self.payment_number}"
                )
                
                # Cập nhật ngược lại link JE mà không gọi lại save() để tránh đệ quy hoặc lỗi lồng nhau
                Payment.objects.filter(pk=self.pk).update(journal_entry=je)
                self.journal_entry = je

                # Xác định TK Tiền (111 hoặc 112)
                cash_acc_code = '111' if self.method == 'CASH' else '112'
                cash_account = Account.objects.filter(code__startswith=cash_acc_code, children__isnull=True).first()
                
                if not cash_account:
                    raise ValueError(f"Không tìm thấy tài khoán tiền phù hợp (Mã bắt đầu bằng {cash_acc_code}) để hạch toán.")

                # Tài khoản đối ứng (lấy từ field account của phiếu)
                partner_account = self.account
                if not partner_account:
                    # Fallback logic nếu không chọn (giữ nguyên logic cũ)
                    partner_acc_code = '131' if self.payment_type == 'RECEIPT' else '331'
                    partner_account = Account.objects.filter(code__startswith=partner_acc_code, children__isnull=True).first()
                
                if not partner_account:
                    raise ValueError(f"Không tìm thấy tài khoản đối ứng phù hợp để hạch toán.")

                if self.payment_type == 'RECEIPT':
                    # Nợ Tiền, Có Đối ứng
                    JournalItem.objects.create(journal_entry=je, account=cash_account, debit=self.amount, credit=0)
                    JournalItem.objects.create(journal_entry=je, account=partner_account, partner=self.partner, debit=0, credit=self.amount)
                else:
                    # Nợ Đối ứng, Có Tiền
                    JournalItem.objects.create(journal_entry=je, account=partner_account, partner=self.partner, debit=self.amount, credit=0)
                    JournalItem.objects.create(journal_entry=je, account=cash_account, debit=0, credit=self.amount)
