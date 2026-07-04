import asyncio
import logging
from celery import shared_task
from django.utils import timezone
from django.core.cache import cache

logger = logging.getLogger(__name__)


def run_scanner_sync(scanner_instance):
    """Helper to run async scanner synchronously"""
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    try:
        results = loop.run_until_complete(scanner_instance.scan())
        return results
    finally:
        loop.close()


@shared_task(bind=True, max_retries=2)
def run_security_scan(self, scan_id):
    """Main scan orchestrator - runs all scanner modules"""
    from apps.scans.models import Scan
    from apps.vulnerabilities.models import Vulnerability
    from scanners.headers import HeaderScanner
    from scanners.ssl import SSLScanner
    from scanners.cookies import CookieScanner
    from scanners.cors import CORSScanner
    from scanners.dns import DNSScanner
    from scanners.technologies import TechnologyScanner

    try:
        scan = Scan.objects.select_related("website").get(id=scan_id)
        scan.status = "running"
        scan.started_at = timezone.now()
        scan.save()

        target_url = scan.website.url
        cache.set(f"scan_progress:{scan_id}", 5, 3600)

        # Define scanners to run
        scanners_to_run = [
            ("Headers", HeaderScanner(target_url)),
            ("SSL/TLS", SSLScanner(target_url)),
            ("Cookies", CookieScanner(target_url)),
            ("CORS", CORSScanner(target_url)),
            ("DNS", DNSScanner(target_url)),
            ("Technologies", TechnologyScanner(target_url)),
        ]

        total_modules = len(scanners_to_run)
        total_score_impact = 0
        all_vulnerabilities = []

        for index, (module_name, scanner) in enumerate(scanners_to_run):
            try:
                logger.info(f"Running {module_name} scanner on {target_url}")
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
                    total_score_impact += result.score_impact
                    all_vulnerabilities.append(result)

                # Update progress
                progress = int(((index + 1) / total_modules) * 90)
                cache.set(f"scan_progress:{scan_id}", progress, 3600)
                logger.info(
                    f"Completed {module_name}: {len(results)} issues found ({progress}%)"
                )

            except Exception as e:
                logger.error(f"Scanner {module_name} failed: {str(e)}")
                Vulnerability.objects.create(
                    scan=scan,
                    module=module_name,
                    severity="info",
                    title=f"{module_name} Scan Failed",
                    description=f"Could not complete {module_name} scan: {str(e)}",
                    recommendation="Check scanner configuration",
                )

        # Calculate final score (100 + negative impacts, capped at 0-100)
        final_score = max(0, min(100, 100 + total_score_impact))

        # Update scan
        scan.security_score = final_score
        scan.status = "completed"
        scan.completed_at = timezone.now()
        scan.save()

        cache.set(f"scan_progress:{scan_id}", 100, 3600)

        logger.info(
            f"Scan {scan_id} completed: Score={final_score}, Issues={len(all_vulnerabilities)}"
        )

        return {
            "scan_id": scan_id,
            "status": "completed",
            "score": final_score,
            "total_issues": len(all_vulnerabilities),
        }

    except Scan.DoesNotExist:
        logger.error(f"Scan {scan_id} not found")
        return {"error": "Scan not found"}

    except Exception as e:
        logger.error(f"Scan {scan_id} failed: {str(e)}")
        try:
            scan = Scan.objects.get(id=scan_id)
            scan.status = "failed"
            scan.error_message = str(e)
            scan.save()
        except:
            pass

        if self.request.retries < self.max_retries:
            raise self.retry(exc=e, countdown=30)

        raise
