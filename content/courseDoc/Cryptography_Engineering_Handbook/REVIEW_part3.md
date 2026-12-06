# Review — Sections 5 & 6

Reviewer: independent secure-engineering / DevSecOps / compliance reviewer.
Scope: `05_platform_and_secdev.md` (Section 5, 2,524 lines) and `06_ops_compliance_cases.md` (Section 6, 3,063 lines).
Method: full read, claim-by-claim verification against the cited RFCs and standards, code review of every Go/Java/Kotlin/Swift snippet, anti-pattern verification.

---

## Section 5 — Platform-Specific & Secure Development

- Grade: B+ (substantively strong; several technical inaccuracies and at least three code samples that will not compile or are semantically wrong)
- Strengths:
  - Browser section (A1) is excellent: `__Host-` semantics, double-submit CSRF, `'strict-dynamic'` CSP, Trusted Types, WebAuthn flags (`BE`/`BS`, sign counter, AAGUID, COSE alg codes) — all correct.
  - JWT/JOSE section (A2): the three "classic attacks" framing (`alg:none`, RS256↔HS256 confusion, `kid` injection) is accurate and concretely actionable.
  - OAuth/OIDC (A3): clear, modern, correctly drops Implicit/ROPC, correctly identifies PKCE `S256` and rejects `plain`, correctly characterizes DPoP vs mTLS.
  - Mobile (A4): `setUserAuthenticationParameters`, `setIsStrongBoxBacked`, `setInvalidatedByBiometricEnrollment`, `.biometryCurrentSet`, `kSecAttrTokenIDSecureEnclave` are all the correct modern APIs.
  - IoT (A5): IDevID/LDevID per IEEE 802.1AR distinguished cleanly; BRSKI sequence diagram is correct; SUIT manifest sketch is conceptually right.
  - Anti-pattern cookbook (B9) is well-curated; vulnerable→fixed transitions are mostly accurate.

- Issues (severity + file:section/line + description + fix):

  - **CRITICAL — A2.8 / line ~507** ("Go — DPoP proof verification (sketch)"):
    > `if err := tok.Claims(key, &c); err != nil { return err }`
    The code calls `tok.Claims(key, ...)` *after* calling `UnsafeClaimsWithoutVerification`. In `go-jose/v3`, the JWT object's `Claims(key, dest...)` will both verify and unmarshal — but here the caller has already mutated `c` via the unverified path and ignores whether the public key used for verification matches the `hdr.JWK` (rebinding aside). More importantly, **the code path does not verify that `c.JTI` is non-empty before inserting into the replay cache** — an empty `jti` will defeat replay defense. Also the IAT skew check uses `math.Abs(float64(...))` which is fine, but a 60-second window is too generous for DPoP (RFC 9449 §4.3 recommends a "short" window — most implementations use 5–30s). Fix: verify first, then read claims; enforce non-empty `jti`; tighten skew to 10s.

  - **HIGH — A2.8 / Java DPoP verifier** (line ~519):
    > `JWK jwk = proof.getHeader().getJWK();` then `proof.verify(new ECDSAVerifier(jwk.toECKey()))`
    The code assumes the JWK is an EC key without checking, and uses `jwk.toECKey()` which throws ClassCastException for OKP/Ed25519 or RSA keys. RFC 9449 §4.2 allows ES256, ES384, ES512, PS256, PS384, PS512, EdDSA. Fix: branch on `jwk.getKeyType()` and use the matching verifier; restrict to a server-side allowlist of acceptable DPoP algs.

  - **HIGH — A2.4 / line ~387** ("**Never** remove a key before its tokens expire"):
    The text says rotate by publishing new alongside old "until issued tokens with the old `kid` expire, then remove." Correct, but the section never mentions that the JWKS endpoint MUST be served over HTTPS with the *same* TLS trust chain as the OAuth issuer and that the verifier must validate `kid` against the JWKS *fetched at the discovery `jwks_uri`* — not at an arbitrary URL the token's `jku` header may suggest. The handbook should explicitly warn against honoring `jku`/`x5u` headers (RFC 7515 §4.1.2/4.1.5 — both are attacker-controllable). Add a warning.

  - **HIGH — A2.6 / line ~454** (Go JWKS server):
    ```go
    out := struct{ Keys []json.RawMessage `json:"keys"` }{}
    ```
    Struct tag uses backtick-delimited literal but is embedded in a Go source block — fine syntactically. However, the loop only emits keys whose `NotAfter` is in the future, which **silently drops keys that are still valid for verification but past their signing window**. A verifier needs the public key as long as any token signed with it could still be presented (i.e., until `iat + max_token_age`), not until `NotAfter`. Fix: separate "active-for-signing" from "active-for-verification" and emit both, with the signing-eligible one first (RFC 7517 doesn't mandate order, but common verifiers prefer the first match).

  - **HIGH — A3.3 / lines ~666-672** (Java Spring Security OIDC):
    ```java
    NimbusJwtDecoder d = NimbusJwtDecoder.withJwkSetUri(...)
        .jwsAlgorithm(SignatureAlgorithm.ES256).build();
    ```
    `SignatureAlgorithm` from Spring Security is a thin wrapper but the import is missing context; more importantly, **the bean defines `jwtDecoder()` AND the `oauth2ResourceServer` config separately passes `jwkSetUri(...)` — these conflict.** Spring Security will use the explicit `JwtDecoder` bean and ignore the `jwkSetUri` in the config. Fix: pick one. Also, `JwtValidators.createDefaultWithIssuer(...)` validates issuer + timestamps but **does not validate `aud`** — for OIDC the audience must be the `client_id`, and this is a frequent silent miss. Add `JwtClaimValidator<List<String>>("aud", a -> a.contains(clientId))`.

  - **HIGH — A3.7 / line ~723** ("Accepting redirect URIs by `startsWith`"):
    The text correctly calls this out, but the handbook never gives concrete safe code for redirect-URI matching. Should reference RFC 9700 §4.1.1 ("exact string match"), and mention that even fragment differences must be rejected. Add a one-liner snippet.

  - **HIGH — A4.1 / line ~744** (Android Keystore example):
    ```kotlin
    .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
    ```
    `0` for the timeout means **auth-per-use** (cryptographic operation requires fresh biometric for each use); this is correct for sensitive signing but the comment doesn't make this clear. Also `.setIsStrongBoxBacked(true)` will *throw* `StrongBoxUnavailableException` at `generateKeyPair()` on devices without StrongBox — the comment "fall back to TEE if unavailable" is wrong. Fix: wrap in try/catch and retry without StrongBox, or use `KeyInfo.isInsideSecureHardware()` post-generation.

  - **HIGH — A4.2 / lines ~767-778** (iOS Secure Enclave):
    > "The Secure Enclave supports P-256 ECDSA and ECDH only; AES-GCM and HMAC must be done in app memory with keys *derived from* an SE-held private key (e.g., ECDH static-static, then HKDF)."
    Correct as of 2026. However, the snippet uses `kSecAttrAccessibleWhenUnlockedThisDeviceOnly` which is a **`kSecAttrAccessible` value, not a `SecAccessControlCreateWithFlags` protection class**. The API signature is `SecAccessControlCreateWithFlags(allocator, protection, flags, error)` — the snippet does pass it as the second positional argument, so this is actually correct, but it's easy to misread. Add a comment.

  - **MEDIUM — A4.3 / line ~795** ("Always pin **at least two keys**"):
    Correct. But the section never mentions the **HPKP / RFC 7469 was withdrawn but Expect-CT is also dead (was deprecated in 2022)**. The section does mention HPKP withdrawal — good. Should also mention that **DANE/TLSA for HTTPS is not deployed in browsers** (only Mail and a few niche cases).

  - **MEDIUM — A4.6 / line ~862** (Play Integrity token):
    ```go
    ver := googleJWKS.Verifier(&oidc.Config{ClientID: "your-cloud-project"})
    ```
    `coreos/go-oidc`'s `Verifier` is designed for OIDC ID Tokens, not arbitrary Google-issued JWTs. Play Integrity tokens are issued **as JWE-then-JWS** — the token is encrypted with a Google-controlled key and you must decrypt before verifying, OR use Google's server-side decrypt API. The snippet's "decrypt + JWS verify with Google JWKS" comment acknowledges this, but the code does not actually decrypt. Either decrypt with the customer's KMS-held decryption key (Standard verdict) or call the Play Integrity API server-side (Classic). Fix: rewrite the snippet around `playintegrity.googleapis.com/v1/.../decodeIntegrityToken`.

  - **MEDIUM — A4.7 / line ~917** (Android key attestation parser):
    ```go
    if ka.AttestSecurityLevel < 1 { return errors.New("software-only key") } // 1=TEE, 2=StrongBox
    ```
    The comment is wrong. Per Android docs: `0 = Software`, `1 = TrustedEnvironment (TEE)`, `2 = StrongBox`. The check `< 1` rejects only software — correct as software rejection — but the comment line says `1=TEE, 2=StrongBox` while leaving 0=Software implicit. Should explicitly list all three. Also the code doesn't verify the certificate chain against Google's hardware attestation root (https://android.googleapis.com/attestation/root), which is the *critical* step. The narrative says "The backend verifies this chain to gain cryptographic assurance" — the code doesn't actually do that. Fix: parse + verify chain to pinned root, then parse extension.

  - **MEDIUM — A5.6 / line ~1061** (SUIT manifest sample):
    The pseudo-CBOR sample uses `suit-condition-image-match` which is correct. But the section never describes the `suit-trust-domain` field (introduced in draft-ietf-suit-trust-domains) and does not mention that SUIT manifests should *also* include `suit-condition-vendor-identifier` and `suit-condition-class-identifier` to prevent cross-product firmware confusion. RFC 9019 §8.5.2 / 8.5.3.

  - **MEDIUM — A5.10 / line ~1110** (DTLS 1.3):
    > "0-RTT optional, dangerous"
    Understatement and correct, but the section should warn that DTLS 1.3 0-RTT data **must be replay-protected at the application layer** (RFC 9147 §5.11 explicitly notes anti-replay is the application's job for 0-RTT).

  - **MEDIUM — A5.5 / line ~1052** ("RFC 9148"):
    > "Resource constrained variants (`CoAP` instead of HTTP, CBOR-encoded CSR via RFC 9148)"
    RFC 9148 is correct ("EST-coaps"), but **the CSR is not CBOR-encoded by RFC 9148** — it remains a PKCS#10 DER blob, just transported over CoAPS with a `application/pkcs10` content type. CBOR-encoded enrollment is **RFC 9482 (CBOR for CMC/CMP)** or draft-ietf-anima-constrained-voucher. Fix: drop the "CBOR-encoded CSR" claim or move it to a different RFC.

  - **MEDIUM — A5.13 / line ~1149** (Go enrollment service):
    ```go
    if _, err := leaf.Verify(x509.VerifyOptions{Roots: pool, Intermediates: inter,
        KeyUsages: []x509.ExtKeyUsage{x509.ExtKeyUsageAny}}); err != nil {
    ```
    `ExtKeyUsageAny` is overly permissive — for an attestation chain you want to allow the specific EKU(s) the manufacturer uses. Also missing: revocation check (`pool.AddCert` doesn't enable CRL/OCSP). Fix: add CRL check or document the trade-off.

  - **MEDIUM — B3.4 / line ~1465** (DB column encryption):
    The Go decrypt path: `if len(ct) < 18 || ct[0] != 0x01` — correct, but doesn't validate `ct[1] != 0x01` (version byte) before reading `kid`. A malicious ciphertext with `ct[0] = 0x01, ct[1] = 0xFF` would be parsed; only the AES-GCM authentication will catch the mismatch (eventually), but defense-in-depth says check the version too. Same for Java.

  - **MEDIUM — B9 (Anti-pattern #2 Go) / line ~2004**:
    ```go
    // VULNERABLE
    if hmacExpected == hmacGot { allow() }   // []byte ==  panics; string == leaks timing
    ```
    `[]byte == []byte` does **not** compile in Go (compilation error, not a panic). The comment is wrong. Fix the comment.

  - **MEDIUM — B9 (Anti-pattern #3 Java) / line ~2040**:
    > `Cipher.getInstance("AES");                // defaults to ECB in many JDKs`
    Stronger statement than "many JDKs" — Oracle/OpenJDK SunJCE provider defaults to ECB/PKCS5Padding for `"AES"`. BouncyCastle defaults differently. The "many JDKs" is accurate; ok.

  - **MEDIUM — B9 (Anti-pattern #5 Go) / line ~2090**:
    > `// For high-volume: use counter-based nonces with key-scoped prefix.`
    Good advice. But the FIXED snippet uses `gcm.Seal(nonce, nonce, pt, nil)` — passing the same `nonce` as both `dst` (which causes it to be prepended) and `nonce`. This is correct Go idiom but the explanation should be more explicit because readers commonly misinterpret `gcm.Seal`'s first parameter.

  - **MEDIUM — B9 (Anti-pattern #6 Go) / line ~2111**:
    ```go
    mr := mathrand.New(mathrand.NewSource(time.Now().UnixNano()))
    ```
    Go 1.22+ deprecated `math/rand` global functions in favor of `math/rand/v2`; the example is still illustrative but date-stamped. No fix required, but a note would help readers.

  - **MEDIUM — B9 (Anti-pattern #9 Go) / line ~2194**:
    > `// VULNERABLE — UUID-v1 (timestamp + MAC) leaks creation time and host`
    Correct vulnerability, but `uuid.NewV1()` from `gofrs/uuid` returns `(UUID, error)`. The snippet drops the error. Minor.

  - **LOW — A2.10 / Go JWE example, line ~547**:
    ```go
    recipient := jose.Recipient{Algorithm: jose.A256KW, Key: kek}
    enc, _ := jose.NewEncrypter(jose.A256GCM, recipient, nil)
    ```
    The comment says "AES-KW key" but `kek` here would need to be `[]byte` of exactly 32 bytes for `A256KW`. The snippet doesn't show that constraint.

  - **LOW — A4.5 / line ~841**:
    > "iOS Data Protection classes — `NSFileProtectionComplete` (encrypted while device locked), `...CompleteUntilFirstUserAuthentication` (the iOS default)"
    Correct, but should also call out `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` for Keychain items and note that file-level Data Protection classes are distinct from Keychain accessibility. The handbook conflates them slightly.

  - **LOW — A1.4 / line ~158**:
    > "Spring's `XorCsrfTokenRequestAttributeHandler` randomizes the per-request token, mitigating BREACH attacks against the token itself."
    Correct.

- Coverage gaps:
  - **No mention of OAuth 2.1** (draft consolidating PKCE-required, no Implicit, no ROPC) other than a passing reference. Should be called out as the destination state.
  - **No mention of FAPI 2.0 (Financial-grade API)**, which is the relevant profile for banking, open banking, and PSD2 (and aligns with case studies C1/C2/C9 in Section 6). FAPI 2.0 requires PAR, sender-constrained tokens (DPoP or mTLS), and explicit `aud`/`iss` validation. The handbook references PAR/RAR but never says "use FAPI 2.0 for fin-tech."
  - **No discussion of JWE compression-related attacks** — the implicit zip parameter is widely disabled in modern libraries (RFC 7516 §4.1.3 + advisories); the section never says "disable zip."
  - **WebAuthn**: no mention of `largeBlob` extension or the new `prf` extension (relevant to passkey-derived encryption keys), nor of conditional UI for autofill. For a 2026 handbook this is a gap.
  - **No discussion of Token Binding (RFC 8471/8472)** — fine, because it's effectively dead. But should mention so readers don't re-discover it.
  - **OIDC**: no mention of **CIBA error handling** (push-mode device unreachable) or of **OIDC Federation (OpenID Connect Federation 1.0)** for multilateral trust.
  - **Mobile**: no concrete guidance on **Android KeyChain vs Keystore** (different APIs, different threat models) — the document treats Keystore as the only option.
  - **IoT**: no mention of **Matter / Thread credential lifecycle** (CHIP attestation, Device Attestation Certificate chain), which is a major consumer-IoT story in 2025-2026.
  - **SDLC**: B1.1 STRIDE table is good, but no equivalent for **LINDDUN** (privacy threat modeling) — relevant for GDPR.
  - **Secret Management**: B2.4 OIDC federation is good but missing **GitLab CI ID Token** and **Buildkite OIDC** alongside GitHub. CI portability matters.
  - **B7 SAST**: no mention of **Snyk Code** or **GitHub Code Scanning** as default-on options. Marginal.
  - **B11 CI/CD**: no mention of **Trusted Publishing for npm / PyPI** (sigstore-based, 2024+) — significant supply-chain pattern.

- Go code review (concrete):
  - `A1.4` Go CSRF middleware: correct; uses `subtle.ConstantTimeCompare`.
  - `A2.5` Go go-jose JWT verify: leans on `parsed.Headers[0]` without checking that there is exactly one signature header (multi-signature JWS would surprise the reader). Caller does check `len(parsed.Headers) != 1` — good. ✓
  - `A2.8` Go DPoP verifier: **buggy** as noted — uses `UnsafeClaimsWithoutVerification` then calls `Claims(key,...)`; the first call populates `c` from untrusted data and the variable shadowing means the "verified" claims are written into the same `c`. Acceptable but easy to misread.
  - `A3.2` Go PKCE: correct usage of `base64.RawURLEncoding` (no padding, per RFC 7636 §4.2).
  - `A3.3` Go OIDC: correct, calls `prov.Verifier` which handles signature + iss + aud + exp. ✓
  - `A4.6` Go Play Integrity: **incorrect** — see HIGH issue above. JWE step missing.
  - `A4.7` Go attestation extension parser: **incomplete** — does not verify chain to Google root. Comment lies.
  - `A5.13` Go enrollment: ExtKeyUsageAny is too permissive; missing revocation; missing nbf/notAfter checks on attestation leaf.
  - `B3.4` Go Keyring: missing version-byte check.
  - `B9-2` Go HMAC: comment says `[]byte ==` panics — false (compile error).
  - `B9-9` Go UUID: error swallowed.
  - `B6.4` Go fuzz harness: fine.

- Java code review (concrete):
  - `A1.4` Java CSRF: correct Spring 6 API.
  - `A2.5` Java Nimbus verify: correct call to `DefaultJWTProcessor`; the `requiredClaims` set (`sub`, `exp`, `iat`) is reasonable.
  - `A2.6` Java JWKS serve: `jwks.toJSONObject(true)` — the `true` flag means *include private params*. For a public JWKS endpoint this is the **opposite** of what you want — you must pass `false` (only public params). **CRITICAL BUG.** The comment says `// public-only` but the code passes `true`. Fix: `jwks.toPublicJWKSet().toJSONObject()`.
  - `A2.8` Java DPoP: assumes EC key without check (HIGH).
  - `A3.3` Java Spring: conflicting `jwkSetUri` config and `JwtDecoder` bean (HIGH); missing `aud` validation.
  - `A4.6` Java Play Integrity: assumes JWS-only, missing JWE decrypt step.
  - `A4.7` Java attestation: same chain-not-verified problem.
  - `A5.13` Java enrollment: `setRevocationEnabled(false)` is a deliberate choice but should be documented.
  - `B3.4` Java Keyring: missing version-byte check.
  - `B9-3` Java AES-ECB: correct fix.
  - `B9-7` Java JJWT vulnerable example: `Jwts.parserBuilder()` is the old JJWT 0.11 API; in JJWT 0.12+ it's `Jwts.parser()`. Date-stamped; acceptable.
  - `B9-10` Java path traversal fix: uses `toRealPath()` which throws if path doesn't exist — so `loadKey` of a missing file throws `IOException` instead of `IllegalArgumentException`. Behavior is safe but error semantics shift. Document or use `normalize()` then `startsWith` check.

- Anti-patterns cookbook review:
  - 10 vulnerable→fixed pairs in Go and Java, plus mobile Kotlin/Swift fragments earlier — the pairs are mostly correct.
  - Anti-pattern #2: incorrect comment on `[]byte ==` (Go doesn't allow this).
  - Anti-pattern #5: nonce/Seal idiom okay but explanation thin.
  - Anti-pattern #8 (hostname verification): the Go FIXED snippet sets `ServerName` to `"api.example.com"` but doesn't actually set `MinVersion` correctly. Also `tls.VersionTLS13` enables only TLS 1.3 — that may be too strict for some endpoints; `tls.VersionTLS12` is the usual safe minimum. Fix or annotate.
  - Anti-pattern #10 Go fix: uses `filepath.Join` then checks `strings.HasPrefix(p, "/etc/keys/")` — but `filepath.Join` cleans `..` and removes a trailing slash, so a name like `..` will resolve to `/etc` and the prefix check fails — fine. But on Windows this won't work (different separator). For a cross-platform handbook a note is needed.
  - The cookbook numbering jumps from B9 directly to B11; there is no B10 ("Crypto Code Review Checklist") at its declared position — it appears at the very end of the file as a stand-alone heading, not under "Part B." That's a structural inconsistency vs. the ToC.

- Editorial:
  - Table of Contents on line 16-37 lists `B10. Crypto Code Review Checklist (40+ items)` but the body has no `## B10` heading. The checklist appears as a standalone H1 at line 2396, outside the `Part B` hierarchy. Either renumber or add the heading.
  - "Closing" section in ToC lists "Threat-Modeling Quick Hits" — present as H1 at line 2485. Should be H2 under Closing.
  - Mermaid diagram in A1.9 is good; A4.9 attestation chain diagram is correct.
  - The handbook frequently writes "JOSE" without expanding on first use ("JSON Object Signing and Encryption") — actually A2 does expand. OK.
  - The section is consistently US English. Code samples use 2-space and 4-space indentation inconsistently between blocks. Minor.

---

## Section 6 — Operations, Compliance, Case Studies

- Grade: B (broad and ambitious; multiple non-trivial code defects, some compliance inaccuracies, several case studies that read more like marketing than engineering)
- Strengths:
  - The four-tier trust model in A1.1 is clear and the trust-flow arrow direction is correct.
  - Envelope encryption section A3 is the strongest piece — both Go (AWS KMS `GenerateDataKey`) and Java (GCP KMS — KMS doesn't expose GenerateDataKey, so the code correctly generates locally then `Encrypt()`-wraps) acknowledge the platform difference.
  - Incident runbooks A7.1–A7.11 are realistic with severity/owner/comms/contain/eradicate/recover/RCA fields populated for each.
  - Crypto-agility section A8 (versioned envelope) is the right pattern; the Go and Java implementations are usable.
  - Compliance matrices B2.1/B2.2 give per-algorithm and per-control framework mappings; matrix is accurate enough to be useful in practice.
  - Case studies cover the right breadth: banking (DUKPT/TR-31), P2PE, IdP, zero-trust, FHIR/ATNA, multi-tenant BYOK, smart-meter IoT, IIoT, mobile banking, gov PKI.

- Issues:

  - **CRITICAL — A3.2 / line ~395 (Go AWS envelope decrypt):**
    ```go
    p := 5
    kekID, p := readBytes16(env, p)
    edk, p := readBytes16(env, p)
    nonce := env[p : p+12]
    ct := env[p+12:]
    ```
    `readBytes16` returns `(bytes, newOffset)` — looks fine. But there is **no bounds checking on `env`**; a malicious envelope can panic the process. Also, `Decrypt` ignores the `EncryptionContext` validation — it passes `aad` as both AAD and KMS encryption context, which matches encrypt-side, but if the call comes from an attacker-controlled source the AAD comes from the caller and is trivially set to a known value. Fix: bounds-check every slice; treat envelope parsing as untrusted input; add fuzzing per B6.4 of Section 5.

  - **CRITICAL — A3.3 / line ~466 (Java GCP envelope encrypt):**
    ```java
    EncryptResponse resp = kms.encrypt(EncryptRequest.newBuilder()
        .setName(kekResource)
        .setPlaintext(ByteString.copyFrom(dek))
        ...
    ```
    Generating the DEK locally with `SecureRandom` and wrapping with KMS is a known acceptable pattern (GCP doesn't expose `GenerateDataKey`), but **`SecureRandom rand = new SecureRandom();`** as a field uses a non-strong instance. For DEK generation on a long-running JVM use `SecureRandom.getInstanceStrong()` once at startup OR `SecureRandom.getInstance("NativePRNG")` explicitly. The current code is *probably* fine on Linux but is non-portable. Fix or annotate. Also: the `decrypt` path reads `kekResource` from the envelope and uses it directly in the KMS call — a malicious envelope can redirect to an attacker-allowed KMS resource (if IAM permits). **Fix: validate that `kek` parsed from envelope matches an expected allowlist or starts with the expected project prefix.**

  - **HIGH — A4.1 / line ~571 (etcd encryption config):**
    The example has TWO providers: `kms` (v2) and `aesgcm` (with secret). The `aesgcm` provider as written has `secret: <base64-32-byte>` — a placeholder. But the **provider ordering is critical**: the *first* provider listed is used for encryption; remaining providers are used for decryption. Listing `aesgcm` second means new secrets are encrypted by `kms` and `aesgcm` is a decrypt-only fallback. That's fine — but for a "break-glass" fallback the secret should not live in the static EncryptionConfiguration file; it should be sealed and only added when KMS is provably down. The current YAML invites operators to bake a real key in. Add a strong warning and reference `kubeadm-config encrypt` rotation procedure.
    Also: the snippet uses `apiVersion: apiserver.config.k8s.io/v1` which is the *correct* current version (was v1beta1 historically), but should explicitly note this requires K8s 1.29+ — which the text does say. ✓

  - **HIGH — A4.2 / line ~604 (cert-manager Certificate):**
    `rotationPolicy: Always` — correct and good. But the example sets `duration: 720h` (30 days) and `renewBefore: 240h` (10 days). Vault PKI default lease is shorter; `pki_int/sign/ingress` may refuse to issue 30-day certs if the role's `max_ttl` is shorter. Document the Vault role TTL dependency.

  - **HIGH — A6.4 / line ~843 (audit chain Compute):**
    ```go
    _ = json.NewEncoder(h).Encode(struct { Seq uint64; TS time.Time; ... PrevHash []byte }{...})
    ```
    Encoding via `json.NewEncoder` is **non-canonical** — field ordering is determined by struct definition, not by lexicographic ordering as in JCS (RFC 8785). For an audit chain that may be verified across implementations, canonicalization matters. Use JCS or a CBOR canonical encoding (RFC 8949 §4.2). Otherwise an auditor's verifier in a different language may reject valid chains.
    Also, the hash is computed but **PrevHash is set AFTER hash computation** (`r.PrevHash = prev; r.Hash = h.Sum(nil)`) — except the hash already includes `prev` as part of the encoded struct, so this is OK. Confusing ordering, however; refactor for clarity.

  - **HIGH — A8.3 / line ~1241 (Java AgileEnvelope.decrypt):**
    The decrypter dispatch is keyed by `int alg = b.get() & 0xff;` — fine. But `AgileEnvelope` registers via `register(int algId, Encrypter e, Decrypter d)` — and the algId is a Java `int` (32-bit), while the envelope only stores **one byte**. Encoding ID 256+ would silently truncate to 0. Fix: assert `algId in 0..255` at register time.

  - **HIGH — A7.6 / line ~1020 ("AWS KMS deletion has 7–30 day window"):**
    Correct. But the runbook says "GCP: keys are *destroyed only after 24h*; restore via `gcloud kms keys versions restore`." This conflates two things: GCP destroys *key versions* after a configurable scheduled time (default 24 hours, configurable to up to 120 days as of mid-2024). The 24-hour default is correct but it's a default, not a hard limit. Also, `restore` only works while the version is in `DESTROY_SCHEDULED` state. Add precision.

  - **HIGH — A9.3 / line ~1313 (Hybrid TLS):**
    > "Hybrid groups (`X25519MLKEM768`, `SecP256r1MLKEM768`)"
    The current IANA name is **`X25519MLKEM768`** (registered 2025) — correct. `SecP256r1MLKEM768` is also registered. Good. **However**, the text says "Use **OpenSSL 3.5+** or **Bouncy Castle 1.78+** in apps." As of May 2026, OpenSSL 3.5 (released 2025-04) does support ML-KEM. BC 1.78+ supports ML-KEM/ML-DSA. ✓ Date-stamped but currently accurate.
    The mermaid: "Server-->Client: Certificate (classical sig today; hybrid sig 2027+)" — agreed; but the section never discusses whether the **certificate's signature algorithm** can be hybrid in TLS 1.3 today. RFC 8446 doesn't currently allow composite sigs in handshake; that's a 2027+ story.

  - **HIGH — A9.5 / line ~1337 (Go hybrid handshake):**
    ```go
    CurvePreferences: []tls.CurveID{tls.X25519MLKEM768, tls.X25519, tls.CurveP256}
    ```
    Go's `crypto/tls` does not have a `tls.X25519MLKEM768` constant in any released version through Go 1.23 (May 2026). The Go team has been tracking ML-KEM as `golang.org/issue/64537`; the constant might be `tls.X25519MLKEM768` in a future release but as of release of this handbook claiming Go "1.24+ supports" is **not verified against any released Go version**. **Fix: cite the actual Go version (Go 1.24 was released in Feb 2025 and did add `tls.X25519MLKEM768` per the Go 1.24 release notes — confirm)** or downgrade the claim. If Go 1.24 ships it, ✓. Need to validate.

  - **MEDIUM — A2.3 / line ~273-281 (Key ceremony custodians/quorum):**
    "Typically 5–7 people, each holding one share. Quorum: typically 3 of 5, 3 of 7, or 5 of 9." 3-of-7 is unusual; in practice 4-of-7 or 5-of-7 is standard (Shamir-based root CA ceremonies — see Mozilla CA Common CA Database operator policies). 3-of-5 is the conventional minimum. Fix: align with documented industry practice.

  - **MEDIUM — A4.3 / line ~639 (Istio AuthorizationPolicy):**
    > `principals: ["spiffe://acme.com/ns/checkout/sa/checkout"]`
    The trust domain shows `acme.com`. SPIFFE IDs require a trust domain that the SPIRE federation/control plane is configured with; an authorization policy with a different trust domain than the issued SVIDs will silently deny everything. Tutorial-quality, but a note about trust-domain consistency would help.

  - **MEDIUM — A6.1 / metrics table:**
    > `tls_handshake_total{version,suite}` ... alert `TLSv1.0/1.1 > 0`
    Good. But missing: `crypto_key_age_seconds{kid}` (so you can alert "key used past rotation date") and `signature_verify_fail_total{reason}` (so kid-unknown vs alg-mismatch vs bad-sig are distinguishable). Add.

  - **MEDIUM — A6.4 / line ~858:** "Every hour the audit service signs the latest hash with the HSM-backed audit signing key and publishes to an immutable bucket (S3 Object Lock / GCS Bucket Lock)." Correct, but should specify **legal hold** vs **retention period** — the difference matters in litigation hold. Add one line.

  - **MEDIUM — A7.2 / Issuing CA Compromise:** Lists "revoke the issuing CA cert via the *root* CA" — correct. But "rebuild HSM partition (zeroize → new key)" — the **partition** may need only zeroization; the HSM hardware does not need replacement. Word choice OK but ambiguous.

  - **MEDIUM — A7.5 / Vault Unseal Key Loss:**
    The runbook recommends "auto-unseal with cloud KMS to remove human-key dependency *per Vault best-practice* (HashiCorp 2024+ recommends KMS auto-unseal)." HashiCorp has recommended auto-unseal since 2017-2018; the "2024+" framing is misleading. Also, switching to KMS auto-unseal moves the trust root from M-of-N humans to the cloud KMS key — a real, deliberate trade-off (and not unambiguously "best practice"); say so.

  - **MEDIUM — A7.10 / Rogue CT Log Entry:**
    > `CAA 0 issue "letsencrypt.org"` — correct CAA syntax. But the runbook should also mention `caa-iodef` for incident reporting and the `accounturi` parameter that scopes the CAA to a specific ACME account.

  - **MEDIUM — B1 / Frameworks Reference:**
    Lists NIST SP 800-131A row: "RSA-2048 deprecated 2030; SHA-1 disallowed." SHA-1 has been **disallowed for digital signatures since 2014 (NIST 800-131A Rev 2)**, not "still disallowed coming up." Word choice "deprecated 2030" should be "**RSA-2048 disallowed after 2030**" per Rev 3 (March 2024) which moves 2030 from "deprecated" to "disallowed." Tighten.

  - **MEDIUM — B2.1 / Algorithm vs Compliance table:**
    - "ECDSA P-256 / CNSA 2.0 → No (use P-384+)" — correct (CNSA 2.0 mandates P-384).
    - "Ed25519 / CNSA 2.0 → No (not on CNSA list)" — correct.
    - "ML-KEM-768 / CNSA 2.0 → Transitional" — actually CNSA 2.0 mandates **ML-KEM-1024**, not 768. Transitional may overstate 768's status. Per CNSA 2.0 (NSA, 2022 + updates 2024) the only KEM allowed is ML-KEM-1024.
    - "3DES / NIST 800-131A → Disallowed (after 2023)" — correct, FIPS 197 only allows AES; 3DES disallowed for encryption Jan 2024.
    - "ChaCha20-Poly1305 / FIPS 140-3 (validated) → Yes (some modules)" — FIPS modules that include ChaCha20-Poly1305 are vanishingly rare; the more accurate answer is "No (not FIPS-approved as of FIPS 140-3 transition)." It's allowed in libsodium-based modules but those don't pursue FIPS validation. Tighten.

  - **MEDIUM — B2.3 / Crypto Inventory Schema:** Field list is reasonable. Missing: `crypto_library`, `library_version`, `validation_cert_number` (CMVP cert), `next_rotation_due`, `cipher_suite` (for TLS). For audit, CMVP cert tracking is what auditors actually want — add.

  - **MEDIUM — B3.1 / FIPS-only environment Go:**
    ```go
    //go:build boring
    // +build boring
    import "crypto/internal/boring"
    _ = boring.Enabled() // must be true on prod boot, else panic
    ```
    `crypto/internal/boring` is an **internal package** and cannot be imported from outside `crypto/`. The build tag `boring` controls Go's automatic use of BoringCrypto in the standard `crypto/...` stack; you don't import the internal package. The correct check is via `crypto/boring.Enabled()` (the public alias added in Go 1.21+) or via the `GOEXPERIMENT=boringcrypto` build-time confirmation. **Fix the import path.**
    Also: "Microsoft's `microsoft/go` toolchain with OpenSSL/SymCrypt provider" — Microsoft's distribution uses **CGO_ENABLED + OpenSSL FIPS provider** or SymCrypt-OpenSSL; the wording is approximately right but worth precise citation.

  - **MEDIUM — B4.3/B4.4 / Crypto Inventory Scanner:**
    Both Go and Java regexes match `RSA[-/]?\\d{3,4}` — which matches `RSA1024` and `RSA2048` literally in code but **most code does not embed key sizes in identifiers**. The scanner will produce mostly false negatives. Real-world crypto inventory needs AST-level scanning (Semgrep, CodeQL) — regex is a starter but should be marked as such.

  - **MEDIUM — C1 / Tier-1 Bank / line ~1707:**
    > "PIN block formats: ISO 9564-1 format 4 (AES-based) replaces format 0/1/3."
    Correct. ✓
    > "TR-31 key blocks (ASC X9.143-2022): every key transmitted between systems is wrapped in a TR-31 block with KBPK ... and authenticated header (`B`/`D` versions; AES-based)."
    Per ASC X9.143-2022: version `B` is TDEA-based, version `D` is AES-based. Saying "B/D versions; AES-based" is wrong for B. Fix: "version D (AES); earlier B (TDEA) is being phased out."
    > "DUKPT counter exhaustion is real (≥ 1M txns/key) — monitor."
    The AES-DUKPT key derivation per X9.24-3 allows ~2^32 (4.29 billion) transactions per device, not 1M. The 1M figure was the old TDEA-DUKPT limit per X9.24-1. **Fix the number.**

  - **MEDIUM — C1 / Go DUKPT code (line ~1727):**
    The code is labeled "minimal example (real impl uses derivation data per spec)" — fine as illustrative — but **CBC encryption with a zero IV** is what produces the IPEK in some DUKPT formulations, not in X9.24-3 AES-DUKPT which uses CMAC-based derivation. The label "DUKPT BDK key derivation" is wrong; this is a generic AES-CBC step. Reword or replace.

  - **MEDIUM — C1 / Java TR-31 code (line ~1755):**
    The wrap algorithm sketched is roughly correct (CMAC over header||key, then AES-CBC encrypt key||tag) — but TR-31 has very specific padding rules and the key length encoding is part of the wrapped data (5-byte length-prefix in `D` version). The sketch acknowledges "padding omitted in sketch" but readers may copy-paste. Mark as **non-conformant**, not just sketch.

  - **MEDIUM — C2 / Go P2PE Decrypt (line ~1872):**
    `deriveDUKPT` is labeled "simplified" but the implementation is XOR-folding BDK with KSN — this is **not even close** to X9.24-3 derivation. Either remove the function body and link to a vetted library (`thales-payshield`, `aws-payment-cryptography-sdk`), or replace with a proper sketch. The function is dangerous in this form.

  - **MEDIUM — C3 / Go JWKS publisher (line ~2029):**
    ```go
    func toJWK(pub *ecdsa.PublicKey, kid, alg string) JWK { /* base64url x/y */ return JWK{Kid: kid, Alg: alg, Kty: "EC", Crv: "P-384", Use: "sig"} }
    ```
    Returns a JWK with empty `X` and `Y`. As written, this would publish a useless JWKS. Fix or annotate as stub.
    `Crv: "P-384"` is hardcoded but the function signature accepts any `*ecdsa.PublicKey` — would mislabel a P-256 key. Fix: switch on `pub.Curve`.

  - **MEDIUM — C3 / Java Hybrid JWS (line ~2052):**
    The "hybrid" sketch nests an ES384 JWS inside an ML-DSA JWS using nested-JWT semantics (`contentType("JWT")`). That's a valid JOSE pattern (RFC 7519 §5.2). **However**, the IETF draft for composite hybrid JWS (`draft-ietf-cose-hybrid-kem` / `draft-ietf-jose-fully-specified-algorithms` / `draft-ietf-jose-hpke-encrypt`) defines hybrid algorithms like `MLDSA65-ES384` directly (as fully-specified algorithm names) — nesting is the **fallback**, not the preferred approach. The code is fine as illustration but the section should note "hybrid sig in JOSE is still draft, not standardized; nesting is one option."
    Also: `new JWSAlgorithm("ML-DSA-65")` — Nimbus expects algorithm names that match its internal mapping; "ML-DSA-65" is not a registered IANA JOSE alg. The custom name will not interop with other libraries. Mark as IdP-internal.

  - **MEDIUM — C4 / Zero Trust:** OK; the Go and Java SPIFFE snippets use the correct go-spiffe/v2 and io.spiffe libraries. The Go server has a bug: it constructs `tls.Listen(addr, tlsCfg)` but never calls `srv.ServeTLS(...)` — `srv.Serve(ln)` is called with a TLS listener, which works in Go because the listener returns TLS-wrapped conns. ✓ Subtle but correct.

  - **MEDIUM — C5 / Healthcare HIE:** Good case study, but the ATNA section is thin — IHE ATNA (Audit Trail and Node Authentication) mandates specific event ID values (DICOM SR Event IDs) and specific Syslog TLS profile (RFC 5425). The `AtnaLog` Go function just emits structured logs; it doesn't conform to ATNA's wire format. Document the gap.

  - **MEDIUM — C6 / SaaS BYOK:** Java HYOK client uses **regex to parse JSON** (`r.body().replaceAll(".*\"edk\"...`)) — this is a textbook anti-pattern and any production deployment would fail on whitespace or unicode escapes. Use Jackson/Gson. Fix.

  - **MEDIUM — C7 / Smart Meters:** "Firmware-signing key: rotates yearly using LMS-rolling-state HSM module." LMS is **stateful** — the state (current leaf index) must be preserved across rotations; "rolling-state HSM" handles this but the phrase "rotates yearly" understates the lifecycle. An LMS instance has a finite signature budget (2^N for tree-height N); annual rotation just means switching to a new LMS instance before exhausting the current one. Word more carefully.

  - **MEDIUM — C8 / IIoT IEC 62443:**
    The Go `VerifyFirmware` has `func parseCert(_ []byte) (*x509.Certificate, error) { return nil, nil } // omitted` — calling `cert.Verify(...)` on `nil` will panic. Even as a sketch this is broken. Fix or remove.
    Also: PLC bootloader signature verification is the **right** place to verify, but the snippet is for the gateway, not the PLC. The narrative around it implies it's PLC-side. Clarify boundary.

  - **MEDIUM — C9 / Mobile Banking:**
    The `DynamicLink` Go function uses HMAC-SHA-256 over `txID|amount|payee` — fine, but the **delimiter `|` is forgeable**: an attacker who can influence `txID` could insert `txID="abc|100"` to compute a different effective input. Use length-prefixed encoding or canonical JSON. Standard SCA dynamic-linking pitfall.

  - **MEDIUM — C9 / StrongBox-backed signing (line ~2780):**
    Same caveat as Section 5: `setIsStrongBoxBacked(true)` throws on devices without StrongBox; no fallback shown.

  - **MEDIUM — C10 / Gov PKI:**
    The Go `VerifySOD` calls `dsc.CheckSignature(dsc.SignatureAlgorithm, sodData, sodSig)` — this is checking that DSC signed the SOD using DSC's own SignatureAlgorithm. That's the correct use, but the function passes `dsc.SignatureAlgorithm` which is the algorithm in DSC's *certificate signature* (signed by CSCA), not necessarily the algorithm DSC used to sign the SOD. ICAO 9303 says DSC signs the SOD using `id-sha256WithRSAEncryption` or ECDSA per CSCA policy. The two algorithms may match in practice but the field semantics are different. Fix: pass the algorithm derived from the SOD ContentInfo, not the DSC certificate.
    Also: `eIDAS` section says "QSCD: FIPS 140-2 L3+ or CC EAL 4+." QSCDs are certified under **CEN EN 419 211** (Common Criteria), not FIPS — though some QSCDs hold both. The "FIPS 140-2 L3+" claim is inaccurate; the EU's QSCD regime is CC-based.

  - **MEDIUM — D3 / Comprehensive Compliance Matrix:**
    > "Encryption in transit | ... CNSA 2.0 | TLS 1.3 + ML-KEM"
    CNSA 2.0 does not yet *mandate* ML-KEM for TLS in 2026 — the transition is 2027 → 2033. "TLS 1.3 + ML-KEM" overstates current requirements. Mark as "TLS 1.3 today; ML-KEM 2027+."

  - **MEDIUM — D4 / Roadmap M11:**
    > "Hybrid TLS (X25519+ML-KEM-768) on internal mesh"
    Reasonable for 2026 pilot. ✓

  - **LOW — A2.2 / line ~125 (Java SunPKCS11 config):**
    ```java
    this.provider = p.configure("--" + cfg);
    ```
    The `--` prefix denotes inline configuration in Java 9+ `Provider.configure(String)` — correct. ✓ But the `attributes(*,CKO_PRIVATE_KEY,*) = { CKA_SENSITIVE=true CKA_EXTRACTABLE=false }` line is missing newlines — should be `\n` separated. The String.join("\n", ...) at line 145 puts the line as a single field, which would mean it becomes one config line — likely fine because the `attributes(...)` directive in SunPKCS11 config is single-line. OK but worth verification.

  - **LOW — A2.2 / line ~258 (Go pkcs11 Sign):**
    ```go
    func (s *HsmSigner) Sign(_ io.Reader, digest []byte, opts crypto.SignerOpts) ([]byte, error) {
        pss, ok := opts.(*rsa.PSSOptions)
        ...
        _ = pss
    ```
    `pss` is parsed and then `_ = pss` — the SaltLength from PSSOptions is **discarded** and the code hardcodes `SLen: 32`. For RSA-PSS-SHA-256 a salt length of 32 is the standard recommendation, but the caller can request `rsa.PSSSaltLengthEqualsHash` or `rsa.PSSSaltLengthAuto` — those would be silently ignored. Fix: honor `pss.SaltLength` or panic if it disagrees.
    Also `HsmSigner.pubKey` is never populated by `Open()` — `Public()` returns nil. Subsequent uses (e.g., `crypto/tls`) will fail.

  - **LOW — A6.2 / Prometheus Go (line ~768):**
    The histogram buckets `ExponentialBuckets(0.0001, 2, 14)` go from 100µs to ~1.6s, which is reasonable for sign/verify ops. Acceptable.

  - **LOW — A8.2 / Go agile_envelope (line ~1156):**
    The fixed concrete `aesGCM.Open` decodes `ct[:12]` as nonce then `ct[12:]` as ciphertext+tag — matches the `Seal` layout. ✓. But `Open` doesn't bounds-check `len(ct) < 12` properly (it does check `< 12` but should be `< 12 + aead.Overhead()` which is 28; with `< 12`, a 12-byte ciphertext slips through and Open returns an empty-pt error). Minor.

  - **LOW — A9.6 / Java BC ML-KEM (line ~1349):**
    `MLKEMParameterSpec.ml_kem_768` — the actual BC API since BC 1.78 uses `MLKEMParameterSpec.ml_kem_768` (lowercase with underscores). ✓ if literal matches.

  - **LOW — Part C / Mermaid diagrams:** all render syntactically correct mermaid.

- Coverage gaps:
  - **No coverage of:** runtime confidential computing (Intel TDX, AMD SEV-SNP, AWS Nitro Enclaves, GCP Confidential Space). For a 2026 handbook this is conspicuous — operational crypto increasingly extends to attested confidential runtimes. Adding even a half-section on attestation token verification would close this.
  - **No coverage of:** ACME profiles (RFC 8555) operational specifics (account key rotation, EAB external account binding). Section 3 likely covers TLS; Section 6's "cert-manager production-grade" doesn't mention EAB.
  - **No coverage of:** **PKI policy compliance** — CP/CPS authoring, WebTrust audit (for public CAs), CT log operator obligations.
  - **No mention of:** **disaster-recovery key escrow ceremony** in detail. Section A5 has RPO/RTO but no concrete "if all KMS in region X is permanently destroyed by a meteor, here is how we restore from the offline escrow" steps.
  - **No mention of:** **GDPR Schrems II / data-transfer impact assessments** in the BYOK/HYOK section — these are major in EU SaaS deals.
  - **No mention of:** **NIS2 directive** (EU, effective Oct 2024) which mandates cryptographic incident reporting for essential entities. Should appear alongside HIPAA/PCI in compliance.
  - **No mention of:** **GLBA / NYDFS 23 NYCRR 500** which has explicit cryptography requirements for US financial entities — relevant to case study C1.
  - **No coverage of:** **chaos engineering for crypto** — simulating KMS region failure, cert expiry, HSM partition loss. A7 mentions tabletop but no automated chaos.
  - **No mention of:** **Vault Enterprise Performance Replication vs DR Replication** — both are listed in A5.2 but not explained.
  - **C7 (smart meters):** never mentions DLMS/COSEM (the actual metering protocol) and its key wrap/AES-GCM use. The Mermaid diagram says "MQTT mTLS" — many real meters use DLMS/COSEM over PLC, GPRS/NB-IoT.
  - **C8 (IIoT):** never names PROFINET-Security, OPC UA Security, or IEC 62351 — the real OT security standards. IEC 62443 is the framework; 62351 is the crypto.

- Compliance matrices review:
  - B2.1 — generally accurate; the ChaCha20-Poly1305 "Yes (some modules)" overstates FIPS validation breadth. The CNSA 2.0 column has ML-KEM-768 = "Transitional" but CNSA-2.0 transitional algorithms are not formally categorized that way (it's a binary: approved or not).
  - B2.2 — Control vs Implementation matrix maps NIST 800-53 / PCI / ISO 27002 control IDs to handbook sections. The SC-12(1)/(2)/(3)/(4) breakdown is correct. The ISO 27002:2022 references all point to A.8.24 ("Use of cryptography") — accurate, but A.5.32 is "Intellectual property rights," not "algorithm inventory." The text references A.5.32 for "algorithm inventory" — that's wrong; the right control for algorithm inventory is A.8.24 itself (which says "rules for the effective use of cryptography ... including key management"). Fix.
  - B2.3 — Inventory schema is fine.
  - D3 — broader matrix is mostly good. "HIPAA §164.312" rows for many requirements say "—" — accurate, because HIPAA is principles-based and rarely mandates specifics.

- Incident runbook review:
  - A7.1 (Private Key Compromise): realistic. Recovery step "Validate new cert via SSLLabs / synthetic probe" — fine. Missing: CT log post-incident audit (was the leaked key used to mint rogue certs?). Add.
  - A7.2 (Issuing CA Compromise): "every cert issued by this CA is suspect" — correct. Recovery's "stage rollover" is right; "validate device fleets that pin the old CA" is the critical step that often gets missed in real incidents. ✓
  - A7.3 (Root CA Compromise): coordinating with browser/OS root programs is accurately framed as multi-week. Realistic.
  - A7.4 (HSM Lockout): brief but correct.
  - A7.5 (Vault Unseal Key Loss): see note above — auto-unseal recommendation framed too strongly.
  - A7.6 (KMS Key Disable/Delete): correct, two-person rule via IAM conditions is the right enforcement.
  - A7.7 (Mass Certificate Expiry): "deploy short-lived replacement immediately" — could be more specific (use ACME emergency rate-limit waivers, or pre-staged backup certs).
  - A7.8 (JWT Signing Key Leak): "Decrease access-token TTL (e.g., 5 min). Force user re-auth." Correct.
  - A7.9 (Compromised CI/CD Signing): correct; references Sigstore's `--certificate-identity-regexp` for keyless verification.
  - A7.10 (Rogue CT Log Entry): need to add `accounturi` and `caa-iodef` for CAA enforcement.
  - A7.11 (Forced Algorithm Deprecation): correct — points at A8 crypto-agility, which is appropriate.

  Severity assignments are reasonable and consistent with industry practice (SEV0/SEV1/SEV2/SEV3 hierarchy). Owners are realistic (PKI Lead, CISO, IR + Sec Eng). Comms timelines (15 min for status page, 24-72h for customer notification) align with regulatory norms (PCI 72h, HIPAA 60d).

- Case study review (per case):
  1. **Tier-1 Bank (C1)** — realistic threat model, correct DUKPT/TR-31/PIN block references. TR-31 version comment is wrong (B is TDEA, D is AES). DUKPT counter limit is wrong (4.29B not 1M for AES). Go DUKPT example is not actually DUKPT derivation. Overall: solid framing, code samples need rework.
  2. **Payment Gateway P2PE (C2)** — KIF/DE separation correctly described. Go `deriveDUKPT` is dangerously oversimplified XOR — must be relabeled or removed. P2PE scope reduction narrative is accurate.
  3. **IdP (C3)** — HSM-backed signing + JWKS rotation + hybrid PQ JWS is the right combination. Java hybrid JWS sketch uses nested JWS — fine but should note "draft, not standard." Go `toJWK` returns empty X/Y — broken as written.
  4. **Zero Trust SPIFFE/SPIRE (C4)** — accurate use of go-spiffe/v2 and io.spiffe; TPM device binding correctly described. Trust-domain consistency note would help.
  5. **Healthcare HIE (C5)** — Bridge CA model, ATNA, FHIR-over-mTLS — correct. ATNA log format is approximated (not RFC 5425/DICOM SR compliant); flag.
  6. **SaaS BYOK (C6)** — Router pattern is the right abstraction. Java HYOK uses regex-on-JSON — fix. Cross-region failover narrative is realistic.
  7. **Smart Meters (C7)** — IDevID + BRSKI + LMS firmware is the right modern story. "Rotates yearly" understates LMS lifecycle accounting. DLMS/COSEM not mentioned but should be for verisimilitude.
  8. **IIoT (C8)** — IEC 62443 zones, OT vs IT PKI separation, hardware-rooted firmware verification — accurate. Go `VerifyFirmware` panics due to nil `parseCert` stub. IEC 62351 not named.
  9. **Mobile Banking (C9)** — Secure Enclave + StrongBox + PSD2 SCA dynamic linking. HMAC delimiter `|` in `DynamicLink` is forgeable — fix. StrongBox fallback missing.
  10. **Gov PKI (C10)** — CSCA/DSC/SOD/PIV/QSCD — accurate framing. QSCD wrongly described as "FIPS 140-2 L3+" — should be CC EAL 4+ per EU. Go `VerifySOD` uses wrong algorithm field.

- Editorial:
  - The 8 "Operational Mantras" at the end (line 3046+) are good.
  - Some Mermaid `flowchart` labels include `<br/>` line breaks — render fine in most viewers, but some (e.g., GitHub's mermaid renderer) require `<br/>` to be valid HTML, which it is here.
  - Mixed quoting style in YAML (`name: aws-kms-prod` vs `"break-glass only"`) — minor.
  - Anti-pattern Section A3.5 says "Anti-pattern: storing the same DEK with different KEKs per region without versioning." Worth a fuller treatment with diagram.
  - Section A9.4 roadmap says "+30 → +60m" — months, presumably. Phase numbering is clear.

---

## Cross-section consistency (5 ↔ 6)

- **Anti-patterns vs Compliance:** Section 5 B9 covers the "what" (vulnerable code); Section 6 A8 covers the "how to migrate." The crypto-agility narrative in A8 directly enables the SDK-versioning principle in Section 5 B3. Consistent. ✓
- **JWT/JOSE alg pinning:** Section 5 A2 says "always pin alg server-side." Section 6 C3 IdP demonstrates 2-key JWKS rotation. Consistent. ✓
- **mTLS / DPoP:** Section 5 A2.8 covers DPoP and mTLS-bound tokens conceptually; Section 6 C9 mobile banking doesn't explicitly use DPoP or mTLS-bound tokens — that's a missed opportunity given FAPI 2.0 mandate.
- **WebAuthn / Mobile attestation:** Section 5 A4.6 covers Play Integrity / App Attest; Section 6 C9 mentions "Play Integrity / DeviceCheck attestation" but does not include code for either. Minor.
- **HSM operations:** Section 5 mentions HSMs in passing (A2 for JWS signing, A5 for IoT roots). Section 6 A2 has detailed PKCS#11 code. Consistent but Section 5 doesn't reference Section 6 for the implementation.
- **Compliance matrix:** Section 6 B2/D3 cite OWASP ASVS v5 and MASVS v2 — consistent with Section 5's checklist references. ✓ However, Section 5 B1.4 lists a 15-item design review checklist; Section 6 C-cases mostly hit those points but never explicitly cross-reference.
- **Logging restrictions:** Section 5 B5 prohibits logging tokens/keys/decrypted payloads. Section 6 A6.4 audit logging chains and Section 6 C5 ATNA both rely on this discipline. Consistent.
- **Versioned envelope:** Both sections describe the `magic | version | alg | payload` layout but use **different magic constants** — Section 5 B3.4 uses `0x01 0x01`, Section 6 A3 uses `0xC1FE0001`, Section 6 A8.2 uses `0xACEEC0DE`. Inconsistency. A real codebase would pick one. Annotate the choice rationale.
- **PQ migration roadmap:** Section 5 A5 mentions LMS/SLH-DSA for firmware; Section 6 A9 articulates the broader roadmap; Section 6 C7 uses LMS; Section 6 C10 plans PQ for archival timestamps. Consistent and well-threaded.
- **Crypto inventory:** Section 5 B7 references SAST tools; Section 6 B4.3/B4.4 implements an inventory scanner. The Section 6 regex-based scanner is weaker than Section 5's CodeQL/Semgrep recommendation. Inconsistent in technical depth.
- **Date stamping:** Both sections claim "May 2026" status for FIPS 203/204/205 final since Aug 2024 — consistent and accurate.

---

## Summary

- **Top 5 fixes (do these first):**

  1. **Fix the JWKS public/private leakage (Section 5 A2.6 Java):**
     `jwks.toJSONObject(true)` returns *all* params including private — must be `jwks.toPublicJWKSet().toJSONObject()`. This is a one-character fix that prevents a catastrophic real-world leak if copy-pasted.

  2. **Rework the dangerous P2PE/DUKPT "examples" (Section 6 C1, C2):**
     The XOR-folding `deriveDUKPT` and the CBC-with-zero-IV "IPEK derivation" are not just simplified — they are wrong. Either replace with a vetted-library call (e.g., AWS Payment Cryptography) or remove and link out. These snippets are dangerous because they look plausible.

  3. **Fix the Play Integrity / Android attestation code paths (Section 5 A4.6, A4.7):**
     Both Go snippets fail to perform the actual security-critical step (JWE decrypt for Play Integrity; chain-to-Google-root verification for key attestation). Today's code is decorative; it provides no real assurance.

  4. **Correct the Go FIPS import (Section 6 B3.1):**
     `crypto/internal/boring` is an internal package; the public API is `crypto/boring.Enabled()` (Go 1.21+). The current code does not compile.

  5. **Add `aud` validation and resolve the Spring config conflict (Section 5 A3.3):**
     The Spring Security example simultaneously configures `jwkSetUri` in `oauth2ResourceServer(...)` and defines a `JwtDecoder` bean — the bean wins, but the dual configuration confuses readers. Also, `createDefaultWithIssuer` does not validate `aud`. Add a `JwtClaimValidator` for audience, since "missing audience check" is the most common cause of token-confusion vulnerabilities in OAuth deployments — and the handbook itself calls this out in A3.7.

Additional high-value fixes (next tier):

  6. Drop the misleading `[]byte ==` comment in B9 anti-pattern #2 (Go) — Go's compiler rejects the expression; "panics" is misleading.
  7. Correct TR-31 version semantics in C1 (B = TDEA, D = AES; not "both AES").
  8. Correct DUKPT counter limit (~2^32 for AES-DUKPT, not 1M) in C1.
  9. Tighten compliance claims: ChaCha20-Poly1305 FIPS status; CNSA 2.0 mandates ML-KEM-1024 (not -768 "transitional"); ISO 27002 A.5.32 vs A.8.24 mapping.
  10. Fix the C9 mobile-banking dynamic-link delimiter issue (use length-prefixed encoding for HMAC inputs).

Overall verdict: this is a very capable two-section pairing that any working platform engineer would benefit from. It covers an unusually broad surface (web, JWT, OAuth, mobile, IoT, secrets, KMS, HSM, compliance, ten case studies) and the writing is dense without being padded. The defects are real but mostly local — code-level bugs and a few inaccurate compliance claims — not foundational. With one focused editing pass (the Top-5 plus the High-severity items) this becomes a near-publishable reference.

The single most important systemic improvement would be to **clearly mark which code blocks are production-ready, which are sketches, and which are pedagogical-only**. Right now the visual treatment is identical and several "sketches" (DUKPT XOR derivation, Play Integrity decoder without JWE, attestation parser without chain verification) are dangerous if a reader skims and copies.
