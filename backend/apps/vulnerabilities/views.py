from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from .models import Vulnerability


class VulnerabilityViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Vulnerability.objects.filter(scan__website__owner=self.request.user)

    @action(detail=True, methods=["post"])
    def update_status(self, request, pk=None):
        """Update remediation status of a vulnerability"""
        vuln = self.get_object()
        new_status = request.data.get("status")

        if new_status not in dict(Vulnerability.STATUS_CHOICES):
            return Response(
                {
                    "error": "Invalid status. Valid: open, in_progress, fixed, accepted_risk"
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        vuln.remediation_status = new_status
        if new_status == "fixed":
            vuln.fixed_at = timezone.now()
        vuln.save()

        return Response(
            {
                "message": "Status updated successfully",
                "id": str(vuln.id),
                "status": vuln.remediation_status,
                "fixed_at": vuln.fixed_at,
            }
        )

    @action(detail=False, methods=["get"])
    def checklist(self, request):
        """Get remediation checklist for a scan"""
        scan_id = request.query_params.get("scan_id")
        if not scan_id:
            return Response(
                {"error": "scan_id query parameter is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        vulns = (
            self.get_queryset()
            .filter(scan_id=scan_id)
            .order_by("-severity", "-created_at")
        )

        total = vulns.count()
        fixed = vulns.filter(remediation_status="fixed").count()
        in_progress = vulns.filter(remediation_status="in_progress").count()
        accepted_risk = vulns.filter(remediation_status="accepted_risk").count()
        open_count = vulns.filter(remediation_status="open").count()
        progress = int((fixed / total) * 100) if total > 0 else 100

        return Response(
            {
                "scan_id": scan_id,
                "total": total,
                "fixed": fixed,
                "in_progress": in_progress,
                "accepted_risk": accepted_risk,
                "open": open_count,
                "progress": progress,
                "items": [
                    {
                        "id": str(v.id),
                        "title": v.title,
                        "severity": v.severity,
                        "module": v.module,
                        "description": v.description,
                        "recommendation": v.recommendation,
                        "evidence": v.evidence,
                        "status": v.remediation_status,
                        "fixed_at": v.fixed_at,
                    }
                    for v in vulns
                ],
            }
        )

    def list(self, request):
        """List vulnerabilities with optional scan filter"""
        scan_id = request.query_params.get("scan_id")
        queryset = self.get_queryset()
        if scan_id:
            queryset = queryset.filter(scan_id=scan_id)

        return Response(
            [
                {
                    "id": str(v.id),
                    "scan_id": str(v.scan.id),
                    "module": v.module,
                    "severity": v.severity,
                    "title": v.title,
                    "description": v.description,
                    "recommendation": v.recommendation,
                    "evidence": v.evidence,
                    "status": v.remediation_status,
                    "fixed_at": v.fixed_at,
                    "created_at": v.created_at,
                }
                for v in queryset
            ]
        )
