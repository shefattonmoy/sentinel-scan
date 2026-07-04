# 🛡️ SentinelScan

<!-- Badges -->

![Security Scanner](https://img.shields.io/badge/Security-Scanner-blue?style=for-the-badge&logo=shield) ![React](https://img.shields.io/badge/React-18-blue?style=for-the-badge&logo=react) ![Django](https://img.shields.io/badge/Django-5.0-green?style=for-the-badge&logo=django) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue?style=for-the-badge&logo=postgresql) ![Redis](https://img.shields.io/badge/Redis-7-red?style=for-the-badge&logo=redis)

<br/>

**SentinelScan** is a full-stack web security vulnerability scanner that automatically scans websites for 60+ security issues across 14 different modules, generates detailed reports, and tracks security posture over time.

## 🚀 Features

### 🔍 Security Scanners (14 Modules)
 **HTTP Headers** - CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy
 **SSL/TLS** - Certificate expiry, TLS version, cipher suites, self-signed detection
 **Cookies** - Secure, HttpOnly, SameSite flags
 **CORS** - Wildcard detection, credential misuse, preflight analysis
 **DNS** - SPF, DKIM, DMARC, MX, A records
 **Technology Detection** - 30+ technologies (React, Django, Nginx, WordPress, etc.)
 **HTTP Methods** - TRACE detection, dangerous method identification
 **Redirects** - HTTP→HTTPS, redirect loops, mixed content
 **robots.txt** - Sensitive path disclosure
 **Sitemap** - URL enumeration, broken link detection
 **Directory Discovery** - 35+ common paths (.git, .env, /admin, /backup)
 **Performance** - DNS lookup, TTFB, response time
 **Rate Limiting** - DoS protection check
 **Port Scanner** - 9 common ports (21, 22, 25, 80, 443, 3306, 5432, 8080, 8443)

### 📊 Scoring & Analysis
 **Security Score** (0-100) with A+ to F grading
 **Achievement Badges** (HSTS Enabled, TLS Champion, Email Guardian, etc.)
 **AI-Powered Summaries** via Google Gemini (with rule-based fallback)
 **Score Trends** with interactive charts
 **Scan Comparison** - Side-by-side diff view

### 📈 Monitoring Dashboard
 Real-time scan frequency charts
 Vulnerability trend analysis (7 days)
 Severity distribution (pie chart)
 Top vulnerable websites
 Module breakdown statistics
 Auto-refresh every 30 seconds

### 📄 Reports & Export
 **PDF Reports** - Professional formatted documents
 **JSON Export** - Machine-readable format
 **CSV Export** - Spreadsheet compatible
 **SARIF Export** - Static Analysis Results Interchange Format

### 🔐 Security Features
 **Two-Factor Authentication** (TOTP)
 **Domain Verification** (DNS/file/meta)
 **Rate Limiting** on API endpoints
 **Audit Logging** - Track all user actions
 **Notification System** - Real-time alerts

### 🤝 Collaboration
 **Shareable Reports** - Public links with optional password
 **Remediation Checklist** - Track fix progress
 **Telegram Notifications** - Instant scan alerts
 **CI/CD Integration** - GitHub Actions support

### 🎨 User Interface

- Dark theme with gradient accents
- Smooth animations and transitions
- Fully responsive design
- Material UI v6 components
- Real-time scan progress tracking

---

## 🏗️ Architecture

┌─────────────────────────────────────────────────────────┐
│ React Frontend │
│ (TypeScript, Material UI, Recharts, React Query) │
└─────────────────────┬───────────────────────────────────┘
│ REST API + WebSocket
┌─────────────────────▼───────────────────────────────────┐
│ Django REST Framework │
│ (Authentication, Websites, Scans, Reports) │
└──────┬──────────────┬──────────────┬────────────────────┘
│ │ │
┌──────▼──────┐ ┌─────▼─────┐ ┌─────▼──────────────┐
│ PostgreSQL │ │ Redis │ │ Celery Workers │
│ (Database) │ │ (Cache) │ │ (Background Tasks) │
└─────────────┘ └───────────┘ └────────────────────┘
│
┌─────────────────────────────────────▼────────────────────┐
│ 14 Scanner Modules │
│ Headers │ SSL │ Cookies │ CORS │ DNS │ Tech │ Methods │
│ Redirects │ Robots │ Sitemap │ Directory │ Performance │
│ Rate Limit │ Ports │ AI Summary │
└──────────────────────────────────────────────────────────┘

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, TypeScript, Material UI v6, Recharts, React Query, React Router v6 |
| **Backend** | Django 5.0, Django REST Framework, Celery, Channels |
| **Database** | PostgreSQL 15 (SQLite for dev) |
| **Cache** | Redis 7 |
| **Auth** | JWT (SimpleJWT), TOTP (pyotp) |
| **AI** | Google Gemini API |
| **PDF** | ReportLab |
| **Notifications** | Telegram Bot API |

---

## 📦 Installation

### Prerequisites
 Python 3.11+
 Node.js 18+
 PostgreSQL 15+
 Redis 7+

### Backend Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/sentinelscan.git
cd sentinelscan/backend

# Create virtual environment
python -m venv venv
source venv/Scripts/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure database in .env
cp .env.example .env

# Run migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Start server
python manage.py runserver