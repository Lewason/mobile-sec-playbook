# Network Analysis Checklist

Intercept and analyze all communication between the app and its backend.
Use alongside [docs/methodology.md §4](../docs/methodology.md#phase-4-network-analysis).

- [ ] = done  ·  ⚠ = finding (log it)  ·  ☐ = not applicable / skipped

---

## 1. Setup

- [ ] Configure device proxy (Burp / mitmproxy) to test machine
- [ ] Install proxy CA certificate on device
- [ ] Confirm interception works (traffic visible in proxy)
- [ ] If cert pinning blocks interception — bypass (Frida/Objection) and verify
- [ ] Document proxy + CA setup for reproducibility

## 2. Transport security

- [ ] All traffic over TLS? No cleartext HTTP?
- [ ] Any HTTP fallbacks / downgrade paths?
- [ ] TLS version minimum adequate (no SSLv3/TLS1.0)
- [ ] Forward secrecy enabled; no weak ciphers
- [ ] Certificate validation strict (no self-signed acceptance)
- [ ] Pinning present where sensitive (auth, payment)

## 3. Authentication

- [ ] How are sessions created? (login flow, token issuance)
- [ ] Tokens securely generated? (randomness, length)
- [ ] Token expiry enforced; refresh token rotation
- [ ] Tokens invalidated on logout / password change
- [ ] No session fixation / predictable tokens
- [ ] Biometric flows: crypto backing the prompt is sound

## 4. Authorization

- [ ] IDOR: swap IDs in requests — can you access others' data?
- [ ] Privilege escalation: modify role/permission fields
- [ ] Server-side enforcement (not just hidden UI)
- [ ] Admin/privileged endpoints require strong auth
- [ ] Rate limiting on sensitive operations

## 5. API security

- [ ] Every endpoint authenticated (no unauthenticated sensitive calls)
- [ ] Input validated server-side (injection, mass assignment)
- [ ] Error messages don't leak internals
- [ ] Method/verb tampering (GET→POST, etc.)
- [ ] Unnecessary endpoints exposed (staging, debug)

## 6. Data exposure

- [ ] API returns only fields the client needs (no excessive data)
- [ ] No PII/tokens in URL query strings
- [ ] Sensitive data not logged server-side or client-side
- [ ] Response bodies sanitized (no passwords/keys echoed)

## 7. App-layer logic

- [ ] Business logic flaws: coupon abuse, currency tampering, replay
- [ ] Request tampering changes state unexpectedly
- [ ] Race conditions on state-changing operations

---

## Recording for reporting

For every finding, save:
- [ ] Request/response pair (Burp: `Save items`)
- [ ] Screenshot with timestamp + context
- [ ] Reproduction steps
- [ ] CVSS assessment