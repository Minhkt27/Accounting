from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import JournalEntry, JournalItem
from .serializers import JournalEntrySerializer

class JournalEntryViewSet(viewsets.ModelViewSet):
    """
    API để quản lý các Bút toán kế toán (Journal Entries).
    Hỗ trợ hạch toán thủ công các nghiệp vụ kế toán tổng hợp.
    Lưu ý: Hành động xóa sẽ chuyển trạng thái sang 'VOIDED'.
    """
    queryset = JournalEntry.objects.all().order_by('-created_at')
    serializer_class = JournalEntrySerializer
    permission_classes = [IsAuthenticated]

    def perform_destroy(self, instance):
        # Override delete action to perform soft-delete/voiding
        instance.status = 'VOIDED'
        instance.save()
