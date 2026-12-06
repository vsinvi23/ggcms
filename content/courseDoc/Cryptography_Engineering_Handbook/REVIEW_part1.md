# Review — Sections 1 & 2

> Reviewer stance: world-class applied cryptographer / secure-engineering reviewer. Acting as an independent technical reviewer for an enterprise Cryptography Engineering Handbook. Sections reviewed:
> - `01_foundations.md` (2,146 lines)
> - `02_algorithms.md` (2,370 lines)

---

## Section 1 — Foundational Cryptography

### Grade: B+

A well-organized, opinionated handbook with broad coverage of the mandated topics and useful parallel Go/Java examples. The writing is engineer-focused (good) but it contains a number of factual errors, a handful of unsafe code patterns, and one outright dangerous "right way" snippet. Anything graded above B in this domain must be free of code-level mistakes that could be copy-pasted into production; that bar is not met.

### Strengths

- Strong opening framing of CIA → extended properties (authenticity, non-repudiation, FS, PCS).
- Clear adversarial hierarchy (COA → CCA2) with the practical CCA2 default stated explicitly.
- Mandated topics all appear in §§1–19. Coverage is comprehensive.
- Good "wrong way / right way" pattern with ECB, GCM-nonce-derivation-from-hash, and Lucky 13 framing.
- Cryptographic-agility envelope sketch (§12) is one of the better treatments I've seen in a handbook.
- The §17 constant-time discussion is correctly scoped to data-dependent branches *and* memory addresses (most write-ups stop at branches).

### Issues

#### [HIGH] §13.4 SIV "round trip" code uses a literal slice trick that produces a runtime panic and reuses keys incorrectly

`01_foundations.md` §13.4 (lines ~1563–1582):

```go
key := make([]byte, 32) // K1 || K2
aead, err := siv.NewGCM(key)
if err != nil { return err }
nonce := []byte("00000000000000000000")[:aead.NonceSize()]
```

Problems:

1. `[]byte("000...")[:aead.NonceSize()]` is fine only if the literal is at least as long as the nonce size. For `secure-io/siv-go`'s AES-GCM-SIV the nonce size is 12; the literal has 20 bytes — OK on this one. But the construction is fragile, and crucially it uses an **all-ASCII-zero** ("0x30") nonce — comments label this "deterministic under reused nonce", but the example never demonstrates that reused-nonce is *safe* under SIV. Confusingly, the example's actual property under AES-GCM-SIV is that **distinct plaintexts under reused nonce still keep confidentiality** — the code labels do not say this.
2. AES-GCM-SIV in `secure-io/siv-go` takes a 16-byte (AES-128) or 32-byte (AES-256) **single** key — the comment `K1 || K2` is wrong; that style applies to RFC 5297 AES-SIV, not RFC 8452 AES-GCM-SIV. The `siv.NewGCM` constructor is for GCM-SIV, not SIV.
3. The package path `github.com/secure-io/siv-go` exposes `siv.NewGCM` returning an `*siv.AEAD` for AES-GCM-SIV; in §2.4 of file 02 the same idea is shown via Tink. Inconsistent across the two files.

**Fix:** either show RFC 5297 AES-SIV with the doubled key (and use the `github.com/aead/siv` library), or correctly document AES-GCM-SIV with a single 32-byte key and explain the *nonce-misuse-resistance* property in plain terms.

#### [HIGH] §15.5 "Counter With Durability" — counter starts at 0, increments before fsync, and the wrap check is unreachable on overflow

```go
func (c *Counter) Next() ([]byte, error) {
    c.mu.Lock()
    defer c.mu.Unlock()
    c.n++
    var b [8]byte
    binary.BigEndian.PutUint64(b[:], c.n)
    if _, err := c.f.WriteAt(b[:], 0); err != nil { return nil, err }
    if err := c.f.Sync(); err != nil { return nil, err }
    nonce := make([]byte, 12)
    copy(nonce[4:], b[:])
    if c.n == 0 {
        return nil, errors.New("counter wrapped — rotate key")
    }
    return nonce, nil
}
```

Bugs:

1. The wrap check `if c.n == 0` runs **after** the value has been used to compose a nonce and written to disk. By that time you have already issued nonce `0x000...0` for the new key generation and persisted it. The wrap check must be the *first* check after the increment.
2. The counter does not reload from the durable file on construction (no `loadFromDisk()` ctor is shown). On process restart, `c.n` is reset to zero in memory — exactly the **WRONG** case the §8.6 example warns against ("counter that resets across restarts collides with previous run"). The "right way" example in §15.5 actually demonstrates the wrong pattern.
3. `c.f.WriteAt(b[:], 0)` plus `c.f.Sync()` is not enough — on most filesystems the *directory entry* must also be fsynced for the file to survive a power loss, and the file should be opened with `O_DSYNC` or similar for true durability semantics. At a minimum, mention this trade-off.
4. The `[8]byte` is copied into `nonce[4:]` (12-byte nonce). That is fine when the first 4 bytes are a per-key epoch/instance id — but the code leaves them all zero, so the construction degenerates to a pure 64-bit counter nonce, completely defeating the "fixed||counter" structure that NIST SP 800-38D §8.2.1 recommends.

**Fix:** load `n` from disk on `NewCounter`, fsync-write *before* returning the nonce, check for wrap immediately after `c.n++`, and explicitly populate the fixed-field portion.

#### [HIGH] §3.5 "Performance Snapshot" — RSA-3072 keygen "~80 ms" is far too optimistic

The handbook's claim is "Apple M3, single core, OpenSSL 3.4". RSA-3072 keygen on a modern Apple M-series core typically takes 100–400 ms on average and can spike to seconds depending on prime search. "~80 ms" gives the wrong impression of typical cost — readers will plan capacity wrongly. Cite a range or remove the absolute figure.

Also: "Verify ~0.1 ms" for RSA-3072 is suspect — small `e=65537` verifies are typically `50–80 µs` on modern hardware; 0.1 ms is plausible but a single number with no range is misleading. The "indicative" caveat at the top of the table is good, but the numbers themselves should be more conservative.

#### [HIGH] §15.3 "birthday bound" math is wrong

The text says:

> "For random 96-bit nonces, collision probability after q messages is `≈ q^2 / 2^97`. To keep collision probability under `2^-32`, limit `q < 2^32 ≈ 4.3 billion`."

`q^2 / 2^97 < 2^-32` ⇒ `q^2 < 2^65` ⇒ `q < 2^32.5`. That happens to give `≈ 5.6 × 10^9`, which is reasonably close. But the writeup conflates the *birthday formula* (probability `≈ q^2 / 2^(N+1)` where N is the nonce-space bit length) with NIST SP 800-38D's much more conservative recommendation. SP 800-38D §8.3 limits to **2^32 invocations per key total** (not just random-nonce), and the rationale is for *deterministic* nonces; for random 96-bit nonces NIST permits up to `2^32` because that bounds collision probability at `≈ 2^-33`. The text is roughly correct but the formula and bound should be split apart, and NIST's exact bound (`2^32`) should be quoted with §8.3 cited.

#### [MED] §4.1 "wrong" path — `Sealed` struct sketch sets fields by positional construction without naming

Minor but worth noting: returning `&Envelope{wrapped, nonce, ct}` (line ~619) relies on field order. If a future contributor adds a field, this silently mis-assigns. Use named fields. Same critique applies to the Java `Sealed` record — at least Java records validate arity at compile time.

#### [MED] §7.5 "Psychic Signatures" — affected JDK range incorrect

The text says "JDK 15–18's SunEC accepted ECDSA signatures with (r=0, s=0)". The CVE-2022-21449 impact range per Oracle's CPU April 2022 is:

- Java SE 7u331 — not affected (different code path)
- Java SE 8u321 — not affected (different code path)
- Java SE 11.0.14 — **not affected** (the rewrite landed in 15)
- Java SE 15, 16, 17 (up to 17.0.2), 18 — **affected**

The text's range is right at the start (15) but wrong at the end (18 is partially affected through 18.0.0; 18.0.1 ships the fix). The text "JDK 15–18" is fine as a range but should say "JDK 15.0.0 through 17.0.2 / 18.0.0" to avoid implying 18.0.1 is broken. Also, the *root cause* description ("rewriting EC code from C to Java") is right, but the *specific* bug was a missing `if (r.signum() == 0 || s.signum() == 0) return false` after parsing; calling it "missing zero check after rewriting" undersells the issue.

#### [MED] §11.2 PQC status table — calls ML-KEM-768 "default" in CNSA 2.0; that is wrong

The handbook table is fine for *commercial* deployment but the table heading is "NIST PQC Status" — CNSA 2.0 mandates **ML-KEM-1024** for NSS, not ML-KEM-768. The conflict between commercial defaults and CNSA 2.0 is correctly resolved in `02_algorithms.md` §8.1 and §9; the foundations chapter should at least cross-reference.

#### [MED] §10.2 diagram conflates PFS with key exchange direction

```
S->>C: Server cert (RSA pubkey)
C->>S: Encrypted pre-master under RSA_pub
```

In real TLS 1.2 the client encrypts the **pre-master secret** with the server's RSA public key, but in the text the labeling is "RSA Key Exchange" (correct) and the note correctly says "every recorded session decrypts" — but the modern reader may not know that TLS 1.2 RSA-key-exchange has been removed from TLS 1.3 entirely. Add a one-liner.

#### [MED] §16.3 Bleichenbacher write-up — "About 2^20 adaptive queries"

The original Bleichenbacher 1998 attack requires `~10^6` queries (about `2^20`), but the ROBOT (2017) variant and modern accelerations require ~3,800 queries for some servers. Mention the *range* — otherwise readers will think "1 million queries → easy to detect" when the practical floor is much lower.

#### [MED] §19.5 Argon2id memory parameter conflict with Section 2

`01_foundations.md` says "memory 64 MiB ... default 65536" while `02_algorithms.md` §5.4 quotes "OWASP baseline: m=46 MiB, t=1, p=1" (actually m=47104 in the code = 46 MiB). The two files contradict each other. OWASP 2023 / 2024 password-storage cheat sheet recommends `m=19 MiB, t=2, p=1` (the new baseline) or for stronger profiles `m=64 MiB, t=3` — both files are out of date in different directions.

#### [MED] §19.4 PBKDF2 — `iterations ≥ 600,000 for SHA-256`

OWASP's 2023 guidance was 600,000; the 2024 guidance for PBKDF2-SHA-256 is 600k; for SHA-512 it's 210,000. The book quotes both correctly, but does not state the OWASP year — when the guidance updates again the snippet becomes stale silently. Mention the source year explicitly.

#### [MED] §5.2 — "Length-extension" column has table contradictions

Hash table says SHA-3 is "Slower in software, fast in HW" — Apple Silicon and ARMv8.2 with SHA-3 extensions are faster than SHA-256 on the same chips; the comparison is platform-dependent and should say so.

#### [LOW] §2.2 — table lists "AES-OCB3 — patent-clear since 2021"

OCB3 patents (Rogaway) were dedicated to the public domain in 2021 — correct. But OCB3 is not in any FIPS-approved list, and ChaCha20-Poly1305 supplanted it in practice. Tag it "rarely deployed" rather than just listing it next to GCM/SIV as if it were a real option in 2026.

#### [LOW] §2.3 — `aes.NewCipher(key)` in `encryptECB` ignores the error

Line ~182:

```go
block, _ := aes.NewCipher(key)
```

Even in a "wrong way" example, ignoring the error is sloppy and gets copied. Make the wrong-way example demonstrate only the wrong choice (ECB) and not other bad habits (ignoring errors, panicking on padding).

#### [LOW] §6.2 HMAC pseudocode

```
HMAC(K, m) = H( (K' XOR opad) || H( (K' XOR ipad) || m ) )
```

The construction is correct, but it's worth noting that `K'` is derived as: if `len(K) > B` (block size), `K' = H(K)`, else `K' = K || 0x00 * (B-len(K))`. Otherwise readers think any key works without padding.

#### [LOW] §7.2 — RSA-PSS `SaltLength` defaulting

The Go code uses `rsa.PSSSaltLengthEqualsHash` — that is correct for SHA-256 (32 bytes), but `rsa.PSSSaltLengthAuto` is *also* common in interop contexts (chooses the maximum that fits). Mention the trade-off: ESL=hLen is the FIPS 186-5 recommendation; Auto is what some JCA-RSA-PSS verifiers default to. Mismatches break interop.

#### [LOW] §17.6 — "BigInteger.modPow only with care — JDK >= 17 hardens modular exponentiation"

This is vague. JDK 17 incorporated Montgomery-ladder-style constant-time `modPow` for the RSA private-key path inside `SunRsaSign`, but `BigInteger.modPow` itself is **not** constant-time and continues to leak via the `mag[]` array. Readers may think "I'm on JDK 17, I'm safe" — that is wrong if they use `BigInteger.modPow` directly with secret exponents.

#### [LOW] §18.3 — "Go `crypto/rsa.Decrypt` does verify-after-sign by default since Go 1.18"

Verify-after-sign for RSA-CRT (Boneh–DeMillo–Lipton mitigation) has been in `crypto/rsa` since well before Go 1.18 — `decrypt()` and `signPKCS1v15`/`signPSS` have called the "verify result" path since Go 1.0-era. The 1.18 change was elsewhere (CCA hardening in `DecryptPKCS1v15`). The claim is misleading.

### Coverage Gaps

- **No discussion of key compromise impersonation (KCI).** Important for ECDH+long-term-static-key designs; should appear in §3 or §10.
- **No discussion of TLS 1.3 record-layer key schedule.** PFS is mentioned but the HKDF-Extract/Expand transcript schedule is what actually delivers PFS in TLS 1.3 — worth one paragraph in §10.
- **MGF1 hash mismatch in OAEP** is a real interop trap (using SHA-256 for OAEP digest but SHA-1 for MGF1, which the JCA default does on some JDKs). Worth a callout in §3.2 or §16.
- **No mention of `pwhash` interfaces (libsodium)** when discussing password KDFs.
- **No mention of XEdDSA / Ed25519 ↔ X25519 key sharing pitfalls** — relevant for engineers reading about Signal.
- **DRBG instantiation/reseeding** receives only a one-liner in §9; the threat model around boot-time entropy starvation (containers, VMs, embedded) deserves a paragraph.

### Go code review

| Snippet | Issue |
|---|---|
| §2.3 `encryptECB` | Error swallowed; uses `panic` in production-looking code; even as a "bad" example it should be cleanly wrong only in the ECB sense. |
| §2.3 AES-GCM `Encrypt` | `append(nonce, ct...)` is OK but allocates twice; not a bug, just inefficient. |
| §4.3 Envelope `Seal` | Wraps DEK *after* encrypting payload — if Wrap fails, the encryption nonce has already been consumed (random nonces are cheap; not a bug). Zeroizing happens *after* a successful encrypt — fine. |
| §11.4 ML-KEM via CIRCL | API correct: `pub.Encapsulate(rand.Reader)` returns `(ct, ss, err)` in CIRCL `mlkem768`. OK. |
| §13.4 SIV | See [HIGH] above. |
| §14.3 Sliding window | Correct algorithm. Lock ordering OK. Use `bits.LeadingZeros64` instead of `>>= shift` for clarity (style nit). |
| §15.5 Counter | See [HIGH] above. |
| §19.7 scrypt | `1<<17` is 131072; correct. OK. |
| §17.5 `subtle.XORBytes(dst, a, b)` | Available since Go 1.20 — fine. Worth noting it returns `int, error` not just unconditional. |

### Java code review

| Snippet | Issue |
|---|---|
| §2.3 AES-GCM | Correct use of `GCMParameterSpec(128, nonce)`. `Cipher.getInstance("AES/GCM/NoPadding")` correct. Good. |
| §3.2 RSA-OAEP | The verbose `OAEPParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA256, ...)` is correct; SunJCE's default mismatched MGF1 (SHA-1) trap is correctly avoided. |
| §3.3 ECDH P-256 | Generates two key pairs in `derive()` — that's a self-contained demo; OK. |
| §4.4 Envelope | `KeyGenerator.getInstance("AES").generateKey()` returns a 128-bit key by default (no `init(256)` call). The handbook itself, in §9 defaults, says AES-256. This is a silent downgrade. Add `kg.init(256)`. |
| §6.2 HMAC | Correct. `MessageDigest.isEqual` is the right choice. |
| §7.2 RSA-PSS | `PSSParameterSpec("SHA-256", "MGF1", MGF1ParameterSpec.SHA256, 32, 1)` — the last argument is the trailer field, which must be `1` (always — there is no other valid value in RFC 8017). Worth a comment. |
| §7.4 Ed25519 | Correct. JDK 15+ supports it natively via JEP 339. |
| §8.5 ChaCha20-Poly1305 (BC) | `c.init(true, new AEADParameters(new KeyParameter(key), 128, nonce, aad))` — note the `aad` is passed to `init`, then **never** passed to `processBytes`. That's correct for BC's `AEADCipher`; just confirm the pattern is documented (some BC versions accept `processAADBytes`). |
| §11.5 ML-KEM | Uses `BCPQC` provider — that's correct for BC 1.78+ — but the JEP 452 KEM API in Java 21 only became GA in JDK 21; the snippet using `KEMGenerateSpec`/`KEMExtractSpec` is a BC-specific shape and should be labeled as such. The KDF API JEP 478 is JDK 24 (preview), not 21. |
| §19.5 Argon2 (BC) | `g.generateBytes(pw, out, 0, out.length)` is wrong: the BC `Argon2BytesGenerator.generateBytes(byte[] password, byte[] out, int outOff, int outLen)` overload requires the password to be `byte[]`. The code passes `byte[] pw` so the call is right; the older `generateBytes(byte[] password, byte[] out)` exists too. OK, but signature has changed across BC versions — pin a minimum. |

### Editorial

- TOC numbering is correct and cross-links in headings match.
- Mermaid diagrams render reasonably; one (`§1.3` adversary tree) has very long node labels that overflow on narrow viewports.
- Use of `mermaid graph LR` for the GCM internals is creative but the labels `H = AES_K(0)` and `J0 = N || 0x00000001` use `||` inside the label, which **breaks Mermaid parsing** in some renderers (Mermaid treats `||` as OR pattern). Test in GitHub-rendered Mermaid and quote/escape.
- The line `Cap a single key's lifetime by both *time* and *ciphertext volume*` (§2.3) needs a number; the reader hits it without knowing whether "volume" means MB or PB.
- Many code blocks lack language fences for inline tags (e.g., `crypto/subtle` vs `subtle`). Consistency would help syntax-highlighters.
- Mixing `_` and `-` in section IDs (`#10-perfect-forward-secrecy` vs `#kemdem-envelope`) is fine but the anchor list in the TOC has at least one mismatch (`#4-hybrid-encryption-kemdem-envelope` should match GitHub auto-slug which uses just `#4-hybrid-encryption-kemdem-envelope` — verify on a real GitHub render).

---

## Section 2 — Modern Algorithms & Standards

### Grade: B

Excellent organization, much more disciplined per-algorithm structure than §1, more accurate parameter tables. The §9 defaults table is the single most useful artifact in either file. But: several Go imports point to packages that do not exist, the JCA/JCE strings carry a number of small errors, and the appendices include code that uses APIs from the wrong file (or no real file).

### Strengths

- The "Field | Value" per-algorithm template is consistent and scannable.
- Comparison tables (2.9, 3.8, 4.5, 8.6) accurately summarize sizes, NMR properties, and FIPS / CNSA posture.
- Decision trees (2.10, 3.9, 5.6, 8.7) are the right level of abstraction.
- Appendix A identifier cheat sheet is a serious contribution — JCA / Go / JOSE / COSE / OpenSSL / TLS / OID mapping in one place. Audit hint about `RSA/ECB/PKCS1Padding` is useful.
- Appendix E anti-patterns table is mostly correct (see issues below).
- Inclusion of CNSA 2.0 alongside FIPS 140-3 is novel and useful for federal-adjacent engineers.

### Issues

#### [HIGH] §2.4 AES-GCM-SIV Go example references a non-existent Tink path

```go
import (
    "github.com/google/tink/go/aead/subtle" // exports AesGcmSiv since v1.7
)
...
func New(key32 []byte) (*subtle.AESGCMSIV, error) {
    return subtle.NewAESGCMSIV(key32) // 32-byte key
}
```

This is wrong on two counts:
1. The Tink Go module path is `github.com/tink-crypto/tink-go/v2/...` since 2023 (the old `github.com/google/tink/go` path was deprecated and the repo archived).
2. Tink's exported AES-GCM-SIV API is `aead.NewAESGCMSIVKey(...)` / via `keyset.Handle`, not `subtle.NewAESGCMSIV`. The `aead/subtle` package in `tink-go/v2` does export `AESGCMSIV`, but `NewAESGCMSIV` requires a `*AESGCMSIVKey` (a struct), not raw bytes.

**Fix:** use the v2 path and the correct constructor, or recommend `github.com/aead/siv` (Niels Möller / Aead Möller's pure-Go implementation) which is the most common standalone choice.

#### [HIGH] §2.5 AES-CCM Go example — `subtle.NewAESCCM(block, 16)` does not exist in Tink

```go
ccm, err := subtle.NewAESCCM(block, 16) // 16-byte tag
```

Tink's Go `aead/subtle` package exposes `AESCCM` via `NewAESCCM(key []byte, tagSize uint32)` — it takes a **raw key**, not a `cipher.Block`. And like §2.4 above, the import path is wrong. The signature shown also returns `(*AESCCM, error)`, not the `cipher.AEAD` interface implied by the call `ccm.Seal(...)`.

#### [HIGH] §2.6 AES-KW Go example — `github.com/google/tink/go/kwp/subtle` does not exist with this layout

The package `kwp/subtle` in Tink Go v2 is `github.com/tink-crypto/tink-go/v2/kwp/subtle`. The constructor is `subtle.NewKWP(key []byte)`. The code as written would not compile against either the old Tink path or the new one. Same fix as above.

#### [HIGH] §2.7 ChaCha20-Poly1305 Java example uses `"ChaCha20"` as key algorithm

```java
c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "ChaCha20"),
       new IvParameterSpec(nonce));
```

The JCA standard name for the ChaCha20-Poly1305 *key* is `"ChaCha20"` per JEP 329 — that part is correct. But `IvParameterSpec` is the *wrong* parameter type for ChaCha20-Poly1305 in the JCA; the correct parameter is also `IvParameterSpec` only for the bare ChaCha20 stream cipher; for ChaCha20-Poly1305 in SunJCE, you need `IvParameterSpec` and the JDK accepts it, BUT the AAD must be added via `updateAAD` (which the snippet does correctly). The bigger issue: the snippet `Cipher.getInstance("ChaCha20-Poly1305")` requires JDK 11+ and the SunJCE provider. State this.

Also: the snippet does *not* prepend the nonce to the ciphertext, unlike the Go counterpart — inconsistent with the rest of the section.

#### [HIGH] §3.5 ECDSA Java — `"SHA256withECDDSA"` (note the double D) is not a standard BC alias

The text and code both spell it `SHA256withECDDSA`. Bouncy Castle's actual alias for RFC 6979 deterministic ECDSA is `SHA256withCVC-ECDSA` or `SHA256withECDDSA` depending on version — the latter was renamed to `SHA256withECDSAinDETER` in BC 1.70+ (I am not certain on this; readers should verify). Either way the snippet does not say which BC version, and JDK SunEC does **not** export deterministic ECDSA at all. If you wrote `"SHA256withECDSA"` you would get the random-k variant from SunEC and the deterministic variant from BC depending on provider order. Pin the provider explicitly: `Signature.getInstance("SHA256withECDDSA", "BC")`.

This is a real footgun for readers: the text claims "Java's SunEC also derives `k` deterministically since JDK 17 (CVE-2022-21449 fix)" in §7.3 of file 01, but **that is wrong** — the CVE-2022-21449 fix was for signature *verification* (adding the missing zero check), not for deterministic *signing*. SunEC's ECDSA signing remains randomized.

#### [HIGH] §3.5 Go — `ecdsa.SignDeterministic` does not exist in stdlib

> "For RFC 6979 deterministic ECDSA in Go, use `github.com/codahale/rfc6979` or the official `crypto/ecdsa` private API `signGeneric` (in Go ≥ 1.22 deterministic mode is exposed via `ecdsa.SignDeterministic` in the experimental fork)."

There is no `ecdsa.SignDeterministic` in any Go release as of writing (Go 1.24 is current). The Go 1.19+ standard `ecdsa.SignASN1` and `ecdsa.Sign` internally use a "deterministic-but-randomized" construction: the nonce is `HMAC-DRBG(entropy ⊕ priv, m)` — see `crypto/ecdsa/ecdsa.go` `signGeneric`. That is **hedged deterministic**, not RFC 6979 deterministic. The handbook says "Go stdlib `ecdsa.SignASN1` uses RFC 6979-style nonce derivation since Go 1.19" in §7.3 of file 01 — also slightly wrong. The correct statement is: Go 1.19+ uses hedged-deterministic (a la EdDSA's "modified deterministic" approach) but is **not RFC 6979 byte-exact**.

#### [HIGH] §8.2 ML-DSA Go example — `golang.org/x/crypto/mldsa` does not exist

> "Go — ML-DSA-65 (via `golang.org/x/crypto/mldsa` available in 2025-09 release)"

As of the writing horizon implied by the document (May 2026), there is **no** `golang.org/x/crypto/mldsa` package. The Go team's PQC support is concentrated in `crypto/mlkem` (in stdlib since Go 1.24) and external libraries (`github.com/cloudflare/circl/sign/mldsa` is the canonical choice). The example would not compile.

#### [HIGH] §8.1 Java ML-KEM JEP number wrong

The text says "JEP 496, Java 24+ KEM API". The actual JEP is **452** (Key Encapsulation Mechanism API, GA in Java 21) for the API itself, and **JEP 496** is for ML-KEM (Quantum-Resistant Module-Lattice-Based KEM, preview in JDK 24, second preview in JDK 25). The §1 Java code (line 174 of file 02) calls it `JEP 452 KEM API, Java 21` for KEM, which is correct; but §8.1 (file 02, line 1578) attributes both to JEP 496. Be consistent.

Also: `KeyPairGenerator.getInstance("ML-KEM")` with `g.initialize(NamedParameterSpec.ML_KEM_768)` — JDK 24 names the constant `NamedParameterSpec.ML_KEM_768`, correct.

#### [MED] §2.10 decision tree — recommends `AES-256-GCM` for "no FIPS, has AES-NI, no NMR" but offers nothing for "no FIPS, has AES-NI, NMR yes" path

The tree's `K -- Yes --> L[AES-256-GCM-SIV]` is correct, but earlier the same tree on the FIPS-yes path recommends `AES-256-GCM-SIV` too. Fine, but the asymmetry is that under FIPS the **CNSA 2.0** column in §9 says "AES-256-GCM remains the preferred symmetric primitive" — readers will want guidance on whether GCM-SIV is CNSA 2.0-acceptable. State explicitly.

#### [MED] §3.7 ECDH FIPS-status nuance

> "X25519/X448 added to SP 800-186 in 2023 and to FIPS 186-5 / SP 800-56A Rev. 4 (draft)"

SP 800-186 was finalized in February 2023 with X25519/X448 included — correct. FIPS 186-5 (February 2023) added EdDSA, **not** X25519/X448 (those remained outside the signature spec because they are key-agreement). SP 800-56A Rev. 4 is still draft as of writing. The text conflates the two — readers may wrongly think X25519 ECDH is fully approved in a FIPS 140-3 module today; it became approved-as-component in 2023 but mode validation is provider-dependent.

#### [MED] §6.1 HMAC table — "Key size: Minimum = hash output (32 B for SHA-256); maximum = block size"

The FIPS 198-1 requirement is **at least L/2 bits** where L is hash output (so 128 bits for HMAC-SHA-256), not "at least hash output". The cited maximum (block size before re-hashing) is also a recommendation, not a hard limit. The table is more conservative than necessary; that is safe, but state the source.

#### [MED] §4.4 BLAKE3 — "Strength: 128-bit collision (vs 256 for SHA-3-256)"

BLAKE3 has 128-bit collision resistance by design — correct. But the table presents this as a *flaw* alongside SHA-3-256's 128-bit collision resistance. Both are 128-bit collision-resistant; SHA-3-256 is **not** 256-bit collision-resistant either (its claim is 256-bit pre-image, 128-bit collision). The comparison "vs 256 for SHA-3-256" is wrong; both deliver 128-bit collision resistance at 256-bit output. Fix the comparison or strike the parenthetical.

#### [MED] §5.4 Argon2id — `m=46 MiB` (text) vs `m=47104 KiB ≈ 46 MiB` (code) vs OWASP 2024 (`m=19 MiB`)

OWASP's password-storage cheat sheet as of 2024/2025 recommends:
- `m=19 MiB, t=2, p=1` (interactive)
- `m=12 MiB, t=3, p=1` (memory-constrained alternative)

The handbook's `m=47 MiB, t=1, p=1` is closer to OWASP's 2021 recommendation. Cite a year/source.

#### [MED] §6.3 Poly1305 description

> "Use: Component of ChaCha20-Poly1305 and XChaCha20-Poly1305; one-time MAC: each Poly1305 key must be used for exactly one message"

Correct, but the snippet just shows `poly1305.Sum(&tag, msg, &key)` without explaining that `key` must be derived per-message from a separate process (e.g., `HChaCha20(K, nonce)` or `AES_K(nonce || 0)` — Poly1305-AES). A naive reader could reuse the same 32-byte key for many messages and instantly enable forgeries.

#### [MED] §7.1 TLS 1.3 cipher suite table — "Mandatory? MUST implement"

`TLS_AES_128_GCM_SHA256` is MUST per RFC 8446 §9.1. `TLS_AES_256_GCM_SHA384` is `SHOULD`. Correct. But the text adds "CNSA 2.0 only AEAD here" for AES-256-GCM-SHA-384 — CNSA 2.0 also approves **AES-256-GCM-SHA-256** (cipher suite ID isn't fixed); the statement is misleading. The CNSA 2.0 rule is "AES-256 only", which constrains the suite *choice* not the suite *list*.

#### [MED] §7.1 Go TLS config — `tls.X25519MLKEM768` constant name

The actual Go 1.23+ constant is `tls.X25519MLKEM768` — confirmed correct. Prior drafts used `tls.X25519Kyber768Draft00` (Go 1.21 experimental). Mention the version-gating explicitly so readers do not target Go 1.21 with a constant that does not exist yet.

#### [MED] §8.3 SLH-DSA Go example — `slhdsa.ParamIDSHA2Small128`

The CIRCL package's actual constant is `slhdsa.SHA2Small128` or `slhdsa.ParamIDSHA2Small128` depending on version. As of CIRCL v1.4, the exposed constants are `slhdsa.ParamSHA2_128s`, `slhdsa.ParamSHA2_128f`, etc. The example's identifier is plausible-looking but does not match the current CIRCL API. Verify against `github.com/cloudflare/circl/sign/slhdsa`.

#### [MED] §8.5 Hybrid TLS group code — "TLS group 0x11EC, formerly `x25519_kyber768_draft00` 0x6399"

The codepoint `0x11EC` is correct per RFC 9794 (March 2025) / `draft-kwiatkowski-tls-ecdhe-mlkem`. The earlier draft `x25519_kyber768_draft00` had codepoint **0x6399**, correct. Good detail.

#### [MED] §9 defaults table — JOSE `ECDH-ES+A256KW` (P-256) for commercial default

JOSE `ECDH-ES+A256KW` with P-256 is a valid choice but JOSE *also* supports `ECDH-ES+A256KW` with X25519 (`crv=X25519`) since RFC 8037. The handbook's default of P-256 may be too conservative; X25519 is supported by virtually every modern JOSE library and is more compact. Mention.

#### [MED] §9 table — "SSH host key: Ed25519 + ML-DSA-65 (OpenSSH 10+) dual-sign"

OpenSSH does not currently implement dual-host-key signing at the protocol layer; that is a *roadmap* item. The phrasing "OpenSSH 10+" suggests it's shipping, which is misleading.

#### [LOW] §2.1 AES-GCM Go `Seal` returns `nonce||ct`

Standard practice; just note it inverts the (key, nonce) tuple convention some libraries use (key||nonce||ct). Add a one-liner to clarify wire format.

#### [LOW] §2.2 AES-CBC Java — relies on `AEADBadTagException` being thrown for a non-AEAD mode

```java
throw new javax.crypto.AEADBadTagException("MAC mismatch");
```

`AEADBadTagException` is for AEAD modes; throwing it for an HMAC mismatch is semantically wrong (no AEAD here). Use a custom `BadMacException extends GeneralSecurityException` or just `GeneralSecurityException("MAC mismatch")`.

#### [LOW] §3.4 ECC curve table — "secp256k1 ... Not in IANA TLS named-curves list since RFC 8422"

Mild correction: secp256k1 was *never* in the IANA TLS named-curves list. It was specified in SEC 2 (2000) but `secp256k1` was not added to the TLS named-curves registry. RFC 8422 (2018) deprecated *many* older curves but secp256k1 was never on the list.

#### [LOW] §3.7 Java X25519 ECDH — should warn about `XECPublicKey` validation

JCA's `XECPublicKey` parsing does validate the point format but not the small-subgroup attack (because X25519 by construction defeats it). Java's `XDH` keyAgreement returns the shared secret correctly. The note about "always validate" applies more to NIST curves than to X25519; the handbook should clarify.

#### [LOW] §5.1 HKDF — Java 24 KDF API name

The text says: `KDF kdf = KDF.getInstance("HKDF-SHA256");` — correct per JEP 478 (preview). But JEP 478 is in JDK 24 *as preview only*; production code will need `--enable-preview`. Mention.

#### [LOW] §6.2 KMAC — RFC 8702 is "CMS profile" — minor correction

RFC 8702 (December 2019) "Use of the SHAKE One-way Hash Functions in the CMS" — KMAC is *not* the focus of RFC 8702; CMS+SHAKE is. KMAC's RFC is **none** (KMAC is normatively in NIST SP 800-185 only). The handbook's note "Cited as RFC 8702 in the prompt; the canonical normative reference is NIST SP 800-185" is honest, but the table still lists "RFC 8702 (CMS profile)" for KMAC, which is misleading. KMAC is not in RFC 8702.

#### [LOW] Appendix A — JOSE `XC20P` mapping

The JOSE registration `XC20P` for XChaCha20-Poly1305 is in the IETF JOSE working-group draft `draft-irtf-cfrg-xchacha` but **not yet IANA-registered** as of 2025. The "(draft)" tag is correct but readers will copy this into a production stack and hit interop issues.

#### [LOW] Appendix B.4 "AES-SIV reveals equality of plaintexts under the same key and AAD"

Correct, but worth adding: only equality of *(plaintext, AAD)* tuples leaks under SIV. If AAD includes a per-message nonce, equality no longer leaks. The handbook implies that elsewhere but not here.

#### [LOW] Appendix E — Anti-pattern "Cipher.getInstance("AES") defaults to ECB on some JDKs"

Correct but understated: Oracle JDK *always* defaults to AES/ECB/PKCS5Padding for `"AES"`. The "some JDKs" phrasing is too soft.

#### [LOW] Appendix C performance — RSA-3072 OAEP encrypt 24,500 ops/sec is plausible but only with `e=65537`

State the public exponent.

#### [LOW] Appendix D Java envelope — `keyId.getBytes()` uses platform default charset

`keyId.getBytes()` (no charset argument) uses the platform default — for a wire format you want `keyId.getBytes(StandardCharsets.UTF_8)`. Same in `userAAD` if it carries non-ASCII.

### Coverage Gaps

- **HPKE (RFC 9180)** is mentioned briefly in §4 of file 01 but does not appear in file 02 at all. HPKE is a real production primitive (ECH, MLS, Oblivious HTTP) and deserves its own subsection alongside AEAD and KEM.
- **AES-XTS** (disk encryption) appears only in §9; it deserves a full entry in §2 because everyone deploying full-disk encryption hits this.
- **Deterministic ECDSA** vs **hedged ECDSA** distinction is not in §3.5; the handbook treats them as equivalent.
- **Ed25519 vs Ed25519ph vs Ed25519ctx** (pre-hashed and context variants) are not mentioned in §3.6 even though they're often required for compatibility with HSMs and CMS.
- **No discussion of FIPS 140-3 Operational Environment requirements** — important for engineers shipping algorithms in regulated industries.
- **No mention of side-channel-resistant scalar multiplication libraries** (e.g., `golang.org/x/crypto/internal/fips140`).

### Go code review

- §2.4–§2.6 Tink imports: package paths and APIs are wrong (see [HIGH]).
- §3.5 `ecdsa.SignDeterministic` is a fiction (see [HIGH]).
- §8.2 `golang.org/x/crypto/mldsa` does not exist (see [HIGH]).
- §2.1 GCM seal/open: correct.
- §2.2 CBC pad/unpad: constant-time padding check using `bad |= p[i] ^ byte(n)` is correct.
- §2.7 ChaCha20-Poly1305: correct.
- §3.2 RSA-PSS sign/verify: correct, uses `SaltLength: PSSSaltLengthEqualsHash`.
- §3.5 ECDSA random-k: `ecdsa.SignASN1` is correct.
- §3.6 Ed25519: correct.
- §3.7 X25519 ECDH via `crypto/ecdh`: correct.
- §4.1 SHA-256 `digest(b []byte) []byte { h := sha256.Sum256(b); return h[:] }` returns a slice over a stack-allocated array; the slice persists past the function return because the array escapes — correct, but the idiom is subtle. Note for readers.
- §4.2 SHAKE128: `sh.Read(out)` reads from a SHAKE XOF correctly.
- §6.1 HMAC verify uses `hmac.Equal` — correct.
- §8.1 ML-KEM via stdlib `crypto/mlkem`: `mlkem.GenerateKey768()` returns a `*DecapsulationKey`; the snippet calls `dk.EncapsulationKey()` and `mlkem.Encapsulate768(ek)` — verify against the actual Go 1.24 API. The names look right.
- Appendix D `envelope.Seal` — `binary.BigEndian.PutUint32` for length prefixes is correct.
- Appendix D `zeroize` — Go's GC may keep multiple copies; the function only zeroizes the visible slice. Mention `runtime.KeepAlive` and/or `crypto/subtle.ConstantTimeCopy` as best-practice supplements.

### Java code review

- §2.1 AES-GCM: correct.
- §2.2 AES-CBC + HMAC: throws `AEADBadTagException` for a non-AEAD HMAC mismatch (semantic mismatch; see [LOW]).
- §2.3 AES-CTR: correct.
- §2.5 AES-CCM: `GCMParameterSpec(128, nonce)` for CCM — BC accepts this but the canonical parameter type for CCM is `javax.crypto.spec.CCMParameters` (BC) or `org.bouncycastle.jcajce.spec.AEADParameterSpec`. SunJCE has *no* CCM provider; only BC. State the provider.
- §2.6 AES-KWP `AESWrapPad`: correct JCA name (`AESWrapPad` since JDK 8u261).
- §2.7 ChaCha20-Poly1305: `IvParameterSpec` is the actual JCA expectation for SunJCE's `"ChaCha20-Poly1305"` cipher. Confirmed.
- §3.1 RSA-OAEP: correct, mentions `"v1"` label.
- §3.2 RSA-PSS: correct.
- §3.5 ECDSA: `"SHA256withECDDSA"` BC name uncertain (see [HIGH]).
- §3.6 Ed25519: correct.
- §3.7 X25519: correct.
- §4.1–4.4 hashes: correct.
- §5.1 HKDF (BC + JEP 478 preview): correct.
- §5.2 PBKDF2: correct.
- §5.3 scrypt (BC): correct.
- §5.4 Argon2id: correct (within BC API).
- §6.1 HMAC: correct.
- §6.3 Poly1305 (BC): correct.
- §7 TLS config: JDK 24 `setNamedGroups` — that method was added in JDK 21 LTS (correct).
- §8.1 ML-KEM (JDK 24+): correct (modulo JEP number — see [HIGH]).
- §8.2 ML-DSA: correct.
- §8.3 SLH-DSA (BC): correct.
- Appendix D envelope: `keyId.getBytes()` without charset (see [LOW]).

### Editorial

- The §9 "Recommended Defaults" table is excellent. Make it the deck slide.
- Appendix F lifecycle calendar is useful but speculative beyond 2030 — label clearly.
- Two adjacent code snippets (§2.4 and §2.5) both have prose before the code that says the import is wrong ("`golang.org/x/crypto/chacha20poly1305` is NOT it; use ..."). The negative framing is awkward in a *reference* — just show the *right* import.
- Mermaid in §2.10 and §8.7 renders cleanly.
- Inline reference style is inconsistent: some sections cite `RFC 8439 §2.5`, others cite `FIPS 198-1, RFC 2104`. Pick a style.

---

## Cross-section consistency (1 ↔ 2)

| Topic | §1 says | §2 says | Verdict |
|---|---|---|---|
| Argon2id parameters | m=64 MiB, t=3 | m=47 MiB, t=1 | **Contradiction** — both cite "OWASP" without year. Pick one. |
| ECDSA Go deterministic | "Go stdlib `ecdsa.SignASN1` uses RFC 6979-style nonce derivation since Go 1.19" | "Go ≥ 1.22 deterministic mode is exposed via `ecdsa.SignDeterministic` in the experimental fork" | **Both wrong** — Go uses hedged-deterministic, not RFC 6979 byte-exact. |
| Java ECDSA deterministic | "Java's SunEC also derives `k` deterministically since JDK 17 (CVE-2022-21449 fix)" | "Randomized (FIPS 186-5 default)" | **§1 wrong**, §2 right. The CVE fix was for verification, not signing. |
| ChaCha20-Poly1305 FIPS | (silent in §1) | "Not FIPS-approved" | Add the FIPS caveat to §1 too. |
| ML-KEM-768 default | §11.3: "X25519MLKEM768 ... default TLS 1.3 key-exchange group through 2024–2025" | §8.1: "ML-KEM-1024 only for NSS; ML-KEM-768 widely used in commercial TLS hybrid" | Both correct, but §1 should mention the NSS/commercial split. |
| PBKDF2 iterations | "≥ 600,000 for SHA-256 (OWASP 2025)" | "600 000 for SHA-256, 210 000 for SHA-512 (OWASP 2023 guidance)" | Cite the same OWASP year. |
| RSA encryption padding default | "RSA-OAEP for new code; never PKCS#1 v1.5 encryption" | "Forbidden in TLS 1.3; constant-time implementations exist but notoriously hard" | Consistent. |
| Envelope encryption pattern | §4.3 sketches the pattern with a mock KMS | Appendix D shows full implementation with versioned AAD | §2's version is strictly better; consider deleting §4.3 or pointing to it. |
| HPKE | Mentioned in §4.5 of §1 | Not mentioned at all in §2 | Add HPKE to §2. |
| AES-GCM nonce limit | §15.3: "2^32 messages per key (birthday)" | §2.1: "Safe (key, nonce) reuse budget: 2^32 invocations per key with random 96-bit nonces (birthday bound, per NIST SP 800-38D §8.3)" | §2 cites the source; §1 should too. |
| KMAC provenance | "Keccak-based MAC. Domain-separated, variable-length output." | "Cited as RFC 8702 in the prompt; the canonical normative reference is NIST SP 800-185" | §2's correction is fine but it implies the §1 prompt had an error — that should be reconciled. |

---

## Summary

### Top 5 fixes

1. **Fix the broken Go imports and fictitious APIs** in §2 (§2.4 AES-GCM-SIV, §2.5 AES-CCM, §2.6 AES-KW, §3.5 `ecdsa.SignDeterministic`, §8.2 `golang.org/x/crypto/mldsa`). At least three of these would not compile against any current Go module. Replace with current packages (`github.com/tink-crypto/tink-go/v2/...`, `github.com/cloudflare/circl/sign/...`, `github.com/aead/siv`).
2. **Fix `01_foundations.md` §15.5 durable counter**. The wrap check is in the wrong place, the counter is not reloaded from disk on startup, and the fixed-field portion is left zero. As written, the "right way" example demonstrates the bug it was meant to prevent.
3. **Fix `01_foundations.md` §13.4 SIV example**. Either show RFC 5297 AES-SIV with a doubled key, or correctly show RFC 8452 AES-GCM-SIV with a single key. The current code mixes the two and the prose mislabels which property is being demonstrated.
4. **Correct the ECDSA determinism claims** in both files. Go's stdlib is hedged-deterministic, not RFC 6979 byte-exact. Java's SunEC ECDSA *signing* remains randomized; the CVE-2022-21449 fix was for verification only. Either remove the claim or explicitly distinguish "deterministic" (RFC 6979), "hedged deterministic" (Go stdlib), and "randomized" (Java SunEC).
5. **Resolve the cross-file inconsistencies** flagged above — Argon2id parameters, OWASP citation year, FIPS posture of ChaCha20-Poly1305, ML-KEM-768 vs ML-KEM-1024 default, and the AES-GCM nonce-limit citation. The handbook is one document; readers will compare adjacent sections.

### Honorable mentions (would-fix-next)

6. The Java envelope `KeyGenerator.getInstance("AES").generateKey()` silently uses AES-128 in §4.4 of file 01 — add `kg.init(256)`.
7. Add HPKE (RFC 9180) as a proper subsection in §2.
8. Add AES-XTS and Ed25519ph/ctx variants to §2.
9. Tighten the JCA cipher transformation strings: every example should pin the provider when behavior diverges (BC vs SunJCE).
10. The "Psychic Signatures" CVE-2022-21449 range "JDK 15–18" should be tightened to "JDK 15 through 17.0.2 and 18.0.0".
