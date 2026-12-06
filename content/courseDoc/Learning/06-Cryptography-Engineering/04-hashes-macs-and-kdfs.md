# 04 - Hashes, MACs and key derivation

## Why it matters
Hashes, MACs and KDFs are the glue of every protocol: fingerprints, certificate signatures, token integrity, TLS key schedule, password storage. Mixing them up (a hash as a MAC, a fast hash for passwords, a raw DH output as a key) is a classic source of vulnerabilities.

## Core ideas
- **Cryptographic hash**: deterministic, fixed-size digest of arbitrary input. No key.
  - Preimage resistance: given `h`, hard to find `m` with `H(m)=h` (about `2^n` work).
  - Second-preimage resistance: given `m1`, hard to find `m2` with the same hash (about `2^n`).
  - Collision resistance: hard to find any pair (about `2^(n/2)`, birthday bound).
- **MAC**: keyed tag giving integrity and authenticity to holders of the key. No non-repudiation.
- **HMAC** (RFC 2104, FIPS 198-1): `HMAC(K,m) = H((K' xor opad) || H((K' xor ipad) || m))`, `ipad=0x36..., opad=0x5c...`.
- **KDF**: derives keys from other secrets. Two families:
  - Key derivation from a high-entropy secret (DH output, master key): **HKDF** (RFC 5869).
  - Password hashing from low-entropy secrets: **Argon2id**, scrypt, bcrypt, PBKDF2. Deliberately slow and (for Argon2/scrypt) memory-hard.

| Hash | Output | Status |
|---|---|---|
| MD5 | 128 | Broken; collisions in seconds |
| SHA-1 | 160 | Collisions demonstrated (SHAttered 2017; chosen-prefix 2019-2020). Do not use for signatures or certificates |
| SHA-256 / SHA-384 / SHA-512 | 256/384/512 | Default. Merkle-Damgard, so length extension applies unless truncated |
| SHA-512/256 | 256 | Truncated SHA-512; not length-extendable |
| SHA-3 / SHAKE (FIPS 202) | 224-512 / XOF | Sponge; no length extension; SHAKE is an XOF used by ML-KEM/ML-DSA |
| BLAKE2 (RFC 7693), BLAKE3 | 256+ | Fast; no FIPS status |

Minimum for new designs: 256-bit output.

## How it works
**Length extension.** For Merkle-Damgard hashes (MD5, SHA-1, SHA-2), knowing `H(secret || m)` and `len(secret || m)` lets an attacker compute `H(secret || m || padding || ext)` without the secret. So `tag = SHA256(key || msg)` is not a secure MAC (Flickr API, 2009). HMAC, SHA-3, BLAKE2 or SHA-512/256 are not affected in this way.

**HKDF** has two stages:
1. Extract: `PRK = HMAC(salt, IKM)` concentrates entropy into a uniform key.
2. Expand: `T(i) = HMAC(PRK, T(i-1) || info || i)` with `T(0)` empty and counter `i` a single byte starting at 1; `OKM` is the first `L` bytes of `T(1)||T(2)||...`.

`info` gives domain separation: derive an encryption key with `info="app v1 enc"` and a MAC key with `info="app v1 mac"`. TLS 1.3 uses HKDF throughout (see `06-tls-13-handshake-and-records.md`).

**Password hashing.** Store `algorithm || parameters || salt || hash` (PHC string format, for example `$argon2id$v=19$m=...,t=...,p=...$salt$hash`) so parameters can be upgraded.

| Option | When | Baseline (OWASP, per source) |
|---|---|---|
| Argon2id (RFC 9106) | Default | `m=46 MiB (47104 KiB), t=1, p=1` (or `m=19 MiB, t=2, p=1`), 16-byte salt, 32-byte output |
| scrypt | If Argon2 unavailable | `N=2^17, r=8, p=1` per OWASP [added background] |
| bcrypt | Legacy systems | cost 10 or more; 72-byte input limit [added background] |
| PBKDF2-HMAC-SHA256 | FIPS-only environments | at least 600,000 iterations |

**Hash-then-sign**: signatures hash first because the signature primitive works on small inputs (see `05-public-key-and-signatures.md`).

![Cryptography cheat sheet panels on hash functions, MACs and KDFs](assets/cryptography-complete-cheat-sheet.png)

In the cheat sheet, panels 3, 4 and 6 show the hash properties (deterministic, preimage- and collision-resistant, avalanche), MAC use with a shared key (HMAC, CMAC, GMAC/Poly1305; HMAC-SHA256 in JWT HS256), and KDFs (HKDF, PBKDF2, Argon2) feeding encryption, MAC and nonce material. It also warns never to use plain SHA-256 for passwords.

## Example
HMAC-SHA256 with constant-time verification (Go):

```go
package macs

import (
	"crypto/hmac"
	"crypto/sha256"
)

func Tag(key, msg []byte) []byte {
	m := hmac.New(sha256.New, key)
	m.Write(msg)
	return m.Sum(nil)
}

func Verify(key, msg, tag []byte) bool {
	// hmac.Equal is constant-time
	return hmac.Equal(Tag(key, msg), tag)
}
```

HKDF deriving two independent keys from a shared secret (Go, `golang.org/x/crypto/hkdf`):

```go
import (
	"crypto/sha256"
	"io"
	"golang.org/x/crypto/hkdf"
)

func DeriveKeys(secret, salt []byte) (enc, mac []byte, err error) {
	enc, mac = make([]byte, 32), make([]byte, 32)
	if _, err = io.ReadFull(hkdf.New(sha256.New, secret, salt, []byte("app v1 enc")), enc); err != nil {
		return
	}
	_, err = io.ReadFull(hkdf.New(sha256.New, secret, salt, []byte("app v1 mac")), mac)
	return
}
```

Java: `MessageDigest.isEqual(a, b)` is the constant-time comparison; for HKDF use BouncyCastle `HKDFBytesGenerator` (the JDK `javax.crypto.KDF` HKDF API was preview in JDK 24 and final later; verify your JDK).

### Extras from handbooks 01 and 02 (added by GAP-CRY)
- **KMAC (NIST SP 800-185 section 4)** is a keyed MAC built on cSHAKE (KMAC128/KMAC256; the KMACXOF variants give arbitrary-length output). Use it when you already depend on SHA-3/SHAKE or want a customisation string for domain separation. The handbook notes that an earlier draft wrongly cited RFC 8702 for KMAC; RFC 8702 is SHAKE in CMS. Per source, Go's `x/crypto/sha3` has cSHAKE but no KMAC wrapper (use `circl/mac/kmac` or build it on cSHAKE); Java has Bouncy Castle `KMAC`. I did not verify these package names.
- **BLAKE2 (RFC 7693)** has a built-in keyed mode, salt and personalisation, and BLAKE2b runs inside Argon2. **BLAKE3** is a Merkle-tree hash with XOF, keyed and KDF modes and no RFC. Both are fast and not FIPS-approved; use SHA-256/SHA-3 where compliance matters.
- **Pepper**: a server-wide secret applied as `HMAC(pepper, password)` before Argon2id (or through Argon2's secret-data parameter), kept in an HSM or KMS and not in the database. A stolen database alone then resists offline cracking. It supplements per-user salts, never replaces them. Rotating a pepper means re-hashing at next login, so store a pepper version with each hash [added background].
- **scrypt (RFC 7914)** is acceptable but Argon2id is preferred; the source example uses `N=2^17, r=8, p=1`.

> **Note (source conflict):** handbook 02 section 4.2 imports `org.bouncycastle.jcajce.provider.digest.SHAKEDigest`. The Bouncy Castle class I know is `org.bouncycastle.crypto.digests.SHAKEDigest`, and the JDK `MessageDigest` does not expose SHAKE. I also could not confirm its BLAKE3 Java sample (`jcajce.provider.digest.Blake3`). Check imports before copying.

## Pitfalls and misconceptions
- `SHA256(key || msg)` as MAC: length extension. Use HMAC.
- Comparing tags with `==`, `bytes.Equal`, `Arrays.equals`: timing leak. Use `hmac.Equal` / `subtle.ConstantTimeCompare` / `MessageDigest.isEqual`.
- Plain or fast hashes for passwords (SHA-256, MD5): GPU cracking in billions per second.
- Using a raw ECDH output directly as a key. Always pass it through HKDF with a context label.
- HKDF is not for low-entropy passwords; it adds no work factor.
- MAC key reused as encryption key.
- Hashing is not encryption and cannot be "decrypted"; short or guessable inputs can still be brute-forced.
- "SHA-256 is broken by length extension": only when used naively as a MAC; truncation and HMAC fix it.

## Interview questions
1. **Collision vs preimage resistance?** Collision: any two inputs with the same hash (birthday, `2^(n/2)`); preimage: reverse a given hash (`2^n`). Collisions break signatures and certificates first, which is why SHA-1 is dead for those.
2. **Why HMAC instead of `H(key||msg)`?** Length extension on Merkle-Damgard hashes; HMAC's nested construction avoids it.
3. **MAC vs signature?** MAC uses a shared secret (no non-repudiation); signature uses a private key (anyone with the public key can verify).
4. **What does HKDF do and when do you use it?** Extract-then-expand: turns high-entropy secret material into independent keys; use after key agreement. Not for passwords.
5. **How should you store passwords?** Argon2id with unique salt and tuned parameters (PBKDF2 where FIPS requires), stored with parameters in a PHC string.

## Recap
- SHA-256/384/512 or SHA-3 for hashing; never MD5 or SHA-1 where collisions matter.
- HMAC for MAC; constant-time compare always.
- HKDF for key derivation with distinct `info` labels per purpose.
- Argon2id (or PBKDF2 in FIPS mode) for passwords, parameters stored with the hash.
- Prefer AEAD over separate MAC (see `03-symmetric-encryption-and-aead.md`).
- Merkle-Damgard hashes need HMAC to be safe as MACs.

## Sources
- `Cryptography_Engineering_Handbook/01_foundations.md` sections 5 (hashing), 6 (MAC/HMAC), 19 (key derivation).
- `Cryptography_Engineering_Handbook/02_algorithms.md` sections 4-6 and section 9 defaults (key sections).
- `secImg/cryptography.png` panels 3, 4, 6.
- scrypt/bcrypt parameters are [added background].

> **Note (source conflict):** source writes HKDF-Expand as `OKM = HMAC(PRK, info || ctr)`. RFC 5869 chains blocks: `T(i) = HMAC(PRK, T(i-1) || info || i)`. For the first block the two forms coincide, but the general form is the chained one.
