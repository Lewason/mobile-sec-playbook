# Android Security Testing — Key Focus Areas

Android's open architecture creates unique testing opportunities — and a
broader attack surface than iOS.

---

## Exported components

Android's component model (Activities, Services, Broadcast Receivers, Content
Providers) is powerful but dangerous when misconfigured. Any component marked
`exported="true"` — or that declares an intent filter without explicitly
setting `exported="false"` — can be invoked by **any app on the device**.

### Testing approach
1. Parse `AndroidManifest.xml` for all exported components:
   ```bash
   apktool d target.apk
   rg "exported=\"true\"|intent-filter" apktool-out/AndroidManifest.xml
   ```
2. Craft intents targeting each component with unexpected input.
   ```bash
   # start an exported activity
   adb shell am start -n com.target.app/.ui.ExportedActivity --es url "file:///data/data/com.target.app/databases/app.db"
   # send an exported broadcast
   adb shell am broadcast -a com.target.app.ACTION_OOB --es token "forged"
   # query an exported content provider
   adb shell content query --uri content://com.target.app.provider/users
   ```
3. Check content providers for **SQL injection** and **path traversal**
   (`content://.../../...`, `selection` injection).
4. Test broadcast receivers for **spoofing** — can a malicious app trigger
   privileged actions or intercept OTP?

**Detection:** [scripts/android/enumerate-components.sh](../scripts/android/enumerate-components.sh)

---

## Insecure data storage

Android apps frequently store sensitive data insecurely:

| Storage | Risk |
|---------|------|
| **SharedPreferences** (plaintext XML) | Tokens, user IDs, feature flags |
| **SQLite databases** (unencrypted) | Messages, transactions, credentials |
| **External storage** (SD card) | World-readable files |
| **Backups** (`allowBackup="true"`) | Entire app data dir via `adb backup` |

### Testing
```bash
# pull app data (rooted device / emulator)
scripts/android/dump-app-data.sh com.target.app
# check for backups
scripts/android/pull-backup.sh com.target.app
# inspect shared prefs + databases
find /data/data/com.target.app -name "*.xml" -o -name "*.db"
sqlite3 /data/data/com.target.app/databases/app.db ".dump"
```

### Key flags to check in the manifest
- `android:allowBackup="true"` — data extractable via `adb backup`
- `android:debuggable="true"` — allows `run-as` + full data access
- `android:usesCleartextTraffic="true"` — allows plaintext HTTP

---

## Native code security

Many Android apps ship native libraries (`.so`) written in C/C++ for
performance-critical work — crypto, DRM, media processing. These introduce
classic memory corruption vulnerabilities:

- **Buffer overflows** in JNI bridge functions
- **Use-after-free** in complex native state machines
- **Format string** vulnerabilities in logging functions
- **Integer overflows** in size calculations

Finding these requires a different skillset: fuzzing infrastructure, binary
analysis tools, and exploitation development experience.

### Native fuzzing pipeline

```
Native Library (.so) → Fuzzing (AFL++ / libFuzzer) → Crash Discovered
  → Triage: Exploitable? Root cause analysis → Exploit development → Working PoC
```

### Starting points
- List native exports: `readelf -Ws lib/armeabi-v7a/libnative.so`
- Grep for dangerous imports: `strings libnative.so | rg "strcpy|sprintf|system"`
- Identify JNI methods (`Java_*` symbols) that receive attacker-controlled
  input from Java layers.

---

## WebView & deeplink attack surface

- `addJavascriptInterface` bridges Java to untrusted web content.
- `setJavaScriptEnabled(true)` + loading remote/untrusted URLs.
- `setAllowFileAccess(true)` exposing internal files.
- Deeplinks (intent-filters) reachable by other apps — test with malformed
  params, path traversal, open redirects to WebView load.

---

## Quick Android test pipeline

```bash
# 1. Recon
apktool d target.apk && jadx -d decompiled target.apk

# 2. Manifest review
rg "exported|allowBackup|debuggable|usesCleartextTraffic|permission" apktool-out/AndroidManifest.xml

# 3. Secrets hunt
rg -i "password|secret|api_key|token|BEGIN.*PRIVATE" decompiled/

# 4. Component enumeration + invocation
scripts/android/enumerate-components.sh target.apk

# 5. Dynamic instrumentation
frida -U -f com.target.app -l scripts/frida/root-detection/bypass-root-detection.js --no-pause

# 6. Data storage
scripts/android/dump-app-data.sh com.target.app

# 7. Network
# → configure proxy, install CA, run pinning bypass, analyze in Burp
```

Use the full [Android pentest checklist](../checklists/android-pentest-checklist.md).
