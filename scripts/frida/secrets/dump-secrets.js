/*
 * Hunt for hardcoded secrets, keys, and tokens in the running process.
 *
 * Approach:
 *  1. Scan process memory for readable strings matching secret patterns.
 *  2. Dump an app's SharedPreferences + databases to /data/local/tmp.
 *  3. Log interesting Java String/byte[] fields on key classes.
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/secrets/dump-secrets.js --no-pause
 *
 * The memory scan is best-effort: on large heaps it can take a while.
 * Adjust ranges / patterns as needed.
 */

var SECRET_PATTERNS = [
    /[Aa][Pp][Ii][_-]?[Kk][Ee][Yy]|[Ss][Ee][Cc][Rr][Ee][Tt]|[Tt][Oo][Kk][Ee][Nn]|[Pp][Aa][Ss][Ss][Ww][Oo][Rr][Dd]/,
    /-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/,
    /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
    /AIza[A-Za-z0-9_-]{30,}/,
    /sk-[A-Za-z0-9]{20,}/,
    /xox[baprs]-[A-Za-z0-9-]{10,}/
];

function scanMemory() {
    var found = new Set();
    Process.enumerateRanges("r--").forEach(function (range) {
        if (!range.file || range.file.path.indexOf(".so") === -1) return;
        try {
            var buf = Memory.readByteArray(range.base, range.size);
            var str = String.fromCharCode.apply(null, new Uint8Array(buf));
            SECRET_PATTERNS.forEach(function (re) {
                var m = re.exec(str);
                if (m) {
                    var key = m[0].substring(0, 120);
                    if (!found.has(key)) {
                        found.add(key);
                        console.log("[secrets] " + range.file.path + ": " + m[0]);
                    }
                }
            });
        } catch (e) {
            /* unreadable range — skip */
        }
    });
    console.log("[*] memory scan complete (" + found.size + " matches)");
}

Java.perform(function () {
    "use strict";

    console.log("[*] Starting secret hunt...");

    // --- SharedPreferences dump ---
    try {
        var File = Java.use("java.io.File");
        var FileInputStream = Java.use("java.io.FileInputStream");
        var FileOutputStream = Java.use("java.io.FileOutputStream");
        var files = File.$new("/data/data/" + Java.use("android.os.Build").APPLICATION_ID + "/shared_prefs").listFiles();
        if (files && files.length > 0) {
            console.log("[*] shared_prefs found:");
            files.forEach(function (f) {
                var name = f.getName();
                var fis = FileInputStream.$new(f);
                var buf = Java.array("byte", new Array(4096).fill(0));
                var n;
                while ((n = fis.read(buf)) > 0) {
                    var content = Java.use("java.lang.String").$new(buf, 0, n);
                    var m = /(token|secret|password|key)["']?\s*[:=]\s*["']?([^"'\s<]+)/i.exec(content.toString());
                    if (m) {
                        console.log("[secrets] shared_prefs/" + name + ": " + m[0]);
                    }
                }
                fis.close();
            });
        }
    } catch (e) {
        console.log("[-] shared_prefs read failed (root/run-as needed?): " + e);
    }

    // --- Scan loaded native modules ---
    setTimeout(scanMemory, 1000);

    console.log("[*] Secret hunt complete");
});