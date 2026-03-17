from rest_framework import serializers
from .models import FixedAsset

class FixedAssetSerializer(serializers.ModelSerializer):
    """
    Serializer cho Tài sản cố định.
    """
    class Meta:
        model = FixedAsset
        fields = '__all__'
        extra_kwargs = {'asset_code': {'required': False}}
