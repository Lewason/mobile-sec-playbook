/*
 * Universal SSL/TLS pinning bypass for Android.
 *
 * Strategy:
 *  1. Neutralize OkHttp's CertificatePinner (the most common library).
 *  2. Provide a universal X509TrustManager that accepts all chains so any
 *     TLS stack that trusts the system trust manager is also bypassed.
 *  3. Null out the HostnameVerifier so hostname checks never block.
 *
 * Usage:
 *   frida -U -f com.target.app -l scripts/frida/ssl-pinning/bypass-ssl-pinning.js --no-pause
 *
 * Note: Some apps harden against this (runtime self-check of the trust
 * manager). For those, chain with hooking of SSLContext.init /
 * OkHttpClient.Builder.sslSocketFactory instead.
 */

Java.perform(function () {
    "use strict";

    // --- 1. OkHttp CertificatePinner ---
    try {
        var CertificatePinner = Java.use("okhttp3.CertificatePinner");
        CertificatePinner.check.overload("java.lang.String", "java.util.List")
            .implementation = function (hostname, peerCerts) {
            console.log("[pinning] Bypassing OkHttp pin for: " + hostname);
        };
        console.log("[*] okhttp3.CertificatePinner hooked");
    } catch (e) {
        console.log("[-] okhttp3 not present: " + e);
    }

    // --- 2. Universal trust manager (returns without verifying) ---
    var X509TrustManager = Java.registerClass({
        name: "com.example.UniversalTrustManager",
        implements: [Java.use("javax.net.ssl.X509TrustManager")],
        methods: {
            checkClientTrusted: function (chain, authType) {},
            checkServerTrusted: function (chain, authType) {},
            getAcceptedIssuers: function () {
                return [];
            }
        }
    });

    var TrustManagerImpl = Java.use("com.android.org.conscrypt.TrustManagerImpl");
    var ArrayList = Java.use("java.util.ArrayList");
    var SSLContext = Java.use("javax.net.ssl.SSLContext");
    var KeyStore = Java.use("java.security.KeyStore");

    var trustManagerArray = Java.array(
        "javax.net.ssl.X509TrustManager",
        [X509TrustManager.$new()]
    );

    var X509TrustManagerInterface = Java.use("javax.net.ssl.X509TrustManager");

    TrustManagerImpl.checkTrustedRecursive.implementation = function (
        chain, authType, host, clientAuth, trustAnchorIndex, state, untrustedChain, trustAnchorChain
    ) {
        console.log("[pinning] TrustManagerImpl.checkTrustedRecursive -> accepted all: " + host);
        return new ArrayList();
    };

    SSLContext.init.implementation = function (keyManager, trustManager, secureRandom) {
        console.log("[pinning] SSLContext.init -> replacing trust managers");
        this.init(keyManager, trustManagerArray, secureRandom);
    };

    console.log("[*] Universal trust manager installed");

    // --- 3. HostnameVerifier ---
    var HostnameVerifier = Java.use("javax.net.ssl.HostnameVerifier");
    var VerifierClass = Java.registerClass({
        name: "com.example.TrustAllVerifier",
        implements: [HostnameVerifier],
        methods: {
            verify: function (hostname, session) {
                console.log("[pinning] HostnameVerifier accepted: " + hostname);
                return true;
            }
        }
    });

    var HttpsURLConnection = Java.use("javax.net.ssl.HttpsURLConnection");
    HttpsURLConnection.setDefaultHostnameVerifier(VerifierClass.$new());

    console.log("[*] HostnameVerifier neutralized");
    console.log("[*] SSL pinning bypass ready — traffic should now be interceptable");
});