<div align="center">

# 🔐 MobileSec Playbook

### A Practical Mobile Application Security Testing Framework

Systematic Android & iOS pentesting methodology — from recon to exploitation — with ready-to-run instrumentation scripts, OWASP-aligned checklists, and professional reporting templates.

![Static Analysis](https://img.shields.io/badge/Static%20Analysis-jadx%20%7C%20apktool%20%7C%20Ghidra-blue)
![Dynamic](https://img.shields.io/badge/Dynamic-Frida%20%7C%20Objection-orange)
![Network](https://img.shields.io/badge/Network-Burp%20%7C%20mitmproxy-green)
![OWASP](https://img.shields.io/badge/OWASP-Mobile%20Top%2010-red)
![License](https://img.shields.io/badge/License-MIT-yellow)

</div>

---

## Why this project?

Mobile apps handle banking credentials, healthcare records, and corporate secrets — yet most are tested with little more than an automated scanner. This repository turns the **mobile security testing methodology** into a *usable, hands-on toolkit*:

- A **6-phase methodology** professional pentesters follow, documented step by step.
- The **OWASP Mobile Top 10** mapped to concrete test actions, not just theory.
- **Drop-in Frida scripts** for the boring 90% — bypassing root detection, SSL pinning, dumping secrets, tracing crypto — so you can focus on finding real bugs.
- **Checklists** you can actually tick through during an assessment.
- **Report templates** that turn findings into client-ready deliverables.

> **Tools are necessary, but not sufficient.** Running MobSF and submitting its output is an automated scan, not a penetration test. This playbook is built around the skills: understanding what tools find, knowing what they miss, and proving real-world impact.

---

## Project structure

```
.
├── README.md                  ← You are here
├── LICENSE                    MIT license
├── docs/                      Methodology, platform guides, tooling
│   ├── methodology.md         6-phase testing methodology
│   ├── owasp-mobile-top-10.md OWASP Mobile Top 10 → test actions
│   ├── android-testing.md     Android focus areas & techniques
│   ├── ios-testing.md         iOS focus areas & techniques
│   ├── tooling.md             Full tool inventory + cheat sheet
│   └── reporting.md           Reporting structure + writing guide
├── checklists/                Ticking sheets for real engagements
│   ├── android-pentest-checklist.md
│   ├── ios-pentest-checklist.md
│   └── network-analysis-checklist.md
├── scripts/
│   ├── frida/                 Runtime instrumentation (Android + iOS)
│   ├── android/               adb / drozer automation helpers
│   └── setup/                 One-shot toolchain installer
├── templates/
│   └── pentest-report-template.md  Client-ready report skeleton
└── resources/
    └── links.md               Courseware, docs & further reading
```

---

## Quick start

### 1. Install the toolchain

```bash
./scripts/setup/install-tools.sh
```

Or install the essentials manually:

```bash
pip install frida-tools objection      # dynamic instrumentation
pip install mitmproxy                   # network interception
# jadx, apktool, drozer, adb → via package manager or official installers
```

### 2. Get the target on your workbench

```bash
# Android — pull the APK from a device or store
adb pull /data/app/com.target.app-*/base.apk ./target.apk
# or from the Play Store / APK mirror, then:
jadx -d ./decompiled target.apk          # decompile to Java
apktool d target.apk                     # decode resources + manifest
```

### 3. Run a dynamic instrumentation pass

```bash
# Spawn the app under Frida, bypass pinning + root detection, dump secrets
frida -U -f com.target.app -l scripts/frida/ssl-pinning/bypass-ssl-pinning.js \
      -l scripts/frida/root-detection/bypass-root-detection.js \
      -l scripts/frida/secrets/dump-secrets.js --no-pause
```

### 4. Intercept traffic

Configure the device proxy → Burp Suite / mitmproxy, install the CA cert,
and if the app pins certificates, run the bypass above, then analyze flows
per `checklists/network-analysis-checklist.md`.

### 5. Report

Structure findings with `templates/pentest-report-template.md` and
`docs/reporting.md`.

---

## What's inside the scripts

| Script | Purpose |
|--------|---------|
| `frida/ssl-pinning/bypass-ssl-pinning.js` | Disable certificate pinning (OkHttp + default) |
| `frida/root-detection/bypass-root-detection.js` | Bypass common root checks (RootBeer, su paths, native) |
| `frida/secrets/dump-secrets.js` | Hunt for hardcoded strings, keys, and tokens in memory |
| `frida/crypto/trace-crypto.js` | Log every encryption/decryption/MAC operation in real time |
| `frida/hooks/hook-methods.js` | Generic method hooking template with arg/return logging |
| `frida/instrumentation/trace-classes.js` | Enumerate loaded classes and their methods |
| `frida/instrumentation/dump-memory.js` | Dump readable strings from process memory |
| `frida/auth/hook-auth.js` | Log + modify authentication check results |
| `frida/ios/ios-bypass-jailbreak-detection.js` | Bypass common jailbreak detection in ObjC/Swift |
| `frida/ios/ios-trace-objc.js` | Trace ObjC method calls matching a class/prefix |
| `frida/ios/ios-dump-keychain.js` | Enumerate and dump Keychain items |
| `scripts/android/*.sh` | Component enumeration, app data dump, backup pull, deeplink testing |
| `scripts/setup/install-tools.sh` | Reproducible mobile pentest toolchain installer |

---

## Scope & ethics

**Use only on applications you own or have explicit written authorization to test.**
Mobile application security testing, reverse engineering, and exploitation of
systems without authorization may violate laws and terms of service. You are
responsible for compliance with all applicable laws and platform policies.

---

## Contributing

PRs welcome: methodology corrections, new Frida scripts, better checklists,
tool additions. Keep scripts dependency-light, documented, and portable.

---

## License

MIT © ignas — see [LICENSE](LICENSE).

## Acknowledgements

Methodology and OWASP mappings distilled from [Mobile Hacking Lab's Mobile
Application Security Testing Guide](https://www.mobilehackinglab.com/blog/mobile-application-security-testing-guide),
the [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/), and
OWASP Mobile Application Security Testing Guide (MASTG).
