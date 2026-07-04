# backend/scanners/headers.py
from .base import BaseScanner
from typing import List

class HeaderScanner(BaseScanner):
    """Comprehensive HTTP Security Header Scanner"""
    
    SECURITY_HEADERS = {
        'Content-Security-Policy': {
            'weight': 15,
            'category': 'Content Security',
            'description': 'Prevents XSS and data injection attacks by controlling resource loading'
        },
        'Strict-Transport-Security': {
            'weight': 10,
            'category': 'Transport Security',
            'description': 'Enforces HTTPS connections and prevents SSL stripping'
        },
        'X-Frame-Options': {
            'weight': 8,
            'category': 'Clickjacking Protection',
            'description': 'Prevents clickjacking by controlling iframe embedding'
        },
        'X-Content-Type-Options': {
            'weight': 5,
            'category': 'Content Type Protection',
            'description': 'Prevents MIME type sniffing'
        },
        'Referrer-Policy': {
            'weight': 5,
            'category': 'Privacy',
            'description': 'Controls how much referrer information is shared'
        },
        'Permissions-Policy': {
            'weight': 5,
            'category': 'Feature Control',
            'description': 'Controls which browser features and APIs can be used'
        },
        'Cross-Origin-Embedder-Policy': {
            'weight': 3,
            'category': 'Cross-Origin Security',
            'description': 'Controls cross-origin resource embedding'
        },
        'Cross-Origin-Opener-Policy': {
            'weight': 3,
            'category': 'Cross-Origin Security',
            'description': 'Controls cross-origin window interactions'
        },
        'Cross-Origin-Resource-Policy': {
            'weight': 3,
            'category': 'Cross-Origin Security',
            'description': 'Controls cross-origin resource sharing'
        }
    }
    
    async def scan(self):
        response = await self.make_request('/')
        
        if not response:
            return self.results
        
        headers = response.headers
        
        # Check each security header
        for header_name, config in self.SECURITY_HEADERS.items():
            if header_name in headers:
                value = headers[header_name]
                self._analyze_header_value(header_name, value, config)
            else:
                self.add_result(
                    severity='medium' if config['weight'] >= 10 else 'low',
                    title=f'Missing {header_name}',
                    description=f'{config["description"]}',
                    recommendation=f'Implement {header_name} header with appropriate values',
                    evidence='Header not present in response',
                    score_impact=-config['weight']
                )
        
        # Check for server information disclosure
        if 'Server' in headers:
            self.add_result(
                severity='low',
                title='Server Information Disclosure',
                description=f'Server header reveals: {headers["Server"]}',
                recommendation='Remove or obfuscate the Server header',
                evidence=headers['Server'],
                score_impact=-3
            )
        
        if 'X-Powered-By' in headers:
            self.add_result(
                severity='low',
                title='Technology Information Disclosure',
                description=f'X-Powered-By reveals: {headers["X-Powered-By"]}',
                recommendation='Remove X-Powered-By header',
                evidence=headers['X-Powered-By'],
                score_impact=-3
            )
        
        return self.results
    
    def _analyze_header_value(self, header_name: str, value: str, config: dict):
        """Analyze the actual value of security headers"""
        
        if header_name == 'Strict-Transport-Security':
            if 'max-age=' in value:
                max_age = int(value.split('max-age=')[1].split(';')[0])
                if max_age >= 31536000:  # 1 year
                    self.add_result(
                        severity='info',
                        title='Strong HSTS Configuration',
                        description=f'HSTS enabled with max-age={max_age} seconds',
                        recommendation='Continue to maintain strong HSTS policy',
                        evidence=value
                    )
                else:
                    self.add_result(
                        severity='low',
                        title='Weak HSTS Configuration',
                        description=f'HSTS max-age is only {max_age} seconds (less than 1 year)',
                        recommendation='Increase max-age to at least 31536000 seconds (1 year)',
                        evidence=value,
                        score_impact=-5
                    )
            
            if 'includeSubDomains' not in value:
                self.add_result(
                    severity='low',
                    title='HSTS Missing includeSubDomains',
                    description='HSTS not applied to subdomains',
                    recommendation='Add includeSubDomains to HSTS header',
                    evidence=value,
                    score_impact=-3
                )
        
        elif header_name == 'Content-Security-Policy':
            # Check for unsafe directives
            unsafe_directives = []
            if "'unsafe-inline'" in value:
                unsafe_directives.append('unsafe-inline')
            if "'unsafe-eval'" in value:
                unsafe_directives.append('unsafe-eval')
            
            if unsafe_directives:
                self.add_result(
                    severity='medium',
                    title='CSP Contains Unsafe Directives',
                    description=f'CSP uses: {", ".join(unsafe_directives)}',
                    recommendation='Remove unsafe-inline and unsafe-eval, use nonces or hashes instead',
                    evidence=value,
                    score_impact=-5
                )
            else:
                self.add_result(
                    severity='info',
                    title='CSP Properly Configured',
                    description='Content-Security-Policy is implemented without unsafe directives',
                    recommendation='Continue to maintain and refine CSP policy',
                    evidence=value
                )
        
        elif header_name == 'X-Frame-Options':
            if value.upper() in ['DENY', 'SAMEORIGIN']:
                self.add_result(
                    severity='info',
                    title='X-Frame-Options Properly Configured',
                    description=f'X-Frame-Options set to {value}',
                    recommendation='Continue to maintain this header',
                    evidence=value
                )
            else:
                self.add_result(
                    severity='low',
                    title='Weak X-Frame-Options Configuration',
                    description=f'X-Frame-Options has unexpected value: {value}',
                    recommendation='Set X-Frame-Options to DENY or SAMEORIGIN',
                    evidence=value,
                    score_impact=-3
                )