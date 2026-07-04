import os
import logging

logger = logging.getLogger(__name__)


def generate_ai_summary(scan):
    """Generate AI-powered security summary using Google Gemini (free)"""
    api_key = os.getenv('GEMINI_API_KEY', '')
    
    if not api_key:
        return _generate_rule_based_summary(scan)
    
    try:
        import google.generativeai as genai
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        # Build prompt
        vulns = scan.vulnerabilities.all()
        counts = {'critical': 0, 'high': 0, 'medium': 0, 'low': 0, 'info': 0}
        for v in vulns:
            if v.severity in counts:
                counts[v.severity] += 1
        
        issues_list = []
        for v in vulns[:10]:  # Top 10 issues
            issues_list.append(f"- [{v.severity.upper()}] {v.title}: {v.description[:100]}")
        
        prompt = f"""You are a cybersecurity expert. Write a concise security summary (3-4 sentences) for a website scan.

Website: {scan.website.url}
Security Score: {scan.security_score}/100
Total Issues: {vulns.count()}
Critical: {counts['critical']}, High: {counts['high']}, Medium: {counts['medium']}, Low: {counts['low']}, Info: {counts['info']}

Top Issues:
{chr(10).join(issues_list) if issues_list else 'No issues found'}

Write a professional summary that:
1. Gives overall assessment
2. Highlights critical concerns
3. Praises good practices if any
4. Suggests priority actions

Keep it under 100 words. Be specific but concise."""

        response = model.generate_content(prompt)
        return response.text.strip()
        
    except Exception as e:
        logger.warning(f"AI summary failed, using rule-based: {e}")
        return _generate_rule_based_summary(scan)


def _generate_rule_based_summary(scan):
    """Fallback rule-based summary when AI is unavailable"""
    vulns = scan.vulnerabilities.all()
    total = vulns.count()
    
    counts = {'critical': 0, 'high': 0, 'medium': 0, 'low': 0, 'info': 0}
    for v in vulns:
        if v.severity in counts:
            counts[v.severity] += 1
    
    if total == 0:
        return f"Excellent! No security issues were detected on {scan.website.url}. Your website demonstrates strong security practices. Continue regular monitoring to maintain this posture."
    
    parts = []
    
    # Score assessment
    score = scan.security_score or 0
    if score >= 80:
        parts.append(f"Your website has a good security posture with a score of {score}/100.")
    elif score >= 50:
        parts.append(f"Your website requires security improvements with a score of {score}/100.")
    else:
        parts.append(f"Your website has significant security concerns with a score of {score}/100.")
    
    # Critical issues
    if counts['critical'] > 0:
        critical_issues = vulns.filter(severity='critical')[:3]
        names = [v.title for v in critical_issues]
        parts.append(f"Critical issues requiring immediate attention: {', '.join(names)}.")
    
    # High issues
    if counts['high'] > 0:
        parts.append(f"Found {counts['high']} high-severity issues that should be addressed soon.")
    
    # Good practices
    if counts['critical'] == 0 and counts['high'] <= 2:
        parts.append("No critical vulnerabilities were found, which is a positive sign.")
    
    # Recommendation
    if counts['critical'] + counts['high'] > 0:
        parts.append("We recommend addressing critical and high-severity issues within 48 hours.")
    elif counts['medium'] > 0:
        parts.append("Focus on resolving medium-severity issues to improve your security score.")
    
    return ' '.join(parts)