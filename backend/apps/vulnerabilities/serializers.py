from rest_framework import serializers
from .models import Vulnerability


class VulnerabilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Vulnerability
        fields = [
            "id",
            "module",
            "severity",
            "title",
            "description",
            "recommendation",
            "evidence",
            "created_at",
        ]
