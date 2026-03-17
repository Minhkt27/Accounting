from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from datetime import date
from .models import FixedAsset
from .serializers import FixedAssetSerializer

class FixedAssetViewSet(viewsets.ModelViewSet):
    """
    API để quản lý Tài sản cố định (Fixed Assets).
    Cung cấp chức năng theo dõi tài sản và chạy khấu hao định kỳ.
    """
    queryset = FixedAsset.objects.all().order_by('-created_at')
    serializer_class = FixedAssetSerializer
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['post'])
    def run_depreciation(self, request, pk=None):
        asset = self.get_object()
        target_date_str = request.data.get('target_date', str(date.today()))
        
        try:
           target_date = date.fromisoformat(target_date_str)
           je = asset.run_depreciation(target_date)
           return Response({'status': 'Đã chạy khấu hao thành công', 'journal_entry_id': je.id})
        except Exception as e:
           return Response({'error': str(e)}, status=400)
