from rest_framework import serializers
from rest_framework.exceptions import ValidationError
from django.db.models import Sum
from .models import JournalEntry, JournalItem, AccountingPeriod
from core.models import AuditModel
from datetime import date
from django.db import transaction

class AccountingPeriodSerializer(serializers.ModelSerializer):
    closed_by_name = serializers.CharField(source='closed_by.full_name', read_only=True)
    class Meta:
        model = AccountingPeriod
        fields = '__all__'
        read_only_fields = ['closed_at', 'closed_by', 'closed_by_name']

class JournalItemSerializer(serializers.ModelSerializer):
    """
    Serializer cho các dòng chi tiết của chứng từ.
    """
    account_code = serializers.CharField(source='account.code', read_only=True)
    account_name = serializers.CharField(source='account.name', read_only=True)
    partner_name = serializers.CharField(source='partner.name', read_only=True)

    class Meta:
        model = JournalItem
        fields = [
            'id', 'account', 'account_code', 'account_name', 
            'partner', 'partner_name', 'description', 
            'debit', 'credit', 'tax_rate', 'tax_amount'
        ]

class JournalEntrySerializer(serializers.ModelSerializer):
    """
    Serializer chính cho Chứng từ kế toán, bao gồm cả nội dung chi tiết (items).
    Thực hiện kiểm tra tính cân bằng và các quy tắc nghiệp vụ khi lưu.
    """
    items = JournalItemSerializer(many=True)
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)

    class Meta:
        model = JournalEntry
        fields = [
            'id', 'entry_type', 'entry_number', 'date', 'status', 
            'description', 'items', 'created_by_name', 'created_at', 'updated_at'
        ]
        read_only_fields = ['entry_number', 'status', 'created_by_name']

    def validate(self, attrs):
        # 1. Kiểm tra kỳ kế toán đã bị khóa chưa?
        entry_date = attrs.get('date', date.today())
        locked_periods = AccountingPeriod.objects.filter(
            year=entry_date.year, 
            month=entry_date.month, 
            status='CLOSED'
        )
        if locked_periods.exists():
            raise ValidationError("Ngày chứng từ này thuộc kỳ kế toán đã bị Khóa sổ. Không thể sửa đổi!")

        # 2. Kiểm tra Cân bằng phương trình Kế toán (Tổng Nợ = Tổng Có)
        items = attrs.get('items', [])
        total_debit = sum(item.get('debit', 0) for item in items)
        total_credit = sum(item.get('credit', 0) for item in items)
        
        if total_debit != total_credit:
            raise ValidationError(f"Chứng từ không cân bằng. Tổng Nợ: {total_debit}, Tổng Có: {total_credit}")
        
        # 3. Validation Account cấp con (Leaf Nodes)
        for item in items:
            account = item['account']
            if account.children.exists():
                raise ValidationError(f"Tài khoản {account.code} không phải là tài khoản cấp chi tiết nhất (Leaf Node). Vui lòng chọn tài khoản con.")

            # Bật Partner ID cho nhóm công nợ
            if account.code.startswith(('131', '331', '141')) and not item.get('partner'):
                 raise ValidationError(f"Tài khoản công nợ {account.code} bắt buộc phải chọn Đối tượng (Partner_ID).")

        return attrs

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        
        # Sinh mã chứng từ tự động với Transaction DB Lock (Chống Race conditions)
        with transaction.atomic():
            entry_type = validated_data.get('entry_type', 'JV')
            entry_date = validated_data.get('date')
            prefix = f"{entry_type}-{entry_date.strftime('%Y%m')}-"
            
            # Lấy số sequence lớn nhất đang có
            last_entry = JournalEntry.objects.select_for_update().filter(entry_number__startswith=prefix).order_by('-entry_number').first()
            if last_entry:
                last_seq = int(last_entry.entry_number.split('-')[-1])
                new_seq = last_seq + 1
            else:
                new_seq = 1
                
            validated_data['entry_number'] = f"{prefix}{str(new_seq).zfill(5)}"
            
            # Tạo Master record
            journal_entry = JournalEntry.objects.create(**validated_data)
            
            # Tạo Detail records
            for item_data in items_data:
                JournalItem.objects.create(journal_entry=journal_entry, **item_data)
                
            return journal_entry
