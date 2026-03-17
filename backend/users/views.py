from rest_framework import viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import User
from .serializers import UserSerializer
from .permissions import IsAdmin

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('-id')
    serializer_class = UserSerializer
    
    def get_permissions(self):
        """
        Phân quyền động:
        - Hành động 'me' (lấy thông tin bản thân) chỉ cần IsAuthenticated.
        - Các hành động khác (CRUD người dùng) yêu cầu IsAdmin.
        """
        if self.action == 'me':
            return [permissions.IsAuthenticated()]
        return [IsAdmin()]

    @action(detail=False, methods=['get', 'put', 'patch'])
    def me(self, request):
        user = request.user
        if request.method in ['PUT', 'PATCH']:
            # Chỉ ADMIN mới được sửa vai trò hoặc trạng thái hoạt động
            if user.role != 'ADMIN':
                request.data.pop('role', None)
                request.data.pop('is_active', None)
                request.data.pop('is_staff', None)
                request.data.pop('username', None) # Ko cho đổi username

            serializer = self.get_serializer(user, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)
        
        serializer = self.get_serializer(user)
        return Response(serializer.data)
