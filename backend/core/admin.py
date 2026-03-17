from django.contrib import admin
from .models import FiscalPeriod

@admin.register(FiscalPeriod)
class FiscalPeriodAdmin(admin.ModelAdmin):
    list_display = ('period_code', 'start_date', 'end_date', 'is_closed')
    list_filter = ('is_closed',)
    search_fields = ('period_code',)
