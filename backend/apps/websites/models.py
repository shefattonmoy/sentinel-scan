# backend/apps/websites/models.py
from django.db import models
import uuid
import secrets as sec

class Website(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        'authentication.User',
        on_delete=models.CASCADE,
        related_name='websites'
    )
    name = models.CharField(max_length=255)
    url = models.URLField(max_length=2000)
    is_verified = models.BooleanField(default=False)
    verification_method = models.CharField(
        max_length=20,
        choices=[
            ('dns', 'DNS TXT Record'),
            ('file', 'File Upload'),
            ('meta', 'Meta Tag'),
            ('none', 'Not Verified')
        ],
        default='none'
    )
    verification_token = models.CharField(max_length=64, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'websites'
        unique_together = ['owner', 'url']
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.name} ({self.url})"
    
    def save(self, *args, **kwargs):
        if not self.verification_token:
            self.verification_token = sec.token_urlsafe(32)
        if self.url and not self.url.startswith(('http://', 'https://')):
            self.url = f'https://{self.url}'
        super().save(*args, **kwargs)