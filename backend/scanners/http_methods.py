from typing import List
from .base import BaseScanner, ScanResult


class HTTPMethodsScanner(BaseScanner):
    """Checks allowed HTTP methods and dangerous configurations"""

    DANGEROUS_METHODS = ["TRACE", "TRACK", "DEBUG"]
    RISKY_METHODS = ["PUT", "DELETE", "PATCH", "CONNECT"]

    async def scan(self) -> List[ScanResult]:
        response = await self.make_request("/", method="OPTIONS")

        if not response:
            return self.results

        allow_header = response.headers.get("allow", "")
        public_header = response.headers.get("public", "")

        allowed = []
        if allow_header:
            allowed = [m.strip().upper() for m in allow_header.split(",")]
        elif public_header:
            allowed = [m.strip().upper() for m in public_header.split(",")]

        if not allowed:
            self.add_result(
                "info",
                "OPTIONS Method Not Supported",
                "Server did not return Allow or Public headers",
                "This is generally safe, but verify manually",
            )
            return self.results

        self.add_result(
            "info",
            "HTTP Methods Detected",
            f'Allowed methods: {", ".join(allowed)}',
            "Review allowed methods for security",
            ", ".join(allowed),
        )

        for method in self.DANGEROUS_METHODS:
            if method in allowed:
                self.add_result(
                    "critical",
                    f"Dangerous Method Enabled: {method}",
                    f"{method} method is allowed. This can be used for cross-site tracing attacks.",
                    f"Disable {method} method immediately",
                    f"{method} found in Allow header",
                    score_impact=-20,
                )

        for method in self.RISKY_METHODS:
            if method in allowed:
                self.add_result(
                    "medium",
                    f"Risky Method Allowed: {method}",
                    f"{method} method is allowed. May increase attack surface.",
                    f"Disable {method} if not needed",
                    f"{method} found in Allow header",
                    score_impact=-5,
                )

        return self.results
