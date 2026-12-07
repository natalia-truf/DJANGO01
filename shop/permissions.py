
from django.utils import timezone
from rest_framework.permissions import BasePermission, SAFE_METHODS


def is_manager(user):
    """Проверяет, является ли пользователь продавцом, администратором или суперпользователем."""
    if not user or not user.is_authenticated:
        return False

    if user.is_superuser:
        return True

    return (
        hasattr(user, 'profile')
        and user.profile.role in ['admin', 'seller']
    )


class IsManager(BasePermission):
    """Доступ только продавцам, администраторам и суперпользователям."""

    message = 'У вас недостаточно прав для выполнения этой операции.'

    def has_permission(self, request, view):
        return is_manager(request.user)


class IsManagerOrReadOnly(BasePermission):
    """Просмотр доступен всем, изменение — только менеджерам."""

    message = 'Изменять данные могут только продавцы и администраторы.'

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True

        return is_manager(request.user)



class TotpRequired(BasePermission):
    message = 'Необходимо пройти дополнительную OTP-аутентификацию.'

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        session = request.session

        otp_good = (
            session.get('totp_user_id') == request.user.id
            and session.get('totp_activated', False)
            and session.get('totp_timeout', 0) > timezone.now().timestamp()
        )

        if not otp_good:
            session['totp_activated'] = False
            session.pop('totp_timeout', None)
            session.pop('totp_user_id', None)
            return False

        return True



def is_admin_or_seller(user):
    return is_manager(user)
