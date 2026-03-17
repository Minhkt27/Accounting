from rest_framework import serializers
from .models import Invoice, InvoiceLine

class InvoiceLineSerializer(serializers.ModelSerializer):
    """
    Serializer cho từng dòng chi tiết của Hóa đơn.
    """
    class Meta:
        model = InvoiceLine
        fields = ['id', 'description', 'account', 'amount', 'tax_rate']

class InvoiceSerializer(serializers.ModelSerializer):
    """
    Serializer chính cho Hóa đơn, bao gồm cả các dòng chi tiết (lines).
    Ghi đè phương thức create để lưu đồng thời Header và Lines.
    """
    lines = InvoiceLineSerializer(many=True)

    class Meta:
        model = Invoice
        fields = ['id', 'invoice_type', 'invoice_number', 'partner', 'invoice_date', 'status', 'total_amount', 'tax_amount', 'lines', 'journal_entry']
        read_only_fields = ['status', 'journal_entry', 'total_amount', 'tax_amount']
        extra_kwargs = {'invoice_number': {'required': False}}

    def create(self, validated_data):
        lines_data = validated_data.pop('lines')
        
        # Tính toán tổng tiền ngay từ data gửi lên để đảm bảo lưu đúng ngay từ đầu
        total_amount = sum(line.get('amount', 0) for line in lines_data)
        tax_amount = sum(line.get('amount', 0) * line.get('tax_rate', 0) / 100 for line in lines_data)
        
        validated_data['total_amount'] = total_amount
        validated_data['tax_amount'] = tax_amount
        
        invoice = Invoice.objects.create(**validated_data)
        for line_data in lines_data:
            InvoiceLine.objects.create(invoice=invoice, **line_data)
        return invoice

    def update(self, instance, validated_data):
        lines_data = validated_data.pop('lines', None)
        
        if lines_data is not None:
            # Tính toán lại tổng tiền từ lines mới
            validated_data['total_amount'] = sum(line.get('amount', 0) for line in lines_data)
            validated_data['tax_amount'] = sum(line.get('amount', 0) * line.get('tax_rate', 0) / 100 for line in lines_data)
            
            # Xóa dòng cũ và tạo dòng mới
            instance.lines.all().delete()
            for line_data in lines_data:
                InvoiceLine.objects.create(invoice=instance, **line_data)
        
        instance = super().update(instance, validated_data)
        return instance
