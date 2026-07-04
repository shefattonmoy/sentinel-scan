from typing import List
import socket
from .base import BaseScanner, ScanResult


class PortScanner(BaseScanner):
    """Checks for common open ports"""

    COMMON_PORTS = {
        21: "FTP",
        22: "SSH",
        25: "SMTP",
        80: "HTTP",
        443: "HTTPS",
        3306: "MySQL",
        5432: "PostgreSQL",
        8080: "HTTP-Alt",
        8443: "HTTPS-Alt",
    }

    async def scan(self) -> List[ScanResult]:
        open_ports = []

        for port, service in self.COMMON_PORTS.items():
            try:
                sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                sock.settimeout(3)
                result = sock.connect_ex((self.hostname, port))
                sock.close()

                if result == 0:
                    open_ports.append({"port": port, "service": service})
            except:
                pass

        if open_ports:
            for p in open_ports:
                self.add_result(
                    "medium",
                    f'Open Port: {p["port"]} ({p["service"]})',
                    f'Port {p["port"]} ({p["service"]}) is open',
                    f'Close port {p["port"]} if {p["service"]} is not needed',
                    f'Port {p["port"]} responded',
                    score_impact=-5,
                )
        else:
            self.add_result(
                "info",
                "No Unexpected Open Ports",
                "Only expected ports appear to be open",
                "Good security practice",
            )

        return self.results
