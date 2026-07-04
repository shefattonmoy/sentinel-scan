# backend/scanners/cookies.py
from typing import List
from .base import BaseScanner, ScanResult
import http.cookiejar
from urllib.parse import urlparse

class CookieScanner(BaseScanner):
    """Checks cookie security attributes"""
    
    async def scan(self) -> List[ScanResult]:
        response = await self.make_request('/')
        
        if not response:
            return self.results
        
        # Get Set-Cookie headers
        cookies = response.headers.get_list('set-cookie')
        
        if not cookies:
            self.add_result(
                severity='low',
                title='No Cookies Set',
                description='No cookies found in response headers',
                recommendation='If using cookies, ensure proper security flags are set'
            )
            return self.results
        
        for cookie_str in cookies:
            self._analyze_cookie(cookie_str)
        
        return self.results
    
    def _analyze_cookie(self, cookie_str: str):
        """Analyze individual cookie security"""
        # Parse cookie attributes
        attributes = {
            'name': '',
            'secure': False,
            'httponly': False,
            'samesite': None,
            'path': '/',
            'domain': None,
            'expires': None
        }
        
        parts = cookie_str.split(';')
        
        # Get cookie name
        if parts:
            name_value = parts[0].strip().split('=')
            attributes['name'] = name_value[0].strip()
        
        # Parse attributes
        for part in parts[1:]:
            part = part.strip().lower()
            
            if part == 'secure':
                attributes['secure'] = True
            elif part == 'httponly':
                attributes['httponly'] = True
            elif part.startswith('samesite='):
                attributes['samesite'] = part.split('=')[1].strip()
            elif part.startswith('path='):
                attributes['path'] = part.split('=')[1].strip()
            elif part.startswith('domain='):
                attributes['domain'] = part.split('=')[1].strip()
            elif part.startswith('expires='):
                attributes['expires'] = part.split('=', 1)[1].strip()
        
        cookie_name = attributes['name'] or 'Unknown'
        
        # Check Secure flag
        if not attributes['secure']:
            self.add_result(
                severity='high',
                title=f'Cookie Missing Secure Flag: {cookie_name}',
                description=f'The "{cookie_name}" cookie does not have the Secure flag set',
                recommendation='Set Secure flag on all cookies to prevent transmission over HTTP',
                evidence=f'Cookie: {cookie_str}',
                score_impact=-10
            )
        
        # Check HttpOnly flag
        if not attributes['httponly']:
            self.add_result(
                severity='medium',
                title=f'Cookie Missing HttpOnly Flag: {cookie_name}',
                description=f'The "{cookie_name}" cookie does not have the HttpOnly flag',
                recommendation='Set HttpOnly flag to prevent JavaScript access to cookies',
                evidence=f'Cookie: {cookie_str}',
                score_impact=-8
            )
        
        # Check SameSite attribute
        if not attributes['samesite']:
            self.add_result(
                severity='medium',
                title=f'Cookie Missing SameSite Attribute: {cookie_name}',
                description=f'The "{cookie_name}" cookie does not specify SameSite attribute',
                recommendation='Set SameSite to Lax or Strict to prevent CSRF attacks',
                evidence=f'Cookie: {cookie_str}',
                score_impact=-7
            )
        elif attributes['samesite'] == 'none' and not attributes['secure']:
            self.add_result(
                severity='high',
                title=f'Cookie SameSite=None without Secure: {cookie_name}',
                description='SameSite=None requires Secure flag',
                recommendation='Add Secure flag when using SameSite=None',
                evidence=f'Cookie: {cookie_str}',
                score_impact=-10
            )
        
        # Check for persistent cookies (long expiry)
        if attributes['expires']:
            try:
                # Try to parse expiry date
                from email.utils import parsedate_to_datetime
                expiry_date = parsedate_to_datetime(attributes['expires'])
                days_until_expiry = (expiry_date - datetime.datetime.now(
                    expiry_date.tzinfo
                )).days if expiry_date.tzinfo else (
                    expiry_date.replace(tzinfo=None) - datetime.datetime.now()
                ).days
                
                if days_until_expiry > 30:
                    self.add_result(
                        severity='low',
                        title=f'Persistent Cookie: {cookie_name}',
                        description=f'Cookie expires in {days_until_expiry} days',
                        recommendation='Consider using session cookies when possible',
                        evidence=f'Expires: {attributes["expires"]}',
                        score_impact=-3
                    )
            except:
                pass
        
        # Check for sensitive cookie names
        sensitive_names = ['session', 'auth', 'token', 'jwt', 'password', 'secret']
        cookie_lower = cookie_name.lower()
        for sensitive in sensitive_names:
            if sensitive in cookie_lower:
                if not (attributes['secure'] and attributes['httponly']):
                    self.add_result(
                        severity='critical',
                        title=f'Sensitive Cookie Missing Protection: {cookie_name}',
                        description=f'Sensitive cookie "{cookie_name}" lacks proper security flags',
                        recommendation='Ensure Secure, HttpOnly, and SameSite are set on sensitive cookies',
                        evidence=f'Cookie: {cookie_str}',
                        score_impact=-15
                    )
                break
        
        # Import datetime for expiry check
        import datetime