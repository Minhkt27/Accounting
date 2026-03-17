from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    """
    Model Người dùng tùy chỉnh, hỗ trợ phân quyền theo Vai trò (Role).
    """
    ROLE_CHOICES = (
        ('ACCOUNTANT', 'Kế toán viên'),
        ('CHIEF_ACCOUNTANT', 'Kế toán trưởng'),
        ('ADMIN', 'Quản trị viên'),
    )
    full_name = models.CharField(max_length=255, blank=True, verbose_name="Họ tên")
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='ACCOUNTANT')

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"
