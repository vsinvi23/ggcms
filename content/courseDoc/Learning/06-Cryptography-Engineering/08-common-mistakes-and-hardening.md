# 08 - Common implementation mistakes and hardening

## Why it matters
Real breaches rarely break AES or SHA-256. They exploit how primitives are used: padding oracles, timing leaks, repeated nonces, disabled certificate checks, stale configurations. This document collects the mistakes seen most often in reviews and interviews, with the correct fix, and gives a short 2025-2026 defaults table.

## Core ideas
- **Oracle**: any observable difference (error message, status code, timing) that reveals whether a secret-dependent check passed.
- **Side channel**: information leaked by the implementation (timing, cache, power, EM, faults), not by the algorithm.
- **Constant-time code**: no secret-dependent branches, no secret-dependent memory addresses, no early exits.
- **Downgrade**: forcing a weaker protocol or algorithm than both sides support.
- **Misuse resistance**: choosing APIs and modes that are hard to use wrongly (AEAD, high-level libraries).

## How it works
**Padding oracles (CBC).** CBC needs padded plaintext (PKCS#7: `N` bytes of value `N`). If a server reveals whether padding was valid (different error, different timing) an attacker can decrypt a block about one byte at a time with roughly 128 queries per byte on average (Vaudenay, 2002). Variants: ASP.NET (2010), Lucky 13 (2013, timing of MAC check over padded data in TLS CBC), POODLE (2014, SSL 3.0). Fix: AEAD (verify the tag before any other processing, one uniform error) or, for legacy, Encrypt-then-MAC and verify the MAC first.

**Bleichenbacher (RSA PKCS#1 v1.5 encryption).** A valid/invalid padding distinction lets an attacker decrypt after about a million adaptive queries (1998). It keeps returning: ROBOT (2017), Marvin (2023). Libraries use implicit rejection (return a deterministic pseudo-random plaintext on bad padding). Operational answer: do not use PKCS#1 v1.5 encryption or TLS RSA key exchange; use ECDHE, OAEP, or an ECDH-based KEM such as HPKE.

**Timing and cache side channels.** Variable-time tag comparison (`==`, `bytes.Equal`, `Arrays.equals`) lets an attacker recover a MAC byte by byte. Use constant-time compare. AES table implementations leak through cache; use hardware instructions (AES-NI) or ChaCha20. Examples: Kocher 1996 (RSA timing), Lucky 13, Minerva (2019), TPM-FAIL (2020), Hertzbleed (2022). Defences: constant-time library primitives, process isolation for key material, no co-tenancy with untrusted code on signing hosts, patched HSM/TPM firmware, rate limiting.

**Fault attacks.** A single glitch in RSA-CRT signing can reveal the private key from one faulty signature (Boneh-DeMillo-Lipton). Mitigation: verify the signature before releasing it, and use blinding; mature libraries do this.

**TLS-specific mistakes**
- TLS 1.0/1.1 or SSL 3.0 enabled. TLS 1.0/1.1 are deprecated by RFC 8996 (March 2021).
- Static RSA key exchange (`TLS_RSA_*`): no forward secrecy, Bleichenbacher exposure.
- CBC suites, RC4, 3DES, export, anonymous, NULL ciphers.
- `InsecureSkipVerify`, trust-all trust managers, hostname verification off (see `07-ssl-tls-certificates-and-validation.md`).
- Session ticket keys (STEKs) never rotated, shared across environments, or tickets valid for days: this silently removes forward secrecy for resumed sessions.
- 0-RTT enabled for non-idempotent requests.
- Using the public WebPKI trust store to authenticate client certificates.
- Missing OCSP/CRL monitoring on soft-fail clients.

**Typical code-level anti-patterns**

| Anti-pattern | Why wrong | Fix |
|---|---|---|
| `Cipher.getInstance("AES")` | ECB by default in the standard provider | `AES/GCM/NoPadding` |
| Hard-coded or fixed IV/nonce | Keystream reuse | Random or durable counter nonce |
| AES-CBC/CTR with no MAC | Malleable | AEAD |
| `RSA/ECB/PKCS1Padding` for encryption | Bleichenbacher | OAEP or KEM |
| `SHA1withRSA`, `MD5withRSA` | Collisions | RSA-PSS or ECDSA with SHA-256 or better |
| Plain SHA-256/MD5 for passwords | Fast to brute force | Argon2id / PBKDF2 |
| Non-constant-time tag compare | Timing leak | `subtle.ConstantTimeCompare`, `hmac.Equal`, `MessageDigest.isEqual` |
| JWT: trusting the header `alg` (`none`, RS256 vs HS256 confusion) | Algorithm substitution | Pin the expected algorithm and key per issuer |
| Same key for several purposes | Cross-protocol attacks | Derive per-purpose keys with HKDF |
| Wrapped key stored without key id and version | Cannot rotate | Store key id, version, algorithm with the data |
| Sharing one `Cipher`/`Signature` object across threads | Not thread-safe | One instance per operation |

**Recommended defaults (2025-2026, condensed from the handbook)**

| Purpose | Default |
|---|---|
| Bulk encryption | AES-256-GCM (or AES-128-GCM); ChaCha20-Poly1305 without AES hardware |
| Nonce-misuse resistance | AES-GCM-SIV or XChaCha20-Poly1305 |
| Hash / MAC / KDF | SHA-256 (SHA-384 for CNSA), HMAC-SHA-256, HKDF-SHA-256 |
| Password hashing | Argon2id (PBKDF2-HMAC-SHA-256 at least 600,000 iterations for FIPS) |
| Key agreement | X25519 or P-256 ECDHE; hybrid X25519MLKEM768 in TLS where supported |
| Signatures | Ed25519; ECDSA P-256 for WebPKI; RSA-PSS 3072 for legacy |
| TLS | 1.3, with 1.2 only as ECDHE + AEAD fallback |
| Randomness | OS CSPRNG |

Reference server profile (nginx, in the style of the Mozilla "intermediate" profile; verify against the current Mozilla generator before use):

```nginx
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305;
ssl_prefer_server_ciphers off;
ssl_session_tickets off;     # or rotate ticket keys frequently
ssl_stapling on;
ssl_stapling_verify on;
```

**Migration order**: inventory with a scanner (testssl.sh, SSLyze) -> upgrade stacks to support TLS 1.3 -> set min TLS 1.2 -> remove non-ECDHE and CBC suites -> move services to min TLS 1.3 when client mix allows -> enable hybrid post-quantum groups behind a flag and watch handshake failures.

**Corrections to the cheat-sheet images and handbook**

![Complete cryptography cheat sheet (same image as in document 01)](assets/cryptography-complete-cheat-sheet.png)

The image is the one-page cheat sheet; its panel 1.3 labels Ed25519 as "256-bit security" and Ed448 as "448-bit security". Those numbers are key sizes. Ed25519 gives about 128-bit security and Ed448 about 224-bit.

> **Note (source conflict):** `02_algorithms.md` section 7.2 / Java example calls `p.setNamedGroups(new String[]{"x25519_mlkem768", ...})` "JDK 24+", while `04_tls.md` P.3 says stock SunJSSE does not support hybrid PQ groups. `04_tls.md` is the safer statement: JDK 24 added ML-KEM APIs, but hybrid TLS groups in JSSE came later or need BouncyCastle (BCJSSE). Verify on your JDK version. Go supports `tls.X25519MLKEM768` from Go 1.24.

> **Note (source conflict):** `02_algorithms.md` section 9 says hybrid TLS is "mandatory from 2026" and recommends "Ed25519 + ML-DSA-65 dual-sign" as defaults. These are policy-dependent recommendations, not a standard requirement; treat as planning guidance.

> **Note (source conflict):** `04_tls.md` O.1 states PCI DSS 4.0 "bans TLS 1.0/1.1 outright". PCI DSS has prohibited SSL and early TLS for years, with conditions (no known exploits, documented risk mitigation); read the current requirement text. The same section calls TLS 1.0/1.1 MAC-then-encrypt "fundamentally broken"; they are deprecated for lack of modern AEAD, weak hash use in the handshake and BEAST/Lucky-13 class issues, not "broken" in every deployment.

> **Note (source conflict):** `04_tls.md` D.4 says the Mozilla Modern profile allows "the five 1.3 suites"; Mozilla's guidance lists the three (AES-128-GCM, AES-256-GCM, ChaCha20-Poly1305). `04_tls.md` P.2 itself lists three.

## Example
Constant-time verification with a uniform error, Go:

```go
func verify(key, msg, tag []byte) error {
	mac := hmac.New(sha256.New, key)
	mac.Write(msg)
	if !hmac.Equal(mac.Sum(nil), tag) {
		return errors.New("authentication failed") // same message for every failure
	}
	return nil
}
```

Java equivalent: `if (!MessageDigest.isEqual(expectedTag, providedTag)) throw new SecurityException("authentication failed");`.

### Fault injection and calendar notes (handbook 01 section 18, handbook 02 Appendix F; added by GAP-CRY)
RSA-CRT signing computes `m_p` and `m_q` separately and recombines. If a glitch corrupts one half, `gcd(faulty - correct, n)` factors the modulus, so one bad signature can expose the key. Mitigations from the source: verify the signature with the public key before releasing it, use ECC-protected memory and glitch detectors in hardware, and use mature libraries rather than hand-written CRT code. The source says Go's `crypto/rsa` has verified after signing "by default since Go 1.18" and that the JDK's RSA provider does the same; I could not confirm the version, so check your library.

> **Note (source conflict):** the source says Ed25519 "is fault-tolerant by design" and has no analogue of the RSA-CRT fault. That overstates it: Ed25519 signing is deterministic, and published fault attacks exist that exploit exactly that (a faulted run with the same message gives a related signature). Hedged or randomised signing and fault-resistant hardware are the usual mitigations [added background]. Having no CRT is not the same as being fault-proof.

Appendix F of handbook 02 is a 2025-2035 deprecation calendar (RSA-2048 and P-256 dropped from NIST-approved use in 2030, SHA-1 prohibited in 2028, RSA-OAEP/PSS "deprecated for new systems" in 2030 under CNSA 2.0, classical algorithms removed from the FIPS list in 2035). Treat it as per source and policy-dependent. NIST's transition plan for quantum-vulnerable public-key algorithms is a deprecation toward 2030 and disallowance toward 2035, but I could not verify the exact SHA-1 and RSA-OAEP/PSS rows; the "Chrome 124+" hybrid entry is already flagged in doc 18.

## Pitfalls and misconceptions
- "We return a generic error so it is safe": timing and size differences still leak.
- "CBC with HMAC is fine": only if Encrypt-then-MAC, MAC verified first, constant time.
- "TLS fixes everything": it protects the channel, not the application logic or stored data.
- "Compliance equals security": a mandated algorithm list says nothing about nonce handling or key storage.
- Rolling your own protocol or composition instead of using TLS, HPKE, or an AEAD library.
- Logging keys, tokens or plaintext, and storing secrets in source control.
- Never rotating keys, and no way to rotate (no key id or version in stored data).

## Interview questions
1. **What is a padding oracle and how do you prevent it?** A distinguishable response for valid vs invalid padding lets an attacker decrypt CBC data; use AEAD, verify authentication first, return one error.
2. **Why compare MACs in constant time?** Early-exit comparison leaks the length of the matching prefix, allowing byte-wise forgery.
3. **Why are TLS RSA key exchange suites bad?** No forward secrecy and a Bleichenbacher oracle surface; use ECDHE.
4. **What breaks forward secrecy even with ECDHE?** Long-lived session ticket keys, long ticket lifetimes and 0-RTT data.
5. **How do you review code for crypto misuse?** Search for ECB/CBC-no-MAC, constant IVs, `Random` instead of CSPRNG, v1.5 padding, SHA-1/MD5, trust-all TLS settings, non-constant-time compares, JWT `alg` handling, hard-coded keys.

## Recap
- Prefer AEAD and high-level libraries; avoid CBC, v1.5 padding, ECB.
- Compare secrets in constant time; return uniform errors.
- Never disable certificate or hostname verification.
- Remove TLS 1.0/1.1, static RSA and CBC suites; rotate ticket keys.
- Keep libraries and JVMs patched (CVE-2022-21449).
- Version stored ciphertexts and keep key ids for rotation.
- Treat the cheat-sheet images as recall aids and check the numbers.

## Sources
- `Cryptography_Engineering_Handbook/01_foundations.md` sections 16 (padding attacks), 17 (side channels), 18 (fault injection), 7.5 (CVE-2022-21449).
- `Cryptography_Engineering_Handbook/02_algorithms.md` section 9 (defaults), Appendix E (anti-patterns); key sections.
- `Cryptography_Engineering_Handbook/04_tls.md` sections C.5, E.3, I, O (anti-patterns), P (migration); key sections.
- `secImg/cryptography.png` panel 1.3.
- nginx snippet follows the Mozilla server-side TLS guidance from memory [added background]; verify before use.
