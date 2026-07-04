from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import List, Optional, Dict
import httpx
from urllib.parse import urlparse


@dataclass
class ScanResult:
    module: str
    severity: str
    title: str
    description: str
    recommendation: str
    evidence: Optional[str] = None
    score_impact: int = 0


class BaseScanner(ABC):
    def __init__(self, target_url: str):
        self.target_url = target_url
        self.results: List[ScanResult] = []
        self.parsed_url = urlparse(target_url)
        self.hostname = self.parsed_url.hostname or ""
        self.port = self.parsed_url.port or (
            443 if self.parsed_url.scheme == "https" else 80
        )
        self.domain = self.hostname

    @abstractmethod
    async def scan(self) -> List[ScanResult]:
        pass

    def add_result(
        self,
        severity: str,
        title: str,
        description: str,
        recommendation: str,
        evidence: str = None,
        score_impact: int = 0,
    ):
        self.results.append(
            ScanResult(
                module=self.__class__.__name__.replace("Scanner", ""),
                severity=severity,
                title=title,
                description=description,
                recommendation=recommendation,
                evidence=evidence,
                score_impact=score_impact,
            )
        )

    async def make_request(
        self, path: str = "/", method: str = "GET", timeout: int = 10
    ) -> Optional[httpx.Response]:
        try:
            async with httpx.AsyncClient(
                timeout=timeout, follow_redirects=False
            ) as client:
                url = f"{self.parsed_url.scheme}://{self.hostname}"
                if self.port not in [80, 443]:
                    url += f":{self.port}"
                url += path
                response = await client.request(method, url)
                return response
        except Exception:
            return None
