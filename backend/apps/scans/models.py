# backend/apps/scans/models.py
from django.db import models
import uuid

class Scan(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('running', 'Running'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    website = models.ForeignKey(
        'websites.Website',
        on_delete=models.CASCADE,
        related_name='scans'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )
    security_score = models.IntegerField(null=True, blank=True)
    scan_type = models.CharField(
        max_length=20,
        choices=[
            ('full', 'Full Scan'),
            ('headers', 'Headers Only'),
            ('ssl', 'SSL/TLS Only'),
            ('custom', 'Custom'),
        ],
        default='full'
    )
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    error_message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'scans'
        ordering = ['-created_at']
    
    def duration(self):
        if self.started_at and self.completed_at:
            return (self.completed_at - self.started_at).total_seconds()
        return None
    


class SharedReport(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    scan = models.ForeignKey(Scan, on_delete=models.CASCADE, related_name='shared_reports')
    token = models.CharField(max_length=64, unique=True, default=uuid.uuid4)
    password = models.CharField(max_length=128, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    views = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'shared_reports'