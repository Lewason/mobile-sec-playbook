/*
 * Log + tamper with authentication checks.
 *
 * Strategy:
 *  - Log authentication method calls (token validation, PIN check, login).
 *  - Optionally force results (FORCE_ADMIN, FORCE_SUCCESS) to test
 *    client-side-only access control.
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/auth/hook-auth.js --no-pause
 *
 * Edit AUTH_CLASSES to match the target. To test "is the auth decision
 * client-side?", set FORCE_SUCCESS = true and FORCE_ADMIN = true and watch
 * whether protected screens become reachable — that proves a server-side
 * access-control gap worth exploiting via the API directly.
 */

var AUTH_CLASSES = [
    "com.target.app.AuthManager",
    "com.target.app.SessionManager",
    "com.target.app.pin.PinVerifier",
    "com.target.app.biometric.BiometricAuth",
    "com.target.app.network.TokenProvider"
];

var BOOLEAN_RESULTS = ["isAuthenticated", "isAdmin", "validateToken", "checkPin",
    "verifyToken", "canAccess", "isValid", "authenticate", "isAuthorized"];
var FORCE_SUCCESS = false;  // set true to force all boolean auth checks true
var FORCE_ADMIN = false;    // set true to force isAdmin / canAccess / isAuthorized true

function isMethodInterested(name) {
    return BOOLEAN_RESULTS.some(function (f) { return name.toLowerCase().indexOf(f.toLowerCase()) !== -1; });
}

Java.perform(function () {
    "use strict";

    AUTH_CLASSES.forEach(function (className) {
        var target;
        try {
            target = Java.use(className);
        } catch (e) {
            console.log("[-] " + className + " not loaded (yet): " + e);
            return;
        }

        var methods = target.class.getDeclaredMethods();
        methods.forEach(function (m) {
            var name = m.getName();
            if (!isMethodInterested(name)) return;

            try {
                var overloads = target[name];
                overloads.overloads.forEach(function (overload) {
                    var retType = overload.returnType.className;
                    var returnsBoolean = retType === "boolean";

                    overload.implementation = function () {
                        var args = Array.prototype.slice.call(arguments)
                            .map(function (a) { return a === null ? "null" : "" + a; });
                        console.log("[auth] " + className + "." + name +
                            "(" + args.join(", ") + ")");

                        var ret = this[name].apply(this, arguments);
                        console.log("[auth]   -> " + name + " = " + ret);

                        if (returnsBoolean) {
                            if (FORCE_ADMIN && /(isAdmin|canAccess|isAuthorized)/i.test(name)) {
                                console.log("[auth]   FORCING " + name + " -> true");
                                return true;
                            }
                            if (FORCE_SUCCESS && !ret) {
                                console.log("[auth]   FORCING " + name + " -> true");
                                return true;
                            }
                        }
                        return ret;
                    };
                });
            } catch (e) {
                console.log("[!] Could not hook " + name + ": " + e);
            }
        });
        console.log("[*] Auth hooks installed for " + className);
    });
});