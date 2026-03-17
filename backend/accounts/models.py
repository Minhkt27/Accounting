from django.db import models
from core.models import AuditModel
from core.utils import generate_sequence_code

class Account(AuditModel):
    """
    Model đại diện cho một Tài khoản trong Hệ thống Tài khoản (COA).
    Hỗ trợ cấu trúc cây (parent/children).
    """
    ACCOUNT_TYPES = (
        ('ASSET', 'Tài sản'),
        ('LIABILITY', 'Nợ phải trả'),
        ('EQUITY', 'Vốn chủ sở hữu'),
        ('REVENUE', 'Doanh thu'),
        ('EXPENSE', 'Chi phí'),
    )
    code = models.CharField(max_length=50, unique=True, db_index=True, blank=True, help_text="Mã tài khoản (VD: 111, 1111)")
    name = models.CharField(max_length=255, help_text="Tên tài khoản")
    parent = models.ForeignKey('self', null=True, blank=True, on_delete=models.CASCADE, related_name='children', help_text="Tài khoản cấp trên hợp lệ")
    account_type = models.CharField(max_length=20, choices=ACCOUNT_TYPES)

    def save(self, *args, **kwargs):
        if not self.code:
            self.code = generate_sequence_code(Account, 'code', 'ACC-')
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.code} - {self.name}"

class Partner(AuditModel):
    """
    Model quản lý các Đối tác liên quan đến giao dịch tài chính.
    Bao gồm Khách hàng, Nhà cung cấp và Nhân viên.
    """
    PARTNER_TYPES = (
        ('CUSTOMER', 'Khách hàng'),
        ('VENDOR', 'Nhà cung cấp'),
        ('EMPLOYEE', 'Nhân viên'),
    )
    partner_code = models.CharField(max_length=50, unique=True, blank=True, help_text="Mã đối tượng (VD: KH001)")
    name = models.CharField(max_length=255, help_text="Tên đối tượng hoặc công ty")
    tax_code = models.CharField(max_length=50, null=True, blank=True, help_text="Mã số thuế")
    partner_type = models.CharField(max_length=20, choices=PARTNER_TYPES)

    def save(self, *args, **kwargs):
        if not self.partner_code:
            self.partner_code = generate_sequence_code(Partner, 'partner_code', 'PART-')
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.partner_code} - {self.name}"

