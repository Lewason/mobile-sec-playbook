# OWASP Mobile Top 10 — A Practical View

The industry-standard reference for mobile application risks, mapped to
**concrete test actions** for each category.

> OWASP Mobile Top 10 (current release). Each category includes: what it is,
> what to test, how to test it, and the real-world impact.

---

## M1 — Improper Credential Usage

Hardcoded keys, shared secrets, and credentials used across the app.

- **What to test:** hardcoded API keys, shared secrets, credentials stored in
  code/resources, keys reused across environments.
- **How to test:**
  ```bash
  rg -i "api[_-]?key|secret|token|password|BEGIN (RSA|EC|OPENSSH) PRIVATE" decompiled/
  strings -n target.so | rg -i "key|token|secret"
  # check build/config resources, gradle.properties, BuildConfig fields
  ```
- **Impact:** full account takeover, API abuse, billing fraud.

---

## M2 — Inadequate Supply Chain Security

Third-party SDKs and dependencies introduce risk.

- **What to test:** dependency versions, known-vulnerable libraries, SDKs with
  excessive permissions, unsigned updates.
- **How to test:**
  - Enumerate libraries: `find decompiled -name "*.so"`, Android `lib/*` deps.
  - Compare versions against CVE feeds / `npm audit`-style DBs.
  - Use OWASP Dependency-Check or MobSF's dependency scanner.
  - Flag SDKs that add their own permissions or network endpoints.
- **Impact:** data theft via compromised libraries; rogue SDK data collection.

---

## M3 — Insecure Authentication / Authorization

Broken session management, weak biometrics, privilege escalation.

- **What to test:**
  - Session token generation strength, expiry, rotation, revocation on logout.
  - Biometric bypass — hook the crypto objects backing the prompt.
  - Horizontal/vertical privilege escalation via manipulated IDs/roles.
  - Client-side-only access control.
- **How to test:**
  ```bash
  # token hygiene
  frida -U -f com.target.app -l scripts/frida/auth/hook-auth.js
  # replay/modify tokens in Burp; test IDOR by swapping IDs in requests
  ```
- **Impact:** unauthorized data access, privilege escalation, account takeover.

---

## M4 — Insufficient Input / Output Validation

Injection, XSS in WebViews, format strings, unchecked inputs.

- **What to test:**
  - SQLi in content providers and local DB queries.
  - XSS / JavaScript bridge abuse in WebViews.
  - Format string bugs in native `printf`-family logging.
  - Path traversal in file-serving components.
- **How to test:** fuzz deeplinks, content provider URIs, WebView JS bridges,
  and IPC inputs; submit injection payloads through every entry point.
- **Impact:** code execution, data manipulation, DoS.

---

## M5 — Insecure Communication

Weak TLS, missing/weak certificate pinning, insecure API auth.

- **What to test:**
  - All traffic encrypted? Any HTTP fallback?
  - Certificate pinning present, and bypassable at runtime?
  - TLS config: min version, forward secrecy, weak ciphers.
- **How to test:** intercept with Burp/mitmproxy; attempt pin bypass with
  `scripts/frida/ssl-pinning/bypass-ssl-pinning.js`; inspect `network_security_config.xml`.
- **Impact:** man-in-the-middle, credential theft.

---

## M6 — Inadequate Privacy Controls

Data minimization, consent, PII exposure.

- **What to test:**
  - Does the app collect more data than needed for its function?
  - Are privacy disclosures and consent flows present and honest?
  - Is PII sent to third-party SDKs/analytics unintentionally?
  - Regulatory posture (GDPR/CCPA) for collected data.
- **Impact:** regulatory violations, user tracking, reputational damage.

---

## M7 — Insufficient Binary Protections

Weak obfuscation, no anti-tampering, trivially bypassable root detection.

- **What to test:**
  - ProGuard/R8 enabled? Native code string obfuscation?
  - Anti-tamper / signature verification present?
  - Root/jailbreak detection present — and bypassable with one Frida script?
- **How to test:** decompile and assess code readability; run
  `scripts/frida/root-detection/bypass-root-detection.js` against the app.
- **Impact:** app cloning, credential theft, repackaging abuse.

---

## M8 — Security Misconfiguration

Debug flags, exported components, backup settings, permissions.

- **What to test:**
  - `debuggable="true"` in release, `allowBackup="true"` extracting all app data.
  - Exported components reachable from other apps.
  - Overprivileged permissions, permissive `networkSecurityConfig`.
  - Test/QA endpoints left in production builds.
- **How to test:** use `scripts/android/` helpers to enumerate exported
  components and pull backups; review manifest for flags.
- **Impact:** data extraction, privilege escalation, lateral movement.

---

## M9 — Insecure Data Storage

Plaintext storage, weak encryption, logging of sensitive data.

- **What to test:**
  - SharedPreferences, SQLite, external storage, caches — encrypted or not?
  - Keychain/Keystore usage and protection classes.
  - Logcat / system logs leaking tokens or PII.
  - iOS Core Data / plist plaintext stores.
- **How to test:**
  ```bash
  scripts/android/dump-app-data.sh com.target.app
  rg -a "token|password|secret" /data/data/com.target.app/
  ```
- **Impact:** credential theft, PII exposure, data leakage via backups.

---

## M10 — Insufficient Cryptography

Weak algorithms, poor key management, custom crypto.

- **What to test:**
  - Algorithms: MD5/SHA1, DES/RC4, ECB mode, weak PRNG (`Random()`),
    hardcoded keys.
  - Keys stored in code or shipped in the app.
  - Custom "homegrown" crypto schemes.
- **How to test:** trace crypto with
  `scripts/frida/crypto/trace-crypto.js`; inspect key generation code;
  grep for weak algorithm names in decompiled code.
- **Impact:** data decryption, authentication bypass, integrity compromise.

---

## Quick reference table

| # | Risk category | What to test | Real-world impact |
|---|---------------|--------------|-------------------|
| M1 | Improper Credential Usage | Hardcoded keys, shared secrets, credential storage | Full account takeover, API abuse |
| M2 | Inadequate Supply Chain Security | Third-party SDK vulnerabilities, dependency risks | Data theft via compromised libraries |
| M3 | Insecure Authentication/Authorization | Session mgmt, biometric bypass, privilege escalation | Unauthorized data access |
| M4 | Insufficient Input/Output Validation | Injection, XSS in WebViews, format strings | Code execution, data manipulation |
| M5 | Insecure Communication | TLS config, cert pinning, API security | MITM, credential theft |
| M6 | Inadequate Privacy Controls | Data minimization, consent, PII exposure | Regulatory violations, tracking |
| M7 | Insufficient Binary Protections | Obfuscation, anti-tampering, root detection | App cloning, credential theft |
| M8 | Security Misconfiguration | Debug flags, exported components, backup settings | Data extraction, privilege escalation |
| M9 | Insecure Data Storage | Plaintext storage, weak encryption, logging | Credential theft, PII exposure |
| M10 | Insufficient Cryptography | Weak algorithms, poor key management, custom crypto | Data decryption, auth bypass |
