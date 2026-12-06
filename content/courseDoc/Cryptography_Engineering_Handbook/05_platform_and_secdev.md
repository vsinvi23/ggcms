# Section 5 — Platform-Specific Cryptographic Engineering & Secure Development Practices

> **Scope.** Sections 1-4 covered foundations, primitives, PKI, and TLS. Section 5 is where the abstractions meet
> a real platform: a browser tab, a phone, a deeply-embedded MCU, an OAuth authorization server, a CI runner.
> Every platform reshapes the threat model — a browser cannot keep a secret in the same way a TPM can, an MCU
> cannot run RSA-4096 at line rate, an OAuth client cannot assume the user-agent is honest. This section is the
> longest in the handbook because it is the most operational. It is split into **Part A — Platform-Specific
> Cryptography** (web, JWT/JOSE, OAuth, mobile, IoT) and **Part B — Secure Development Practices** (SDLC, secret
> management, key rotation, storage, logging, testing, SAST, dependencies, anti-patterns, review checklists,
> CI/CD signing).

---

## Table of Contents

**Part A — Platform-Specific Cryptography**

- A1. Web & Browsers — TLS, cookies, CSRF, CORS, SRI, CSP, WebCrypto, WebAuthn / FIDO2 / Passkeys
- A2. JWT / JOSE — JWS, JWE, algorithm pitfalls, JWKS rotation, claims, DPoP, mTLS-bound
- A3. OAuth 2.0 / OIDC — flows, PKCE, sender-constrained tokens, PAR, RAR, ID Token validation
- A4. Mobile Security — Android Keystore, iOS Keychain / Secure Enclave, pinning, attestation, biometrics
- A5. IoT / Embedded — secure boot, hardware roots, IDevID, BRSKI, SUIT firmware, DTLS 1.3, OSCORE

**Part B — Secure Development Practices**

- B1. Secure SDLC for Cryptography — threat modeling, misuse cases, design review checklist
- B2. Secret Management — Vault, cloud SM, K8s, CI OIDC, rotation
- B3. Key Rotation — versioned keys, envelope rotation, DB column rotation
- B4. Secure Storage Patterns — field-level encryption, tokenization, backups, log scrubbing
- B5. Logging Restrictions — what never to log, redaction patterns, audit vs operational
- B6. Cryptographic Testing — KATs, property-based, fuzzing, differential
- B7. Static Analysis & SAST — CodeQL, Semgrep, gosec, find-sec-bugs, MobSF, custom rules
- B8. Dependency Risk — SBOM, scanners, signature verification, reproducible builds
- B9. Anti-patterns Cookbook — 10 vulnerable→fixed pairs in Go and Java
- B10. Crypto Code Review Checklist — 40+ items
- B11. Crypto in CI/CD — cosign, sigstore, in-toto, SLSA, policy-as-code

**Closing**

- Crypto Code Review Checklist (40+ items)
- Threat-Modeling Quick Hits

---

# PART A — PLATFORM-SPECIFIC CRYPTOGRAPHY

## A1. Web & Browsers

The browser is a hostile execution environment for cryptography. The user-agent is the user's, not yours; any
secret you ship to it is one `view-source:`, one DevTools tab, or one malicious extension away from disclosure.
A pragmatic web cryptography strategy therefore concentrates on **transport** (TLS done right), **session
binding** (cookies that the browser will not betray), **origin isolation** (CORS/CSP/SRI), and **delegation of
long-term secrets** to platform authenticators (WebAuthn, passkeys) or to a backend that holds them on the
client's behalf.

### A1.1 HTTPS & HSTS

Every endpoint that handles authentication, session cookies, or user data must be HTTPS-only. Mixed-content
loads (HTTP subresources on an HTTPS page) are blocked by modern browsers for active content but not always for
images; the safe rule is "HTTPS everywhere, no exceptions, no plaintext redirects to login pages." The redirect
from `http://example.com/` to `https://example.com/` is itself attackable (sslstrip, captive portals); HSTS
fixes that.

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
```

`max-age` is in seconds (two years is the preload-list minimum). `includeSubDomains` is required for preload
and is the correct default for production: every subdomain you ever create — `api.`, `admin.`, `staging.`,
`metrics.` — inherits the protection without further action. `preload` opts you into the Chromium HSTS preload
list, which ships HSTS state in the browser binary and removes the first-visit TOFU gap. Preload is a one-way
door for the apex domain; removal requests are honored slowly. Do not preload unless every host under the
domain is HTTPS-capable.

Common HSTS mistakes: setting `max-age=0` "temporarily" then forgetting (browsers drop the pin); applying HSTS
only on the bare domain when `www.` and `api.` also exist; sending HSTS over plain HTTP (the browser ignores
it, by spec). Always issue HSTS from the HTTPS response.

### A1.2 Secure Cookies

Cookies remain the most reliable session vehicle in the browser because they participate in the same-origin
model in a way that `localStorage` does not (and are not readable by XSS-injected scripts when properly
flagged). Four attributes matter:

- **`Secure`** — only sent over HTTPS. Mandatory.
- **`HttpOnly`** — not readable by `document.cookie`; defangs XSS exfiltration of session IDs.
- **`SameSite`** — `Strict` (never sent on cross-site), `Lax` (sent on top-level GET navigations), or `None`
  (sent on all cross-site requests, requires `Secure`). Default in modern browsers is Lax.
- **`__Host-` prefix** — forces `Secure`, `Path=/`, and no `Domain` attribute; the cookie is scoped to the
  exact host. This blocks subdomain-takeover cookie injection (an attacker who controls
  `evil.example.com` cannot set a `__Host-session` cookie that would be read by `www.example.com`).

```
Set-Cookie: __Host-session=eyJraWQiOiJrLTIwMjYtMDUiLCJhbGciOiJIUzI1NiJ9...;
            Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=3600
```

`Domain=` is omitted (required for `__Host-`). For multi-subdomain SSO use `__Secure-` instead of `__Host-` and
set `Domain=.example.com`, accepting the wider blast radius.

### A1.3 Session Cookie vs JWT in Cookie vs JWT in Header

Three competing patterns dominate:

| Pattern | Pros | Cons |
|--------|------|------|
| Opaque session ID in cookie + server-side store | Easy revocation; small cookie; rotation is trivial | Sticky sessions or shared store needed |
| Signed JWT in cookie | Stateless verification; works across services | Revocation hard; cookie can be large; CSRF if used for auth |
| JWT in `Authorization: Bearer` (no cookie) | No CSRF; explicit per-request | XSS can read it; storage in JS is risky |

For browser apps the **default should be an opaque session cookie**, with JWTs reserved for service-to-service
calls. A cookie that the JS layer never touches cannot be exfiltrated by an XSS payload that reads
`document.cookie` or `localStorage`. The XSS still pivots into a CSRF (the cookie rides along on requests), but
that is mitigated by SameSite + CSRF tokens for state-changing operations.

### A1.4 CSRF Protection

`SameSite=Lax` cookies stop the majority of classical CSRF (the cookie is not sent on cross-site POSTs). It is
not a complete defence: GET-based state mutations (a sin you should not commit anyway) are still vulnerable,
and same-site subdomain takeovers can issue requests with cookies attached. Layer two more controls:

**Synchronizer token pattern.** Server emits a random per-session token in a hidden form field or response
header; client echoes it on state-changing requests; server compares constant-time.

**Double-submit cookie.** Server sets a CSRF cookie (readable by JS, *not* HttpOnly) and the SPA copies it into
an `X-CSRF-Token` header on each call. The same-origin policy prevents an attacker page from reading the
cookie value, so it cannot forge the header. The cookie should be `__Host-csrf` to avoid subdomain injection.

```go
// Go — double-submit CSRF middleware (chi-style)
func CSRF(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        if r.Method == http.MethodGet || r.Method == http.MethodHead {
            next.ServeHTTP(w, r); return
        }
        cookie, err := r.Cookie("__Host-csrf")
        if err != nil { http.Error(w, "csrf cookie missing", 403); return }
        header := r.Header.Get("X-CSRF-Token")
        if header == "" || subtle.ConstantTimeCompare([]byte(cookie.Value), []byte(header)) != 1 {
            http.Error(w, "csrf mismatch", 403); return
        }
        next.ServeHTTP(w, r)
    })
}
```

```java
// Java — Spring Security CookieCsrfTokenRepository
@Bean
SecurityFilterChain http(HttpSecurity h) throws Exception {
    h.csrf(c -> c
        .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
        .csrfTokenRequestHandler(new XorCsrfTokenRequestAttributeHandler()));
    return h.build();
}
```

Spring's `XorCsrfTokenRequestAttributeHandler` randomizes the per-request token, mitigating BREACH attacks
against the token itself.

### A1.5 CORS with Credentials

CORS is not a security control on the server — it is the browser's policy enforcement on cross-origin
*reads*. The server still receives the request; CORS only governs whether the browser hands the response to
the calling JS. For credentialed cross-origin calls:

- Server must send `Access-Control-Allow-Origin: <exact-origin>` (no wildcards with credentials).
- Server must send `Access-Control-Allow-Credentials: true`.
- Client must use `fetch(url, { credentials: 'include' })`.
- Preflight (`OPTIONS`) must allow the methods and headers in use.

Pitfalls: reflecting the `Origin` header without an allowlist (turns the whole CORS policy into "anyone");
allowing `Origin: null` (sandboxed iframes and local files can produce it); using a regex like `.*example\.com`
that matches `evilexample.com`. Always allowlist by canonical origin.

### A1.6 Subresource Integrity (SRI)

CDN-hosted scripts and stylesheets can be tampered with at the CDN. SRI lets the page assert a SHA-384 (or
-256, -512) of the expected bytes:

```html
<script src="https://cdn.example.com/lib.js"
        integrity="sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC"
        crossorigin="anonymous"></script>
```

SRI requires `crossorigin` so the CDN can opt in to CORS. Rotate SRI hashes with every library upgrade — bake
the digest into the build pipeline rather than typing it by hand.

### A1.7 Content Security Policy (CSP) — Crypto-Relevant Subset

CSP is a defence-in-depth layer for XSS. The crypto-relevant directives are `script-src`, `connect-src`, and
`form-action`. A modern strict CSP uses nonces or hashes rather than `'unsafe-inline'`:

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'nonce-r4nd0m' 'strict-dynamic';
  connect-src 'self' https://api.example.com;
  form-action 'self';
  frame-ancestors 'none';
  base-uri 'none';
  require-trusted-types-for 'script';
```

`'strict-dynamic'` lets a nonce-trusted script load further scripts without re-noncing them, which is the only
sustainable pattern for SPA bundlers. `require-trusted-types-for 'script'` forces JS to wrap sink writes in
`TrustedScript` objects, catching DOM-XSS at injection time.

### A1.8 WebCrypto API

The browser's `crypto.subtle` exposes AES-GCM, AES-CBC, AES-KW, ECDH, ECDSA, RSA-OAEP, RSA-PSS, HMAC, and HKDF
behind a Promise-based API. Keys are `CryptoKey` handles whose raw material is, by default, non-extractable.
Use it for: signing locally-stored objects, deriving keys from a passkey/HKDF chain, performing E2EE in
zero-trust apps. Do **not** use it for: storing long-term identity secrets (the browser is not the Secure
Enclave; IndexedDB-backed CryptoKey persistence is best-effort).

```js
// WebCrypto AES-GCM encrypt — non-extractable key
const key = await crypto.subtle.generateKey({name:"AES-GCM", length:256},
                                            false, ["encrypt","decrypt"]);
const iv = crypto.getRandomValues(new Uint8Array(12));
const ct = await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, new TextEncoder().encode(plain));
```

`false` ensures the key cannot be exported (`exportKey` will throw). For storage across reloads, persist the
`CryptoKey` itself in IndexedDB; the browser keeps the raw bytes opaque.

### A1.9 WebAuthn / FIDO2 / Passkeys

WebAuthn replaces passwords with public-key credentials. Each credential lives in an authenticator (platform —
Touch ID, Windows Hello, Android — or roaming — YubiKey, Titan). The browser mediates a challenge-response: at
**registration** the authenticator generates a new keypair scoped to the Relying Party ID (`rp.id`, typically
the apex domain), returns the public key plus an **attestation** statement; at **authentication** the
authenticator signs a server-supplied challenge with the credential's private key.

**Passkeys** are WebAuthn credentials that sync across the user's devices via the platform (iCloud Keychain,
Google Password Manager). They are **multi-device, discoverable, user-verifying** — the user no longer needs
to remember which device holds the credential.

**Passkeys vs security-key WebAuthn — do not conflate.** Both ride the same Relying Party API on the
backend, but the credential properties differ materially: security-key WebAuthn (a YubiKey, Titan, or other
roaming authenticator) is **single-device, non-syncable, not discoverable by default** — the RP must know
the credential ID ahead of time (passed in `allowCredentials`). Passkeys are **discoverable, multi-device,
synced** through the platform credential manager. To request passkey behavior, the RP must set
`userVerification: "required"` and `residentKey: "required"` (a.k.a. `requireResidentKey: true`) in the
registration options, and omit `allowCredentials` at authentication so the client can present any
matching discoverable credential. Workforce flows that need hardware-only attestation should keep
`residentKey: "discouraged"` and validate the attestation statement against the FIDO Metadata Service.

Key concepts:

- **`rp.id`** — the RP identifier; must be the registrable suffix of the origin (e.g., `example.com` for
  `www.example.com` and `app.example.com`).
- **`user.id`** — opaque, durable user handle (do not use email — it changes).
- **Challenge** — fresh CSPRNG bytes, at least 16; the server stores and matches on response.
- **Attestation** — `none`, `indirect`, `direct`, `enterprise`. For consumer passkeys use `none`; for high-
  assurance enterprise auth use `direct` and validate against the FIDO Metadata Service.
- **AAGUID** — 128-bit authenticator model identifier; lets you tell "YubiKey 5C NFC" from "Windows Hello".
- **COSE keys** — credential public key is CBOR-encoded COSE (RFC 8152); `alg = -7` is ES256, `-257` is RS256,
  `-8` is EdDSA.
- **User verification (UV)** — biometric or PIN check on the authenticator; required for passwordless.

```go
// Go — Relying Party with github.com/go-webauthn/webauthn
import "github.com/go-webauthn/webauthn/webauthn"

var wa, _ = webauthn.New(&webauthn.Config{
    RPDisplayName: "Example",
    RPID:          "example.com",
    RPOrigins:     []string{"https://www.example.com"},
    AuthenticatorSelection: protocol.AuthenticatorSelection{
        ResidentKey:      protocol.ResidentKeyRequirementRequired,
        UserVerification: protocol.VerificationRequired,
    },
})

func BeginRegister(w http.ResponseWriter, r *http.Request) {
    u := loadUser(r)
    opts, sess, err := wa.BeginRegistration(u)
    if err != nil { http.Error(w, err.Error(), 500); return }
    saveSession(r, sess)
    json.NewEncoder(w).Encode(opts)
}
func FinishRegister(w http.ResponseWriter, r *http.Request) {
    u := loadUser(r); sess := loadSession(r)
    cred, err := wa.FinishRegistration(u, sess, r)
    if err != nil { http.Error(w, err.Error(), 400); return }
    storeCredential(u.ID, cred)
}
```

```java
// Java — RP with com.webauthn4j:webauthn4j-core
import com.webauthn4j.WebAuthnManager;
import com.webauthn4j.data.*;
import com.webauthn4j.server.ServerProperty;

WebAuthnManager mgr = WebAuthnManager.createNonStrictWebAuthnManager();

public RegistrationData finishRegistration(byte[] attestationObj, byte[] clientDataJSON,
                                           byte[] challenge, Origin origin) {
    ServerProperty sp = new ServerProperty(origin, "example.com",
                                           new DefaultChallenge(challenge), null);
    RegistrationRequest req = new RegistrationRequest(attestationObj, clientDataJSON);
    RegistrationParameters params = new RegistrationParameters(sp, null, true, true);
    RegistrationData data = mgr.parse(req);
    mgr.validate(data, params);            // throws if invalid
    return data;                           // persist credentialId + publicKey + signCount
}
```

**Sign counter.** Each authentication response includes a monotonically increasing counter. Persist it; reject
responses whose counter does not strictly exceed the stored value (cloned authenticator detection). Passkeys
synced across devices report counter 0 and you must accept that — the spec carves out this case.

**Backup eligibility / state flags.** The `BE` flag indicates the credential *can* be backed up; `BS` whether
it *is* currently backed up. Combine with policy: a workforce app might reject `BE=true` credentials and
require hardware roaming keys; a consumer app embraces passkey sync.

### A1.10 Browser Crypto — What Not To Do

- Do not store API keys, OAuth client secrets, or long-term private keys in `localStorage` / `sessionStorage`
  / IndexedDB. They are XSS-readable.
- Do not "encrypt in JS to protect from XSS" — the XSS that reads ciphertext also reads the key.
- Do not roll your own padding, MAC, or RNG in JS. Use `crypto.subtle` and `crypto.getRandomValues`.
- Do not rely on `Math.random()` for anything security-sensitive — it is not a CSPRNG.

---

## A2. JWT / JOSE

JSON Object Signing and Encryption (JOSE) is a family of standards — JWS (signing, RFC 7515), JWE (encryption,
RFC 7516), JWK (key format, RFC 7517), JWA (algorithms, RFC 7518), JWT (claims set wrapped in JWS or JWE,
RFC 7519). The OAuth Profile for JWT access tokens is RFC 9068. The history of JOSE is the history of its
implementation bugs; every junior engineer should learn JWT's failure modes before learning its features.

### A2.1 JWS vs JWE

- **JWS** — signed (or MAC'd) claims. Anyone can read; only the holder of the signing key can forge.
- **JWE** — encrypted claims. Confidentiality from anyone but the recipient.

Most "JWT" in the wild is JWS. JWE is correct when the token carries data the resource server should see but
the client should not (or when the token holder is also the verifier — symmetric JWE for sealed cookies).

Compact serialization is the dot-separated form:

```
base64url(header) "." base64url(payload) "." base64url(signature)        # JWS
base64url(header) "." base64url(encKey) "." base64url(iv) "." base64url(ct) "." base64url(tag)  # JWE
```

### A2.2 Algorithm Choice

| `alg` | Type | Notes |
|------|------|------|
| `HS256` | HMAC-SHA-256 | Symmetric. Both signer and verifier hold the key. Internal services only. |
| `RS256` | RSASSA-PKCS1-v1_5-SHA-256 | Asymmetric. Public verifier. Ubiquitous; PKCS#1 v1.5 is OK for signatures. |
| `PS256` | RSASSA-PSS-SHA-256 | Probabilistic. Modern preference over RS256. |
| `ES256` | ECDSA P-256 SHA-256 | Compact signatures, fast. Deterministic-k recommended. |
| `EdDSA` | Ed25519 | Best modern default for new systems. |
| `none` | (none) | A bug, not an algorithm. Always reject. |

For new designs prefer **EdDSA** or **ES256**; for compatibility with existing JWKS infrastructure RS256 is
fine. PS256 if you need PKCS#11 signing devices that mandate PSS.

### A2.3 The Three Classic JWT Attacks

**1. `alg: none`.** The original JOSE compromise: many libraries, on seeing `{"alg":"none"}`, accept the
token without checking a signature. Mitigation: configure verifier with an explicit allowlist of algorithms;
never branch on the token's own header to choose the verification strategy.

**2. RS256 → HS256 confusion.** Verifier supports both. Attacker takes the server's RSA public key (it is
public!), uses it as an HMAC secret, signs `{"alg":"HS256"}`. A naive verifier that does
`verify(token, publicKey)` and lets the token pick the algorithm will accept it. Mitigation: pin the expected
`alg` per key, and never feed RSA public-key bytes into HMAC.

**3. `kid` injection.** `kid` is a hint, not trust. Attackers have used `kid: "../../../dev/null"` to coerce
file-based key lookups; `kid: "1 OR 1=1"` for SQL key stores; URL-valued `kid` to fetch attacker keys.
Mitigation: validate `kid` against an allowlist (or a known structural shape — UUID, hex, fixed length).

### A2.4 JWK and JWKS

A JWK is a JSON representation of a key:

```json
{"kty":"EC","crv":"P-256","kid":"k-2026-05",
 "x":"f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU",
 "y":"x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0",
 "use":"sig","alg":"ES256"}
```

A JWKS is `{"keys":[ ... ]}` served at a well-known URL (e.g., `/.well-known/jwks.json`). The verifier caches
the JWKS, selects the JWK whose `kid` matches the token header, and uses it. Rotation: publish the new key
alongside the old, wait until issued tokens with the old `kid` expire, then remove the old. **Never** remove a
key before its tokens expire — JWKS lookup will fail and you will outage your own users.

### A2.5 Claims Validation

Every claim must be checked deliberately. A library that "validates" the signature without enforcing claim
constraints is half a verifier.

- `iss` — issuer; must match the expected authorization server.
- `sub` — subject (user / principal). Stable, opaque.
- `aud` — audience; must include this resource server.
- `exp` — expiration; reject if `now > exp` (typically allow ±30 s skew).
- `nbf` — not-before.
- `iat` — issued-at. Use to enforce a maximum token age independent of `exp`.
- `jti` — unique token ID; record for replay defence when needed.
- `azp` — authorized party (OIDC); useful when multiple clients share an audience.

```go
// Go — go-jose v3 JWT verify with claims
import (
  "github.com/go-jose/go-jose/v3/jwt"
)
parsed, err := jwt.ParseSigned(raw)
if err != nil { return err }
if len(parsed.Headers) != 1 || parsed.Headers[0].Algorithm != "ES256" {
    return errors.New("unexpected alg")
}
jwk := jwks.LookupKeyID(parsed.Headers[0].KeyID) // allowlisted lookup
if jwk == nil { return errors.New("unknown kid") }
var claims jwt.Claims
if err := parsed.Claims(jwk.Key, &claims); err != nil { return err }
err = claims.ValidateWithLeeway(jwt.Expected{
    Issuer: "https://idp.example.com",
    Audience: jwt.Audience{"https://api.example.com"},
    Time: time.Now(),
}, 30*time.Second)
```

```java
// Java — Nimbus JOSE+JWT with remote JWKSet and claim verifier
import com.nimbusds.jose.*;
import com.nimbusds.jose.jwk.source.*;
import com.nimbusds.jose.proc.*;
import com.nimbusds.jwt.proc.*;
import com.nimbusds.jwt.JWTClaimsSet;

JWKSource<SecurityContext> src = JWKSourceBuilder
    .create(new URL("https://idp.example.com/.well-known/jwks.json"))
    .cache(10*60*1000, 30_000)
    .rateLimited(10).build();

ConfigurableJWTProcessor<SecurityContext> p = new DefaultJWTProcessor<>();
p.setJWSKeySelector(new JWSVerificationKeySelector<>(JWSAlgorithm.ES256, src));
p.setJWTClaimsSetVerifier(new DefaultJWTClaimsVerifier<>(
    new JWTClaimsSet.Builder().issuer("https://idp.example.com")
        .audience("https://api.example.com").build(),
    Set.of("sub","exp","iat")));
JWTClaimsSet claims = p.process(token, null);
```

### A2.6 Serving a JWKS — Go and Java

```go
// Go — minimal JWKS server with rotation
type KeyEntry struct{ Priv crypto.Signer; JWK json.RawMessage; KID string; NotAfter time.Time }
var keys atomic.Pointer[[]KeyEntry]

func JWKSHandler(w http.ResponseWriter, r *http.Request) {
    cur := keys.Load()
    out := struct{ Keys []json.RawMessage `json:"keys"` }{}
    for _, k := range *cur { if time.Now().Before(k.NotAfter) { out.Keys = append(out.Keys, k.JWK) } }
    w.Header().Set("Cache-Control", "public, max-age=300")
    w.Header().Set("Content-Type", "application/jwk-set+json")
    json.NewEncoder(w).Encode(out)
}
```

```java
// Java — Spring Boot endpoint serving JWKSet
@RestController
class JwksController {
    private final JWKSet jwks;     // Bean built from rotating KeyStore
    @GetMapping(path="/.well-known/jwks.json", produces="application/jwk-set+json")
    public Map<String,Object> jwks() {
        // FOOTGUN: JWKSet.toJSONObject(true) and JWK.toJSONObject(true) include PRIVATE key params
        // (d, p, q, dp, dq, qi, k). NEVER pass true on a public endpoint. Use toPublicJWKSet()
        // which returns only public parameters regardless of subsequent boolean.
        return jwks.toPublicJWKSet().toJSONObject();
    }
}
```

### A2.7 Refresh Token Rotation

Refresh tokens live longer than access tokens and must be rotated on every use:

1. Client presents refresh token `RT_n` to `/token`.
2. Server issues access token `AT_{n+1}` and a new refresh `RT_{n+1}`; marks `RT_n` used.
3. If `RT_n` is ever presented again → **token reuse detected**: revoke the entire chain, force re-auth.

Reuse detection is the only way to recover from a stolen refresh token without instrumenting every device.
Persist `(family_id, generation, used_at)` per token; matching on `family_id` lets you nuke the lineage.

### A2.8 DPoP and mTLS-Bound Tokens

A bearer JWT is, by definition, usable by anyone who steals it. **Sender-constrained** tokens bind the JWT to
a key the legitimate client holds, so a stolen token without the key is useless.

- **DPoP (RFC 9449).** Client generates an asymmetric keypair, signs a per-request DPoP proof JWT including
  the HTTP method, URL, a timestamp, and `jti`. Issued access token contains
  `cnf: { jkt: thumbprint-of-DPoP-key }`. Resource server verifies the proof matches and `jkt` matches the
  proof's key.
- **mTLS (RFC 8705).** Client presents a TLS client certificate; access token contains
  `cnf: { x5t#S256: thumbprint }`. Resource server (or its TLS terminator) sees the cert and verifies.

DPoP fits browsers and mobile (no cert plumbing); mTLS fits server-to-server and enterprise. See A3.4 for
issuance flow.

```go
// Go — DPoP proof verification (sketch)
func VerifyDPoP(proof, method, url, accessJKT string) error {
    tok, _ := jwt.ParseSigned(proof)
    var hdr struct{ Typ, Alg string; JWK json.RawMessage }
    raw, _ := json.Marshal(tok.Headers[0])
    json.Unmarshal(raw, &hdr)
    if hdr.Typ != "dpop+jwt" { return errors.New("typ") }
    var c struct{ HTM, HTU, JTI string; IAT int64 }
    if err := tok.UnsafeClaimsWithoutVerification(&c); err != nil { return err }
    if c.HTM != method || c.HTU != url { return errors.New("htm/htu") }
    if math.Abs(float64(time.Now().Unix()-c.IAT)) > 60 { return errors.New("iat skew") }
    key := parseJWK(hdr.JWK); thumb := jwkThumbprintSHA256(key)
    if thumb != accessJKT { return errors.New("jkt mismatch") }
    if err := tok.Claims(key, &c); err != nil { return err }
    return seenJTI.Insert(c.JTI, 5*time.Minute) // replay defense
}
```

```java
// Java — DPoP proof verifier (sketch with Nimbus)
SignedJWT proof = SignedJWT.parse(header("DPoP"));
JWK jwk = proof.getHeader().getJWK();
if (!"dpop+jwt".equals(proof.getHeader().getType().getType())) throw ex();
if (!proof.verify(new ECDSAVerifier(jwk.toECKey()))) throw ex();
JWTClaimsSet c = proof.getJWTClaimsSet();
if (!method.equals(c.getStringClaim("htm")) || !url.equals(c.getStringClaim("htu"))) throw ex();
if (Math.abs(Instant.now().getEpochSecond()-c.getIssueTime().getEpochSecond())>60) throw ex();
if (!jwk.computeThumbprint().toString().equals(accessJkt)) throw ex();
replayCache.add(c.getJWTID(), Duration.ofMinutes(5));
```

**DPoP-Nonce (RFC 9449 §8).** A DPoP-protected resource server SHOULD challenge the client with a
server-chosen nonce, and the client MUST include that nonce as the `nonce` claim in the next DPoP proof.
This eliminates clock-skew dependence and binds each proof to a server-issued value (defeating offline
proof pre-generation). On first request the server returns `401 Unauthorized` with `WWW-Authenticate:
DPoP error="use_dpop_nonce"` and a `DPoP-Nonce` header; the client retries including `nonce` in the JWT.

```go
// Go — issue and require DPoP-Nonce (sketch)
nonce := newOpaqueNonce()                                              // 16+ bytes from CSPRNG, time-bounded
if proofClaims.Nonce == "" || !nonceStore.ValidNow(proofClaims.Nonce) {
    w.Header().Set("DPoP-Nonce", nonce)                                // issue fresh nonce
    w.Header().Set("WWW-Authenticate", `DPoP error="use_dpop_nonce"`)
    http.Error(w, "missing/expired nonce", http.StatusUnauthorized); return
}
// Rotate nonce on every successful response so a single nonce is single-use.
w.Header().Set("DPoP-Nonce", newOpaqueNonce())
```

### A2.9 Revocation Strategies

JWTs are stateless — that is their selling point and their curse. Revocation options:

- **Short TTL + refresh rotation.** Access tokens 5-15 min; refresh on each use. Compromise window bounded.
- **Denylist of `jti` for early revocation.** Bloom filter or Redis set keyed by jti; cheap to check.
- **Token versioning per user.** Store `min_iat` per user; reject tokens with `iat < min_iat`. Logout-all-
  devices becomes incrementing one counter.
- **Introspection (RFC 7662).** Stateful at the cost of an extra RTT.

### A2.10 JWE — Brief Example

When you need confidentiality (the token contains data the resource server reads but the user must not), use
JWE direct encryption with AES-GCM:

```go
// Go — JWE with go-jose, recipient = AES-KW key
recipient := jose.Recipient{Algorithm: jose.A256KW, Key: kek}
enc, _ := jose.NewEncrypter(jose.A256GCM, recipient, nil)
ct, _ := enc.Encrypt([]byte(plaintext))
serialized, _ := ct.CompactSerialize()
```

```java
// Java — JWE with Nimbus
JWEHeader hdr = new JWEHeader(JWEAlgorithm.A256KW, EncryptionMethod.A256GCM);
JWEObject jwe = new JWEObject(hdr, new Payload(plaintext));
jwe.encrypt(new AESEncrypter(kek));
String serialized = jwe.serialize();
```

For end-to-end JWE between client and resource server use ECDH-ES (`alg=ECDH-ES+A256KW`, `enc=A256GCM`).

---

## A3. OAuth 2.0 / OpenID Connect

OAuth 2.0 (RFC 6749) is a delegation framework: a **resource owner** authorizes a **client** to obtain an
**access token** for a **resource server**, mediated by an **authorization server**. OpenID Connect (OIDC)
layers identity on top: an **ID Token** (signed JWT) about the authenticated user. The OAuth 2.0 Security
Best Current Practice (RFC 9700) is mandatory reading; this section summarizes its dictates.

### A3.1 Flows

| Flow | Use | Tokens |
|------|-----|--------|
| Authorization Code + PKCE | All clients (public and confidential) | code → AT, RT, ID |
| Client Credentials | Service-to-service | AT |
| Device Authorization (RFC 8628) | TVs, CLIs, IoT | code → AT, RT |
| CIBA | Decoupled auth (push to phone, approve) | AT, RT, ID |
| Implicit | (deprecated — do not use) | AT directly |
| Resource Owner Password Credentials | (deprecated — do not use) | AT |

**Authorization Code + PKCE is the universal flow.** Mobile, SPA, server-rendered, native — they all use this
now. The "implicit" and "ROPC" flows are removed in OAuth 2.1.

```mermaid
sequenceDiagram
    autonumber
    participant U as User Agent
    participant C as Client
    participant AS as Authz Server
    participant RS as Resource Server
    C->>C: code_verifier = CSPRNG(32B); challenge = SHA-256(verifier)
    U->>AS: GET /authorize?response_type=code&code_challenge=...&method=S256
    AS->>U: Login + consent
    U->>C: redirect with code
    C->>AS: POST /token (code, code_verifier, client_id[, client_secret])
    AS->>AS: verify SHA-256(verifier) == challenge
    AS-->>C: access_token, refresh_token, id_token
    C->>RS: GET /api with Authorization: Bearer <AT>
    RS-->>C: 200
```

### A3.2 PKCE (RFC 7636)

PKCE (Proof Key for Code Exchange) defends against authorization code interception. Public clients (mobile,
SPA) cannot keep a `client_secret`, so the authorization code is the only secret in the chain; an attacker
who intercepts the redirect can otherwise redeem it.

- `code_verifier` — random 43-128 char string (high entropy).
- `code_challenge` — `BASE64URL(SHA-256(verifier))`.
- `code_challenge_method` — must be `S256`. Never accept `plain`.

The authorization server stores `(code → challenge)`. On `/token` redemption the client sends `verifier`; the
server recomputes `SHA-256(verifier)` and constant-time-compares to the stored challenge.

```go
// Go — PKCE pair
v := make([]byte, 32); _, _ = rand.Read(v)
verifier := base64.RawURLEncoding.EncodeToString(v)
sum := sha256.Sum256([]byte(verifier))
challenge := base64.RawURLEncoding.EncodeToString(sum[:])
```

```java
// Java — PKCE pair
byte[] v = new byte[32]; SecureRandom.getInstanceStrong().nextBytes(v);
String verifier = Base64.getUrlEncoder().withoutPadding().encodeToString(v);
String challenge = Base64.getUrlEncoder().withoutPadding()
    .encodeToString(MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(UTF_8)));
```

### A3.3 OIDC ID Token Validation

The ID Token is a JWS-signed JWT delivered to the client. Validate per OIDC Core §3.1.3.7:

1. Verify signature against the issuer JWKS (`iss` claim → discovery doc → `jwks_uri`).
2. `iss` matches the issuer for this RP.
3. `aud` contains this RP's `client_id`; if multiple audiences, `azp` must equal `client_id`.
4. `exp` is in the future, `iat` within reasonable window.
5. If `nonce` was sent in the authorization request, it matches.
6. If `acr` was requested, it satisfies policy.
7. If `auth_time` was requested, it is recent enough.

```go
// Go — ID Token validation with coreos/go-oidc
import "github.com/coreos/go-oidc/v3/oidc"
prov, _ := oidc.NewProvider(ctx, "https://idp.example.com")
ver := prov.Verifier(&oidc.Config{ClientID: "rp-1"})
idt, err := ver.Verify(ctx, rawIDToken)
if err != nil { return err }
var claims struct{ Email string `json:"email"`; Sub, Nonce string }
_ = idt.Claims(&claims)
if claims.Nonce != expectedNonce { return errors.New("nonce") }
```

```java
// Java — Spring Security OAuth2 Resource Server with OIDC user info
@Bean
SecurityFilterChain api(HttpSecurity h) throws Exception {
    h.oauth2ResourceServer(o -> o.jwt(j -> j
        .jwkSetUri("https://idp.example.com/.well-known/jwks.json")
        .jwtAuthenticationConverter(new JwtAuthenticationConverter())));
    return h.build();
}
@Bean JwtDecoder jwtDecoder() {
    NimbusJwtDecoder d = NimbusJwtDecoder.withJwkSetUri(
        "https://idp.example.com/.well-known/jwks.json")
        .jwsAlgorithm(SignatureAlgorithm.ES256).build();
    d.setJwtValidator(JwtValidators.createDefaultWithIssuer("https://idp.example.com"));
    return d;
}
```

### A3.4 Sender-Constrained Tokens — Issuance

```mermaid
sequenceDiagram
    participant C as Client (DPoP key)
    participant AS as Authz Server
    participant RS as Resource Server
    C->>C: gen DPoP keypair
    C->>AS: POST /token + DPoP proof for /token
    AS->>AS: token.cnf.jkt = SHA-256(thumbprint(DPoP pub))
    AS-->>C: access_token (jkt-bound)
    C->>RS: GET /api + Authorization: DPoP <AT> + DPoP: <fresh proof>
    RS->>RS: verify DPoP proof; verify jkt == cnf.jkt; verify AT signature, claims
    RS-->>C: 200
```

mTLS variant: client sends client certificate during TLS handshake; AS records
`cnf.x5t#S256 = SHA-256(cert)` in the issued AT; RS verifies the presented client cert thumbprint matches.

### A3.5 PAR (RFC 9126) and RAR (RFC 9396)

**PAR — Pushed Authorization Requests.** Client POSTs the authorization request to AS over TLS, receives a
`request_uri`, then redirects the user-agent to `/authorize?request_uri=...`. Benefits: parameters integrity-
protected (not in browser history); enables long/encrypted/RAR requests; preempts request-URI tampering.

**RAR — Rich Authorization Requests.** Replace flat `scope` with structured `authorization_details`:

```json
{"authorization_details":[
 {"type":"payment_initiation","actions":["initiate"],
  "instructedAmount":{"currency":"EUR","amount":"123.50"},
  "creditorAccount":{"iban":"DE..."} }]}
```

The AS shows the user a precise consent; the resource server enforces exactly what was approved.

### A3.6 Backchannel Logout

When the OP signs the user out, it notifies each RP via a POST to the RP's `backchannel_logout_uri` with a
**Logout Token** (signed JWT with `sid` and `events`). The RP verifies the logout token (signature, `iss`,
`aud`, `iat`, no `nonce`), maps `sid` to local sessions, and terminates them.

### A3.7 Common OAuth Mistakes

- Accepting tokens whose `iss` you did not configure (token forwarding attacks).
- Not validating `aud` — token for service A used at service B.
- Trusting the `Authorization` header without verifying signature against the *expected* JWKS.
- Implementing only the happy path — no PKCE, no state, no nonce.
- Accepting redirect URIs by `startsWith` (subpath injection) instead of exact match.

---

## A4. Mobile Security

The phone is a personal computing device under the user's control, not your control. The OS vendor's
trustworthy execution environment — Android Keystore backed by TEE/StrongBox, iOS Keychain backed by the
Secure Enclave — is the foundation; pinning, attestation, and biometrics layer over it.

### A4.1 Android Keystore

`KeyGenParameterSpec` declares how a key may be used. The key material is generated *inside* the TEE or
StrongBox; the app receives a handle, never the raw bytes.

```kotlin
// Android — Keystore EC P-256 key with StrongBox preference, biometric gating
val spec = KeyGenParameterSpec.Builder("user_signing_key",
    KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY)
    .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1"))
    .setDigests(KeyProperties.DIGEST_SHA256)
    .setUserAuthenticationRequired(true)
    .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
    .setIsStrongBoxBacked(true)               // fall back to TEE if unavailable
    .setAttestationChallenge(challengeFromServer)
    .setInvalidatedByBiometricEnrollment(true) // wipe on new fingerprint enrollment
    .build()
val kpg = KeyPairGenerator.getInstance("EC", "AndroidKeyStore")
kpg.initialize(spec); val kp = kpg.generateKeyPair()
val certChain = (KeyStore.getInstance("AndroidKeyStore").apply{load(null)})
    .getCertificateChain("user_signing_key")  // contains attestation extension
```

**Key attestation.** Setting `setAttestationChallenge(...)` produces an X.509 chain rooted at Google's
attestation root, with an extension (OID 1.3.6.1.4.1.11129.2.1.17) describing the key (security level — TEE
or StrongBox — algorithm, purpose, the challenge you supplied). The backend verifies this chain to gain
cryptographic assurance that the key is hardware-backed.

### A4.2 iOS Keychain & Secure Enclave

```swift
// iOS — Secure Enclave EC key, biometric-gated
let access = SecAccessControlCreateWithFlags(nil,
    kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
    [.privateKeyUsage, .biometryCurrentSet], nil)!
let attrs: [String:Any] = [
  kSecAttrKeyType as String: kSecAttrKeyTypeECSECPrimeRandom,
  kSecAttrKeySizeInBits as String: 256,
  kSecAttrTokenID as String: kSecAttrTokenIDSecureEnclave,
  kSecPrivateKeyAttrs as String: [
    kSecAttrIsPermanent as String: true,
    kSecAttrApplicationTag as String: "com.example.signing".data(using: .utf8)!,
    kSecAttrAccessControl as String: access ]]
var err: Unmanaged<CFError>?
let pk = SecKeyCreateRandomKey(attrs as CFDictionary, &err)!
```

The Secure Enclave supports P-256 ECDSA and ECDH only; AES-GCM and HMAC must be done in app memory with keys
*derived from* an SE-held private key (e.g., ECDH static-static, then HKDF).

`.biometryCurrentSet` ensures the key is invalidated when the biometric set changes (new finger enrolled,
Face ID re-enrolled). Pair with `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` to prevent backup migration.

### A4.3 Certificate / Public Key Pinning

Pinning hardens against compromised CAs and on-path attackers with rogue certs.

- **Certificate pinning** — pin the leaf or intermediate cert by hash. Breaks when cert is rotated.
- **SPKI pinning** — pin `SHA-256(SubjectPublicKeyInfo)`. The public key survives certificate reissuance from
  the same key. **Strongly preferred.**

Always pin **at least two keys**: the current production SPKI and a **backup** SPKI held offline. RFC 7469 was
withdrawn; client-side pinning via Network Security Config (Android) or `URLSessionDelegate` (iOS) is the
practical mechanism.

```xml
<!-- Android — res/xml/network_security_config.xml -->
<network-security-config>
  <domain-config>
    <domain includeSubdomains="true">api.example.com</domain>
    <pin-set expiration="2027-01-01">
      <pin digest="SHA-256">AAA...currentSPKI=</pin>
      <pin digest="SHA-256">BBB...backupSPKI=</pin>
    </pin-set>
  </domain-config>
</network-security-config>
```

```swift
// iOS — URLSessionDelegate SPKI pin check (sketch)
func urlSession(_ s: URLSession, didReceive c: URLAuthenticationChallenge,
                completionHandler h: @escaping (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
    guard let trust = c.protectionSpace.serverTrust,
          SecTrustEvaluateWithError(trust, nil) else {
        h(.cancelAuthenticationChallenge, nil); return }
    let cert = SecTrustGetCertificateAtIndex(trust, 0)!
    let pkData = SecCertificateCopyKey(cert).flatMap { SecKeyCopyExternalRepresentation($0, nil) }! as Data
    let hash = Data(SHA256.hash(data: pkData))
    if pinnedSPKIs.contains(hash) { h(.useCredential, URLCredential(trust: trust)) }
    else { h(.cancelAuthenticationChallenge, nil) }
}
```

**Rotation.** Ship the next-generation pin in advance via app update; mark the old pin for removal one or two
releases later. Maintain an emergency unpinning kill-switch (signed remote config) to recover from a botched
rotation.

### A4.4 Network Security Config & ATS

Android Network Security Config and iOS App Transport Security force HTTPS by default and let you ban
cleartext per-domain, choose trust anchors, and disable user-installed CAs (recommended for production builds
to thwart MITM proxies on jailbroken devices).

### A4.5 Secure Local Storage

- **Android `EncryptedSharedPreferences` / `EncryptedFile`** (`androidx.security:security-crypto`) — keys
  generated in Keystore, files encrypted with AES-GCM streaming.
- **iOS Data Protection classes** — `NSFileProtectionComplete` (encrypted while device locked),
  `...CompleteUntilFirstUserAuthentication` (the iOS default), or `...None`.
- **Never** store secrets in `SharedPreferences`/`NSUserDefaults` without encryption.
- **Never** rely on "obfuscation" for client-side secrets — assume reverse engineering is trivial.

### A4.6 App Attestation

The OS-level attestation that the app talking to your backend is genuine, unmodified, running on a non-rooted
device.

- **Google Play Integrity API** (Android) — verdict JWT with `deviceIntegrity`, `appIntegrity`,
  `accountDetails`. Backend verifies the JWT against Google's JWKS.
- **Apple App Attest** (iOS) — generates a device-bound EC key in the Secure Enclave attested by Apple; the
  app then produces *assertions* (signed per-request) that the backend verifies.

**Two paths to decode a Play Integrity token.** Google Play Integrity tokens are **JWE-then-JWS** (the JWS
payload is encrypted with a Google-provisioned RSA-OAEP / A256GCM key, then the JWS is signed by Google).
You must either (a) decrypt locally with the developer-provisioned decryption JWK, then verify the JWS
signature against Google's published verification JWK; or (b) **recommended default** — offload decoding to
Google's server-side `playintegrity.googleapis.com/v1/{packageName}:decodeIntegrityToken` endpoint, which
performs both steps and returns the cleartext claims. The server-side path avoids ever holding the
decryption key in your service and is the path Google documents as the default.

```go
// Go — PATH A (recommended): server-side decode via Play Integrity API
import "google.golang.org/api/playintegrity/v1"
svc, _ := playintegrity.NewService(ctx /* with ADC for a SA with playintegrity.apps role */)
req := &playintegrity.DecodeIntegrityTokenRequest{IntegrityToken: integrityToken}
resp, err := svc.V1.DecodeIntegrityToken(packageName, req).Do()
if err != nil { return err }
tp := resp.TokenPayloadExternal
if tp.RequestDetails.Nonce != expectedNonce { return errors.New("nonce") }
if tp.AppIntegrity.AppRecognitionVerdict != "PLAY_RECOGNIZED" { return errors.New("not from Play") }
if !contains(tp.DeviceIntegrity.DeviceRecognitionVerdict, "MEETS_DEVICE_INTEGRITY") {
    return errors.New("device integrity")
}
```

```go
// Go — PATH B (local decrypt+verify): JWE -> JWS -> claims
// 1. Decrypt the outer JWE with the developer-provisioned decryption JWK (RSA-OAEP / A256GCM).
// 2. The plaintext is itself a compact JWS. Verify its signature against Google's published
//    verification JWK for the project.
// 3. Parse and validate claims.
import "github.com/go-jose/go-jose/v3"
jwe, err := jose.ParseEncrypted(integrityToken)         // outer JWE (alg=RSA-OAEP, enc=A256GCM)
if err != nil { return err }
jwsBytes, err := jwe.Decrypt(decryptionPrivateKey)      // RSA-OAEP private key from Play Console
if err != nil { return err }
jws, err := jose.ParseSigned(string(jwsBytes))
if err != nil { return err }
payload, err := jws.Verify(googleVerificationPublicKey) // ECDSA / EdDSA per Google JWKS
if err != nil { return err }
var c struct{
    RequestDetails struct{ RequestPackageName, Nonce string; TimestampMs int64 } `json:"requestDetails"`
    AppIntegrity   struct{ AppRecognitionVerdict, PackageName string }            `json:"appIntegrity"`
    DeviceIntegrity struct{ DeviceRecognitionVerdict []string }                   `json:"deviceIntegrity"`
}
if err := json.Unmarshal(payload, &c); err != nil { return err }
if c.RequestDetails.Nonce != expectedNonce { return errors.New("nonce") }
if c.AppIntegrity.AppRecognitionVerdict != "PLAY_RECOGNIZED" { return errors.New("not from Play") }
if !contains(c.DeviceIntegrity.DeviceRecognitionVerdict, "MEETS_DEVICE_INTEGRITY") {
    return errors.New("device integrity")
}
```

```java
// Java — PATH A (recommended): server-side decode via Play Integrity API
PlayIntegrity svc = new PlayIntegrity.Builder(httpTransport, jsonFactory,
        new HttpCredentialsAdapter(saCreds)).setApplicationName("rp").build();
DecodeIntegrityTokenRequest req = new DecodeIntegrityTokenRequest().setIntegrityToken(integrityToken);
DecodeIntegrityTokenResponse resp = svc.v1().decodeIntegrityToken(packageName, req).execute();
TokenPayloadExternal tp = resp.getTokenPayloadExternal();
if (!expectedNonce.equals(tp.getRequestDetails().getNonce())) throw ex();
if (!"PLAY_RECOGNIZED".equals(tp.getAppIntegrity().getAppRecognitionVerdict())) throw ex();

// Java — PATH B (local decrypt+verify): JWE then JWS with Nimbus
JWEObject jwe = JWEObject.parse(integrityToken);          // outer JWE
jwe.decrypt(new RSADecrypter(decryptionPrivateKey));      // RSA-OAEP / A256GCM
SignedJWT j = SignedJWT.parse(jwe.getPayload().toString());
if (!j.verify(new ECDSAVerifier(googleJwk.toECKey().toECPublicKey()))) throw ex();
JWTClaimsSet c = j.getJWTClaimsSet();
Map<String,Object> rd = c.getJSONObjectClaim("requestDetails");
if (!expectedNonce.equals(rd.get("nonce"))) throw ex();
Map<String,Object> ai = c.getJSONObjectClaim("appIntegrity");
if (!"PLAY_RECOGNIZED".equals(ai.get("appRecognitionVerdict"))) throw ex();
```

```go
// Go — App Attest assertion verification (sketch)
// 1. Parse CBOR attestation, extract attCert chain rooted at Apple App Attest Root CA.
// 2. Verify certificate chain to Apple root, and verify nonce extension.
// 3. Extract authData and verify aaguid is "appattestdevelop" or "appattest\x00\x00\x00\x00\x00\x00\x00".
// 4. Persist credId + public key. On each request, verify the assertion signature over
//    SHA-256(clientDataHash || authData) using the stored public key, and check counter monotonic.
```

```java
// Java — App Attest assertion verifier (sketch using BouncyCastle for CBOR/COSE)
// Identical algorithm; difference is only library plumbing. The trust anchor is
// Apple's App Attest Root CA; nonce binding ties an attestation to a server challenge.
```

### A4.7 Parsing Android Key Attestation

**Critical order of operations.** Parsing the attestation extension is meaningless unless the certificate
**chain has first been validated to Google's published hardware-attested root**. Without that step the
attacker can forge any extension content. The flow is:

1. Pin Google's hardware attestation root certificate (public PEM, published by Google; SHA-256 fingerprint
   should be hard-coded in source).
2. Verify the leaf-to-root chain with `CertPathValidator.getInstance("PKIX")` (Java) or `x509.Verify` (Go)
   using the pinned root as the only trust anchor.
3. Check revocation against Google's published revoked-key status JSON at
   `https://android.googleapis.com/attestation/status` (refreshed at least daily — cache with a TTL).
4. **Only then** parse the attestation extension and validate the challenge.
5. Require `attestationSecurityLevel == TrustedEnvironment (1)` or `StrongBox (2)` for high-security flows.
   Levels: `0 = Software`, `1 = TrustedEnvironment (TEE)`, `2 = StrongBox`.

```go
// Go — verify chain to pinned Google attestation root, check revocation, then parse extension.
var googleAttRoot = mustParsePEM(googleAttestationRootPEM)   // pinned constant in source

func verifyAndParseAttestation(chain []*x509.Certificate, expectedChallenge []byte,
                                revoked map[string]struct{}) error {
    if len(chain) == 0 { return errors.New("empty chain") }
    // 1. Chain validation against pinned Google root.
    roots := x509.NewCertPool(); roots.AddCert(googleAttRoot)
    inters := x509.NewCertPool()
    for _, c := range chain[1:] { inters.AddCert(c) }
    if _, err := chain[0].Verify(x509.VerifyOptions{
        Roots: roots, Intermediates: inters,
        KeyUsages: []x509.ExtKeyUsage{x509.ExtKeyUsageClientAuth},
    }); err != nil { return fmt.Errorf("chain: %w", err) }
    // 2. Revocation: every cert in the chain must not appear in Google's status list.
    for _, c := range chain {
        if _, bad := revoked[hex.EncodeToString(c.SerialNumber.Bytes())]; bad {
            return errors.New("cert revoked per android.googleapis.com/attestation/status")
        }
    }
    // 3. Parse extension on the leaf only after chain trust is established.
    for _, ext := range chain[0].Extensions {
        if ext.Id.String() != "1.3.6.1.4.1.11129.2.1.17" { continue }
        var ka struct{
            AttestVersion int; AttestSecurityLevel asn1.Enumerated
            KeymasterVersion int; KeymasterSecurityLevel asn1.Enumerated
            AttestationChallenge []byte; UniqueId []byte
            SoftwareEnforced, TeeEnforced asn1.RawValue
        }
        if _, err := asn1.Unmarshal(ext.Value, &ka); err != nil { return err }
        if !bytes.Equal(ka.AttestationChallenge, expectedChallenge) { return errors.New("challenge") }
        // Levels: 0=Software (reject), 1=TrustedEnvironment (TEE), 2=StrongBox.
        if ka.AttestSecurityLevel < 1 { return errors.New("software-only key") }
        // For high-security flows, require StrongBox: if ka.AttestSecurityLevel < 2 { return ... }
        return nil
    }
    return errors.New("no attestation extension on leaf")
}
```

```java
// Java — chain validation to pinned Google root, revocation check, then extension parse
static final X509Certificate GOOGLE_ATT_ROOT = loadPemResource("google-att-root.pem");

public void verifyAndParse(List<X509Certificate> chain, byte[] expectedChallenge,
                            Set<BigInteger> revokedSerials) throws Exception {
    // 1. Chain validation: only the pinned Google root is trusted.
    Set<TrustAnchor> trust = Set.of(new TrustAnchor(GOOGLE_ATT_ROOT, null));
    PKIXParameters pp = new PKIXParameters(trust);
    pp.setRevocationEnabled(false);   // Google publishes its own status JSON, not CRL/OCSP
    CertPath cp = CertificateFactory.getInstance("X.509").generateCertPath(chain);
    CertPathValidator.getInstance("PKIX").validate(cp, pp);
    // 2. Revocation: cross-check every serial against the cached android.googleapis.com/attestation/status list.
    for (X509Certificate c : chain) {
        if (revokedSerials.contains(c.getSerialNumber()))
            throw new SecurityException("cert revoked per Google attestation status list");
    }
    // 3. Extension parse on the leaf, after chain is trusted.
    X509Certificate leaf = chain.get(0);
    byte[] extDer = leaf.getExtensionValue("1.3.6.1.4.1.11129.2.1.17");
    if (extDer == null) throw new SecurityException("no attestation extension");
    ASN1OctetString ext = ASN1OctetString.getInstance(extDer);
    ASN1Sequence seq = (ASN1Sequence) ASN1Primitive.fromByteArray(ext.getOctets());
    int attestSecurityLevel = ASN1Enumerated.getInstance(seq.getObjectAt(1)).getValue().intValue();
    byte[] challenge = ASN1OctetString.getInstance(seq.getObjectAt(4)).getOctets();
    if (!Arrays.equals(challenge, expectedChallenge)) throw new SecurityException("challenge");
    // 0=Software, 1=TrustedEnvironment (TEE), 2=StrongBox.
    if (attestSecurityLevel < 1) throw new SecurityException("software-only");
    // For high-security flows (banking, signing): require attestSecurityLevel == 2 (StrongBox).
}
```

### A4.8 BiometricPrompt with CryptoObject

Binding a Keystore operation to a fresh biometric step makes "yes the user is here, yes the user wants this"
a single ceremony enforced by the OS:

```kotlin
val sig = Signature.getInstance("SHA256withECDSA").apply {
    initSign((ks.getEntry("user_signing_key", null) as KeyStore.PrivateKeyEntry).privateKey)
}
val prompt = BiometricPrompt(activity, mainExec, object: BiometricPrompt.AuthenticationCallback() {
    override fun onAuthenticationSucceeded(r: BiometricPrompt.AuthenticationResult) {
        val s = r.cryptoObject!!.signature!!
        s.update(challenge); val sigBytes = s.sign()
        sendToServer(sigBytes)
    }
})
prompt.authenticate(BiometricPrompt.PromptInfo.Builder()
    .setTitle("Authorize transfer")
    .setAllowedAuthenticators(BIOMETRIC_STRONG).build(),
    BiometricPrompt.CryptoObject(sig))
```

### A4.9 Mobile — Diagram: Attestation Chain

```mermaid
flowchart LR
  App[App] -->|generate key + challenge| KS[Keystore / Secure Enclave]
  KS --> Chain[Attestation cert chain<br/>Leaf -> Vendor intermediates -> Vendor Root]
  Chain --> Backend[Backend Verifier]
  Backend --> Trust[Pinned Vendor Root CA<br/>+ revocation status JSON]
  Backend -->|verifies| Claims[Challenge, AAGUID,<br/>security level, OS version]
  Claims --> Issue[Issue session / bind to user]
```

### A4.10 Jailbreak / Root Detection — Limits

Detection is best-effort cat-and-mouse: a root user can hook your detection. Treat it as a **risk signal**,
not an authorization decision. Combine with attestation, server-side anomaly detection, and risk-based
step-up.

---

## A5. IoT / Embedded

Embedded crypto is shaped by physical access (the attacker can desolder), constrained resources (KB of RAM,
MHz CPUs, mAh batteries), and decade-long lifecycles. The defensive playbook: hardware roots of trust,
signed firmware with anti-rollback, device identity certificates issued at manufacturing, AEAD over
low-overhead transports, and a remote attestation channel for the rare exceptions.

### A5.1 Secure Boot Chain

A typical chain:

```
ROM bootloader (mask ROM, immutable) -> verifies signature of stage-1 bootloader
   -> stage-1 verifies signature of stage-2 (OS / firmware)
      -> stage-2 verifies signed app image
         -> app runs
```

Each stage's verifying key is fused (eFuse / OTP) or stored in the previous, immutable stage. A single
mutable link breaks the chain. Anti-rollback counters in eFuse prevent downgrading to a previously-signed
vulnerable version.

### A5.2 Hardware Roots of Trust

| Element | Use | Notes |
|--------|-----|-------|
| **TPM 2.0** | PC-class devices, edge gateways | Standardized, PCR-based attestation |
| **ATECC608B** | Tiny MCUs ($1 BOM) | ECC P-256, AES, HMAC; I2C |
| **NXP SE050** | Industrial IoT | Curve25519, NIST P curves, RSA |
| **ARM PSA Crypto / TF-M** | Cortex-M trusted firmware | Software TEE on Armv8-M |
| **Renesas RA SCE / STSAFE** | MCU-integrated | Vendor-specific APIs |

PSA Certified profiles (Level 1/2/3) provide a common assurance language; align procurement against PSA Level
2 minimum for shipped consumer devices.

### A5.3 Device Identity — IDevID and LDevID (IEEE 802.1AR)

- **IDevID (Initial Device Identifier).** Manufacturer-issued, lifetime-immutable cert in the device's
  hardware root. Identifies the device to its first network.
- **LDevID (Locally significant DevID).** Site-issued operational cert, rotated normally.

The IDevID is the bootstrap token: BRSKI uses it to authenticate the device to the local domain CA, which
then issues an LDevID. Subsequent operational authentication uses the LDevID; the IDevID returns only on
re-enrollment.

### A5.4 BRSKI (RFC 8995)

Bootstrapping Remote Secure Key Infrastructure: zero-touch onboarding of devices into a domain.

```mermaid
sequenceDiagram
    participant Dev as Pledge (Device)
    participant Reg as Local Registrar
    participant MASA as Manufacturer MASA
    participant CA as Domain CA
    Dev->>Reg: TLS w/ IDevID; voucher request signed by IDevID
    Reg->>MASA: voucher-request (proof of ownership)
    MASA->>MASA: validate; sign voucher binding device to Reg
    MASA-->>Reg: voucher
    Reg-->>Dev: voucher (Reg's TLS trust anchor)
    Dev->>Dev: pin Reg as trusted
    Dev->>Reg: EST-style /simpleenroll with CSR signed by IDevID
    Reg->>CA: issue LDevID
    CA-->>Reg: LDevID
    Reg-->>Dev: LDevID + chain
```

The voucher mechanism cryptographically pairs an unbox-event device with the buyer's domain via the
manufacturer as honest broker. This solves the "shipped device meets unknown network" trust problem without
manual provisioning.

### A5.5 EST-coaps and Constrained Enrollment

EST (RFC 7030) over CoAPS (DTLS) lets MCU pledges enroll without an HTTP/TLS stack. CSR uses ECDSA P-256;
response is the cert chain in `application/pkcs7-mime`. Resource constrained variants (`CoAP` instead of
HTTP, CBOR-encoded CSR via RFC 9148) shave kilobytes off code size.

### A5.6 Firmware Signing — Ed25519 and SUIT (RFC 9019)

Ed25519 is the right default: small public keys (32 B), small signatures (64 B), no entropy at signing time
(deterministic, RFC 8032), constant-time, batch verification possible.

**SUIT** (Software Updates for the Internet of Things, RFC 9019 + 9124) defines a CBOR manifest with the
image hashes, target devices, dependencies, and a COSE_Sign envelope. Devices verify the SUIT manifest's
signature against a pinned key, then verify each image's SHA-256 against the manifest before flashing.

```
SUIT envelope (CBOR):
  authentication-wrapper: COSE_Sign1 over digest of manifest
  manifest:
    suit-manifest-version: 1
    suit-manifest-sequence-number: 42       <- anti-rollback
    suit-common:
      suit-components: [["MCUBOOT", "primary"]]
    suit-install:
      suit-directive-set-component-index: 0
      suit-directive-set-parameters:
        suit-parameter-image-digest: <sha256>
        suit-parameter-image-size: 1048576
        suit-parameter-uri: "coaps://updates.example.com/v1/0/img.bin"
      suit-directive-fetch
      suit-condition-image-match
```

### A5.7 Anti-Rollback and A/B Partitions

- **Monotonic counter** in eFuse / RPMB; bootloader rejects images whose sequence number is less than the
  counter, and on successful boot bumps the counter to image's value.
- **A/B partitions** — primary and secondary image slots. Update writes to inactive slot; bootloader marks it
  "trial"; one successful boot promotes it; failure reverts.
- **Confirm step** — application must commit the new image after a self-test (e.g., "talk to backend
  successfully"). Brick recovery is critical when devices are physically inaccessible.

### A5.8 Resource-Constrained Crypto Choices

| Need | Choice |
|------|--------|
| AEAD | AES-128-GCM (with HW accel) or ChaCha20-Poly1305 (no accel) or AES-128-CCM (legacy DTLS) |
| Key agreement | X25519 |
| Signatures | Ed25519 (firmware), ECDSA P-256 (EST/BRSKI interop) |
| Hash | SHA-256 (universal) or SHA-3/SHAKE256 if SHA-3 HW present |
| KDF | HKDF-SHA-256 |
| RNG | TRNG on-die; CSPRNG seeded from TRNG (ChaCha20-DRBG) |
| TLS | DTLS 1.3 (RFC 9147) for UDP transports |
| Object security | OSCORE (RFC 8613) end-to-end through proxies |

### A5.9 mbedTLS, wolfSSL, BearSSL

- **mbedTLS** — Apache-2.0, modular, widely audited, PSA Crypto API. Default for new projects.
- **wolfSSL** — commercial; strong FIPS story; smallest footprint with `--enable-lowresource`.
- **BearSSL** — constant-time-by-construction, single author, very small. Use for very small static deployments.

### A5.10 DTLS 1.3 (RFC 9147)

DTLS 1.3 mirrors TLS 1.3: 1-RTT handshake (0-RTT optional, dangerous), AEAD-only, removed renegotiation,
sequence numbers encrypted (defeats record-injection on lossy networks). Use the connection-ID extension to
survive NAT rebinding (UDP source port changes) without renegotiating.

### A5.11 OSCORE (RFC 8613)

Object Security for Constrained RESTful Environments: applies COSE_Encrypt0 to CoAP messages so that
intermediate proxies can route without seeing payload. Pairs with EDHOC (RFC 9528) for key establishment.
This is the "TLS for objects, not for connections" of the CoAP world.

### A5.12 Manufacturing Provisioning Workflow

1. Factory programmer generates a CSR on-device using the IDevID keypair (born in HW root).
2. Factory CA signs the CSR → IDevID certificate. Private key never leaves the device.
3. Cert + serial number + public key + birth-date logged to manufacturing database (signed batch records).
4. Manufacturer publishes a per-serial registration entry to the MASA service.
5. Device leaves factory with: HW root, IDevID cert, trust anchor for manufacturer signing.

The IDevID is the device's birth certificate. Compromising the manufacturing line compromises every device
made there; defence-in-depth includes air-gapped factory CAs, video-monitored HSMs, dual-control signing
ceremonies, and per-batch audit logs.

### A5.13 Backend Enrollment Service — Go and Java

```go
// Go — minimal enrollment service: receive CSR + attestation, verify, issue cert
type EnrollReq struct{ CSR []byte; AttestChain [][]byte }

func enroll(w http.ResponseWriter, r *http.Request) {
    var req EnrollReq
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil { http.Error(w, "bad", 400); return }
    csr, err := x509.ParseCertificateRequest(req.CSR)
    if err != nil || csr.CheckSignature() != nil { http.Error(w, "csr", 400); return }
    // Verify attestation chain to pinned manufacturer root.
    pool := x509.NewCertPool(); pool.AddCert(mfgRoot)
    leaf, err := x509.ParseCertificate(req.AttestChain[0])
    if err != nil { http.Error(w, "att", 400); return }
    inter := x509.NewCertPool()
    for _, c := range req.AttestChain[1:] { ic, _ := x509.ParseCertificate(c); inter.AddCert(ic) }
    if _, err := leaf.Verify(x509.VerifyOptions{Roots: pool, Intermediates: inter,
        KeyUsages: []x509.ExtKeyUsage{x509.ExtKeyUsageAny}}); err != nil {
        http.Error(w, "chain: "+err.Error(), 400); return
    }
    // Optional: inspect attestation extension for security level, challenge match.
    tpl := &x509.Certificate{
        SerialNumber: nextSerial(),
        Subject:     csr.Subject,
        NotBefore:   time.Now(), NotAfter: time.Now().Add(365*24*time.Hour),
        KeyUsage:    x509.KeyUsageDigitalSignature,
        ExtKeyUsage: []x509.ExtKeyUsage{x509.ExtKeyUsageClientAuth},
    }
    der, err := x509.CreateCertificate(rand.Reader, tpl, opCA, csr.PublicKey, opCAKey)
    if err != nil { http.Error(w, "sign", 500); return }
    w.Header().Set("Content-Type", "application/pkix-cert"); w.Write(der)
}
```

```java
// Java — enrollment with BouncyCastle: verify CSR, verify attestation chain, issue cert
public byte[] enroll(byte[] csrDer, List<byte[]> attestChain) throws Exception {
    PKCS10CertificationRequest csr = new PKCS10CertificationRequest(csrDer);
    if (!csr.isSignatureValid(new JcaContentVerifierProviderBuilder()
            .build(csr.getSubjectPublicKeyInfo())))
        throw new IllegalArgumentException("csr signature");

    CertificateFactory cf = CertificateFactory.getInstance("X.509");
    List<X509Certificate> chain = new ArrayList<>();
    for (byte[] der : attestChain) chain.add((X509Certificate)cf.generateCertificate(
        new ByteArrayInputStream(der)));
    PKIXParameters pp = new PKIXParameters(Set.of(new TrustAnchor(mfgRoot, null)));
    pp.setRevocationEnabled(false);
    CertPath cp = cf.generateCertPath(chain);
    CertPathValidator.getInstance("PKIX").validate(cp, pp);

    X500Name subj = csr.getSubject();
    BigInteger serial = nextSerial();
    Date nb = new Date(), na = Date.from(Instant.now().plus(365, ChronoUnit.DAYS));
    X509v3CertificateBuilder b = new X509v3CertificateBuilder(
        new X500Name(opCACert.getSubjectX500Principal().getName()),
        serial, nb, na, subj, csr.getSubjectPublicKeyInfo());
    b.addExtension(Extension.keyUsage, true, new KeyUsage(KeyUsage.digitalSignature));
    b.addExtension(Extension.extendedKeyUsage, false,
        new ExtendedKeyUsage(KeyPurposeId.id_kp_clientAuth));
    ContentSigner signer = new JcaContentSignerBuilder("SHA256withECDSA").build(opCAKey);
    return b.build(signer).getEncoded();
}
```

---

# PART B — SECURE DEVELOPMENT PRACTICES

## B1. Secure SDLC for Cryptography

Crypto is unforgiving: a bug that would be a 503 in business logic is a CVE in a key derivation. Bake
threat-modeling, design review, and verification into the SDLC.

### B1.1 Threat Modeling — STRIDE Applied to Crypto

| STRIDE | Crypto example |
|--------|----------------|
| **S**poofing | Forged JWT (alg:none); stolen client cert |
| **T**ampering | Mutated ciphertext (no AEAD); manifest swap; in-transit modification |
| **R**epudiation | Missing audit log of signing events; non-replayable but unbound signatures |
| **I**nformation disclosure | Timing leak in MAC compare; key in core dump; log statement printing token |
| **D**enial of service | Algorithm confusion forces RSA-4096 verify; key derivation chosen by attacker |
| **E**levation of privilege | Sign-anything HSM API; missing audience check lets token A be reused on service B |

For each component handling keys/secrets, enumerate STRIDE entries; for each, name the mitigation and **who
verifies it** (tests, code review, SAST). The output is a one-page Crypto Threat Card per service.

### B1.2 PASTA — Application

PASTA (Process for Attack Simulation and Threat Analysis) is heavier than STRIDE but valuable for high-stakes
crypto features (payments, e-voting, key escrow). Its seven stages map cleanly:

1. Define objectives (regulatory, business).
2. Define technical scope.
3. Decompose application — identify trust boundaries.
4. Threat analysis — enumerate adversary capabilities.
5. Vulnerability analysis — find existing weaknesses.
6. Attack modeling — simulate exploit chains.
7. Risk and impact analysis — rank for fix.

### B1.3 Misuse Cases

For every legitimate user story, write its antonym:

- *Use:* User signs in with passkey.
- *Misuse:* Attacker phishes the user to a look-alike origin; passkey scoped to `rp.id` refuses.
- *Use:* Service A obtains a token to call service B.
- *Misuse:* Service A presents that token to service C; mitigation: audience-bound + sender-constrained.

### B1.4 Crypto Design Review Checklist (15 Items)

1. Are algorithms NIST/FIPS-approved or modern equivalents (Ed25519, X25519, ChaCha20-Poly1305)?
2. Are key lengths above current best practice (AES-128+, RSA-3072+, EC P-256+)?
3. Is every encryption AEAD (no CBC without MAC, no ECB)?
4. Are nonces unique per (key, message)? If random, is the space ≥ 96 bits?
5. Are all MACs and tag comparisons constant-time?
6. Is RNG a CSPRNG seeded from OS entropy or HW TRNG?
7. Are private keys generated and held in HSM / Keystore / Secure Enclave whenever feasible?
8. Are keys rotated on a documented schedule, with versioned ciphertexts?
9. Is `kid` validated against an allowlist?
10. Are all signatures verified before any side effect (no parse-then-verify ordering)?
11. Is the algorithm enforced server-side (not picked by the token / message header)?
12. Are TLS configurations TLS 1.2+ AEAD ciphersuites, HSTS, OCSP stapling, modern curves?
13. Is logging scrubbed of secrets, tokens, PII, and decrypted data?
14. Are dependencies pinned, signature-verified, SBOM-tracked?
15. Is there an incident plan: key compromise, CA compromise, library CVE?

### B1.5 Secure-by-Default Libraries

Use these whenever they fit; resist NIH (not-invented-here):

- **Google Tink** (Java, Go, C++, Python, Obj-C) — opinionated, misuse-resistant, key-management aware.
- **age / rage** — file encryption with X25519+ChaCha20-Poly1305; simple, modern.
- **libsodium** — high-level AEAD, key exchange, signatures; portable.
- **NaCl / cryptobox** — minimal API surface; harder to misuse than OpenSSL EVP.
- **BoringSSL / rustls** — TLS without OpenSSL's legacy footguns.

If you must use OpenSSL/BCFKS/JCA-low-level APIs, gate the code behind a vetted wrapper module.

---

## B2. Secret Management

**Never** hardcode secrets in source or container images. Treat secrets as runtime configuration delivered by
the platform; treat keys as objects managed by a KMS.

### B2.1 CI Pre-Commit and Repo Scans

- `gitleaks` and `trufflehog` — scan staged changes (pre-commit) and historical commits (CI nightly).
- `git-secrets` — pattern-based hooks for AWS/GCP/Azure key shapes.
- A leaked secret is **public** the moment it lands on `git push`. Rotate, then audit, then patch the commit.
  Do not `git rebase` and call it done — assume the secret was scraped within minutes.

### B2.2 Environment Variables vs Secret Stores

Env vars are an acceptable last-mile delivery format but a poor source of truth:

- Pros: easy, language-agnostic, supported everywhere.
- Cons: visible in process listings, child processes, crash dumps, container inspect.

Source-of-truth must be a secret store; env injection is just delivery.

| Store | Strengths | Notes |
|------|-----------|-------|
| HashiCorp Vault | Most flexible; transit (KaaS), PKI, dynamic creds, KV | Self-hosted or HCP |
| AWS Secrets Manager | Native rotation hooks; integrated KMS | Per-secret pricing |
| GCP Secret Manager | Versioned secrets; IAM integration | |
| Azure Key Vault | HSM-backed; integrated MI | Cert + key + secret in one |
| Kubernetes Secrets | etcd-backed; base64 (not encrypted at rest by default!) | Enable etcd encryption-at-rest |

### B2.3 Kubernetes Secrets — Done Right

- **Enable etcd encryption-at-rest.** `kube-apiserver --encryption-provider-config=...` with KMS provider
  pointing at cloud KMS or Vault Transit. Without this, `etcd` snapshots leak every Secret in plaintext.
- **Sealed Secrets (Bitnami).** Encrypt secrets in Git; the in-cluster controller decrypts with a cluster-
  resident private key.
- **External Secrets Operator (ESO).** Reconcile native Secrets from external stores (Vault, AWS SM, GCP SM,
  Azure KV). Combines GitOps with dynamic provisioning.
- **SOPS.** Encrypt YAML/JSON files; integrates with KMS, age, PGP. Good for IaC and configuration.

### B2.4 CI/CD Secrets — OIDC Federation

Static long-lived secrets in CI are a recurring breach class. Federate instead:

- **GitHub Actions OIDC → cloud.** GitHub issues an ID Token per job; AWS/GCP/Azure exchange for short-lived
  credentials scoped by repo, ref, and environment. No secret in the repo.
- **Vault JWT auth.** CI runner presents OIDC token to Vault; Vault returns short-lived token bound to the
  role and policies for that workflow.

```yaml
# GitHub Actions — OIDC -> AWS, no static keys
permissions: { id-token: write, contents: read }
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::123456789012:role/deployer
          aws-region: us-east-1
      - run: aws s3 sync ./build s3://artifacts/$GITHUB_SHA/
```

### B2.5 Rotation

Secrets must rotate. Categories and rates:

- **DB passwords / API keys** — quarterly minimum; monthly if cheap; on-demand on offboarding.
- **Signing keys (JWT)** — overlap with grace period equal to token lifetime; rotate every 90 days.
- **TLS certs** — automated (ACME, ACM, cert-manager) — see Section 3.
- **KEKs (envelope encryption)** — yearly; data keys (DEKs) — per object or per write batch.

Automation matters: a rotation procedure that requires a human breaks under load. Vault's dynamic credentials
issue per-use DB passwords that expire automatically; AWS SM rotation Lambdas run on schedule.

### B2.6 Vault and AWS Secrets Manager — Go and Java

```go
// Go — Vault KV-v2 client with token caching and renewal
type vaultClient struct{ c *api.Client; m sync.Mutex; cache map[string]cached }
type cached struct{ v map[string]any; expires time.Time }

func (v *vaultClient) Get(ctx context.Context, path string) (map[string]any, error) {
    v.m.Lock(); defer v.m.Unlock()
    if c, ok := v.cache[path]; ok && time.Now().Before(c.expires) { return c.v, nil }
    sec, err := v.c.KVv2("secret").Get(ctx, path)
    if err != nil { return nil, err }
    v.cache[path] = cached{v: sec.Data, expires: time.Now().Add(5*time.Minute)}
    return sec.Data, nil
}
// Renew the auth token in a goroutine; on renew failure refetch via JWT auth.
```

```go
// Go — AWS SM with caching (aws-sdk-go-v2)
type smCache struct{ c *secretsmanager.Client; m sync.Map }  // key -> entry
type entry struct{ Value string; Expires time.Time }

func (s *smCache) Get(ctx context.Context, id string) (string, error) {
    if e, ok := s.m.Load(id); ok {
        en := e.(entry); if time.Now().Before(en.Expires) { return en.Value, nil }
    }
    out, err := s.c.GetSecretValue(ctx, &secretsmanager.GetSecretValueInput{SecretId: &id})
    if err != nil { return "", err }
    s.m.Store(id, entry{Value: *out.SecretString, Expires: time.Now().Add(5*time.Minute)})
    return *out.SecretString, nil
}
```

```java
// Java — Vault and AWS SM with Caffeine cache
class VaultSecrets {
    private final Vault vault;
    private final Cache<String, Map<String,Object>> cache = Caffeine.newBuilder()
        .expireAfterWrite(Duration.ofMinutes(5)).maximumSize(1000).build();
    Map<String,Object> get(String path) {
        return cache.get(path, p -> {
            try { return vault.logical().read("secret/data/"+p).getData(); }
            catch (VaultException e) { throw new RuntimeException(e); }
        });
    }
}
class AwsSecrets {
    private final SecretsManagerClient sm;
    private final Cache<String,String> cache = Caffeine.newBuilder()
        .expireAfterWrite(Duration.ofMinutes(5)).build();
    String get(String id) {
        return cache.get(id, k -> sm.getSecretValue(b -> b.secretId(k)).secretString());
    }
}
```

---

## B3. Key Rotation

Rotation is a first-class system property, not a runbook. Design ciphertexts so the key that encrypted them
can be identified, replaced, and retired without re-encrypting at unbounded cost.

### B3.1 Versioned Keys (kid)

Every key in the system has an identifier (UUID, monotonically issued integer, or `app-name-vN`). Every
ciphertext, JWT, or signed object carries the `kid` of the key used. Verifiers look up by `kid`; rotation =
issue new `kid`, stop signing with old, retire after the longest-lived artifact expires.

### B3.2 Lazy vs Eager Re-encryption

- **Lazy.** On read of a ciphertext under an old key, decrypt + re-encrypt under the new key on the fly. Spreads
  cost; never finishes if some rows are cold; old keys must be retained indefinitely.
- **Eager.** Schedule a background re-encryption pass over all ciphertexts after rotation. Bounded; old keys can
  be retired after the pass.
- **Hybrid.** Eager re-encrypt for hot data within the active retention window; lazy for cold; archive old keys
  in a deep-storage HSM after retirement.

### B3.3 Envelope Encryption — DEK and KEK Rotation

- Each object encrypted under a per-object Data Encryption Key (DEK), random per object.
- The DEK is encrypted under a long-lived Key Encryption Key (KEK) stored in KMS.
- The encrypted DEK and the KEK's `kid` ride alongside the ciphertext.

**KEK rotation** is cheap: re-encrypt the (small) DEK envelopes, leave the (large) ciphertexts alone.
**DEK rotation** is expensive: requires re-encrypting the ciphertext. Hence envelope encryption: rotate the
KEK frequently, the DEK never (or only on object overwrite).

### B3.4 DB Column Encryption with Rotating Keys

Add a versioned header to each ciphertext so the system can decrypt under the right key without external
metadata:

```
[1B magic][1B version][4B keyId][12B nonce][N B ciphertext+tag]
```

Decrypt-side reads `keyId`, looks up the key, decrypts. Encrypt-side always uses the current key. Old keys
remain available until the migration finishes.

```go
// Go — versioned envelope, AES-256-GCM
type Keyring struct{ Current uint32; Keys map[uint32][]byte }

func (r *Keyring) Encrypt(pt []byte) ([]byte, error) {
    k := r.Keys[r.Current]; b, _ := aes.NewCipher(k); g, _ := cipher.NewGCM(b)
    nonce := make([]byte, 12); if _, err := rand.Read(nonce); err != nil { return nil, err }
    out := []byte{0x01, 0x01}                                 // magic, ver
    out = binary.BigEndian.AppendUint32(out, r.Current)
    out = append(out, nonce...)
    return g.Seal(out, nonce, pt, nil), nil
}
func (r *Keyring) Decrypt(ct []byte) ([]byte, error) {
    if len(ct) < 18 || ct[0] != 0x01 { return nil, errors.New("magic") }
    kid := binary.BigEndian.Uint32(ct[2:6]); k, ok := r.Keys[kid]
    if !ok { return nil, fmt.Errorf("unknown kid %d", kid) }
    nonce := ct[6:18]; body := ct[18:]
    b, _ := aes.NewCipher(k); g, _ := cipher.NewGCM(b)
    return g.Open(nil, nonce, body, nil)
}
```

```java
// Java — same scheme
class Keyring {
    final int current; final Map<Integer, SecretKey> keys;
    byte[] encrypt(byte[] pt) throws Exception {
        byte[] nonce = new byte[12]; SecureRandom.getInstanceStrong().nextBytes(nonce);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, keys.get(current), new GCMParameterSpec(128, nonce));
        byte[] ct = c.doFinal(pt);
        ByteBuffer b = ByteBuffer.allocate(2 + 4 + 12 + ct.length);
        b.put((byte)0x01).put((byte)0x01).putInt(current).put(nonce).put(ct);
        return b.array();
    }
    byte[] decrypt(byte[] in) throws Exception {
        if (in[0] != 0x01) throw new IllegalArgumentException();
        ByteBuffer b = ByteBuffer.wrap(in); b.position(2);
        int kid = b.getInt(); byte[] nonce = new byte[12]; b.get(nonce);
        byte[] ct = new byte[in.length - 18]; b.get(ct);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, keys.get(kid), new GCMParameterSpec(128, nonce));
        return c.doFinal(ct);
    }
}
```

### B3.5 KMS-Backed Envelope Encryption (Diagram)

```mermaid
flowchart LR
  App[Application] -->|GenerateDataKey kid=KEK_v3| KMS
  KMS -->|plaintext DEK + encrypted DEK| App
  App -->|AES-GCM(plaintext DEK, plaintext)| CT[Ciphertext]
  App -->|store| Obj[Object: header + encDEK + nonce + CT]
  App -->|wipe| Plaintext_DEK[Wiped]
  subgraph Read
    Obj2[Object] --> App2[App]
    App2 -->|Decrypt encDEK| KMS2[KMS]
    KMS2 --> App2
    App2 -->|AES-GCM open| PT[Plaintext]
  end
```

---

## B4. Secure Storage Patterns

### B4.1 Field-Level Encryption

Encrypting at rest at the disk level (LUKS, EBS encryption) is necessary but insufficient — a DB compromise or
operational mistake still exposes plaintext rows. Field-level encryption protects sensitive columns
(PII, payment data, health records, secrets) inside the row.

Two flavors:

- **Deterministic** (`AES-SIV`, RFC 5297) — same plaintext under same key yields same ciphertext. Allows
  exact-match indexing and joins. Trade-off: an attacker can detect equal values across rows.
- **Randomized** (AES-GCM, fresh nonce) — semantically secure; no equality leakage. Cannot index directly.
  Use a separate **deterministic blind index** column for equality queries (HMAC of plaintext under a
  separate key).

```go
// Go — AES-SIV deterministic encryption for indexable email column
import "github.com/google/tink/go/daead/subtle"

aead, _ := subtle.NewAESSIV(detKey) // 64-byte key (two AES-256 halves)
ct, _ := aead.EncryptDeterministically([]byte(email), []byte("user.email"))
// store ct as bytea, index it.
```

```java
// Java — AES-SIV with Google Tink
DeterministicAeadConfig.register();
KeysetHandle h = KeysetHandle.read(JsonKeysetReader.withBytes(keysetJson),
    new GcpKmsClient().withCredentials(...).getAead("gcp-kms://..."));
DeterministicAead daead = h.getPrimitive(DeterministicAead.class);
byte[] ct = daead.encryptDeterministically(email.getBytes(UTF_8), "user.email".getBytes());
```

### B4.2 Tokenization vs Encryption

- **Encryption** — reversible by key holder; ciphertext leaks length.
- **Tokenization** — replace plaintext with an opaque token; map kept in a vault. The token has no
  cryptographic relationship to the value. Tokens can be format-preserving (FF1, FF3-1) for legacy systems
  that expect PAN-shaped strings.

Tokenization narrows PCI scope: systems that handle tokens are out-of-scope for PCI DSS, while only the
tokenization vault is in-scope. Use tokenization for PANs in non-payment systems; use field-level encryption
for PII (names, emails, SSNs) where reversibility outside a vault is operational reality.

### B4.3 Backup Encryption

Backups are the worst-of-both-worlds threat surface: long-lived, off-platform, often misplaced. Patterns:

- **Encrypt before write.** Use age, restic, borgbackup; receive only ciphertext at the destination.
- **KMS-wrapped DEK per backup set.** Same envelope pattern; KEK lives in KMS, never on backup media.
- **Geographic separation.** Backup keys in a different account / region / cloud from data.
- **Test restores.** A backup that has never restored is not a backup.

### B4.4 Log Scrubbing

See B5 in depth. Treat any log line that touches a request body, header, or query string as suspect; default
to logging only request shape + correlation IDs.

### B4.5 Envelope Encryption — AWS KMS, GCP KMS, Vault Transit (Go and Java)

```go
// Go — envelope encryption with AWS KMS
import (
  "github.com/aws/aws-sdk-go-v2/service/kms"
)
func sealAWS(ctx context.Context, kmsClient *kms.Client, keyId string, pt []byte) ([]byte, error) {
    dk, err := kmsClient.GenerateDataKey(ctx, &kms.GenerateDataKeyInput{
        KeyId: &keyId, KeySpec: types.DataKeySpecAes256})
    if err != nil { return nil, err }
    defer wipe(dk.Plaintext)
    block, _ := aes.NewCipher(dk.Plaintext); gcm, _ := cipher.NewGCM(block)
    nonce := make([]byte, 12); rand.Read(nonce)
    ct := gcm.Seal(nil, nonce, pt, nil)
    return marshal(envelope{EncDEK: dk.CiphertextBlob, Nonce: nonce, CT: ct, KeyID: keyId}), nil
}
// GCP variant: kmsClient.Encrypt with KMS key; envelope identical shape.
// Vault Transit: client.Logical().Write("transit/datakey/plaintext/<key>", nil) returns DEK+wrap.
```

```java
// Java — AWS KMS envelope
GenerateDataKeyResponse dk = kms.generateDataKey(b -> b.keyId(keyId).keySpec(DataKeySpec.AES_256));
SecretKey k = new SecretKeySpec(dk.plaintext().asByteArray(), "AES");
byte[] nonce = new byte[12]; SecureRandom.getInstanceStrong().nextBytes(nonce);
Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
c.init(Cipher.ENCRYPT_MODE, k, new GCMParameterSpec(128, nonce));
byte[] ct = c.doFinal(pt);
Envelope env = new Envelope(dk.ciphertextBlob().asByteArray(), nonce, ct, keyId);
Arrays.fill(k.getEncoded(), (byte)0);   // best-effort wipe
```

Vault Transit replaces `GenerateDataKey`/`Decrypt` with `transit/datakey/plaintext/<key>` and
`transit/decrypt/<key>` HTTP calls; the envelope shape is the same. GCP KMS exposes
`projects/.../cryptoKeys/<key>:encrypt` / `:decrypt` similarly.

---

## B5. Logging Restrictions

A log line is a copy. Anywhere a log line goes — SIEM, S3, vendor SaaS, an SRE's `kubectl logs` terminal —
that copy exists with the lifetime of the log retention policy. Therefore:

**Never log:**

- Passwords, passphrases, recovery codes.
- API keys, OAuth client secrets, service tokens.
- Full bearer tokens or refresh tokens (last 6 chars only, if at all).
- Session IDs in plaintext (hash + log).
- Personally identifying information beyond what audit requires.
- Full PANs (mask to BIN + last 4 per PCI).
- Private keys, key material, symmetric keys, KEKs, DEKs.
- Session keys, ephemeral DH secrets.
- Decrypted payloads.
- Authorization headers in their entirety.
- SQL query parameters that contain user-controlled secrets.

**Log instead:**

- Correlation IDs, request IDs, user IDs (opaque), tenant IDs.
- Token / key `kid`, NOT the key.
- Algorithm names, version numbers, lifetimes.
- Outcome codes (auth_success, sig_invalid_kid_unknown).
- Latency, byte counts, error class.

### B5.1 Go (zap) Redaction

```go
// Go — zap encoder with field allowlist + redaction of sensitive keys
func sanitizeFields(in []zapcore.Field) []zapcore.Field {
    redact := map[string]struct{}{
        "password":{}, "token":{}, "authorization":{}, "set-cookie":{},
        "client_secret":{}, "private_key":{}, "dek":{}, "kek":{},
    }
    out := make([]zapcore.Field, 0, len(in))
    for _, f := range in {
        if _, bad := redact[strings.ToLower(f.Key)]; bad {
            out = append(out, zap.String(f.Key, "[REDACTED]")); continue
        }
        if f.Key == "card" { out = append(out, zap.String(f.Key, maskPAN(f.String))); continue }
        out = append(out, f)
    }
    return out
}
```

Apply via a custom `zapcore.Core` wrapping `Write` to call `sanitizeFields(entry.Fields)` before
serialization. Tests should include a regex assertion over staging log output: zero matches for
`[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{30,}` (JWT shape).

### B5.2 Java (Logback) Filter

```java
// Java — Logback turbo filter that drops or rewrites secrets
public class SecretsScrubber extends TurboFilter {
    private static final Pattern JWT = Pattern.compile("eyJ[a-zA-Z0-9_-]{10,}\\.[a-zA-Z0-9_-]{10,}\\.[a-zA-Z0-9_-]{10,}");
    private static final Pattern BEARER = Pattern.compile("(?i)(authorization:\\s*bearer\\s+)\\S+");
    @Override
    public FilterReply decide(Marker m, Logger l, Level lvl, String fmt, Object[] params, Throwable t) {
        if (params != null) for (int i = 0; i < params.length; i++) {
            if (params[i] instanceof String s) {
                s = JWT.matcher(s).replaceAll("[JWT-REDACTED]");
                s = BEARER.matcher(s).replaceAll("$1[REDACTED]");
                params[i] = s;
            }
        }
        return FilterReply.NEUTRAL;
    }
}
```

Register in `logback.xml`:

```xml
<turboFilter class="com.example.log.SecretsScrubber"/>
```

### B5.3 Audit vs Operational Logs

Separate streams, separate retention, separate access:

| Stream | Contents | Retention | Access |
|--------|----------|-----------|--------|
| Operational | Latency, errors, structured app logs | 14-30 d | SRE, devs (need-to-know) |
| Audit | Authn/authz events, signing events, admin actions | 1-7 y (regulatory) | Compliance only |
| Security | SIEM-fed; auth attempts, key access | per SOC policy | Security team |

Audit logs need their own integrity: write-once destinations (S3 Object Lock, immutable WORM buckets, signed
log chains a la transparency logs). Operational logs may be lossy; audit logs must not.

---

## B6. Cryptographic Testing

### B6.1 Known-Answer Tests (KATs)

For every crypto primitive in the wrapper layer, include test vectors from the standard:

- AES-GCM — NIST GCM test vectors.
- HKDF — RFC 5869 appendix vectors.
- Ed25519 — RFC 8032 vectors.
- HMAC — RFC 2202.
- JWT — RFC 7515 Appendix A.

A wrapper that passes KATs cannot be subtly wrong about endianness, padding, or label inputs. KATs catch
upgrades that quietly change a default (e.g., a library shifting HKDF info encoding).

### B6.2 Property-Based Testing

For each pair of operations that should round-trip, write a property test:

```go
// Go — gopter or rapid property test for AES-GCM round trip
import "pgregory.net/rapid"
func TestSealOpenRoundTrip(t *testing.T) {
    rapid.Check(t, func(t *rapid.T) {
        pt := rapid.SliceOf(rapid.Byte()).Draw(t, "pt")
        aad := rapid.SliceOf(rapid.Byte()).Draw(t, "aad")
        ct, _ := Seal(key, nonce, pt, aad)
        got, err := Open(key, nonce, ct, aad)
        if err != nil || !bytes.Equal(got, pt) { t.Fatalf("round trip") }
    })
}
```

Additional properties:

- Ciphertext distinctness: two encryptions of the same plaintext under randomized AEAD produce different
  ciphertexts.
- Tamper detection: flipping any byte (header, nonce, ct, tag) causes `Open` to error.
- Different keys produce different ciphertexts and incompatible decrypts.

```java
// Java — jqwik property test
@Property
void roundTrip(@ForAll byte[] pt, @ForAll byte[] aad) throws Exception {
    byte[] ct = seal(KEY, NONCE, pt, aad);
    Assertions.assertArrayEquals(pt, open(KEY, NONCE, ct, aad));
}
@Property
void tamperingFails(@ForAll byte[] pt, @ForAll @IntRange(min=0,max=2048) int i) throws Exception {
    Assume.that(pt.length > 0);
    byte[] ct = seal(KEY, NONCE, pt, new byte[0]);
    ct[i % ct.length] ^= 0x01;
    Assertions.assertThrows(AEADBadTagException.class,
        () -> open(KEY, NONCE, ct, new byte[0]));
}
```

### B6.3 KMS Sandbox

Use cloud KMS test endpoints (LocalStack for AWS, GCP emulator) or a dedicated dev key. Verify against the
**real** KMS in staging — algorithm support and quotas are surprises you want to find before prod.

### B6.4 Fuzzing Parsers

Anything that parses untrusted bytes — JWT, JWS, JWE, X.509, ASN.1, COSE, CBOR, protobuf — must be fuzzed.

```go
// Go — native fuzz for JWT parser
func FuzzParseJWT(f *testing.F) {
    f.Add(testToken)
    f.Fuzz(func(t *testing.T, in []byte) {
        _, _ = parseJWT(in)  // must not panic; OOM signals = corpus shrink
    })
}
```

```java
// Java — Jazzer harness
public class JwtFuzz {
    @FuzzTest
    void fuzz(byte[] in) {
        try { parser.parse(new String(in, UTF_8)); }
        catch (ParseException | IllegalArgumentException ok) { /* expected */ }
        // any other Throwable counts as finding
    }
}
```

Run fuzzing in CI on a corpus inherited from prior runs. Promote findings to regression tests.

### B6.5 Differential Testing

Run two independent implementations of the same primitive against the same inputs and compare outputs. If
they diverge, at least one is wrong.

- ECDSA: BoringSSL vs Go `crypto/ecdsa` vs Java SunEC.
- JWT: go-jose vs Nimbus.
- ASN.1: Go `encoding/asn1` vs BouncyCastle.

This catches subtle interoperability bugs that conformance tests miss.

---

## B7. Static Analysis & SAST

Crypto bugs are visible to static analysis when the bug is a pattern: `MD5`, `Cipher.getInstance("AES")`
without mode, `Random` instead of `SecureRandom`, hardcoded byte arrays of suspicious length.

### B7.1 CodeQL

Crypto-relevant queries shipped with CodeQL:

- `java/weak-cryptographic-algorithm`
- `java/predictable-random-key-generation`
- `java/insufficient-key-size`
- `go/weak-crypto`
- `go/insecure-random`
- `cs/weak-cryptography`

Write project-specific queries for in-house wrappers. Example: any call to `aes.NewCipher` not inside the
`internal/crypto` package is forbidden.

### B7.2 Semgrep

Lightweight pattern matching across languages; great for in-line rules.

```yaml
# Hardcoded AES key
rules:
- id: hardcoded-aes-key
  pattern-either:
  - pattern: aes.NewCipher([]byte($K))
  - pattern: new SecretKeySpec($K.getBytes(...), "AES")
  message: Hardcoded AES key
  severity: ERROR

# Verify-before-use, alg pinned
- id: jwt-alg-none
  pattern-regex: '"alg"\s*:\s*"none"'
  message: alg:none JWT
  severity: ERROR
```

### B7.3 gosec, find-sec-bugs, SpotBugs, Sonar, MobSF

- **gosec** — Go security linter; built-in rules for weak hashing, hardcoded credentials, `math/rand` in
  crypto contexts.
- **find-sec-bugs** — SpotBugs plugin; covers Java crypto issues (ECB, predictable IVs, untrusted XStream).
- **SonarQube** — broad-but-shallow rules; useful as a baseline gate.
- **MobSF** — mobile-specific: pinning misconfig, insecure WebView, exported components.

### B7.4 Custom Rules

```yaml
# Semgrep — ECB mode in Java
- id: java-aes-ecb
  pattern-either:
  - pattern: Cipher.getInstance("AES")
  - pattern: Cipher.getInstance("AES/ECB/$_")
  message: AES-ECB or default-mode AES used
  severity: ERROR

# CodeQL-ish (pseudo) — MD5/SHA-1 in non-test files
- id: weak-hash
  pattern-either:
  - pattern: MessageDigest.getInstance("MD5")
  - pattern: MessageDigest.getInstance("SHA-1")
  paths: { exclude: ["**/*Test.java", "**/test/**"] }
  severity: ERROR

# Semgrep — Predictable IV
- id: predictable-iv
  pattern-either:
  - pattern: new IvParameterSpec(new byte[16])
  - pattern: new GCMParameterSpec(128, new byte[12])
  message: All-zero IV
  severity: ERROR
```

Gate merges on zero new SAST findings. Maintain a baseline of accepted findings (with justification) so the
gate becomes "no regressions" rather than "no findings ever."

---

## B8. Dependency Risk

### B8.1 SBOM

A Software Bill of Materials is the manifest of every dependency in a build. Two dominant formats:

- **CycloneDX** — JSON/XML/protobuf; OWASP-led; rich vulnerability and license metadata.
- **SPDX** — ISO-standardized; license-focused.

Generate at build time:

```bash
# Go
syft packages dir:. -o cyclonedx-json > sbom.cdx.json
# Java
mvn org.cyclonedx:cyclonedx-maven-plugin:makeAggregateBom
# Container image
syft <image> -o spdx-json > sbom.spdx.json
```

Attach SBOM as a build artifact and to the container image via `oras attach` or as a sigstore in-toto
attestation (see B11).

### B8.2 Scanners

- **Trivy** — fast, covers OS packages, language deps, IaC, secrets, SBOM ingestion.
- **Snyk** — commercial; deeper data, license risk, fix advisor.
- **Dependabot / Renovate** — GitHub-native upgrade PRs.
- **OWASP Dependency-Check** — license-friendly; NVD-based.
- **osv-scanner** — Google's OSV-database scanner; covers ecosystems uniformly.

Run on every PR; block on `HIGH`/`CRITICAL` with no available fix exemption.

### B8.3 Verifying Upstream Signatures

Trust the artifact, not the URL:

- **cosign verify** — for container images and OCI artifacts signed via sigstore.
- **gpg --verify** — classic; required for Linux distro packages.
- **Maven Central PGP** — every artifact on Central is PGP-signed by the publisher; verify via `gradle
  --verify-signatures` or `maven-gpg-plugin`.
- **Go module sumdb** — `GOSUMDB=sum.golang.org` and `GOFLAGS=-mod=readonly` ensure the bytes you build match
  what the Go module proxy first observed.
- **npm package signatures (sigstore)** — verify via `npm audit signatures`.

```bash
# cosign — verify container signed via keyless OIDC
cosign verify --certificate-identity-regexp "https://github.com/example-org/.*" \
              --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
              ghcr.io/example/svc:1.4.2
```

### B8.4 Reproducible Builds

A build is reproducible if two independent invocations of the same source produce byte-identical output. This
is the basis for trust-via-rebuild: a third party can verify a vendor's claim.

- **Go** — `go build -trimpath -ldflags="-buildid="` plus `GOOS`, `GOARCH`, `CGO_ENABLED` pinned.
- **Java** — `maven-jar-plugin` with `archive.manifestEntries.Build-Jdk-Spec` pinned, sorted entries, fixed
  timestamps (`project.build.outputTimestamp`).
- **Docker** — `--build-arg SOURCE_DATE_EPOCH=...`; pinned base image by digest; ordered layers.

### B8.5 Pinning

- Pin language dependencies to exact versions in lockfiles (`go.sum`, `package-lock.json`, `Gemfile.lock`,
  `gradle.lockfile`).
- Pin container base images by digest (`FROM debian:bookworm@sha256:abc...`).
- Pin GitHub Actions by SHA (`uses: actions/checkout@1234abcd`), not by tag — tags are mutable.

---

## B9. Anti-patterns Cookbook — Vulnerable → Fixed (Go and Java)

### 1. `alg: none` JWT acceptance

```go
// VULNERABLE — accepts any alg, including "none"
tok, _ := jwt.Parse(raw, func(t *jwt.Token) (interface{}, error) {
    return pubKey, nil
})
if tok.Valid { allow(tok) }                    // also true for alg:none
```

```go
// FIXED — enforce alg server-side
tok, err := jwt.Parse(raw, func(t *jwt.Token) (interface{}, error) {
    if t.Method.Alg() != "ES256" { return nil, errors.New("unexpected alg") }
    return pubKey, nil
}, jwt.WithValidMethods([]string{"ES256"}))
if err != nil || !tok.Valid { return err }
```

```java
// VULNERABLE — JJWT permissive parser. NOTE: parserBuilder() / parseClaimsJws() / setSigningKey()
// are the deprecated JJWT 0.10/0.11 API. JJWT 0.12.x replaces these with parser() / parseSignedClaims() /
// verifyWith(). The fluent builder API also changes: Jwts.builder().setSubject(s).signWith(key, ALG)
// becomes Jwts.builder().subject(s).signWith(key) — algorithm is inferred from the key type.
// For cross-version stability prefer Nimbus JOSE+JWT, which has had a stable API since 9.x.
Jws<Claims> j = Jwts.parserBuilder().setSigningKey(pub).build().parseClaimsJws(raw);
```

```java
// FIXED — Nimbus with explicit alg + audience + issuer
DefaultJWTProcessor<SecurityContext> p = new DefaultJWTProcessor<>();
p.setJWSKeySelector(new JWSVerificationKeySelector<>(JWSAlgorithm.ES256, jwkSource));
p.setJWTClaimsSetVerifier(new DefaultJWTClaimsVerifier<>(
    new JWTClaimsSet.Builder().issuer("https://idp.example.com")
        .audience("https://api.example.com").build(), Set.of("sub","exp","iat")));
JWTClaimsSet claims = p.process(raw, null);
```

### 2. HMAC compared with `==` (timing) → constant-time

```go
// VULNERABLE
if hmacExpected == hmacGot { allow() }   // []byte ==  panics; string == leaks timing
```

```go
// FIXED
if subtle.ConstantTimeCompare(hmacExpected, hmacGot) == 1 { allow() }
```

```java
// VULNERABLE
if (Arrays.equals(mac1, mac2)) allow();   // not constant-time
```

```java
// FIXED
if (MessageDigest.isEqual(mac1, mac2)) allow();   // constant-time per JDK contract
```

### 3. AES-ECB → AES-GCM

```go
// VULNERABLE — ECB leaks structure (the famous Tux penguin)
b, _ := aes.NewCipher(key)
ct := make([]byte, len(pt))
for i := 0; i < len(pt); i += 16 { b.Encrypt(ct[i:], pt[i:]) }
```

```go
// FIXED — AEAD with unique nonce
b, _ := aes.NewCipher(key); g, _ := cipher.NewGCM(b)
nonce := make([]byte, g.NonceSize()); _, _ = rand.Read(nonce)
ct := g.Seal(nonce, nonce, pt, aad)   // nonce prefixed
```

```java
// VULNERABLE
Cipher c = Cipher.getInstance("AES");                // defaults to ECB in many JDKs
c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(k, "AES"));
byte[] ct = c.doFinal(pt);
```

```java
// FIXED
Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
byte[] iv = new byte[12]; SecureRandom.getInstanceStrong().nextBytes(iv);
c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(k, "AES"), new GCMParameterSpec(128, iv));
c.updateAAD(aad);
byte[] ct = c.doFinal(pt);
```

### 4. PKCS#1 v1.5 RSA decrypt (Bleichenbacher) → RSA-OAEP

```go
// VULNERABLE — PKCS#1 v1.5; padding-oracle decrypt
pt, err := rsa.DecryptPKCS1v15(rand.Reader, priv, ct)
```

```go
// FIXED — OAEP-SHA-256 with constant-time error handling
pt, err := rsa.DecryptOAEP(sha256.New(), rand.Reader, priv, ct, nil)
if err != nil { return errors.New("decrypt failed") }   // do not differentiate errors
```

```java
// VULNERABLE
Cipher c = Cipher.getInstance("RSA/ECB/PKCS1Padding");
```

```java
// FIXED
Cipher c = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
OAEPParameterSpec spec = new OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA256,
    PSource.PSpecified.DEFAULT);
c.init(Cipher.DECRYPT_MODE, priv, spec);
```

### 5. Reused GCM nonce → unique nonce per (key, message)

```go
// VULNERABLE — same nonce reused; catastrophic for GCM (auth key recovery, plaintext XOR)
var nonce = []byte("123456789012")          // constant
ct := gcm.Seal(nil, nonce, pt, nil)
```

```go
// FIXED — random nonce (96-bit field gives birthday-bound at 2^48 messages per key)
nonce := make([]byte, gcm.NonceSize()); _, _ = io.ReadFull(rand.Reader, nonce)
ct := gcm.Seal(nonce, nonce, pt, nil)
// For high-volume: use counter-based nonces with key-scoped prefix.
```

```java
// VULNERABLE
GCMParameterSpec spec = new GCMParameterSpec(128, "FIXED_NONCE_".getBytes());
```

```java
// FIXED
byte[] nonce = new byte[12]; SecureRandom.getInstanceStrong().nextBytes(nonce);
GCMParameterSpec spec = new GCMParameterSpec(128, nonce);
// Store nonce with the ciphertext.
```

### 6. PRNG seeded with time → CSPRNG

```go
// VULNERABLE
mr := mathrand.New(mathrand.NewSource(time.Now().UnixNano()))
sessionID := fmt.Sprintf("%016x", mr.Int63())  // predictable
```

```go
// FIXED
b := make([]byte, 32); _, _ = rand.Read(b)
sessionID := base64.RawURLEncoding.EncodeToString(b)
```

```java
// VULNERABLE
Random r = new Random(System.currentTimeMillis());
byte[] k = new byte[32]; r.nextBytes(k);
```

```java
// FIXED
byte[] k = new byte[32]; SecureRandom.getInstanceStrong().nextBytes(k);
```

### 7. Verify JWT without checking `alg` → enforce expected alg

```go
// VULNERABLE — accepts whatever the header says
parser := jwt.NewParser()
tok, _ := parser.Parse(raw, func(t *jwt.Token) (interface{}, error) { return pub, nil })
```

```go
// FIXED
parser := jwt.NewParser(jwt.WithValidMethods([]string{"ES256"}))
tok, err := parser.Parse(raw, func(t *jwt.Token) (interface{}, error) {
    if _, ok := t.Method.(*jwt.SigningMethodECDSA); !ok { return nil, errors.New("alg") }
    return pub, nil
})
```

```java
// VULNERABLE
SignedJWT s = SignedJWT.parse(raw); s.verify(new MACVerifier(secret));  // any alg accepted
```

```java
// FIXED
SignedJWT s = SignedJWT.parse(raw);
if (s.getHeader().getAlgorithm() != JWSAlgorithm.ES256) throw new RuntimeException("alg");
if (!s.verify(new ECDSAVerifier(ecPub))) throw new RuntimeException("sig");
```

### 8. Hostname verification disabled → enabled correctly

```go
// VULNERABLE
tr := &http.Transport{TLSClientConfig: &tls.Config{InsecureSkipVerify: true}}
```

```go
// FIXED — let the system verify; pin via VerifyPeerCertificate if needed
tr := &http.Transport{TLSClientConfig: &tls.Config{
    MinVersion: tls.VersionTLS13,
    ServerName: "api.example.com",      // override only when host header differs
}}
```

```java
// VULNERABLE — Apache HttpClient
SSLContext ctx = SSLContexts.custom().loadTrustMaterial((c, a) -> true).build();
CloseableHttpClient http = HttpClients.custom().setSSLContext(ctx)
    .setSSLHostnameVerifier(NoopHostnameVerifier.INSTANCE).build();
```

```java
// FIXED
SSLContext ctx = SSLContext.getDefault();
CloseableHttpClient http = HttpClients.custom().setSSLContext(ctx)
    .setSSLHostnameVerifier(new DefaultHostnameVerifier()).build();
```

### 9. Predictable session token → cryptographic random

```go
// VULNERABLE — UUID-v1 (timestamp + MAC) leaks creation time and host
tok := uuid.NewV1().String()
```

```go
// FIXED
b := make([]byte, 32); _, _ = rand.Read(b)
tok := base64.RawURLEncoding.EncodeToString(b)        // 256-bit token
```

```java
// VULNERABLE
String tok = Long.toHexString(System.nanoTime()) + Long.toHexString(new Random().nextLong());
```

```java
// FIXED
byte[] b = new byte[32]; SecureRandom.getInstanceStrong().nextBytes(b);
String tok = Base64.getUrlEncoder().withoutPadding().encodeToString(b);
```

### 10. Path traversal in cert/key file loading → sanitize / allowlist

```go
// VULNERABLE — user input flows into file path
func LoadKey(name string) ([]byte, error) {
    return os.ReadFile(filepath.Join("/etc/keys", name))   // "../../etc/shadow" wins
}
```

```go
// FIXED — allowlist
var validKey = regexp.MustCompile(`^[a-z0-9._-]{1,64}$`)
func LoadKey(name string) ([]byte, error) {
    if !validKey.MatchString(name) { return nil, errors.New("bad name") }
    p := filepath.Join("/etc/keys", name)
    if !strings.HasPrefix(p, "/etc/keys/") { return nil, errors.New("escape") }
    return os.ReadFile(p)
}
```

```java
// VULNERABLE
byte[] key = Files.readAllBytes(Paths.get("/etc/keys", req.getParameter("name")));
```

```java
// FIXED
private static final Pattern OK = Pattern.compile("^[a-z0-9._-]{1,64}$");
public byte[] loadKey(String name) throws IOException {
    if (!OK.matcher(name).matches()) throw new IllegalArgumentException("name");
    Path base = Paths.get("/etc/keys").toRealPath();
    Path p = base.resolve(name).toRealPath();
    if (!p.startsWith(base)) throw new IllegalArgumentException("escape");
    return Files.readAllBytes(p);
}
```

---

## B11. Crypto in CI/CD

The pipeline is the deployment vehicle for trust. If an attacker controls the pipeline, they control what
your customers run. Hardening CI/CD is a crypto problem: signing, attestation, provenance.

### B11.1 Sigstore — Fulcio, Rekor, cosign

- **Fulcio** issues short-lived signing certificates from OIDC identities (GitHub Actions JWT, Google ID
  Token, etc.). The cert chains to the Sigstore root.
- **Rekor** is a transparency log; cosign uploads the signature + Fulcio cert to Rekor, gets a signed log
  proof.
- **cosign** is the client glue.

Keyless signing: no long-term key for CI to leak. Verification: present a workload's OIDC identity claim and
require that the signature's Fulcio cert carries that identity.

```yaml
# GitHub Actions — keyless sign + attest container
permissions: { id-token: write, contents: read, packages: write }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker build -t ghcr.io/example/svc:${{ github.sha }} .
      - run: docker push ghcr.io/example/svc:${{ github.sha }}
      - uses: sigstore/cosign-installer@v3
      - run: cosign sign --yes ghcr.io/example/svc:${{ github.sha }}
      - run: cosign attest --yes --type slsaprovenance --predicate prov.json \
                ghcr.io/example/svc:${{ github.sha }}
```

### B11.2 in-toto Attestations

in-toto formalizes build provenance: each step in the supply chain produces an attestation (a signed
statement) about its inputs and outputs. SLSA provenance is one in-toto predicate among many; others include
SBOM, vulnerability-scan results, test results.

```json
{
 "_type": "https://in-toto.io/Statement/v1",
 "subject":[{"name":"ghcr.io/example/svc","digest":{"sha256":"abc..."}}],
 "predicateType":"https://slsa.dev/provenance/v1",
 "predicate":{
   "buildDefinition":{
     "buildType":"https://github.com/actions/runner",
     "externalParameters":{"workflow":{"path":".github/workflows/release.yml"}},
     "resolvedDependencies":[{"uri":"git+https://github.com/example/repo","digest":{"sha1":"..."}}]
   },
   "runDetails":{"builder":{"id":"https://github.com/example/repo/.github/workflows/release.yml"}}}
}
```

### B11.3 SLSA Levels

| Level | Requirements |
|------|--------------|
| 1 | Build process exists and is documented; provenance generated |
| 2 | Hosted build service; signed provenance |
| 3 | Hardened builder; provenance non-forgeable from inside the build |
| 4 | Two-party review; hermetic, reproducible builds |

Most orgs aim for SLSA 3 for production artifacts. GitHub Actions + the official SLSA generator reaches L3 for
containers and Go binaries.

### B11.4 Build Provenance Details

- **Go** — `go build -trimpath -ldflags="-buildid= -s -w"`; combine with `CGO_ENABLED=0` for reproducibility.
- **Java** — Maven `<project.build.outputTimestamp>${git.commit.time}</project.build.outputTimestamp>`;
  Gradle: `tasks.withType<Jar> { isReproducibleFileOrder = true; isPreserveFileTimestamps = false }`.

### B11.5 Policy-as-Code

- **OPA / Rego** — admission controller policy: refuse to admit images that lack a valid signed provenance.
- **Kyverno** — Kubernetes-native; YAML-only rules.

```yaml
# Kyverno — require sigstore-verified images
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata: { name: verify-images }
spec:
  validationFailureAction: enforce
  rules:
    - name: check-images
      match: { any: [{ resources: { kinds: [Pod] } }] }
      verifyImages:
        - imageReferences: ["ghcr.io/example/*"]
          attestors:
            - entries:
                - keyless:
                    subject: "https://github.com/example/*/.github/workflows/*"
                    issuer: "https://token.actions.githubusercontent.com"
                    rekor: { url: "https://rekor.sigstore.dev" }
```

### B11.6 GitHub Actions and Tekton Snippets

```yaml
# Tekton — sign image with cosign keyless
apiVersion: tekton.dev/v1
kind: Task
metadata: { name: cosign-sign }
spec:
  params: [{ name: image }]
  steps:
    - name: sign
      image: gcr.io/projectsigstore/cosign:v2
      env:
        - { name: COSIGN_EXPERIMENTAL, value: "1" }
      command: ["cosign","sign","--yes","$(params.image)"]
```

### B11.7 CI/CD Signing Pipeline (Diagram)

```mermaid
flowchart LR
  Src[Source: signed commits] --> Build[Builder<br/>SLSA L3, hermetic]
  Build --> Art[Artifact<br/>image / jar / binary]
  Build --> Prov[in-toto SLSA Provenance]
  Art --> Cosign[cosign sign<br/>Fulcio OIDC]
  Cosign --> Reg[OCI Registry]
  Cosign --> Rekor[Rekor transparency log]
  Prov --> Cosign
  Reg --> Adm[Admission Controller<br/>Kyverno / OPA]
  Adm -->|verifies signature + provenance| K8s[Cluster]
  Rekor -.->|inclusion proof| Adm
```

### B11.8 Verifying at Admission

The pipeline-side guarantee is only as strong as the verification gate. Configure admission to require:

- Image signed by a Fulcio cert whose `Subject Alternative Name` matches your workflow URL.
- in-toto provenance whose `builder.id` matches your trusted builder.
- SBOM attestation present and parseable.
- Vulnerability scan attestation with no `CRITICAL` findings.

Gate enforcement (`enforce`) in production; `audit` in non-production to find missing attestations before
they break a deploy.

---

# Crypto Code Review Checklist (40+ items)

Use this checklist line-by-line during PR review of any change touching cryptography, authentication, key
management, or secret handling. A "no" answer is either a blocker, a documented exception, or a follow-up
ticket — never an unrecorded gap.

### Algorithms

1. Is every encryption operation an AEAD (AES-GCM, ChaCha20-Poly1305, XChaCha20-Poly1305)?
2. Are signatures Ed25519, ECDSA P-256/P-384, or RSA-PSS — not RSA-PKCS#1 v1.5 for new code?
3. Is RSA, where present, at least 3072-bit modulus (or 2048 explicitly waivered)?
4. Are all hashes SHA-256 or stronger, with MD5 and SHA-1 absent outside compatibility shims?
5. Are KDFs HKDF for high-entropy inputs and Argon2id / scrypt / PBKDF2-SHA-256 (≥600k) for passwords?
6. Is TLS at least 1.2 with AEAD ciphersuites; ideally TLS 1.3?

### Keys

7. Are keys generated by a CSPRNG (Go `crypto/rand`, Java `SecureRandom.getInstanceStrong()`)?
8. Are long-term keys held in KMS / HSM / Keystore / Secure Enclave whenever the platform allows?
9. Do keys have an identifier (`kid`) embedded with the ciphertext or token?
10. Is there a documented rotation cadence and a rotation procedure that has been rehearsed?
11. Are key bytes wiped from memory immediately after use (best-effort `runtime.MemClr` / `Arrays.fill`)?
12. Are keys scoped — separate keys for separate purposes (no using the same key for sign and encrypt)?

### Randomness

13. Is every nonce / IV unique per (key, message), with random 96-bit nonces or counter-based with key-scoped
    prefixes?
14. Are session IDs, CSRF tokens, password resets, and verification codes derived from a CSPRNG?
15. Is `math/rand` (Go) / `Random` (Java) banned in any context touching authentication or keys?
16. For ECDSA, is the per-signature `k` deterministic (RFC 6979) or generated from a vetted CSPRNG?

### Validation

17. Does every signature verification happen *before* any side effect or use of the signed data?
18. Is the expected `alg` enforced by the server, not chosen by the token?
19. Are all JWT claims validated: `iss`, `aud`, `exp`, `nbf`, `iat`, `jti`, and (where applicable) `nonce`?
20. Are TLS server certificates verified, hostname matched, and revocation checked (OCSP stapling or short-
    lifetime certs)?
21. Is `kid` validated against an allowlist or strict format before lookup?
22. Are all secret comparisons constant-time (`subtle.ConstantTimeCompare`, `MessageDigest.isEqual`)?

### Hardening

23. Are TLS configs `MinVersion: TLS12+`, modern cipher suite list, secure curves only?
24. Are HSTS, secure-cookie attributes, and CSP headers set on web endpoints?
25. Are CORS origins explicitly allowlisted (never `*` with credentials)?
26. Is sender-constrained binding (DPoP or mTLS) used for high-value tokens?
27. For mobile, are SPKI pins and a backup pin configured? Network Security Config in place?
28. Is app attestation (Play Integrity / App Attest) verified server-side for sensitive operations?

### Dependencies

29. Are all dependencies pinned to exact versions (lockfile committed)?
30. Are container base images pinned by digest?
31. Are GitHub Actions pinned by SHA?
32. Is an SBOM generated on every build, attached to the artifact, and scanned by Trivy/Snyk/osv-scanner?
33. Are upstream artifacts signature-verified (cosign, GPG, Maven Central PGP, Go sumdb)?

### Logging

34. Is there evidence (test, lint, code review note) that logs do not contain passwords, tokens, private keys,
    or decrypted data?
35. Are audit logs separate from operational logs, with immutable storage and longer retention?
36. Are correlation IDs used to trace requests without exposing PII?

### Testing

37. Are known-answer tests present for every wrapper around a primitive?
38. Are round-trip and tamper-detection property tests in place for AEAD wrappers?
39. Are parsers (JWT, ASN.1, CBOR) fuzzed in CI, with a persistent corpus?
40. Is a KMS / HSM staging path exercised at least nightly?

### CI / CD

41. Are artifacts signed (cosign) before release?
42. Is signed provenance (SLSA) produced and attached?
43. Are admission controllers (Kyverno / OPA) enforcing signature and provenance requirements in production?
44. Are CI credentials short-lived (OIDC federation), with no static cloud keys in repo secrets?

### Operational

45. Is there a documented incident-response runbook for: key compromise, signing-key leak, CA compromise,
    upstream library CVE? Has it been tabletop-exercised in the last 12 months?
46. Are crypto-relevant metrics emitted (signature failures by reason, kid distribution, JWT alg distribution,
    TLS handshake errors)?

---

# Threat-Modeling Quick Hits

A grab-bag of questions to ask aloud at the start of any crypto-touching design review. Each is a 30-second
prompt that surfaces 30-minute problems.

- **Who holds the key?** Name the principal (HSM, KMS key, mobile Keystore, Vault transit). If the answer is
  "a file on disk somewhere," you have not finished the design.
- **What happens if that principal leaks?** Compromise model: blast radius, time-to-detect, time-to-rotate.
- **What identifies the key in the ciphertext or token?** If the answer is "nothing," rotation will be a
  career-defining outage.
- **Where is the nonce?** Random or counter? Storage? Re-use risk under retries, replay, multi-process
  parallelism?
- **What does verification check besides the signature?** Issuer, audience, expiry, algorithm pin, sender
  binding. Missing one is the bug.
- **What if the verifier is offline?** Caching, fail-closed vs fail-open, revocation propagation delay.
- **Where does randomness come from?** Process start, VM clones, container respins all are RNG sad cases.
- **What does the log say?** Imagine reading the log line aloud to a customer's lawyer.
- **What does the error message say?** Padding oracles live in distinguishable errors.
- **How will the system look when we rotate?** Draw the dual-key window; if you cannot, you cannot rotate.
- **What if the upstream library has a CVE next Tuesday?** Time from advisory to deploy. Sub-24h is the bar.
- **What is the misuse case for this feature?** Phishing, replay, downgrade, confusion, sidechannel.
- **What is the recovery path if everything goes wrong?** Emergency unsigned override? Out-of-band rotation?
  Customer-impacting reset? Write it down before you need it.
- **Did we ask a cryptographer?** For new primitives, novel protocols, or non-obvious composition — yes. For
  "I am using AES-GCM with a random 96-bit nonce" — no, you are fine.
- **Are we using a library that was designed to be hard to misuse?** Tink, age, libsodium, NaCl. If the API
  lets you pass `null` for the nonce, your future colleague will.
- **Does the threat model cover the attacker who has the device in their hand?** For mobile and IoT, the
  answer changes the entire design.
- **Does the threat model cover the malicious insider?** Dual-control signing, audit logging of admin
  actions, key access reviews.
- **Did we write down what *should not* be possible?** Negative requirements are the most powerful
  artifacts of a threat model — they are the regression tests for design.

The discipline of crypto engineering is not the discipline of choosing exotic primitives. It is the discipline
of choosing boring primitives, composing them carefully, and **noticing** — in code, in CI, in production —
when the composition has slipped. Sections 1 through 5 give you the primitives, the compositions, the
platform contexts, and the notice-discipline. Section 6 takes them out to production: operations,
compliance, and case studies.

---

## Section 5 — Revision History

- 2026-05: Fix A2.6 JWKS endpoint — replaced `jwks.toJSONObject(true)` (leaks private key params) with
  `jwks.toPublicJWKSet().toJSONObject()`; added inline FOOTGUN warning.
- 2026-05: Fix A4.6 Play Integrity decoder — token is JWE-then-JWS, not plain JWS. Rewrote Go and Java to
  show two paths: (A) recommended server-side decode via `playintegrity.googleapis.com/v1/{packageName}:
  decodeIntegrityToken`, (B) local JWE decrypt (RSA-OAEP / A256GCM) then JWS verify against Google JWKS.
- 2026-05: Fix A4.7 Android attestation parser — added mandatory chain validation to a pinned Google
  hardware-attestation root, revocation check against `android.googleapis.com/attestation/status`, and
  enumerated `attestationSecurityLevel` values (0=Software, 1=TEE, 2=StrongBox); extension is parsed only
  after chain trust is established.
- 2026-05: Fix B9 anti-pattern #1 (Java) — annotated the JJWT vulnerable example with a note that
  `parserBuilder()` / `parseClaimsJws()` / `setSigningKey()` are the deprecated 0.10/0.11 API and that
  JJWT 0.12.x uses `parser()` / `parseSignedClaims()` / `verifyWith()`; recommended Nimbus JOSE+JWT for
  cross-version stability.
- 2026-05: Coverage A1.9 — added Passkeys vs security-key WebAuthn clarification: passkeys require
  `userVerification: "required"` and `residentKey: "required"`; security keys are single-device,
  non-syncable, typically pre-listed via `allowCredentials`.
- 2026-05: Coverage A2.8 — added DPoP-Nonce flow per RFC 9449 §8: server issues `DPoP-Nonce` header on
  401 with `WWW-Authenticate: DPoP error="use_dpop_nonce"`, client includes `nonce` claim in next proof;
  added Go snippet showing nonce issuance and rotation.
