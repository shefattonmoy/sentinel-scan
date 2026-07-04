# backend/apps/scans/views.py (FULL COMPLETE FILE)
import threading
import secrets
import asyncio
import logging

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.db.models import Avg
from django.core.cache import cache
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import Scan, SharedReport
from .serializers import ScanCreateSerializer, ScanDetailSerializer
from .sarif_export import export_sarif

from apps.websites.models import Website
from apps.vulnerabilities.models import Vulnerability
from apps.reports.services import ReportGenerator
from apps.audit.models import AuditLog
from apps.notifications.models import Notification

from scanners.ai_summary import generate_ai_summary
from scanners.news_feed import get_security_news

from scanners.headers import HeaderScanner
from scanners.ssl import SSLScanner
from scanners.cookies import CookieScanner
from scanners.cors import CORSScanner
from scanners.dns import DNSScanner
from scanners.technologies import TechnologyScanner
from scanners.http_methods import HTTPMethodsScanner
from scanners.redirects import RedirectScanner
from scanners.robots import RobotsScanner
from scanners.sitemap import SitemapScanner
from scanners.directories import DirectoryScanner
from scanners.performance import PerformanceScanner
from scanners.ratelimit import RateLimitScanner
from scanners.ports import PortScanner

logger = logging.getLogger(__name__)


def run_scanner_sync(scanner):
    """Run async scanner synchronously"""
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        return loop.run_until_complete(scanner.scan())
    finally:
        loop.close()


class ScanViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.action == "create":
            return ScanCreateSerializer
        return ScanDetailSerializer

    def get_queryset(self):
        return Scan.objects.filter(website__owner=self.request.user)

    def list(self, request):
        """List all scans for the user"""
        scans = self.get_queryset().order_by("-created_at")
        return Response(
            [
                {
                    "id": str(s.id),
                    "website_name": s.website.name,
                    "website_url": s.website.url,
                    "status": s.status,
                    "scan_type": s.scan_type,
                    "security_score": s.security_score,
                    "created_at": s.created_at,
                    "started_at": s.started_at,
                    "completed_at": s.completed_at,
                }
                for s in scans
            ]
        )

    # ============================================================
    # CREATE SCAN
    # ============================================================
    def create(self, request):
        website_id = request.data.get("website_id")
        scan_type = request.data.get("scan_type", "full")

        try:
            website = Website.objects.get(id=website_id, owner=request.user)
        except Website.DoesNotExist:
            return Response(
                {"error": "Website not found"}, status=status.HTTP_404_NOT_FOUND
            )

        scan = Scan.objects.create(
            website=website, scan_type=scan_type, status="pending"
        )

        thread = threading.Thread(target=self._run_scan, args=(scan, website.url))
        thread.daemon = True
        thread.start()

        return Response(
            {
                "scan_id": str(scan.id),
                "status": "queued",
                "message": "Scan started in background",
            },
            status=status.HTTP_202_ACCEPTED,
        )

    # ============================================================
    # BACKGROUND SCAN RUNNER
    # ============================================================
    def _run_scan(self, scan, target_url):
        scan.status = "running"
        scan.started_at = timezone.now()
        scan.save()

        # Log scan started
        AuditLog.objects.create(
            user=scan.website.owner,
            action="scan_started",
            description=f"Scan started for {scan.website.name} ({scan.website.url})",
            metadata={"scan_id": str(scan.id), "website": scan.website.name},
        )

        cache.set(f"scan_progress:{scan.id}", 5, 3600)
        cache.set(f"scan_status:{scan.id}", "Initializing scan...", 3600)

        scanners = [
            ("HeaderScanner", HeaderScanner(target_url)),
            ("SSLScanner", SSLScanner(target_url)),
            ("CookieScanner", CookieScanner(target_url)),
            ("CORSScanner", CORSScanner(target_url)),
            ("DNSScanner", DNSScanner(target_url)),
            ("TechnologyScanner", TechnologyScanner(target_url)),
            ("HTTPMethodsScanner", HTTPMethodsScanner(target_url)),
            ("RedirectScanner", RedirectScanner(target_url)),
            ("RobotsScanner", RobotsScanner(target_url)),
            ("SitemapScanner", SitemapScanner(target_url)),
            ("DirectoryScanner", DirectoryScanner(target_url)),
            ("PerformanceScanner", PerformanceScanner(target_url)),
            ("RateLimitScanner", RateLimitScanner(target_url)),
            ("PortScanner", PortScanner(target_url)),
        ]

        all_vulns = []
        total_scanners = len(scanners)

        for index, (scanner_name, scanner) in enumerate(scanners):
            try:
                results = run_scanner_sync(scanner)
                for result in results:
                    vuln = Vulnerability.objects.create(
                        scan=scan,
                        module=result.module,
                        severity=result.severity,
                        title=result.title,
                        description=result.description,
                        recommendation=result.recommendation,
                        evidence=result.evidence or "",
                    )
                    all_vulns.append(vuln)

                progress = 5 + int((index + 1) / total_scanners * 85)
                cache.set(f"scan_progress:{scan.id}", progress, 3600)
                cache.set(
                    f"scan_status:{scan.id}",
                    f"Running {scanner_name.replace('Scanner', '')} scanner...",
                    3600,
                )
            except Exception as e:
                logger.error(f"Scanner {scanner_name} failed: {e}")

        cache.set(f"scan_progress:{scan.id}", 95, 3600)
        cache.set(f"scan_status:{scan.id}", "Calculating security score...", 3600)

        # Scoring
        counts = {"critical": 0, "high": 0, "medium": 0, "low": 0, "info": 0}
        for v in all_vulns:
            if v.severity in counts:
                counts[v.severity] += 1

        deductions = 0
        deductions += min(counts["critical"] * 25, 60)
        deductions += min(counts["high"] * 7, 42)
        deductions += min(counts["medium"] * 3, 21)
        deductions += min(counts["low"] * 1, 10)

        bonus = 0
        if counts["critical"] == 0:
            bonus += 5
        if counts["high"] <= 3:
            bonus += 3
        if counts["medium"] <= 5:
            bonus += 2

        final_score = max(0, min(100, 100 - deductions + bonus))

        scan.security_score = final_score
        scan.status = "completed"
        scan.completed_at = timezone.now()
        scan.save()

        cache.set(f"scan_progress:{scan.id}", 100, 3600)
        cache.set(f"scan_status:{scan.id}", "completed", 3600)

        # Auto-generate reports
        try:
            generator = ReportGenerator(scan)
            generator.generate_json()
            generator.generate_csv()
        except Exception as e:
            logger.error(f"Report generation failed: {e}")

        # Telegram notification
        from scanners.notifier import send_telegram_notification

        try:
            send_telegram_notification(scan)
        except Exception as e:
            logger.error(f"Notification failed: {e}")

        # Create notification for user
        try:
            Notification.objects.create(
                user=scan.website.owner,
                title=f"Scan Complete: {scan.website.name}",
                message=f"Security scan finished with score {final_score}/100. Found {len(all_vulns)} issues.",
                notification_type="scan_complete",
                link=f"/scans/{scan.id}",
            )
        except Exception as e:
            logger.error(f"Notification creation failed: {e}")

        logger.info(f"Scan {scan.id} completed with score {final_score}")

        # Log scan completed
        AuditLog.objects.create(
            user=scan.website.owner,
            action="scan_completed",
            description=f"Scan completed for {scan.website.name} - Score: {final_score}/100, Issues: {len(all_vulns)}",
            metadata={
                "scan_id": str(scan.id),
                "score": final_score,
                "total_issues": len(all_vulns),
                "critical": counts.get("critical", 0),
                "high": counts.get("high", 0),
            },
        )


    # ============================================================
    # BADGES HELPER
    # ============================================================
    def _get_badges(self, scan):
        vulnerabilities = scan.vulnerabilities.all()
        vuln_titles = [v.title for v in vulnerabilities]
        counts = {"critical": 0, "high": 0}
        for v in vulnerabilities:
            if v.severity in counts:
                counts[v.severity] += 1

        score = scan.security_score or 0
        badges = []

        if score >= 90:
            badges.append(
                {
                    "name": "Security Elite",
                    "emoji": "👑",
                    "description": "Score 90+",
                    "color": "#f59e0b",
                }
            )
        elif score >= 80:
            badges.append(
                {
                    "name": "Well Protected",
                    "emoji": "⭐",
                    "description": "Score 80+",
                    "color": "#10b981",
                }
            )
        elif score >= 60:
            badges.append(
                {
                    "name": "Getting There",
                    "emoji": "📈",
                    "description": "Score 60+",
                    "color": "#3b82f6",
                }
            )

        if counts["critical"] == 0:
            badges.append(
                {
                    "name": "Zero Critical",
                    "emoji": "🛡️",
                    "description": "No critical vulnerabilities",
                    "color": "#10b981",
                }
            )
        if counts["critical"] == 0 and counts["high"] == 0:
            badges.append(
                {
                    "name": "Clean Scan",
                    "emoji": "✨",
                    "description": "No critical or high issues",
                    "color": "#10b981",
                }
            )

        hsts_ok = not any(
            "Strict-Transport-Security" in t and "Missing" in t for t in vuln_titles
        )
        hsts_present = any("Strict-Transport-Security" in t for t in vuln_titles)
        if hsts_ok and hsts_present:
            badges.append(
                {
                    "name": "HSTS Enabled",
                    "emoji": "🔒",
                    "description": "HSTS properly configured",
                    "color": "#10b981",
                }
            )

        csp_ok = not any(
            "Content-Security-Policy" in t and "Missing" in t for t in vuln_titles
        )
        csp_present = any("Content-Security-Policy" in t for t in vuln_titles)
        if csp_ok and csp_present:
            badges.append(
                {
                    "name": "CSP Protected",
                    "emoji": "🛡️",
                    "description": "Content Security Policy set",
                    "color": "#818cf8",
                }
            )

        tls_strong = any("TLS 1.3" in t or "Modern TLS" in t for t in vuln_titles)
        if tls_strong:
            badges.append(
                {
                    "name": "TLS Champion",
                    "emoji": "🔐",
                    "description": "Modern TLS 1.3",
                    "color": "#06b6d4",
                }
            )

        trace_bad = any(
            "TRACE" in t and ("Dangerous" in t or "Enabled" in t) for t in vuln_titles
        )
        if not trace_bad:
            badges.append(
                {
                    "name": "TRACE Disabled",
                    "emoji": "🚫",
                    "description": "TRACE method disabled",
                    "color": "#10b981",
                }
            )

        rate_ok = not any("No Rate Limiting" in t for t in vuln_titles)
        if rate_ok:
            badges.append(
                {
                    "name": "Rate Limited",
                    "emoji": "⏱️",
                    "description": "Rate limiting active",
                    "color": "#3b82f6",
                }
            )

        spf_ok = not any("Missing SPF" in t for t in vuln_titles)
        dkim_ok = not any("No DKIM" in t for t in vuln_titles)
        dmarc_ok = not any("Missing DMARC" in t for t in vuln_titles)
        if spf_ok and dkim_ok and dmarc_ok:
            badges.append(
                {
                    "name": "Email Guardian",
                    "emoji": "📧",
                    "description": "SPF + DKIM + DMARC",
                    "color": "#8b5cf6",
                }
            )

        return badges

    # ============================================================
    # RETRIEVE SCAN
    # ============================================================
    def retrieve(self, request, pk=None):
        scan = self.get_object()
        vulnerabilities = scan.vulnerabilities.all()

        severity_counts = {
            "critical": vulnerabilities.filter(severity="critical").count(),
            "high": vulnerabilities.filter(severity="high").count(),
            "medium": vulnerabilities.filter(severity="medium").count(),
            "low": vulnerabilities.filter(severity="low").count(),
            "info": vulnerabilities.filter(severity="info").count(),
        }

        score = scan.security_score or 0
        if score >= 90:
            grade = "A+"
        elif score >= 80:
            grade = "A"
        elif score >= 70:
            grade = "B"
        elif score >= 60:
            grade = "C"
        elif score >= 50:
            grade = "D"
        elif score >= 30:
            grade = "E"
        else:
            grade = "F"

        return Response(
            {
                "id": str(scan.id),
                "website_name": scan.website.name,
                "website_url": scan.website.url,
                "status": scan.status,
                "scan_type": scan.scan_type,
                "security_score": scan.security_score,
                "grade": grade,
                "started_at": scan.started_at,
                "completed_at": scan.completed_at,
                "created_at": scan.created_at,
                "duration": scan.duration(),
                "error_message": scan.error_message,
                "badges": self._get_badges(scan),
                "vulnerability_summary": {
                    "total": vulnerabilities.count(),
                    **severity_counts,
                },
                "vulnerabilities": [
                    {
                        "id": str(v.id),
                        "module": v.module,
                        "severity": v.severity,
                        "title": v.title,
                        "description": v.description,
                        "recommendation": v.recommendation,
                        "evidence": v.evidence,
                    }
                    for v in vulnerabilities
                ],
            }
        )

    # ============================================================
    # DASHBOARD STATS
    # ============================================================
    @action(detail=False, methods=["get"])
    def dashboard_stats(self, request):
        user_scans = Scan.objects.filter(website__owner=request.user)
        user_websites = Website.objects.filter(owner=request.user)
        completed = user_scans.filter(status="completed")
        avg_score = (
            completed.aggregate(Avg("security_score"))["security_score__avg"] or 0
        )
        recent = user_scans.select_related("website").order_by("-created_at")[:5]
        return Response(
            {
                "total_websites": user_websites.count(),
                "active_scans": user_scans.filter(status="running").count(),
                "total_scans": user_scans.count(),
                "average_score": round(avg_score, 1),
                "recent_scans": [
                    {
                        "id": str(s.id),
                        "website_name": s.website.name,
                        "website_url": s.website.url,
                        "status": s.status,
                        "security_score": s.security_score,
                        "scan_type": s.scan_type,
                        "created_at": s.created_at,
                    }
                    for s in recent
                ],
            }
        )

    # ============================================================
    # PROGRESS
    # ============================================================
    @action(detail=True, methods=["get"])
    def progress(self, request, pk=None):
        scan = self.get_object()
        progress = cache.get(f"scan_progress:{scan.id}", 0)
        status_msg = cache.get(f"scan_status:{scan.id}", "")
        return Response(
            {
                "scan_id": str(scan.id),
                "status": scan.status,
                "progress": progress,
                "current_scanner": status_msg if scan.status == "running" else "",
                "started_at": scan.started_at,
                "completed_at": scan.completed_at,
            }
        )

    # ============================================================
    # AI SUMMARY
    # ============================================================
    @action(detail=True, methods=["get"])
    def ai_summary(self, request, pk=None):
        scan = self.get_object()
        summary = generate_ai_summary(scan)
        return Response(
            {
                "scan_id": str(scan.id),
                "summary": summary,
                "generated_at": timezone.now().isoformat(),
            }
        )

    # ============================================================
    # SCORE TRENDS
    # ============================================================
    @action(detail=False, methods=["get"])
    def score_trends(self, request):
        scans = Scan.objects.filter(
            website__owner=request.user, status="completed"
        ).order_by("created_at")[:20]
        return Response(
            [
                {
                    "date": s.created_at.strftime("%b %d"),
                    "score": s.security_score,
                    "website": s.website.name,
                }
                for s in scans
            ]
        )

    # ============================================================
    # COMPARE SCANS
    # ============================================================
    @action(detail=False, methods=["get"])
    def compare(self, request):
        scan_id_1 = request.query_params.get("scan_id_1")
        scan_id_2 = request.query_params.get("scan_id_2")
        if not scan_id_1 or not scan_id_2:
            return Response(
                {"error": "Both scan_id_1 and scan_id_2 are required"}, status=400
            )
        scan1 = get_object_or_404(Scan, id=scan_id_1, website__owner=request.user)
        scan2 = get_object_or_404(Scan, id=scan_id_2, website__owner=request.user)
        vulns1 = {v.title: v for v in scan1.vulnerabilities.all()}
        vulns2 = {v.title: v for v in scan2.vulnerabilities.all()}
        fixed = [
            {"title": t, "severity": v.severity, "module": v.module}
            for t, v in vulns1.items()
            if t not in vulns2
        ]
        new = [
            {"title": t, "severity": v.severity, "module": v.module}
            for t, v in vulns2.items()
            if t not in vulns1
        ]
        score_change = (scan2.security_score or 0) - (scan1.security_score or 0)
        return Response(
            {
                "scan_1": {
                    "id": str(scan1.id),
                    "score": scan1.security_score,
                    "date": scan1.created_at,
                },
                "scan_2": {
                    "id": str(scan2.id),
                    "score": scan2.security_score,
                    "date": scan2.created_at,
                },
                "score_change": score_change,
                "improved": score_change > 0,
                "summary": {"fixed": len(fixed), "new": len(new)},
                "fixed_issues": fixed,
                "new_issues": new,
            }
        )

    # ============================================================
    # SECURITY NEWS
    # ============================================================
    @action(detail=False, methods=["get"])
    def security_news(self, request):
        news = get_security_news(10)
        return Response({"news": news})

    # ============================================================
    # SHARE SCAN
    # ============================================================
    @action(detail=True, methods=["post"])
    def share(self, request, pk=None):
        scan = self.get_object()
        password = request.data.get("password", "")
        token = secrets.token_urlsafe(32)
        shared = SharedReport.objects.create(
            scan=scan, token=token, password=password if password else None
        )
        share_url = f"http://localhost:3000/shared/{shared.token}"
        return Response(
            {
                "share_url": share_url,
                "token": shared.token,
                "has_password": bool(password),
                "message": "Share link generated successfully",
            }
        )

    # ============================================================
    # VIEW SHARED REPORT (PUBLIC)
    # ============================================================
    @action(
        detail=False,
        methods=["get"],
        permission_classes=[AllowAny],
        url_path="shared/(?P<token>[^/.]+)",
    )
    def view_shared(self, request, token=None):
        shared = get_object_or_404(SharedReport, token=token, is_active=True)
        if shared.password:
            provided_password = request.query_params.get("password", "")
            if provided_password != shared.password:
                return Response(
                    {"error": "Password required", "needs_password": True}, status=403
                )
        shared.views += 1
        shared.save()
        scan = shared.scan
        vulnerabilities = scan.vulnerabilities.all()
        return Response(
            {
                "website_name": scan.website.name,
                "website_url": scan.website.url,
                "security_score": scan.security_score,
                "vulnerability_summary": {
                    "total": vulnerabilities.count(),
                    "critical": vulnerabilities.filter(severity="critical").count(),
                    "high": vulnerabilities.filter(severity="high").count(),
                    "medium": vulnerabilities.filter(severity="medium").count(),
                    "low": vulnerabilities.filter(severity="low").count(),
                },
                "vulnerabilities": [
                    {
                        "module": v.module,
                        "severity": v.severity,
                        "title": v.title,
                        "description": v.description,
                        "recommendation": v.recommendation,
                    }
                    for v in vulnerabilities
                ],
            }
        )

    # ============================================================
    # SECURITY BADGE (SVG)
    # ============================================================
    @action(detail=True, methods=["get"], permission_classes=[AllowAny])
    def badge(self, request, pk=None):
        scan = self.get_object()
        score = scan.security_score or 0
        if score >= 80:
            color, grade = "#10b981", "A"
        elif score >= 60:
            color, grade = "#f59e0b", "B"
        elif score >= 40:
            color, grade = "#f97316", "C"
        else:
            color, grade = "#ef4444", "D"
        svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="200" height="40">
  <defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" style="stop-color:#1e293b;stop-opacity:1" />
    <stop offset="100%" style="stop-color:#0f172a;stop-opacity:1" />
  </linearGradient></defs>
  <rect width="200" height="40" rx="8" fill="url(#bg)" stroke="#334155" stroke-width="1"/>
  <text x="12" y="26" font-family="Arial,sans-serif" font-size="12" fill="#94a3b8" font-weight="bold">SentinelScan</text>
  <text x="105" y="26" font-family="Arial,sans-serif" font-size="12" fill="{color}" font-weight="bold">{score}/100 {grade}</text>
</svg>"""
        return Response(svg, content_type="image/svg+xml")

    # ============================================================
    # SARIF EXPORT
    # ============================================================
    @action(detail=True, methods=["get"])
    def export_sarif(self, request, pk=None):
        scan = self.get_object()
        sarif_data = export_sarif(scan)
        response = Response(sarif_data, content_type="application/sarif+json")
        filename = f'sentinelscan_sarif_{scan.website.name}_{scan.created_at.strftime("%Y%m%d")}.sarif'
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        return response

    # ============================================================
    # CI/CD SCAN
    # ============================================================
    @action(detail=False, methods=["post"], permission_classes=[AllowAny])
    def ci_scan(self, request):
        api_key = request.headers.get("X-API-Key") or request.data.get("api_key")
        if not api_key:
            return Response({"error": "API key required"}, status=401)
        try:
            website = Website.objects.get(verification_token=api_key)
        except Website.DoesNotExist:
            return Response({"error": "Invalid API key"}, status=403)

        scan = Scan.objects.create(website=website, scan_type="full", status="running")
        scan.started_at = timezone.now()
        AuditLog.objects.create(
            user=scan.website.owner,
            action="scan_started",
            description=f"CI Scan started for {scan.website.name}",
            metadata={"scan_id": str(scan.id)},
        )
        scan.save()

        scanners = [
            HeaderScanner(website.url),
            SSLScanner(website.url),
            CookieScanner(website.url),
            CORSScanner(website.url),
            DNSScanner(website.url),
            TechnologyScanner(website.url),
            HTTPMethodsScanner(website.url),
            DirectoryScanner(website.url),
        ]
        all_vulns = []
        for scanner in scanners:
            try:
                results = run_scanner_sync(scanner)
                for result in results:
                    Vulnerability.objects.create(
                        scan=scan,
                        module=result.module,
                        severity=result.severity,
                        title=result.title,
                        description=result.description,
                        recommendation=result.recommendation,
                        evidence=result.evidence or "",
                    )
                    all_vulns.append(result)
            except Exception as e:
                logger.error(f"CI Scanner failed: {e}")

        counts = {"critical": 0, "high": 0, "medium": 0, "low": 0}
        for v in all_vulns:
            if v.severity in counts:
                counts[v.severity] += 1
        deductions = (
            min(counts["critical"] * 20, 50)
            + min(counts["high"] * 8, 32)
            + min(counts["medium"] * 4, 16)
        )
        score = max(0, min(100, 100 - deductions))
        scan.security_score = score
        scan.status = "completed"
        scan.completed_at = timezone.now()
        scan.save()
        threshold = int(request.data.get("threshold", 70))
        passed = score >= threshold
        return Response(
            {
                "passed": passed,
                "score": score,
                "threshold": threshold,
                "critical": counts["critical"],
                "high": counts["high"],
                "medium": counts["medium"],
                "low": counts["low"],
                "scan_url": f"http://localhost:3000/scans/{scan.id}",
            }
        )
