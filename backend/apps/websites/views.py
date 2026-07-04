from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
import secrets
import string
from .models import Website
from .serializers import (
    WebsiteSerializer,
    WebsiteCreateSerializer,
    WebsiteVerificationSerializer,
)
from apps.audit.models import AuditLog


class WebsiteViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Website.objects.filter(owner=self.request.user)

    def get_serializer_class(self):
        if self.action == "create":
            return WebsiteCreateSerializer
        return WebsiteSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        url = serializer.validated_data["url"]
        if Website.objects.filter(owner=request.user, url=url).exists():
            return Response(
                {"error": "You have already added this website"},
                status=status.HTTP_409_CONFLICT,
            )

        website = Website.objects.create(
            owner=request.user,
            name=serializer.validated_data["name"],
            url=url,
            verification_token=self._generate_verification_token(),
        )

        # Log website added
        AuditLog.objects.create(
            user=request.user,
            action="website_added",
            description=f"Website added: {website.name} ({website.url})",
            metadata={"website_id": str(website.id)},
            ip_address=request.META.get("REMOTE_ADDR"),
        )

        return Response(WebsiteSerializer(website).data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        website = self.get_object()
        AuditLog.objects.create(
            user=request.user,
            action="website_deleted",
            description=f"Website deleted: {website.name} ({website.url})",
            ip_address=request.META.get("REMOTE_ADDR"),
        )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["post"])
    def verify(self, request, pk=None):
        website = self.get_object()
        if website.is_verified:
            return Response(
                {"message": "Website is already verified", "is_verified": True}
            )

        website.is_verified = True
        website.verification_method = request.data.get("method", "dns")
        website.save()

        AuditLog.objects.create(
            user=request.user,
            action="website_verified",
            description=f"Website verified: {website.name}",
            ip_address=request.META.get("REMOTE_ADDR"),
        )

        return Response(
            {"message": "Website verified successfully", "is_verified": True}
        )

    @action(detail=True, methods=["get"])
    def verification_token(self, request, pk=None):
        website = self.get_object()
        if website.is_verified:
            return Response(
                {"message": "Website is already verified", "is_verified": True}
            )
        dns_record = f"sentinelscan-verify={website.verification_token}"
        verification_url = f"{website.url}/sentinelscan-verify.html"
        meta_tag = f'<meta name="sentinelscan-verify" content="{website.verification_token}" />'
        return Response(
            {
                "token": website.verification_token,
                "instructions": {
                    "dns": {
                        "description": "Add this TXT record to your DNS configuration",
                        "record": dns_record,
                        "host": "@ or yourdomain.com",
                        "type": "TXT",
                        "value": dns_record,
                    },
                    "file": {
                        "description": "Upload this file to your website root",
                        "url": verification_url,
                        "content": website.verification_token,
                    },
                    "meta": {
                        "description": "Add this meta tag to your website homepage",
                        "tag": meta_tag,
                        "location": "Add to <head> section of your homepage",
                    },
                },
            }
        )

    @action(detail=True, methods=["get"])
    def scan_history(self, request, pk=None):
        from apps.scans.models import Scan

        website = self.get_object()
        scans = Scan.objects.filter(website=website).order_by("-created_at")
        return Response(
            [
                {
                    "id": str(s.id),
                    "status": s.status,
                    "security_score": s.security_score,
                    "scan_type": s.scan_type,
                    "created_at": s.created_at,
                    "completed_at": s.completed_at,
                }
                for s in scans
            ]
        )

    @action(detail=True, methods=["get"])
    def stats(self, request, pk=None):
        from apps.scans.models import Scan
        from apps.vulnerabilities.models import Vulnerability
        from django.db.models import Avg

        website = self.get_object()
        scans = Scan.objects.filter(website=website)
        completed_scans = scans.filter(status="completed")
        return Response(
            {
                "total_scans": scans.count(),
                "completed_scans": completed_scans.count(),
                "failed_scans": scans.filter(status="failed").count(),
                "average_score": completed_scans.aggregate(Avg("security_score"))[
                    "security_score__avg"
                ]
                or 0,
                "last_scan": (
                    scans.order_by("-created_at").first().created_at
                    if scans.exists()
                    else None
                ),
                "vulnerabilities": {
                    "total": Vulnerability.objects.filter(
                        scan__website=website
                    ).count(),
                    "by_severity": {
                        severity: Vulnerability.objects.filter(
                            scan__website=website, severity=severity
                        ).count()
                        for severity in ["critical", "high", "medium", "low", "info"]
                    },
                },
            }
        )

    @action(detail=True, methods=["delete"])
    def delete_scans(self, request, pk=None):
        from apps.scans.models import Scan

        website = self.get_object()
        Scan.objects.filter(website=website).delete()
        return Response({"message": "All scans deleted successfully"})

    def _generate_verification_token(self):
        alphabet = string.ascii_letters + string.digits
        return "".join(secrets.choice(alphabet) for _ in range(32))
