# Mobile Security Testing Tools

The professional mobile pentester's toolkit — by category, with one-line
purposes and typical usage.

---

## Reverse engineering

| Tool | Purpose | Notes |
|------|---------|-------|
| **jadx** | Decompile APK/DEX to Java | `jadx -d out app.apk` |
| **apktool** | Decode resources + manifest, rebuild | `apktool d app.apk` |
| **Ghidra** | Binary analysis (native `.so`) | NSA's SRE framework |
| **Hopper** | Disassembler/decompiler (macOS/iOS) | |
| **class-dump** | ObjC runtime metadata from Mach-O | Objective-C/Swift |
| **dex2jar / jd-cli** | DEX → JAR → Java | Legacy fallback |

## Dynamic instrumentation

| Tool | Purpose | Notes |
|------|---------|-------|
| **Frida** | Runtime hooking/injection (Android+iOS) | JS injection, `frida-tools` |
| **Objection** | Frida-powered runtime exploration | `objection -g com.app explore` |

## Network interception

| Tool | Purpose | Notes |
|------|---------|-------|
| **Burp Suite** | Full-featured proxy + scanner | Community/free tier exists |
| **mitmproxy** | Scriptable CLI proxy | `pip install mitmproxy` |

## Android testing

| Tool | Purpose | Notes |
|------|---------|-------|
| **adb** | Device shell, install, AM, logs | Android debug bridge |
| **Drozer** | Component attack framework | `drozer console connect` |
| **apktool** | Manifest/resources decode | |
| **scrcpy** | Mirror device to desktop | Great for demos/reporting |

## iOS testing

| Tool | Purpose | Notes |
|------|---------|-------|
| **class-dump** | ObjC interface dump | |
| **Cycript** | Runtime manipulation REPL | Frida supersedes most uses |
| **libimobiledevice** | iOS device interaction (Linux) | `ideviceinfo`, `idevicepair` |
| **frida-ios-dump** | Decrypt + dump IPA from jailbroken device | |

## Fuzzing

| Tool | Purpose | Notes |
|------|---------|-------|
| **AFL++** | Coverage-guided C/C++ fuzzing | Native libraries |
| **libFuzzer** | In-process fuzzing | LLVM, JNI harnesses |
| **Jazzer** | JVM fuzzing | Java bytecode targets |

## Static analysis

| Tool | Purpose | Notes |
|------|---------|-------|
| **MobSF** | All-in-one automated mobile scanner | Great first pass, not a full test |
| **semgrep** | Fast source pattern scanning | Custom rules |
| **CodeQL** | Deep source analysis (data flow) | Query-based |

## Forensics / data extraction

| Tool | Purpose | Notes |
|------|---------|-------|
| **objection** | Explore app storage, patch binaries | |
| **fridump** | Dump memory strings from process | Python + Frida |

---

## Tool cheat sheet

```bash
# Static analysis
jadx -d ./decompiled target.apk
apktool d target.apk
class-dump -H Payload/MyApp.app/MyApp -o headers/

# Dynamic instrumentation
frida -U -f com.target.app -l script.js --no-pause
objection -g com.target.app explore
objection -g com.target.app android heap search secrets

# Network
mitmweb --set upstream_cert=false          # run with web UI
burpsuite &                                # GUI, configure on device

# Android
adb devices
adb shell dumpsys package com.target.app
adb shell am start -n com.target.app/.MainActivity
adb shell content query --uri content://com.target.app.provider/users
adb backup -f app.ab com.target.app
drozer console connect

# iOS
xcrun simctl openurl booted "myapp://..."
plutil -p Payload/MyApp.app/Info.plist
ideviceinfo

# Fuzzing
afl-fuzz -i seeds -o findings -- ./harness @@
```

---

## Tools vs. skills

> Tools are necessary but not sufficient. Running MobSF and submitting its
> output is not a penetration test — it is an automated scan. The value of a
> mobile security tester comes from **understanding what the tools find,
> knowing what they miss**, and having the **exploitation skills to prove
> real-world impact**.

Use automated tools for **coverage** (they catch hardcoded secrets, known
vulnerable libraries, basic misconfigurations). Use **manual analysis for
depth** — business logic flaws, chained vulnerabilities, custom control
bypasses, and exploitability assessment are found by humans, not scanners.
