/*
 * Enumerate and dump iOS Keychain items.
 *
 * Uses SecItemCopyMatching to fetch all keychain entries. Reports the
 * accessibility class of each item — key signal for M9 (insecure data
 * storage) / weak Keychain usage.
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/ios/ios-dump-keychain.js --no-pause
 *
 * Needs the app to run with its own keychain access groups (normal app run
 * is fine on a jailbroken device with frida; on stock devices you may need
 * entitlements).
 */

ObjC.schedule(ObjC.mainQueue, function () {
    "use strict";

    var Security = new NativeFunction(
        Module.findExportByName("Security", "SecItemCopyMatching"),
        "int", ["pointer", "pointer"]
    );
    var SecItemDelete = new NativeFunction(
        Module.findExportByName("Security", "SecItemDelete"),
        "int", ["pointer"]
    );

    var NSMutableDictionary = ObjC.classes.NSMutableDictionary;
    var NSDictionary = ObjC.classes.NSDictionary;
    var kSecClass = ObjC.classes.NSString.stringWithString_("class");
    var kSecMatchLimitAll = ObjC.classes.NSString.stringWithString_("m_Limit");
    var kSecReturnAttributes = ObjC.classes.NSString.stringWithString_("r_Attrs");
    var kSecReturnData = ObjC.classes.NSString.stringWithString_("r_Data");

    var query = NSMutableDictionary.dictionary();
    query.setObject_forKey_(kSecClass, ObjC.classes.NSString.stringWithString_("genp"));
    query.setObject_forKey_(kSecMatchLimitAll, ObjC.classes.NSString.stringWithString_("m_Limit"));
    query.setObject_forKey_(ObjC.classes.NSNumber.numberWithBool_(true), kSecReturnAttributes);
    query.setObject_forKey_(ObjC.classes.NSNumber.numberWithBool_(true), kSecReturnData);

    var out = Memory.alloc(Process.pointerSize);
    var err = Security(query.handle, out);

    if (err !== 0) {
        console.log("[keychain] SecItemCopyMatching failed with OSStatus " + err);
        return;
    }

    var items = new ObjC.Object(Memory.readPointer(out));
    var count = items.count();
    console.log("[keychain] " + count + " generic-password items");

    for (var i = 0; i < count; i++) {
        var item = items.objectAtIndex_(i);
        var acc = item.objectForKey_(ObjC.classes.NSString.stringWithString_("acct")) || "?";
        var svc = item.objectForKey_(ObjC.classes.NSString.stringWithString_("svce")) || "?";
        var data = item.objectForKey_(ObjC.classes.NSString.stringWithString_("v_Data")) || "";
        var access = item.objectForKey_(ObjC.classes.NSString.stringWithString_("agrp")) || "?";

        console.log("----------------------------------------");
        console.log("[keychain] service : " + svc);
        console.log("[keychain] account : " + acc);
        console.log("[keychain] group   : " + access);
        if (data.isKindOfClass_(ObjC.classes.NSData)) {
            var s = ObjC.classes.NSString.alloc().initWithData_encoding_(data, 4).toString();
            console.log("[keychain] data    : " + s);
        } else {
            console.log("[keychain] data    : " + data);
        }
    }

    console.log("[*] Keychain dump complete — review accessibility classes " +
        "(kSecAttrAccessibleAlways is a finding; should be WhenPasscodeSetThisDeviceOnly)");
});