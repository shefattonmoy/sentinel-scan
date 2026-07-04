# backend/scanners/dns.py
from typing import List
import dns.resolver
import dns.exception
from .base import BaseScanner, ScanResult

class DNSScanner(BaseScanner):
    """Checks DNS configuration and security records"""
    
    async def scan(self) -> List[ScanResult]:
        # Check various DNS records
        await self._check_a_records()
        await self._check_mx_records()
        await self._check_spf_record()
        await self._check_dkim_record()
        await self._check_dmarc_record()
        await self._check_nameservers()
        await self._check_txt_records()
        
        return self.results
    
    async def _check_a_records(self):
        """Check A and AAAA records"""
        try:
            answers = dns.resolver.resolve(self.domain, 'A')
            a_records = [str(r) for r in answers]
            
            if a_records:
                self.add_result(
                    severity='info',
                    title='A Records Found',
                    description=f'Found {len(a_records)} A record(s): {", ".join(a_records[:3])}',
                    recommendation='Ensure A records point to correct IP addresses'
                )
            else:
                self.add_result(
                    severity='high',
                    title='No A Records',
                    description='No A records found for domain',
                    recommendation='Configure A records for your domain',
                    score_impact=-10
                )
        except dns.resolver.NXDOMAIN:
            self.add_result(
                severity='critical',
                title='Domain Not Found',
                description='Domain does not exist in DNS',
                recommendation='Verify domain name and DNS configuration',
                score_impact=-30
            )
        except Exception as e:
            self.add_result(
                severity='low',
                title='DNS A Record Check Failed',
                description=f'Could not check A records: {str(e)}',
                recommendation='Verify DNS configuration'
            )
    
    async def _check_mx_records(self):
        """Check MX records for email"""
        try:
            answers = dns.resolver.resolve(self.domain, 'MX')
            mx_records = [(r.preference, str(r.exchange)) for r in answers]
            
            if mx_records:
                mx_list = [f"{pref} {ex}" for pref, ex in sorted(mx_records)]
                self.add_result(
                    severity='info',
                    title='MX Records Found',
                    description=f'Found MX records: {", ".join(mx_list)}',
                    recommendation='Ensure MX records point to correct mail servers'
                )
            else:
                self.add_result(
                    severity='low',
                    title='No MX Records',
                    description='No MX records found (domain may not handle email)',
                    recommendation='Configure MX records if you need email services'
                )
        except dns.resolver.NoAnswer:
            self.add_result(
                severity='low',
                title='No MX Records',
                description='No MX records configured',
                recommendation='Add MX records if email services are needed'
            )
        except Exception:
            pass  # MX records are optional
    
    async def _check_spf_record(self):
        """Check SPF record for email authentication"""
        try:
            answers = dns.resolver.resolve(self.domain, 'TXT')
            spf_records = []
            
            for rdata in answers:
                txt_string = ' '.join([s.decode() if isinstance(s, bytes) else s 
                                      for s in rdata.strings])
                if txt_string.startswith('v=spf1'):
                    spf_records.append(txt_string)
            
            if spf_records:
                for spf in spf_records:
                    # Check SPF configuration
                    if '~all' in spf:
                        self.add_result(
                            severity='info',
                            title='SPF Record Found (SoftFail)',
                            description=f'SPF record uses ~all (softfail): {spf}',
                            recommendation='Consider using -all (hardfail) for stronger protection'
                        )
                    elif '-all' in spf:
                        self.add_result(
                            severity='info',
                            title='SPF Record Found (HardFail)',
                            description=f'SPF record properly configured with -all: {spf}',
                            recommendation='Maintain current SPF configuration'
                        )
                    else:
                        self.add_result(
                            severity='medium',
                            title='Weak SPF Configuration',
                            description=f'SPF record found but missing all mechanism: {spf}',
                            recommendation='Add -all or ~all to your SPF record',
                            score_impact=-8
                        )
            else:
                self.add_result(
                    severity='high',
                    title='Missing SPF Record',
                    description='No SPF record found',
                    recommendation='Configure SPF record to prevent email spoofing',
                    evidence='No SPF record in TXT records',
                    score_impact=-15
                )
        except Exception:
            pass
    
    async def _check_dkim_record(self):
        """Check for DKIM records (common selectors)"""
        common_selectors = ['default', 'google', 'selector1', 'selector2', 'dkim']
        
        found_dkim = False
        for selector in common_selectors:
            try:
                dkim_domain = f'{selector}._domainkey.{self.domain}'
                answers = dns.resolver.resolve(dkim_domain, 'TXT')
                found_dkim = True
                self.add_result(
                    severity='info',
                    title='DKIM Record Found',
                    description=f'DKIM record found for selector: {selector}',
                    recommendation='Maintain DKIM configuration'
                )
                break
            except:
                continue
        
        if not found_dkim:
            self.add_result(
                severity='medium',
                title='No DKIM Records Found',
                description='No DKIM records found for common selectors',
                recommendation='Configure DKIM to improve email deliverability',
                evidence='Checked selectors: ' + ', '.join(common_selectors),
                score_impact=-8
            )
    
    async def _check_dmarc_record(self):
        """Check DMARC record"""
        try:
            dmarc_domain = f'_dmarc.{self.domain}'
            answers = dns.resolver.resolve(dmarc_domain, 'TXT')
            
            for rdata in answers:
                txt_string = ' '.join([s.decode() if isinstance(s, bytes) else s 
                                      for s in rdata.strings])
                if txt_string.startswith('v=DMARC1'):
                    # Check DMARC policy
                    if 'p=reject' in txt_string:
                        self.add_result(
                            severity='info',
                            title='Strong DMARC Policy',
                            description='DMARC configured with reject policy',
                            recommendation='Maintain current DMARC configuration'
                        )
                    elif 'p=quarantine' in txt_string:
                        self.add_result(
                            severity='info',
                            title='DMARC Policy: Quarantine',
                            description='DMARC configured with quarantine policy',
                            recommendation='Consider upgrading to reject policy'
                        )
                    elif 'p=none' in txt_string:
                        self.add_result(
                            severity='medium',
                            title='Weak DMARC Policy',
                            description='DMARC configured with p=none (monitoring only)',
                            recommendation='Upgrade DMARC policy to quarantine or reject',
                            evidence=txt_string,
                            score_impact=-8
                        )
                    
                    self.add_result(
                        severity='info',
                        title='DMARC Record Found',
                        description=f'DMARC record: {txt_string}',
                        recommendation='Review DMARC policy'
                    )
                    return
            
            self.add_result(
                severity='medium',
                title='Missing DMARC Record',
                description='No DMARC record found',
                recommendation='Configure DMARC to protect against email spoofing',
                evidence=f'No DMARC record at {dmarc_domain}',
                score_impact=-10
            )
        except Exception:
            self.add_result(
                severity='medium',
                title='Missing DMARC Record',
                description='Could not find DMARC record',
                recommendation='Add DMARC record to improve email security',
                score_impact=-10
            )
    
    async def _check_nameservers(self):
        """Check nameserver configuration"""
        try:
            answers = dns.resolver.resolve(self.domain, 'NS')
            nameservers = [str(r) for r in answers]
            
            if nameservers:
                # Check for common issues
                ns_count = len(nameservers)
                
                if ns_count < 2:
                    self.add_result(
                        severity='high',
                        title='Single Nameserver',
                        description=f'Only {ns_count} nameserver configured',
                        recommendation='Use at least 2 nameservers for redundancy',
                        score_impact=-10
                    )
                else:
                    self.add_result(
                        severity='info',
                        title='Nameservers Found',
                        description=f'{ns_count} nameservers configured: {", ".join(nameservers[:3])}',
                        recommendation='Ensure nameservers are properly configured'
                    )
        except Exception:
            pass
    
    async def _check_txt_records(self):
        """Check general TXT records"""
        try:
            answers = dns.resolver.resolve(self.domain, 'TXT')
            txt_records = []
            
            for rdata in answers:
                txt_string = ' '.join([s.decode() if isinstance(s, bytes) else s 
                                      for s in rdata.strings])
                txt_records.append(txt_string)
            
            # Look for sensitive information in TXT records
            sensitive_keywords = ['password', 'secret', 'key', 'token', 'private']
            for record in txt_records:
                record_lower = record.lower()
                for keyword in sensitive_keywords:
                    if keyword in record_lower:
                        self.add_result(
                            severity='critical',
                            title='Sensitive Information in TXT Record',
                            description=f'TXT record may contain sensitive data: {keyword}',
                            recommendation='Remove sensitive information from DNS TXT records',
                            evidence=record[:100],
                            score_impact=-20
                        )
                        break
                        
        except Exception:
            pass