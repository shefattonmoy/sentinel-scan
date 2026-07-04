import requests
import os
import logging

logger = logging.getLogger(__name__)


def send_telegram_notification(scan):
    """Send scan results to Telegram bot"""
    bot_token = os.getenv('TELEGRAM_BOT_TOKEN', '')
    chat_id = os.getenv('TELEGRAM_CHAT_ID', '')

    if not bot_token or not chat_id:
        logger.debug("Telegram credentials not configured, skipping notification")
        return False

    vulns = scan.vulnerabilities.all()
    counts = {'critical': 0, 'high': 0, 'medium': 0, 'low': 0, 'info': 0}
    for v in vulns:
        if v.severity in counts:
            counts[v.severity] += 1

    # Determine emoji based on score
    score = scan.security_score or 0
    if score >= 80:
        emoji = "🟢"
    elif score >= 50:
        emoji = "🟡"
    else:
        emoji = "🔴"

    message = f"""{emoji} *SentinelScan Report*

📋 *Website:* {scan.website.name}
🔗 *URL:* {scan.website.url}
📊 *Score:* {scan.security_score}/100

*Issues Found:*
🔴 Critical: {counts['critical']}
🟠 High: {counts['high']}
🟡 Medium: {counts['medium']}
🔵 Low: {counts['low']}
⚪ Info: {counts['info']}

{f"⚠️ *Immediate attention required!* {counts['critical']} critical issues found." if counts['critical'] > 0 else "✅ No critical issues found."}
{f"📈 Good security posture!" if score >= 80 else "🔧 Several issues need attention." if score >= 50 else "🚨 Significant security concerns!"}
"""

    try:
        url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
        response = requests.post(
            url,
            json={
                "chat_id": chat_id,
                "text": message,
                "parse_mode": "Markdown",
            },
            timeout=10,
        )
        if response.status_code == 200:
            logger.info(f"Telegram notification sent for scan {scan.id}")
            return True
        else:
            logger.error(f"Telegram API error: {response.text}")
            return False
    except Exception as e:
        logger.error(f"Telegram notification failed: {e}")
        return False