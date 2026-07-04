from typing import List
import httpx
from urllib.parse import urlparse, urljoin
from .base import BaseScanner, ScanResult


class RedirectScanner(BaseScanner):
    """Analyzes redirect behavior"""

    async def scan(self) -> List[ScanResult]:
        await self._check_https_redirect()
        await self._check_redirect_loop()
        await self._check_mixed_content()
        return self.results

    async def _check_https_redirect(self):
        """Check if HTTP redirects to HTTPS"""
        if self.parsed_url.scheme == "http":
            response = await self.make_request("/")
            if response and 300 <= response.status_code < 400:
                location = response.headers.get("location", "")
                if location.startswith("https://"):
                    self.add_result(
                        "info",
                        "HTTP to HTTPS Redirect",
                        "HTTP requests are redirected to HTTPS",
                        "Good security practice",
                    )
                else:
                    self.add_result(
                        "high",
                        "No HTTPS Redirect",
                        "HTTP does not redirect to HTTPS",
                        "Configure HTTP to HTTPS redirect",
                        score_impact=-15,
                    )

    async def _check_redirect_loop(self):
        """Detect redirect loops"""
        visited = set()
        current_url = self.target_url
        redirect_count = 0

        try:
            async with httpx.AsyncClient(timeout=10, follow_redirects=False) as client:
                while redirect_count < 10:
                    visited.add(current_url)
                    response = await client.get(current_url)

                    if 300 <= response.status_code < 400:
                        location = response.headers.get("location", "")
                        if not location:
                            break
                        if not location.startswith("http"):
                            location = urljoin(current_url, location)

                        if location in visited:
                            self.add_result(
                                "high",
                                "Redirect Loop Detected",
                                f"Redirect loop found after {redirect_count} redirects",
                                "Fix redirect configuration",
                                f"Loop: {location}",
                                score_impact=-15,
                            )
                            return

                        current_url = location
                        redirect_count += 1
                    else:
                        break

                if redirect_count >= 5:
                    self.add_result(
                        "low",
                        "Excessive Redirects",
                        f"{redirect_count} redirects before reaching destination",
                        "Reduce number of redirects for better performance",
                        score_impact=-3,
                    )
        except Exception:
            pass

    async def _check_mixed_content(self):
        """Check for mixed content issues"""
        response = await self.make_request("/")
        if response and "text/html" in response.headers.get("content-type", ""):
            html = response.text.lower()
            mixed = []
            if "http://" in html:
                mixed.append("HTTP resources loaded on HTTPS page")
            if mixed:
                self.add_result(
                    "medium",
                    "Mixed Content Detected",
                    "Page loads resources over HTTP",
                    "Use HTTPS for all resources",
                    ", ".join(mixed),
                    score_impact=-10,
                )
