# backend/scanners/directories.py
from typing import List
import httpx
from .base import BaseScanner, ScanResult


class DirectoryScanner(BaseScanner):
    """Discovers commonly exposed directories with false-positive protection"""

    # Critical paths - serious security risks if exposed
    CRITICAL_PATHS = [
        "/.git",
        "/.env",
        "/.svn",
        "/.htaccess",
        "/backup",
        "/config",
        "/dump",
        "/sql",
        "/database",
        "/db",
        "/phpinfo.php",
        "/phpmyadmin",
    ]

    # High risk paths
    HIGH_PATHS = [
        "/admin",
        "/wp-admin",
        "/administrator",
        "/login",
        "/console",
        "/actuator",
        "/server-status",
    ]

    # Medium risk paths
    MEDIUM_PATHS = [
        "/api",
        "/graphql",
        "/swagger",
        "/docs",
        "/debug",
        "/test",
        "/staging",
        "/dev",
        "/wp-content",
        "/uploads",
        "/robots.txt",
        "/sitemap.xml",
        "/crossdomain.xml",
        "/health",
    ]

    # Patterns that indicate a generic/error page (not actual sensitive content)
    FALSE_POSITIVE_INDICATORS = [
        "cloudflare",
        "error",
        "not found",
        "404",
        "page not found",
        "the page you",
        "doesn't exist",
        "can't be found",
        "nginx",
        "apache",
        "iis",
        "default page",
        "welcome to",
        "site not found",
        "no such file",
        "directory listing denied",
        "under construction",
        "coming soon",
        "parked",
        "squarespace",
        "wix",
        "shopify",
        "wordpress.com",
    ]

    # Indicators that confirm real sensitive content
    SENSITIVE_INDICATORS = {
        "/.env": ["app_env", "database_url", "secret_key", "db_password", "smtp_"],
        "/.git": ["refs/heads", "gitdir", "[core]", "repositoryformatversion"],
        "/.svn": ["svn:", "dir-prop"],
        "/dump": ["create table", "insert into", "dump"],
        "/sql": ["create table", "insert into", "dump"],
        "/database": ["create table", "insert into"],
        "/db": ["create table", "insert into"],
        "/phpinfo.php": ["php version", "phpinfo"],
        "/phpmyadmin": ["phpmyadmin", "php my admin"],
        "/config": ["database", "host", "password", "username"],
        "/backup": ["backup", "sql", "tar", "gz", "zip"],
    }

    async def scan(self) -> List[ScanResult]:
        all_paths = self.CRITICAL_PATHS + self.HIGH_PATHS + self.MEDIUM_PATHS
        found_critical = []
        found_high = []
        found_medium = []
        found_low = []

        async with httpx.AsyncClient(timeout=5.0, follow_redirects=False) as client:
            for path in all_paths:
                await self._check_path(
                    client, path, found_critical, found_high, found_medium, found_low
                )

        # Report critical findings
        for item in found_critical:
            self.add_result(
                "critical",
                f'Exposed Sensitive Path: {item["path"]}',
                f'Sensitive path {item["path"]} is publicly accessible with real content (HTTP {item["status"]})',
                f'Immediately restrict access to {item["path"]}',
                f'HTTP {item["status"]} - Content verified',
                score_impact=-25,
            )

        # Report high findings
        for item in found_high:
            self.add_result(
                "high",
                f'Exposed Admin Path: {item["path"]}',
                f'Administrative path {item["path"]} is accessible (HTTP {item["status"]})',
                f'Restrict access to {item["path"]}',
                f'HTTP {item["status"]}',
                score_impact=-8,
            )

        # Report medium findings
        for item in found_medium:
            self.add_result(
                "medium",
                f'Exposed Path: {item["path"]}',
                f'Path {item["path"]} returned HTTP {item["status"]}',
                f'Review if {item["path"]} should be publicly accessible',
                f'HTTP {item["status"]}',
                score_impact=-3,
            )

        # Report low findings (403 responses)
        for item in found_low:
            self.add_result(
                "low",
                f'Restricted Path: {item["path"]}',
                f'Path {item["path"]} returns HTTP 403 (Forbidden)',
                f"Access is restricted - verify authentication is required",
                f"HTTP 403",
                score_impact=-1,
            )

        total_found = (
            len(found_critical) + len(found_high) + len(found_medium) + len(found_low)
        )

        if total_found == 0:
            self.add_result(
                "info",
                "No Exposed Directories Found",
                "No common sensitive paths were found accessible",
                "Good security practice - all sensitive paths are properly protected",
            )
        else:
            self.add_result(
                "info",
                "Directory Scan Complete",
                f"Found {len(found_critical)} critical, {len(found_high)} high, "
                f"{len(found_medium)} medium, {len(found_low)} restricted paths",
                "Review exposed paths and restrict access where needed",
            )

        return self.results

    async def _check_path(
        self, client, path, critical_list, high_list, medium_list, low_list
    ):
        """Check a single path with content verification to avoid false positives"""
        try:
            url = f"{self.parsed_url.scheme}://{self.hostname}"
            if self.port not in [80, 443]:
                url += f":{self.port}"
            url += path

            response = await client.get(url)
            status = response.status_code

            if status in [200, 301, 302]:
                content = response.text[:1000].lower() if response.text else ""
                content_length = len(response.text) if response.text else 0

                # Check if it's a false positive (error page)
                is_error_page = any(
                    indicator in content for indicator in self.FALSE_POSITIVE_INDICATORS
                )

                # For critical paths, verify actual sensitive content
                if path in self.CRITICAL_PATHS:
                    if is_error_page:
                        return  # Skip - likely false positive

                    # Check for real sensitive content
                    indicators = self.SENSITIVE_INDICATORS.get(path, [])
                    if indicators:
                        has_sensitive_content = any(
                            ind in content for ind in indicators
                        )
                        if has_sensitive_content or content_length > 1000:
                            critical_list.append({"path": path, "status": status})
                    else:
                        # For paths without specific indicators, check content length
                        if content_length > 500:
                            critical_list.append({"path": path, "status": status})

                # For high paths
                elif path in self.HIGH_PATHS:
                    if not is_error_page and content_length > 300:
                        high_list.append({"path": path, "status": status})

                # For medium paths
                elif path in self.MEDIUM_PATHS:
                    if not is_error_page:
                        medium_list.append({"path": path, "status": status})

            elif status == 403:
                low_list.append({"path": path, "status": status})

        except Exception as e:
            self.add_result(
                module="Directories",
                severity="low",
                title="Error occurred while checking path",
                description=f"An error occurred while checking path {path}: {e}",
                recommendation="Review the path and ensure it is accessible.",
            )
