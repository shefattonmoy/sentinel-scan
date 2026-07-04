# backend/apps/scans/serializers.py
from rest_framework import serializers
from .models import Scan
from apps.vulnerabilities.serializers import VulnerabilitySerializer


class ScanCreateSerializer(serializers.Serializer):
    website_id = serializers.UUIDField()
    scan_type = serializers.ChoiceField(
        choices=["full", "headers", "ssl", "custom"], default="full"
    )


class ScanDetailSerializer(serializers.ModelSerializer):
    vulnerabilities = VulnerabilitySerializer(many=True, read_only=True)
    vulnerability_summary = serializers.SerializerMethodField()
    website_name = serializers.CharField(source="website.name", read_only=True)
    website_url = serializers.CharField(source="website.url", read_only=True)

    class Meta:
        model = Scan
        fields = [
            "id",
            "website_name",
            "website_url",
            "status",
            "scan_type",
            "security_score",
            "started_at",
            "completed_at",
            "created_at",
            "vulnerabilities",
            "vulnerability_summary",
            "duration",
        ]

    def get_vulnerability_summary(self, obj):
        vulnerabilities = obj.vulnerabilities.all()
        return {
            "total": vulnerabilities.count(),
            "critical": vulnerabilities.filter(severity="critical").count(),
            "high": vulnerabilities.filter(severity="high").count(),
            "medium": vulnerabilities.filter(severity="medium").count(),
            "low": vulnerabilities.filter(severity="low").count(),
            "info": vulnerabilities.filter(severity="info").count(),
        }
