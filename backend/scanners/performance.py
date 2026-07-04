from typing import List
import time
import socket
from .base import BaseScanner, ScanResult


class PerformanceScanner(BaseScanner):
    """Measures website response times"""

    async def scan(self) -> List[ScanResult]:
        await self._measure_response()
        return self.results

    async def _measure_response(self):
        """Measure various response times"""
        try:
            # DNS lookup time
            dns_start = time.time()
            socket.getaddrinfo(self.hostname, self.port)
            dns_time = round((time.time() - dns_start) * 1000, 2)

            # HTTP response time
            http_start = time.time()
            response = await self.make_request("/")
            http_time = round((time.time() - http_start) * 1000, 2)

            # HTTPS response time
            https_start = time.time()
            https_response = await self.make_request("/")
            https_time = round((time.time() - https_start) * 1000, 2)

            self.add_result(
                "info",
                "Performance Metrics",
                f"DNS: {dns_time}ms, HTTP: {http_time}ms, HTTPS: {https_time}ms",
                "Monitor performance for optimal user experience",
                f"DNS={dns_time}ms, TTFB={http_time}ms",
            )

            if http_time > 3000:
                self.add_result(
                    "medium",
                    "Slow Response Time",
                    f"Response time is {http_time}ms (over 3 seconds)",
                    "Optimize server performance",
                    score_impact=-5,
                )

            if dns_time > 500:
                self.add_result(
                    "low",
                    "Slow DNS Resolution",
                    f"DNS lookup took {dns_time}ms",
                    "Consider using a faster DNS provider",
                    score_impact=-3,
                )

        except Exception as e:
            self.add_result(
                "low",
                "Performance Test Failed",
                f"Could not measure performance: {str(e)}",
                "Verify target is accessible",
            )
