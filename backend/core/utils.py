from django.db import transaction
from django.utils import timezone

def generate_sequence_code(model_class, field_name, prefix, padding=5):
    """
    Tạo mã duy nhất theo chuỗi tăng dần.
    Định dạng: PREFIX-00001
    """
    last_record = model_class.objects.filter(**{f"{field_name}__startswith": prefix}).order_by(f"-{field_name}").first()
    
    if last_record:
        last_code = getattr(last_record, field_name)
        try:
            # Lấy phần số cuối cùng sau dấu gạch ngang
            last_seq = int(last_code.split('-')[-1])
            new_seq = last_seq + 1
        except (ValueError, IndexError):
            new_seq = 1
    else:
        new_seq = 1
    
    return f"{prefix}{str(new_seq).zfill(padding)}"

def generate_date_based_code(model_class, field_name, prefix_type, date_obj=None, padding=5):
    """
    Tạo mã dựa trên ngày tháng (Yêu cầu cho Hóa đơn, Chứng từ).
    Định dạng: TYPE-YYYYMM-00001
    """
    if date_obj is None:
        date_obj = timezone.now().date()
    
    prefix = f"{prefix_type}-{date_obj.strftime('%Y%m')}-"
    return generate_sequence_code(model_class, field_name, prefix, padding)

from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status

def custom_exception_handler(exc, context):
    """
    Tùy biến bộ xử lý lỗi của DRF để luôn trả về JSON cho mọi loại Exception.
    """
    response = exception_handler(exc, context)

    if response is None:
        # Nếu DRF không tự xử lý được (VD: ValueError, NameError...)
        if isinstance(exc, ValueError):
            data = {'error': str(exc)}
            return Response(data, status=status.HTTP_400_BAD_REQUEST)
        
        # Lỗi 500 khác
        data = {
            'error': 'Lỗi máy chủ hệ thống.',
            'detail': str(exc)
        }
        return Response(data, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return response
