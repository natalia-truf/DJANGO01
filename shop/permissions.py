
from django.utils import timezone
from rest_framework.permissions import BasePermission


def is_manager(user):
    if not user.is_authenticated:
        return False

    return user.is_superuser or (
        hasattr(user, 'profile')
        and user.profile.role in ['admin', 'seller']
    )


class IsManager(BasePermission):
    message = 'У вас недостаточно прав для выполнения этой операции.'

    def has_permission(self, request, view):
        return is_manager(request.user)




class TotpRequired(BasePermission):
    message = 'Необходимо пройти дополнительную OTP-аутентификацию.'

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        profile = request.user.profile

        if not profile.otp_enabled:
            return True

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