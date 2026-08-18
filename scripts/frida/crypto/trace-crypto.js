/*
 * Trace cryptographic operations at runtime.
 *
 * Hooks:
 *  - javax.crypto.Cipher   (doFinal, init — logs algorithm, mode, key)
 *  - javax.crypto.Mac      (doFinal)
 *  - java.security.MessageDigest (update/digest — flags weak algorithms)
 *  - javax.crypto.spec.SecretKeySpec (reveals raw key bytes)
 *  - java.security.SecureRandom / java.util.Random (insecure PRNG?)
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/crypto/trace-crypto.js --no-pause
 */

var WEAK_ALGORITHMS = /(MD5|SHA-?1|DES|RC4|ECB|PKCS1|RSA\/(NONE|ECB))$/i;

Java.perform(function () {
    "use strict";

    function hex(bytes) {
        var out = "";
        for (var i = 0; i < bytes.length && i < 64; i++) {
            out += ("0" + (bytes[i] & 0xff).toString(16)).slice(-2);
        }
        return bytes.length > 64 ? out + "..." : out;
    }

    // --- Cipher ---
    var Cipher = Java.use("javax.crypto.Cipher");
    Cipher.getInstance.overload("java.lang.String").implementation = function (algo) {
        if (WEAK_ALGORITHMS.test(algo)) {
            console.log("[crypto] WEAK algorithm requested: " + algo);
        } else {
            console.log("[crypto] Cipher.getInstance: " + algo);
        }
        return this.getInstance(algo);
    };

    Cipher.init.overload("int", "java.security.Key").implementation = function (opmode, key) {
        var algo = key.getAlgorithm ? key.getAlgorithm() : "?";
        var format = key.getFormat ? key.getFormat() : "?";
        if (format === "RAW") {
            var enc = key.getEncoded();
            if (enc) console.log("[crypto] Cipher.init key (RAW) " + algo + ": " + hex(enc));
        } else {
            console.log("[crypto] Cipher.init key: " + algo + " (" + format + ")");
        }
        return this.init(opmode, key);
    };

    Cipher.doFinal.overload("[B").implementation = function (input) {
        console.log("[crypto] Cipher.doFinal in : " + hex(input));
        var out = this.doFinal(input);
        console.log("[crypto] Cipher.doFinal out: " + hex(out));
        return out;
    };

    // --- MAC ---
    var Mac = Java.use("javax.crypto.Mac");
    Mac.doFinal.overload("[B").implementation = function (input) {
        console.log("[crypto] Mac.doFinal in : " + hex(input));
        var out = this.doFinal(input);
        console.log("[crypto] Mac.doFinal out: " + hex(out));
        return out;
    };

    // --- MessageDigest ---
    var MessageDigest = Java.use("java.security.MessageDigest");
    MessageDigest.getInstance.overload("java.lang.String").implementation = function (algo) {
        if (WEAK_ALGORITHMS.test(algo)) {
            console.log("[crypto] WEAK digest used: " + algo);
        }
        return this.getInstance(algo);
    };

    // --- SecretKeySpec (raw keys) ---
    var SecretKeySpec = Java.use("javax.crypto.spec.SecretKeySpec");
    SecretKeySpec.$init.overload("[B", "java.lang.String").implementation = function (keyBytes, algo) {
        console.log("[crypto] SecretKeySpec(" + algo + "): " + hex(keyBytes));
        return this.$init(keyBytes, algo);
    };

    // --- Insecure PRNG ---
    var Random = Java.use("java.util.Random");
    Random.$init.overload("long").implementation = function (seed) {
        console.log("[crypto] java.util.Random seeded with FIXED seed: " + seed +
            " — predictable output!");
        return this.$init(seed);
    };
    Random.nextInt.overload("int").implementation = function (bound) {
        var v = this.nextInt(bound);
        if (bound <= 1000000) {
            console.log("[crypto] java.util.Random.nextInt(" + bound + ") = " + v +
                " — insecure if used for security");
        }
        return v;
    };

    console.log("[*] Crypto tracing active");
});