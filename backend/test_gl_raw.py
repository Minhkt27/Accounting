import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()
from django.db.models import Sum, Q
from django.db.models.functions import Coalesce
from accounts.models import Account
from accounting.models import JournalItem
from decimal import Decimal

account = Account.objects.first()
start_date = '2026-03-01'
end_date = '2026-03-31'

opening_filter = Q(journal_entry__status='POSTED', journal_entry__date__lt=start_date)
opening_agg = JournalItem.objects.filter(account=account).aggregate(
    total_debit=Coalesce(Sum('debit', filter=opening_filter), Decimal('0.0')),
    total_credit=Coalesce(Sum('credit', filter=opening_filter), Decimal('0.0'))
)
print("opening_agg:", opening_agg)

if account.account_type in ['ASSET', 'EXPENSE']:
    opening_balance = opening_agg['total_debit'] - opening_agg['total_credit']
else:
    opening_balance = opening_agg['total_credit'] - opening_agg['total_debit']

items = JournalItem.objects.filter(
    account=account, 
    journal_entry__status='POSTED', 
    journal_entry__date__gte=start_date, 
    journal_entry__date__lte=end_date
).select_related('journal_entry').order_by('journal_entry__date', 'journal_entry__id')

print("items count:", items.count())
