from rest_framework import serializers
from .models import Payment

class PaymentSerializer(serializers.ModelSerializer):
    """
    Serializer cho Phiếu Thu/Chi.
    """
    class Meta:
        model = Payment
        fields = '__all__'
        read_only_fields = ['journal_entry']
        extra_kwargs = {'payment_number': {'required': False}}
