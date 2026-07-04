# backend/apps/websites/serializers.py
from rest_framework import serializers
from .models import Website
import validators

class WebsiteSerializer(serializers.ModelSerializer):
    total_scans = serializers.SerializerMethodField()
    last_scan_score = serializers.SerializerMethodField()
    last_scan_date = serializers.SerializerMethodField()
    
    class Meta:
        model = Website
        fields = [
            'id', 'name', 'url', 'is_verified', 'verification_method',
            'created_at', 'updated_at', 'total_scans', 
            'last_scan_score', 'last_scan_date'
        ]
        read_only_fields = ['id', 'owner', 'is_verified', 'verification_token',
                           'created_at', 'updated_at']
    
    def validate_url(self, value):
        """Validate URL format"""
        # Add https:// if no protocol specified
        if not value.startswith(('http://', 'https://')):
            value = f'https://{value}'
        
        # Validate URL format
        if not validators.url(value):
            raise serializers.ValidationError("Invalid URL format")
        
        # Check for localhost/private IPs in production
        from urllib.parse import urlparse
        import ipaddress
        import socket
        
        parsed = urlparse(value)
        hostname = parsed.hostname
        
        # Check if it's a private/local IP
        try:
            ip = ipaddress.ip_address(hostname)
            if ip.is_private or ip.is_loopback:
                raise serializers.ValidationError(
                    "Scanning local/private IPs is not allowed"
                )
        except ValueError:
            # Not an IP address, check hostname
            if hostname in ['localhost', '127.0.0.1', '::1']:
                raise serializers.ValidationError(
                    "Scanning localhost is not allowed"
                )
        
        return value
    
    def validate_name(self, value):
        """Validate website name"""
        if len(value) < 2:
            raise serializers.ValidationError("Name must be at least 2 characters long")
        return value
    
    def get_total_scans(self, obj):
        """Get total number of scans"""
        from apps.scans.models import Scan
        return Scan.objects.filter(website=obj).count()
    
    def get_last_scan_score(self, obj):
        """Get score of last completed scan"""
        from apps.scans.models import Scan
        last_scan = Scan.objects.filter(
            website=obj, 
            status='completed'
        ).order_by('-completed_at').first()
        return last_scan.security_score if last_scan else None
    
    def get_last_scan_date(self, obj):
        """Get date of last scan"""
        from apps.scans.models import Scan
        last_scan = Scan.objects.filter(
            website=obj
        ).order_by('-created_at').first()
        return last_scan.created_at if last_scan else None


class WebsiteCreateSerializer(serializers.ModelSerializer):
    """Separate serializer for website creation"""
    class Meta:
        model = Website
        fields = ['name', 'url']
    
    def validate_url(self, value):
        """Validate URL"""
        if not value.startswith(('http://', 'https://')):
            value = f'https://{value}'
        
        if not validators.url(value):
            raise serializers.ValidationError("Invalid URL format")
        
        return value


class WebsiteVerificationSerializer(serializers.Serializer):
    """Serializer for domain verification"""
    verification_method = serializers.ChoiceField(
        choices=['dns', 'file', 'meta']
    )
    verification_token = serializers.CharField(
        max_length=64, 
        read_only=True
    )