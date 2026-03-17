import os
import django
from datetime import date, timedelta
from decimal import Decimal

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from accounts.models import Account, Partner
from core.models import FiscalPeriod
from accounting.models import JournalEntry, JournalItem
from invoicing.models import Invoice, InvoiceLine
from cash_bank.models import Payment
from fixed_assets.models import FixedAsset

User = get_user_model()

def seed():
    print("Starting data seeding...")

    # 1. Users
    if not User.objects.filter(username='accountant').exists():
        User.objects.create_user('accountant', 'accountant@example.com', 'admin123', role='ACCOUNTANT')
        print("User 'accountant' created.")

    # 2. Fiscal Periods
    today = date.today()
    period_code = today.strftime('%Y-%m')
    if not FiscalPeriod.objects.filter(period_code=period_code).exists():
        FiscalPeriod.objects.create(
            period_code=period_code,
            start_date=today.replace(day=1),
            end_date=(today.replace(day=1) + timedelta(days=32)).replace(day=1) - timedelta(days=1),
            is_closed=False
        )
        print(f"Fiscal Period {period_code} created.")

    # 3. Chart of Accounts (Basic)
    coa_data = [
        ('111', 'Tiền mặt', 'ASSET', None),
        ('112', 'Tiền gửi ngân hàng', 'ASSET', None),
        ('131', 'Phải thu khách hàng', 'ASSET', None),
        ('1331', 'Thuế GTGT được khấu trừ', 'ASSET', None),
        ('156', 'Hàng hóa', 'ASSET', None),
        ('211', 'Tài sản cố định hữu hình', 'ASSET', None),
        ('214', 'Hao mòn tài sản cố định', 'ASSET', None),
        ('331', 'Phải trả người bán', 'LIABILITY', None),
        ('3331', 'Thuế GTGT phải nộp', 'LIABILITY', None),
        ('411', 'Vốn góp chủ sở hữu', 'EQUITY', None),
        ('511', 'Doanh thu bán hàng', 'REVENUE', None),
        ('632', 'Giá vốn hàng bán', 'EXPENSE', None),
        ('642', 'Chi phí quản lý doanh nghiệp', 'EXPENSE', None),
    ]

    for code, name, acc_type, parent_code in coa_data:
        parent = Account.objects.filter(code=parent_code).first() if parent_code else None
        Account.objects.get_or_create(code=code, defaults={'name': name, 'account_type': acc_type, 'parent': parent})
    print("Chart of Accounts seeded.")

    # 4. Partners
    Partner.objects.get_or_create(partner_code='KH001', defaults={'name': 'Công ty ABC', 'partner_type': 'CUSTOMER', 'tax_code': '0101234567'})
    Partner.objects.get_or_create(partner_code='NCC001', defaults={'name': 'Nhà cung cấp XYZ', 'partner_type': 'VENDOR', 'tax_code': '0107654321'})
    print("Partners seeded.")

    # 5. Invoices (Sale)
    cust = Partner.objects.get(partner_code='KH001')
    rev_acc = Account.objects.get(code='511')
    inv_sale, created = Invoice.objects.get_or_create(
        invoice_number='HD-SALE-001',
        defaults={
            'invoice_type': 'SALE',
            'partner': cust,
            'invoice_date': today,
            'total_amount': Decimal('10000000'),
            'tax_amount': Decimal('1000000'),
            'status': 'DRAFT'
        }
    )
    if created:
        InvoiceLine.objects.create(invoice=inv_sale, description='Bán máy tính', account=rev_acc, amount=Decimal('10000000'), tax_rate=Decimal('10'))
        # Approve to trigger JE
        inv_sale.status = 'POSTED'
        inv_sale.save()
        print("Sale Invoice HD-SALE-001 created and posted.")

    # 6. Invoices (Purchase)
    vend = Partner.objects.get(partner_code='NCC001')
    exp_acc = Account.objects.get(code='642')
    inv_pur, created = Invoice.objects.get_or_create(
        invoice_number='HD-PUR-001',
        defaults={
            'invoice_type': 'PURCHASE',
            'partner': vend,
            'invoice_date': today,
            'total_amount': Decimal('5000000'),
            'tax_amount': Decimal('500000'),
            'status': 'DRAFT'
        }
    )
    if created:
        InvoiceLine.objects.create(invoice=inv_pur, description='Mua văn phòng phẩm', account=exp_acc, amount=Decimal('5000000'), tax_rate=Decimal('10'))
        inv_pur.status = 'POSTED'
        inv_pur.save()
        print("Purchase Invoice HD-PUR-001 created and posted.")

    # 7. Payments
    Payment.objects.get_or_create(
        payment_number='PT001',
        defaults={
            'payment_type': 'RECEIPT',
            'date': today,
            'partner': cust,
            'amount': Decimal('11000000'),
            'method': 'BANK',
            'description': 'Thu tiền bán máy vi tính HD-SALE-001'
        }
    )
    print("Payment PT001 seeded.")

    # 8. Fixed Assets
    FixedAsset.objects.get_or_create(
        asset_code='TS001',
        defaults={
            'name': 'Xe ô tô Toyota Vios',
            'purchase_date': today - timedelta(days=365),
            'original_cost': Decimal('600000000'),
            'useful_life': 60,
            'asset_account': Account.objects.get(code='211'),
            'depreciation_account': Account.objects.get(code='214'),
            'expense_account': Account.objects.get(code='642'),
        }
    )
    print("Fixed Assets seeded.")

    print("Data seeding completed successfully!")

if __name__ == "__main__":
    seed()
