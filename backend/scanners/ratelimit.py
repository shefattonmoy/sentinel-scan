from typing import List
import httpx
import time
from .base import BaseScanner, ScanResult


class RateLimitScanner(BaseScanner):
    """Tests if rate limiting is configured"""

    async def scan(self) -> List[ScanResult]:
        # Send 15 requests quickly (conservative burst)
        responses = []

        async with httpx.AsyncClient(timeout=5.0) as client:
            for i in range(15):
                try:
                    url = f"{self.parsed_url.scheme}://{self.hostname}"
                    if self.port not in [80, 443]:
                        url += f":{self.port}"
                    url += "/"
                    response = await client.get(url)
                    responses.append(
                        {
                            "status": response.status_code,
                            "headers": dict(response.headers),
                        }
                    )
                except:
                    pass

        if not responses:
            return self.results

        rate_limited = any(r["status"] == 429 for r in responses)
        has_headers = any(
            "x-ratelimit-limit" in r["headers"] or "retry-after" in r["headers"]
            for r in responses
        )

        if rate_limited:
            self.add_result(
                "info",
                "Rate Limiting Detected",
                "Server returned 429 Too Many Requests",
                "Rate limiting is properly configured",
            )
        elif has_headers:
            self.add_result(
                "info",
                "Rate Limit Headers Found",
                "Rate limit headers detected in responses",
                "Rate limiting appears to be configured",
            )
        else:
            self.add_result(
                "medium",
                "No Rate Limiting Detected",
                "Server did not throttle 15 rapid requests",
                "Implement rate limiting to prevent DoS attacks",
                score_impact=-10,
            )

        return self.results
