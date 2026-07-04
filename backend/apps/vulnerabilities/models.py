from django.db import models
import uuid

class Vulnerability(models.Model):
    SEVERITY_CHOICES = [
        ('critical', 'Critical'),
        ('high', 'High'),
        ('medium', 'Medium'),
        ('low', 'Low'),
        ('info', 'Info'),
    ]
    
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('in_progress', 'In Progress'),
        ('fixed', 'Fixed'),
        ('accepted_risk', 'Accepted Risk'),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    scan = models.ForeignKey(
        'scans.Scan',
        on_delete=models.CASCADE,
        related_name='vulnerabilities'
    )
    module = models.CharField(max_length=100)
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES)
    title = models.CharField(max_length=500)
    description = models.TextField()
    recommendation = models.TextField()
    evidence = models.TextField(blank=True)
    remediation_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    fixed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'vulnerabilities'
        verbose_name_plural = 'vulnerabilities'
        ordering = ['-severity', '-created_at']