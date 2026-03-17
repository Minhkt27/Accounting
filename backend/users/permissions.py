from rest_framework import permissions

class IsAdmin(permissions.BasePermission):
    """
    Chỉ cho phép người dùng có vai trò ADMIN truy cập.
    """
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == 'ADMIN')

class IsChiefAccountantOrAdmin(permissions.BasePermission):
    """
    Cho phép Kế toán trưởng hoặc Admin truy cập.
    """
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return request.user.role in ['ADMIN', 'CHIEF_ACCOUNTANT']

class IsAccountantOrAbove(permissions.BasePermission):
    """
    Cho phép từ Kế toán viên trở lên truy cập.
    """
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)
