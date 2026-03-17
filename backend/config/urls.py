from django.contrib import admin
from django.urls import path, include
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from django.http import JsonResponse

def custom_404_handler(request, exception):
    return JsonResponse({'error': 'Đường dẫn không tồn tại (404).'}, status=404)

def custom_500_handler(request, *args, **kwargs):
    return JsonResponse({'error': 'Lỗi máy chủ nội bộ (500). Vui lòng liên hệ quản trị viên.'}, status=500)

handler404 = 'config.urls.custom_404_handler'
handler500 = 'config.urls.custom_500_handler'

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/login/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/master/', include('accounts.urls')),
    path('api/accounting/', include('accounting.urls')),
    path('api/invoicing/', include('invoicing.urls')),
    path('api/fixed-assets/', include('fixed_assets.urls')),
    path('api/cash-bank/', include('cash_bank.urls')),
    path('api/reports/', include('reports.urls')),
    path('api/users/', include('users.urls')),
]
