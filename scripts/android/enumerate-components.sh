#!/usr/bin/env bash
#
# enumerate-components.sh — parse an APK's AndroidManifest for exported
# components (M8: Security Misconfiguration, exposed IPC).
#
# Usage:
#   ./scripts/android/enumerate-components.sh path/to/target.apk
#
# Requires: apktool

set -euo pipefail

APK="${1:?usage: $0 <target.apk>}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "[*] Decoding manifest from $APK ..."
apktool d -f -s "$APK" -o "$WORK/decoded" >/dev/null
MANIFEST="$WORK/decoded/AndroidManifest.xml"

if [[ ! -f "$MANIFEST" ]]; then
    echo "[!] No AndroidManifest.xml found" >&2
    exit 1
fi

echo ""
echo "================ PERMISSIONS ================"
grep -oP '(?<=android:name=")[^"]+' "$MANIFEST" \
    | grep -E 'android\.permission\.' | sort -u

echo ""
echo "================ EXPORTED ACTIVITIES ================"
rg -B3 'exported="true"' "$MANIFEST" | rg -A3 'activity' || true

echo ""
echo "================ EXPORTED SERVICES ================"
rg -B3 'exported="true"' "$MANIFEST" | rg -A3 'service' || true

echo ""
echo "================ EXPORTED RECEIVERS ================"
rg -B3 'exported="true"' "$MANIFEST" | rg -A3 'receiver' || true

echo ""
echo "================ EXPORTED PROVIDERS ================"
rg -B3 'exported="true"' "$MANIFEST" | rg -A3 'provider' || true

echo ""
echo "================ COMPONENTS WITH INTENT-FILTERS (auto-exported) ================"
rg -B8 'intent-filter' "$MANIFEST" | rg -B8 'intent-filter' | grep -E '(activity|service|receiver|provider)' || true

echo ""
echo "================ SECURITY FLAGS ================"
grep -oE 'android:(debuggable|allowBackup|usesCleartextTraffic)="[^"]+"' "$MANIFEST" || true
grep -o 'usesCleartextTraffic="true"' "$MANIFEST" \
    && echo "  ^ M8/M5: cleartext traffic enabled" || true
grep -o 'allowBackup="true"' "$MANIFEST" \
    && echo "  ^ M9: app data extractable via adb backup" || true
grep -o 'debuggable="true"' "$MANIFEST" \
    && echo "  ^ M8: debuggable in production build" || true

echo ""
echo "[*] Done. Cross-reference exported components with the"
echo "    android-pentest-checklist.md §2 & §3."