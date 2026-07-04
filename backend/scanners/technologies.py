# backend/scanners/technologies.py
from typing import List, Dict
import re
import httpx
from .base import BaseScanner, ScanResult

class TechnologyScanner(BaseScanner):
    """Detects technologies used by the website"""
    
    # Technology signatures
    TECH_SIGNATURES = {
        'headers': {
            'Server': {
                'nginx': 'Nginx',
                'apache': 'Apache',
                'cloudflare': 'Cloudflare',
                'varnish': 'Varnish',
                'iis': 'Microsoft IIS',
                'liteSpeed': 'LiteSpeed',
            },
            'X-Powered-By': {
                'express': 'Express.js',
                'php': 'PHP',
                'asp.net': 'ASP.NET',
                'next.js': 'Next.js',
            },
            'X-Framework': {
                'django': 'Django',
                'laravel': 'Laravel',
                'rails': 'Ruby on Rails',
                'spring': 'Spring Boot',
            },
            'X-Generator': {
                'drupal': 'Drupal',
                'wordpress': 'WordPress',
                'joomla': 'Joomla',
            },
        },
        'html_patterns': {
            'react': [
                (r'react\.development\.js', 'React (Development)'),
                (r'react\.production\.min\.js', 'React (Production)'),
                (r'__REACT_DEVTOOLS_GLOBAL_HOOK__', 'React'),
            ],
            'vue': [
                (r'vue\.js', 'Vue.js'),
                (r'vue\.min\.js', 'Vue.js'),
                (r'__VUE_DEVTOOLS_GLOBAL_HOOK__', 'Vue.js'),
            ],
            'angular': [
                (r'ng-version', 'Angular'),
                (r'angular\.js', 'AngularJS'),
            ],
            'nextjs': [
                (r'/_next/static/', 'Next.js'),
                (r'__NEXT_DATA__', 'Next.js'),
            ],
            'jquery': [
                (r'jquery\.js', 'jQuery'),
                (r'jquery\.min\.js', 'jQuery'),
            ],
            'bootstrap': [
                (r'bootstrap\.css', 'Bootstrap'),
                (r'bootstrap\.min\.css', 'Bootstrap'),
            ],
            'tailwind': [
                (r'tailwindcss', 'Tailwind CSS'),
            ],
        },
        'cookies': {
            'laravel_session': 'Laravel',
            'PHPSESSID': 'PHP',
            'JSESSIONID': 'Java/JSP',
            'ASP.NET_SessionId': 'ASP.NET',
            'django_language': 'Django',
            '_rails_session': 'Ruby on Rails',
        }
    }
    
    async def scan(self) -> List[ScanResult]:
        detected_technologies = []
        
        # Check HTTP headers
        response = await self.make_request('/')
        if response:
            detected_technologies.extend(
                self._check_headers(response.headers)
            )
            
            # Check HTML content
            if 'text/html' in response.headers.get('content-type', ''):
                detected_technologies.extend(
                    self._check_html(response.text)
                )
            
            # Check cookies
            detected_technologies.extend(
                self._check_cookies(response.headers.get_list('set-cookie'))
            )
        
        # Check for common files
        detected_technologies.extend(
            await self._check_common_files()
        )
        
        # Remove duplicates
        detected_technologies = list(set(detected_technologies))
        
        if detected_technologies:
            self.add_result(
                severity='info',
                title='Technologies Detected',
                description=f'Found {len(detected_technologies)} technologies',
                recommendation='Review technologies for security implications',
                evidence=', '.join(detected_technologies)
            )
        else:
            self.add_result(
                severity='info',
                title='No Technologies Detected',
                description='Could not identify specific technologies',
                recommendation='This may indicate good security practices'
            )
        
        return self.results
    
    def _check_headers(self, headers: Dict) -> List[str]:
        """Check HTTP headers for technology signatures"""
        technologies = []
        
        for header_name, signatures in self.TECH_SIGNATURES['headers'].items():
            header_value = headers.get(header_name, '').lower()
            
            for signature, technology in signatures.items():
                if signature in header_value:
                    technologies.append(technology)
        
        # Check for specific header combinations
        if 'cf-ray' in headers:
            technologies.append('Cloudflare')
        
        if 'x-drupal-cache' in headers:
            technologies.append('Drupal')
        
        return technologies
    
    def _check_html(self, html: str) -> List[str]:
        """Check HTML content for technology signatures"""
        technologies = []
        
        for category, patterns in self.TECH_SIGNATURES['html_patterns'].items():
            for pattern, technology in patterns:
                if re.search(pattern, html, re.IGNORECASE):
                    technologies.append(technology)
                    break
        
        # Check for meta tags
        meta_generator = re.search(
            r'<meta[^>]+name="generator"[^>]+content="([^"]+)"',
            html, re.IGNORECASE
        )
        if meta_generator:
            technologies.append(meta_generator.group(1))
        
        # Check for common script includes
        if 'google-analytics.com' in html or 'googletagmanager.com' in html:
            technologies.append('Google Analytics')
        
        if 'stripe.com' in html:
            technologies.append('Stripe')
        
        if 'fontawesome' in html.lower():
            technologies.append('Font Awesome')
        
        return technologies
    
    def _check_cookies(self, cookies: List[str]) -> List[str]:
        """Check cookies for technology signatures"""
        technologies = []
        
        for cookie in cookies:
            cookie_name = cookie.split('=')[0].strip().lower()
            
            for signature, technology in self.TECH_SIGNATURES['cookies'].items():
                if signature.lower() in cookie_name:
                    technologies.append(technology)
        
        return technologies
    
    async def _check_common_files(self) -> List[str]:
        """Check for common files that indicate technologies"""
        technologies = []
        
        common_paths = {
            '/wp-admin': 'WordPress',
            '/wp-content': 'WordPress',
            '/administrator': 'Joomla',
            '/drupal': 'Drupal',
            '/sites/default': 'Drupal',
            '/favicon.ico': None,  # Just to check
        }
        
        for path, technology in common_paths.items():
            if technology:
                try:
                    async with httpx.AsyncClient(timeout=5.0) as client:
                        response = await client.head(
                            f'{self.parsed_url.scheme}://{self.domain}{path}',
                            follow_redirects=True
                        )
                        if response.status_code == 200:
                            technologies.append(technology)
                except:
                    pass
        
        return technologies