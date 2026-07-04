from typing import List
from .base import BaseScanner, ScanResult


class RobotsScanner(BaseScanner):
    """Analyzes robots.txt file"""

    SENSITIVE_PATHS = [
        "admin",
        "backup",
        "config",
        "database",
        "db",
        "private",
        "secret",
        "test",
        "staging",
        "dev",
        "api",
        "graphql",
        "wp-admin",
        "administrator",
        "phpmyadmin",
        ".git",
        ".env",
    ]

    async def scan(self) -> List[ScanResult]:
        response = await self.make_request("/robots.txt")

        if not response or response.status_code != 200:
            self.add_result(
                "info",
                "No robots.txt Found",
                "No robots.txt file found at /robots.txt",
                "Add a robots.txt file to guide crawlers",
            )
            return self.results

        content = response.text
        lines = content.split("\n")

        disallowed = []
        sitemaps = []

        for line in lines:
            line = line.strip().lower()
            if line.startswith("disallow:"):
                path = line.split(":", 1)[1].strip()
                if path:
                    disallowed.append(path)
            elif line.startswith("sitemap:"):
                sitemap = line.split(":", 1)[1].strip()
                if sitemap:
                    sitemaps.append(sitemap)

        if disallowed:
            self.add_result(
                "info",
                "Disallowed Paths Found",
                f"Found {len(disallowed)} disallowed paths",
                "Review disallowed paths for sensitive information",
                ", ".join(disallowed[:10]),
            )

        if sitemaps:
            self.add_result(
                "info",
                "Sitemaps Found",
                f"Found {len(sitemaps)} sitemap(s)",
                "Review sitemaps for completeness",
                ", ".join(sitemaps[:5]),
            )

        for sensitive in self.SENSITIVE_PATHS:
            for d in disallowed:
                if sensitive in d:
                    self.add_result(
                        "low",
                        f"Sensitive Path in robots.txt: /{sensitive}",
                        f"Sensitive path disallowed: {d}",
                        "This may reveal sensitive directories to attackers",
                        d,
                        score_impact=-3,
                    )
                    break

        return self.results
