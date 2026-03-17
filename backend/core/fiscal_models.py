from django.db import models
from .models import AuditModel

class FiscalPeriod(AuditModel):
    """
    Quản lý trạng thái đóng/mở của các kỳ kế toán.
    """
    period_code = models.CharField(max_length=20, unique=True, help_text="Mã kỳ, VD: 2026-03")
    start_date = models.DateField()
    end_date = models.DateField()
    is_closed = models.BooleanField(default=False, help_text="Khóa đánh dấu chặn toàn bộ sửa chứng từ trong kỳ")

    def __str__(self):
        return f"{self.period_code} ({'Closed' if self.is_closed else 'Open'})"
