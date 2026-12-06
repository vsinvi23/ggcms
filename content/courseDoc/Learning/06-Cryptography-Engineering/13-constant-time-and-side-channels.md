# Constant-time code and side channels

## Why it matters
A correct algorithm can still leak its key through how long it takes, which cache lines it touches, how much power it draws, or which error it returns. These leaks are exploited remotely (timing, padding oracles) and locally (cache, fault, power). The handbook mentions constant-time compare and lattice side channels but has no dedicated chapter; this doc consolidates them and adds background marked [added background].

## Core ideas
- **Side channel**: information leaking through an implementation property rather than the algorithm's input/output: time, cache state, power, EM emissions, faults, error messages.
- **Constant-time code**: execution time, memory access pattern and control flow do not depend on secret values. It does not mean "takes the same wall-clock time every run".
- **Oracle**: any observable that tells an attacker whether a secret-dependent check passed (padding valid, MAC valid, PKCS#1 header valid).
- **Blinding / masking**: randomising secret-dependent intermediate values so leakage is uncorrelated with the secret.
- **Fault attack**: inducing errors (voltage glitch, Rowhammer-style bit flips) and using the faulty output to recover keys.

## How it works
### What must be constant-time
1. **Secret comparisons**: MAC tags, tokens, password hashes. Early-exit comparison leaks how many leading bytes matched.
2. **Secret-dependent branches**: `if secret_bit` in modular exponentiation or scalar multiplication.
3. **Secret-dependent table lookups**: classic software AES with T-tables leaks via cache timing. Use AES-NI or bitsliced code.
4. **Variable-time arithmetic**: big-number libraries that normalise length, division and modular reduction that vary with value (the 2023 "KyberSlash" timing issues were of this kind [added background]; verify details).
5. **Error handling**: distinct errors or timings for "bad padding" and "bad MAC" (Lucky 13, Bleichenbacher/ROBOT lineage). Return one generic failure and do equal work.

### Defences by layer
| Layer | Practice |
|---|---|
| API | Use `subtle.ConstantTimeCompare` (Go), `MessageDigest.isEqual` (Java), `hmac.compare_digest` (Python), `crypto.timingSafeEqual` (Node) |
| Protocol | AEAD instead of CBC plus MAC; RSA-OAEP or KEM instead of PKCS#1 v1.5; implicit rejection in decapsulation |
| Library | Use maintained libraries with constant-time cores; never write your own bignum or AES |
| Compiler | Compilers may rewrite constant-time C into branches; use audited code and test the built binary |
| Hardware | AES-NI, hardware RNG, HSM or secure element for key operations; masked implementations against power analysis |
| Test | dudect-style statistical timing tests, valgrind-based secret-taint checks (ctgrind-style), fuzzing with timing |

### Lattice (PQC) specifics
Per the handbook (7.17.3, 7.17.4): ML-KEM and ML-DSA contain NTT, sampling and rejection loops that are easy to write with secret-dependent branches or indices. Known defence themes: fixed-bound NTT loops, branch-free sampling, masked NTT against DPA, redundant verification of a signature before release (fault defence), and identical control flow whether the Fujisaki-Okamoto re-encryption check passes or fails. Falcon (FN-DSA) uses floating-point Gaussian sampling, which is notably hard to make constant-time; prefer ML-DSA unless signature size dominates.

## Example
HMAC verification, correct in four ecosystems.

```go
// Go: both slices from hmac.Sum / decoded header; lengths are fixed (32 bytes).
if subtle.ConstantTimeCompare(expected, got) != 1 { return errBadMAC }
```
```java
// Java
if (!java.security.MessageDigest.isEqual(expected, got)) throw new SecurityException("bad mac");
```
```python
import hmac
ok = hmac.compare_digest(expected, got)
```
```javascript
const crypto = require('crypto');
// timingSafeEqual throws if lengths differ, so check length first (length is not secret here).
const ok = expected.length === got.length && crypto.timingSafeEqual(expected, got);
```

Note `subtle.ConstantTimeCompare` returns 0 immediately when lengths differ. That is fine for fixed-length MACs, but it leaks length for variable-length secrets.

## Pitfalls and misconceptions
- "Network jitter hides timing." Statistical averaging over many requests recovers microsecond differences; this is demonstrated in the literature.
- Comparing hashes of the secrets "fixes" timing only if the hash input is unpredictable to the attacker; compare MACs with a per-request random key or use the constant-time API.
- Java `Arrays.equals`, Go `bytes.Equal` and `==` on strings are not constant-time.
- Constant-time source does not guarantee constant-time machine code, or constant-time on microcode with data-dependent instruction timing.
- Speculative execution (Spectre class) breaks isolation assumptions; mitigations are mostly platform-level.
- ECDSA nonce bias or reuse leaks the key regardless of timing: RFC 6979 deterministic nonces or CSPRNG hedging. Sony's PS3 signing key was recovered from a constant ECDSA `k` [added background].
- Rejecting on a fault-detected state with a distinct message creates a new oracle.

> **Note (source conflict):** Source 7.1.1 says Grover-style (BHT) collision search drops SHA-256 collision resistance to about 85 bits. That is a theoretical query-count figure; REVIEW_part1 flags the quantum collision claims. Quantum collision attacks are widely considered no better than classical ones in realistic cost models (huge memory). Treat SHA-256 collision margin as roughly 128 bits for planning; use SHA-384 where policy asks for more. Verify before relying on this.

## Interview questions
1. **Why is `==` on MACs a vulnerability?** Early termination makes response time depend on the first mismatching byte; an attacker recovers the tag byte by byte.
2. **How does a padding oracle work and what removes it?** Distinguishable errors reveal whether CBC padding is valid; use AEAD, or uniform errors and constant-time processing.
3. **Why is table-based software AES risky?** Secret-indexed lookups change cache state, observable by a co-resident attacker; use AES-NI or bitsliced AES.
4. **What is implicit rejection in ML-KEM?** On a failed re-encryption check, decapsulation returns a pseudorandom key derived from a secret value and the ciphertext, so the caller sees no distinct failure.
5. **How do you test for constant-time behaviour?** Statistical timing comparison (dudect) between fixed and random inputs, plus taint-style tools, on the compiled artifact.

## Recap
- Any compare of secret values uses a constant-time primitive.
- No secret-dependent branches or table indices in crypto code you own; better, own none.
- One error, equal work, for all decryption and verification failures.
- Protocol choice (AEAD, OAEP/KEM) removes whole oracle classes.
- Hardware and masking address power and fault attacks.
- Lattice code needs audited implementations; do not hand-roll.

## Sources
- `Cryptography_Engineering_Handbook/05_platform_and_secdev.md` B9 anti-pattern #2 and #4, B1.4 item 5, checklist item 22
- `Cryptography_Engineering_Handbook/07_pqc.md` sections 7.8.2, 7.17.3, 7.17.4
- `Cryptography_Unlocked.docx` Chapter 18 ("Golden Rules", "Common Vulnerabilities")
- Library API facts and historical attacks: general knowledge [added background]; verify before relying on specifics
