import json
import csv
import io
import os
from datetime import datetime
from typing import Dict
import logging
from django.core.files.base import ContentFile

logger = logging.getLogger(__name__)


class ReportGenerator:
    """Generates security scan reports in various formats"""

    def __init__(self, scan):
        self.scan = scan
        self.website = scan.website
        self.vulnerabilities = scan.vulnerabilities.all()
        self.report_data = None

    def _save_report(self, content, report_type, extension, is_binary=False):
        """Save report to database using ContentFile (avoids path issues)"""
        from .models import ScanReport

        mode = "wb" if is_binary else "w"
        encoding = None if is_binary else "utf-8"

        if is_binary:
            file_content = ContentFile(content, name=f"report.{extension}")
        else:
            file_content = ContentFile(
                content.encode("utf-8") if isinstance(content, str) else content,
                name=f"report.{extension}",
            )

        report = ScanReport.objects.create(
            scan=self.scan,
            report_type=report_type,
            summary=self._generate_summary(),
        )
        report.file.save(f"scan_report_{self.scan.id}.{extension}", file_content)
        report.save()
        return report

    def generate_pdf(self):
        """Generate PDF report using ReportLab"""
        try:
            from reportlab.lib import colors
            from reportlab.lib.pagesizes import A4
            from reportlab.platypus import (
                SimpleDocTemplate,
                Paragraph,
                Spacer,
                Table,
                TableStyle,
                PageBreak,
            )
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
            from reportlab.lib.units import inch
            from reportlab.lib.enums import TA_CENTER

            buffer = io.BytesIO()
            doc = SimpleDocTemplate(
                buffer,
                pagesize=A4,
                rightMargin=72,
                leftMargin=72,
                topMargin=72,
                bottomMargin=72,
            )

            styles = getSampleStyleSheet()
            title_style = ParagraphStyle(
                "CustomTitle",
                parent=styles["Heading1"],
                fontSize=24,
                spaceAfter=30,
                alignment=TA_CENTER,
            )
            heading_style = ParagraphStyle(
                "CustomHeading",
                parent=styles["Heading2"],
                fontSize=16,
                spaceAfter=12,
                spaceBefore=12,
            )

            content = []
            content.append(Paragraph("Security Scan Report", title_style))
            content.append(Spacer(1, 20))

            content.append(Paragraph("Scan Information", heading_style))
            scan_info = [
                ["Website:", self.website.name],
                ["URL:", self.website.url],
                [
                    "Scan Date:",
                    (
                        self.scan.started_at.strftime("%Y-%m-%d %H:%M")
                        if self.scan.started_at
                        else "N/A"
                    ),
                ],
                [
                    "Duration:",
                    f"{self.scan.duration():.1f}s" if self.scan.duration() else "N/A",
                ],
                [
                    "Security Score:",
                    (
                        f"{self.scan.security_score}/100"
                        if self.scan.security_score is not None
                        else "N/A"
                    ),
                ],
            ]
            info_table = Table(scan_info, colWidths=[2 * inch, 4 * inch])
            info_table.setStyle(
                TableStyle(
                    [
                        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
                        ("FONTSIZE", (0, 0), (-1, -1), 10),
                        ("TEXTCOLOR", (0, 0), (0, -1), colors.grey),
                        ("ALIGN", (0, 0), (0, -1), "RIGHT"),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                    ]
                )
            )
            content.append(info_table)
            content.append(Spacer(1, 20))

            content.append(Paragraph("Executive Summary", heading_style))
            summary = self._generate_summary()
            content.append(Paragraph(summary.replace("\n", "<br/>"), styles["Normal"]))
            content.append(Spacer(1, 20))

            content.append(Paragraph("Vulnerability Summary", heading_style))
            severity_counts = self._count_by_severity()
            severity_data = [
                ["Severity", "Count"],
                ["Critical", str(severity_counts["critical"])],
                ["High", str(severity_counts["high"])],
                ["Medium", str(severity_counts["medium"])],
                ["Low", str(severity_counts["low"])],
                ["Info", str(severity_counts["info"])],
            ]
            severity_table = Table(severity_data, colWidths=[2 * inch, 1 * inch])
            severity_table.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.grey),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                        ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#DC2626")),
                        ("BACKGROUND", (0, 2), (-1, 2), colors.HexColor("#EA580C")),
                        ("BACKGROUND", (0, 3), (-1, 3), colors.HexColor("#CA8A04")),
                        ("BACKGROUND", (0, 4), (-1, 4), colors.HexColor("#2563EB")),
                        ("GRID", (0, 0), (-1, -1), 1, colors.black),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                    ]
                )
            )
            content.append(severity_table)
            content.append(PageBreak())

            content.append(Paragraph("Detailed Findings", heading_style))
            severity_colors = {
                "critical": "#DC2626",
                "high": "#EA580C",
                "medium": "#CA8A04",
                "low": "#2563EB",
                "info": "#6B7280",
            }
            for severity in ["critical", "high", "medium", "low", "info"]:
                vulns = self.vulnerabilities.filter(severity=severity)
                if vulns.exists():
                    color = severity_colors.get(severity, "#000000")
                    content.append(
                        Paragraph(
                            f"<font color='{color}'>{severity.upper()} Severity Issues</font>",
                            heading_style,
                        )
                    )
                    for vuln in vulns:
                        content.append(
                            Paragraph(f"<b>{vuln.title}</b>", styles["Heading3"])
                        )
                        content.append(
                            Paragraph(f"Module: {vuln.module}", styles["Normal"])
                        )
                        content.append(
                            Paragraph(f"{vuln.description}", styles["Normal"])
                        )
                        if vuln.evidence:
                            content.append(
                                Paragraph(
                                    f"<i>Evidence: {vuln.evidence}</i>",
                                    styles["Normal"],
                                )
                            )
                        content.append(
                            Paragraph(
                                f"<b>Recommendation:</b> {vuln.recommendation}",
                                styles["Normal"],
                            )
                        )
                        content.append(Spacer(1, 10))

            doc.build(content)
            buffer.seek(0)
            pdf_content = buffer.getvalue()
            buffer.close()

            report = self._save_report(pdf_content, "pdf", "pdf", is_binary=True)
            logger.info(f"PDF report generated for scan {self.scan.id}")
            return str(report.id)

        except ImportError:
            logger.warning("ReportLab not installed, falling back to JSON")
            return self.generate_json()
        except Exception as e:
            logger.error(f"PDF generation failed: {str(e)}")
            return None

    def generate_json(self):
        """Generate JSON report"""
        report_data = {
            "scan_id": str(self.scan.id),
            "website": {"name": self.website.name, "url": self.website.url},
            "scan_info": {
                "type": self.scan.scan_type,
                "status": self.scan.status,
                "started_at": (
                    self.scan.started_at.isoformat() if self.scan.started_at else None
                ),
                "completed_at": (
                    self.scan.completed_at.isoformat()
                    if self.scan.completed_at
                    else None
                ),
                "duration": self.scan.duration(),
                "security_score": self.scan.security_score,
            },
            "summary": {
                "total_vulnerabilities": self.vulnerabilities.count(),
                "by_severity": self._count_by_severity(),
                "by_module": self._count_by_module(),
            },
            "vulnerabilities": [
                {
                    "module": v.module,
                    "severity": v.severity,
                    "title": v.title,
                    "description": v.description,
                    "recommendation": v.recommendation,
                    "evidence": v.evidence,
                }
                for v in self.vulnerabilities.all()
            ],
            "generated_at": datetime.now().isoformat(),
        }

        json_content = json.dumps(report_data, indent=2)
        report = self._save_report(json_content, "json", "json")
        logger.info(f"JSON report generated for scan {self.scan.id}")
        return str(report.id)

    def generate_csv(self):
        """Generate CSV report"""
        output = io.StringIO()
        fieldnames = [
            "module",
            "severity",
            "title",
            "description",
            "recommendation",
            "evidence",
        ]
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        for v in self.vulnerabilities.all():
            writer.writerow(
                {
                    "module": v.module,
                    "severity": v.severity,
                    "title": v.title,
                    "description": v.description,
                    "recommendation": v.recommendation,
                    "evidence": v.evidence or "",
                }
            )

        csv_content = output.getvalue()
        output.close()

        report = self._save_report(csv_content, "csv", "csv")
        logger.info(f"CSV report generated for scan {self.scan.id}")
        return str(report.id)

    def _generate_summary(self) -> str:
        total = self.vulnerabilities.count()
        if total == 0:
            return (
                f"No security issues detected on {self.website.url}. "
                f"Good security practices observed. Regular scans recommended."
            )

        severity_counts = self._count_by_severity()
        critical_high = severity_counts["critical"] + severity_counts["high"]

        parts = []
        score = self.scan.security_score or 0
        if score >= 80:
            parts.append(f"Good security posture with score {score}/100.")
        elif score >= 50:
            parts.append(f"Several improvements needed with score {score}/100.")
        else:
            parts.append(f"Significant concerns found with score {score}/100.")

        parts.append(
            f"Found {total} issues: {severity_counts['critical']} critical, "
            f"{severity_counts['high']} high, {severity_counts['medium']} medium, "
            f"{severity_counts['low']} low, {severity_counts['info']} info."
        )

        if critical_high > 0:
            parts.append("Immediate action required for critical/high issues.")

        return " ".join(parts)

    def _count_by_severity(self) -> Dict[str, int]:
        counts = {"critical": 0, "high": 0, "medium": 0, "low": 0, "info": 0}
        for v in self.vulnerabilities:
            if v.severity in counts:
                counts[v.severity] += 1
        return counts

    def _count_by_module(self) -> Dict[str, int]:
        counts = {}
        for v in self.vulnerabilities:
            counts[v.module] = counts.get(v.module, 0) + 1
        return counts
