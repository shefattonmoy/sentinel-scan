from typing import List
import httpx
import re
from .base import BaseScanner, ScanResult


class SitemapScanner(BaseScanner):
    """Analyzes sitemap.xml"""

    async def scan(self) -> List[ScanResult]:
        await self._check_sitemap("/sitemap.xml")
        await self._check_sitemap("/sitemap_index.xml")
        return self.results

    async def _check_sitemap(self, path: str):
        """Check a sitemap file"""
        response = await self.make_request(path)

        if not response or response.status_code != 200:
            return

        content = response.text

        # Extract URLs using regex
        urls = re.findall(r"<loc>(.*?)</loc>", content, re.IGNORECASE)

        if urls:
            self.add_result(
                "info",
                "Sitemap Found",
                f"Sitemap at {path} contains {len(urls)} URLs",
                "Ensure sitemap is up to date",
                f"{len(urls)} pages indexed",
            )

            if len(urls) > 1000:
                self.add_result(
                    "info",
                    "Large Sitemap",
                    f"Sitemap has {len(urls)} URLs (large site detected)",
                    "Consider using sitemap index for better organization",
                )

        # Check for broken links in sitemap (sample first 10)
        broken = 0
        for url in urls[:10]:
            try:
                async with httpx.AsyncClient(timeout=5) as client:
                    r = await client.head(url)
                    if r.status_code >= 400:
                        broken += 1
            except:
                broken += 1

        if broken > 0:
            self.add_result(
                "medium",
                "Broken Links in Sitemap",
                f"{broken} out of {min(10, len(urls))} sampled URLs returned errors",
                "Fix broken links in sitemap",
                score_impact=-5,
            )
