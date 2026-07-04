# backend/apps/reports/admin.py
from django.contrib import admin
from .models import ScanReport

@admin.register(ScanReport)
class ScanReportAdmin(admin.ModelAdmin):
    list_display = ['id', 'scan', 'report_type', 'generated_at']
    list_filter = ['report_type', 'generated_at']
    search_fields = ['scan__website__name', 'scan__website__url']
    readonly_fields = ['id', 'generated_at']
    date_hierarchy = 'generated_at'