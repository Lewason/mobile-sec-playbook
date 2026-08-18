/*
 * Generic Java method hooking template with argument + return logging.
 *
 * Purpose: a starting point for hooking any app method. Edit TARGET_CLASS
 * and TARGET_METHOD, or use the helper below to hook several methods at once.
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/hooks/hook-methods.js --no-pause
 */

var TARGET_CLASS = "com.target.app.AuthManager";
var TARGET_METHODS = ["validateToken", "isAdmin", "login"];

function describeArg(arg) {
    if (arg === null) return "null";
    var s = "" + arg;
    return s.length > 120 ? s.substring(0, 120) + "..." : s;
}

Java.perform(function () {
    "use strict";

    var target;
    try {
        target = Java.use(TARGET_CLASS);
    } catch (e) {
        console.log("[-] Class not found: " + TARGET_CLASS + " (" + e + ")");
        return;
    }

    TARGET_METHODS.forEach(function (methodName) {
        var overloads = target[methodName];
        if (!overloads) {
            console.log("[-] Method not found: " + methodName);
            return;
        }
        overloads.overloads.forEach(function (overload) {
            overload.implementation = function () {
                var args = Array.prototype.slice.call(arguments).map(describeArg);
                console.log("[hook] " + TARGET_CLASS + "." + methodName +
                    "(" + args.join(", ") + ")");

                var ret = this[methodName].apply(this, arguments);
                console.log("[hook] -> " + methodName + " returned: " + describeArg(ret));
                return ret;
            };
        });
        console.log("[*] Hooked " + methodName + " (" + overloads.overloads.length + " overload(s))");
    });

    console.log("[*] Hooks installed for " + TARGET_CLASS);
});