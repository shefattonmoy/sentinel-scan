# backend/apps/monitoring/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Avg, Sum
from django.utils import timezone
from datetime import timedelta
from apps.scans.models import Scan
from apps.websites.models import Website
from apps.vulnerabilities.models import Vulnerability
from apps.authentication.models import User


class MonitoringMetricsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        now = timezone.now()
        
        # Time ranges
        last_24h = now - timedelta(hours=24)
        last_7d = now - timedelta(days=7)
        last_30d = now - timedelta(days=30)

        # Scan metrics
        total_scans = Scan.objects.filter(website__owner=user).count()
        scans_24h = Scan.objects.filter(website__owner=user, created_at__gte=last_24h).count()
        scans_7d = Scan.objects.filter(website__owner=user, created_at__gte=last_7d).count()

        # Score metrics
        avg_score = Scan.objects.filter(website__owner=user, status='completed').aggregate(Avg('security_score'))['security_score__avg'] or 0
        latest_scans = Scan.objects.filter(website__owner=user, status='completed').order_by('-created_at')[:5]

        # Vulnerability metrics
        vulns = Vulnerability.objects.filter(scan__website__owner=user)
        total_vulns = vulns.count()
        critical_count = vulns.filter(severity='critical').count()
        high_count = vulns.filter(severity='high').count()
        medium_count = vulns.filter(severity='medium').count()
        low_count = vulns.filter(severity='low').count()

        # Website metrics
        total_websites = Website.objects.filter(owner=user).count()
        verified_websites = Website.objects.filter(owner=user, is_verified=True).count()

        # Vulnerability trend (last 7 days)
        vuln_trend = []
        for i in range(6, -1, -1):
            date = now.date() - timedelta(days=i)
            count = Vulnerability.objects.filter(
                scan__website__owner=user,
                created_at__date=date
            ).count()
            vuln_trend.append({"date": date.strftime("%b %d"), "count": count})

        # Scan frequency (last 7 days)
        scan_frequency = []
        for i in range(6, -1, -1):
            date = now.date() - timedelta(days=i)
            count = Scan.objects.filter(
                website__owner=user,
                created_at__date=date
            ).count()
            scan_frequency.append({"date": date.strftime("%b %d"), "count": count})

        # Score trend (last 5 scans)
        score_trend = [
            {"name": f"Scan {i+1}", "score": s.security_score or 0}
            for i, s in enumerate(latest_scans)
        ]

        # Top vulnerable websites
        top_websites = Website.objects.filter(owner=user).annotate(
            vuln_count=Count('scans__vulnerabilities')
        ).order_by('-vuln_count')[:5]
        
        top_websites_data = [
            {"name": w.name, "vulnerabilities": w.vuln_count}
            for w in top_websites
        ]

        # Module breakdown
        module_stats = vulns.values('module').annotate(count=Count('id')).order_by('-count')[:10]
        module_data = [{"name": m['module'], "count": m['count']} for m in module_stats]

        return Response({
            "overview": {
                "total_scans": total_scans,
                "scans_24h": scans_24h,
                "scans_7d": scans_7d,
                "total_vulnerabilities": total_vulns,
                "critical_count": critical_count,
                "high_count": high_count,
                "medium_count": medium_count,
                "low_count": low_count,
                "avg_score": round(avg_score, 1),
                "total_websites": total_websites,
                "verified_websites": verified_websites,
            },
            "charts": {
                "vuln_trend": vuln_trend,
                "scan_frequency": scan_frequency,
                "score_trend": score_trend,
                "top_websites": top_websites_data,
                "module_breakdown": module_data,
            },
            "severity_distribution": [
                {"name": "Critical", "value": critical_count, "color": "#ef4444"},
                {"name": "High", "value": high_count, "color": "#f97316"},
                {"name": "Medium", "value": medium_count, "color": "#eab308"},
                {"name": "Low", "value": low_count, "color": "#3b82f6"},
                {"name": "Info", "value": total_vulns - critical_count - high_count - medium_count - low_count, "color": "#6b7280"},
            ],
        })