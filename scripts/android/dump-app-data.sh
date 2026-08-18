#!/usr/bin/env bash
#
# dump-app-data.sh — pull an app's private data directory for offline
# inspection (M9: insecure data storage).
#
# Requires: rooted device / emulator, or a debuggable app (uses run-as).
# adb must be in PATH and a device connected.
#
# Usage:
#   ./scripts/android/dump-app-data.sh com.target.app [outdir]

set -euo pipefail

PKG="${1:?usage: $0 <package> [outdir]}"
OUT="${2:-./app-data-$PKG}"

echo "[*] Checking device ..."
adb get-state >/dev/null

echo "[*] Creating dump directory: $OUT"
mkdir -p "$OUT"

echo "[*] Attempting run-as copy (works if app is debuggable) ..."
if adb shell run-as "$PKG" true 2>/dev/null; then
    adb shell "run-as $PKG cp -r /data/data/$PKG /data/local/tmp/dump" 2>/dev/null || {
        adb shell "run-as $PKG tar -cf /data/local/tmp/dump.tar -C /data/data/$PKG ." 2>/dev/null
        adb pull /data/local/tmp/dump.tar "$OUT/data.tar"
        adb shell "rm -f /data/local/tmp/dump.tar"
        echo "[*] Pulled as tar: $OUT/data.tar"
        exit 0
    }
    adb pull "/data/local/tmp/dump" "$OUT/app-data"
    adb shell "rm -rf /data/local/tmp/dump"
    echo "[*] Done: $OUT/app-data"
    exit 0
fi

echo "[*] run-as failed — trying root ..."
if adb shell 'su -c true' 2>/dev/null; then
    adb shell "su -c 'tar -cf /data/local/tmp/dump.tar -C /data/data/$PKG .'"
    adb pull /data/local/tmp/dump.tar "$OUT/data.tar"
    adb shell "su -c 'rm -f /data/local/tmp/dump.tar'"
    echo "[*] Done: $OUT/data.tar"
    exit 0
fi

echo "[!] Neither run-as nor root available. Options:" >&2
echo "    - use a rooted device/emulator" >&2
echo "    - target a debuggable app" >&2
echo "    - use: adb backup -f app.ab $PKG  (see pull-backup.sh)" >&2
exit 1