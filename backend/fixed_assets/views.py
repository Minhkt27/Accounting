from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from datetime import date
from .models import FixedAsset
from .serializers import FixedAssetSerializer
from users.permissions import IsChiefAccountantOrAdmin

class FixedAssetViewSet(viewsets.ModelViewSet):
    """
    API để quản lý Tài sản cố định (Fixed Assets).
    Cung cấp chức năng theo dõi tài sản và chạy khấu hao định kỳ.
    """
    queryset = FixedAsset.objects.all().order_by('-created_at')
    serializer_class = FixedAssetSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        # Các hành động thay đổi danh mục hoặc ghi sổ hàng loạt yêu cầu quyền cao hơn
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'bulk_depreciate']:
            return [IsChiefAccountantOrAdmin()]
        # Xem danh sách và trích khấu hao lẻ (tạo bản nháp) cho phép nhân viên thực hiện
        return [IsAuthenticated()]

    @action(detail=True, methods=['post'])
    def run_depreciation(self, request, pk=None):
        asset = self.get_object()
        target_date_str = request.data.get('target_date', str(date.today()))
        
        try:
           target_date = date.fromisoformat(target_date_str)
           je = asset.run_depreciation(target_date)
           return Response({
               'message': f'Trích khấu hao thành công cho tài sản {asset.asset_code}',
               'journal_entry_id': je.id,
               'entry_number': je.entry_number
           })
        except ValueError as e:
           return Response({'error': str(e)}, status=400)
        except Exception as e:
           return Response({'error': 'Lỗi hệ thống khi trích khấu hao.', 'detail': str(e)}, status=500)

    @action(detail=False, methods=['post'])
    def bulk_depreciate(self, request):
        target_date_str = request.data.get('target_date', str(date.today()))
        try:
            target_date = date.fromisoformat(target_date_str)
        except ValueError:
            return Response({'error': 'Định dạng ngày không hợp lệ.'}, status=400)

        assets = self.get_queryset()
        success_count = 0
        errors = []

        for asset in assets:
            try:
                asset.run_depreciation(target_date)
                success_count += 1
            except ValueError as e:
                errors.append(f"{asset.asset_code}: {str(e)}")
            except Exception as e:
                errors.append(f"{asset.asset_code}: Lỗi hệ thống ({str(e)})")

        return Response({
            'message': f'Đã thực hiện trích khấu hao cho {success_count} tài sản.',
            'success_count': success_count,
            'errors': errors
        })
