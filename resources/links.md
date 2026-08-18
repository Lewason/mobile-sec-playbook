# Resources & Further Reading

Curated references backing this playbook — documentation, standards, and
places to practice legally.

## Core standards & methodology
- [OWASP Mobile Application Security Testing Guide (MASTG)](https://mas.owasp.org/) — the definitive test procedures for Android/iOS.
- [OWASP Mobile Top 10](https://owasp.org/www-project-mobile-top-10/) — the risk taxonomy used across this repo.
- [Mobile Hacking Lab — Mobile Application Security Testing Guide](https://www.mobilehackinglab.com/blog/mobile-application-security-testing-guide) — the methodology this playbook is built on.
- [MITRE Mobile Threats (MTC)](https://attack.mitre.org/techniques/mobile/) — threat model mapping.

## Hands-on practice (legal targets)
- [Mobile Hacking Lab](https://www.mobilehackinglab.com) — pre-configured vulnerable Android/iOS labs.
- [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/) — web (adjacent training).
- [Injured Android](https://github.com/B3nac/InjuredAndroid) — intentionally vulnerable Android app.
- [OVAA](https://github.com/oversecured/ovaa) — vulnerable Android app by Oversecured.
- [Damn Vulnerable Flutter](https://github.com/r0ckysec/Damn-Vulnerable-Flutter) — vulnerable Flutter app.
- [DVIA](https://github.com/prateek147/DVIA-v2) — damn vulnerable iOS app (v2).
- [Damn Vulnerable iOS App](http://damnvulnerableiosapp.com/) — iOS training app.
- [MSTG Hacking Playground](https://github.com/OWASP/owasp-mastg/tree/master/companion) — companion apps for the MASTG.

## Tool documentation
- [Frida](https://frida.re/docs/home/) — dynamic instrumentation.
- [Objection](https://github.com/sensepost/objection) — Frida-powered exploration.
- [mitmproxy](https://docs.mitmproxy.org/) — scriptable interception proxy.
- [jadx](https://github.com/skylot/jadx) — DEX → Java decompiler.
- [apktool](https://apktool.org/) — Android resource/manifest tool.
- [Drozer](https://github.com/WithSecureLabs/drozer) — Android component attack framework.
- [MobSF](https://github.com/MobSF/Mobile-Security-Framework-MobSF) — automated mobile scanner.
- [AFL++](https://github.com/AFLplusplus/AFLplusplus) — coverage-guided fuzzing.
- [android-backup-extractor](https://github.com/nelenkov/android-backup-extractor) — unpack `adb backup` archives.

## Bug bounty & vulnerability databases
- [HackerOne](https://www.hackerone.com/) / [Bugcrowd](https://www.bugcrowd.com/) — real-world mobile programs.
- [CVE](https://cve.mitre.org/) / [NVD](https://nvd.nist.gov/) — vulnerability lookup.
- [Exploit-DB](https://www.exploit-db.com/) — PoC reference.

## Courses (deep dives)
- [Mobile Hacking Lab — Android Application Security](https://www.mobilehackinglab.com/courses/android-application-security.html)
- [Mobile Hacking Lab — iOS Application Security](https://www.mobilehackinglab.com/courses/ios-application-security.html)
- [Mobile Hacking Lab — Android Userland Fuzzing & Exploitation](https://www.mobilehackinglab.com/afe-promo) — native code fuzzing/exploitation.
- [Mobile Hacking Lab — Android Kernel Fuzzing and Exploitation](https://www.mobilehackinglab.com/courses/kernel-fuzzing.html)

## Certifications
- GIAC Mobile Device Security Analyst (**GMOB**)
- Offensive Security (OSCP/OSEP) — web/native exploitation foundations
- HTB Certified Penetration Testing Specialist (**CPTS**)

---

> **Ethics reminder:** only test applications you own or have written
> authorization to assess. Practice on intentionally vulnerable apps from
> the list above — never on production systems without authorization.