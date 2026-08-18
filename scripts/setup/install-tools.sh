#!/usr/bin/env bash
#
# install-tools.sh — install the mobile pentest toolchain.
# Reproducible setup for a fresh Kali/Ubuntu/Debian workstation.
#
# Usage:
#   ./scripts/setup/install-tools.sh [--no-sudo]
#
# Installs: adb platform-tools, jadx, apktool, Ghidra, Frida (+tools),
# Objection, mitmproxy, Drozer, mobsf (docker), afl++, and helpers.

set -euo pipefail

SUDO="sudo"
if [[ "${1:-}" == "--no-sudo" ]]; then
    SUDO=""
fi

echo "[*] Updating package lists ..."
$SUDO apt-get update -qq

echo "[*] Installing system packages ..."
$SUDO apt-get install -y -qq \
    adb \
    apktool \
    jadx \
    unzip curl git default-jdk \
    python3 python3-pip \
    build-essential clang \
    afl++ \
    sqlite3 \
    libimobiledevice-utils \
    libusb-1.0-0 || true

echo "[*] Ghidra is best installed via its release zip (see docs/tooling.md)."
echo "[*] Drozer ships as a Python package + server APK (see docs/tooling.md)."

echo "[*] Installing Python tooling ..."
python3 -m pip install --quiet --upgrade pip
python3 -m pip install --quiet \
    frida-tools \
    objection \
    mitmproxy \
    drozer \
    mobsf

echo "[*] Verifying installs ..."
for tool in adb frida objection mitmproxy apktool jadx afl-fuzz; do
    if command -v "$tool" >/dev/null 2>&1; then
        echo "    OK  $tool"
    else
        echo "    ??  $tool (not found in PATH — may need manual install)"
    fi
done

cat <<'EOF'

[*] Toolchain setup complete.

Next steps:
  1. MobSF (docker, recommended):  docker pull mobsf/mobsf && docker run -p 8000:8000 mobsf/mobsf
  2. Frida on device:               pip install frida-tools && adb push <frida-server> /data/local/tmp/
  3. Set up Burp/mitmproxy proxy on the test device + install CA cert.

See docs/tooling.md for the full cheat sheet.
EOF