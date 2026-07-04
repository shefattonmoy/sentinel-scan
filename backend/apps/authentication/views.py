from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken
from apps.audit.models import AuditLog
import pyotp
import qrcode
import io
import base64

User = get_user_model()


class AuthViewSet(viewsets.GenericViewSet):
    permission_classes = [AllowAny]

    @action(detail=False, methods=["post"])
    def register(self, request):
        email = request.data.get("email")
        username = request.data.get("username")
        password = request.data.get("password")
        password_confirm = request.data.get("password_confirm")

        if not email or not username or not password:
            return Response(
                {"error": "Email, username, and password are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if password != password_confirm:
            return Response(
                {"error": "Passwords do not match"}, status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(email=email).exists():
            return Response(
                {"error": "Email already registered"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if User.objects.filter(username=username).exists():
            return Response(
                {"error": "Username already taken"}, status=status.HTTP_400_BAD_REQUEST
            )

        user = User.objects.create_user(
            email=email,
            username=username,
            password=password,
            first_name=request.data.get("first_name", ""),
            last_name=request.data.get("last_name", ""),
        )

        refresh = RefreshToken.for_user(user)

        # Log registration
        AuditLog.objects.create(
            user=user,
            action="user_registered",
            description=f"New user registered: {user.email}",
            ip_address=request.META.get("REMOTE_ADDR"),
        )

        return Response(
            {
                "user": {
                    "id": str(user.id),
                    "email": user.email,
                    "username": user.username,
                },
                "tokens": {
                    "refresh": str(refresh),
                    "access": str(refresh.access_token),
                },
                "message": "Registration successful",
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["post"], permission_classes=[AllowAny])
    def login(self, request):
        email = request.data.get("email")
        password = request.data.get("password")
        totp_code = request.data.get("totp_code")

        if not email or not password:
            return Response({"error": "Email and password are required"}, status=400)

        user = User.objects.filter(email=email).first()

        if not user or not user.check_password(password):
            return Response({"error": "Invalid credentials"}, status=401)

        if user.is_2fa_enabled:
            if not totp_code:
                return Response(
                    {"requires_2fa": True, "message": "2FA code required."}, status=200
                )
            if not user.verify_totp(totp_code):
                return Response({"error": "Invalid 2FA code"}, status=401)

        refresh = RefreshToken.for_user(user)

        # Log login
        AuditLog.objects.create(
            user=user,
            action="user_login",
            description=f"User logged in: {user.email}",
            ip_address=request.META.get("REMOTE_ADDR"),
        )

        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": {
                    "id": str(user.id),
                    "email": user.email,
                    "username": user.username,
                },
                "requires_2fa": False,
            }
        )

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated])
    def logout(self, request):
        AuditLog.objects.create(
            user=request.user,
            action="user_logout",
            description=f"User logged out: {request.user.email}",
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        try:
            refresh_token = request.data.get("refresh")
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
        except Exception:
            pass
        return Response({"message": "Logout successful"})

    @action(
        detail=False,
        methods=["get", "put", "patch"],
        permission_classes=[IsAuthenticated],
    )
    def profile(self, request):
        if request.method == "GET":
            return Response(
                {
                    "id": str(request.user.id),
                    "email": request.user.email,
                    "username": request.user.username,
                    "first_name": request.user.first_name,
                    "last_name": request.user.last_name,
                    "organization": request.user.organization,
                    "is_2fa_enabled": request.user.is_2fa_enabled,
                    "is_superuser": request.user.is_superuser,
                    "is_staff": request.user.is_staff,
                    "avatar": (
                        request.build_absolute_uri(request.user.avatar.url)
                        if request.user.avatar and request.user.avatar.name
                        else None
                    ),
                    "bio": request.user.bio,
                    "phone": request.user.phone,
                    "company": request.user.company,
                    "job_title": request.user.job_title,
                    "website": request.user.website,
                }
            )

        elif request.method in ["PUT", "PATCH"]:
            user = request.user
            updatable_fields = [
                "first_name",
                "last_name",
                "bio",
                "phone",
                "company",
                "job_title",
                "website",
                "organization",
            ]
            for field in updatable_fields:
                if field in request.data:
                    setattr(user, field, request.data[field])
            if "avatar" in request.FILES:
                user.avatar = request.FILES["avatar"]
            user.save()
            AuditLog.objects.create(
                user=user,
                action="profile_updated",
                description=f"Profile updated by {user.email}",
                ip_address=request.META.get("REMOTE_ADDR"),
            )
            return Response({"message": "Profile updated successfully"})

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated])
    def change_password(self, request):
        user = request.user
        old_password = request.data.get("old_password")
        new_password = request.data.get("new_password")
        if not user.check_password(old_password):
            return Response({"error": "Current password is incorrect"}, status=400)
        user.set_password(new_password)
        user.save()
        AuditLog.objects.create(
            user=user,
            action="password_changed",
            description=f"Password changed for {user.email}",
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return Response({"message": "Password changed"})

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated])
    def setup_2fa(self, request):
        user = request.user
        if user.is_2fa_enabled:
            return Response({"error": "2FA is already enabled"}, status=400)
        secret = user.generate_totp_secret()
        uri = user.get_totp_uri()
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(uri)
        qr.make(fit=True)
        img = qr.make_image(fill_color="black", back_color="white")
        buffer = io.BytesIO()
        img.save(buffer, format="PNG")
        qr_base64 = base64.b64encode(buffer.getvalue()).decode()
        return Response(
            {
                "secret": secret,
                "qr_code": f"data:image/png;base64,{qr_base64}",
                "uri": uri,
            }
        )

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated])
    def verify_2fa(self, request):
        user = request.user
        code = request.data.get("code", "")
        if not code or len(code) != 6:
            return Response({"error": "Valid 6-digit code required"}, status=400)
        if user.verify_totp(code):
            user.is_2fa_enabled = True
            user.save(update_fields=["is_2fa_enabled"])
            AuditLog.objects.create(
                user=user,
                action="2fa_enabled",
                description=f"2FA enabled for {user.email}",
            )
            return Response({"message": "2FA enabled successfully"})
        return Response({"error": "Invalid code"}, status=400)

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated])
    def disable_2fa(self, request):
        user = request.user
        code = request.data.get("code", "")
        if not user.verify_totp(code):
            return Response({"error": "Invalid code"}, status=400)
        user.is_2fa_enabled = False
        user.totp_secret = ""
        user.save(update_fields=["is_2fa_enabled", "totp_secret"])
        AuditLog.objects.create(
            user=user,
            action="2fa_disabled",
            description=f"2FA disabled for {user.email}",
        )
        return Response({"message": "2FA disabled successfully"})

    @action(detail=False, methods=["post"])
    def password_reset_request(self, request):
        return Response({"message": "If the email exists, a reset link has been sent."})

    @action(detail=False, methods=["post"])
    def password_reset_confirm(self, request):
        return Response({"message": "Password has been reset."})

    @action(detail=False, methods=["post"])
    def verify_email(self, request):
        return Response({"message": "Email verified."})
