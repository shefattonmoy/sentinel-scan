# backend/scanners/ssl.py
import ssl
import socket
import datetime
from typing import List
from .base import BaseScanner, ScanResult

class SSLScanner(BaseScanner):
    """Checks SSL/TLS configuration"""
    
    async def scan(self) -> List[ScanResult]:
        domain = self.domain
        
        try:
            context = ssl.create_default_context()
            with socket.create_connection((domain, 443), timeout=10) as sock:
                with context.wrap_socket(sock, server_hostname=domain) as ssock:
                    cert = ssock.getpeercert()
                    cipher = ssock.cipher()
                    tls_version = ssock.version()
                    
                    # Check certificate expiry
                    if cert and 'notAfter' in cert:
                        expiry_date = datetime.datetime.strptime(
                            cert['notAfter'], '%b %d %H:%M:%S %Y %Z'
                        )
                        days_until_expiry = (expiry_date - datetime.datetime.now()).days
                        
                        if days_until_expiry < 0:
                            self.add_result(
                                severity='critical',
                                title='SSL Certificate Expired',
                                description='Your SSL certificate has expired',
                                recommendation='Renew your SSL certificate immediately',
                                evidence=f'Expired on {expiry_date}',
                                score_impact=-30
                            )
                        elif days_until_expiry < 30:
                            self.add_result(
                                severity='high',
                                title='SSL Certificate Expiring Soon',
                                description=f'Certificate expires in {days_until_expiry} days',
                                recommendation='Renew your SSL certificate soon',
                                evidence=f'Expires on {expiry_date}',
                                score_impact=-15
                            )
                        elif days_until_expiry < 90:
                            self.add_result(
                                severity='low',
                                title='SSL Certificate Expiring',
                                description=f'Certificate expires in {days_until_expiry} days',
                                recommendation='Plan to renew your SSL certificate',
                                evidence=f'Expires on {expiry_date}',
                                score_impact=-5
                            )
                        else:
                            self.add_result(
                                severity='info',
                                title='SSL Certificate Valid',
                                description=f'Certificate valid for {days_until_expiry} more days',
                                recommendation='Continue to monitor certificate expiry',
                                evidence=f'Expires on {expiry_date}'
                            )
                    
                    # Check TLS version
                    if tls_version == 'TLSv1.3':
                        self.add_result(
                            severity='info',
                            title='Modern TLS Version',
                            description='Using TLS 1.3 (latest version)',
                            recommendation='Excellent! Continue using TLS 1.3'
                        )
                    elif tls_version == 'TLSv1.2':
                        self.add_result(
                            severity='info',
                            title='TLS 1.2 Detected',
                            description='Using TLS 1.2 (secure but not latest)',
                            recommendation='Consider upgrading to TLS 1.3 for better performance'
                        )
                    else:
                        self.add_result(
                            severity='high',
                            title='Weak TLS Version',
                            description=f'Using {tls_version} which is outdated',
                            recommendation='Upgrade to TLS 1.2 or higher',
                            evidence=f'TLS Version: {tls_version}',
                            score_impact=-20
                        )
                    
                    # Check for weak ciphers
                    if cipher:
                        cipher_name = cipher[0]
                        if 'RC4' in cipher_name or 'DES' in cipher_name or '3DES' in cipher_name:
                            self.add_result(
                                severity='high',
                                title='Weak Cipher Suite',
                                description=f'Using weak cipher: {cipher_name}',
                                recommendation='Disable weak ciphers and use strong ones',
                                evidence=cipher_name,
                                score_impact=-15
                            )
                    
                    # Check certificate details
                    if cert:
                        # Check if self-signed
                        issuer = dict(x[0] for x in cert.get('issuer', []))
                        subject = dict(x[0] for x in cert.get('subject', []))
                        
                        if issuer == subject:
                            self.add_result(
                                severity='medium',
                                title='Self-Signed Certificate',
                                description='Using a self-signed SSL certificate',
                                recommendation='Use a certificate from a trusted CA',
                                score_impact=-10
                            )
                        
                        # Check Subject Alternative Names
                        san = cert.get('subjectAltName', [])
                        if not san:
                            self.add_result(
                                severity='low',
                                title='Missing Subject Alternative Names',
                                description='Certificate lacks SAN entries',
                                recommendation='Add Subject Alternative Names to certificate',
                                score_impact=-5
                            )
                    
                    return self.results
                    
        except ssl.SSLError as e:
            self.add_result(
                severity='high',
                title='SSL/TLS Error',
                description=f'SSL/TLS handshake failed: {str(e)}',
                recommendation='Check SSL/TLS configuration',
                evidence=str(e),
                score_impact=-20
            )
            return self.results
            
        except socket.timeout:
            self.add_result(
                severity='medium',
                title='SSL Connection Timeout',
                description='Connection timed out while checking SSL',
                recommendation='Verify the server is accessible on port 443',
                score_impact=-5
            )
            return self.results
            
        except Exception as e:
            self.add_result(
                severity='medium',
                title='SSL Scan Failed',
                description=f'Could not complete SSL scan: {str(e)}',
                recommendation='Verify the target supports HTTPS',
                evidence=str(e),
                score_impact=-5
            )
            return self.results
    
    def _check_certificate_chain(self, cert):
        """Check certificate chain issues"""
        # Basic check - in production, you'd verify the full chain
        issuer = cert.get('issuer', [])
        if not issuer:
            self.add_result(
                severity='medium',
                title='Certificate Chain Issue',
                description='Could not verify certificate issuer',
                recommendation='Ensure proper certificate chain is configured',
                score_impact=-10
            )