# Web, JWT/JOSE and OAuth: the crypto that app developers actually touch

## Why it matters
Most real crypto failures in web systems are not broken AES. They are token-validation mistakes, cookie flags, CSRF gaps and OAuth misconfigurations. This doc covers the browser, JOSE (JWT/JWS/JWE/JWK) and OAuth 2.0 / OIDC layers where a developer writes code that decides "is this request authentic?".

## Core ideas
- **HSTS**: header that tells a browser to use HTTPS only for a host. `max-age=31536000; includeSubDomains; preload` is the usual strong form. Preload-list inclusion is hard to undo, so stage it.
- **Cookie hardening**: `Secure`, `HttpOnly`, `SameSite=Lax|Strict`, and the `__Host-` prefix (forces `Secure`, `Path=/`, no `Domain`).
- **JOSE family**: JWS signed/MACed (RFC 7515), JWE encrypted (RFC 7516), JWK key format (RFC 7517), JWA algorithms (RFC 7518), JWT claims (RFC 7519). Best current practice for JWTs: RFC 8725. JWT access-token profile: RFC 9068.
- **JWKS**: a `{"keys":[...]}` document, normally at the issuer's `jwks_uri`, from which verifiers pick a key by `kid`.
- **Sender-constrained token**: an access token bound to a key the client holds, so a stolen token is useless alone. Two mechanisms: DPoP (RFC 9449) and mutual-TLS-bound tokens (RFC 8705).
- **PKCE (RFC 7636)**: binds an authorization request to the client that made it. `S256` only; never `plain`.
- **WebAuthn / passkeys**: public-key login. The server stores a public key per credential; the private key stays in an authenticator.

## How it works
### The three classic JWT attacks
1. **`alg: none`**: a library sees `"alg":"none"` in the token header and skips verification. Fix: the verifier holds an allowlist of algorithms; the token never chooses.
2. **RS256 to HS256 confusion**: the verifier accepts both. The attacker signs with HMAC using the (public) RSA public key bytes as the secret. Fix: pin the expected `alg` per key, never pass a public key where an HMAC secret is expected.
3. **`kid` injection**: `kid` is a lookup hint, not trusted input. Attacks used path traversal and SQL fragments in file or DB-backed key stores. Fix: validate `kid` against an allowlist or strict format.

Also never honour `jku`, `x5u` or `jwk` headers to fetch or accept keys from a URL or key supplied by the token itself (RFC 7515 sections 4.1.2, 4.1.3, 4.1.5). Keys come only from the configured issuer JWKS.

### Validation order
Verify the signature first, then claims, then act. Required checks: `iss`, `aud` (your client_id or API identifier), `exp`, `nbf`, `iat` with small skew, and `typ` where the profile defines it (`at+jwt` for RFC 9068 access tokens, `dpop+jwt` for DPoP proofs). Missing `aud` validation is the most common silent bug: a token minted for service A is accepted by service B.

### JWKS rotation
Publish the new key beside the old one. Keep the old public key until every token it could have signed has expired (`iat + max token lifetime`), which is later than the moment you stop *signing* with it. Separate "active for signing" from "active for verification". Serve the JWKS over HTTPS and cache with a bounded `max-age`. Always serve public parameters only.

### DPoP in one paragraph
The client generates a key pair and sends a short-lived proof JWT (`typ: dpop+jwt`, public key in the header `jwk`, claims `htm`, `htu`, `iat`, `jti`, optionally `nonce` and `ath`). The access token carries `cnf.jkt`, the thumbprint of that key. The resource server checks the proof signature, method and URL, a tight time window, a **non-empty and not-seen-before `jti`**, and that the proof key thumbprint equals `cnf.jkt`.

### OAuth / OIDC rules of thumb
- Use the authorization code flow with PKCE for every client type. Implicit and password (ROPC) grants are removed from the security BCP (RFC 9700) and the OAuth 2.1 draft.
- Redirect URIs: exact string match. `startsWith` or regex matching enables open-redirect token theft.
- Validate ID tokens: signature, `iss`, `aud` equals your client_id, `exp`, `nonce`.
- PAR (RFC 9126) and RAR (RFC 9396) keep request parameters off the browser front channel. For financial-grade profiles, FAPI 2.0 is the relevant profile [added background].

## Example
Correct allowlist verification with Nimbus JOSE+JWT (Java). The algorithm and key source are fixed by the verifier, not the token.

```java
ConfigurableJWTProcessor<SecurityContext> proc = new DefaultJWTProcessor<>();
JWKSource<SecurityContext> src = JWKSourceBuilder
    .create(new URL("https://issuer.example/.well-known/jwks.json"))
    .retrying(true).build();                      // builder options: verify against your Nimbus version
proc.setJWSKeySelector(new JWSVerificationKeySelector<>(JWSAlgorithm.ES256, src));
proc.setJWTClaimsSetVerifier(new DefaultJWTClaimsVerifier<>(
    new JWTClaimsSet.Builder().issuer("https://issuer.example").audience("api://orders").build(),
    new HashSet<>(Arrays.asList("sub", "exp", "iat"))));
JWTClaimsSet claims = proc.process(token, null);  // throws on bad signature or claims
```

Constant-time comparison of a CSRF token in Go:

```go
import "crypto/subtle"

func csrfOK(headerTok, cookieTok string) bool {
    return subtle.ConstantTimeCompare([]byte(headerTok), []byte(cookieTok)) == 1
}
```

## Pitfalls and misconceptions
- "JWT means encrypted." Most JWTs are JWS: readable by anyone. Do not put secrets in them.
- Long-lived bearer JWTs in `localStorage`: any XSS steals them. Prefer `__Host-` HttpOnly session cookies for browser sessions where practical.
- CORS `Access-Control-Allow-Origin: *` with credentials is invalid; regex origin checks like `.*example\.com` match `evilexample.com`.
- WebAuthn sign counters are unreliable for synced passkeys; do not treat a non-increasing counter as proof of cloning on its own.
- Compressed JWE (`zip`) widens the attack surface; disable it unless needed.
- Calling `UnsafeClaimsWithoutVerification` (go-jose) to peek at claims, then forgetting to verify.

> **Note (source conflict):** The handbook review notes (`REVIEW_part3.md`) call `JWKSet.toJSONObject(true)` a critical private-key leak. The handbook source had already been patched to `toPublicJWKSet().toJSONObject()` and both texts say `true` includes private parameters. In Nimbus JOSE+JWT the boolean parameter is named `publicKeysOnly`, so `true` should *omit* private parameters. Either way, `toPublicJWKSet()` is the unambiguous safe call. Verify against your Nimbus version.

> **Note (source conflict):** Source section A5.5 says EST-coaps (RFC 9148) carries a CBOR-encoded CSR; the reviewer says the CSR stays PKCS#10 DER. The reviewer is right as I understand RFC 9148 (see doc 11). Verify before relying on this.

## Interview questions
1. **How does RS256 to HS256 confusion work and how do you stop it?** The attacker uses the public RSA key as an HMAC key and sets `alg: HS256`. Pin the algorithm per key on the verifier.
2. **Why must a JWKS keep an old key after you stop signing with it?** Tokens signed earlier remain valid until `exp`; removing the key breaks them.
3. **What does DPoP add over bearer tokens?** The token is bound to a client-held key through `cnf.jkt`; each request carries a fresh signed proof, so stolen tokens are unusable without the key.
4. **Why exact-match redirect URIs?** Prefix or regex matching lets an attacker steer the code or token to a host they control.
5. **What claims must a resource server check beyond the signature?** `iss`, `aud`, `exp`, `nbf`, and `typ`/`cnf` where applicable.

## Recap
- The verifier, not the token, decides algorithm and key source.
- Check `aud` and `iss` every time.
- Rotate JWKS with an overlap window sized to token lifetime.
- Use PKCE `S256`, exact redirect URIs, no implicit/ROPC.
- Prefer sender-constrained tokens (DPoP or mTLS) for high-value APIs.
- Cookie flags and CSRF defences are crypto-adjacent and just as important.

## Sources
- `Cryptography_Engineering_Handbook/05_platform_and_secdev.md` sections A1 (Web), A2 (JWT/JOSE), A3 (OAuth/OIDC), A5.5 (EST-coaps)
- `Cryptography_Engineering_Handbook/REVIEW_part3.md` Section 5 issues list
- `Developer-centric cryptography bible request.docx` ("Environment-Specific Guidance / Web")
- Standard references cited above (RFC numbers from general knowledge; verify before relying on them)
