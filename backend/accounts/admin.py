from django.contrib import admin
from .models import Account, Partner

@admin.register(Account)
class AccountAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'account_type', 'parent')
    search_fields = ('code', 'name')
    list_filter = ('account_type', )

@admin.register(Partner)
class PartnerAdmin(admin.ModelAdmin):
    list_display = ('partner_code', 'name', 'tax_code', 'partner_type')
    search_fields = ('partner_code', 'name', 'tax_code')
    list_filter = ('partner_type',)
