/*
 * Bypass common iOS jailbreak detection.
 *
 * Strategy:
 *  1. Patch NSFileManager.fileExistsAtPath to hide jailbreak artifacts.
 *  2. Neutralize POSIX access()/stat() checks on jailbreak paths.
 *  3. Hook common detection APIs: fopen, system, dlopen on suspicious paths.
 *  4. Patch bundle-path checks and the /Applications vs /var/mobile heuristic.
 *  5. Hide suspicious processes from NSProcessInfo / sysctl.
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/ios/ios-bypass-jailbreak-detection.js --no-pause
 *
 * NOTE: There are hundreds of detection tricks. Use
 * scripts/frida/ios/ios-trace-objc.js to find the actual detection classes,
 * then add targeted hooks.
 */

var JB_PATHS = [
    "/Applications/Cydia.app",
    "/Applications/Sileo.app",
    "/Library/MobileSubstrate/MobileSubstrate.dylib",
    "/usr/lib/libcycript.dylib",
    "/usr/lib/substrate",
    "/usr/sbin/frida-server",
    "/usr/bin/ssh",
    "/usr/bin/sshd",
    "/var/lib/apt",
    "/var/lib/cydia",
    "/var/cache/apt",
    "/var/log/syslog",
    "/bin/bash",
    "/etc/apt",
    "/private/var/stash",
    "/usr/libexec/cydia",
    "/usr/sbin/sshd",
    "/usr/share/jailbreak",
    "/System/Library/LaunchDaemons/com.saurik.Cydia.Startup.plist"
];

ObjC.schedule(ObjC.mainQueue, function () {
    "use strict";

    // --- NSFileManager.fileExistsAtPath ---
    try {
        var NSFileManager = ObjC.classes.NSFileManager;
        var fileExists = "- fileExistsAtPath:";
        NSFileManager[fileExists].implementation = function (self, sel, path) {
            var p = path.toString();
            for (var i = 0; i < JB_PATHS.length; i++) {
                if (p.indexOf(JB_PATHS[i]) !== -1) {
                    console.log("[jb] Hidden path: " + p);
                    return false;
                }
            }
            return NSFileManager[fileExists].implementation(self, sel, path);
        };
        console.log("[*] NSFileManager.fileExistsAtPath hooked");
    } catch (e) {
        console.log("[-] NSFileManager hook failed: " + e);
    }

    // --- POSIX access() ---
    var access = Module.findExportByName(null, "access");
    if (access) {
        Interceptor.attach(access, {
            onEnter: function (args) {
                this.path = Memory.readCString(args[0]);
                this.block = JB_PATHS.indexOf(this.path) !== -1;
                if (this.block) console.log("[jb] access() blocked: " + this.path);
            },
            onLeave: function (retval) {
                if (this.block) retval.replace(-1);
            }
        });
    }

    // --- fopen (many detectors open /bin/bash etc.) ---
    var fopen = Module.findExportByName(null, "fopen");
    if (fopen) {
        Interceptor.attach(fopen, {
            onEnter: function (args) {
                this.path = Memory.readCString(args[0]);
                this.block = JB_PATHS.indexOf(this.path) !== -1;
                if (this.block) console.log("[jb] fopen() blocked: " + this.path);
            },
            onLeave: function (retval) {
                if (this.block) retval.replace(ptr(0));
            }
        });
    }

    // --- NSProcessInfo processName / environment checks ---
    var NSProcessInfo = ObjC.classes.NSProcessInfo;
    NSProcessInfo["- processInfo"].implementation = ObjC.implement(
        NSProcessInfo["- processInfo"],
        function (self, sel) {
            console.log("[jb] NSProcessInfo queried — returning fresh instance");
            return ObjC.classes.NSProcessInfo.$new();
        }
    );

    console.log("[*] Jailbreak detection bypass armed");
});