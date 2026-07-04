from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import AuthViewSet

urlpatterns = [
    path('login/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('register/', AuthViewSet.as_view({'post': 'register'}), name='auth-register'),
    path('logout/', AuthViewSet.as_view({'post': 'logout'}), name='auth-logout'),
    path('profile/', AuthViewSet.as_view({'get': 'profile', 'put': 'profile', 'patch': 'profile'}), name='auth-profile'),
    path('change-password/', AuthViewSet.as_view({'post': 'change_password'}), name='auth-change-password'),
    path('password-reset/', AuthViewSet.as_view({'post': 'password_reset_request'}), name='auth-password-reset'),
    path('password-reset-confirm/', AuthViewSet.as_view({'post': 'password_reset_confirm'}), name='auth-password-reset-confirm'),
    path('verify-email/', AuthViewSet.as_view({'post': 'verify_email'}), name='auth-verify-email'),
    path('setup-2fa/', AuthViewSet.as_view({'post': 'setup_2fa'}), name='auth-setup-2fa'),
    path('verify-2fa/', AuthViewSet.as_view({'post': 'verify_2fa'}), name='auth-verify-2fa'),
    path('disable-2fa/', AuthViewSet.as_view({'post': 'disable_2fa'}), name='auth-disable-2fa'),
]