#!/usr/bin/env bash
#
# pull-backup.sh — extract an app's full backup via `adb backup`
# (M8/M9: allowBackup=true exposes the entire app data directory).
#
# Requires: adb, and a device that allows backups. Must be run with a
# confirmed screen tap when the "Full backup" prompt appears.
#
# Usage:
#   ./scripts/android/pull-backup.sh com.target.app

set -euo pipefail

PKG="${1:?usage: $0 <package>}"
AB="backup-${PKG}.ab"

echo "[*] Requesting backup of $PKG ..."
echo "    >>> Confirm the 'Full backup' dialog on the device NOW <<<"
adb backup -f "$AB" -noapk "$PKG"

if [[ ! -s "$AB" ]]; then
    echo "[!] Backup file is empty — was the backup allowed on the device?" >&2
    exit 1
fi

echo "[*] Converting to tar (android-backup-extractor) ..."
# https://github.com/nelenkov/android-backup-extractor
abe="$HOME/abe.jar"
if [[ ! -f "$abe" ]]; then
    echo "[!] abe.jar not found at $abe" >&2
    echo "    Download: https://github.com/nelenkov/android-backup-extractor/releases" >&2
    echo "    Backup saved at $AB — you can extract manually." >&2
    exit 1
fi

java -jar "$abe" unpack "$AB" "backup-${PKG}.tar"
mkdir -p "backup-${PKG}" && tar -xf "backup-${PKG}.tar" -C "backup-${PKG}"
echo "[*] Done: backup-${PKG}/ — inspect shared_prefs/, databases/, files/ for"
echo "    plaintext secrets (M9)."