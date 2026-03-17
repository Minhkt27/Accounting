from django.db import transaction
from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Invoice
from .serializers import InvoiceSerializer
from users.permissions import IsChiefAccountantOrAdmin

class InvoiceViewSet(viewsets.ModelViewSet):
    """
    API để quản lý Hóa đơn (Invoices).
    Hỗ trợ các quy trình duyệt hóa đơn (sinh bút toán) và hủy hóa đơn.
    """
    queryset = Invoice.objects.all().order_by('-created_at')
    serializer_class = InvoiceSerializer
    
    def get_permissions(self):
        """
        Phân quyền chuyên biệt:
        - Duyệt (approve) và Hủy (void) yêu cầu quyền Kế toán trưởng hoặc Admin.
        - Các thao tác khác yêu cầu đăng nhập.
        """
        if self.action in ['approve', 'void']:
            return [IsChiefAccountantOrAdmin()]
        return [permissions.IsAuthenticated()]

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        invoice = self.get_object()
        if invoice.status != 'POSTED':
            try:
                with transaction.atomic():
                    invoice.status = 'POSTED'
                    invoice.save()  # Sẽ trigger việc sinh JournalEntry
                return Response({'status': 'Hóa đơn đã được duyệt và hạch toán thành công'})
            except Exception as e:
                return Response({'error': f'Lỗi hệ thống khi hạch toán: {str(e)}'}, status=500)
        return Response({'status': 'Hóa đơn đã được duyệt từ trước'}, status=400)
    
    @action(detail=True, methods=['post'])
    def void(self, request, pk=None):
        invoice = self.get_object()
        try:
            with transaction.atomic():
                invoice.status = 'VOIDED'
                invoice.save()  # Override save() sẽ void luôn JournalEntry đi kèm
            return Response({'status': 'Đã hủy hóa đơn và bút toán.'})
        except Exception as e:
            return Response({'error': f'Lỗi hệ thống khi hủy hóa đơn: {str(e)}'}, status=500)
