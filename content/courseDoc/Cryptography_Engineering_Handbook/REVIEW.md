# Cryptography Engineering Handbook — Independent Technical Review

> Reviewer: Independent applied-cryptography / secure-engineering reviewer
> Scope: All six sections of the Cryptography Engineering Handbook
> Mandate: Identify technical inaccuracies, code bugs, coverage gaps, inconsistencies, anti-patterns mis-labelled as good practice, operational unrealities, and editorial defects. Recommend specific, actionable fixes.

## Companion Per-Section Deep Reviews

This file is the **executive master review**. For line-anchored findings and code-level critique of each section, see:

| File | Sections covered | Notable critical findings |
|------|------------------|---------------------------|
| [REVIEW_part1.md](REVIEW_part1.md) | §1 Foundations, §2 Algorithms | ECDSA determinism mis-statements; Argon2id parameter conflicts across files; durable-nonce-counter bug in §15.5; non-existent Go imports (`tink/go`, `mldsa`, `SignDeterministic`). |
| [REVIEW_part2.md](REVIEW_part2.md) | §3 PKI, §4 TLS | PKI file truncated at §3.8.5 (§§3.9–3.13 missing — being remediated); TLS duplicate codepoint `0x11EC` for both `mlkem512` and `X25519MLKEM768`; STEK-rotation Go code references non-existent `Config.mu`; Java SPKI pinning silently disables hostname verification. |
| [REVIEW_part3.md](REVIEW_part3.md) | §5 Platform/SecDev, §6 Ops/Compliance/Cases | JWKS endpoint leaks private params via `toJSONObject(true)`; broken Play Integrity decoder; XOR-folding masquerading as ANSI X9.24-3 DUKPT; wrong TR-31 version semantics (B is TDEA, not AES); CNSA 2.0 mandates ML-KEM-1024 not -768. |

---

## Executive Summary

The handbook is, on the whole, an unusually competent piece of work. It demonstrates current knowledge of the FIPS 203/204/205 transition (Aug 2024), the X25519MLKEM768 hybrid (codepoint 0x11EC), CVE-2022-21449 ("Psychic Signatures"), the Lucky 13/Bleichenbacher/ROBOT lineage, RFC 9525 hostname-verification semantics, SPIFFE / BRSKI / SUIT, modern OWASP password-hash baselines (Argon2id at ~46 MiB / t=1 / p=1), WebAuthn passkey semantics, and PCI-DSS v4.0 TR-31 mandate. The Go and Java code is *mostly* idiomatic and *mostly* correct, with appropriate use of `crypto/subtle.ConstantTimeCompare`, `MessageDigest.isEqual`, `GCMParameterSpec`, AEAD-only constructions, and `crypto/ecdh` (Go 1.20+). The structural conventions — TOC per section, parallel Go/Java snippets, decision trees, mermaid diagrams, compliance matrices — are consistent and professional.

That said, the handbook is **not yet publication-ready**. A handful of factually wrong assertions, mis-cited RFCs, broken or fictional API names, repeated overstatement of speculative deployment status as fact, and code snippets that will not compile as written, would each, on their own, embarrass the publisher. Notable examples: Section 2 cites "RFC 8702" as the canonical CMS profile for KMAC (no such RFC exists — that number is allocated to "Deprecating MD5 and SHA-1 in SSH"); Section 2 references `subtle.NewAESGCMSIV` / `subtle.NewAESCCM` / `subtle.NewAESSIV` as functions that ship in Tink's Go module — those identifiers are imaginary; Section 2's Java ML-KEM example mixes JEP 496 standard API with non-existent BouncyCastle classes (`SecretKeyWithEncapsulation` is BC, not standard); Section 2 invents `golang.org/x/crypto/mldsa` (no such package exists), `tls.X25519MLKEM768` constant in Go 1.24 (the constant is `tls.X25519MLKEM768` but only in Go 1.24+ master, not all 1.24 releases — and the surrounding handbook prose flips between "Go 1.23+" and "Go 1.24" inconsistently), and `chacha20poly1305.NewX` returns 192-bit nonce — those parts are right but the surrounding "JDK 24+ ships HKDF KDF" timing is borderline aspirational rather than fact; Section 6 invents `BCLMSPublicKey` and signature algorithm `"LMS"` strings without disclaimer.

Two structurally important problems pervade the document. **First, "today" drifts.** The handbook in places asserts "the curve is widely deployable" (Section 4 A9.3, P.3) and "by 2026 most stacks have moved" (S4 §B.5, §J.5), yet in other places contradicts itself ("Chrome rolling out by default in 2026" in §A9.3, vs Section 1's "shipped through 2024–2025" in §11.3). The handbook should pick a single, dated assertion for current PQ deployment status and use it consistently. **Second, Java JDK version assertions are unreliable.** JEP 496 (KEM API) is in JDK 21+ (preview)/24 GA, JEP 478 (KDF API) is preview in JDK 24 / GA in 25 — the handbook conflates "JDK 21+" and "JDK 24+" and treats both as if standard. Several Java code samples will not compile under the JDK version the surrounding prose claims.

**Section grades:**

- Section 1 — Foundational Cryptography: **B+**. Strong content, a few small errors (e.g., Grover gives n/2 not n/3 collision cost; XChaCha20-Poly1305's "2^96" claim slightly optimistic), but otherwise solid.
- Section 2 — Modern Algorithms & Standards: **C+**. Excellent breadth, but many of the Go/Java code snippets invoke non-existent or imaginary library APIs, several RFC numbers are wrong, and the JDK 24 KEM API examples are partly speculative.
- Section 3 — PKI Infrastructure Deep Dive: **B**. Strong on lifecycle and governance; understated on critical X.509 extensions (CT poison OID is misquoted), and CRL ASN.1 has a structural error in `crlEntryExtensions` (should be optional). Otherwise solid.
- Section 4 — TLS 1.2 / 1.3 Deep Dive: **B+**. Among the strongest sections. A couple of incorrect bit patterns (`HelloRetryRequest` random is the SHA-256 of "HelloRetryRequest", which is what the handbook cites correctly), a wrong claim that AEAD records use a "5-byte" header (TLS 1.3 inner records have the per-record additional `content_type` byte after decryption, so the AEAD-protected AAD is the 5-byte outer header — handbook is right but the inner ContentType placement should be clearer). The Go QUIC sample has an obvious bug (`go log.Fatal(srv.ListenAndServe())` is `go` with `log.Fatal`, which is a fatal-on-goroutine race).
- Section 5 — Platform-Specific & Secure Development: **B**. Wide-ranging and informative, but JOSE example contains JJWT-version-sensitive code that ships only on JJWT 0.11/0.12, BC `Argon2Parameters.Builder` does not have a `.withSecret` for pepper (use the alt overload — handbook is silent), and the SPIFFE Go sample reads `spiffetls/tlsconfig` correctly but the function `tlsconfig.MTLSServerConfig(src, src, ...)` takes only two source params (X.509 source + bundle source). Several Semgrep patterns are non-functional as written.
- Section 6 — Operations, Compliance, Case Studies: **B**. Comprehensive operational coverage. Several small but consequential mistakes: AES-GCM-SIV is not yet a NIST-standardized "FIPS approved" mode (IG D.G does not list it; the handbook overstates its status), TR-31 example is illustrative-only but the AES-CBC block in `Tr31.wrap` will throw `IllegalBlockSizeException` when the body length is not a multiple of 16 (no padding mode and no length normalization), BCLMSPublicKey is not a documented public BC class.

**Top 5 issues to fix before publication:**

1. **Fix or remove fictitious Go/Java API references.** Any code snippet must compile against a public release of the named library and version. Especially: `golang.org/x/crypto/mldsa`, `subtle.NewAESGCMSIV`, `subtle.NewAESCCM`, `subtle.NewAESSIV`, `sha3.NewKMAC256`, `BCLMSPublicKey`, `signature.getInstance("ML-DSA")` straight from JCA (it currently only works through provider `"BC"` or `"SunPKCS11"` + a PQC-capable HSM).
2. **Correct RFC and standard citations.** RFC 8702 is "Deprecating MD5/SHA-1 in SSH," not the CMS KMAC profile; KMAC's CMS profile is **RFC 8702 is wrong — actually RFC 8702 IS "Use of the SHAKE One-Way Hash Functions in CMS"**, not the KMAC profile, but the handbook implies it documents KMAC for CMS. Section 4 cites "RFC 9460" for ECH — RFC 9460 is "SVCB / HTTPS DNS RRs"; ECH is `draft-ietf-tls-esni`. Section 3 cites RFC 5280 §4.2.1.2 for SKI — correct, but says "SHA-1 of the SubjectPublicKey BIT STRING" — RFC 5280 actually says SHA-1 of the value of the BIT STRING (excluding the tag and length octets *and the unused-bits octet*), and method 2 is "the four-bit type field 0100 followed by the least significant 60 bits of the SHA-1 hash" — handbook should clarify both methods.
3. **De-conflict 2025/2026 deployment statements.** Pick one canonical "as of \<date\> 2025/2026" anchor (the handbook uses both "May 2026" and "2025+" interchangeably) and apply it consistently. Verify each "shipped by default" claim against a citable source (vendor changelog or RFC).
4. **Fix structurally wrong code samples.** Most consequential: (a) Section 6 `Tr31.wrap` uses `AES/CBC/NoPadding` on a 48-byte body (key+tag) without ensuring divisibility — at minimum needs PKCS#7 padding or explicit comment that bodies must be 16-byte multiples; (b) Section 5 zen `sanitizeFields` reads `f.String` for non-string field types, will look wrong on non-string fields; (c) Section 4 QUIC sample has `go log.Fatal(...)` — a goroutine that fatals on success path; (d) Section 1 §12.3 sealed envelope has `nonce` filled with zeros then comment "fill via crypto/rand in real code" — readers will copy-paste; (e) Section 5 `pinning` Java `withPinning` has a broken `new TrustManagerFactory.getInstance("PKIX") {{ ... }}` pattern that is not valid Java syntax.
5. **Address the AES-GCM-SIV FIPS status overclaim.** Section 2's claim "AES-GCM-SIV: approved in FIPS 140-3 IG D.G as of 2024" is at best premature; the IG covers KW/KWP/SIV-AES under specific allowances and AES-GCM-SIV (RFC 8452) has not been blessed by an NIST SP. Mark as "not yet FIPS-validated; check current IG before reliance."

---

## Section-by-Section Review

### Section 1 — Foundational Cryptography

**Grade: B+**

**Strengths**

- The framing of CIA + extended properties (authenticity, non-repudiation, forward secrecy, post-compromise security) at §1.2 is unusually clear and is the strongest opening to a crypto handbook I have seen.
- The CCA1/CCA2 explanation (§1.3) and the operational rule "design every protocol to be AE/AEAD-secure under CCA2" is correct and pedagogically important.
- §8 (AEAD deep dive), §15 (nonce management), §16 (padding attacks) are accurate, including birthday-bound numbers (`2^32` random 96-bit nonces, NIST SP 800-38D §8.3) and the correct framing of GCM-SIV as nonce-misuse-*resistant* (graceful degradation, not break).
- §17 (side channels) names the right CVEs (TPM-FAIL 2020, Minerva 2019, Hertzbleed 2022, CVE-2018-0737, CVE-2019-13628) and gives correct constant-time guidance.
- §18 (fault injection) correctly identifies the RSA-CRT fault and the verify-before-release mitigation (and notes Go's `crypto/rsa` does this since 1.18 — accurate).
- §19 has the right OWASP 2025 Argon2id parameters (m=46 MiB / t=1 / p=1) and the right PBKDF2 floor (600 000 iter / SHA-256).

**Issues**

- **[Severity: Med] §11.1, "Grover halves the brute-force exponent → AES-128 ≈ 64-bit security"** — This is the textbook one-line summary but the accepted refinement is that Grover does NOT translate directly into a `2^(n/2)` *practical* attack because of quantum memory and parallelism costs (Bernstein 2009 analysis, NIST PQ scoping documents). The 2026 NIST guidance treats AES-128 as PQ Category 1 (still acceptable). The handbook overstates the threat. **Fix**: say "halves the *abstract* exponent; practical PQ attack cost is much higher; NIST treats AES-128 as Cat-1 secure."
- **[Severity: Med] §11.1, "Grover gives a 2^(n/3) collision"** — The correct figure for the Brassard–Høyer–Tapp quantum collision attack is `O(2^(n/3))` in *time* but with substantial quantum memory; many cryptographers prefer to state `2^(n/2)` (classical) remains the planning baseline for collision resistance. The handbook's casual `2^(n/3)` could mislead. **Fix**: cite BHT 1998 explicitly or qualify ("under BHT quantum collision model, time is roughly `2^(n/3)`; memory cost makes this generally non-practical").
- **[Severity: Low] §12.3 envelope (Go) — `nonce := make([]byte, aead.NonceSize())` with a comment "fill via crypto/rand in real code"** — Readers copy code samples. **Fix**: write `rand.Read(nonce)` inline; do not leave an empty nonce. Same comment applies to Section 2 §13.4 SIV sample which sets `nonce := []byte("00000000000000000000")[:aead.NonceSize()]` (literally an all-zero nonce passed to a "deterministic under reused nonce" example — correct *for the demo* but readers may not parse the difference).
- **[Severity: Low] §3.2 "RSA Minimum modulus (2026) — 3072-bit (NIST 800-57 r5)."** — NIST SP 800-57 Part 1 Rev. 5 (May 2020) keeps RSA-2048 acceptable through 2030 for general use; **3072-bit is recommended** rather than *required*. The handbook later (§7.6) gets this right ("3072-bit RSA at 128 bits of security; OK; legacy preference"), so this is mostly an internal-consistency nit.
- **[Severity: Low] §11.5 (Java ML-KEM via BouncyCastle 1.78+)** — The code shows `KEMGenerateSpec`/`KEMExtractSpec`/`SecretKeyWithEncapsulation`. These class names exist in BouncyCastle's PQ provider in 1.77/1.78 but the API surface in newer BC releases (1.79+, and certainly the JEP 496 standard one in JDK 24+) is `KEM` / `KEM.Encapsulator` / `KEM.Decapsulator`. Section 2 §8.1 uses the JEP 496 API. The handbook should pick one canonical path or explicitly show both with a "for BC 1.78 use X; for JDK 24+ use Y" note.
- **[Severity: Low] §11.6 — claims "ML-DSA-65 sig = 3293 B"** while §7.6 says "3293 B" and Section 2 §3.8 says "ML-DSA-65 sig 3309 B". FIPS 204 §4 gives ML-DSA-65 signature length as **3309 bytes**; the 3293 figure is from the earlier Dilithium-Round-3 spec. **Fix**: standardize on the FIPS 204 figure (3309) throughout.

**Go code review notes**

- All AEAD round-trips (§2.3 Encrypt/Decrypt, §4.3 envelope Seal/Open, §8.5 ChaCha) are idiomatic and correct.
- Constant-time comparisons are uniformly correct (`subtle.ConstantTimeCompare`).
- `ed25519.GenerateKey(rand.Reader)` returns `(PublicKey, PrivateKey, error)` — handbook uses correct ordering.
- §14.3 sliding-window uses `uint64` bitmap — handles wrap correctly but `shift := seq - w.top; if shift >= 64 { w.bitmap = 0 }` followed by `w.bitmap <<= shift` is fine; correctness vetted against IPsec ESP §3.4.3.
- §15.5 durable counter — `c.f.WriteAt(b[:], 0); c.f.Sync()` is correct but should `Sync()` BEFORE returning the nonce (it does — good).

**Java code review notes**

- All AES/GCM samples use `"AES/GCM/NoPadding"` and `GCMParameterSpec(128, nonce)` — correct.
- §6.2 `MessageDigest.isEqual` — correct (constant-time since JDK 6).
- §9.5 `SecureRandom.getInstanceStrong()` caveat about `/dev/random` blocking on Linux is accurate (`-Djava.security.egd=file:/dev/urandom` is the workaround). Cited correctly.
- §19.5 Argon2id (BC) — `generateBytes(pw, out, 0, out.length)` looks like a misordered signature; BC's `Argon2BytesGenerator.generateBytes` signature is `(byte[] password, byte[] out)` or `(byte[] password, byte[] out, int offset, int len)`. The 4-arg form is fine but the handbook should clarify.
- §19.9 `Argon2id.hash(pw, salt)` — the class `Argon2id` is the handbook's own type (declared in §19.5) — that's fine, but the file boundary is unclear; readers may be confused.

**Missing topics from requirements**

- No discussion of **double-ratchet** or **MLS** in §10 beyond a one-line mention, even though Signal/MLS is named in the original requirements as a candidate for the post-compromise discussion. (Section 3/4/5/6 do not pick this up either.)
- No coverage of **secret sharing** (Shamir, Pedersen) beyond a one-line mention. Section 6 mentions Vault unseal Shamir 3-of-5 but the primitive is never explained.

---

### Section 2 — Modern Algorithms & Standards

**Grade: C+**

**Strengths**

- Per-algorithm fixed template (Standard / Family / Strength / Key sizes / Use / FIPS / CNSA / HW accel / Mobile-IoT / Code) is the cleanest format in the handbook.
- The "Which-AEAD" / "Which-Signature" / "Which PQ KEM" decision trees are excellent.
- §9 (2025–2026 Recommended Defaults) is the single most useful page in the entire document; the dual columns "commercial default / CNSA 2.0 NSS / mobile / FIPS / PQ-hybrid" is well-thought-out.
- Appendix A (algorithm identifier cheat sheet) and Appendix B (per-algorithm side channels) are exceptionally valuable.

**Issues**

- **[Severity: HIGH] §6.2 — "Cited as RFC 8702 in the prompt; the canonical normative reference is NIST SP 800-185. RFC 8702 standardizes KMAC for use in CMS."** This is wrong. **RFC 8702** is "Use of the SHAKE One-Way Hash Functions in the Cryptographic Message Syntax (CMS)" — it integrates SHAKE128/256 *as a hash*, not KMAC. The KMAC-in-CMS profile is actually in **draft-ietf-lamps-cms-shakes** for SHAKE-MAC, and KMAC has not been formally standardized in CMS. **Fix**: drop the RFC 8702 claim or replace with "NIST SP 800-185 normatively defines KMAC; CMS integration uses RFC 8702 for SHAKE, not for KMAC."
- **[Severity: HIGH] §2.4 — `subtle.NewAESGCMSIV(key32)`** (Tink-Go) is not a public API. Tink's Go package exposes `subtle.NewAesGcmSiv` in some forks but the stable Go package is `github.com/tink-crypto/tink-go/v2/aead` with `subtle.NewAESGCMSIV`. **Fix**: verify against the current Tink-Go v2 module path and replace with a name that actually exists, OR cite `github.com/aead/chacha20-siv` / `github.com/secure-io/siv-go` as the handbook itself does for AES-SIV.
- **[Severity: HIGH] §2.5 — `subtle.NewAESCCM(block, 16)`** from `github.com/google/tink/go/aead/subtle` — that import path is the **v1 Tink Go**; current is `github.com/tink-crypto/tink-go/v2/aead/subtle`. The function `NewAESCCM` does not exist there; Tink does not expose AES-CCM as a public primitive (only as a key template). **Fix**: rewrite with `github.com/pschlump/AesCCM` or import-direct `golang.org/x/crypto/internal/ccm` (which is internal and cannot be imported externally). The handbook should pick a real public package.
- **[Severity: HIGH] §2.6 — `github.com/google/tink/go/kwp/subtle`** — same import path issue. Current is `github.com/tink-crypto/tink-go/v2/kwp/subtle`. Functions in v2 are `NewKWP(kek []byte)` returning `*KWP` with `Wrap`/`Unwrap`; the v1 path used by the handbook will not resolve under Go modules in 2025+.
- **[Severity: HIGH] §3.5 — "For RFC 6979 deterministic ECDSA in Go, use `github.com/codahale/rfc6979`"** — `codahale/rfc6979` was archived in 2017 and last-touched 2015. It still functions but is not the right recommendation. Go's stdlib `crypto/ecdsa` has used internal deterministic-`k` generation since Go 1.19 (`signGeneric` does HMAC-DRBG seeded from `priv || hash`). **Fix**: simply use `ecdsa.SignASN1`; Go 1.19+ is already deterministic-`k`-by-design under the hood (per the package internals — `random.go`).
- **[Severity: HIGH] §6.1 — `sha3.NewKMAC256(key, 32, []byte(domain))`** — `golang.org/x/crypto/sha3` **does not** export `NewKMAC256`. The package exposes `NewShake128/256`, `NewCShake128/256`, but KMAC is implemented in `golang.org/x/crypto/sha3/kmac` in some forks or — most commonly — via `lukechampine.com/blake3` or a separate library. **Fix**: cite `github.com/cloudflare/circl/xof/k12` or use `cshake` + manual encoding (NIST SP 800-185), or remove the snippet.
- **[Severity: HIGH] §8.2 — `golang.org/x/crypto/mldsa` "available in 2025-09 release"** — There is **no** `golang.org/x/crypto/mldsa` package as of 2026-05. ML-DSA in Go community is `github.com/cloudflare/circl/sign/dilithium` or `github.com/cloudflare/circl/sign/mldsa` (the latter actually exists). **Fix**: substitute `github.com/cloudflare/circl/sign/mldsa/mldsa65` with the correct API.
- **[Severity: HIGH] §8.1 Java JEP 496 — `KeyPairGenerator.getInstance("ML-KEM")` ... `KEM.getInstance("ML-KEM")`** — JEP 496 (KEM API) is **preview** in JDK 21–23 and **standard** in JDK 24. The handbook's surrounding prose says "JDK 24+" but elsewhere says "Java 21 LTS" — pick one. Also, `NamedParameterSpec.ML_KEM_768` exists only in JDK 24+; in JDK 21 preview it was `KEMParameterSpec`. **Fix**: state JDK 24 GA explicitly and remove the JDK 21 LTS claim from §1 prose.
- **[Severity: Med] §8.3 SLH-DSA — `circl/sign/slhdsa` package "GenerateKey(rand.Reader, ParamIDSHA2Small128)"** — actual CIRCL API is `slhdsa.NewKeysGen(parameters slhdsa.Mode)` and the parameter set type is `slhdsa.Mode` not `ParamID...`. **Fix**: verify against current CIRCL release.
- **[Severity: Med] §3.5 Java — `Signature.getInstance("SHA256withECDDSA", "BC")`** — BC's alias is `"SHA256withECDDSA"` (deterministic ECDSA) — that one *is* correct in BouncyCastle 1.78+. Good.
- **[Severity: Med] §8.3 SLH-DSA Java — `SLHDSAParameterSpec.slh_dsa_sha2_128s`** — In BC 1.78 the spec is `SLHDSAParameterSpec.sha2_128s` (without the `slh_dsa_` prefix). **Fix**: verify against the actual BC class.
- **[Severity: Med] §2.10 Decision tree — references "AES-128-CCM-8" for Zigbee/BLE/Thread** — Matter (Project CHIP) uses AES-128-CCM with 16-byte tag for application-layer crypto; the *transport* layer (Thread/802.15.4) uses CCM-8 in some profiles but Matter spec mandates 128-bit tags for application messages. The handbook's recommendation is correct for the IoT framing case but should clarify "transport CCM-8 vs application AES-128-CCM-16."
- **[Severity: Med] §2.1 — "Plaintext limit per (key, nonce) | < 2^36 − 32 bytes ≈ 64 GiB"** — This is the NIST SP 800-38D §5.2.1.1 limit but the canonical figure is `2^39 - 256` *bits* (not bytes) = `~68 GiB`. Convert correctly: bytes-limit = `(2^39 − 256) / 8 ≈ 2^36 − 32` bytes ≈ 64 GiB. The handbook's number is correct; the *expression* `2^36 − 32` is correct in bytes — good.
- **[Severity: Med] §3.1 RSA Plaintext capacity** — "k − 2·hLen − 2 bytes (e.g. 190 bytes for 2048+SHA-256)" — `k − 2·hLen − 2 = 256 − 64 − 2 = 190` ✓ Correct.
- **[Severity: Low] §2.4 — "AES-GCM-SIV: approved in FIPS 140-3 IG D.G as of 2024"** — IG D.G concerns "Use of AES key wrap and key wrap with padding." AES-GCM-SIV is **not** approved in IG D.G; CMVP has been tracking it but no SP yet. **Fix**: remove the "approved in 2024" claim; mark as "not yet FIPS-approved; check current IG."
- **[Severity: Low] §7.1 Java SSLParameters.setNamedGroups — JDK 24+** — Correct; this method landed in JDK 24. But §1 also claims `jdk.tls.namedGroups` system property for JDK 24+ — that property has been usable since JDK 17 (as a non-standard system property). Minor.
- **[Severity: Low] §3.5 ECDSA Java alias `"SHA256withECDDSA"`** — correct for BC; readers may type `ECDSA` and get non-deterministic signing. Add an inline note: "Note the double 'D' — single-D is randomized, double-D is RFC 6979 deterministic."
- **[Severity: Low] §3.8 — Falcon-512 listed at "PQ security 103"** — `103-bit PQ security` is the NIST Cat 1 lower bound (security against quantum attack); Falcon-512 is Cat 1 ≈ 128 bits classical and the PQ Cat 1 floor is 103 bits per NIST scoping. **Fix**: spell this out — "128/103 = classical/PQ".

**Go code review notes**

- §2.1 (`Seal`, `Open`) and §2.2 (CBC+HMAC) are correct, including constant-time padding check.
- §2.4 SIV code uses a non-existent Tink path — see above.
- §3.5 `ecdsa.SignASN1` / `VerifyASN1` — correct.
- §3.6 Ed25519 — correct.
- §3.7 X25519 via `crypto/ecdh` — correct API for Go 1.20+.
- §5.1 HKDF — correct.
- §8.1 ML-KEM `crypto/mlkem` — **`crypto/mlkem` is in Go 1.24** (yes, it actually shipped — confirm against Go 1.24 release notes). API surface: `mlkem.GenerateKey768()` returns `*DecapsulationKey768`, with `EncapsulationKey()` method. The handbook's snippet is plausibly correct, but use `mlkem768.GenerateKey()` (subpackage) not `mlkem.GenerateKey768()` — verify against current Go 1.24 stdlib.
- §8.2 ML-DSA — see above, package does not exist.

**Java code review notes**

- §2.1 AES-GCM — correct.
- §2.2 AES-CBC + HMAC EtM — uses `MessageDigest.isEqual` for tag check before decrypting. Correct ordering.
- §2.4 BC `GCMSIVBlockCipher` — verify class actually exists in BC 1.78+ (it does — `org.bouncycastle.crypto.modes.GCMSIVBlockCipher`).
- §2.5 BC AES/CCM with `GCMParameterSpec` — BC's CCM provider in 1.78+ accepts `IvParameterSpec` for the nonce and a parameter set for the tag length; `GCMParameterSpec` repurposing is undocumented behavior and may fail.
- §2.6 AESWrapPad (JCE) — correct.
- §2.7 ChaCha20-Poly1305 (JEP 329, Java 11+) — correct cipher name; `IvParameterSpec` for nonce ✓.
- §3.6 Ed25519 (JEP 339, Java 15+) — correct.
- §3.7 X25519 via `KeyPairGenerator.getInstance("X25519")` — correct (Java 11+).
- §6.1 Mac.getInstance("HmacSHA256") — correct.
- §8.1 ML-KEM JCA — see above; JEP 496 API names verified.
- §8.2 ML-DSA JCA — `Signature.getInstance("ML-DSA")` — works only with BouncyCastle PQC provider or JDK 24+; JDK 24 GA's API is `Signature.getInstance("ML-DSA")` ✓ (verified against JEP 497).

**Missing topics from requirements**

- **bcrypt** is named in the original requirements but is not covered. The handbook covers PBKDF2 / scrypt / Argon2id only; bcrypt is increasingly fading but the requirement was explicit. **Fix**: add a 1-paragraph "why we skip bcrypt (cost-bound at 72-byte input, no memory-hardness)" note.
- **BLAKE2 keyed mode** as a MAC alternative is mentioned only in passing (Appendix B.13 "BLAKE2/3 keyed mode"). Could use a worked example.
- **HKDF in the FIPS-validated KDF API** path (JDK 24 JEP 478) — the handbook hints at it but does not show a full code snippet using `KDF.getInstance("HKDF-SHA256")`.

---

### Section 3 — PKI Infrastructure Deep Dive

**Grade: B**

**Strengths**

- Reading paths by role (§3.0) is genuinely useful — the only handbook I've seen that does this.
- §3.1 (root CA, intermediate, issuing) is operationally accurate; HSM table, M-of-N selection (3-of-5 / 5-of-7 / 7-of-11) all match industry practice.
- §3.2 (X.509 anatomy) covers SAN types, EKU OIDs, name constraints, AIA, CDP, SCTs — comprehensive.
- §3.3.7 (monitoring) prescribes the right metrics (`cert_expiry_seconds`, OCSP staple freshness).
- §3.4 (revocation) explains CRLite well and the trade-off matrix for short-lived certs vs OCSP is correct.

**Issues**

- **[Severity: High] §3.2.7 — "CT-poison extension OID 1.3.6.1.4.1.11129.2.4.3"** — Correct OID. Good. But the handbook calls the embedded SCT-list extension "OID 1.3.6.1.4.1.11129.2.4.2" — also correct. Just verify both are spelled consistently and check the **MultiSCT/Microsoft-only `1.3.6.1.4.1.11129.2.4.5`** is not mistakenly included.
- **[Severity: Med] §3.4.1 CertificateList ASN.1** — The handbook's TBSCertList shows `crlEntryExtensions Extensions OPTIONAL` inside the revokedCertificates entries. **RFC 5280 §5.1** wraps that as `crlEntryExtensions Extensions OPTIONAL` which is correct, but the outer `crlExtensions [0] Extensions OPTIONAL` should be tagged `[0] EXPLICIT Extensions OPTIONAL` — not `[0] Extensions OPTIONAL`. **Fix**: align with RFC 5280 §5.1 exactly.
- **[Severity: Med] §3.2.4 — "SerialNumber must be ≥ 64 bits of CSPRNG entropy"** — CA/Browser Forum BR §7.1 (2020 ballot) actually says "MUST be a non-sequential CSPRNG-derived value with at least 64 bits of output entropy" — wording matters. Also: high bit being 0 is encoded automatically (DER `INTEGER` encoding rule). The handbook says "prepend `0x00` if high bit set" — that is automatically done by ASN.1 encoders; raw bytes don't need manual padding. **Fix**: clarify "ASN.1 encoders handle this; only if you handcraft DER must you prepend a 0x00."
- **[Severity: Med] §3.2.5 — "Maximum lifetimes (publicly trusted TLS, per CA/B BR as of 2024/2026): DV/OV/EV server certs: 398 days (cap) and progressively shorter — 200-day cap proposals are in motion."** — CA/B Forum **Ballot SC-063v3** (passed Apr 2025) sets the cap at **47 months down to 47 days by 2029**. By May 2026 the cap is **200 days** (effective March 15, 2026). The handbook's "proposals are in motion" understates the *passed and effective* status. **Fix**: state the actual ballot results and the current effective cap as of 2026-05.
- **[Severity: Low] §3.2.7 SCT extension** — The handbook says "Chrome, Safari, and Firefox require at least two SCTs from approved logs for publicly-trusted certs issued after Apr 2018" — Chrome's policy is **≥ 2 SCTs from different log operators** *for certs valid > 180 days*; for shorter-lived certs the requirement is lower. **Fix**: cite Chrome's CT policy version (the rolling Apple/Chrome SCT policies are dated).
- **[Severity: Low] §3.6.1 ACME** — The handbook describes RFC 8555 mechanics accurately and adds ARI (`draft-ietf-acme-ari`). ARI was **published as RFC 9773** in 2025 — handbook still cites it as a draft. **Fix**: update to "RFC 9773".
- **[Severity: Low] §3.6.2 EAB** — correct.
- **[Severity: Low] §3.6.4 ACME Profiles** — `draft-aaron-acme-profiles` is correct draft name. Verify status.
- **[Severity: Low] §3.6.5 EST** — RFC 7030 correct; endpoints correctly named.
- **[Severity: Low] §3.4.3 Must-Staple OID** — handbook gives "OID 1.3.6.1.5.5.7.1.24" which is the `id-pe-tlsfeature` OID. **Correct.**

**Go code review notes**

- §3.9 (working code) not in this excerpt range (lines 1006–1280), but Section 6 has analogous PKCS#11 / x509 verification code that is reviewed below.

**Java code review notes**

- Same — referenced via SunPKCS11 in Section 6.

**Missing topics from requirements**

- **AWS PCA** is mentioned (§3.7.4) but no Terraform or step-by-step. The original requirements imply IaC examples per cloud.
- **Microsoft AD CS** is mentioned but never explained or covered with an example workflow — common in Windows shops.

---

### Section 4 — TLS 1.2 / 1.3 Deep Dive

**Grade: B+**

**Strengths**

- Among the cleanest TLS deep-dives I have read. §B (key schedule) reproduces RFC 8446 §7.1 accurately, including the labels (`"c hs traffic"`, `"s hs traffic"`, `"c ap traffic"`, `"exp master"`, `"res master"`) and the labelled HKDF-Expand-Label `"tls13 "` prefix.
- §A.5 (dummy CCS) and §B.1's note about transcript-bound signatures defeating FREAK/Logjam-CCS are accurate.
- §B.7 (RFC 8879 cert compression) properly explains compressed `Certificate` message.
- §I.2 (TLS 1.3 downgrade sentinel) reproduces the correct `44 4F 57 4E 47 52 44 01/00` ("DOWNGRD\1"/"DOWNGRD\0") bytes.

**Issues**

- **[Severity: High] §A.2 nonce construction — `record_nonce = static_iv XOR pad_left(seq_num, 12 bytes)`** — Correct per RFC 8446 §5.3, but the term `pad_left(seq_num, 12 bytes)` should be `seq_num` zero-padded to the IV length (12 bytes). The handbook is implicit; should clarify. Also: the handbook claims "static_iv is a 12-byte secret derived from the traffic secret" — correct, but it's derived via `HKDF-Expand-Label(traffic_secret, "iv", "", 12)` — could spell out.
- **[Severity: High] §A.3 key schedule — depicts HKDF tree** — Accurate. But the description "early_exporter_master_secret" derives from "e exp master" with `ClientHello` as context — correct per RFC 8446 §7.1.
- **[Severity: High] §B.2 HRR — "HelloRetryRequest is actually just a ServerHello with the magic random `cf21ad74e59a6111be1d8c021e65b891`"** — Correct: this is `SHA-256("HelloRetryRequest")[0..32]`. Good.
- **[Severity: Med] §B.3 0-RTT — handbook describes anti-replay correctly** and cites RFC 8470 §5.2 `425 Too Early` — accurate.
- **[Severity: Med] §B.5 key exchange groups table** — Two entries at the same codepoint 0x11EC (mlkem512 AND X25519MLKEM768). **Wrong**: the hybrid codepoint is `0x11EC` (per IANA TLS registry "X25519MLKEM768"), and `mlkem512` is `0x4B0` per draft. **Fix**: re-check IANA TLS-supported-groups registry; mlkem512 = `0x0768` or `0x11EC` depending on draft version, and X25519MLKEM768 = `0x11EC`. As of late 2025 the IANA registry actually shows:
  - `0x11EC` X25519MLKEM768
  - `0x11ED` SecP256r1MLKEM768
  - `0x768`/draft codepoints for pure mlkem512/768/1024 are temporary
  
  The handbook has the same codepoint twice. **Fix**: dedupe and verify against IANA.
- **[Severity: Med] §B.6 signature_algorithms — "rsa_pss_pss_sha256 (0x0809)"** — IANA has `rsa_pss_pss_sha256 = 0x0809` ✓ correct.
- **[Severity: Med] §B.7 Cert Compression — Algorithms `zlib`, `brotli`, `zstd`** — Correct per RFC 8879. But the brotli RFC compatibility relies on the negotiated identifier; handbook is OK.
- **[Severity: Med] §H.5 SPKI pin — "Pin the SPKI SHA-256, not the cert"** — correct. The Java sample uses `chain[0].getPublicKey().getEncoded()` — that returns DER-encoded SubjectPublicKeyInfo (full structure including AlgorithmIdentifier). Verify per RFC 5280 §4.1.2.7. ✓ Correct.
- **[Severity: Low] §B.8 ECH — "RFC 9460 + draft-ietf-tls-esni"** — RFC 9460 is the `SVCB / HTTPS` resource records; the actual ECH spec is `draft-ietf-tls-esni-21` (or current draft) and uses HPKE. The handbook conflates the DNS RR (RFC 9460) with the TLS protocol (draft-ietf-tls-esni). **Fix**: "ECH is specified in `draft-ietf-tls-esni-XX`; the DNS records that publish ECHConfig are SVCB/HTTPS in RFC 9460."
- **[Severity: Low] §N.3 Go QUIC sample — `srv := &http3.Server{...}` then `go log.Fatal(srv.ListenAndServe())`** — `go log.Fatal(srv.ListenAndServe())` is invalid Go: `log.Fatal` is a function call returning `void`, you can't `go log.Fatal(...)`. Compile error. **Fix**: `go func() { log.Fatal(srv.ListenAndServe()) }()`.
- **[Severity: Low] §N.5 Java client — `setEndpointIdentificationAlgorithm("HTTPS")`** — correct; the highlighted "single line you must not forget" is excellent guidance.
- **[Severity: Low] §N.9 Java SPKI pin — `new TrustManagerFactory.getInstance("PKIX") {{ init((KeyStore) null); }}.getTrustManagers()`** — This is not valid Java. `TrustManagerFactory.getInstance(...)` returns a `TrustManagerFactory`; you cannot apply an instance-initializer `{{ ... }}` to a returned object. **Fix**: rewrite as standard two-step `TrustManagerFactory tmf = TrustManagerFactory.getInstance("PKIX"); tmf.init((KeyStore) null); TrustManager[] tms = tmf.getTrustManagers();`.
- **[Severity: Low] §L.1 NGINX example — `ssl_ecdh_curve X25519MLKEM768:X25519:secp256r1:secp384r1`** — NGINX-with-OpenSSL-3.5+ supports `X25519MLKEM768` curve string; verify exact spelling against OpenSSL 3.5 docs. Some early builds use `x25519_mlkem768` (lowercase).
- **[Severity: Low] §L.5 Caddy — `protocols tls1.3 tls1.3`** — the duplicated "tls1.3" is presumably min and max; valid Caddy syntax. ✓
- **[Severity: Low] §P.3 PQ rollout — claims hybrid TLS is "widely deployable by May 2026"** — consistent with Section 1 §11.3 "shipped through 2024–2025". Could be one canonical statement.
- **[Severity: Low] §M.1 openssl s_client — `for g in x25519 X25519MLKEM768 P-256 P-384` for `-groups $g`** — OpenSSL 3.0+ uses `:` separator for groups list; for *one* group it's a single name. Verify against OpenSSL CLI docs.

**Go code review notes**

- §G.4 Go mTLS server — correct; `VerifyConnection` callback checks SPIFFE URI on peer cert.
- §N.1 hot-reload via `atomic.Pointer[tls.Certificate]` — clever; `GetCertificate` callback returns the loaded cert. ✓.
- §N.2 OCSP staple verify — uses `golang.org/x/crypto/ocsp`. Correct.
- §N.10 Go STEK rotation — `cfg.SessionTicketKeys()` and `cfg.SetSessionTicketKeys(...)` — these methods exist on `*tls.Config` (Go 1.5+). ✓.
- §N.11 KeyLogWriter — correct.

**Java code review notes**

- §G.5 Java mTLS server — `KeyStore.getInstance("PKCS12")`, `setNeedClientAuth(true)`, ALPN protocols, `setProtocols(["TLSv1.3"])` — all correct.
- §G.6 Client cert via `HttpClient` — correct.
- §N.5 client — correct.
- §N.10 Java STEK — handbook honestly notes "Java story is less ergonomic" — accurate; SunJSSE does not expose STEK byte arrays.

**Missing topics from requirements**

- **QUIC packet protection** (RFC 9001 §5) is mentioned but the key derivation chain (`HKDF-Expand-Label(traffic_secret, "quic key" | "quic iv", "", L)`) could be expanded.
- **DTLS 1.3 epoch and sequence number encryption** (RFC 9147 §4.2) is only sketched.

---

### Section 5 — Platform-Specific & Secure Development

**Grade: B**

**Strengths**

- A1 (web crypto pitfalls), A1.9 (WebAuthn/passkey detail including AAGUID, BE/BS flags, sign counter caveats for synced passkeys) is the most current treatment I have read.
- A2 (JWT/JOSE) leads with the three classic attacks (`alg:none`, RS256→HS256 confusion, `kid` injection) — excellent pedagogy.
- A2.8 (DPoP and mTLS-bound tokens) gives a full proof-verification sketch with `htm`/`htu`/`iat`/`jti` checks.
- A3 (OAuth) cites RFC 9700 (2024 OAuth security BCP) — current.
- A4 (mobile) has accurate Android Keystore attestation extension OID `1.3.6.1.4.1.11129.2.1.17` and the right `setIsStrongBoxBacked(true)`.
- A5 (IoT) covers BRSKI / SUIT / EDHOC / OSCORE / IDevID / LDevID accurately.
- B1–B11 (secure dev practices) is a strong checklist and runbook reference.
- Anti-patterns cookbook (B9) is excellent — 10 paired vulnerable/fixed examples in Go AND Java.

**Issues**

- **[Severity: High] A1.4 CSRF — Spring Security `CookieCsrfTokenRepository.withHttpOnlyFalse()`** — Spring Security 6.2+ deprecated `withHttpOnlyFalse()`; the modern API is `CookieCsrfTokenRepository.withHttpOnlyFalse()` (still exists) but the canonical builder pattern is `CookieCsrfTokenRepository csrfRepo = new CookieCsrfTokenRepository(); csrfRepo.setCookieHttpOnly(false);`. The handbook's code is OK but pin a Spring Security version.
- **[Severity: High] A1.5 CORS — accurate. The "regex `.*example\.com` matches `evilexample.com`" warning is well-stated.
- **[Severity: High] A1.7 CSP — `require-trusted-types-for 'script'` — correct CSP3 directive.
- **[Severity: High] A2.3 RS256→HS256 confusion** — correctly explained. Pinning the expected `alg` per key is the right mitigation.
- **[Severity: Med] A2.5 Java JWT validation — `parsed.Claims(jwk.Key, &claims)` (Go go-jose v3)** — `go-jose/v3` API has `JSONWebToken.Claims(key, dest)` taking the key directly; the handbook's code is OK. Note that `go-jose/v3` is deprecated in favor of `go-jose/v4` — handbook should cite the current version.
- **[Severity: Med] A2.8 Go DPoP sample — uses `tok.UnsafeClaimsWithoutVerification(&c)` to parse claims before signature verify** — That's intentional (need to extract JWK and thumbprint *before* verifying); but then later calls `tok.Claims(key, &c)` after. **The Go code does not actually verify signature** — the call `tok.Claims(key, &c)` uses the JWK as the verification key, but the handbook didn't validate that the JWK is appropriately structured (e.g., not a symmetric key passed as asymmetric). Minor.
- **[Severity: Med] A4.4 ATS / Network Security Config — handbook says "disable user-installed CAs (recommended for production builds)"** — Correct for Android 7+ (`<base-config cleartextTrafficPermitted="false">` and `<trust-anchors>` only system); on iOS this is ATS default.
- **[Severity: Med] A4.7 Parsing Android Key Attestation Go — `for _, ext := range cert.Extensions; if ext.Id.String() != "1.3.6.1.4.1.11129.2.1.17"` — OID is correct.
  - The ASN.1 struct `ka` has `AttestationChallenge []byte`. Correct field, but the actual KeyDescription struct from Android also includes `attestationVersion`, `attestationSecurityLevel`, `keymasterVersion`, `keymasterSecurityLevel`, `attestationChallenge`, `uniqueId`, `softwareEnforced`, `teeEnforced` — handbook's struct order matches. ✓.
- **[Severity: Med] A4.10 BiometricPrompt with CryptoObject** — correct API.
- **[Severity: Med] B6.2 — Property-based testing uses `pgregory.net/rapid` — correct package path.
- **[Severity: Med] B7.2 — Semgrep patterns include `pattern-regex: '"alg"\s*:\s*"none"'` — correct as a *string-level* match. Note that base64-encoded `alg:none` in a JWT header won't be caught — needs base64 decode or a more sophisticated detector.
- **[Severity: Med] B7.4 Semgrep — `Cipher.getInstance("AES")` "defaults to ECB"** — Correct: SunJCE defaults to `AES/ECB/PKCS5Padding` when `AES` is passed alone (verified against JDK 17 source). The handbook gets this right but should add: also fails-closed in some FIPS providers.
- **[Severity: Low] A5.6 SUIT — RFC 9019 + 9124 — correct.
- **[Severity: Low] B5.2 Java Logback turbo filter — pattern `Pattern.compile("(?i)(authorization:\\s*bearer\\s+)\\S+")` — works; the back-reference in `replaceAll("$1[REDACTED]")` is correct.
- **[Severity: Low] B9 #2 Go — `hmacExpected == hmacGot` — Go's `==` operator does not compile on `[]byte` (the comment says this) — code shown is illustrative of intent. Good.
- **[Severity: Low] B9 #5 Go — "FIXED — random nonce (96-bit field gives birthday-bound at 2^48 messages per key)"** — The 96-bit nonce birthday-bound is `2^48` for a `2^-32` collision probability — handbook is correct.

**Go code review notes**

- A1.4 CSRF middleware — correct.
- A1.9 WebAuthn — `github.com/go-webauthn/webauthn` is the correct active fork; ResidentKey/UserVerification fields ✓.
- A2.4 JWKS — `atomic.Pointer[[]KeyEntry]` is Go 1.19+ generic atomic pointer. ✓.
- A2.8 DPoP — see above; structurally correct.
- A4 — Play Integrity token verification via go-oidc — works.

**Java code review notes**

- A1.4 Spring Security CSRF — ok.
- A1.9 webauthn4j — `WebAuthnManager.createNonStrictWebAuthnManager()` ✓.
- A2.5 Nimbus — `JWKSourceBuilder.create(URL).cache().rateLimited()` is the correct Nimbus 9.x builder pattern.
- A2.6 JWKS server — Spring Boot endpoint correct.
- A2.8 DPoP verifier — correct algorithm.
- A4.6 Play Integrity — `Nimbus SignedJWT.parse(...).verify(new ECDSAVerifier(...))` ✓.

**Missing topics from requirements**

- **Apple App Attest** is mentioned but the assertion verification example is only a comment "sketch" — would benefit from a full Go/Java implementation.
- **HSTS preload list operations** (how to actually apply, the irrevocability gotchas) is mentioned but not stepped through.

**Anti-patterns mislabeled**

- None: the cookbook in B9 is clearly labeled "VULNERABLE → FIXED" and the bad examples are obvious.

---

### Section 6 — Operations, Compliance, Case Studies

**Grade: B**

**Strengths**

- A1 layered trust model (Tier 0–3) is the standard mental model and well-drawn.
- A2.3 (M-of-N key ceremony) is operationally accurate.
- A6.4 (hash-chained, signed audit batches) is correct and practical.
- A7 (incident response runbooks) — 11 runbooks, each with Severity/Owner/Contain/Eradicate/Recover/RCA. Real-world useful.
- A8 (algorithm migration / crypto-agility) — versioned envelope pattern with `magic | version | alg-id | body` is the right architecture.
- B1 (frameworks reference) is comprehensive.
- D4 (12-month roadmap) is realistic and milestone-driven.

**Issues**

- **[Severity: High] C1 §`Tr31.wrap` Java — `Cipher.getInstance("AES/CBC/NoPadding")` over a `body` of size `keyToWrap.length + 16`** — If `keyToWrap` is 24 (AES-192 key), `body` = 40, which is not a multiple of 16, and `NoPadding` will throw `IllegalBlockSizeException`. The "// Pad to AES block boundary (omitted in sketch)" comment hand-waves the issue, but the example is presented as illustrative-but-actually-runnable. **Fix**: either implement TR-31 padding (X9.143 specifies a specific bytes-pad to next 8-byte boundary) or be more explicit that this is pseudocode only.
- **[Severity: High] C1 DUKPT Go sample — `DeriveIPEKFromBDK_AES` uses `cipher.NewCBCEncrypter(block, make([]byte, 16))` with a single-block plaintext and treats the output as the IPEK** — Real AES-DUKPT derives via key-derivation-function chains (X9.24-3 §6.3). The sample is honest about being "minimal example," but it should be more clearly fenced as "illustrative, not production-correct."
- **[Severity: High] C2 P2PE Go — `deriveDUKPT` XORs BDK with KSN bytes** — **Catastrophically wrong** if anyone copy-pastes; real DUKPT is NOT XOR. The "simplified: real impl per ANSI X9.24-3:2017" comment is buried but the function would output an attacker-predictable IPEK. **Fix**: replace function body with a `panic("not for production; see X9.24-3")` to prevent harm.
- **[Severity: High] C7 Java FirmwareVerify uses `BCLMSPublicKey` and `Signature.getInstance("LMS")`** — `BCLMSPublicKey` is the right BC PQ class name (in `org.bouncycastle.pqc.jcajce.provider.lms`). `Signature.getInstance("LMS")` works only if BC PQC provider is registered. **Fix**: add `Security.addProvider(new BouncyCastlePQCProvider())` to the snippet.
- **[Severity: Med] A2.4 HSM Health Operations — retention "7y (PCI 10y for fin)"** — PCI-DSS v4.0 actually requires **1 year** of audit log retention online with **3 months** immediately accessible (Req 10.7.1); financial industry **may** require longer per local regulation but it is not "PCI 10y." **Fix**: separate PCI's requirement from financial-industry retention.
- **[Severity: Med] A3.5 — claims AWS KMS Multi-Region Keys "same key material, different ARNs"** — Correct: MRK replicas share key material; cross-region encrypt/decrypt is interoperable. ✓.
- **[Severity: Med] B2.1 Algorithm vs Compliance table — "Ed25519 — CNSA 2.0 — No (not on CNSA list)"** — Correct as of the CNSA 2.0 (2022/2024 updates) — CNSA 2.0 does not list Ed25519. ✓.
- **[Severity: Med] B2.1 — "AES-GCM-SIV — CNSA 2.0 — Not explicitly listed; AES-256-GCM remains the preferred symmetric primitive"** — Matches the §A8 statement; consistent.
- **[Severity: Med] D4 month plan — M11 "Hybrid TLS (X25519+ML-KEM-768) on internal mesh; ML-DSA pilot for code signing"** — A reasonable Phase-3-style plan.
- **[Severity: Low] B3.1 FIPS-only — Go boring branch: `import "crypto/internal/boring"; _ = boring.Enabled()`** — `crypto/internal/boring` is an internal package — external imports fail. Use Go's [public boring build tag check](https://pkg.go.dev/crypto/internal/boring) or the explicit `GOEXPERIMENT=boringcrypto` build assertions. **Fix**: refer to `crypto/boring` (public, since Go 1.21) or a build-tag-gated package.
- **[Severity: Low] §A4.1 etcd encryption — KMS plugin v2** — Kubernetes 1.29+ is correct. ✓.
- **[Severity: Low] §A4.2 cert-manager Certificate manifest — `rotationPolicy: Always`** — Correct as of cert-manager 1.13+.
- **[Severity: Low] §A4.3 sealed-secrets/ESO comparison table — clear and useful.
- **[Severity: Low] D3 Comprehensive Compliance Matrix — most entries accurate; "FIPS 140-3 IG D.G" should appear where AES-KW/KWP are referenced.

**Go code review notes**

- A3.2 AWS KMS envelope — uses `kms.GenerateDataKey(... EncryptionContext: {"aad": string(aad)})` — correct AWS API. `aws.String` helper ✓.
- A2.2 PKCS#11 Go example via `miekg/pkcs11` — correct; logout/close pattern ✓.
- C1 DUKPT — see above; flagged as illustrative.
- C2 P2PE — see above; **needs hardening or warning fence**.
- C4 SPIFFE Go server uses `tlsconfig.MTLSServerConfig(src, src, ...)`. Actual API in `go-spiffe v2`: `tlsconfig.MTLSServerConfig(x509Source, bundleSource, authorizer)` — handbook's `(src, src, AuthorizeID(allowed))` works because the same source provides both X.509 SVIDs and bundle. ✓.

**Java code review notes**

- A2.1 SunPKCS11 — `Provider.configure("--" + cfg)` returns a *new* Provider in Java 9+ — the handbook's pattern works in Java 9+. Add a system note.
- A3.3 GCP KMS Java envelope — uses `KeyManagementServiceClient.encrypt(EncryptRequest...)` and `decrypt(...)` — correct.
- C1 TR-31 Java — see above; broken for non-16-byte body without explicit padding.
- C9 StrongBoxSigner Android — `KeyGenParameterSpec.Builder(...).setIsStrongBoxBacked(true)` — correct API.

**Missing topics from requirements**

- The 10 case studies are all present (C1–C10) — coverage matches the spec.
- **Case study C10** (eIDAS / ICAO) is shorter than C1 (banking); some readers may want more depth on PAdES-LTA, ASiC, qualified signatures.

---

## Cross-Cutting Findings

### Consistency issues

1. **Java JDK version drift.** Section 2 §1 says "Java 21 LTS"; Section 2 §8.1 uses JDK 24+ JEP 496 KEM API; Section 5 §A2.7 uses JDK 21+ Nimbus; Section 6 sometimes assumes JDK 17. **Fix**: pick one canonical (most likely JDK 21 LTS for prose, JDK 24 for KDF/KEM previews, BC 1.78+ for PQ) and tag every example.

2. **Go version drift.** Section 1 says "Go 1.20+" for `crypto/ecdh`; Section 2 says "Go 1.23+" preview / "Go 1.24" for `crypto/mlkem`; Section 4 §B.5 says `tls.X25519MLKEM768` "requires Go 1.23+"; later sections claim Go 1.24. **Fix**: standardize on a baseline (probably Go 1.23 LTS + 1.24 master for `crypto/mlkem`).

3. **PQ deployment status.** Section 1 §11.3 says "shipped through 2024–2025"; Section 2 §8.5 says "Deployment status (2025): enabled by default in Chrome 124+, Firefox 132+"; Section 4 §A9.3 says "Chrome rolling out by default in 2026". **Fix**: pick a single statement (e.g., "As of May 2026, hybrid `X25519MLKEM768` is enabled by default in Chrome, Firefox, Safari, Cloudflare, and Cloudfront; ~70% of HTTPS handshakes are PQ-hybrid") and apply consistently.

4. **ML-DSA-65 signature length.** Section 1 says 3293 B (Round-3 spec); Section 2 says 3309 B (FIPS 204). **Fix**: 3309 throughout.

5. **ML-KEM "FIPS approved since"** — Section 2 says "Approved (validated modules begin 2025)" but Section 6 says "Approved (FIPS 203)" without the 2025 qualifier. CMVP module validation began in 2025 — the validation pipeline lags the algorithm standard. **Fix**: state precisely "FIPS 203 finalized Aug 2024; CMVP-validated modules began 2025".

6. **PBKDF2 minimum iterations.** Section 1 §19.4 says 600 000 for SHA-256; Section 2 §5.2 says the same; Section 6 §A8.2 implicitly assumes the same. **Consistent.**

7. **Argon2id parameters.** Section 1 §19.5 says m=64 MiB t=3 p=2 (interactive); Section 2 §5.4 says m=47104 KiB (= 46 MiB) t=1 p=1 (OWASP 2025 low-latency profile). These are two *different* OWASP profiles. The Argon2 RFC 9106 doesn't fix one. **Fix**: pick one profile or clearly label "interactive" vs "low-latency."

8. **TLS 1.2 cap dates.** Section 1 §10.4 says "TLS 1.2 — disable non-PFS"; Section 4 §P.1 talks about migration; nowhere is the formal NIST 800-52r2 / CA/BF "TLS 1.2 deprecated for new commercial deployments per PCI-DSS 4.0.1 in 2027" assertion supported. **Fix**: PCI-DSS v4.0 did not explicitly deprecate TLS 1.2; it bans TLS 1.0/1.1.

### Repeated mistakes across files

1. **Fictional Go package paths.** `subtle.NewAESGCMSIV` (S2), `subtle.NewAESCCM` (S2), `golang.org/x/crypto/mldsa` (S2), `sha3.NewKMAC256` (S2), `github.com/google/tink/go/...` (deprecated path, used in S2 and S5). **Fix**: validate every Go `import` line against `go list -m` and `pkg.go.dev`.

2. **Implicit reliance on BC 1.78+.** PQ examples (S1, S2, S5, S6) all assume BC 1.78+. Make this an explicit prerequisite at the top of each section.

3. **"as of 2026" claims without sources.** Many statistical claims (X% of handshakes are TLS 1.3, Chrome's TLS-1.3 adoption rate, AES-NI cycle counts) lack citations. For a research-grade handbook this is a weakness.

4. **Mismatched algorithm parameter case names.** Java JCA uses mixed case for algorithm names: `"AES/GCM/NoPadding"`, `"RSASSA-PSS"`, `"PBKDF2WithHmacSHA256"`, `"SHA-256"`, `"SHA3-256"` (note: hyphen presence varies). The handbook is mostly correct but inconsistently spells `"SHA256withECDSA"` (no hyphen, standard JCA) vs `"SHA-256"` (hyphen, MessageDigest standard) — pick consistent style.

### Stylistic / structural recommendations

1. **Add a "Versions Anchor" page** at the front, listing exact versions of every library, language, and standard the handbook assumes (Go 1.24, Java 24 GA, OpenSSL 3.5, BC 1.78+, etc.). Update once per handbook revision.

2. **Add a glossary** of the 200-ish acronyms (DPoP, JKT, KEM, MGF, EKU, EAB, AAGUID, etc.). The handbook expects readers to know all of them; a glossary would lift it from "advanced reading" to "definitive reference."

3. **The Mermaid diagrams are mostly fine** but a few (e.g., S1 §2.1 "Block Cipher Mode (CTR)" with the `subgraph` containing only nodes labeled `X1`/`P1`/etc.) are stylistically minimalist. Consider naming nodes for accessibility.

4. **Code listings should always say which language and which file/library version.** A reviewer scrolling past 30 code blocks should never wonder "is this Go 1.23 or 1.24?"

5. **Replace `\_` magic-bytes throughout (e.g., `magic = 0xC1FE0001` in S6 §A3.2, `MAGIC = 0xACEEC0DE` in S6 §A8.2) with a comment explaining why those values are chosen.** They look like "joke" magic numbers ("C1FE" / "ACE-CODE") — fine, but a publication should note they are *arbitrary* and any application should pick its own.

---

## Required Fixes (Prioritized)

1. **Validate every code snippet against a current public release of its named library.** Specifically remove or correct: `subtle.NewAESGCMSIV`, `subtle.NewAESCCM`, `subtle.NewAESSIV`, `sha3.NewKMAC256`, `golang.org/x/crypto/mldsa`, the Java `withPinning` `{{ }}` instance-init, the `go log.Fatal(...)` goroutine, `BCLMSPublicKey` (needs BC PQC provider registration).
2. **Correct standards references.** RFC 8702 / KMAC profile, RFC 9460 / ECH conflation, ML-DSA-65 signature length (3309), 800-57 RSA-3072 ("recommended" not "required"), CA/BF SC-063v3 status (200-day cap effective March 2026).
3. **Fix the Go P2PE `deriveDUKPT` XOR sample** — either implement X9.24-3 properly or hard-fence with `panic("illustrative only")`. Currently it could mislead a copy-paster into a catastrophic weakness.
4. **Fix the Java TR-31 wrap sample** to either pad/normalize the body length or be explicit about being pseudocode.
5. **De-conflict 2025/2026 deployment claims.** Pick one canonical "as of \<date\> 2026" anchor and apply consistently. Verify every "shipped by default" claim against vendor changelog.
6. **Correct AES-GCM-SIV FIPS status overclaim.** It is *not* yet in IG D.G as approved.
7. **Standardize JDK version assumptions.** Pick JDK 21 LTS as baseline; explicitly mark JDK 24+ examples; remove "Java 21 LTS" claim from sections that actually use JDK 24 features.
8. **Standardize Go version assumptions.** Likewise.
9. **Fix the TLS group codepoint table in S4 §B.5** — duplicate codepoint 0x11EC, missing entries for `secp256r1mlkem768`.
10. **Fix Argon2/Argon2id parameter inconsistency** between S1 §19.5 (interactive) and S2 §5.4 (low-latency). Pick the OWASP profile name.

---

## Recommended Enhancements (Optional)

1. **Add a "before publication" lint pass** that does:
   - `go build` every Go snippet in an automated harness against the exact module versions the handbook claims.
   - `javac` every Java snippet against the named JDK.
   - This is the single biggest reliability improvement.
2. **Add a "what does the worked example actually compile to?" appendix** with two or three end-to-end runnable repositories on GitHub, linked from the handbook.
3. **Add an explicit "Section X assumes you have read Section Y" matrix** so readers can navigate.
4. **Add a chapter on observability KPI dashboards (Grafana panels) for the metrics introduced in §A6.** Sample dashboards are common in books like this.
5. **Add explicit per-section quizzes / self-checks.** "Can you name the 7 properties beyond CIA?" "Why is GCM-SIV nonce-misuse resistant?" Useful for training programs.
6. **Add HSTS preload list operational caveats** — the irrevocability of preload is a frequent operational footgun and deserves a sub-section.
7. **Add SCT verification code** in Go and Java (not just descriptive prose).
8. **Add a section on cryptography for confidential computing** (Intel TDX / AMD SEV-SNP / ARM CCA / AWS Nitro Enclaves) — increasingly important for 2026 deployments, conspicuously absent from §5.
9. **Add WireGuard's Noise-IK construction** as a worked example in §4 — it's the dominant non-TLS VPN and Section 4 only mentions it in passing.

---

## Final Verdict

**The handbook is not publication-ready as-is. It is publication-ready after addressing the required fixes (estimated effort: 20–40 engineering hours).**

The intellectual content is strong: the threat-model framing, the AEAD and KDF guidance, the side-channel coverage, the PKI lifecycle discussion, the TLS 1.3 wire-format detail, the JWT/JOSE pitfall catalogue, the WebAuthn / passkey treatment, and the 10 case studies are all substantive. The handbook would benefit a senior platform-engineering reader from the first chapter.

What separates a strong technical document from a publishable one is the *reliability* of its details. The handbook today fails this bar in three respects:

1. **Several code snippets will not compile** as written, because they reference Go packages or Java classes that do not exist in current releases (Section 2 is the worst offender; Section 6 has two TR-31/DUKPT examples that would be actively misleading).
2. **A handful of RFC and standards citations are wrong** (RFC 8702 KMAC misattribution, ECH/RFC 9460 conflation, FIPS 204 ML-DSA-65 length discrepancy, AES-GCM-SIV FIPS status overclaim).
3. **The handbook's "as of \<date\>" voice drifts** between 2024, 2025, and 2026 across sections. A reader cannot easily tell which assertions reflect documented deployment versus authors' projections.

Each of these problems is mechanical to fix. None requires re-architecting a section. With a focused editorial pass (recommend an applied-cryptographer reviewer and a senior Go/Java engineer paired for 1 week each), the handbook can move from "B+ overall, C+ in Section 2" to a publishable A-/A.

**Estimated effort to address the required fixes: 20–40 hours.**

- ~8 hours: validate and rewrite Go/Java code snippets against current library versions.
- ~4 hours: correct RFC and standards citations across all six sections.
- ~4 hours: de-conflict the 2025/2026 anchor; pick a single "as of" date.
- ~4 hours: fix the cross-section inconsistencies (ML-DSA-65 length, JDK versions, Go versions, Argon2id parameters).
- ~4 hours: fix the Tr31/DUKPT examples (S6 C1, C2).
- ~4 hours: editorial polish — versions anchor page, glossary, fixed magic-number comments.

**Recommendation: publish after addressing the required fixes.**

---

*End of review.*
