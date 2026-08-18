/*
 * Enumerate loaded Java classes and their methods.
 *
 * Useful for:
 *  - Discovering the real class names behind obfuscation
 *  - Finding the root-detection / pinning / auth classes to hook next
 *  - Mapping the app's internal API surface
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/instrumentation/trace-classes.js --no-pause
 *
 * Filters: class names containing one of CLASS_FILTERS. Set to null to dump
 * every class (verbose). Methods matching METHOD_FILTERS get full signatures.
 */

var CLASS_FILTERS = [
    "target",          // <-- replace with the app's package prefix
    "auth", "login", "token", "session",
    "crypto", "cipher", "key",
    "network", "api", "websocket",
    "root", "jailbreak", "emulator", "detect",
    "sharedpref", "database", "sqlite",
    "webview"
];

var METHOD_FILTERS = /(login|auth|token|password|decrypt|encrypt|verify|validate|isRooted|pin|secret)/i;

Java.perform(function () {
    "use strict";

    var count = 0;
    Java.enumerateLoadedClasses({
        onMatch: function (className) {
            if (!CLASS_FILTERS.some(function (f) { return className.toLowerCase().indexOf(f) !== -1; })) {
                return;
            }
            console.log("[class] " + className);
            count++;

            try {
                var klass = Java.use(className);
                var methods = klass.class.getDeclaredMethods();
                methods.forEach(function (m) {
                    var name = m.getName();
                    if (METHOD_FILTERS.test(name)) {
                        console.log("        ~ " + name + m.getParameterTypes().length + " args");
                    }
                });
            } catch (e) {
                /* class not loadable via Java.use — skip */
            }
        },
        onComplete: function () {
            console.log("[*] Done. Matched " + count + " classes. " +
                "Tune CLASS_FILTERS to narrow/expand.");
        }
    });
});