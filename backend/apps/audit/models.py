# backend/apps/audit/models.py
from django.db import models
from django.conf import settings
import uuid


class AuditLog(models.Model):
    ACTION_CHOICES = [
        ('scan_started', 'Scan Started'),
        ('scan_completed', 'Scan Failed'),
        ('scan_failed', 'Scan Failed'),
        ('website_added', 'Website Added'),
        ('website_deleted', 'Website Deleted'),
        ('website_verified', 'Website Verified'),
        ('user_login', 'User Login'),
        ('user_logout', 'User Logout'),
        ('user_registered', 'User Registered'),
        ('profile_updated', 'Profile Updated'),
        ('password_changed', 'Password Changed'),
        ('report_generated', 'Report Generated'),
        ('report_downloaded', 'Report Downloaded'),
        ('2fa_enabled', '2FA Enabled'),
        ('2fa_disabled', '2FA Disabled'),
        ('vulnerability_updated', 'Vulnerability Status Updated'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='audit_logs')
    action = models.CharField(max_length=50, choices=ACTION_CHOICES)
    description = models.TextField()
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'audit_logs'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.user.email} - {self.action} - {self.created_at.strftime('%Y-%m-%d %H:%M')}"