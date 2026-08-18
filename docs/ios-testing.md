# iOS Security Testing — Key Focus Areas

iOS's stricter sandboxing and code signing make some attacks harder — but the
platform is far from immune.

---

## Keychain and data protection

iOS provides the Keychain for secure credential storage, but many developers
misuse it:

- Storing items with weak protection classes (`kSecAttrAccessibleAlways`)
- Not setting `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly` for sensitive
  items
- Failing to clear Keychain entries on **logout or account deletion**
- Using deprecated or weak encryption for Keychain-adjacent storage

### Testing
```bash
# enumerate + dump keychain (jailbroken device or with entitlements)
frida -U -f com.target.app -l scripts/frida/ios/ios-dump-keychain.js
```

Check each Keychain item's accessibility class and whether items survive
logout. Sensitive items should be `WhenUnlockedThisDeviceOnly` or
`WhenPasscodeSetThisDeviceOnly`.

---

## URL schemes and universal links

iOS apps can register custom URL schemes (`myapp://`) and Universal Links.

### What to test
- **Scheme hijacking** — can a malicious app register the same scheme and
  intercept sensitive data?
- **Input injection** — does the app validate parameters received through URL
  schemes?
- **Open redirects** — can URL scheme parameters redirect users to
  attacker-controlled pages (which may then hit a WebView)?
- **Universal link path verification** — apps must verify the `apple-app-site-association`
  file and not blindly trust links.

### Testing
```bash
# open a custom scheme
xcrun simctl openurl booted "myapp://reset-password?token=attacker"
# try nested schemes, path traversal, and attacker-controlled domains
```

---

## App Transport Security (ATS)

ATS enforces HTTPS by default in iOS, but many apps add exceptions in
`Info.plist`:

| Exception | Effect |
|-----------|--------|
| `NSAllowsArbitraryLoads: true` | Disables ATS entirely |
| Domain-specific exceptions | Allow HTTP for specific domains |
| Disabled forward secrecy / min TLS overrides | Weaker TLS config |

Every ATS exception is a potential weakness. **Document them and assess
whether each is justified.**

### Testing
```bash
plutil -p Info.plist | rg -A20 "NSAppTransportSecurity"
```

---

## Getting the binary

- On a **jailbroken device**: decrypt + dump with `frida-ios-dump`.
- Otherwise: analyze the App Store IPA, or use a physical device with the app
  installed (entitlements extraction for limited testing).

### Static analysis
- `class-dump` / Hopper / Ghidra to reconstruct ObjC/Swift interfaces.
- Review `Info.plist`: URL schemes, ATS exceptions, entitlements.
- Grep embedded resources/frameworks for secrets.
- Analyze method signatures for authentication and crypto flows.

### Dynamic instrumentation
```bash
frida -U -f com.target.app -l scripts/frida/ios/ios-trace-objc.js
frida -U -f com.target.app -l scripts/frida/ios/ios-bypass-jailbreak-detection.js
```

---

## Quick iOS test pipeline

```bash
# 1. Recon — pull & decrypt the IPA
frida-ios-dump -u <device> com.target.app

# 2. Info.plist review
plutil -p Payload/MyApp.app/Info.plist | rg -i "CFBundleURLTypes|NSAppTransportSecurity|UIBackgroundModes"

# 3. Secrets hunt
rg -i "password|secret|api_key|token" Payload/MyApp.app/ -g '!*.png' -g '!*.ttf'

# 4. Dynamic instrumentation
frida -U -f com.target.app -l scripts/frida/ios/ios-bypass-jailbreak-detection.js --no-pause
frida -U -f com.target.app -l scripts/frida/ios/ios-trace-objc.js

# 5. Keychain / data protection
frida -U -f com.target.app -l scripts/frida/ios/ios-dump-keychain.js

# 6. Network — proxy, install CA, bypass pinning, analyze in Burp
```

Use the full [iOS pentest checklist](../checklists/ios-pentest-checklist.md).
