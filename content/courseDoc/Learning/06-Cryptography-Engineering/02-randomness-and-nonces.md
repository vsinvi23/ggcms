# 02 - Randomness, nonces and IVs

## Why it matters
Every key, nonce, salt and blinding value comes from a random source. If the source is predictable or a nonce repeats, the strongest algorithm fails silently. Most AEAD disasters (AES-GCM nonce reuse, ECDSA nonce reuse) are randomness or nonce-management bugs.

## Core ideas
- **CSPRNG**: a cryptographically secure pseudorandom generator, seeded from OS entropy. Output is unpredictable even if past output is known.
- **PRNG (non-crypto)**: `rand()`, `java.util.Random`, Mersenne Twister, `math/rand`. Predictable from a few outputs. Never for secrets.
- **TRNG / hardware RNG**: physical noise source (TPM, HSM, RDSEED). Use as an input to the OS pool, not in place of it.
- **Nonce**: "number used once". Must be unique per key. Predictable is fine for CTR/GCM.
- **IV for CBC**: must be unique and unpredictable (random).
- **Salt**: unique per derived secret, not secret.
- **Birthday bound**: with `q` random values of `b` bits, collision probability is about `q^2 / 2^(b+1)`.

| Value | Required property |
|---|---|
| CBC IV | Unique and unpredictable |
| GCM / ChaCha20-Poly1305 / CTR nonce | Unique per key |
| KDF/password salt | Unique per secret, random |
| Key | Uniform random from CSPRNG (or derived by KDF from high-entropy secret) |

## How it works
**Correct sources by platform**

| Platform | Call |
|---|---|
| Linux | `getrandom(2)` (or `/dev/urandom`; blocking `/dev/random` is not needed on modern kernels) |
| Windows | `BCryptGenRandom` with the system-preferred RNG |
| macOS / iOS | `getentropy(3)`, `SecRandomCopyBytes` |
| Go | `crypto/rand.Read` |
| Java | `new SecureRandom()` (default provider uses the OS) |
| Python | `secrets` module / `os.urandom` |
| Node | `crypto.randomBytes` |

`SecureRandom.getInstanceStrong()` may block on some platforms; the default constructor is normally enough [added background].

**Nonce strategies for 96-bit AEAD nonces (AES-GCM, ChaCha20-Poly1305)**

| Strategy | Safe volume | Failure mode |
|---|---|---|
| Random 96-bit | Keep under 2^32 messages per key (NIST SP 800-38D limit for random IVs) | Birthday collision |
| Counter (epoch + counter) | 2^64 per epoch | Counter rollback after a restart if not durable |
| Per-sender id + counter | Per sender | Id reuse across hosts or restarts |
| XChaCha20-Poly1305, 192-bit random nonce | Random is safe at any practical volume | Not in FIPS; needs libsodium/x/crypto |
| AES-GCM-SIV (RFC 8452) | Nonce reuse leaks only message equality | Slightly slower, less hardware support |

Collision probability for random 96-bit nonces is about `q^2 / 2^97`. At `q = 2^32` it is about `2^-33`, which is why SP 800-38D caps random-IV use at 2^32 invocations per key. Rotate the key before that.

**Replay protection** is a related nonce problem. A MAC or AEAD proves a message is authentic, not that it is fresh. Options: timestamp plus window, per-message nonce stored for the validity window, or a sequence number with a sliding window (as in IPsec/DTLS). TLS 1.3 uses the implicit record sequence number in the AEAD nonce so replay or reorder fails authentication.

**Deterministic vs randomized encryption.** Randomized encryption hides equality of plaintexts. Deterministic encryption (AES-SIV) leaks equality but permits equality search on encrypted columns. Use deterministic only when you must search, and accept the leakage.

**Fork and VM safety.** A userspace DRBG seeded once and then forked produces the same stream in each child. Kernel `getrandom` is fork-safe. VM snapshot restore can also replay state [added background]; prefer fresh OS entropy.

![Symmetric cryptography one-page sheet including nonce/IV management and what happens if a GCM nonce is reused](assets/symmetric-crypto-aes-gcm-cheat-sheet.png)

The image has panels 5-7 on nonce/IV rules: CBC needs a random 128-bit IV, CTR a 96-128-bit unique value, GCM a unique 96-bit nonce per key, and reuse loses confidentiality and integrity. Details of the other panels are in `03-symmetric-encryption-and-aead.md`.

## Example
AES-256-GCM with a random nonce, nonce stored in front of the ciphertext (Go):

```go
package main

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"errors"
)

func Seal(key, plaintext, aad []byte) ([]byte, error) {
	block, err := aes.NewCipher(key) // 32-byte key -> AES-256
	if err != nil {
		return nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	nonce := make([]byte, gcm.NonceSize()) // 12 bytes
	if _, err := rand.Read(nonce); err != nil {
		return nil, err // never fall back to a weaker source
	}
	return gcm.Seal(nonce, nonce, plaintext, aad), nil // nonce || ct || tag
}

func Open(key, blob, aad []byte) ([]byte, error) {
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	if len(blob) < gcm.NonceSize() {
		return nil, errors.New("short ciphertext")
	}
	n, ct := blob[:gcm.NonceSize()], blob[gcm.NonceSize():]
	return gcm.Open(nil, n, ct, aad)
}
```

### Equality search without deterministic encryption of the data (handbook 01 section 13; added by GAP-CRY)
Deterministic encryption leaks which rows hold equal values; if 30% of users share one password, the column gives an attacker a histogram (the source's example). The source's mitigation is a **blind index** (my term): store the data in one column with randomised AEAD, and in another column an `HMAC-SHA256` of the normalised value under a separate key. Equality search hits only the index column. Range queries would need order-revealing or order-preserving schemes, which leak more. The index still leaks equality of indexed values, so use it only on fields where that is acceptable, and do not reuse the DEK as the HMAC key.

> **Note (source conflict):** the source's SIV sample (`siv.NewGCM` from `secure-io/siv-go`) uses a nonce built from ASCII `'0'` bytes and says GCM-SIV is "deterministic under reused nonce". That is correct, but a constant nonce makes it deterministic encryption with all the leakage above; do it deliberately or not at all.

## Pitfalls and misconceptions
- Counter nonce held only in memory: a restart resets it and repeats nonces. Persist the counter before use, or use random nonces with a per-key message cap.
- Deriving a nonce from the plaintext hash or from `time.Now()`: same plaintext gives the same nonce; clocks collide.
- `new SecureRandom(seed)` with a fixed seed on some providers yields a deterministic generator. Do not pass seeds [added background].
- Real RNG failures: Debian OpenSSL 2006-2008 (about 15-bit effective seed space), Android `SecureRandom` 2013 (repeated ECDSA nonces, stolen wallet funds), Juniper Dual_EC 2015 (backdoored DRBG parameters). ROCA (Infineon, 2017) is often listed with these but was a flawed RSA prime-generation algorithm, not only an RNG bug.
- Using `/dev/random` "because it is more secure": no practical benefit on modern kernels, and it can block.
- Assuming random nonces are always safe: only below the birthday limit.

## Interview questions
1. **Why must a GCM nonce never repeat under one key?** Repeats reuse the CTR keystream (XOR of two ciphertexts leaks plaintext XOR) and expose the GHASH key, allowing tag forgery.
2. **Random or counter nonces?** Random is stateless but limited to about 2^32 messages per key for 96-bit nonces. Counters are unlimited but need durable state. SIV or XChaCha20 avoid both problems.
3. **Difference between IV for CBC and nonce for GCM?** CBC IV must also be unpredictable; GCM nonce only unique.
4. **What is a safe source of randomness in Go and Java?** `crypto/rand`; `SecureRandom`.
5. **How do you stop replay if the message is authentic?** Freshness data: nonce, timestamp, or a sequence number with a window.

## Recap
- Only OS CSPRNGs for keys, nonces, salts.
- Nonce uniqueness is a hard requirement for GCM, ChaCha20-Poly1305 and CTR.
- Cap random 96-bit nonces at 2^32 messages per key and rotate.
- Persist counters, or use XChaCha20-Poly1305 or AES-GCM-SIV.
- Authentication does not give freshness; add replay defences.
- Fail closed if the RNG errors.

## Sources
- `Cryptography_Engineering_Handbook/01_foundations.md` sections 9 (entropy), 13 (deterministic vs randomized), 14 (replay), 15 (nonce and IV management).
- `cryptography.png` (symmetric/AES-GCM one-page sheet), copied as `assets/symmetric-crypto-aes-gcm-cheat-sheet.png`.
- Platform call table adapted from source; SecureRandom, seed, fork/VM notes are [added background].

> **Note (source conflict):** source lists ROCA with "RNG disasters" and says it came from "a buggy RNG"; ROCA (CVE-2017-15361) was a structure flaw in Infineon's RSA key generation library, not a seeding failure.
