# backend/scanners/cors.py
from typing import List
import httpx
from .base import BaseScanner, ScanResult

class CORSScanner(BaseScanner):
    """Checks CORS (Cross-Origin Resource Sharing) configuration"""
    
    async def scan(self) -> List[ScanResult]:
        # Check main page CORS headers
        response = await self.make_request('/')
        
        if not response:
            return self.results
        
        headers = response.headers
        
        # Check for Access-Control-Allow-Origin
        if 'access-control-allow-origin' in headers:
            allow_origin = headers['access-control-allow-origin']
            self._analyze_cors_origin(allow_origin, headers)
        else:
            self.add_result(
                severity='info',
                title='No CORS Headers',
                description='No Access-Control-Allow-Origin header found',
                recommendation='CORS is not enabled (this may be intentional)'
            )
        
        # Test CORS with malicious origin
        await self._test_cors_preflight()
        
        return self.results
    
    def _analyze_cors_origin(self, allow_origin: str, headers: dict):
        """Analyze CORS origin configuration"""
        
        if allow_origin == '*':
            # Check if credentials are allowed
            allow_credentials = headers.get('access-control-allow-credentials', '').lower()
            
            if allow_credentials == 'true':
                self.add_result(
                    severity='critical',
                    title='Dangerous CORS Configuration',
                    description='Access-Control-Allow-Origin: * with credentials enabled',
                    recommendation='Never use wildcard origin with credentials. Specify exact origins.',
                    evidence=f'Allow-Origin: {allow_origin}, Allow-Credentials: {allow_credentials}',
                    score_impact=-25
                )
            else:
                self.add_result(
                    severity='medium',
                    title='Wildcard CORS Origin',
                    description='CORS allows all origins (*)',
                    recommendation='Restrict to specific origins in production',
                    evidence=f'Allow-Origin: {allow_origin}',
                    score_impact=-10
                )
        
        elif allow_origin == 'null':
            self.add_result(
                severity='high',
                title='Null CORS Origin',
                description='CORS allows null origin (dangerous)',
                recommendation='Remove null from allowed origins',
                evidence='Allow-Origin: null',
                score_impact=-15
            )
        
        # Check for reflected origin (dangerous)
        elif allow_origin == self.target_url:
            self.add_result(
                severity='info',
                title='Specific CORS Origin',
                description=f'CORS allows specific origin: {allow_origin}',
                recommendation='Ensure this is the intended origin'
            )
    
    async def _test_cors_preflight(self):
        """Test CORS preflight request"""
        test_headers = {
            'Origin': 'https://evil.com',
            'Access-Control-Request-Method': 'GET',
            'Access-Control-Request-Headers': 'X-Custom-Header'
        }
        
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.options(
                    self.target_url,
                    headers=test_headers
                )
                
                # Check if preflight is allowed
                if response.status_code == 200:
                    allow_origin = response.headers.get('access-control-allow-origin', '')
                    allow_methods = response.headers.get('access-control-allow-methods', '')
                    allow_headers = response.headers.get('access-control-allow-headers', '')
                    
                    if allow_origin == '*' or 'evil.com' in allow_origin:
                        self.add_result(
                            severity='high',
                            title='Permissive CORS Preflight',
                            description='Server accepts CORS requests from arbitrary origins',
                            recommendation='Restrict CORS to trusted origins only',
                            evidence=f'Allow-Origin: {allow_origin}',
                            score_impact=-15
                        )
                    
                    # Check for dangerous methods
                    dangerous_methods = ['PUT', 'DELETE', 'PATCH']
                    for method in dangerous_methods:
                        if method in allow_methods:
                            self.add_result(
                                severity='medium',
                                title=f'Dangerous CORS Method: {method}',
                                description=f'CORS allows {method} method from cross-origin',
                                recommendation=f'Restrict {method} method if not needed',
                                evidence=f'Allow-Methods: {allow_methods}',
                                score_impact=-8
                            )
                    
        except Exception:
            pass  # Preflight test is optional