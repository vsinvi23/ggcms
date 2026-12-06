# Secure coding for crypto APIs

## Why it matters
Libraries expose sharp primitives. Most crypto vulnerabilities in applications come from misusing correct primitives: reused nonces, unauthenticated modes, bad randomness, skipped verification, secrets in logs. This doc is the developer-side discipline: safe defaults, anti-patterns with fixes, testing, static analysis and signed builds.

## Core ideas
- **Misuse resistance**: prefer high-level APIs (AEAD seal/open, libsodium `crypto_secretbox`, Tink primitives) over raw cipher plus MAC wiring.
- **AEAD**: authenticated encryption with associated data. AES-GCM, ChaCha20-Poly1305, XChaCha20-Poly1305.
- **Nonce discipline**: unique per (key, message). A repeated GCM nonce leaks plaintext XOR and the authentication key.
- **CSPRNG**: OS-backed randomness (Go `crypto/rand`, Java `SecureRandom`, Python `secrets`, Node `crypto.randomBytes`). `math/rand`, `java.util.Random` and time-seeded PRNGs are never acceptable for secrets.
- **Versioned ciphertext envelope**: store `{version, alg-id, kid}` with every ciphertext so rotation and migration are possible (see doc 15).
- **Crypto bill of materials (CBOM)**: an inventory of every algorithm, key and library in use.

## How it works
### Design review prompts
Ask before coding: who holds the key; what if it leaks; what identifies the key in the ciphertext; where is the nonce; what does verification check besides the signature; what do error messages reveal (padding oracles live in distinguishable errors); what happens in a library CVE next Tuesday.

### Anti-patterns and the fix
| Anti-pattern | Why it fails | Fix |
|---|---|---|
| `alg: none` / token picks algorithm | forgery | verifier allowlist |
| `==` on MACs or tokens | timing leak | constant-time compare (doc 13) |
| AES-ECB (Java `Cipher.getInstance("AES")` defaults to ECB in SunJCE) | pattern leakage | AES-GCM via explicit transformation `AES/GCM/NoPadding` |
| RSA PKCS#1 v1.5 decryption | Bleichenbacher/Marvin-style oracles | RSA-OAEP, or better, do not encrypt with RSA at all; use a KEM or ECDH |
| Fixed or repeated GCM nonce | key and plaintext recovery | random 96-bit nonce within limit, or counter nonce |
| `math/rand` for tokens | predictable | `crypto/rand` |
| TLS verification off, hostname check off | MITM | use defaults; test them |
| Key file path from user input | traversal | allowlist, canonicalise |
| Different error for padding vs MAC failure | oracle | one generic error |

> **Note (source conflict):** Source B9 #5 says random 96-bit GCM nonces reach a "birthday bound at 2^48 messages per key". NIST SP 800-38D limits the total number of invocations with random 96-bit IVs under one key to 2^32. Use 2^32 as the operational limit, or use XChaCha20-Poly1305 / AES-GCM-SIV / counter nonces for high volume.

> **Note (source conflict):** The source's Go snippet comment says `[]byte == []byte` "panics". In Go it does not compile (slices are only comparable to nil). The danger of `==` applies to `string` and to `bytes.Equal`.

### Key handling in code
- Hold long-term keys in a KMS/HSM/Keystore; code holds handles.
- Separate keys per purpose; never sign and decrypt with one key.
- Wipe best-effort. Source suggests `runtime.MemClr`; that is not a public Go API. In Go use `clear(buf)` (1.21+) and accept that the GC may have copied the data; in Java prefer `char[]`/`byte[]` and `Arrays.fill`.
- Never log keys, tokens, `Authorization` headers or decrypted payloads. Add a redaction filter and a test that proves it.

### Testing crypto code
- **Known-answer tests** for every primitive wrapper (Wycheproof and NIST CAVP vectors).
- **Property tests**: round trip, tamper detection on every ciphertext byte, nonce uniqueness.
- **Fuzz parsers** (JWT, ASN.1, CBOR, your envelope format). Treat envelope bytes as hostile: bounds-check every length field.
- **Differential tests** between two implementations.
- A KMS sandbox or staging path exercised nightly.

### Static analysis and supply chain
- SAST: CodeQL, Semgrep rules for ECB, MD5/SHA-1, constant IVs, hardcoded keys, `alg: none`. Regex-only scanning has many false negatives; use AST-aware tools for inventory.
- Dependencies: pin versions, lockfiles, digests for base images, SHA-pinned CI actions, an SBOM per build, and signature verification of upstream artifacts.
- Signing: Sigstore (Fulcio, Rekor, cosign) keyless signing from CI via OIDC, in-toto attestations, SLSA provenance, admission policy (Kyverno/OPA) that refuses unsigned images.
- CI secrets: OIDC federation to the cloud instead of static keys in repository secrets.

## Example
Safe AES-GCM with a random nonce, nonce stored with the ciphertext, header bound as AAD (Go).

```go
import (
    "crypto/aes"
    "crypto/cipher"
    "crypto/rand"
    "errors"
    "io"
)

func Seal(key, plaintext, aad []byte) ([]byte, error) { // key: 16 or 32 bytes
    block, err := aes.NewCipher(key)
    if err != nil { return nil, err }
    gcm, err := cipher.NewGCM(block)
    if err != nil { return nil, err }
    nonce := make([]byte, gcm.NonceSize())
    if _, err := io.ReadFull(rand.Reader, nonce); err != nil { return nil, err }
    return gcm.Seal(nonce, nonce, plaintext, aad), nil // nonce || ciphertext || tag
}

func Open(key, sealed, aad []byte) ([]byte, error) {
    block, err := aes.NewCipher(key)
    if err != nil { return nil, err }
    gcm, err := cipher.NewGCM(block)
    if err != nil { return nil, err }
    if len(sealed) < gcm.NonceSize()+gcm.Overhead() { return nil, errors.New("short ciphertext") }
    n := gcm.NonceSize()
    return gcm.Open(nil, sealed[:n], sealed[n:], aad)
}
```

In a real system add a version/kid prefix and include it in `aad`. Source recommends `SecureRandom.getInstanceStrong()` for Java nonces; note that on some platforms this can block, and `new SecureRandom()` is normally adequate. Verify for your JDK and platform.

## Pitfalls and misconceptions
- "Encrypt then hash" or "MAC then encrypt" constructions invented in-house.
- Treating encoding (Base64) as protection.
- Ignoring clock skew and time sync when validating tokens and certificates.
- Hard-coded JWT HMAC secrets in the repo.
- Same `kid` format ambiguity between ciphertext and key store.
- Envelope parsers that trust length fields and panic on hostile input.
- Assuming KMS encryption context is secret; it is authenticated metadata, and must come from the trusted request, not from the envelope.

## Interview questions
1. **Why is nonce reuse in GCM catastrophic?** Same keystream for two messages, so plaintext XOR leaks, and the GHASH key can be recovered, allowing forgeries.
2. **Why include a version/kid in the AAD?** So an attacker cannot swap headers to cause algorithm or key confusion without failing authentication.
3. **How do you avoid RSA PKCS#1 v1.5 decryption risks?** Do not use it for new designs; use OAEP, a KEM or ECDH.
4. **What belongs in a crypto code review?** Algorithm choice, nonce handling, key custody, verification before use, constant-time compare, logging, error uniformity, dependency pinning.
5. **How would you sign release artifacts?** Keyless Sigstore from CI with OIDC identity, publish provenance, verify at admission.

## Recap
- Use AEAD via a high-level API; control nonces.
- One generic error for decrypt failures.
- Keys in KMS/HSM; code holds handles; no secrets in logs.
- Version every ciphertext.
- Test with KATs, property tests and fuzzing.
- Pin and sign the supply chain; short-lived CI credentials.

## Sources
- `Cryptography_Engineering_Handbook/05_platform_and_secdev.md` sections B1 (SDLC), B2 (secrets), B3 (rotation), B4 (storage), B5 (logging), B6 (testing), B7 (SAST), B8 (dependencies), B9 (anti-patterns), B11 (CI/CD), "Crypto Code Review Checklist"
- `Cryptography_Engineering_Handbook/REVIEW_part3.md` anti-pattern review and Go/Java code notes
- NIST SP 800-38D limit on random-IV invocations: [added background]
