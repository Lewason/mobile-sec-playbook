/*
 * Dump readable strings from process memory.
 *
 * Scans readable memory ranges and prints ASCII strings that look
 * interesting. Use to find tokens, credentials, and data decrypted at
 * runtime (post-pinning-bypass traffic keys, etc.).
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/instrumentation/dump-memory.js --no-pause
 *
 * Options:
 *   MIN_LENGTH — minimum string length to report
 *   SCAN_FILES — also scan file-backed (mapped .so/.jar) ranges
 */

var MIN_LENGTH = 6;
var SCAN_FILES = false;

var PATTERN = new RegExp("[\x20-\x7e]{" + MIN_LENGTH + ",}");

function isNoise(s) {
    if (/\/(lib|system|apex|system)\//.test(s)) return true;
    if (/\.(so|jar|apk|dex)$/.test(s)) return true;
    if (s.indexOf("com.android.") === 0) return true;
    return false;
}

function scanRange(base, size) {
    var hits = 0;
    try {
        Memory.scan(base, size, PATTERN, {
            onMatch: function (address, match) {
                var s = Memory.readUtf8String(address, match.length);
                if (isNoise(s)) return;
                console.log("0x" + address + ": " + s);
                hits++;
            },
            onComplete: function () {}
        });
    } catch (e) {
        /* unreadable range — skip */
    }
    return hits;
}

var total = 0;
Process.enumerateRanges("r--").forEach(function (range) {
    if (range.file && !SCAN_FILES) return;
    total += scanRange(range.base, range.size);
});

console.log("[*] Memory scan complete (" + total + " strings)");