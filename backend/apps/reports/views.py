from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from .models import ScanReport
from .services import ReportGenerator
from apps.scans.models import Scan
from apps.audit.models import AuditLog


class ReportViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ScanReport.objects.filter(scan__website__owner=self.request.user)

    @action(detail=False, methods=["post"])
    def generate(self, request):
        scan_id = request.data.get("scan_id")
        report_type = request.data.get("report_type", "pdf")

        if not scan_id:
            return Response(
                {"error": "scan_id is required"}, status=status.HTTP_400_BAD_REQUEST
            )

        scan = get_object_or_404(Scan, id=scan_id, website__owner=request.user)
        ScanReport.objects.filter(scan=scan, report_type=report_type).delete()

        generator = ReportGenerator(scan)

        if report_type == "pdf":
            result = generator.generate_pdf()
        elif report_type == "json":
            result = generator.generate_json()
        elif report_type == "csv":
            result = generator.generate_csv()
        else:
            return Response(
                {"error": "Invalid report type"}, status=status.HTTP_400_BAD_REQUEST
            )

        report = ScanReport.objects.filter(scan=scan, report_type=report_type).first()
        if report:
            # Log report generation
            AuditLog.objects.create(
                user=request.user,
                action="report_generated",
                description=f"{report_type.upper()} report generated for {scan.website.name}",
                metadata={"scan_id": str(scan.id), "report_type": report_type},
                ip_address=request.META.get("REMOTE_ADDR"),
            )

            token = request.headers.get("Authorization", "").replace("Bearer ", "")
            return Response(
                {
                    "message": "Report generated successfully",
                    "report_id": str(report.id),
                    "report_type": report.report_type,
                    "download_url": f"/api/reports/{report.id}/download/?token={token}",
                }
            )

        return Response(
            {"error": "Report generation failed"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    @action(detail=True, methods=["get"], permission_classes=[AllowAny])
    def download(self, request, pk=None):
        token = request.query_params.get("token", "")
        user = None

        if token:
            auth = JWTAuthentication()
            try:
                validated_token = auth.get_validated_token(token)
                user = auth.get_user(validated_token)
            except (InvalidToken, TokenError):
                return Response(
                    {"error": "Invalid or expired token"},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
        elif request.user.is_authenticated:
            user = request.user
        else:
            return Response(
                {"error": "Authentication required"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        report = get_object_or_404(ScanReport, id=pk)

        if report.scan.website.owner != user:
            return Response(
                {"error": "Access denied"}, status=status.HTTP_403_FORBIDDEN
            )

        if not report.file:
            return Response(
                {"error": "Report file not found"}, status=status.HTTP_404_NOT_FOUND
            )

        content_types = {
            "pdf": "application/pdf",
            "json": "application/json",
            "csv": "text/csv",
        }
        content_type = content_types.get(report.report_type, "application/octet-stream")
        filename = f"sentinelscan_report.{report.report_type}"

        response = FileResponse(report.file.open("rb"), content_type=content_type)
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response
