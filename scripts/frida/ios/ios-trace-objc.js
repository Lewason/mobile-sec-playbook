/*
 * Trace Objective-C method calls at runtime.
 *
 * Logs every invocation of a class/prefix of interest, with arguments and
 * return values. Great for mapping auth, crypto, and network flows in
 * ObjC/Swift apps.
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/ios/ios-trace-objc.js --no-pause
 *
 * Configure:
 *   CLASS_FILTER  — "TargetAuthManager" or a prefix like "PIN" (case-insensitive)
 *   METHOD_FILTER — regex on method names
 *   MAX_ARGS      — how many args to log
 */

var CLASS_FILTER = "auth";   // <-- prefix substring to match
var METHOD_FILTER = /(validate|login|check|token|password|encrypt|decrypt|secret|verify|isValid)/i;
var MAX_ARGS = 6;

function wrap(self, sel, filter) {
    var klass = ObjC.Object(self).$className;
    var method = sel.toString();

    if (method.indexOf(":") === -1) return; // we only hook message sends

    var fn = ObjC.classes[klass][method];
    if (!fn || fn.implementation !== undefined) return;

    fn.implementation = function () {
        var args = [];
        for (var i = 2; i < arguments.length && i < MAX_ARGS + 2; i++) {
            var a = arguments[i];
            try {
                args.push(ObjC.Object(a).toString());
            } catch (e) {
                args.push("" + a);
            }
        }
        console.log("[objc] " + klass + " " + method + "(" + args.join(", ") + ")");

        var ret = fn.implementation.apply(this, arguments);
        try {
            var rs = ret === undefined ? "" : (ObjC.Object(ret) ? ObjC.Object(ret).toString() : "" + ret);
            console.log("[objc]   -> " + method + " = " + rs);
        } catch (e) { /* ignore */ }
        return ret;
    };
    console.log("[*] Hooked " + klass + " " + method);
}

ObjC.enumerateLoadedClasses({
    onMatch: function (klass) {
        var name = klass.toString();
        if (name.toLowerCase().indexOf(CLASS_FILTER.toLowerCase()) === -1) return;
        if (!ObjC.classes[name]) return;

        try {
            var methods = ObjC.classes[name].$ownMethods;
            methods.forEach(function (m) {
                if (METHOD_FILTER.test(m)) {
                    wrap(name, m, CLASS_FILTER);
                }
            });
        } catch (e) { /* ignore non-ObjC classes */ }
    },
    onComplete: function () {
        console.log("[*] ObjC tracing complete — filter: " + CLASS_FILTER);
    }
});