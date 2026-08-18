/*
 * Bypass common Android root / emulator detection.
 *
 * Strategy:
 *  1. Hook File.exists to return false for known su/magisk paths.
 *  2. Hook Runtime.exec to neutralize calls like "su", "which su".
 *  3. Hook the popular RootBeer library API surface.
 *  4. Hook native libc "access"/"stat" for checks done in native code.
 *  5. Patch Build fields commonly used for emulator detection.
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/root-detection/bypass-root-detection.js --no-pause
 *
 * NOTE: This is a generic bypass. Apps with custom root checks may need
 * additional hooks — use scripts/frida/instrumentation/trace-classes.js to
 * find the actual detection classes, then hook them specifically.
 */

Java.perform(function () {
    "use strict";

    var rootPaths = [
        "/system/app/Superuser.apk",
        "/system/app/su",
        "/system/bin/su",
        "/system/xbin/su",
        "/sbin/su",
        "/data/local/xbin/su",
        "/data/local/bin/su",
        "/data/local/su",
        "/su/bin/su",
        "/magisk",
        "/data/adb/magisk",
        "/system/etc/init.d/99SuperSUDaemon",
        "/dev/com.koushikdutta.superuser.daemon/"
    ];

    // --- 1. Hide su binaries from File.exists ---
    var File = Java.use("java.io.File");
    File.exists.implementation = function () {
        var path = this.getAbsolutePath();
        if (rootPaths.indexOf(path) !== -1) {
            console.log("[root] Hiding path: " + path);
            return false;
        }
        return this.exists();
    };

    // --- 2. Neutralize exec of su / root commands ---
    var Runtime = Java.use("java.lang.Runtime");
    Runtime.exec.overload("java.lang.String").implementation = function (cmd) {
        if (/(su|magisk|busybox)/i.test(cmd) || /\/s?bin\//.test(cmd)) {
            console.log("[root] Blocked exec: " + cmd);
            return null;
        }
        return this.exec(cmd);
    };

    // --- 3. RootBeer library bypass ---
    try {
        var RootBeer = Java.use("com.scottyab.rootbeer.RootBeer");
        RootBeer.isRooted.implementation = function () {
            console.log("[root] RootBeer.isRooted -> false");
            return false;
        };
        RootBeer.isRootedWithBusyBoxCheck.implementation = function () {
            console.log("[root] RootBeer.isRootedWithBusyBoxCheck -> false");
            return false;
        };
        console.log("[*] RootBeer hooked");
    } catch (e) {
        console.log("[-] RootBeer not present: " + e);
    }

    // --- 4. Native access() calls through libc ---
    var access = Module.findExportByName("libc.so", "access");
    if (access) {
        Interceptor.attach(access, {
            onEnter: function (args) {
                this.path = Memory.readCString(args[0]);
                if (rootPaths.indexOf(this.path) !== -1) {
                    console.log("[root] Native access() blocked: " + this.path);
                    this.shouldFail = true;
                }
            },
            onLeave: function (retval) {
                if (this.shouldFail) {
                    retval.replace(-1); // EACCES-ish failure
                }
            }
        });
        console.log("[*] libc access() hooked");
    }

    // --- 5. Patch emulator/build detection fields ---
    var Build = Java.use("android.os.Build");
    var BuildVERSION = Java.use("android.os.Build$VERSION");
    Build.FINGERPRINT.value = "google/sdk_gphone_arm64/emu64a:12/SE2A.220829.016/8844917:user/release-keys";
    Build.MODEL.value = "Pixel 6";
    Build.PRODUCT.value = "google";
    Build.HARDWARE.value = "qcom";
    Build.MANUFACTURER.value = "Google";
    BuildVERSION.RELEASE.value = "12";
    BuildVERSION.SDK_INT.value = 31;

    console.log("[*] Root detection bypass armed");
});