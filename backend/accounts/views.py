from rest_framework import viewsets
from .models import Account, Partner
from .serializers import AccountSerializer, PartnerSerializer, SimpleAccountSerializer
from rest_framework.permissions import IsAuthenticated

class AccountViewSet(viewsets.ModelViewSet):
    """
    API để quản lý Danh mục tài khoản kế toán (Chart of Accounts).
    Cho phép: Xem danh sách, tạo mới, cập nhật và xóa tài khoản.
    """
    queryset = Account.objects.all().order_by('-created_at')
    serializer_class = AccountSerializer
    permission_classes = [IsAuthenticated]
    
    def destroy(self, request, *args, **kwargs):
        from django.db.models import ProtectedError
        from rest_framework.response import Response
        from rest_framework import status
        
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError as e:
            return Response(
                {"error": f"Không thể xóa tài khoản này vì đang có dữ liệu liên quan (chứng từ, hóa đơn hoặc tài sản)."},
                status=status.HTTP_400_BAD_REQUEST
            )

    def get_serializer_class(self):
        if self.action == 'list' and self.request.query_params.get('flat') == 'true':
            return SimpleAccountSerializer
        return AccountSerializer

    def get_queryset(self):
        # Mặc định list gốc để load cây
        queryset = super().get_queryset()
        if self.action == 'list':
            # Nếu truyền flat=true thì trả về toàn bộ danh sách (để làm dropdown)
            if self.request.query_params.get('flat') == 'true':
                return queryset.order_by('code')
            return queryset.filter(parent__isnull=True).order_by('-created_at')
        return queryset

class PartnerViewSet(viewsets.ModelViewSet):
    """
    API để quản lý Đối tác (Khách hàng và Nhà cung cấp).
    Cho phép: Xem danh sách, tạo mới, cập nhật và xóa thông tin đối tác.
    """
    queryset = Partner.objects.all().order_by('-created_at')
    serializer_class = PartnerSerializer
    permission_classes = [IsAuthenticated]

