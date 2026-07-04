# backend/core/urls.py
from django.conf import settings
from django.contrib import admin
from django.urls import path, include
from django.conf.urls.static import static
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def api_root(request, format=None):
    return Response(
        {
            "message": "SentinelScan API v1.0",
            "endpoints": {
                "auth": "/api/auth/",
                "websites": "/api/websites/",
                "scans": "/api/scans/",
                "reports": "/api/reports/",
                "monitoring": "/api/monitoring/metrics/",
            },
        }
    )


urlpatterns = [
    path("", api_root, name="api-root"),
    path("admin/", admin.site.urls),
    path("api/", api_root, name="api-root"),
    path("api/auth/", include("apps.authentication.urls")),
    path("api/", include("apps.websites.urls")),
    path("api/", include("apps.scans.urls")),
    path("api/", include("apps.reports.urls")),
    path("api/", include("apps.vulnerabilities.urls")),
    path("api/", include("apps.notifications.urls")),
    path("api/", include("apps.audit.urls")),
    path("api/monitoring/", include("apps.monitoring.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
