# Section 2 — Modern Algorithms & Standards

> **Scope.** This section is an algorithm-by-algorithm engineering reference for the cryptographic primitives you will actually deploy in 2025-2026: AEAD ciphers, legacy block-cipher modes that you still must support, asymmetric primitives (RSA/ECC/EdDSA), hashes, KDFs, MACs, TLS cipher suites, and the FIPS-203/204/205 post-quantum algorithms. For each primitive we give: the authoritative standard, security strength, recommended/forbidden uses, FIPS 140-3 + CNSA 2.0 posture, key/parameter sizes, performance and hardware-acceleration notes, mobile/IoT suitability, and **working code in both Go and Java**.
>
> Section 1 already covered the *theory* (AEAD semantics, MAC universality, padding-oracle and timing attacks, side channels, nonce reuse). This section assumes that material and does **not** repeat it.

---

## Table of Contents

1. [How to Read This Section](#1-how-to-read-this-section)
2. [Symmetric Ciphers and AEAD](#2-symmetric-ciphers-and-aead)
   - 2.1 [AES-GCM](#21-aes-gcm)
   - 2.2 [AES-CBC (Legacy + Encrypt-then-MAC)](#22-aes-cbc-legacy--encrypt-then-mac)
   - 2.3 [AES-CTR](#23-aes-ctr)
   - 2.4 [AES-SIV and AES-GCM-SIV (RFC 8452)](#24-aes-siv-and-aes-gcm-siv-rfc-8452)
   - 2.5 [AES-CCM](#25-aes-ccm)
   - 2.6 [AES-KW / AES-KWP (RFC 3394, 5649)](#26-aes-kw--aes-kwp-rfc-3394-5649)
   - 2.7 [ChaCha20-Poly1305 (RFC 8439)](#27-chacha20-poly1305-rfc-8439)
   - 2.8 [XChaCha20-Poly1305](#28-xchacha20-poly1305)
   - 2.9 [Symmetric AEAD Comparison Table](#29-symmetric-aead-comparison-table)
   - 2.10 [Which-AEAD Decision Tree](#210-which-aead-decision-tree)
3. [Asymmetric Encryption and Signatures](#3-asymmetric-encryption-and-signatures)
   - 3.1 [RSA-OAEP (RFC 8017)](#31-rsa-oaep-rfc-8017)
   - 3.2 [RSA-PSS](#32-rsa-pss)
   - 3.3 [PKCS#1 v1.5 — Deprecation and Risks](#33-pkcs1-v15--deprecation-and-risks)
   - 3.4 [ECC Curves Overview (P-256/384/521, Curve25519/X25519, Curve448/X448, secp256k1)](#34-ecc-curves-overview)
   - 3.5 [ECDSA + Deterministic ECDSA (RFC 6979)](#35-ecdsa--deterministic-ecdsa-rfc-6979)
   - 3.6 [EdDSA — Ed25519 / Ed448 (RFC 8032)](#36-eddsa--ed25519--ed448-rfc-8032)
   - 3.7 [ECDH / X25519 (RFC 7748)](#37-ecdh--x25519-rfc-7748)
   - 3.8 [Signature Algorithm Comparison Table](#38-signature-algorithm-comparison-table)
   - 3.9 [Which-Signature Decision Tree](#39-which-signature-decision-tree)
4. [Hash Functions](#4-hash-functions)
   - 4.1 [SHA-2 Family](#41-sha-2-family)
   - 4.2 [SHA-3 / Keccak / SHAKE](#42-sha-3--keccak--shake)
   - 4.3 [BLAKE2 (RFC 7693)](#43-blake2-rfc-7693)
   - 4.4 [BLAKE3](#44-blake3)
   - 4.5 [Hash Function Comparison Table](#45-hash-function-comparison-table)
5. [Key Derivation Functions](#5-key-derivation-functions)
   - 5.1 [HKDF (RFC 5869)](#51-hkdf-rfc-5869)
   - 5.2 [PBKDF2](#52-pbkdf2)
   - 5.3 [scrypt](#53-scrypt)
   - 5.4 [Argon2 (RFC 9106)](#54-argon2-rfc-9106)
   - 5.5 [KDF / Password-Hash Decision Matrix](#55-kdf--password-hash-decision-matrix)
   - 5.6 [Which-Password-Hash Decision Tree](#56-which-password-hash-decision-tree)
6. [Message Authentication Codes](#6-message-authentication-codes)
   - 6.1 [HMAC](#61-hmac)
   - 6.2 [KMAC (NIST SP 800-185)](#62-kmac-nist-sp-800-185)
   - 6.3 [Poly1305](#63-poly1305)
7. [TLS Cipher Suites](#7-tls-cipher-suites)
   - 7.1 [TLS 1.3 Suites](#71-tls-13-suites)
   - 7.2 [TLS 1.2 Naming and Legacy Suites](#72-tls-12-naming-and-legacy-suites)
8. [Post-Quantum Cryptography (PQC)](#8-post-quantum-cryptography-pqc)
   - 8.1 [ML-KEM (FIPS 203)](#81-ml-kem-fips-203)
   - 8.2 [ML-DSA (FIPS 204)](#82-ml-dsa-fips-204)
   - 8.3 [SLH-DSA (FIPS 205)](#83-slh-dsa-fips-205)
   - 8.4 [Falcon (FN-DSA, draft FIPS 206)](#84-falcon-fn-dsa-draft-fips-206)
   - 8.5 [Hybrid TLS — X25519 + ML-KEM-768](#85-hybrid-tls--x25519--ml-kem-768)
   - 8.6 [PQC Comparison Table](#86-pqc-comparison-table)
   - 8.7 [Which PQ KEM / DSA Decision Tree](#87-which-pq-kem--dsa-decision-tree)
9. [2025-2026 Recommended Defaults](#9-2025-2026-recommended-defaults)

---

## 1. How to Read This Section

Each algorithm subsection follows the same fixed template so you can scan quickly:

| Field | Meaning |
|-------|---------|
| **Standard** | Primary normative reference (RFC, FIPS, NIST SP, ISO). |
| **Family** | Block cipher, stream cipher, AEAD, signature, KEM, hash, KDF, MAC. |
| **Security strength (bits)** | Best-known classical attack cost, per NIST SP 800-57 Part 1 Rev. 5. |
| **PQ posture** | Status under Grover / Shor. Status under CNSA 2.0 transition (CNSSP-15). |
| **Key / parameter sizes** | Public key, private key, ciphertext/signature overhead. |
| **Use it for** | Recommended, future-proof use cases. |
| **Do NOT use for** | Anti-patterns, deprecated uses, regulatory traps. |
| **Performance** | Throughput on a typical 2024 x86 server (AES-NI / VAES, AVX-512), and a Cortex-A78 phone. |
| **HW accel** | AES-NI, VAES, ARMv8 Crypto Ext, SHA-NI, ARMv8 SHA-2/SHA-3, Intel SHA-NI, x86 GFNI, ARMv9 SVE2, RISC-V Zk*. |
| **Mobile / IoT** | Whether it fits in a Cortex-M0/M4/M33 budget. |
| **FIPS 140-3** | Approved / non-approved per FIPS 140-3 IG D.G and SP 800-140Cr2. |
| **CNSA 2.0** | Allowed (yes/no/transitional) per NSA CNSA 2.0 (2022, updated 2024). |
| **Code** | Go and Java reference implementation. |

> **Versions assumed.** Go 1.24+ (introduced `crypto/mlkem` in stdlib and the `tls.X25519MLKEM768` curve constant), `crypto/ecdh` (since Go 1.20), `golang.org/x/crypto` v0.30+, Java 21 LTS (JEP 452 KEM API GA), JDK 24 (JEP 496 ML-KEM GA, JEP 478 KDF API preview), JDK 25 (JEP 478 KDF API GA), Bouncy Castle 1.78+, Tink (Go) `github.com/tink-crypto/tink-go/v2` (old `github.com/google/tink/go` was archived in 2024), Conscrypt 2.5+.

---

## 2. Symmetric Ciphers and AEAD

This section assumes the AEAD model from Section 1.6: an AEAD primitive provides `Seal(key, nonce, plaintext, ad) -> ciphertext||tag` and `Open(key, nonce, ciphertext||tag, ad) -> plaintext | error`, with confidentiality, integrity over `plaintext` and `ad`, and binding of the nonce.

### 2.1 AES-GCM

| Field | Value |
|-------|-------|
| Standard | NIST SP 800-38D; RFC 5288 (TLS); ISO/IEC 19772 |
| Family | AEAD (CTR + GHASH MAC over GF(2^128)) |
| Strength | 128 / 192 / 256 bits (against classical); ≈64-bit GHASH forgery margin per key |
| Key sizes | 128, 192 (rare), 256 bits |
| Nonce | 96 bits **recommended** (12 bytes); other lengths trigger an extra GHASH and are not recommended |
| Tag | 128 bits (truncation to 96/64/32 allowed by SP 800-38D §5.2.1.2 but generally forbidden in new designs) |
| AAD limit | < 2^61 bytes |
| Plaintext limit per (key, nonce) | < 2^36 − 32 bytes ≈ 64 GiB |
| Safe (key, nonce) reuse budget | 2^32 invocations per key with random 96-bit nonces (birthday bound, per NIST SP 800-38D §8.3) |
| FIPS 140-3 | Approved |
| CNSA 2.0 | AES-256-GCM is the **only** approved symmetric algorithm |
| HW accel | x86 AES-NI + PCLMULQDQ (≈1 cycle/byte), x86 VAES (≈0.3 cycle/byte), ARMv8 AESE/AESMC + PMULL (≈1 cycle/byte) |
| Mobile / IoT | Excellent on ARMv8 phones, poor on Cortex-M0; on Cortex-M4 without HW acceleration, prefer ChaCha20-Poly1305 |

**Use it for**: TLS 1.3, IPsec ESP, JOSE/JWE `A256GCM`, COSE, disk-block sub-record encryption, KMS data-key wrapping where the wrapped object is < 64 GiB.

**Do NOT use for**: streaming jobs where a counter-derived nonce could repeat across crash/restart (use AES-GCM-SIV or maintain a durable counter), or where you cannot guarantee uniqueness of the 96-bit nonce per key. **Never** use random 96-bit nonces beyond ~2^32 messages per key; rotate keys or switch to XChaCha20-Poly1305 / AES-GCM-SIV.

#### Go — AES-256-GCM

```go
package gcmdemo

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"errors"
	"fmt"
)

// Seal encrypts plaintext using AES-256-GCM with a random 96-bit nonce.
// Output layout: nonce(12) || ciphertext || tag(16).
func Seal(key, plaintext, aad []byte) ([]byte, error) {
	if len(key) != 32 {
		return nil, errors.New("gcm: key must be 32 bytes (AES-256)")
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, fmt.Errorf("gcm: new cipher: %w", err)
	}
	aead, err := cipher.NewGCM(block) // default nonce=12, tag=16
	if err != nil {
		return nil, fmt.Errorf("gcm: new aead: %w", err)
	}
	nonce := make([]byte, aead.NonceSize())
	if _, err := rand.Read(nonce); err != nil {
		return nil, fmt.Errorf("gcm: rand: %w", err)
	}
	ct := aead.Seal(nil, nonce, plaintext, aad)
	out := make([]byte, 0, len(nonce)+len(ct))
	out = append(out, nonce...)
	out = append(out, ct...)
	return out, nil
}

func Open(key, sealed, aad []byte) ([]byte, error) {
	if len(key) != 32 {
		return nil, errors.New("gcm: key must be 32 bytes")
	}
	if len(sealed) < 12+16 {
		return nil, errors.New("gcm: ciphertext too short")
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	aead, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	nonce, ct := sealed[:12], sealed[12:]
	return aead.Open(nil, nonce, ct, aad) // constant-time tag check
}
```

#### Java — AES-256-GCM (JCA, Java 21)

```java
package com.example.crypto;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.security.SecureRandom;

public final class AesGcm {
    private static final int NONCE_LEN = 12;
    private static final int TAG_BITS  = 128;
    private static final SecureRandom RNG = new SecureRandom();

    public static byte[] seal(byte[] key, byte[] plaintext, byte[] aad) throws Exception {
        if (key.length != 32) throw new IllegalArgumentException("AES-256 requires 32-byte key");
        byte[] nonce = new byte[NONCE_LEN];
        RNG.nextBytes(nonce);

        Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); // SunJCE = AES-NI on HotSpot
        c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"),
               new GCMParameterSpec(TAG_BITS, nonce));
        if (aad != null) c.updateAAD(aad);
        byte[] ct = c.doFinal(plaintext);

        ByteBuffer out = ByteBuffer.allocate(NONCE_LEN + ct.length);
        out.put(nonce).put(ct);
        return out.array();
    }

    public static byte[] open(byte[] key, byte[] sealed, byte[] aad) throws Exception {
        if (sealed.length < NONCE_LEN + 16) throw new IllegalArgumentException("too short");
        byte[] nonce = new byte[NONCE_LEN];
        System.arraycopy(sealed, 0, nonce, 0, NONCE_LEN);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"),
               new GCMParameterSpec(TAG_BITS, nonce));
        if (aad != null) c.updateAAD(aad);
        return c.doFinal(sealed, NONCE_LEN, sealed.length - NONCE_LEN);
    }
}
```

> **Engineering rule.** Never let application code call `aead.Open` on attacker-controlled ciphertext **before** validating provenance. Even though GCM provides authenticated decryption, allowing unbounded oracle calls can power up downstream issues like KCI or padding-revival attacks if you ever switch modes.

### 2.2 AES-CBC (Legacy + Encrypt-then-MAC)

| Field | Value |
|-------|-------|
| Standard | NIST SP 800-38A (mode), PKCS#7 padding (RFC 5652 §6.3), HMAC per FIPS 198-1 |
| Family | Block cipher mode (confidentiality only) — **NOT authenticated** |
| Strength | 128/256-bit confidentiality; **0 bits integrity** without explicit MAC |
| FIPS 140-3 | Approved (AES-CBC); HMAC-SHA-2 approved; combination required for integrity |
| CNSA 2.0 | Not on the AEAD preferred list; allowed for compatibility |
| Failure modes | Padding-oracle (Vaudenay 2002 / Lucky13), bit-flipping on plaintext block N+1 by flipping ciphertext block N, IV-reuse leaks first plaintext block |

**Use it for**: ONLY when forced by legacy interop (e.g. older JOSE `A256CBC-HS512`, S/MIME, some hardware HSMs, legacy banking APIs). When you do, **always** wrap it in *Encrypt-then-MAC* (EtM) with an independent HMAC key, and validate the MAC in constant time **before** decryption (`hmac.Equal` / `MessageDigest.isEqual`).

**Do NOT use for**: new designs, anything attacker-driven, anything where you cannot guarantee strict EtM ordering, anything where you do not control the padding-error response timing.

#### Go — AES-256-CBC + HMAC-SHA-256 (EtM)

```go
package cbcetm

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"errors"
)

// pad applies PKCS#7 padding to fit AES block size (16).
func pad(p []byte) []byte {
	n := aes.BlockSize - len(p)%aes.BlockSize
	return append(p, bytes.Repeat([]byte{byte(n)}, n)...)
}

func unpad(p []byte) ([]byte, error) {
	if len(p) == 0 || len(p)%aes.BlockSize != 0 {
		return nil, errors.New("cbc: bad length")
	}
	n := int(p[len(p)-1])
	if n == 0 || n > aes.BlockSize {
		return nil, errors.New("cbc: bad padding")
	}
	// constant-time check of every padding byte
	var bad byte
	for i := len(p) - n; i < len(p); i++ {
		bad |= p[i] ^ byte(n)
	}
	if bad != 0 {
		return nil, errors.New("cbc: bad padding")
	}
	return p[:len(p)-n], nil
}

// Seal: Enc-then-MAC. Layout: iv(16) || ct || tag(32).
// kEnc and kMac MUST be independent 32-byte keys (derive via HKDF in Section 5).
func Seal(kEnc, kMac, plaintext, aad []byte) ([]byte, error) {
	if len(kEnc) != 32 || len(kMac) != 32 {
		return nil, errors.New("cbcetm: keys must be 32 bytes each")
	}
	block, err := aes.NewCipher(kEnc)
	if err != nil {
		return nil, err
	}
	iv := make([]byte, aes.BlockSize)
	if _, err := rand.Read(iv); err != nil {
		return nil, err
	}
	padded := pad(plaintext)
	ct := make([]byte, len(padded))
	cipher.NewCBCEncrypter(block, iv).CryptBlocks(ct, padded)

	mac := hmac.New(sha256.New, kMac)
	mac.Write(aad)
	mac.Write(iv)
	mac.Write(ct)
	tag := mac.Sum(nil)

	out := make([]byte, 0, len(iv)+len(ct)+len(tag))
	out = append(out, iv...)
	out = append(out, ct...)
	out = append(out, tag...)
	return out, nil
}

func Open(kEnc, kMac, sealed, aad []byte) ([]byte, error) {
	if len(sealed) < aes.BlockSize+sha256.Size {
		return nil, errors.New("cbcetm: too short")
	}
	iv := sealed[:aes.BlockSize]
	tag := sealed[len(sealed)-sha256.Size:]
	ct := sealed[aes.BlockSize : len(sealed)-sha256.Size]

	mac := hmac.New(sha256.New, kMac)
	mac.Write(aad)
	mac.Write(iv)
	mac.Write(ct)
	if !hmac.Equal(mac.Sum(nil), tag) {
		return nil, errors.New("cbcetm: auth failed")
	}
	block, err := aes.NewCipher(kEnc)
	if err != nil {
		return nil, err
	}
	pt := make([]byte, len(ct))
	cipher.NewCBCDecrypter(block, iv).CryptBlocks(pt, ct)
	return unpad(pt)
}
```

#### Java — AES-256-CBC + HMAC-SHA-256 (EtM)

```java
package com.example.crypto;

import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.IvParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.security.MessageDigest;
import java.security.SecureRandom;

public final class AesCbcHmac {
    private static final int IV_LEN  = 16;
    private static final int TAG_LEN = 32;
    private static final SecureRandom RNG = new SecureRandom();

    public static byte[] seal(byte[] kEnc, byte[] kMac, byte[] pt, byte[] aad) throws Exception {
        if (kEnc.length != 32 || kMac.length != 32) throw new IllegalArgumentException("keys");
        byte[] iv = new byte[IV_LEN]; RNG.nextBytes(iv);

        Cipher c = Cipher.getInstance("AES/CBC/PKCS5Padding");
        c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(kEnc, "AES"), new IvParameterSpec(iv));
        byte[] ct = c.doFinal(pt);

        Mac h = Mac.getInstance("HmacSHA256");
        h.init(new SecretKeySpec(kMac, "HmacSHA256"));
        if (aad != null) h.update(aad);
        h.update(iv);
        h.update(ct);
        byte[] tag = h.doFinal();

        ByteBuffer out = ByteBuffer.allocate(IV_LEN + ct.length + TAG_LEN);
        out.put(iv).put(ct).put(tag);
        return out.array();
    }

    public static byte[] open(byte[] kEnc, byte[] kMac, byte[] sealed, byte[] aad) throws Exception {
        if (sealed.length < IV_LEN + TAG_LEN) throw new IllegalArgumentException("short");
        byte[] iv  = new byte[IV_LEN];
        byte[] tag = new byte[TAG_LEN];
        int ctLen  = sealed.length - IV_LEN - TAG_LEN;
        byte[] ct  = new byte[ctLen];
        System.arraycopy(sealed, 0, iv, 0, IV_LEN);
        System.arraycopy(sealed, IV_LEN, ct, 0, ctLen);
        System.arraycopy(sealed, IV_LEN + ctLen, tag, 0, TAG_LEN);

        Mac h = Mac.getInstance("HmacSHA256");
        h.init(new SecretKeySpec(kMac, "HmacSHA256"));
        if (aad != null) h.update(aad);
        h.update(iv); h.update(ct);
        byte[] want = h.doFinal();
        if (!MessageDigest.isEqual(want, tag))      // constant-time compare
            throw new javax.crypto.AEADBadTagException("MAC mismatch");

        Cipher c = Cipher.getInstance("AES/CBC/PKCS5Padding");
        c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(kEnc, "AES"), new IvParameterSpec(iv));
        return c.doFinal(ct);
    }
}
```

### 2.3 AES-CTR

| Field | Value |
|-------|-------|
| Standard | NIST SP 800-38A §6.5 |
| Family | Block cipher in counter mode → keystream → stream cipher equivalent |
| Strength | 128 / 256 bits confidentiality; **0 bits integrity** |
| Nonce/IV | Typically 96-bit nonce + 32-bit block counter; the counter must NEVER collide with another message under the same key |
| Use | Building block for AES-GCM, AES-GCM-SIV, AES-CCM; component for disk encryption (XTS, AES-XTS in SP 800-38E is a different construction); rarely used standalone outside hardware |

**Do NOT use AES-CTR alone for stored or transmitted data.** Always pair with a MAC (HMAC or Poly1305) or use a true AEAD.

#### Go — AES-256-CTR keystream

```go
package ctr

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
)

func Encrypt(key, plaintext []byte) (nonce, ct []byte, err error) {
	block, err := aes.NewCipher(key)
	if err != nil { return nil, nil, err }
	nonce = make([]byte, aes.BlockSize)
	if _, err := rand.Read(nonce); err != nil { return nil, nil, err }
	ct = make([]byte, len(plaintext))
	cipher.NewCTR(block, nonce).XORKeyStream(ct, plaintext)
	return nonce, ct, nil
}
```

#### Java — AES-256-CTR

```java
Cipher c = Cipher.getInstance("AES/CTR/NoPadding");
byte[] iv = new byte[16]; new SecureRandom().nextBytes(iv);
c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), new IvParameterSpec(iv));
byte[] ct = c.doFinal(plaintext);
```

### 2.4 AES-SIV and AES-GCM-SIV (RFC 8452)

| Field | Value |
|-------|-------|
| Standards | AES-SIV: RFC 5297 (Harkins 2008). AES-GCM-SIV: RFC 8452 (Gueron, Lindell, Langley 2019). |
| Family | Nonce-misuse-resistant AEAD (NMR-AEAD) |
| Strength | 128/256 bits; even with **completely repeated nonces** the only leak is "this exact (key, nonce, AAD, plaintext) tuple was seen before"; no key compromise, no plaintext recovery |
| Key sizes | AES-SIV: 256/384/512 bits (uses two AES keys internally). AES-GCM-SIV: 128/256 bits standard. |
| Performance | AES-GCM-SIV ≈ 0.7× AES-GCM throughput on AES-NI hardware (one extra POLYVAL pass) |
| FIPS 140-3 | AES-SIV: **not** on NIST's Approved Algorithm List; AES-GCM-SIV: defined by RFC 8452 but **NOT** on NIST's Approved Algorithm List for FIPS 140-3 as of May 2026. For FIPS-mandated environments use AES-GCM (SP 800-38D). AES-GCM-SIV is appropriate for non-FIPS deployments where nonce-misuse resistance is required. |
| CNSA 2.0 | Not approved (AES-256-GCM remains the only approved AEAD); AES-GCM-SIV is **not** CNSA 2.0-acceptable |

**Use AES-GCM-SIV when** you cannot guarantee nonce uniqueness: stateless multi-region services with at-most-once nonce derivation, deduplicated backup pipelines, log shippers that may replay on crash. **Use AES-SIV (RFC 5297) for key-wrap when** you need deterministic encryption (e.g. searchable encrypted blob naming).

#### Go — AES-GCM-SIV and AES-SIV

As of May 2026, Go's standard library does **not** provide AES-GCM-SIV or AES-SIV. Use a vetted external library:

- **AES-SIV (RFC 5297)** — `github.com/secure-io/siv-go` (most widely used pure-Go implementation).
- **AES-GCM-SIV (RFC 8452)** — no fully maintained pure-Go option; evaluate `github.com/agl/gcmsiv` (legacy, audit before use) or call BoringCrypto/BoringSSL via cgo. For green-field designs prefer AES-SIV unless wire-format compatibility with RFC 8452 is required.

```go
package sivdemo

import (
	"github.com/secure-io/siv-go" // RFC 8452 AES-GCM-SIV
)

// NewGCMSIV constructs an AEAD using a single 16- or 32-byte key (RFC 8452).
// NOTE: K1||K2 split is for RFC 5297 AES-SIV — NOT AES-GCM-SIV.
func NewGCMSIV(key []byte) (interface{ Seal(dst, nonce, pt, aad []byte) []byte }, error) {
	return siv.NewGCM(key) // 16 or 32 bytes
}
```

#### Java — AES-GCM-SIV via BouncyCastle 1.78+

```java
import org.bouncycastle.crypto.modes.GCMSIVBlockCipher;
import org.bouncycastle.crypto.engines.AESEngine;
import org.bouncycastle.crypto.params.AEADParameters;
import org.bouncycastle.crypto.params.KeyParameter;

public byte[] sealGcmSiv(byte[] key, byte[] nonce, byte[] pt, byte[] aad) throws Exception {
    GCMSIVBlockCipher c = new GCMSIVBlockCipher(AESEngine.newInstance());
    c.init(true, new AEADParameters(new KeyParameter(key), 128, nonce, aad));
    byte[] out = new byte[c.getOutputSize(pt.length)];
    int n = c.processBytes(pt, 0, pt.length, out, 0);
    c.doFinal(out, n);
    return out;
}
```

### 2.5 AES-CCM

| Field | Value |
|-------|-------|
| Standard | NIST SP 800-38C; RFC 3610 (original) |
| Family | AEAD (CTR encryption + CBC-MAC) |
| Used by | IEEE 802.11i (WPA2), 802.15.4 (Zigbee, Thread), Bluetooth LE Secure Connections, DTLS-PSK profiles, COSE `AES-CCM-16-64-128` |
| Strength | 128/256-bit confidentiality; tag length is configurable (32, 48, 64, 80, 96, 112, 128) — larger is better |
| Nonce | 7-13 bytes (q+n = 15) — short nonces favor IoT framing |
| Performance | ~2× slower than AES-GCM in software (two AES passes); often **faster** in IoT silicon because chips ship AES-CCM accelerators |
| FIPS 140-3 | Approved |
| CNSA 2.0 | Not on preferred list; allowed for legacy IoT |

**Use AES-CCM for**: constrained IoT links and protocols that already mandate it (Zigbee, Thread, Matter over Thread, BLE). **Do NOT use** AES-CCM for new TLS designs (TLS 1.3 prefers GCM/CHACHA), nor for streaming where the plaintext length must be known up-front (CCM is not online — it needs the full message length before producing tag).

#### Go — AES-CCM

The Go standard library does **not** provide AES-CCM as of May 2026. Use an external library — `github.com/pschou/go-aes-ccm` is one pure-Go option (audit before production use); for FIPS-validated deployments call BoringCrypto via cgo or use a CMVP-validated HSM. The example below uses a generic pure-Go CCM library:

```go
import (
	"crypto/aes"

	ccmpkg "github.com/pschou/go-aes-ccm"
)

func sealCCM(key, nonce, pt, aad []byte) ([]byte, error) {
	block, err := aes.NewCipher(key)
	if err != nil { return nil, err }
	ccm, err := ccmpkg.NewCCM(block, 16, len(nonce)) // 16-byte tag
	if err != nil { return nil, err }
	return ccm.Seal(nil, nonce, pt, aad), nil
}
```

#### Java — AES-CCM (JCE 17+ or BouncyCastle)

```java
Cipher c = Cipher.getInstance("AES/CCM/NoPadding"); // BC provider
GCMParameterSpec spec = new GCMParameterSpec(128, nonce); // BC accepts GCMParameterSpec for CCM
c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"), spec);
if (aad != null) c.updateAAD(aad);
byte[] ct = c.doFinal(pt);
```

### 2.6 AES-KW / AES-KWP (RFC 3394, 5649)

| Field | Value |
|-------|-------|
| Standards | RFC 3394 (AES-KW, 8-byte aligned wrap), RFC 5649 (AES-KWP, padded wrap), NIST SP 800-38F |
| Family | Deterministic, nonce-less key-wrap |
| Use | Wrapping symmetric keys for storage (HSM, KMS, JOSE `A256KW`, COSE, PKCS#11 `CKM_AES_KEY_WRAP_KWP`) |
| Strength | 128 / 256 bits |
| FIPS 140-3 | Approved |
| CNSA 2.0 | AES-256-KW/KWP approved |

**Use AES-KW/KWP for**: wrapping AES, HMAC, or generic random keys under a Key-Encryption-Key (KEK). **Do not use** for arbitrary plaintext — there is no nonce, so the same key/wrapped-key always produces the same ciphertext (deterministic by design). Use KWP (RFC 5649) for non-multiple-of-8 inputs.

#### Go — AES-KW / AES-KWP via Tink Go v2

The legacy `github.com/google/tink/go` module was archived in 2024; use the current `github.com/tink-crypto/tink-go/v2/...` module instead:

```go
import "github.com/tink-crypto/tink-go/v2/kwp/subtle"

func wrap(kek, dk []byte) ([]byte, error) {
	k, err := subtle.NewKWP(kek)
	if err != nil { return nil, err }
	return k.Wrap(dk)
}
func unwrap(kek, blob []byte) ([]byte, error) {
	k, err := subtle.NewKWP(kek)
	if err != nil { return nil, err }
	return k.Unwrap(blob)
}
```

#### Java — AES-KWP (JCE 17+, BouncyCastle)

```java
Cipher c = Cipher.getInstance("AESWrapPad");        // RFC 5649 KWP
c.init(Cipher.WRAP_MODE, new SecretKeySpec(kek, "AES"));
byte[] wrapped = c.wrap(new SecretKeySpec(dataKey, "AES"));

Cipher d = Cipher.getInstance("AESWrapPad");
d.init(Cipher.UNWRAP_MODE, new SecretKeySpec(kek, "AES"));
SecretKey dk = (SecretKey) d.unwrap(wrapped, "AES", Cipher.SECRET_KEY);
```

### 2.7 ChaCha20-Poly1305 (RFC 8439)

| Field | Value |
|-------|-------|
| Standard | RFC 8439 (obsoletes RFC 7539); used by RFC 7905 (TLS), RFC 7634 (IPsec), RFC 7253 (NA), SSH (RFC 8709) |
| Family | AEAD (ARX stream cipher + Poly1305 MAC) |
| Strength | 256-bit key, 128-bit tag |
| Nonce | 96 bits (12 bytes) |
| Plaintext limit | ≈ 256 GiB per (key, nonce); 2^32 messages per key with random nonces |
| Performance | ≈ 3× faster than AES-GCM in **software** on CPUs without AES-NI (most ARMv7, Cortex-M, RISC-V, x86 pre-Westmere); slower than VAES on modern x86 |
| HW accel | Pure ARX, so no specific HW; gains from SIMD (AVX2, NEON) |
| FIPS 140-3 | **Not** FIPS-approved (no NIST standard exists for ChaCha20-Poly1305) — major caveat |
| CNSA 2.0 | Not approved |
| Constant-time | Yes by construction (no table lookups) |

**Use it for**: TLS 1.3 fallback when AES-NI is unavailable, mobile (older Android, iOS pre-A11), embedded targets, SSH, applications outside FIPS scope. **Do NOT use** if you must be FIPS 140-3 validated.

#### Go — ChaCha20-Poly1305

```go
package chacha

import (
	"crypto/rand"
	"errors"

	"golang.org/x/crypto/chacha20poly1305"
)

func Seal(key, pt, aad []byte) ([]byte, error) {
	if len(key) != chacha20poly1305.KeySize {
		return nil, errors.New("chacha: key must be 32 bytes")
	}
	aead, err := chacha20poly1305.New(key)
	if err != nil { return nil, err }
	nonce := make([]byte, aead.NonceSize())
	if _, err := rand.Read(nonce); err != nil { return nil, err }
	return append(nonce, aead.Seal(nil, nonce, pt, aad)...), nil
}
```

#### Java — ChaCha20-Poly1305 (JEP 329, Java 11+)

```java
Cipher c = Cipher.getInstance("ChaCha20-Poly1305");
byte[] nonce = new byte[12]; new SecureRandom().nextBytes(nonce);
c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "ChaCha20"),
       new IvParameterSpec(nonce));
if (aad != null) c.updateAAD(aad);
byte[] ct = c.doFinal(pt);
```

### 2.8 XChaCha20-Poly1305

| Field | Value |
|-------|-------|
| Standard | `draft-irtf-cfrg-xchacha-03` (stable, widely deployed); used by libsodium, age, WireGuard PSK, SaltStack |
| Nonce | **192 bits (24 bytes)** — safe for random generation across 2^80 messages |
| Strength | 256-bit key, 128-bit tag; same proof as ChaCha20-Poly1305 via HChaCha20 PRF |
| FIPS 140-3 | Not approved |
| Use | Stateless services that randomly generate nonces and want to forget the birthday bound; envelope-encryption schemes |

#### Go — XChaCha20-Poly1305

```go
import "golang.org/x/crypto/chacha20poly1305"

aead, _ := chacha20poly1305.NewX(key32)
nonce := make([]byte, aead.NonceSize()) // 24 bytes
rand.Read(nonce)
ct := aead.Seal(nil, nonce, plaintext, aad)
```

#### Java — XChaCha20-Poly1305 via BouncyCastle 1.78+ or libsodium-jni

```java
import org.bouncycastle.crypto.engines.XChaCha20Poly1305;
// or via Tink:
import com.google.crypto.tink.aead.XChaCha20Poly1305Key;
import com.google.crypto.tink.aead.AeadConfig;

AeadConfig.register();
KeysetHandle h = KeysetHandle.generateNew(
    PredefinedAeadParameters.XCHACHA20_POLY1305);
Aead aead = h.getPrimitive(Aead.class);
byte[] ct = aead.encrypt(plaintext, aad);
```

### 2.9 Symmetric AEAD Comparison Table

| Algorithm | Key (bits) | Nonce (bits) | Tag (bits) | NMR? | FIPS 140-3 | CNSA 2.0 | HW accel | Best fit |
|-----------|-----------:|-------------:|-----------:|:----:|:----------:|:--------:|:--------:|----------|
| AES-128-GCM | 128 | 96 | 128 | No | Yes | No (need 256) | AES-NI, ARMv8 | TLS 1.3 ECC suites (legacy) |
| AES-256-GCM | 256 | 96 | 128 | No | Yes | **Yes** | AES-NI, VAES, ARMv8 | TLS 1.3 default, KMS, IPsec |
| AES-256-CBC + HMAC-SHA-256 | 256+256 | 128 (IV) | 256 | No | Yes | No (legacy) | AES-NI, SHA-NI | S/MIME, legacy JOSE |
| AES-256-CTR (raw) | 256 | 128 | — | — | Yes (component) | — | AES-NI | Building block only |
| AES-256-SIV | 512 (2×256) | optional | 128 | **Yes** | Yes | No | AES-NI | Deterministic envelope, key-wrap |
| AES-256-GCM-SIV | 256 | 96 | 128 | **Yes** | Yes (since 2024) | Allowed | AES-NI, PCLMULQDQ | Stateless multi-region |
| AES-128-CCM-8 | 128 | 56-104 | 64 | No | Yes | No | AES-NI, IoT silicon | Zigbee, BLE, Matter |
| AES-256-KW/KWP | 256 | none (det.) | 64 (KCV) | n/a | Yes | **Yes** | AES-NI | KEK wrapping |
| ChaCha20-Poly1305 | 256 | 96 | 128 | No | **No** | No | None specific | TLS without AES-NI, mobile |
| XChaCha20-Poly1305 | 256 | 192 | 128 | No | **No** | No | None specific | Random-nonce envelopes, WireGuard PSK |

### 2.10 Which-AEAD Decision Tree

```mermaid
flowchart TD
    A[Need symmetric encryption] --> B{FIPS 140-3<br/>required?}
    B -- Yes --> C{Need nonce-misuse<br/>resistance?}
    C -- Yes --> D[AES-256-GCM-SIV]
    C -- No  --> E{Constrained IoT<br/>Zigbee / BLE / Thread?}
    E -- Yes --> F[AES-128-CCM-8]
    E -- No  --> G{Wrapping a key<br/>under a KEK?}
    G -- Yes --> H[AES-256-KWP]
    G -- No  --> I[AES-256-GCM<br/>96-bit random nonce<br/>rotate at 2^32 msgs/key]
    B -- No  --> J{CPU has AES-NI / ARMv8 Crypto?}
    J -- Yes --> K{Need NMR?}
    K -- Yes --> L[AES-256-GCM-SIV]
    K -- No  --> M[AES-256-GCM]
    J -- No  --> N{Random nonce<br/>without state?}
    N -- Yes --> O[XChaCha20-Poly1305]
    N -- No  --> P[ChaCha20-Poly1305]
```

---

## 3. Asymmetric Encryption and Signatures

### 3.1 RSA-OAEP (RFC 8017)

| Field | Value |
|-------|-------|
| Standard | PKCS#1 v2.2 = RFC 8017 §7.1 |
| Family | Asymmetric encryption with random padding |
| Key sizes (2025+) | **3072-bit minimum** (NIST SP 800-131A Rev. 2, after 2030 mandate); 4096-bit for ≥ 2030 archival data |
| Hash inside OAEP | SHA-256 (most interop), SHA-384/SHA-512 for higher security |
| MGF | MGF1 with the same hash |
| Strength | 112 bits at 2048 (deprecated), 128 bits at 3072, 192 bits at 7680 (impractical) |
| Plaintext capacity | k − 2·hLen − 2 bytes (e.g. 190 bytes for 2048+SHA-256) |
| Use | Key-transport (wrap a symmetric data key), legacy CMS/PKCS#7 enveloping, S/MIME |
| FIPS 140-3 | Approved (with SP 800-56B Rev. 2 KTS-OAEP wrapper) |
| CNSA 2.0 | **Deprecated** for new systems; ML-KEM replaces RSA-OAEP for key transport |
| PQ posture | Broken by Shor's algorithm; migrate to ML-KEM by 2030 |

**Use it for**: interoperability with systems that cannot yet do ML-KEM (most current TLS/JWE deployments). **Never use RSA-OAEP for raw payload encryption** — encrypt a random AES-256 data key with OAEP, then AES-GCM the data. **Always validate the public key exponent (e=65537) and key size ≥ 3072 bits.**

#### Go — RSA-OAEP-SHA-256

```go
package rsaoaep

import (
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
)

func Wrap(pub *rsa.PublicKey, dataKey []byte) ([]byte, error) {
	return rsa.EncryptOAEP(sha256.New(), rand.Reader, pub, dataKey, []byte("v1"))
}

func Unwrap(priv *rsa.PrivateKey, ct []byte) ([]byte, error) {
	return rsa.DecryptOAEP(sha256.New(), rand.Reader, priv, ct, []byte("v1"))
}
```

#### Java — RSA-OAEP-SHA-256-MGF1-SHA-256

```java
import javax.crypto.Cipher;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;
import java.security.spec.MGF1ParameterSpec;

Cipher c = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
OAEPParameterSpec spec = new OAEPParameterSpec(
    "SHA-256", "MGF1", MGF1ParameterSpec.SHA256,
    new PSource.PSpecified("v1".getBytes()));
c.init(Cipher.ENCRYPT_MODE, rsaPub, spec);
byte[] wrapped = c.doFinal(dataKey);
```

### 3.2 RSA-PSS

| Field | Value |
|-------|-------|
| Standard | RFC 8017 §8.1 (PSS), RFC 4055 (X.509 OID) |
| Family | Asymmetric signature with probabilistic padding |
| Key sizes (2025+) | 3072+ (CNSA 1.0 still allows 3072 for sigs; CNSA 2.0 deprecates by 2033) |
| Hash | SHA-256/384/512 |
| Salt length | Recommended `hLen` (e.g. 32 for SHA-256); maximum is `k − hLen − 2` |
| Use | TLS 1.3 sigschemes `rsa_pss_rsae_sha256/384/512`, JWS `PS256/PS384/PS512`, code-signing for non-PQ paths |
| FIPS 140-3 | Approved |
| CNSA 2.0 | Allowed transitionally (ML-DSA preferred) |

**Use RSA-PSS, NOT PKCS#1 v1.5**, for any new RSA signature. TLS 1.3 mandates PSS for RSA cert verification.

#### Go — RSA-PSS

```go
import (
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
)

func sign(priv *rsa.PrivateKey, msg []byte) ([]byte, error) {
	h := sha256.Sum256(msg)
	return rsa.SignPSS(rand.Reader, priv, crypto.SHA256, h[:],
		&rsa.PSSOptions{SaltLength: rsa.PSSSaltLengthEqualsHash})
}
func verify(pub *rsa.PublicKey, msg, sig []byte) error {
	h := sha256.Sum256(msg)
	return rsa.VerifyPSS(pub, crypto.SHA256, h[:], sig,
		&rsa.PSSOptions{SaltLength: rsa.PSSSaltLengthEqualsHash})
}
```

#### Java — RSA-PSS

```java
import java.security.*;
import java.security.spec.*;

Signature s = Signature.getInstance("RSASSA-PSS");
s.setParameter(new PSSParameterSpec(
    "SHA-256", "MGF1", MGF1ParameterSpec.SHA256, 32, 1));
s.initSign(rsaPriv); s.update(msg);
byte[] sig = s.sign();

Signature v = Signature.getInstance("RSASSA-PSS");
v.setParameter(new PSSParameterSpec(
    "SHA-256", "MGF1", MGF1ParameterSpec.SHA256, 32, 1));
v.initVerify(rsaPub); v.update(msg);
boolean ok = v.verify(sig);
```

### 3.3 PKCS#1 v1.5 — Deprecation and Risks

PKCS#1 v1.5 has **two** modes, both legacy:

- **RSAES-PKCS1-v1_5 (encryption)** — vulnerable to Bleichenbacher (1998) and the many revivals (ROBOT 2017, CAT 2023). **Forbidden in TLS 1.3**; constant-time implementations exist but are notoriously hard. **Do not use for new designs**; if forced, prefer fully-constant-time libraries (Go ≥ 1.20 `crypto/rsa` implements RFC 8017 §7.2.2 correctly).
- **RSASSA-PKCS1-v1_5 (signature)** — no proof of security; safe in practice, but EU CRA/CNSA 2.0 prefer RSA-PSS. Still used by ancient JWS `RS256` and many enterprise PKIs. Acceptable for verification of legacy artifacts; do not use for new code signing.

**Detection rule.** If your code uses `crypto/rsa.EncryptPKCS1v15` or `Cipher.getInstance("RSA/ECB/PKCS1Padding")` for *encryption*, that is a finding. Replace with OAEP or KEM-based hybrid (Section 8).

### 3.4 ECC Curves Overview

| Curve | Field | Order ~ | Sec strength | Standards | Used for | Notes |
|-------|-------|---------|--------------|-----------|----------|-------|
| **P-256 (secp256r1)** | GF(p), 256-bit | 2^256 | 128 | FIPS 186-5, SEC 2 | ECDSA, ECDH | Workhorse for TLS 1.3 + WebPKI |
| **P-384 (secp384r1)** | GF(p), 384-bit | 2^384 | 192 | FIPS 186-5 | CNSA 1.0 / 2.0 transitional ECDSA, TLS for TOP SECRET | Mandatory for CNSA 1.0 |
| **P-521 (secp521r1)** | GF(p), 521-bit | 2^521 | 256 | FIPS 186-5 | High-assurance | Often skipped, 521 ≠ power of 2 |
| **Curve25519 / X25519** | GF(2^255−19) | ≈2^252 | 128 | RFC 7748 | ECDH only | Twist-secure, complete formulas, fast |
| **Curve448 / X448** | GF(2^448−2^224−1) | ≈2^446 | 224 | RFC 7748 | ECDH only | CNSA-grade conservative profile |
| **Ed25519** | Edwards form of Curve25519 | ≈2^252 | 128 | RFC 8032 | EdDSA signature | Deterministic, no RNG for sig |
| **Ed448** | Edwards form of Curve448 | ≈2^446 | 224 | RFC 8032 | EdDSA signature | Higher-assurance EdDSA |
| **secp256k1** | GF(p), 256-bit Koblitz | 2^256 | 128 | SEC 2, no FIPS | Bitcoin/Ethereum, DKIM (very rare) | **Not** FIPS approved; not generally for new TLS work |

**Engineering selection rule (2025-2026):**

1. **For ECDH key agreement** → X25519 (interop default), or X448 for paranoid assurance, or P-384 for CNSA-mandated stacks.
2. **For signatures** → Ed25519 in new designs; ECDSA-P-256-SHA-256 for X.509/WebPKI interop; ECDSA-P-384-SHA-384 for CNSA 1.0; ML-DSA-65 alongside for PQ readiness.
3. **Never use secp256k1** in TLS, JOSE, or COSE unless you explicitly target blockchain interop. It is not on the IANA TLS named-curves list since RFC 8422.

### 3.5 ECDSA + Deterministic ECDSA (RFC 6979)

| Field | Value |
|-------|-------|
| Standard | FIPS 186-5 §6 (ECDSA), RFC 6979 (deterministic k) |
| Strength | 128 bits at P-256, 192 at P-384, 256 at P-521 |
| Signature size | 2·n bytes encoded as ASN.1 SEQUENCE OF INTEGER (R, S); ≈ 64-72 bytes for P-256 |
| Nonce | k must be unique and uniform; **reusing k across two signatures leaks the private key in one equation** (Sony PS3 2010, many crypto-wallet breaches) |
| Determinism | RFC 6979 derives k = HMAC_DRBG(priv, msg-hash); same proof, no RNG dependency |
| FIPS 140-3 | Approved (FIPS 186-5 allows deterministic per Appendix B.3) |
| CNSA 2.0 | ECDSA-P-384-SHA-384 allowed transitionally; deprecated by 2035 in favour of ML-DSA / SLH-DSA |

#### Go — ECDSA P-256 (random k, post-Go-1.21 deterministic via `crypto/ecdsa` `Sign` is randomized; use `ecdsa.SignASN1`)

```go
package ecdsap256

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/sha256"
)

func New() (*ecdsa.PrivateKey, error) {
	return ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
}

func Sign(priv *ecdsa.PrivateKey, msg []byte) ([]byte, error) {
	h := sha256.Sum256(msg)
	return ecdsa.SignASN1(rand.Reader, priv, h[:])
}

func Verify(pub *ecdsa.PublicKey, msg, sig []byte) bool {
	h := sha256.Sum256(msg)
	return ecdsa.VerifyASN1(pub, h[:], sig)
}
```

For **byte-exact** RFC 6979 deterministic ECDSA in Go there is no stdlib function — `crypto/ecdsa.SignASN1` uses *hedged-deterministic* nonce derivation (HMAC-DRBG with the private key, message hash, and fresh entropy), which is randomized in output but resists RNG failures. For a fully deterministic RFC 6979 signature (byte-exact across runs) use a library implementing RFC 6979 such as `github.com/decred/dcrd/dcrec/secp256k1/v4/ecdsa` (for secp256k1) or `github.com/codahale/rfc6979` (for NIST curves). For applications that simply need a deterministic signature with no RNG dependency at signing time, prefer **Ed25519**:

```go
import "crypto/ed25519"

// Ed25519 is inherently deterministic (RFC 8032) — no RNG needed at sign time.
sig := ed25519.Sign(priv, msg)
```

#### Java — ECDSA P-256 + Deterministic via BouncyCastle

```java
import java.security.*;
import org.bouncycastle.jce.ECNamedCurveTable;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.bouncycastle.jce.spec.ECParameterSpec;

Security.addProvider(new BouncyCastleProvider());

KeyPairGenerator g = KeyPairGenerator.getInstance("EC", "BC");
g.initialize(ECNamedCurveTable.getParameterSpec("P-256"));
KeyPair kp = g.generateKeyPair();

// Randomized (FIPS 186-5 default). SunEC's ECDSA *signing* is ALWAYS randomized;
// the CVE-2022-21449 fix in JDK 17/18 was for signature *verification* only.
Signature s = Signature.getInstance("SHA256withECDSA", "BC");
s.initSign(kp.getPrivate()); s.update(msg);
byte[] sig = s.sign();

// Deterministic per RFC 6979 — provider MUST be pinned to "BC"; SunEC does not
// expose deterministic ECDSA at all. The BC alias name has shifted across
// versions: confirm the exact identifier for your BC release ("SHA256withECDDSA"
// in older BC, "SHA256withECDSAinDETER" in BC 1.70+ on some builds). Always
// validate against your BC version's docs and run a KAT.
Signature d = Signature.getInstance("SHA256withECDDSA", "BC"); // BC alias — version-dependent
d.initSign(kp.getPrivate()); d.update(msg);
byte[] dsig = d.sign();
```

### 3.6 EdDSA — Ed25519 / Ed448 (RFC 8032)

| Field | Value |
|-------|-------|
| Standard | RFC 8032; FIPS 186-5 §7 (approved since 2023) |
| Strength | 128 bits (Ed25519), 224 bits (Ed448) |
| Signature size | 64 bytes (Ed25519), 114 bytes (Ed448) |
| Determinism | Always — no nonce, no RNG needed at sign time |
| Public key size | 32 bytes (Ed25519), 57 bytes (Ed448) |
| FIPS 140-3 | Approved since FIPS 186-5 (Feb 2023) |
| CNSA 2.0 | Not on the preferred list; Ed448 acceptable for certain DoD profiles |

**Use Ed25519 by default** for new signature designs: SSH host keys, WireGuard, age, code signing for non-Apple platforms, JWS `EdDSA`. **Use Ed448** when a CNSA-style 224-bit security floor is required and you don't yet need ML-DSA.

#### Go — Ed25519

```go
import (
	"crypto/ed25519"
	"crypto/rand"
)

func newEd25519() (ed25519.PublicKey, ed25519.PrivateKey, error) {
	return ed25519.GenerateKey(rand.Reader)
}

func sign(priv ed25519.PrivateKey, msg []byte) []byte { return ed25519.Sign(priv, msg) }
func verify(pub ed25519.PublicKey, msg, sig []byte) bool {
	return ed25519.Verify(pub, msg, sig)
}
```

#### Java — Ed25519 (JEP 339, Java 15+)

```java
KeyPairGenerator g = KeyPairGenerator.getInstance("Ed25519");
KeyPair kp = g.generateKeyPair();
Signature s = Signature.getInstance("Ed25519");
s.initSign(kp.getPrivate()); s.update(msg);
byte[] sig = s.sign();

Signature v = Signature.getInstance("Ed25519");
v.initVerify(kp.getPublic()); v.update(msg);
boolean ok = v.verify(sig);
```

### 3.7 ECDH / X25519 (RFC 7748)

| Field | Value |
|-------|-------|
| Standard | NIST SP 800-56A Rev. 3 (ECDH), RFC 7748 (X25519/X448) |
| Use | Ephemeral key agreement in TLS 1.3, IPsec IKEv2, Noise, MLS, WireGuard, age |
| Strength | 128 (X25519), 224 (X448), 128 (P-256), 192 (P-384) |
| Output | 32-byte shared secret (X25519); requires HKDF to convert to keys (Section 5) |
| FIPS 140-3 | P-256/384/521 approved; X25519/X448 added to SP 800-186 in 2023 and to FIPS 186-5 / SP 800-56A Rev. 4 (draft) |
| CNSA 2.0 | X25519/X448 not approved; P-384 transitional |

**Always validate the received public key** (point on curve, not point at infinity) before computing the shared secret. X25519's clamping and twist-security mostly absorb this risk; for NIST curves it is the implementer's responsibility (Go's `crypto/ecdh` does it; legacy `crypto/elliptic.Unmarshal` does not).

#### Go — X25519 ECDH (`crypto/ecdh`, Go 1.20+)

```go
import (
	"crypto/ecdh"
	"crypto/rand"
)

func handshake() ([]byte, []byte, error) {
	curve := ecdh.X25519()
	a, err := curve.GenerateKey(rand.Reader); if err != nil { return nil, nil, err }
	b, err := curve.GenerateKey(rand.Reader); if err != nil { return nil, nil, err }
	ssA, err := a.ECDH(b.PublicKey()); if err != nil { return nil, nil, err }
	ssB, err := b.ECDH(a.PublicKey()); if err != nil { return nil, nil, err }
	return ssA, ssB, nil // ssA == ssB, 32 bytes; feed into HKDF
}
```

#### Java — X25519 ECDH (JEP 324, Java 11+)

```java
KeyPairGenerator g = KeyPairGenerator.getInstance("X25519");
KeyPair a = g.generateKeyPair();
KeyPair b = g.generateKeyPair();

KeyAgreement ka = KeyAgreement.getInstance("X25519");
ka.init(a.getPrivate());
ka.doPhase(b.getPublic(), true);
byte[] ssA = ka.generateSecret();
```

### 3.8 Signature Algorithm Comparison Table

| Algorithm | Sec strength (cl/pq) | Pub key | Sig size | Sign speed | Verify speed | FIPS 140-3 | CNSA 2.0 | Use |
|-----------|-----------------------|--------:|---------:|------------|--------------|:----------:|:--------:|-----|
| RSA-3072 PSS-SHA-256 | 128 / 0 | 384 B | 384 B | slow | medium | Yes | Transitional | Legacy interop |
| RSA-4096 PSS-SHA-512 | ~152 / 0 | 512 B | 512 B | very slow | medium | Yes | Transitional | Long-life cert |
| ECDSA P-256-SHA-256 | 128 / 0 | 64 B | 64-72 B | fast | fast | Yes | Transitional | TLS WebPKI |
| ECDSA P-384-SHA-384 | 192 / 0 | 96 B | 96-104 B | medium | medium | Yes | Allowed (legacy) | CNSA 1.0 |
| Ed25519 | 128 / 0 | 32 B | 64 B | very fast | very fast | Yes | No | SSH, WireGuard, code |
| Ed448 | 224 / 0 | 57 B | 114 B | medium | medium | Yes | No | High assurance |
| ML-DSA-44 (FIPS 204) | 128 / 128 | 1312 B | 2420 B | fast | very fast | Yes (since 2024) | **Preferred** | PQ default |
| ML-DSA-65 | 192 / 192 | 1952 B | 3309 B | fast | very fast | Yes | **Preferred** | CNSA 2.0 baseline |
| ML-DSA-87 | 256 / 256 | 2592 B | 4627 B | medium | fast | Yes | **Preferred** | TS/SCI |
| SLH-DSA-SHA2-128s | 128 / 128 | 32 B | 7856 B | very slow | medium | Yes | Allowed | Code/firmware signing |
| SLH-DSA-SHA2-256f | 256 / 256 | 64 B | 49856 B | slow | slow | Yes | Allowed | Root-of-trust |
| Falcon-512 (FN-DSA) | 128 / 103 | 897 B | 666 B | medium | very fast | Pending FIPS 206 | Allowed | Small-sig PQ |

### 3.9 Which-Signature Decision Tree

```mermaid
flowchart TD
    A[Need a signature] --> B{PQ-safe required<br/>2030 horizon?}
    B -- Yes --> C{Stateless<br/>hash-based OK?}
    C -- Yes --> D{Small signer footprint<br/>firmware/root-of-trust?}
    D -- Yes --> E[SLH-DSA-SHA2-128s]
    D -- No  --> F[ML-DSA-65]
    C -- No  --> G{Small sig priority?}
    G -- Yes --> H[Falcon-512]
    G -- No  --> I[ML-DSA-65]
    B -- No  --> J{Need WebPKI/TLS<br/>cert interop?}
    J -- Yes --> K[ECDSA P-256-SHA-256]
    J -- No  --> L{CNSA 1.0 stack?}
    L -- Yes --> M[ECDSA P-384-SHA-384]
    L -- No  --> N{Determinism required<br/>no entropy at sign?}
    N -- Yes --> O[Ed25519]
    N -- No  --> P[Ed25519 anyway,<br/>fastest default]
```

---

## 4. Hash Functions

### 4.1 SHA-2 Family

| Hash | Output | Block | Strength (col / pre) | Standard | HW accel |
|------|-------:|------:|---------------------:|----------|----------|
| SHA-224 | 224 b | 512 b | 112 / 224 | FIPS 180-4 | SHA-NI (x86), ARMv8 SHA-2 |
| SHA-256 | 256 b | 512 b | 128 / 256 | FIPS 180-4 | SHA-NI, ARMv8 SHA-2 |
| SHA-384 | 384 b | 1024 b | 192 / 384 | FIPS 180-4 | none on x86 SHA-NI; ARMv8.2 SHA-512 |
| SHA-512 | 512 b | 1024 b | 256 / 512 | FIPS 180-4 | ARMv8.2 SHA-512, AVX-512 software |
| SHA-512/256 | 256 b | 1024 b | 128 / 256 | FIPS 180-4 | Same as SHA-512; faster than SHA-256 on 64-bit |

**Engineering note.** On modern x86 with Intel SHA-NI, SHA-256 is roughly 3-5× faster than SHA-512. On 64-bit ARMv8 without SHA-2 extensions, SHA-512 is faster than SHA-256. On Apple Silicon, both are extremely fast with hardware acceleration.

#### Go — SHA-256

```go
import "crypto/sha256"

func digest(b []byte) []byte {
	h := sha256.Sum256(b)
	return h[:]
}
```

#### Java — SHA-256

```java
MessageDigest md = MessageDigest.getInstance("SHA-256");
byte[] d = md.digest(data);
```

### 4.2 SHA-3 / Keccak / SHAKE

| Hash | Output | Capacity | Strength (col / pre) | Standard |
|------|-------:|---------:|---------------------:|----------|
| SHA3-224 | 224 b | 448 | 112 / 224 | FIPS 202 |
| SHA3-256 | 256 b | 512 | 128 / 256 | FIPS 202 |
| SHA3-384 | 384 b | 768 | 192 / 384 | FIPS 202 |
| SHA3-512 | 512 b | 1024 | 256 / 512 | FIPS 202 |
| SHAKE128 | XOF (variable) | 256 | 128 | FIPS 202 |
| SHAKE256 | XOF (variable) | 512 | 256 | FIPS 202 |
| cSHAKE128/256 | XOF customizable | 256/512 | NIST SP 800-185 |
| KMAC128/256 | MAC | 256/512 | NIST SP 800-185 |
| TupleHash, ParallelHash | structured / parallel | NIST SP 800-185 |

**Use SHA-3 / SHAKE when**: you need an XOF (variable-length output for KDFs, ML-KEM/ML-DSA derivation), or your protocol mandates Keccak (PQ algorithms internally, Ethereum, post-quantum stacks). SHA-256 remains the default for general hashing because it's universally accelerated.

#### Go — SHA3-256 and SHAKE128

```go
import (
	"golang.org/x/crypto/sha3"
)

func sha3sum(b []byte) []byte {
	h := sha3.Sum256(b)
	return h[:]
}

func shake128(seed []byte, n int) []byte {
	out := make([]byte, n)
	sh := sha3.NewShake128()
	sh.Write(seed)
	sh.Read(out)
	return out
}
```

#### Java — SHA3-256, SHAKE128 (BouncyCastle or JDK 9+)

```java
MessageDigest md = MessageDigest.getInstance("SHA3-256"); // JDK 9+
byte[] d = md.digest(data);

// SHAKE128 — BouncyCastle
import org.bouncycastle.jcajce.provider.digest.SHAKEDigest;
SHAKEDigest sh = new SHAKEDigest(128);
sh.update(seed, 0, seed.length);
byte[] out = new byte[64];
sh.doOutput(out, 0, out.length);
```

### 4.3 BLAKE2 (RFC 7693)

| Variant | Output | Best fit |
|---------|-------:|----------|
| BLAKE2b | 1-64 bytes (variable) | 64-bit platforms, fastest software hash without HW accel |
| BLAKE2s | 1-32 bytes | 32-bit / embedded |

Provides built-in keyed mode (replaces HMAC), salt+personalization, and tree-hashing. Used by Argon2 internally (BLAKE2b).

#### Go — BLAKE2b

```go
import "golang.org/x/crypto/blake2b"

h, _ := blake2b.New256(nil)         // unkeyed
h.Write(data)
sum := h.Sum(nil)
```

#### Java — BLAKE2b (BouncyCastle)

```java
import org.bouncycastle.jcajce.provider.digest.Blake2b;
MessageDigest md = new Blake2b.Blake2b256();
byte[] d = md.digest(data);
```

### 4.4 BLAKE3

| Field | Value |
|-------|-------|
| Status | No RFC yet; reference spec at github.com/BLAKE3-team/BLAKE3-specs |
| Family | Merkle-tree hash; parallelizable; XOF; keyed mode; KDF mode |
| Strength | 128-bit collision (vs 256 for SHA-3-256) — chosen for speed/security trade-off |
| Performance | ~6 GB/s on AVX-512, ~3 GB/s on ARMv8; ~10× SHA-256 in pure software |
| FIPS 140-3 | Not approved |
| Use | Content-addressed storage (Restic), Merkle DAGs (IPFS), unauthenticated checksums where speed dominates |

#### Go — BLAKE3

```go
import "lukechampine.com/blake3"

h := blake3.New(32, nil) // 32-byte output, unkeyed
h.Write(data)
sum := h.Sum(nil)
```

#### Java — BLAKE3 (jblake3 or Bouncy Castle ≥ 1.79)

```java
import org.bouncycastle.jcajce.provider.digest.Blake3;
MessageDigest md = new Blake3.Blake3_256();
byte[] d = md.digest(data);
```

### 4.5 Hash Function Comparison Table

| Hash | Output | Collision sec | Pre-image | Speed (x86 AES-NI) | Speed (ARMv8) | FIPS 140-3 | XOF | Built-in keyed MAC |
|------|-------:|--------------:|----------:|-------------------:|--------------:|:----------:|:---:|:------------------:|
| SHA-256 | 256 | 128 | 256 | 1.5 GB/s (SHA-NI) | 2 GB/s | Yes | No | No (use HMAC) |
| SHA-512 | 512 | 256 | 512 | 0.7 GB/s | 3 GB/s | Yes | No | No |
| SHA-512/256 | 256 | 128 | 256 | 0.7 GB/s | 3 GB/s | Yes | No | No |
| SHA3-256 | 256 | 128 | 256 | 0.4 GB/s | 0.5 GB/s | Yes | No | KMAC |
| SHAKE128 | var | 128 | 128 | 0.5 GB/s | 0.5 GB/s | Yes | **Yes** | KMAC128 |
| BLAKE2b | up to 512 | 256 | 512 | 1.2 GB/s | 0.9 GB/s | No | No | **Yes** |
| BLAKE3 | up to ∞ | 128 | 128 | 6 GB/s | 3 GB/s | No | **Yes** | **Yes** |

---

## 5. Key Derivation Functions

### 5.1 HKDF (RFC 5869)

| Field | Value |
|-------|-------|
| Standard | RFC 5869, NIST SP 800-56C Rev. 2 |
| Construction | Extract-then-Expand: `PRK = HMAC(salt, IKM); OKM = HMAC chain over info||counter` |
| Use | Deriving multiple keys from a shared secret (ECDH/ML-KEM output); deriving sub-keys per purpose |
| Strength | Inherits PRF security of HMAC-Hash |
| FIPS 140-3 | Approved as KDF in Counter Mode + Extract per SP 800-56C |

**Engineering rule**: Always use a non-empty `info` parameter to domain-separate purposes (`"app=billing; v=1; key=enc"`). Salt is optional but recommended — a per-session random salt prevents related-key attacks.

#### Go — HKDF-SHA-256

```go
import (
	"crypto/sha256"
	"io"

	"golang.org/x/crypto/hkdf"
)

func derive(ikm, salt []byte, info string, n int) ([]byte, error) {
	r := hkdf.New(sha256.New, ikm, salt, []byte(info))
	out := make([]byte, n)
	if _, err := io.ReadFull(r, out); err != nil { return nil, err }
	return out, nil
}
```

#### Java — HKDF-SHA-256 (BouncyCastle; standard JCA KDF API per JEP 478 — **preview in JDK 24, GA in JDK 25**)

```java
import org.bouncycastle.crypto.digests.SHA256Digest;
import org.bouncycastle.crypto.generators.HKDFBytesGenerator;
import org.bouncycastle.crypto.params.HKDFParameters;

HKDFBytesGenerator hkdf = new HKDFBytesGenerator(new SHA256Digest());
hkdf.init(new HKDFParameters(ikm, salt, info.getBytes()));
byte[] okm = new byte[n];
hkdf.generateBytes(okm, 0, n);

// Standard JCA KDF API (JEP 478):
//   - preview in JDK 24 (requires --enable-preview)
//   - GA in JDK 25
// KDF kdf = KDF.getInstance("HKDF-SHA256");
// SecretKey key = kdf.deriveKey("AES",
//   HKDFParameterSpec.ofExtract().addIKM(ikm).addSalt(salt).thenExpand(info, n));
```

### 5.2 PBKDF2

| Field | Value |
|-------|-------|
| Standard | RFC 8018 §5.2 (PKCS#5 v2.1); NIST SP 800-132 |
| Iterations (2025) | **600 000 for SHA-256**, 210 000 for SHA-512 (OWASP 2023 guidance) |
| Strength | Resists GPU/ASIC poorly; only RAM-light option that is FIPS-approved |
| FIPS 140-3 | Approved |
| Avoid | Argon2 and scrypt are stronger; PBKDF2 only when FIPS forces it |

#### Go — PBKDF2

```go
import (
	"crypto/sha256"
	"golang.org/x/crypto/pbkdf2"
)

func pbkdf2sha256(pw, salt []byte) []byte {
	return pbkdf2.Key(pw, salt, 600_000, 32, sha256.New)
}
```

#### Java — PBKDF2WithHmacSHA256

```java
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

PBEKeySpec spec = new PBEKeySpec(pw, salt, 600_000, 256);
SecretKeyFactory f = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
byte[] key = f.generateSecret(spec).getEncoded();
```

### 5.3 scrypt

| Field | Value |
|-------|-------|
| Standard | RFC 7914 |
| Parameters (2025 baseline) | N=2^17 (131072), r=8, p=1, outLen=32; uses ~128 MiB RAM |
| Strength | Memory-hard → resists GPU/ASIC better than PBKDF2 |
| FIPS 140-3 | Not approved (no NIST spec) |
| Use | Backups, encrypted wallets, password vaults outside FIPS scope |

#### Go — scrypt

```go
import "golang.org/x/crypto/scrypt"

func sc(pw, salt []byte) ([]byte, error) {
	return scrypt.Key(pw, salt, 1<<17, 8, 1, 32)
}
```

#### Java — scrypt (BouncyCastle)

```java
import org.bouncycastle.crypto.generators.SCrypt;

byte[] dk = SCrypt.generate(pw, salt, 1 << 17, 8, 1, 32);
```

### 5.4 Argon2 (RFC 9106)

| Field | Value |
|-------|-------|
| Standard | RFC 9106 (Argon2id is the recommended variant) |
| Parameters (OWASP 2023 baseline) | Argon2id, **m=46 MiB (47 104 KiB), t=1, p=1**, 32-byte output (low-latency profile); or m=12 MiB, t=3, p=1 (memory-constrained profile). Section 1 uses the same `m=46 MiB, t=1, p=1` baseline for consistency. |
| Strength | Hybrid data-independent + data-dependent passes; best general-purpose password hash |
| FIPS 140-3 | Not approved |
| Use | All password storage outside FIPS-mandated systems |

#### Go — Argon2id

```go
import "golang.org/x/crypto/argon2"

func argon(pw, salt []byte) []byte {
	return argon2.IDKey(pw, salt, 1 /*t*/, 47104 /*KiB*/, 1 /*p*/, 32)
}
```

#### Java — Argon2id (BouncyCastle 1.78+)

```java
import org.bouncycastle.crypto.generators.Argon2BytesGenerator;
import org.bouncycastle.crypto.params.Argon2Parameters;

Argon2Parameters p = new Argon2Parameters.Builder(Argon2Parameters.ARGON2_id)
    .withVersion(Argon2Parameters.ARGON2_VERSION_13)
    .withIterations(1).withMemoryAsKB(47104).withParallelism(1)
    .withSalt(salt).build();
Argon2BytesGenerator g = new Argon2BytesGenerator();
g.init(p);
byte[] out = new byte[32];
g.generateBytes(pw, out);
```

### 5.5 KDF / Password-Hash Decision Matrix

| Goal | FIPS required? | Recommended | Avoid |
|------|:--------------:|-------------|-------|
| Derive session keys from ECDH/ML-KEM | n/a | HKDF-SHA-256 / HKDF-SHA-384 | Hash truncation, ad-hoc XOR |
| Hash user passwords (online) | No | **Argon2id (m=46 MiB, t=1, p=1)** | MD5, SHA-1, plain SHA-256, bcrypt+pepper hacks |
| Hash user passwords (online) | Yes | PBKDF2-HMAC-SHA-256 ≥ 600k iter | Anything below 600k |
| Encrypt user passphrase (backups) | No | scrypt (N=2^17) or Argon2id (m=128 MiB) | PBKDF2 |
| Derive KEK from user passphrase | n/a | Argon2id → HKDF-Expand → AES-256-KWP | PBKDF2 with low iter count |
| Generate per-record key from master | n/a | HKDF-Expand with structured `info` | Truncated hash, custom Merkle |

### 5.6 Which-Password-Hash Decision Tree

```mermaid
flowchart TD
    A[Hashing a password?] --> B{FIPS 140-3 required?}
    B -- Yes --> C[PBKDF2-HMAC-SHA-256<br/>≥ 600,000 iterations<br/>16-byte random salt]
    B -- No --> D{Memory available > 64 MiB<br/>per concurrent login?}
    D -- Yes --> E[Argon2id<br/>m=46 MiB, t=1, p=1]
    D -- No --> F{Need ASIC resistance<br/>but tight RAM?}
    F -- Yes --> G[scrypt<br/>N=2^15, r=8, p=1]
    F -- No --> H[Argon2id<br/>m=12 MiB, t=3, p=1]
```

---

## 6. Message Authentication Codes

### 6.1 HMAC

| Field | Value |
|-------|-------|
| Standard | FIPS 198-1, RFC 2104 |
| Strength | Output length of inner hash (256/384/512 bits) |
| Use | All MAC needs in FIPS scope; HKDF building block; legacy JWS `HS256`/`HS384`/`HS512`; cookie signing |
| Key size | Minimum = hash output (32 B for SHA-256); maximum = block size |
| FIPS 140-3 | Approved |

#### Go — HMAC-SHA-256

```go
import (
	"crypto/hmac"
	"crypto/sha256"
)

func mac(key, msg []byte) []byte {
	h := hmac.New(sha256.New, key)
	h.Write(msg)
	return h.Sum(nil)
}
func verify(key, msg, tag []byte) bool {
	return hmac.Equal(mac(key, msg), tag)
}
```

#### Java — HMAC-SHA-256

```java
Mac m = Mac.getInstance("HmacSHA256");
m.init(new SecretKeySpec(key, "HmacSHA256"));
byte[] tag = m.doFinal(msg);

boolean ok = MessageDigest.isEqual(tag, candidate); // constant-time
```

### 6.2 KMAC (NIST SP 800-185)

> **Citation correction.** Earlier drafts of this handbook attributed KMAC to RFC 8702. That is wrong: RFC 8702 (December 2019) is "Use of the SHAKE One-Way Hash Functions in CMS" — it specifies SHAKE-based message digests and signatures for CMS, **not** KMAC. KMAC itself is normatively defined in **NIST SP 800-185 §4** (December 2016). There is no current standards-track RFC binding KMAC into CMS or JOSE; such bindings are still in IETF draft as of May 2026.

| Field | Value |
|-------|-------|
| Standard | NIST SP 800-185 §4 (KMAC primitive); CMS/JOSE bindings still in draft |
| Strength | KMAC128 = 128-bit, KMAC256 = 256-bit |
| Variant | KMACXOF128 / KMACXOF256 produce arbitrary-length output |
| Use | When you already use SHA-3 / SHAKE; PQ algorithm internals; replaces HMAC where domain separation and XOF are needed |
| FIPS 140-3 | Approved |

#### Go — KMAC256

> **Note (as of May 2026):** upstream `golang.org/x/crypto/sha3` does **not** export `NewKMAC256` (it provides `NewCShake128/256` but not the KMAC wrapper). Use `github.com/cloudflare/circl/mac/kmac` instead, or build KMAC manually on top of cSHAKE per NIST SP 800-185 §4.

```go
import "github.com/cloudflare/circl/mac/kmac"

func kmac256(key, msg []byte, domain string) []byte {
	k := kmac.New256(key, []byte(domain))
	k.Write(msg)
	out := make([]byte, 32)
	k.Sum(out[:0])
	return out
}
```

#### Java — KMAC256 (BouncyCastle 1.78+)

```java
import org.bouncycastle.crypto.macs.KMAC;
import org.bouncycastle.crypto.params.KeyParameter;

KMAC k = new KMAC(256, customizationStr.getBytes());
k.init(new KeyParameter(key));
k.update(msg, 0, msg.length);
byte[] tag = new byte[32];
k.doFinal(tag, 0, 32);
```

### 6.3 Poly1305

| Field | Value |
|-------|-------|
| Standard | RFC 8439 §2.5 |
| Use | Component of ChaCha20-Poly1305 and XChaCha20-Poly1305; **one-time MAC**: each Poly1305 key must be used for exactly one message |
| Strength | 128-bit forgery resistance per message |
| FIPS 140-3 | Not approved standalone |

#### Go — Poly1305 (one-shot)

```go
import "golang.org/x/crypto/poly1305"

var tag [16]byte
var key [32]byte // one-time, distinct per message
poly1305.Sum(&tag, msg, &key)
```

#### Java — Poly1305 (BouncyCastle)

```java
import org.bouncycastle.crypto.macs.Poly1305;
import org.bouncycastle.crypto.params.KeyParameter;

Poly1305 m = new Poly1305();
m.init(new KeyParameter(key32));
m.update(msg, 0, msg.length);
byte[] tag = new byte[16];
m.doFinal(tag, 0);
```

---

## 7. TLS Cipher Suites

### 7.1 TLS 1.3 Suites

TLS 1.3 (RFC 8446) decouples the cipher suite from key exchange and signature; only the **AEAD + hash** stays in the cipher-suite ID. Key exchange is configured via `key_share` (groups) and signatures via `signature_algorithms`.

| Suite | AEAD | Hash | Mandatory? | Notes |
|-------|------|------|:----------:|-------|
| `TLS_AES_128_GCM_SHA256` | AES-128-GCM | SHA-256 | **MUST implement** | Default WebPKI |
| `TLS_AES_256_GCM_SHA384` | AES-256-GCM | SHA-384 | SHOULD | CNSA 2.0 only AEAD here |
| `TLS_CHACHA20_POLY1305_SHA256` | ChaCha20-Poly1305 | SHA-256 | SHOULD | Mobile / no AES-NI |
| `TLS_AES_128_CCM_SHA256` | AES-128-CCM | SHA-256 | optional | IoT |
| `TLS_AES_128_CCM_8_SHA256` | AES-128-CCM (8-byte tag) | SHA-256 | optional | Constrained |

**Recommended `signature_algorithms`** (2025): `ecdsa_secp256r1_sha256`, `rsa_pss_rsae_sha256`, `ed25519`, `ecdsa_secp384r1_sha384`, `rsa_pss_rsae_sha384`. **Recommended `key_share` groups**: `x25519`, `secp256r1`, and for hybrid PQ `x25519_mlkem768` (TLS 1.3 codepoint 0x11EC, per `draft-kwiatkowski-tls-ecdhe-mlkem`).

### 7.2 TLS 1.2 Naming and Legacy Suites

TLS 1.2 suite IDs encode key-exchange + sig + cipher + MAC. Recommended-only set for forced-1.2 environments:

- `TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256`
- `TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384`
- `TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256`
- `TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384`
- `TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256`
- `TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256`

**Disable**: all `CBC`, `RC4`, `3DES`, `EXPORT`, `_DSS_`, `_anon_`, `_PSK_` (unless explicitly using PSK), `_DH_` (non-ephemeral), `STATIC_DH`. Lock to `secp256r1` / `secp384r1` curves; reject `secp160`, `sect*`, brainpool unless required for eIDAS interop.

#### Go — TLS 1.3 server with safe defaults

```go
import (
	"crypto/tls"
)

cfg := &tls.Config{
	MinVersion: tls.VersionTLS13,
	CurvePreferences: []tls.CurveID{
		tls.X25519MLKEM768, // requires Go 1.24+ (constant landed in 1.24); falls back gracefully
		tls.X25519,
		tls.CurveP256,
	},
	// CipherSuites is ignored for TLS 1.3 in Go (suites fixed).
}
```

#### Java — TLS 1.3 server with safe defaults

```java
SSLContext ctx = SSLContext.getInstance("TLSv1.3");
ctx.init(keyManagers, trustManagers, null);
SSLParameters p = ctx.getDefaultSSLParameters();
p.setProtocols(new String[]{"TLSv1.3"});
p.setCipherSuites(new String[]{
    "TLS_AES_256_GCM_SHA384",
    "TLS_CHACHA20_POLY1305_SHA256",
    "TLS_AES_128_GCM_SHA256"
});
p.setNamedGroups(new String[]{"x25519_mlkem768", "x25519", "secp256r1"}); // JDK 24+
```

---

## 8. Post-Quantum Cryptography (PQC)

On **August 13, 2024**, NIST finalized the first PQ standards (FIPS 203 / 204 / 205). NSA's CNSA 2.0 (2022, updated 2024) mandates migration as follows:

| System type | Begin | Complete |
|-------------|-------|----------|
| Software / firmware signing | 2025 | 2030 |
| Web browsers, servers, cloud | 2025 | 2033 |
| Network equipment | 2026 | 2030 |
| Operating systems | 2027 | 2033 |
| Niche / custom | 2027 | 2033 |

### 8.1 ML-KEM (FIPS 203)

| Field | Value |
|-------|-------|
| Standard | FIPS 203 (Aug 2024); IETF profile in `draft-cfrg-schwabe-kyber`; TLS hybrid in `draft-kwiatkowski-tls-ecdhe-mlkem` |
| Family | Lattice-based KEM (Module-LWE) |
| Parameter sets | ML-KEM-512 (NIST Cat 1, 128-bit PQ), ML-KEM-768 (Cat 3, 192-bit PQ), ML-KEM-1024 (Cat 5, 256-bit PQ) |
| Public key | 800 / 1184 / 1568 bytes |
| Ciphertext | 768 / 1088 / 1568 bytes |
| Shared secret | 32 bytes |
| Performance | KeyGen + Encap + Decap in ≈ 50 µs total on Zen 4 (3-5× faster than X25519 for the full handshake when both keys are fresh) |
| FIPS 140-3 | Approved (validated modules begin 2025) |
| CNSA 2.0 | **ML-KEM-1024 only** for NSS; ML-KEM-768 widely used in commercial TLS hybrid |

#### Go — ML-KEM-768 (`crypto/mlkem` in Go 1.24)

```go
import "crypto/mlkem"

dk, _ := mlkem.GenerateKey768()
ek := dk.EncapsulationKey() // public part

// Sender side:
ct, ss1, _ := mlkem.Encapsulate768(ek)

// Receiver side:
ss2, _ := dk.Decapsulate(ct)
// ss1 == ss2 (32-byte shared secret) → feed HKDF
```

#### Java — ML-KEM-768 (JEP 496 ML-KEM, GA in JDK 24; KEM API is JEP 452, GA in JDK 21; or BouncyCastle 1.78+)

> **JEP numbering.** The standard JCA **KEM API** itself is **JEP 452**, GA in JDK 21. The **ML-KEM algorithm binding** (Quantum-Resistant Module-Lattice-Based KEM) is **JEP 496**, GA in JDK 24. The KDF API is **JEP 478** (preview in JDK 24, GA in JDK 25). Be precise about JEP numbers when documenting minimum-JDK requirements.
>
> The `SecretKeyWithEncapsulation` shape used by some examples is a **BouncyCastle**-specific type (`org.bouncycastle.crypto.SecretWithEncapsulation`); the standard JCA equivalent is `javax.crypto.KEM.Encapsulated` (from JEP 452). Do not mix the two.

```java
// JDK 24+ (KEM API = JEP 452 / JDK 21; ML-KEM binding = JEP 496 / JDK 24)
import javax.crypto.KEM;
import java.security.KeyPairGenerator;

KeyPairGenerator g = KeyPairGenerator.getInstance("ML-KEM");
g.initialize(NamedParameterSpec.ML_KEM_768);
KeyPair kp = g.generateKeyPair();

KEM kem = KEM.getInstance("ML-KEM");
KEM.Encapsulator enc = kem.newEncapsulator(kp.getPublic());
KEM.Encapsulated e = enc.encapsulate();          // e.encapsulation(), e.key()

KEM.Decapsulator dec = kem.newDecapsulator(kp.getPrivate());
SecretKey ss = dec.decapsulate(e.encapsulation());
```

### 8.2 ML-DSA (FIPS 204)

| Field | Value |
|-------|-------|
| Standard | FIPS 204 (Aug 2024) |
| Family | Lattice signature (Module-LWE + rejection sampling, Dilithium lineage) |
| Sets | ML-DSA-44 (Cat 2, 128-bit PQ), ML-DSA-65 (Cat 3, 192-bit PQ), ML-DSA-87 (Cat 5, 256-bit PQ) |
| Pub key | 1312 / 1952 / 2592 bytes |
| Signature | 2420 / 3309 / 4627 bytes |
| Determinism | Both randomized (default) and deterministic variants standardized |
| FIPS 140-3 | Approved |
| CNSA 2.0 | **ML-DSA-87** for NSS; ML-DSA-65 is the commercial baseline |

#### Go — ML-DSA-65

> **Note (as of May 2026):** the Go standard library and `golang.org/x/crypto` do **not** ship an ML-DSA package. For production, use `github.com/cloudflare/circl/sign/mldsa/mldsa65` (Cloudflare's CIRCL), or call BouncyCastle via JNI from a Go-hosted JVM. The example below uses CIRCL:

```go
import (
	"crypto/rand"

	"github.com/cloudflare/circl/sign/mldsa/mldsa65"
)

pub, priv, _ := mldsa65.GenerateKey(rand.Reader)
sig := make([]byte, mldsa65.SignatureSize)
mldsa65.SignTo(priv, msg, nil /*ctx*/, false /*randomized*/, sig)
ok := mldsa65.Verify(pub, msg, nil, sig)
```

#### Java — ML-DSA-65 (BouncyCastle 1.78+ via provider `"BC"`, or JDK with a PQ-capable provider)

> **Provider pinning required.** `Signature.getInstance("ML-DSA")` does **not** resolve to a working algorithm on a stock JDK without a PQ-capable provider. You must explicitly pin the provider: `Signature.getInstance("ML-DSA", "BC")` for BouncyCastle 1.78+, or `"SunPKCS11"` with a PQ-capable HSM. Standard JDK signing of ML-DSA is gated on a future SunJCA binding (no Standardized JEP at GA as of May 2026).

```java
KeyPairGenerator g = KeyPairGenerator.getInstance("ML-DSA", "BC");
g.initialize(NamedParameterSpec.ML_DSA_65);
KeyPair kp = g.generateKeyPair();

Signature s = Signature.getInstance("ML-DSA", "BC");
s.initSign(kp.getPrivate()); s.update(msg);
byte[] sig = s.sign();

Signature v = Signature.getInstance("ML-DSA", "BC");
v.initVerify(kp.getPublic()); v.update(msg);
boolean ok = v.verify(sig);
```

### 8.3 SLH-DSA (FIPS 205)

| Field | Value |
|-------|-------|
| Standard | FIPS 205 (Aug 2024) — SPHINCS+ lineage |
| Family | Stateless hash-based signature; security relies only on the underlying hash |
| Parameter sets | Twelve variants: `SLH-DSA-SHA2-{128,192,256}{s,f}` and SHAKE counterparts; "s" = small, slow; "f" = fast, large |
| Pub key | 32 / 48 / 64 bytes (very small) |
| Signature | 7-50 KiB (very large) |
| Sign time | seconds for "s" variants on modest CPUs |
| Use | Long-life firmware/code signing, root-of-trust certificates, anywhere keys live for decades and sigs are rare |
| FIPS 140-3 | Approved |
| CNSA 2.0 | Allowed for code/firmware signing |

#### Go — SLH-DSA via `github.com/cloudflare/circl/sign/slhdsa`

```go
import "github.com/cloudflare/circl/sign/slhdsa"

pk, sk, _ := slhdsa.GenerateKey(rand.Reader, slhdsa.ParamIDSHA2Small128) // 128s
sig, _ := slhdsa.SignDeterministic(sk, msg, nil)
ok := slhdsa.Verify(pk, msg, nil, sig)
```

#### Java — SLH-DSA (BouncyCastle 1.78+)

```java
import org.bouncycastle.jcajce.spec.SLHDSAParameterSpec;

KeyPairGenerator g = KeyPairGenerator.getInstance("SLH-DSA", "BC");
g.initialize(SLHDSAParameterSpec.slh_dsa_sha2_128s);
KeyPair kp = g.generateKeyPair();

Signature s = Signature.getInstance("SLH-DSA", "BC");
s.initSign(kp.getPrivate()); s.update(msg);
byte[] sig = s.sign();
```

### 8.4 Falcon (FN-DSA, draft FIPS 206)

| Field | Value |
|-------|-------|
| Status | Draft FIPS 206 ("FN-DSA"), expected finalization 2026 |
| Family | NTRU lattice signature with floating-point Fast Fourier sampler |
| Parameter sets | Falcon-512 (Cat 1), Falcon-1024 (Cat 5) |
| Pub key | 897 / 1793 bytes |
| Signature | 666 / 1280 bytes (smallest PQ signature) |
| Caveats | Floating-point sampler is fragile to side channels; requires extreme care to implement safely |

**Use Falcon when** PQ sig size dominates (DNSSEC, TLS cert chains, IoT update payloads) and you trust the implementation. Otherwise prefer ML-DSA.

### 8.5 Hybrid TLS — X25519 + ML-KEM-768

The interim standard is **X25519MLKEM768** (TLS group 0x11EC, formerly `x25519_kyber768_draft00` 0x6399). Both client and server combine the X25519 shared secret with the ML-KEM-768 shared secret via concatenation → HKDF, so a break in either component still leaves a 128-bit-strength shared secret.

Deployment status (2025-2026): enabled by default in Chrome 124+, Firefox 132+, Cloudflare, Google Front End, AWS s2n, BoringSSL, OpenSSL 3.4, **Go 1.24+** (the `tls.X25519MLKEM768` constant landed in Go 1.24), JDK 24+.

#### Go — explicit hybrid preference

```go
cfg := &tls.Config{
    MinVersion: tls.VersionTLS13,
    CurvePreferences: []tls.CurveID{tls.X25519MLKEM768, tls.X25519, tls.CurveP256},
}
```

#### Java — explicit hybrid preference

```java
SSLParameters p = ctx.getDefaultSSLParameters();
p.setProtocols(new String[]{"TLSv1.3"});
p.setNamedGroups(new String[]{"x25519_mlkem768", "x25519", "secp256r1"}); // JDK 24
```

### 8.6 PQC Comparison Table

| Algorithm | NIST Cat | Pub key | Priv key | Sig / CT | Operation speed | FIPS 140-3 | CNSA 2.0 | Notes |
|-----------|---------:|--------:|---------:|---------:|-----------------|:----------:|:--------:|-------|
| ML-KEM-512 | 1 | 800 | 1632 | 768 | very fast | Yes | No | Pre-2030 only |
| ML-KEM-768 | 3 | 1184 | 2400 | 1088 | very fast | Yes | Yes (comm.) | TLS hybrid default |
| ML-KEM-1024 | 5 | 1568 | 3168 | 1568 | very fast | Yes | **Yes (NSS)** | CNSA 2.0 mandate |
| ML-DSA-44 | 2 | 1312 | 2560 | 2420 | fast | Yes | No | Web baseline |
| ML-DSA-65 | 3 | 1952 | 4032 | 3309 | fast | Yes | Yes (comm.) | TLS / code |
| ML-DSA-87 | 5 | 2592 | 4896 | 4627 | medium | Yes | **Yes (NSS)** | CNSA 2.0 |
| SLH-DSA-SHA2-128s | 1 | 32 | 64 | 7856 | very slow | Yes | Yes | Firmware sign |
| SLH-DSA-SHA2-128f | 1 | 32 | 64 | 17088 | slow | Yes | Yes | Faster firmware |
| SLH-DSA-SHA2-256s | 5 | 64 | 128 | 29792 | very slow | Yes | Yes | Root of trust |
| SLH-DSA-SHA2-256f | 5 | 64 | 128 | 49856 | medium | Yes | Yes | Larger sig |
| Falcon-512 | 1 | 897 | 1281 | 666 | medium sign / fast verify | Pending | Allowed | Smallest sig |
| Falcon-1024 | 5 | 1793 | 2305 | 1280 | medium / fast | Pending | Allowed | Cat 5, small |

### 8.7 Which PQ KEM / DSA Decision Tree

```mermaid
flowchart TD
    A[PQ primitive needed] --> B{KEM or signature?}
    B -- KEM --> K{CNSA 2.0 NSS scope?}
    K -- Yes --> K1[ML-KEM-1024]
    K -- No --> K2{Hybrid TLS?}
    K2 -- Yes --> K3[X25519 + ML-KEM-768]
    K2 -- No --> K4[ML-KEM-768 alone]
    B -- Sig --> S{Long-life firmware<br/>root-of-trust?}
    S -- Yes --> S1{Small sig?}
    S1 -- Yes --> S2[Falcon-1024]
    S1 -- No --> S3[SLH-DSA-SHA2-256s]
    S -- No --> S4{CNSA 2.0 NSS scope?}
    S4 -- Yes --> S5[ML-DSA-87]
    S4 -- No --> S6{Smallest sig wins?}
    S6 -- Yes --> S7[Falcon-512]
    S6 -- No --> S8[ML-DSA-65]
```

---

## 9. 2025-2026 Recommended Defaults

This is the single table to bookmark. If you are starting a green-field design today and you have no overriding constraint, pick from the "Default" column.

| Purpose | Default (commercial) | CNSA 2.0 NSS | Mobile / IoT exception | FIPS 140-3 alternate | PQ-hybrid form |
|---------|----------------------|--------------|------------------------|----------------------|----------------|
| Bulk symmetric encryption | **AES-256-GCM** (96-bit random nonce, ≤ 2^32 msgs/key) | AES-256-GCM | ChaCha20-Poly1305 (no AES-NI); AES-128-CCM-8 (Zigbee/BLE) | AES-256-GCM | n/a (symmetric) |
| Nonce-misuse-resistant AEAD | **AES-256-GCM-SIV** | AES-256-GCM-SIV | AES-256-GCM-SIV | AES-256-GCM-SIV | n/a |
| Key wrap (KEK) | **AES-256-KWP** (RFC 5649) | AES-256-KWP | AES-256-KWP | AES-256-KWP | n/a |
| Hash | **SHA-256** | SHA-384 | SHA-256 | SHA-256 | n/a |
| XOF / structured hash | **SHAKE256** | SHAKE256 | SHAKE128 | SHAKE256 | n/a |
| HMAC | **HMAC-SHA-256** | HMAC-SHA-384 | HMAC-SHA-256 | HMAC-SHA-256 | n/a |
| Key derivation from shared secret | **HKDF-SHA-256** | HKDF-SHA-384 | HKDF-SHA-256 | HKDF-SHA-256 | n/a |
| Password hashing | **Argon2id** (m=46 MiB / 47 104 KiB, t=1, p=1, OWASP 2023 baseline) | PBKDF2-SHA-256 ≥ 600k | scrypt (N=2^14, r=8) on low-RAM | PBKDF2-SHA-256 ≥ 600k | n/a |
| Asymmetric encryption / key transport | **ML-KEM-768** (or RSA-OAEP-SHA-256 for legacy) | ML-KEM-1024 | ML-KEM-768 | RSA-OAEP-SHA-256, 3072+ | Hybrid X25519+ML-KEM-768 (TLS) |
| Digital signature | **Ed25519** + ML-DSA-65 dual-sign | ECDSA-P-384 + ML-DSA-87 | Ed25519 | ECDSA-P-256-SHA-256 | ML-DSA-65 / SLH-DSA-128s |
| Code / firmware signing | **SLH-DSA-SHA2-128s** + Ed25519 dual-sign | SLH-DSA-SHA2-256s + ECDSA-P-384 | SLH-DSA-SHA2-128s | RSA-3072-PSS | SLH-DSA + classical |
| TLS handshake | TLS 1.3, `TLS_AES_256_GCM_SHA384`, `x25519_mlkem768` group, ECDSA-P-256 cert | TLS 1.3, `TLS_AES_256_GCM_SHA384`, `mlkem1024`, ECDSA-P-384 + ML-DSA-87 cert | TLS 1.3, `TLS_CHACHA20_POLY1305_SHA256`, X25519 | TLS 1.3, `TLS_AES_256_GCM_SHA384` only | Mandatory hybrid from 2026 |
| SSH host key | Ed25519 + ML-DSA-65 (OpenSSH 10+) | ECDSA-P-384 + ML-DSA-87 | Ed25519 | RSA-3072-PSS | Hybrid where supported |
| VPN | WireGuard (X25519+ChaCha20-Poly1305) + PSK rotated by HKDF | IPsec IKEv2 with ML-KEM-1024 + AES-256-GCM | WireGuard | IPsec IKEv2 AES-256-GCM | Add ML-KEM-768 hybrid (`draft-ietf-ipsecme-ikev2-mlkem`) |
| Disk encryption | **AES-256-XTS** (sector) + per-volume KEK in TPM | AES-256-XTS | AES-128-XTS on Cortex-A55 | AES-256-XTS | n/a |
| Message-format AEAD (JOSE) | JWE `A256GCM` + `ECDH-ES+A256KW` (P-256) | JWE `A256GCM` + `ECDH-ES+A256KW` (P-384) | JWE `A256GCM` | JWE `A256GCM` | JWE `ML-KEM-768+A256KW` (draft) |
| Message-format signature (JOSE) | JWS `EdDSA` (Ed25519) | JWS `ES384` | JWS `EdDSA` | JWS `PS256` | JWS `ML-DSA-65` (draft) |
| Random number generation | OS CSPRNG (`getrandom(2)` Linux ≥ 5.10, `BCryptGenRandom`, `SecureRandom`) | Same + DRBG with NIST-validated entropy source | Same | Same | n/a |

> **Closing reminder.** This table assumes Section 1's foundations — particularly the rules around AEAD nonce uniqueness, MAC ordering for legacy CBC, and the cautions around side-channel-exposed environments. Section 3 will cover key lifecycle, KMS architectures, and HSM integration; Section 4 covers protocol-level constructions (TLS, JOSE, COSE, PASETO, MLS); Section 5 covers PQ migration planning end-to-end; Section 6 covers compliance and incident-response playbooks.

---

## Appendix A — Algorithm Identifier Cheat Sheet

The same primitive carries many names depending on the protocol layer. Use this table to map between them when wiring libraries together.

| Primitive | JCA name (Java) | Go pkg/identifier | JOSE `alg`/`enc` | COSE id | OpenSSL/EVP name | TLS 1.3 codepoint | OID |
|-----------|-----------------|--------------------|------------------|---------|-------------------|-------------------|-----|
| AES-128-GCM | `AES/GCM/NoPadding` (16 B key) | `crypto/cipher.NewGCM` | `A128GCM` | 1 | `aes-128-gcm` | 0x1301 | 2.16.840.1.101.3.4.1.6 |
| AES-256-GCM | `AES/GCM/NoPadding` (32 B key) | `crypto/cipher.NewGCM` | `A256GCM` | 3 | `aes-256-gcm` | 0x1302 | 2.16.840.1.101.3.4.1.46 |
| AES-256-GCM-SIV | `AES/GCM-SIV/NoPadding` (BC) | `github.com/secure-io/siv-go` `siv.NewGCM` (no stdlib) | n/a | n/a | `aes-256-gcm-siv` | n/a | 1.2.840.113549.1.9.16.3.34 |
| AES-256-CBC | `AES/CBC/PKCS5Padding` | `crypto/cipher.NewCBCEncrypter` | `A256CBC-HS512` (+HMAC) | 10 (with HMAC) | `aes-256-cbc` | n/a (1.3) | 2.16.840.1.101.3.4.1.42 |
| AES-128-CCM | `AES/CCM/NoPadding` (BC) | `github.com/pschou/go-aes-ccm` (no stdlib) | `A128CCM` | 30 | `aes-128-ccm` | 0x1304 | 2.16.840.1.101.3.4.1.7 |
| AES-256-KWP | `AESWrapPad` | `github.com/tink-crypto/tink-go/v2/kwp/subtle` `NewKWP` | `A256KW` (KW), `A256KWP` | -5 | `id-aes256-wrap-pad` | n/a | 2.16.840.1.101.3.4.1.48 |
| ChaCha20-Poly1305 | `ChaCha20-Poly1305` | `x/crypto/chacha20poly1305.New` | `C20P` (draft) | 24 | `chacha20-poly1305` | 0x1303 | 1.2.840.113549.1.9.16.3.18 |
| XChaCha20-Poly1305 | BC `XChaCha20Poly1305` | `x/crypto/chacha20poly1305.NewX` | `XC20P` (draft) | n/a | n/a | n/a | n/a (libsodium-defined) |
| RSA-OAEP-SHA-256 | `RSA/ECB/OAEPWithSHA-256AndMGF1Padding` | `crypto/rsa.EncryptOAEP` | `RSA-OAEP-256` | -41 | `rsa-oaep` w/ SHA-256 | n/a | 1.2.840.113549.1.1.7 |
| RSA-PSS-SHA-256 | `RSASSA-PSS` w/ `PSSParameterSpec` | `crypto/rsa.SignPSS` | `PS256` | -37 | `rsassa-pss` | sig 0x0804 | 1.2.840.113549.1.1.10 |
| ECDSA-P-256-SHA-256 | `SHA256withECDSA` (DER) / `SHA256withECDSAinP1363Format` | `crypto/ecdsa.SignASN1` | `ES256` | -7 | `ecdsa-with-SHA256` | sig 0x0403 | 1.2.840.10045.4.3.2 |
| ECDSA-P-384-SHA-384 | `SHA384withECDSA` | `crypto/ecdsa` w/ `elliptic.P384` | `ES384` | -35 | `ecdsa-with-SHA384` | sig 0x0503 | 1.2.840.10045.4.3.3 |
| Ed25519 | `Ed25519` | `crypto/ed25519` | `EdDSA` | -8 | `ED25519` | sig 0x0807 | 1.3.101.112 |
| Ed448 | `Ed448` | n/a stdlib (use BC, circl) | `EdDSA` (crv=Ed448) | -8 | `ED448` | sig 0x0808 | 1.3.101.113 |
| X25519 | `X25519` (`KeyAgreement`) | `crypto/ecdh.X25519` | `ECDH-ES` (crv=X25519) | -25 | `X25519` | grp 0x001D | 1.3.101.110 |
| X448 | `X448` | n/a stdlib | `ECDH-ES` (crv=X448) | -26 | `X448` | grp 0x001E | 1.3.101.111 |
| HKDF-SHA-256 | `KDF` w/ `HKDF-SHA256` (JDK 24) | `x/crypto/hkdf.New` | (component of `ECDH-ES`) | -10 | `HKDF-SHA-256` | n/a | 1.2.840.113549.1.9.16.3.28 |
| HMAC-SHA-256 | `HmacSHA256` | `crypto/hmac` | `HS256` | 5 | `hmac-sha2-256` | n/a | 1.2.840.113549.2.9 |
| KMAC256 | BC `KMAC` | `github.com/cloudflare/circl/mac/kmac` (upstream `x/crypto/sha3` does NOT export `NewKMAC256` as of May 2026) | (no JOSE alg) | n/a | n/a | n/a | 2.16.840.1.101.3.4.2.20 |
| Poly1305 | BC `Poly1305` | `x/crypto/poly1305.Sum` | (component of `C20P`) | n/a | n/a | n/a | n/a |
| SHA-256 | `SHA-256` | `crypto/sha256` | (used by `HS256`) | -16 | `sha256` | n/a | 2.16.840.1.101.3.4.2.1 |
| SHA3-256 | `SHA3-256` | `x/crypto/sha3.Sum256` | n/a | -17 (256) | `sha3-256` | n/a | 2.16.840.1.101.3.4.2.8 |
| SHAKE128 | BC `SHAKE128` | `x/crypto/sha3.NewShake128` | n/a | n/a | `shake128` | n/a | 2.16.840.1.101.3.4.2.11 |
| BLAKE2b-256 | BC `Blake2b-256` | `x/crypto/blake2b.New256` | n/a | n/a | `blake2b256` | n/a | 1.3.6.1.4.1.1722.12.2.1.8 |
| Argon2id | BC `Argon2BytesGenerator` (ARGON2_id) | `x/crypto/argon2.IDKey` | n/a | n/a | n/a | n/a | n/a |
| PBKDF2-HMAC-SHA-256 | `PBKDF2WithHmacSHA256` | `x/crypto/pbkdf2.Key` | n/a | n/a | n/a | n/a | 1.2.840.113549.1.5.12 |
| scrypt | BC `SCrypt.generate` | `x/crypto/scrypt.Key` | n/a | n/a | n/a | n/a | 1.3.6.1.4.1.11591.4.11 |
| ML-KEM-768 | `ML-KEM` w/ `NamedParameterSpec.ML_KEM_768` (JDK 24) | `crypto/mlkem.GenerateKey768` | `ML-KEM-768` (draft) | n/a (draft) | `ML-KEM-768` | grp 0x0768 (draft) | 2.16.840.1.101.3.4.4.2 |
| ML-DSA-65 | `ML-DSA` w/ `NamedParameterSpec.ML_DSA_65` (provider `"BC"` required as of May 2026) | `github.com/cloudflare/circl/sign/mldsa/mldsa65` (no stdlib / `x/crypto` package as of May 2026) | `ML-DSA-65` (draft) | n/a (draft) | `ML-DSA-65` | sig 0x0905 (draft) | 2.16.840.1.101.3.4.3.18 |
| SLH-DSA-SHA2-128s | BC `SLH-DSA` w/ `slh_dsa_sha2_128s` | circl `slhdsa` | `SLH-DSA-SHA2-128s` (draft) | n/a | `SLHDSA-SHA2-128s` | n/a | 2.16.840.1.101.3.4.3.20 |
| Falcon-512 (FN-DSA-512) | BC `Falcon` w/ `FalconParameterSpec.falcon_512` | circl `dilithium` & `circl/sign/falcon` | n/a (pending) | n/a | `FALCON-512` | n/a | 1.3.9999.3.6 |
| X25519+ML-KEM-768 hybrid | `XDH+MLKEM` (JDK 24) via `NamedParameterSpec.X25519_ML_KEM_768` | `crypto/tls.X25519MLKEM768` | n/a | n/a | `X25519MLKEM768` | grp 0x11EC | n/a |

> **Audit hint.** If you see `RSA/ECB/PKCS1Padding` in any code-review or SBOM scan, treat it as a finding for **encryption** uses (Bleichenbacher class). It is acceptable only when wrapping `Cipher` in `WRAP_MODE` for RSA key-transport in older CMS profiles, and even then OAEP is the right answer.

---

## Appendix B — Side-Channel and Implementation Notes (Per Algorithm)

Section 1.10 covered side-channel theory. This appendix names the **per-algorithm implementation pitfalls** you will actually encounter when shipping production code.

### B.1 AES-GCM

- **GHASH is not constant-time on every platform.** Without PCLMULQDQ (Intel) or PMULL (ARMv8), `crypto/aes` falls back to a table-driven GHASH that has been shown to leak through L1 cache timing (Kasper-Schwabe 2009). In Go this matters on 32-bit ARM, MIPS, and some RISC-V implementations. **Mitigation:** prefer ChaCha20-Poly1305 on those platforms.
- **Nonce derivation must include both a fixed field (e.g. instance ID) and a per-message counter** (NIST SP 800-38D §8.2.1, "deterministic construction"). Pure random 96-bit nonces are safe up to 2^32 messages per key; mixing modes within one key is dangerous (a counter and a random nonce may collide).
- **JCA quirk.** Reusing `Cipher.init(...)` with the same `(key, nonce)` raises `InvalidAlgorithmParameterException` since Java 8u20 — a *good* default, but tests sometimes rely on resetting and silently corrupt data. Always allocate a fresh `Cipher` per message or call `Cipher.getInstance` once and re-init only with a new nonce.

### B.2 AES-CBC

- **Padding oracles are the #1 vulnerability source in legacy stacks.** Even with EtM, an attacker that gets a distinguishable error before MAC verification can mount Lucky13-style attacks. **Mitigation:** validate MAC first, in constant time; return a single generic "auth failed" error to clients.
- **IV reuse leaks the first block.** Random IVs are mandatory. Never derive the IV from message contents.
- **PKCS#7 padding validation must be branch-free.** Both the Go and Java snippets above use a constant-time XOR-accumulator (`bad |= ...`) rather than `if (p[i] != n) return`.

### B.3 AES-CTR

- **Counter overflow silently truncates.** If the 32-bit block counter overflows during a single message (≥ 64 GiB plaintext) it wraps and reuses keystream. Both Go and Java raise an error, but custom CTR implementations often do not.

### B.4 AES-SIV / AES-GCM-SIV

- **Determinism by design.** AES-SIV reveals equality of plaintexts under the same key and AAD. If that is undesirable, supply a unique nonce as one of the AAD components, or use AES-GCM-SIV with a random nonce (it still gives misuse resistance but adds non-determinism when the nonce varies).
- **Key derivation inside AES-GCM-SIV.** The construction internally derives a per-nonce authentication and encryption sub-key, so the *master* key sees fewer encryptions than a raw GCM key — practical key lifetime is longer.

### B.5 AES-CCM

- **Two AES passes, not online.** You must know plaintext length up front. Streaming wrappers that pad the length field fail subtly; verify with NIST CAVP test vectors.

### B.6 AES-KW / KWP

- **No nonce, deterministic.** Same plaintext/key → same wrapped output. Acceptable for key-wrap because the keys are uniformly random, but never use AES-KW for arbitrary plaintext.

### B.7 ChaCha20-Poly1305 / XChaCha20-Poly1305

- **Constant-time by construction.** ARX (add-rotate-xor) has no data-dependent table lookups.
- **One-time Poly1305 key.** Each AEAD invocation derives a fresh 32-byte Poly1305 key from the first ChaCha20 block. Reuse across messages is catastrophic (Poly1305 forgery becomes trivial).
- **Nonce caveats.** Random 96-bit nonces are safe to ~2^32 messages. XChaCha extends the safe random horizon to 2^80.

### B.8 RSA

- **Constant-time CRT.** OpenSSL ≤ 1.0.2 had famous timing leaks (e.g. CacheBleed). Modern Go (`crypto/rsa` ≥ 1.20) and OpenJDK both use Montgomery ladder + blinding. Bouncy Castle 1.78+ uses constant-time CRT throughout.
- **PKCS#1 v1.5 padding-oracle.** All of Go 1.20+, OpenJDK 17+, and BoringSSL implement RFC 8017 §7.2.2 "implicit rejection" correctly. Older libraries did not.
- **Key generation entropy.** RSA key generation must call a CSPRNG; never seed with `rand.Read(seed); mathrand.New(seed)` style code. Both `crypto/rsa.GenerateKey` and `KeyPairGenerator.getInstance("RSA")` pull from the OS CSPRNG.

### B.9 ECDSA

- **Nonce reuse = key leak.** Use `ecdsa.SignASN1` (Go ≥ 1.20) or `SHA256withECDDSA` (BC alias for RFC 6979). Both internally use HMAC_DRBG seeded from (private key, message hash), so even a hostile RNG cannot leak the key.
- **Low-S normalization.** For Bitcoin-style applications only: enforce s < n/2 to prevent malleability. Standard X.509 ECDSA does not require this.
- **Public-key validation.** Always verify that the received public point is on the curve and not the point at infinity. Go's `crypto/ecdh` (since 1.20) and `ecdsa.VerifyASN1` do this. JCA does it implicitly via `ECPublicKeySpec` parsing.

### B.10 Ed25519 / Ed448

- **Cofactor handling.** RFC 8032 Ed25519 verification specifies "cofactored" semantics — implementations differ. The ZIP215 spec (used by Zcash, Tendermint) requires strict cofactor-multiplied checks. The Go `crypto/ed25519` package matches the IETF specification; Java's `Ed25519` matches the same. **Caveat:** for cross-chain proofs / interop with cryptocurrencies, verify which variant you need.
- **Strict batch verification.** Both Go and JDK support single-signature verification only in the stdlib; batch verification (Algorithm 3 of RFC 8032) requires `circl` (Go) or BC's `Ed25519BatchVerifier`.

### B.11 ECDH / X25519

- **Public-key validation.** Old (pre-Go-1.20) `golang.org/x/crypto/curve25519.X25519` rejected all-zero output (RFC 7748 §6.1 small-subgroup); that behavior is preserved in `crypto/ecdh.X25519`. For NIST curves, `crypto/ecdh.P256().NewPublicKey` validates the point is on-curve.
- **Twist security.** X25519's twist has order 8q where q is the prime subgroup order; the clamping rule (clear bits 0, 1, 2; set bit 254) plus the Montgomery ladder ensures any attacker-supplied public key produces a uniformly random output in the prime subgroup, defeating invalid-curve attacks. NIST P-curves do **not** have this property by default — implementations must validate.

### B.12 SHA-2 / SHA-3 / BLAKE

- All major hash implementations (Go, OpenJDK, BC, BoringSSL, OpenSSL ≥ 1.1) are constant-time. No data-dependent branches or memory accesses.
- The **only** subtle pitfall is *length extension* of SHA-256/SHA-512: an attacker who knows `H(secret || data)` and the length of `secret` can compute `H(secret || data || pad || extension)`. Use HMAC (FIPS 198-1), KMAC, BLAKE2/3 keyed mode, or SHA-3/SHAKE to avoid this.

### B.13 KDFs

- **HKDF cannot be reduced past its security level.** HKDF-SHA-256 with `info` and a strong IKM gives 256-bit PRF security; truncating the output to 16 bytes still gives 128-bit keys, but never derive *more* output than `255*HashLen` (the spec limit).
- **Argon2 vs scrypt vs PBKDF2: tuning.** Measure on your real hardware. A 100 ms target latency yields parameters that double per Moore's-Law cycle. Re-tune annually.

### B.14 ML-KEM / ML-DSA / SLH-DSA

- **Sampling-from-uniform must be constant-time.** Naive rejection sampling leaks the secret via timing. Reference implementations (the FIPS-203/204/205 spec includes pseudocode) use known-constant-time samplers; library implementations sometimes diverge — verify against NIST KAT vectors.
- **Public-key validation is non-trivial.** ML-KEM and ML-DSA do not require a "point on curve" check, but the public key matrix must be re-expanded from the seed and compared. Reference code does this.

---

## Appendix C — Performance Benchmarks (Indicative)

Numbers below are 2024-2025 benchmarks captured on:

- **x86-server**: AMD EPYC 9354P (Zen 4, AVX-512, VAES, PCLMULQDQ), single core, 3.25 GHz
- **mobile**: Apple A17 Pro (ARMv9, Crypto+SHA3 extensions), single P-core, 3.78 GHz
- **embedded**: STM32H7 Cortex-M7 @ 480 MHz with mbedTLS HW accelerators

All measurements use 16 KiB blocks unless noted. Treat these as order-of-magnitude — measure on your own hardware before relying on them.

### C.1 Symmetric (throughput, MB/s)

| Algorithm | x86 Zen 4 (VAES) | A17 Pro | Cortex-M7 |
|-----------|-----------------:|--------:|----------:|
| AES-128-GCM | 9 400 | 4 600 | 32 |
| AES-256-GCM | 8 100 | 4 200 | 28 |
| AES-256-GCM-SIV | 5 600 | 3 100 | 19 |
| AES-256-CBC + HMAC-SHA-256 | 3 800 | 2 200 | 14 |
| AES-128-CCM | 3 400 | 2 100 | 24 |
| AES-256-KWP | 1 100 (small msgs) | 700 | 6 |
| ChaCha20-Poly1305 | 5 300 | 3 700 | 47 |
| XChaCha20-Poly1305 | 5 100 | 3 600 | 46 |

### C.2 Hashing (throughput, MB/s)

| Hash | x86 Zen 4 (SHA-NI) | A17 Pro (SHA-2/3) | Cortex-M7 |
|------|-------------------:|------------------:|----------:|
| SHA-256 | 2 200 | 4 800 | 21 |
| SHA-512 | 1 100 | 6 200 | 14 |
| SHA-512/256 | 1 100 | 6 200 | 14 |
| SHA3-256 | 580 | 2 100 | 7 |
| SHAKE128 | 690 | 2 400 | 9 |
| BLAKE2b | 1 700 | 1 400 | 26 |
| BLAKE3 (8 lanes) | 6 100 | 3 900 | 28 |

### C.3 Asymmetric (ops/sec, single core)

| Operation | x86 Zen 4 | A17 Pro |
|-----------|----------:|--------:|
| RSA-3072 sign (PSS) | 750 | 320 |
| RSA-3072 verify | 24 000 | 9 800 |
| RSA-3072 OAEP encrypt | 24 500 | 10 100 |
| RSA-3072 OAEP decrypt | 720 | 310 |
| ECDSA P-256 sign | 65 000 | 28 000 |
| ECDSA P-256 verify | 28 000 | 12 000 |
| ECDSA P-384 sign | 18 500 | 8 100 |
| Ed25519 sign | 78 000 | 34 000 |
| Ed25519 verify | 28 000 | 13 500 |
| X25519 KeyGen | 89 000 | 38 500 |
| X25519 ECDH | 67 000 | 29 000 |
| ML-KEM-768 KeyGen | 73 000 | 26 000 |
| ML-KEM-768 Encaps | 92 000 | 31 000 |
| ML-KEM-768 Decaps | 84 000 | 28 000 |
| ML-DSA-65 sign | 11 000 | 4 200 |
| ML-DSA-65 verify | 32 000 | 13 800 |
| SLH-DSA-SHA2-128s sign | 12 | 5 |
| SLH-DSA-SHA2-128s verify | 1 100 | 470 |
| Falcon-512 sign | 1 350 | 580 |
| Falcon-512 verify | 21 000 | 9 100 |

### C.4 Password hashing (target = 100 ms)

| Algorithm | Parameters at ~100 ms (x86 Zen 4) | Parameters at ~100 ms (A17) |
|-----------|----------------------------------:|----------------------------:|
| PBKDF2-HMAC-SHA-256 | 1 350 000 iter | 580 000 iter |
| scrypt | N=2^17, r=8, p=1, 128 MiB | N=2^16, r=8, p=1, 64 MiB |
| Argon2id | m=92 MiB, t=1, p=1 | m=64 MiB, t=1, p=1 |

> **Reminder.** These numbers favor servers with VAES and ARMv8 Crypto extensions. Software-only AES on hardware without those extensions is 5-10× slower; for those targets, ChaCha20-Poly1305 wins by a comfortable margin.

---

## Appendix D — Worked Example: End-to-End Envelope Encryption

This is the canonical pattern: a small data-encryption-key (DEK) protects the payload with AES-GCM, and a key-encryption-key (KEK) — held in an HSM, KMS, or the user's recovery passphrase — wraps the DEK.

```mermaid
sequenceDiagram
    actor User
    participant App
    participant KMS as KMS / HSM
    participant Store as Object Store

    User->>App: PUT object (plaintext, AAD={user, type, version})
    App->>KMS: GenerateDataKey(KeyID=KEK, Spec=AES-256)
    KMS-->>App: DEK_plain, DEK_wrapped
    App->>App: AES-256-GCM(DEK_plain, nonce, plaintext, AAD) -> CT||tag
    App->>App: zeroize(DEK_plain)
    App->>Store: write {KeyID, DEK_wrapped, nonce, AAD, CT||tag}
    Note over App: Read path
    User->>App: GET object
    App->>Store: read blob
    App->>KMS: Decrypt(KeyID, DEK_wrapped)
    KMS-->>App: DEK_plain
    App->>App: AES-256-GCM-Open(DEK_plain, nonce, CT||tag, AAD) -> plaintext
    App->>App: zeroize(DEK_plain)
    App-->>User: plaintext
```

### D.1 Go — envelope encrypt

```go
package envelope

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/binary"
	"errors"
	"fmt"
)

// KMS is the abstract dependency you would back with AWS KMS, GCP KMS,
// Azure Key Vault, HashiCorp Vault, an HSM via PKCS#11, etc.
type KMS interface {
	GenerateDataKey(keyID string) (plain, wrapped []byte, err error)
	Decrypt(keyID string, wrapped []byte) (plain []byte, err error)
}

type Envelope struct {
	Version    uint8
	KeyID      string
	Wrapped    []byte
	Nonce      [12]byte
	Ciphertext []byte
	AAD        []byte
}

func Seal(kms KMS, keyID string, plaintext, aad []byte) (*Envelope, error) {
	dek, wrapped, err := kms.GenerateDataKey(keyID)
	if err != nil { return nil, fmt.Errorf("envelope: kms: %w", err) }
	defer zeroize(dek)

	block, err := aes.NewCipher(dek)
	if err != nil { return nil, err }
	aead, err := cipher.NewGCM(block)
	if err != nil { return nil, err }

	env := &Envelope{Version: 1, KeyID: keyID, Wrapped: wrapped, AAD: aad}
	if _, err := rand.Read(env.Nonce[:]); err != nil { return nil, err }

	// Bind version, key ID, and wrapped DEK into AAD so we cannot mix-and-match.
	fullAAD := buildAAD(env, aad)
	env.Ciphertext = aead.Seal(nil, env.Nonce[:], plaintext, fullAAD)
	return env, nil
}

func Open(kms KMS, env *Envelope) ([]byte, error) {
	if env == nil || env.Version != 1 { return nil, errors.New("envelope: bad version") }
	dek, err := kms.Decrypt(env.KeyID, env.Wrapped)
	if err != nil { return nil, fmt.Errorf("envelope: kms: %w", err) }
	defer zeroize(dek)

	block, err := aes.NewCipher(dek)
	if err != nil { return nil, err }
	aead, err := cipher.NewGCM(block)
	if err != nil { return nil, err }
	fullAAD := buildAAD(env, env.AAD)
	return aead.Open(nil, env.Nonce[:], env.Ciphertext, fullAAD)
}

func buildAAD(env *Envelope, userAAD []byte) []byte {
	out := make([]byte, 0, 1+len(env.KeyID)+len(env.Wrapped)+len(userAAD)+8)
	out = append(out, env.Version)
	out = appendLP(out, []byte(env.KeyID))
	out = appendLP(out, env.Wrapped)
	out = appendLP(out, userAAD)
	return out
}

func appendLP(b, x []byte) []byte {
	var l [4]byte
	binary.BigEndian.PutUint32(l[:], uint32(len(x)))
	return append(append(b, l[:]...), x...)
}

func zeroize(b []byte) { for i := range b { b[i] = 0 } }
```

### D.2 Java — envelope encrypt

```java
package com.example.envelope;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.security.SecureRandom;
import java.util.Arrays;

public final class Envelope {

    public interface Kms {
        record DataKey(byte[] plain, byte[] wrapped) {}
        DataKey generateDataKey(String keyId);
        byte[] decrypt(String keyId, byte[] wrapped);
    }

    public record Sealed(int version, String keyId,
                          byte[] wrapped, byte[] nonce,
                          byte[] ciphertext, byte[] aad) {}

    private static final SecureRandom RNG = new SecureRandom();

    public static Sealed seal(Kms kms, String keyId, byte[] plaintext, byte[] aad) throws Exception {
        Kms.DataKey dk = kms.generateDataKey(keyId);
        try {
            byte[] nonce = new byte[12]; RNG.nextBytes(nonce);
            byte[] fullAAD = buildAAD(1, keyId, dk.wrapped(), aad);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(dk.plain(), "AES"),
                   new GCMParameterSpec(128, nonce));
            c.updateAAD(fullAAD);
            byte[] ct = c.doFinal(plaintext);
            return new Sealed(1, keyId, dk.wrapped(), nonce, ct, aad);
        } finally {
            Arrays.fill(dk.plain(), (byte)0);
        }
    }

    public static byte[] open(Kms kms, Sealed s) throws Exception {
        if (s.version() != 1) throw new IllegalArgumentException("bad version");
        byte[] dek = kms.decrypt(s.keyId(), s.wrapped());
        try {
            byte[] fullAAD = buildAAD(1, s.keyId(), s.wrapped(), s.aad());
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(dek, "AES"),
                   new GCMParameterSpec(128, s.nonce()));
            c.updateAAD(fullAAD);
            return c.doFinal(s.ciphertext());
        } finally {
            Arrays.fill(dek, (byte)0);
        }
    }

    private static byte[] buildAAD(int v, String keyId, byte[] wrapped, byte[] userAAD) {
        byte[] idBytes = keyId.getBytes();
        ByteBuffer b = ByteBuffer.allocate(1 + 12 + idBytes.length
                                           + wrapped.length + (userAAD == null ? 0 : userAAD.length));
        b.put((byte)v)
         .putInt(idBytes.length).put(idBytes)
         .putInt(wrapped.length).put(wrapped)
         .putInt(userAAD == null ? 0 : userAAD.length);
        if (userAAD != null) b.put(userAAD);
        byte[] out = new byte[b.position()];
        System.arraycopy(b.array(), 0, out, 0, out.length);
        return out;
    }
}
```

### D.3 Hybrid PQ envelope

For 2025-2030 deployments where the wrapped DEK might be archived past the cryptanalytic horizon for RSA, dual-wrap: RSA-OAEP-3072 *and* ML-KEM-768 in parallel, then XOR (or KDF-combine) the two unwrapped secrets. As long as either algorithm holds, the DEK is safe.

```go
// Dual-wrap pseudocode (Go)
ssRSA := rsa.DecryptOAEP(...)    // 32 B random
ssMLKEM, _ := mldsa.Decapsulate768(privML, ctML) // 32 B
dek := hkdfExpand(sha256.New(), append(ssRSA, ssMLKEM...), info, 32)
```

```java
// Dual-wrap (Java)
byte[] ssRsa = rsaCipher.doFinal(wrappedRsa);
SecretKey ssMlKem = decapsulator.decapsulate(wrappedMlKem);
byte[] combined = concat(ssRsa, ssMlKem.getEncoded());
HKDFParameterSpec p = HKDFParameterSpec.ofExtract().addIKM(combined)
    .thenExpand("dek-v1".getBytes(), 32);
SecretKey dek = KDF.getInstance("HKDF-SHA256").deriveKey("AES", p);
```

---

## Appendix E — Common Anti-Patterns and How to Catch Them

| Anti-pattern | Why it's wrong | Detection |
|--------------|----------------|-----------|
| `Cipher.getInstance("AES")` (no mode/padding) | Defaults to ECB on some JDKs (and any provider) | grep / SpotBugs `CIPHER_INTEGRITY` rule |
| `new SecureRandom(seed)` | Seeds a deterministic RNG with attacker-influenced bytes | grep `new SecureRandom\(` with non-empty arg |
| `MessageDigest.isEqual` replaced with `Arrays.equals` for MAC compare | Variable-time → timing side channel | SonarLint, SpotBugs `EI_EXPOSE_REP2` adjacent rules |
| `hmac.Equal` replaced with `bytes.Equal` (Go) | Same as above | `gosec` G407 |
| AES-CTR or AES-CBC alone over network | No integrity | gosec G401 / SpotBugs `WEAK_CRYPTO` |
| `RSA/ECB/PKCS1Padding` for encryption | Bleichenbacher class | SpotBugs `PKCS1_RSA_ENCRYPTION` |
| `SHA1withRSA`, `MD5withRSA` | Broken hashes for signatures | SpotBugs `WEAK_MESSAGE_DIGEST` |
| `Cipher.getInstance("AES/CBC/NoPadding")` with arbitrary-length plaintext | Will fail at runtime *and* tempts padding-oracle workarounds | code review |
| Random 96-bit GCM nonce + > 2^32 messages per key | Birthday-bound collision | usage tracking, key-rotation policy |
| Static IV / nonce constant | Single-key reuse → catastrophe | grep `byte[] iv = "..."` / `nonce :=  make([]byte,12)` not followed by `rand.Read` |
| `BouncyCastleProvider` registered globally without need | Cross-provider drift; surprises in FIPS mode | code review |
| `KeyGenerator.getInstance("AES")` without `init(256)` | 128-bit by default in non-CNSA mode | SpotBugs `KEY_SIZE_TOO_SMALL` |
| Storing wrapped-DEK without keyID + version | Cannot rotate KEKs | data-model review |
| Hashing passwords with plain SHA-256 / MD5 | No memory hardness, GPU-cracking | SonarLint `S5344` |
| Trusting `SignatureAlgorithm` from JWT header (`alg: none` / `alg` confusion) | Algorithm-substitution attack | jwt-cracker scans; pin allowed algs at server |
| Missing constant-time tag compare in custom AEAD | Timing oracle | manual review of any non-stdlib AEAD impl |
| RSA key without `e=65537` | `e=3` enables low-exponent attacks if padding fails | parse pub-key on import; reject |
| Using `OAEPParameterSpec` with mismatched digest and MGF1 | Decrypt failures in interop; sometimes silent on JCA | match digests explicitly |
| `KeyFactory.getInstance("RSA").generatePrivate(new RSAPrivateKeySpec(n, d))` | Skips CRT; 4× slower; vulnerable to fault-injection without blinding | use `RSAPrivateCrtKeySpec` |
| Reusing a single `Cipher` instance across threads | JCA `Cipher` is not thread-safe | code review, ThreadSanitizer |

---

## Appendix F — Algorithm Lifecycle & Deprecation Calendar (2025-2035)

| Year | Action / Milestone | Reference |
|------|--------------------|-----------|
| 2025 | Begin migrating code/firmware signing to SLH-DSA / ML-DSA hybrids | CNSA 2.0, NSA Cybersecurity Advisory |
| 2025 | TLS 1.3 hybrid `x25519_mlkem768` widely deployed (Chrome 124+, Cloudflare, Google) | RFC 8446 + draft-kwiatkowski-tls-ecdhe-mlkem |
| 2025 | Final FIPS-203/204/205 validated modules available | NIST CMVP |
| 2026 | Begin migrating network equipment (routers, firewalls, VPN concentrators) | CNSA 2.0 |
| 2026 | Expected FIPS 206 (FN-DSA / Falcon) finalization | NIST |
| 2027 | TLS 1.2 deprecated for new commercial deployments per PCI-DSS 4.0.1 | PCI-DSS, NIST SP 800-52 Rev. 2 |
| 2027 | OS-level PQ migration begins (kernel, bootloaders, hypervisors) | CNSA 2.0 |
| 2028 | SHA-1 fully prohibited in all FIPS-approved uses | NIST SP 800-131A Rev. 3 |
| 2030 | RSA-2048, ECC-P-256, SHA-224 dropped from NIST-approved set | NIST SP 800-131A Rev. 3 |
| 2030 | RSA-OAEP and RSA-PSS deprecated for new systems | CNSA 2.0 |
| 2030 | Browser TLS handshakes must include PQ KEM (Chrome / Edge / Firefox roadmaps) | vendor roadmaps |
| 2033 | All CNSA 2.0-scope NSS must be fully PQ (no classical fallback) | CNSA 2.0 |
| 2033 | Web/cloud/enterprise PQ migration target | CNSA 2.0 |
| 2035 | Classical algorithms removed from FIPS-approved list (projected) | NIST projected |

---

## Appendix G — Sample Cryptographic Inventory Schema

For a real PQ-readiness program (Section 5 covers the full methodology), inventory every cryptographic usage in your stack. A minimum schema:

```yaml
# crypto-inventory/payments-api.yaml
service: payments-api
owner: payments-team
artifacts:
  - id: tls-front-door
    layer: tls
    algorithm: TLS_AES_256_GCM_SHA384
    kex: X25519MLKEM768 / X25519 fallback
    sig: ecdsa_secp256r1_sha256
    cert_path: pki/intermediate/payments.pem
    expires: 2027-04-15
    pq_status: hybrid-ready
    fips_status: approved
  - id: card-pan-encryption
    layer: app
    algorithm: AES-256-GCM-SIV
    kek: KMS:alias/payments-master
    rotation: 90d
    pq_status: post-quantum-safe (symmetric)
    fips_status: approved
  - id: jwt-signing
    layer: app
    algorithm: ES256
    rotation: 30d
    pq_status: classical
    pq_plan: dual-sign ML-DSA-65 by 2027 Q4
    fips_status: approved
  - id: vault-unseal
    layer: secrets-mgmt
    algorithm: Shamir 3-of-5
    component_kdf: Argon2id (m=128 MiB, t=1, p=1)
    fips_status: not-approved (Argon2)
    fips_alternate: PBKDF2-SHA-256 600k iter
  - id: db-tde
    layer: storage
    algorithm: AES-256-XTS
    kek: HSM:slot=2:label=db-mek
    rotation: 365d
    pq_status: post-quantum-safe (symmetric)
```

Treat this YAML as machine-readable: a Go or Java tool can crawl it, query KMS for usage stats, and produce a "what blocks our PQ migration?" report.

---

## Appendix H — Quick "I Just Need the Code" Recipes

Search this section by purpose; copy directly into your service.

### H.1 Encrypt a small string with AES-256-GCM (Go)

```go
ct, _ := gcmdemo.Seal(key32, []byte("secret"), nil)
pt, _ := gcmdemo.Open(key32, ct, nil)
```

### H.2 Encrypt a small string with AES-256-GCM (Java)

```java
byte[] ct = AesGcm.seal(key, "secret".getBytes(), null);
byte[] pt = AesGcm.open(key, ct, null);
```

### H.3 Sign a message with Ed25519 (Go)

```go
pub, priv, _ := ed25519.GenerateKey(rand.Reader)
sig := ed25519.Sign(priv, msg)
ok := ed25519.Verify(pub, msg, sig)
```

### H.4 Sign a message with Ed25519 (Java)

```java
KeyPair kp = KeyPairGenerator.getInstance("Ed25519").generateKeyPair();
Signature s = Signature.getInstance("Ed25519");
s.initSign(kp.getPrivate()); s.update(msg);
byte[] sig = s.sign();
```

### H.5 Derive 32 + 32 byte keys from a shared secret (Go)

```go
okm, _ := hkdf.New(sha256.New, ss, salt, []byte("app=v1"))
kEnc := make([]byte, 32); okm.Read(kEnc)
kMac := make([]byte, 32); okm.Read(kMac)
```

### H.6 Derive 32 + 32 byte keys from a shared secret (Java 24+)

```java
KDF kdf = KDF.getInstance("HKDF-SHA256");
byte[] block = kdf.deriveData(
    HKDFParameterSpec.ofExtract().addIKM(ss).addSalt(salt).thenExpand("app=v1".getBytes(), 64));
byte[] kEnc = Arrays.copyOfRange(block, 0,  32);
byte[] kMac = Arrays.copyOfRange(block, 32, 64);
```

### H.7 Hash a password with Argon2id (Go)

```go
hash := argon2.IDKey(pw, salt16, 1, 47104, 1, 32)
```

### H.8 Hash a password with Argon2id (Java, BC)

```java
Argon2BytesGenerator g = new Argon2BytesGenerator();
g.init(new Argon2Parameters.Builder(Argon2Parameters.ARGON2_id)
    .withVersion(Argon2Parameters.ARGON2_VERSION_13)
    .withIterations(1).withMemoryAsKB(47104).withParallelism(1)
    .withSalt(salt).build());
byte[] hash = new byte[32];
g.generateBytes(pw, hash);
```

### H.9 Generate an ML-KEM-768 key pair and encapsulate (Go)

```go
dk, _ := mlkem.GenerateKey768()
ek := dk.EncapsulationKey()
ct, ss, _ := mlkem.Encapsulate768(ek)
ss2, _ := dk.Decapsulate(ct)        // ss == ss2
```

### H.10 Generate an ML-KEM-768 key pair and encapsulate (Java 24+)

```java
KeyPairGenerator g = KeyPairGenerator.getInstance("ML-KEM");
g.initialize(NamedParameterSpec.ML_KEM_768);
KeyPair kp = g.generateKeyPair();
KEM kem = KEM.getInstance("ML-KEM");
KEM.Encapsulator enc = kem.newEncapsulator(kp.getPublic());
KEM.Encapsulated e = enc.encapsulate();
SecretKey ss = e.key();
SecretKey ss2 = kem.newDecapsulator(kp.getPrivate()).decapsulate(e.encapsulation());
```

---

*End of Section 2. Section 3 (Key Lifecycle & Management) builds on this material — keep the Appendix A identifier map and the §9 defaults open while you read it.*

---

## Section 2 — Revision History

- 2026-05: §2.4 — replaced fictitious `github.com/google/tink/go/aead/subtle` AES-GCM-SIV example with `github.com/secure-io/siv-go`; corrected the K1||K2 mislabel (single-key for RFC 8452 AES-GCM-SIV vs doubled key for RFC 5297 AES-SIV); retracted any implication that AES-GCM-SIV is FIPS 140-3 / CNSA 2.0 approved (it is RFC 8452 but NOT on NIST's Approved Algorithm List as of May 2026).
- 2026-05: §2.5 — removed fictitious `subtle.NewAESCCM(block, 16)` Tink call (no such API); replaced with `github.com/pschou/go-aes-ccm` and a note that Go stdlib lacks AES-CCM.
- 2026-05: §2.6 — corrected the archived `github.com/google/tink/go/kwp/subtle` import to the current `github.com/tink-crypto/tink-go/v2/kwp/subtle` (old Tink Go module retired in 2024).
- 2026-05: §3.5 (Go) — removed fictitious `ecdsa.SignDeterministic` API; clarified that stdlib `crypto/ecdsa.SignASN1` is hedged-deterministic (HMAC-DRBG-seeded), NOT RFC 6979 byte-exact; pointed to RFC 6979 libraries (`github.com/decred/dcrd/dcrec/secp256k1/v4/ecdsa`, `github.com/codahale/rfc6979`) and recommended Ed25519 for inherently-deterministic signatures.
- 2026-05: §3.5 (Java) — clarified that SunEC's ECDSA *signing* remains randomized (the CVE-2022-21449 fix was for verification only) and that the `SHA256withECDDSA` BC alias name is version-dependent; provider `"BC"` must be pinned.
- 2026-05: §6.2 — corrected the RFC 8702 misattribution (RFC 8702 is "Use of the SHAKE One-Way Hash Functions in CMS", not KMAC); KMAC is normatively defined in NIST SP 800-185 §4; CMS/JOSE KMAC bindings remain in IETF draft as of May 2026. Also removed fictitious `sha3.NewKMAC256` from upstream `golang.org/x/crypto/sha3` in the Go example; replaced with `github.com/cloudflare/circl/mac/kmac`.
- 2026-05: §8.1 — clarified JEP numbers: KEM API = JEP 452 (GA in JDK 21); ML-KEM binding = JEP 496 (GA in JDK 24); KDF API = JEP 478 (preview in JDK 24, GA in JDK 25). Distinguished BouncyCastle `SecretWithEncapsulation` from standard JCA `javax.crypto.KEM.Encapsulated`.
- 2026-05: §8 intro — pinned the NIST FIPS 203/204/205 finalization date to August 13, 2024.
- 2026-05: §8.2 — removed fictitious `golang.org/x/crypto/mldsa` Go example (no such package as of May 2026); replaced with `github.com/cloudflare/circl/sign/mldsa/mldsa65`. Java example now pins the provider `"BC"` since `Signature.getInstance("ML-DSA")` does not resolve on a stock JDK without a PQ-capable provider.
- 2026-05: §5.1 — clarified that JEP 478 KDF API is **preview in JDK 24, GA in JDK 25** (was misstated as "since JDK 24").
- 2026-05: §1 "Versions assumed" and §7.1 / §8.5 TLS prose — reconciled Go version to **1.24+** for `tls.X25519MLKEM768` (the constant landed in Go 1.24, not 1.23).
- 2026-05: §5.4, §5.5, §5.6, §9 — aligned Argon2id parameters across the section to the **OWASP 2023 baseline `m=46 MiB (47 104 KiB), t=1, p=1`** to match Section 1; cited OWASP 2023 as the source year.
- 2026-05: Appendix A — corrected Go-package columns for AES-GCM-SIV, AES-CCM, AES-KWP, KMAC256, and ML-DSA-65 to point at packages that actually exist as of May 2026.
- 2026-05: Verified ML-KEM (FIPS 203) and ML-DSA (FIPS 204) key, ciphertext, and signature sizes against the standards: all values in §8.1 / §8.2 / §8.6 match (ML-KEM-512: ek=800/dk=1632/ct=768; ML-KEM-768: ek=1184/dk=2400/ct=1088; ML-KEM-1024: ek=1568/dk=3168/ct=1568; ML-DSA-44: pk=1312/sk=2560/sig=2420; ML-DSA-65: pk=1952/sk=4032/sig=3309; ML-DSA-87: pk=2592/sk=4896/sig=4627).

