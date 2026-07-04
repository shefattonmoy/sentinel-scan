def export_sarif(scan):
    """Export scan results in SARIF format (Static Analysis Results Interchange Format)"""
    vulnerabilities = scan.vulnerabilities.all()

    severity_map = {
        'critical': 'error',
        'high': 'error',
        'medium': 'warning',
        'low': 'note',
        'info': 'none',
    }

    results = []
    for v in vulnerabilities:
        results.append({
            "ruleId": f"SENTINEL-{v.module.upper().replace(' ', '-')}",
            "ruleIndex": 0,
            "level": severity_map.get(v.severity, 'warning'),
            "message": {
                "text": f"[{v.severity.upper()}] {v.title}: {v.description}"
            },
            "locations": [{
                "physicalLocation": {
                    "artifactLocation": {
                        "uri": scan.website.url,
                        "uriBaseId": "%SRCROOT%",
                    }
                }
            }],
            "properties": {
                "security_severity": v.severity,
                "recommendation": v.recommendation,
                "evidence": v.evidence,
                "module": v.module,
            }
        })

    rules = list(set(v.module for v in vulnerabilities))
    rules_list = []
    for i, rule in enumerate(rules):
        rules_list.append({
            "id": f"SENTINEL-{rule.upper().replace(' ', '-')}",
            "shortDescription": {"text": f"SentinelScan {rule} Check"},
            "fullDescription": {"text": f"Security check from SentinelScan {rule} module"},
            "helpUri": "https://sentinelscan.com/docs",
            "properties": {"category": rule},
        })

    sarif_report = {
        "version": "2.1.0",
        "$schema": "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json",
        "runs": [{
            "tool": {
                "driver": {
                    "name": "SentinelScan",
                    "fullName": "SentinelScan Security Vulnerability Scanner",
                    "version": "1.0.0",
                    "informationUri": "https://sentinelscan.com",
                    "rules": rules_list,
                    "organization": "SentinelScan",
                }
            },
            "invocations": [{
                "startTimeUtc": scan.started_at.isoformat() if scan.started_at else None,
                "endTimeUtc": scan.completed_at.isoformat() if scan.completed_at else None,
            }],
            "results": results,
            "properties": {
                "security_score": scan.security_score,
                "website_name": scan.website.name,
                "website_url": scan.website.url,
                "total_issues": vulnerabilities.count(),
            }
        }]
    }

    return sarif_report