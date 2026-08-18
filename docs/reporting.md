# Reporting — Structure & Writing Guide

A penetration test is only as valuable as its report. Structure findings so
both **executives** and **engineers** can act on them.

---

## Report anatomy

1. **Executive summary** — business impact in non-technical language.
2. **Methodology** — what was tested and how (scope, tools, timeline).
3. **Findings** — each vulnerability with severity, evidence, repro steps.
4. **Remediation** — specific, actionable fixes per finding.
5. **Risk rating** — CVSS (or comparable framework) for consistency.

---

## The executive summary

The most-read section. Write it for a CISO or a CFO, not an engineer.

- What was tested (scope in plain language)
- Overall posture: count of critical/high/medium/low findings
- Top 3 business risks and what an attacker could actually do
- Recommended priority of remediation
- No jargon, no tool names, no CVSS strings

---

## Findings — the core unit of value

Every finding should answer: *what, where, how, why does it matter, and how do
we fix it?*

| Field | Requirement |
|-------|-------------|
| **Title** | Actionable + specific ("Hardcoded AWS API key enables account takeover") |
| **Severity** | Critical / High / Medium / Low + CVSS vector |
| **Affected asset** | App version, platform, endpoint, component |
| **Description** | The vulnerability in 2–4 clear sentences |
| **Evidence** | Screenshots, request/response pairs, code snippets — enough to convince a skeptic |
| **Steps to reproduce** | Numbered, reproducible by another tester |
| **Impact** | Business impact: what an attacker gains, in realistic terms |
| **Remediation** | Specific fix, not generic advice ("use AES" → "AES-256-GCM via Android Keystore, key never extracted") |

### Severity calibration
- **Critical** — remote, unauthenticated, no user interaction, severe impact.
- **High** — significant impact, some constraints (local, requires interaction).
- **Medium** — limited impact or requires significant conditions.
- **Low** — informational / hardening.

Consistency matters more than the absolute number. Use **CVSS 3.1/4.0** so
ratings are defensible and comparable.

---

## Evidence collection habits

During testing, always collect:
- Request/response pairs (Burp `Save items`)
- Screenshots with timestamps + device context
- Reproducible PoC steps (or PoC script in an appendix)
- The *minimum* privilege required to exploit (local app? rooted device? no auth?)

**Never** include real client credentials, personal data, or production
secrets in the report body — redact and sanitize.

---

## What makes a good finding

Good: *"The exported broadcast receiver `com.target.app.auth.OtpReceiver` accepts
an unauthenticated OTP broadcast. A malicious app on the device can forge a
successful login OTP for any user. Fixed by setting `exported="false"` or
adding signature-level protection."* + repro + screenshot + CVSS.

Weak: *"App is vulnerable to insecure data storage."* — no location, no
evidence, no fix, no impact.

---

## Template

Use [`templates/pentest-report-template.md`](../templates/pentest-report-template.md)
as the starting skeleton for client deliverables.
