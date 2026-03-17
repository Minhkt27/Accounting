from rest_framework import serializers
from .models import Account, Partner

class AccountSerializer(serializers.ModelSerializer):
    """
    Serializer cho Tài khoản, hỗ trợ đệ quy để hiển thị cấu trúc cây tài khoản.
    """
    children = serializers.SerializerMethodField()

    class Meta:
        model = Account
        fields = ['id', 'code', 'name', 'parent', 'account_type', 'children']
        extra_kwargs = {'code': {'required': False}}
    
    def validate(self, data):
        """
        Kiểm tra ràng buộc nghiệp vụ: Tài khoản con phải cùng loại với tài khoản cha.
        """
        parent = data.get('parent')
        account_type = data.get('account_type')

        if parent and account_type:
            if parent.account_type != account_type:
                raise serializers.ValidationError({
                    "account_type": f"Tài khoản con ({account_type}) phải cùng loại với tài khoản cha ({parent.account_type})."
                })
        
        return data
    
    def get_children(self, obj):
        # Đệ quy trả về các account con
        children = obj.children.all()
        if children.exists():
            return AccountSerializer(children, many=True).data
        return []

class SimpleAccountSerializer(serializers.ModelSerializer):
    """
    Serializer rút gọn cho Danh mục tài khoản (không đệ quy),
    thường dùng cho các dropdown hoặc danh sách phẳng.
    """
    class Meta:
        model = Account
        fields = ['id', 'code', 'name', 'parent', 'account_type']

class PartnerSerializer(serializers.ModelSerializer):
    """
    Serializer đơn giản cho Đối tác (Khách hàng/Nhà cung cấp).
    """
    class Meta:
        model = Partner
        fields = '__all__'
        extra_kwargs = {'partner_code': {'required': False}}
