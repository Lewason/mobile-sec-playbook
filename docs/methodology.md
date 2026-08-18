# Mobile Security Testing Methodology

A structured, professional 6-phase methodology that ensures comprehensive
coverage — from understanding the target to delivering a report an executive
can act on.

```
Phase 1: Reconnaissance  →  Phase 2: Static Analysis  →  Phase 3: Dynamic Analysis
        →  Phase 4: Network Analysis  →  Phase 5: Exploitation  →  Phase 6: Reporting
```

> This methodology is **not linear** in practice. You will loop between static,
> dynamic, and network analysis as each new finding opens more attack surface.
> Keep notes per phase so nothing gets lost.

---

## Phase 1: Reconnaissance

Understand what you are dealing with **before** touching a debugger.

### Android
- Download the APK from the device (`adb pull`) or a store/APK mirror.
- Review `AndroidManifest.xml` (decode with `apktool`):
  - Declared **permissions** — what can the app access? (camera, location,
    contacts, file system, SMS, BLE)
  - **Exported components**, intent filters, custom permissions, backup flags.
- Identify the **tech stack**: native (Java/Kotlin), cross-platform
  (React Native, Flutter), or hybrid (Cordova, Ionic, Capacitor).
  - `assets/index.android.bundle` → React Native
  - `libflutter.so` → Flutter
  - `assets/www/` → Cordova/WebView shell
- **Map the backend**: API endpoints, third-party services, cloud infra.
- **Check prior art**: CVE databases, bug bounty disclosures for the app/framework.

### iOS
- Obtain the IPA (App Store purchase, or extract from a jailbroken device).
- Review `Info.plist`: URL schemes, ATS exceptions, entitlements.
- Identify stack: native (Swift/ObjC), React Native, Flutter, Ionic.

### Recon deliverables
- Package id / bundle id, version, platform SDK levels.
- Permission / entitlement inventory.
- Tech stack summary.
- Backend host list + rough API surface.
- Known vulnerability notes from CVEs / disclosures.

---

## Phase 2: Static Analysis

Examine the application **without running it**. This is where reverse
engineering skills become essential — and where most "real" vulnerabilities
are first spotted.

### Android
- Decompile with `jadx` (Java) and `apktool` (resources/manifest).
- Review `AndroidManifest.xml` for exported components, intent filters, and
  `allowBackup`, `debuggable`, `networkSecurityConfig`.
- **Search for hardcoded credentials, API keys, encryption keys, and backend
  URLs** — the classic low-hanging fruit.
  ```bash
  jadx -d ./decompiled target.apk
  rg -i "password|secret|api_key|aws_|client_id|BEGIN.*PRIVATE" ./decompiled
  ```
- Assess ProGuard/R8 obfuscation quality (readable classes vs `a.a.a`).
- Review **native libraries** (`.so`) for dangerous imports: `strcpy`, `sprintf`,
  `system`, known-vulnerable libs.

### iOS
- Extract/decrypt the IPA (on a jailbroken device with `frida-ios-dump`).
- `class-dump` / Hopper / Ghidra to reconstruct ObjC/Swift interfaces.
- Review `Info.plist` for ATS exceptions, URL schemes, entitlements.
- Grep embedded resources, frameworks, and bundle plists for secrets.

### What to look for
- Plaintext credentials and API keys
- Weak or custom cryptographic implementations
- SQL queries vulnerable to injection
- Insecure random number generation
- Debug flags left enabled in release builds (`BuildConfig.DEBUG`, verbose logging)
- Logging that exposes sensitive information
- WebView `addJavascriptInterface` usage with untrusted content

> **Going deeper:** Grepping strings only scratches the surface. Real
> vulnerability discovery requires tracing data flow — from user input to
> dangerous sinks (SQL, file writes, IPC, native calls). Read the code, don't
> just scan it.

---

## Phase 3: Dynamic Analysis

Test the **running** application: interact with it, hook into its runtime, and
observe behavior static analysis cannot reveal.

### Runtime instrumentation with Frida
Frida injects JavaScript into a running process. It lets you:
- Hook and modify function arguments and return values
- Bypass root/jailbreak detection
- Disable certificate pinning at runtime
- Trace API calls and data flow
- Dump decrypted data from memory

```js
// Hook an Android authentication check
Java.perform(function () {
    var AuthManager = Java.use("com.target.app.AuthManager");
    AuthManager.validateToken.implementation = function (token) {
        console.log("[*] validateToken called with: " + token);
        var result = this.validateToken(token);
        console.log("[*] validateToken returned: " + result);
        return result;
    };
});
```

Reusable scripts live in [`scripts/frida/`](../scripts/frida/).

### Data storage inspection
While the app runs, inspect what it persists on the device:

| Platform | Where to look |
|----------|---------------|
| Android  | `/data/data/<pkg>/`: SQLite DBs, shared_prefs XML, caches, files |
| iOS      | App sandbox: plists, Core Data stores, Keychain, cookie DBs |

Look for tokens, passwords, PII, and financial data stored **without
encryption**.

### Component testing
- Invoke exported Android activities/services with crafted intents (`adb shell am start`)
- Test **deeplinks / URL schemes** with malformed input
- Query content providers for data leaks (path traversal, SQLi)
- Test WebView JavaScript bridges with injected payloads

---

## Phase 4: Network Analysis

Intercept and analyze all traffic between the app and its backend.

### Setting up interception
1. Configure a proxy (Burp Suite or mitmproxy) on the test device.
2. Install the proxy's CA certificate on the device.
3. If the app uses **certificate pinning**, bypass it with a Frida script
   (`scripts/frida/ssl-pinning/bypass-ssl-pinning.js`) or Objection.

```
Mobile App → HTTPS (intercepted) → Burp / mitmproxy → Backend API
```

### What to test
- **Authentication flows** — how are sessions created? Are tokens securely
  generated? Do they expire? Are they rotated?
- **Authorization** — can you access other users' data by swapping IDs?
  (IDOR). Horizontal vs vertical privilege escalation.
- **API security** — are endpoints authenticated? Is input validated
  server-side (injection, mass assignment)?
- **Data exposure** — does the API return more data than the client displays
  (excessive data exposure)?
- **Transport security** — is all traffic TLS? Any HTTP fallbacks? Weak TLS?

Use [`checklists/network-analysis-checklist.md`](../checklists/network-analysis-checklist.md).

---

## Phase 5: Exploitation

Test, don't just flag. **Prove exploitability** by chaining vulnerabilities
into working attacks that demonstrate business impact.

### Common exploitation scenarios
- Chain a **content provider leak** with a **deeplink handler** to exfiltrate
  user data through a malicious app.
- Combine a **WebView JavaScript bridge** with an **open redirect** to achieve
  code execution.
- Exploit a **native library buffer overflow** for arbitrary code execution on
  the device.
- **Bypass biometric authentication** by hooking the crypto objects backing
  the biometric prompt.
- Leverage **insecure broadcast receivers** to intercept OTP codes or trigger
  privileged actions.

### Why this phase matters
Automated scanners flag potential issues. Skilled researchers prove they are
exploitable. A finding with a working PoC and a clear business impact
("attacker with no privileges can read any user's transaction history") is
worth ten unverified scanner hits.

### Exploitation artifacts to produce
- Working PoC (app, script, or reproducible step list)
- Screen recordings / screenshots
- Request/response pairs
- Note the *minimum* privilege level needed for each chain

---

## Phase 6: Reporting

A penetration test is only as valuable as its report. Structure findings so
both executives and engineers can act on them.

### Report structure
1. **Executive summary** — business impact in non-technical language
2. **Methodology** — what was tested and how (scope, tools, time)
3. **Findings** — each vulnerability with:
   - Severity
   - Evidence (screenshots, request/response pairs, code snippets)
   - Steps to reproduce
4. **Remediation** — specific, actionable fixes per finding
5. **Risk rating** — CVSS (or comparable framework) for consistency

See [`docs/reporting.md`](reporting.md) and
[`templates/pentest-report-template.md`](../templates/pentest-report-template.md).

---

## Attack surface cheat sheet

| Layer | Components |
|-------|------------|
| **Client side** | App binary, local data storage, IPC / intent handlers, native libraries (`.so`/`.dylib`), WebViews, crypto implementations |
| **Transport** | API communication, TLS / certificate pinning, authentication tokens |
| **Server side** | Backend APIs, server-side logic, databases |
| **Third party** | SDKs & libraries, push notifications, analytics / ad networks |

## Key attack vectors
- Insecure local storage
- Weak/bypassable transport security (MITM)
- Exposed IPC endpoints
- Hardcoded secrets
- Native code memory corruption
- WebView misconfigurations
- Broken authentication & session management
