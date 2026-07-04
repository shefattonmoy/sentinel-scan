from django.db import models
import uuid


class ScanReport(models.Model):
    """Stores generated reports for scans"""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    scan = models.ForeignKey(  # Changed from OneToOneField to ForeignKey
        "scans.Scan", on_delete=models.CASCADE, related_name="reports"
    )
    report_type = models.CharField(
        max_length=10,
        choices=[
            ("pdf", "PDF"),
            ("json", "JSON"),
            ("csv", "CSV"),
        ],
        default="pdf",
    )
    file = models.FileField(upload_to="reports/%Y/%m/%d/", null=True, blank=True)
    summary = models.TextField(blank=True)
    generated_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "scan_reports"
        ordering = ["-generated_at"]
        unique_together = ["scan", "report_type"]

    def __str__(self):
        return f"Report for {self.scan.website.name} - {self.report_type} - {self.generated_at.strftime('%Y-%m-%d')}"
