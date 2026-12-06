# Section 1 — Foundational Cryptography

> **Audience:** Backend, platform, security, and infrastructure engineers who must *build* and *operate* cryptographic systems, not just consume them.
> **Stance:** Research-grade depth, implementation-first. Every primitive is presented with theory, threat model, vulnerable code, fixed code, and operational guidance.
> **Languages:** Mandatory parallel implementations in **Go** (`crypto/*`, `golang.org/x/crypto/*`) and **Java** (JCA/JCE, BouncyCastle).
> **Standards anchored:** RFC 5116 (AEAD), RFC 5869 (HKDF), RFC 8439 (ChaCha20-Poly1305), RFC 8032 (EdDSA), NIST SP 800-38D (GCM), SP 800-108 (KDF), SP 800-90A (DRBG), FIPS 140-3, FIPS 203/204/205 (PQC).

---

## Table of Contents

1. [Why Cryptography Exists](#1-why-cryptography-exists)
2. [Symmetric Cryptography](#2-symmetric-cryptography)
3. [Asymmetric Cryptography](#3-asymmetric-cryptography)
4. [Hybrid Encryption (KEM/DEM, Envelope)](#4-hybrid-encryption-kemdem-envelope)
5. [Cryptographic Hashing](#5-cryptographic-hashing)
6. [MAC and HMAC](#6-mac-and-hmac)
7. [Digital Signatures](#7-digital-signatures)
8. [AEAD Modes — Deep Dive](#8-aead-modes--deep-dive)
9. [Entropy and Randomness](#9-entropy-and-randomness)
10. [Perfect Forward Secrecy](#10-perfect-forward-secrecy)
11. [Post-Quantum Cryptography](#11-post-quantum-cryptography)
12. [Cryptographic Agility](#12-cryptographic-agility)
13. [Deterministic vs Randomized Encryption](#13-deterministic-vs-randomized-encryption)
14. [Replay Protection](#14-replay-protection)
15. [Nonce and IV Management](#15-nonce-and-iv-management)
16. [Padding Attacks](#16-padding-attacks)
17. [Side-Channel Attacks](#17-side-channel-attacks)
18. [Fault Injection](#18-fault-injection)
19. [Secure Key Derivation](#19-secure-key-derivation)
20. [Key Takeaways](#20-key-takeaways)

---

## 1. Why Cryptography Exists

### 1.1 The Engineering Goal

Cryptography is the only discipline in software that lets you make **provable** statements about untrusted environments. Networks lie. Disks fail and leak. Compute is rented. The host OS may be compromised. Cryptography produces *small* trusted artifacts (keys, ciphertexts, signatures) whose properties hold even when the surrounding system is hostile — *provided* you wield it correctly. Misuse silently downgrades these guarantees to zero.

### 1.2 The Classic Triad: CIA

| Property | Definition | Primary Tool | Failure Mode |
|---|---|---|---|
| **Confidentiality** | Adversary learns no information about plaintext beyond its length | Symmetric/asymmetric encryption | Disclosure (data breach) |
| **Integrity** | Modifications to data are detected | MAC, AEAD, signature | Silent corruption, malleability |
| **Availability** | Service remains usable | Replication, DoS protection (not strictly crypto) | Denial-of-service |

CIA alone is **insufficient** for modern distributed systems. Engineering reality demands four more properties:

| Extended Property | What it Buys You | Primary Tool |
|---|---|---|
| **Authenticity** | Data originated from claimed source | MAC (shared key), Signature (public key) |
| **Non-repudiation** | Origin cannot later deny producing the data | Digital signature (asymmetric; MAC does **not** provide this) |
| **Forward Secrecy** | Compromise of long-term keys does not decrypt past sessions | Ephemeral key agreement (ECDHE, X25519) |
| **Post-compromise Security** | Recovery after compromise once the adversary loses access | Double Ratchet (Signal), key rotation |

> **Engineering rule:** If you cannot name which of these seven properties your code provides — and which it does *not* — you have a vulnerability, not a system.

### 1.3 Threat Models

A threat model is a contract: it names the adversary, the adversary's capabilities, and the security goal. Cryptographic schemes are proven secure *against specific models*. Deploying a scheme outside its model is a misuse.

```mermaid
graph TD
    A[Threat Model] --> B[Adversary Capabilities]
    A --> C[Security Goal]
    A --> D[Assumptions]
    B --> B1[Ciphertext only / COA]
    B --> B2[Known plaintext / KPA]
    B --> B3[Chosen plaintext / CPA]
    B --> B4[Chosen ciphertext / CCA1, CCA2]
    B --> B5[Adaptive chosen ciphertext]
    C --> C1[IND-CPA indistinguishability]
    C --> C2[IND-CCA2]
    C --> C3[INT-CTXT ciphertext integrity]
    C --> C4[AE / AEAD = IND-CPA + INT-CTXT]
    D --> D1[Hardness DLP / ECDLP / LWE]
    D --> D2[Random oracle / standard model]
    D --> D3[Constant-time execution]
    D --> D4[Trusted RNG]
```

The hierarchy of adversaries — ordered from weakest to strongest:

1. **COA (Ciphertext-Only Attacker):** Sees ciphertexts only. Any modern cipher must resist this trivially.
2. **KPA (Known-Plaintext):** Sees `(p, c)` pairs.
3. **CPA (Chosen-Plaintext):** Can request encryption of arbitrary plaintexts (e.g., reflected user input).
4. **CCA1 (Lunchtime):** Can request decryptions before the challenge.
5. **CCA2 (Adaptive Chosen-Ciphertext):** Can request decryption of any ciphertext except the challenge, before *and after* receiving it. This is the **practical** model for any system that returns *anything* on decryption failure — a status code, a latency difference, a log line. Padding oracles, Bleichenbacher, Lucky 13, and DROWN are all CCA2 attacks against systems whose designers thought they were facing only CPA.

> **Modern default:** Design every protocol to be **AE/AEAD-secure under CCA2**. Anything less leaks under adversarial use.

### 1.4 Real-World Threat Modeling: STRIDE Mapped to Crypto Primitives

| STRIDE | Crypto Countermeasure |
|---|---|
| **S**poofing | Mutual TLS, signatures, MAC |
| **T**ampering | AEAD, MAC, signature |
| **R**epudiation | Digital signature with non-repudiation policy + timestamping |
| **I**nfo Disclosure | Encryption (TLS, disk, field-level), forward secrecy |
| **D**enial of Service | Rate limit *before* expensive crypto (e.g., signature verify), cookie/puzzle |
| **E**levation of Privilege | Auth tokens (JWT with proper alg pinning), capability tokens (Macaroons) |

### 1.5 What Cryptography Will *Not* Do For You

- It will not fix a vulnerable application protocol layered on top of it.
- It will not save you from an insider who legitimately holds the key.
- It will not detect that the *legitimate* sender was coerced.
- It will not make a side channel disappear; only careful implementation will.
- It will not survive a broken RNG. A predictable nonce or key destroys every guarantee above.

---

## 2. Symmetric Cryptography

### 2.1 Block vs Stream

| Aspect | Block Cipher | Stream Cipher |
|---|---|---|
| Primitive | Pseudorandom Permutation (PRP) on fixed n-bit block | Pseudorandom keystream XORed with plaintext |
| Examples | AES (128-bit block), Camellia, ARIA | ChaCha20, Salsa20 (XSalsa20 with 192-bit nonce) |
| State | None inherent | Counter + nonce + key |
| Granularity | Multiple of block size (needs padding for CBC / ECB) | Byte-granular |
| Hardware | AES-NI on x86, ARMv8 Crypto Extensions | ChaCha20 fast on plain SIMD; constant-time everywhere |
| Default | AES-GCM in CTR mode, effectively a stream cipher with MAC | ChaCha20-Poly1305 (RFC 8439) |

```mermaid
graph LR
    subgraph "Block Cipher Mode (CTR)"
        K1[Key] --> E1[AES_E]
        N1[Nonce||Counter 0] --> E1
        E1 --> X1[XOR]
        P1[Plaintext block 0] --> X1
        X1 --> C1[Ciphertext block 0]
    end
```

### 2.2 Modes of Operation — Engineering Comparison

| Mode | Type | IV Requirement | Parallel Enc | Parallel Dec | Provides Integrity | Status |
|---|---|---|---|---|---|---|
| **ECB** | Confidentiality only | None | Yes | Yes | **No** | **Forbidden** for messages > 1 block |
| **CBC** | Confidentiality | Unique + unpredictable | No | Yes | No (needs HMAC) | Legacy; padding oracle risk |
| **CFB** | Confidentiality | Unique | No | Yes | No | Legacy |
| **OFB** | Stream-like | Unique | No | No | No | Rare |
| **CTR** | Stream-like | Unique (any) | Yes | Yes | No | Building block for GCM |
| **GCM** | AEAD | **Unique** 96-bit nonce | Yes | Yes | Yes (Poly over GF(2^128)) | Default for TLS, IPsec |
| **CCM** | AEAD | Unique | No | No | Yes | TLS in constrained devices, Bluetooth |
| **GCM-SIV** | Nonce-misuse-resistant AEAD | Nonce reuse degrades, doesn't break | Yes | Yes | Yes | RFC 8452 — pick when nonce uniqueness is hard |
| **ChaCha20-Poly1305** | AEAD | Unique 96-bit | Yes (Poly1305 serial but fast) | Yes | Yes | RFC 8439 — default when no AES-NI |
| **XChaCha20-Poly1305** | AEAD | Unique 192-bit (random safe) | Yes | Yes | Yes | Pick when you want random nonces without birthday risk |
| **AES-OCB3** | AEAD | Unique | Yes | Yes | Yes | RFC 7253; patent-clear since 2021 |

### 2.3 ECB — The Mode That Must Never Be Used

ECB encrypts each block independently with the same key. Equal plaintext blocks produce equal ciphertext blocks — the infamous **ECB penguin** image.

```mermaid
graph LR
    P0[P0] --> E0[E_K] --> C0[C0]
    P1[P1] --> E1[E_K] --> C1[C1]
    P2[P0] --> E2[E_K] --> C2[C0]
    style C0 fill:#fdd
    style C2 fill:#fdd
```

The repeating ciphertext block is the leak.

#### Wrong way — ECB (Go)

```go
// WRONG: AES-ECB. Never ship this.
package main

import (
    "crypto/aes"
    "fmt"
)

func encryptECB(key, plaintext []byte) []byte {
    block, _ := aes.NewCipher(key)
    bs := block.BlockSize()
    if len(plaintext)%bs != 0 {
        panic("plaintext must be padded — but even with padding, ECB is broken")
    }
    out := make([]byte, len(plaintext))
    for i := 0; i < len(plaintext); i += bs {
        block.Encrypt(out[i:i+bs], plaintext[i:i+bs])
    }
    return out
}

func main() {
    key := make([]byte, 16) // zero key for illustration
    pt := []byte("YELLOW SUBMARINEYELLOW SUBMARINE")
    fmt.Printf("%x\n", encryptECB(key, pt))
    // Two identical 16-byte blocks => two identical 16-byte ciphertext blocks
}
```

#### Wrong way — ECB (Java)

```java
// WRONG: AES/ECB/PKCS5Padding. Never ship this.
import javax.crypto.Cipher;
import javax.crypto.spec.SecretKeySpec;
import java.util.HexFormat;

public class EcbWrong {
    public static void main(String[] args) throws Exception {
        byte[] key = new byte[16];
        SecretKeySpec sk = new SecretKeySpec(key, "AES");
        Cipher c = Cipher.getInstance("AES/ECB/PKCS5Padding"); // <-- broken
        c.init(Cipher.ENCRYPT_MODE, sk);
        byte[] ct = c.doFinal("YELLOW SUBMARINEYELLOW SUBMARINE".getBytes());
        System.out.println(HexFormat.of().formatHex(ct));
    }
}
```

#### Right way — AES-GCM (Go)

```go
package main

import (
    "crypto/aes"
    "crypto/cipher"
    "crypto/rand"
    "fmt"
)

// Encrypt returns nonce||ciphertext||tag.
func Encrypt(key, plaintext, aad []byte) ([]byte, error) {
    block, err := aes.NewCipher(key)
    if err != nil {
        return nil, err
    }
    gcm, err := cipher.NewGCM(block) // 96-bit nonce, 128-bit tag
    if err != nil {
        return nil, err
    }
    nonce := make([]byte, gcm.NonceSize())
    if _, err := rand.Read(nonce); err != nil {
        return nil, err
    }
    ct := gcm.Seal(nil, nonce, plaintext, aad)
    return append(nonce, ct...), nil
}

func Decrypt(key, blob, aad []byte) ([]byte, error) {
    block, err := aes.NewCipher(key)
    if err != nil {
        return nil, err
    }
    gcm, err := cipher.NewGCM(block)
    if err != nil {
        return nil, err
    }
    if len(blob) < gcm.NonceSize() {
        return nil, fmt.Errorf("ciphertext too short")
    }
    nonce, ct := blob[:gcm.NonceSize()], blob[gcm.NonceSize():]
    return gcm.Open(nil, nonce, ct, aad)
}
```

#### Right way — AES-GCM (Java, JDK 17+)

```java
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.security.SecureRandom;

public class AesGcm {
    private static final int NONCE_LEN = 12;
    private static final int TAG_BITS  = 128;
    private static final SecureRandom RNG = new SecureRandom();

    public static byte[] encrypt(byte[] key, byte[] plaintext, byte[] aad) throws Exception {
        byte[] nonce = new byte[NONCE_LEN];
        RNG.nextBytes(nonce);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(key, "AES"),
                new GCMParameterSpec(TAG_BITS, nonce));
        if (aad != null) c.updateAAD(aad);
        byte[] ct = c.doFinal(plaintext);
        return ByteBuffer.allocate(nonce.length + ct.length).put(nonce).put(ct).array();
    }

    public static byte[] decrypt(byte[] key, byte[] blob, byte[] aad) throws Exception {
        ByteBuffer bb = ByteBuffer.wrap(blob);
        byte[] nonce = new byte[NONCE_LEN]; bb.get(nonce);
        byte[] ct = new byte[bb.remaining()]; bb.get(ct);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"),
                new GCMParameterSpec(TAG_BITS, nonce));
        if (aad != null) c.updateAAD(aad);
        return c.doFinal(ct); // throws AEADBadTagException on tamper
    }
}
```

> **Operational rules for symmetric:**
> - Default to **AEAD**, never raw modes.
> - Default to **AES-128-GCM** or **ChaCha20-Poly1305**. Use **AES-256-GCM** when policy or PQ-margin requires.
> - Never roll your own MAC over CTR/CBC. Use a vetted AEAD library.
> - Cap a single key's lifetime by both *time* and *ciphertext volume* (see §15 birthday bound).

### 2.4 Padding-Oracle Attack (Preview — full §16)

Any CBC implementation that returns distinct error states (or distinct timing) for "bad padding" vs "bad MAC" allows an attacker to decrypt arbitrary ciphertext at ~128 queries per byte. This is the structural reason **CBC + HMAC** in *Encrypt-then-MAC* is the only safe construction, and even then constant-time MAC validation is mandatory.

---

## 3. Asymmetric Cryptography

### 3.1 Why Asymmetric Exists

Symmetric primitives are 100×–1000× faster than asymmetric, but they require a pre-shared key. Asymmetric crypto solves two impossible-with-symmetric problems:

1. **Key establishment without a shared secret** (Diffie-Hellman, ECDH, KEMs).
2. **Public verifiability of origin** (signatures: anyone with the public key can verify).

In practice, asymmetric crypto sets up symmetric keys; symmetric crypto encrypts data. This is the **hybrid model** (§4).

### 3.2 RSA — Engineering View

| Property | Detail |
|---|---|
| Hardness | Integer factorisation; equivalent to RSA problem |
| Public key | `(n, e)` typically `e = 65537` |
| Private key | `(n, d)` plus CRT params `(p, q, dP, dQ, qInv)` for fast decryption |
| Minimum modulus (2026) | 3072-bit (NIST 800-57 r5). 2048-bit only for legacy migration. |
| Operations | Encryption (slow), Decryption (slow), Sign (slow), Verify (fast — small `e`) |
| Pitfalls | Padding choice is everything: PKCS#1 v1.5 (signatures only, never encryption), OAEP (encryption), PSS (signatures) |

#### Forbidden / Discouraged RSA Patterns

- **Textbook RSA** (no padding): malleable, deterministic — instantly broken.
- **PKCS#1 v1.5 encryption**: Bleichenbacher 1998 + ROBOT 2017; do not use for new code.
- **Same key for encryption and signing**: separate keys, separate certificates.
- **Small private exponent `d`**: Wiener attack when `d < n^0.25 / 3`.
- **Common modulus**: never share `n` across users.

#### RSA-OAEP encryption (Go)

```go
package rsautil

import (
    "crypto/rand"
    "crypto/rsa"
    "crypto/sha256"
)

func EncryptOAEP(pub *rsa.PublicKey, msg, label []byte) ([]byte, error) {
    return rsa.EncryptOAEP(sha256.New(), rand.Reader, pub, msg, label)
}

func DecryptOAEP(priv *rsa.PrivateKey, ct, label []byte) ([]byte, error) {
    return rsa.DecryptOAEP(sha256.New(), rand.Reader, priv, ct, label)
}
```

#### RSA-OAEP encryption (Java)

```java
import javax.crypto.Cipher;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;
import java.security.*;
import java.security.spec.MGF1ParameterSpec;

public class RsaOaep {
    public static byte[] encrypt(PublicKey pub, byte[] msg, byte[] label) throws Exception {
        Cipher c = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        OAEPParameterSpec spec = new OAEPParameterSpec(
                "SHA-256", "MGF1", MGF1ParameterSpec.SHA256,
                new PSource.PSpecified(label == null ? new byte[0] : label));
        c.init(Cipher.ENCRYPT_MODE, pub, spec);
        return c.doFinal(msg);
    }

    public static byte[] decrypt(PrivateKey priv, byte[] ct, byte[] label) throws Exception {
        Cipher c = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        OAEPParameterSpec spec = new OAEPParameterSpec(
                "SHA-256", "MGF1", MGF1ParameterSpec.SHA256,
                new PSource.PSpecified(label == null ? new byte[0] : label));
        c.init(Cipher.DECRYPT_MODE, priv, spec);
        return c.doFinal(ct);
    }
}
```

> **Note on Java cipher transformation strings:** `"RSA/ECB/OAEP..."` — the `ECB` here is a misnomer baked into the JCA: it just means "no chaining mode" (RSA encrypts a single block). It is not real ECB. Java code reviewers see this and flinch; flag it explicitly in comments.

### 3.3 Diffie-Hellman and ECDH

Diffie-Hellman lets two parties derive a shared secret over a public channel without prior key exchange. ECDH uses elliptic curves to do this with shorter keys and faster operations.

```mermaid
sequenceDiagram
    autonumber
    participant A as Alice
    participant B as Bob
    A->>A: a <- random scalar
    A->>B: A = a·G   (public)
    B->>B: b <- random scalar
    B->>A: B = b·G   (public)
    A->>A: S = a·B = ab·G
    B->>B: S = b·A = ab·G
    Note over A,B: Shared secret S; pass through HKDF before use.
```

#### Curve Choice

| Curve | Use | Notes |
|---|---|---|
| **X25519** | Key agreement | RFC 7748; clamped scalars; constant-time-friendly; default for TLS 1.3 |
| **X448** | Key agreement, higher security margin | RFC 7748 |
| **P-256 (secp256r1)** | Key agreement and signatures | NIST/FIPS-mandated; harder to implement constant-time but JCA/Go stdlib do |
| **P-384 / P-521** | Higher margin variants | Slower; required by some compliance regimes |
| **secp256k1** | Bitcoin/Ethereum signatures | Not in NIST suite; do not use unless required by blockchain |

#### X25519 in Go

```go
package x25519demo

import (
    "crypto/rand"
    "golang.org/x/crypto/curve25519"
)

func GeneratePair() (priv, pub [32]byte, err error) {
    if _, err = rand.Read(priv[:]); err != nil {
        return
    }
    // curve25519.X25519 internally clamps; ScalarBaseMult is deprecated.
    pubSlice, err := curve25519.X25519(priv[:], curve25519.Basepoint)
    if err != nil {
        return
    }
    copy(pub[:], pubSlice)
    return
}

func SharedSecret(myPriv, theirPub [32]byte) ([]byte, error) {
    return curve25519.X25519(myPriv[:], theirPub[:])
}
```

#### ECDH (P-256) in Go (`crypto/ecdh`, Go 1.20+)

```go
package ecdhdemo

import (
    "crypto/ecdh"
    "crypto/rand"
)

func ExchangeP256() error {
    curve := ecdh.P256()
    aPriv, _ := curve.GenerateKey(rand.Reader)
    bPriv, _ := curve.GenerateKey(rand.Reader)
    sA, err := aPriv.ECDH(bPriv.PublicKey())
    if err != nil {
        return err
    }
    sB, err := bPriv.ECDH(aPriv.PublicKey())
    if err != nil {
        return err
    }
    _ = sA; _ = sB // pass through HKDF
    return nil
}
```

#### ECDH (P-256) in Java

```java
import javax.crypto.KeyAgreement;
import java.security.*;
import java.security.spec.ECGenParameterSpec;

public class EcdhP256 {
    public static byte[] derive() throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("EC");
        g.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair a = g.generateKeyPair();
        KeyPair b = g.generateKeyPair();

        KeyAgreement ka = KeyAgreement.getInstance("ECDH");
        ka.init(a.getPrivate());
        ka.doPhase(b.getPublic(), true);
        byte[] shared = ka.generateSecret();
        // NEVER use 'shared' directly as a key; feed it to HKDF.
        return shared;
    }
}
```

#### X25519 in Java (JDK 11+)

```java
import javax.crypto.KeyAgreement;
import java.security.*;
import java.security.spec.NamedParameterSpec;

public class X25519Demo {
    public static byte[] derive() throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("XDH");
        g.initialize(new NamedParameterSpec("X25519"));
        KeyPair a = g.generateKeyPair();
        KeyPair b = g.generateKeyPair();

        KeyAgreement ka = KeyAgreement.getInstance("XDH");
        ka.init(a.getPrivate());
        ka.doPhase(b.getPublic(), true);
        return ka.generateSecret(); // 32 bytes; pass through HKDF
    }
}
```

### 3.4 ECDSA — Engineering Hazards

ECDSA's algebra: `s = k^(-1) · (H(m) + r·d) mod n`. The per-signature random `k` is *fatal* if predictable, reused, or biased.

- **Nonce reuse**: two signatures `(r, s1), (r, s2)` over `m1, m2` with the same `k` give `d` in closed form. PlayStation 3 ECDSA leak (2010) and many Bitcoin wallet thefts.
- **Bias in `k`**: tiny modular bias (e.g., from `k = H(m) mod n`) yields full key recovery via lattice attacks (Minerva, TPM-FAIL 2020).
- **Mitigation**: **RFC 6979 deterministic ECDSA** or hedged-deterministic ECDSA.
- **Better**: **Ed25519** — deterministic by construction (RFC 8032), no nonce risk at all.

We expand the full attack and code in §7.

### 3.5 Performance Snapshot (Apple M3, single core, OpenSSL 3.4, indicative)

| Operation | RSA-3072 | ECDSA P-256 | Ed25519 | X25519 |
|---|---|---|---|---|
| Keygen | ~80 ms | ~0.04 ms | ~0.02 ms | ~0.02 ms |
| Sign | ~3 ms | ~0.05 ms | ~0.03 ms | n/a |
| Verify | ~0.1 ms | ~0.15 ms | ~0.08 ms | n/a |
| ECDH | n/a | ~0.1 ms | n/a | ~0.04 ms |

> **Operational rule:** For new systems prefer Ed25519 + X25519 for signing and key agreement respectively. Use RSA only for interop with systems that demand it.

---

## 4. Hybrid Encryption (KEM/DEM, Envelope)

### 4.1 The Pattern

A **KEM** (Key Encapsulation Mechanism) wraps a fresh symmetric key with the recipient's public key. A **DEM** (Data Encapsulation Mechanism) encrypts the bulk plaintext under that symmetric key with AEAD. The pair (`encapsulated_key || aead_ciphertext`) is the hybrid ciphertext.

```mermaid
graph TD
    M[Plaintext] --> AEAD
    K[Random DEK] --> AEAD
    K --> KEM[KEM.Encap]
    PK[Recipient PK] --> KEM
    KEM --> ENC[Encapsulated key]
    AEAD --> CT[AEAD ciphertext]
    ENC --> OUT[Hybrid Ciphertext]
    CT --> OUT
```

### 4.2 Envelope Encryption in Cloud KMS

The cloud-native variant: the KMS (AWS KMS, GCP KMS, Azure Key Vault, HashiCorp Vault Transit) holds a **KEK** (Key-Encryption-Key). The application generates a random **DEK** (Data-Encryption-Key) per object, encrypts data locally with the DEK, and stores `Encrypt_KMS(KEK, DEK) || AEAD_DEK(data)`. This minimises KMS round-trips and limits blast radius — DEK rotation per object is free.

### 4.3 Go Envelope Example (mock KMS interface)

```go
package envelope

import (
    "crypto/aes"
    "crypto/cipher"
    "crypto/rand"
    "fmt"
)

type KMS interface {
    Wrap(dek []byte) (wrapped []byte, err error)   // KMS.Encrypt
    Unwrap(wrapped []byte) (dek []byte, err error) // KMS.Decrypt
}

type Envelope struct {
    WrappedDEK []byte
    Nonce      []byte
    Ciphertext []byte
}

func Seal(kms KMS, plaintext, aad []byte) (*Envelope, error) {
    dek := make([]byte, 32)
    if _, err := rand.Read(dek); err != nil {
        return nil, err
    }
    block, _ := aes.NewCipher(dek)
    gcm, _ := cipher.NewGCM(block)
    nonce := make([]byte, gcm.NonceSize())
    if _, err := rand.Read(nonce); err != nil {
        return nil, err
    }
    ct := gcm.Seal(nil, nonce, plaintext, aad)
    wrapped, err := kms.Wrap(dek)
    if err != nil {
        return nil, err
    }
    // Zero DEK in memory ASAP
    for i := range dek {
        dek[i] = 0
    }
    return &Envelope{wrapped, nonce, ct}, nil
}

func Open(kms KMS, env *Envelope, aad []byte) ([]byte, error) {
    dek, err := kms.Unwrap(env.WrappedDEK)
    if err != nil {
        return nil, err
    }
    defer func() {
        for i := range dek {
            dek[i] = 0
        }
    }()
    block, err := aes.NewCipher(dek)
    if err != nil {
        return nil, err
    }
    gcm, err := cipher.NewGCM(block)
    if err != nil {
        return nil, err
    }
    if len(env.Nonce) != gcm.NonceSize() {
        return nil, fmt.Errorf("bad nonce length")
    }
    return gcm.Open(nil, env.Nonce, env.Ciphertext, aad)
}
```

### 4.4 Java Envelope Example

```java
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.security.SecureRandom;
import java.util.Arrays;

public class Envelope {
    public interface KMS {
        byte[] wrap(byte[] dek) throws Exception;
        byte[] unwrap(byte[] wrapped) throws Exception;
    }
    public record Sealed(byte[] wrappedDek, byte[] nonce, byte[] ciphertext) {}

    private static final SecureRandom RNG = new SecureRandom();

    public static Sealed seal(KMS kms, byte[] plaintext, byte[] aad) throws Exception {
        SecretKey dek = KeyGenerator.getInstance("AES").generateKey(); // 128 by default
        byte[] dekBytes = dek.getEncoded();
        try {
            byte[] nonce = new byte[12]; RNG.nextBytes(nonce);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(dekBytes, "AES"),
                    new GCMParameterSpec(128, nonce));
            if (aad != null) c.updateAAD(aad);
            byte[] ct = c.doFinal(plaintext);
            byte[] wrapped = kms.wrap(dekBytes);
            return new Sealed(wrapped, nonce, ct);
        } finally {
            Arrays.fill(dekBytes, (byte) 0);
        }
    }

    public static byte[] open(KMS kms, Sealed s, byte[] aad) throws Exception {
        byte[] dek = kms.unwrap(s.wrappedDek);
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(dek, "AES"),
                    new GCMParameterSpec(128, s.nonce));
            if (aad != null) c.updateAAD(aad);
            return c.doFinal(s.ciphertext);
        } finally {
            Arrays.fill(dek, (byte) 0);
        }
    }
}
```

### 4.5 HPKE (RFC 9180)

For *new* designs, use **HPKE** (Hybrid Public Key Encryption) — a single audited construction combining KEM + KDF + AEAD with strong context binding. Algorithms include:

- **KEM:** DHKEM(X25519, HKDF-SHA256), DHKEM(P-256, HKDF-SHA256), ML-KEM-768 (draft hybrid)
- **KDF:** HKDF-SHA256/384/512
- **AEAD:** AES-128/256-GCM, ChaCha20-Poly1305

HPKE is what TLS Encrypted Client Hello (ECH), MLS, and Oblivious HTTP use. Reach for an HPKE library (`github.com/cloudflare/circl/hpke`, BouncyCastle 1.78+) before rolling your own KEM/DEM glue.

---

## 5. Cryptographic Hashing

### 5.1 Security Properties

| Property | Definition | Required Bits (for `n`-bit hash) |
|---|---|---|
| Preimage | Given `h`, find `m` s.t. `H(m) = h` | `2^n` |
| 2nd Preimage | Given `m1`, find `m2 ≠ m1` s.t. `H(m1) = H(m2)` | `2^n` |
| Collision | Find any `m1 ≠ m2` s.t. `H(m1) = H(m2)` | `2^(n/2)` (birthday) |

> **Implication:** SHA-1 (160-bit) gives only 80-bit collision resistance — broken in practice (SHAttered 2017, 2019 chosen-prefix). MD5 is fully broken (seconds on a laptop). **Minimum for new designs: 256-bit output.**

### 5.2 Hash Family Tour

| Family | Output | Internal | Length-Extension? | Performance | Notes |
|---|---|---|---|---|---|
| MD5 | 128 | Merkle-Damgård | Yes | Fast | **Broken** — never use |
| SHA-1 | 160 | Merkle-Damgård | Yes | Fast | **Broken** for collisions; deprecated |
| SHA-256 / SHA-512 | 256 / 512 | Merkle-Damgård | Yes | Hardware accelerated (SHA-NI) | Default choice |
| SHA-512/256 | 256 | Truncated SHA-512 | No | Fast on 64-bit | Length-extension safe; less common |
| SHA-3 (Keccak) | 224–512 | Sponge | No | Slower in software, fast in HW | FIPS 202 |
| SHAKE128/256 | XOF (arbitrary) | Sponge | No | Variable | Useful as KDF / for ML-DSA/KEM |
| BLAKE2b/2s | 256/512 | HAIFA | No | Faster than SHA-2 in software | RFC 7693 |
| BLAKE3 | 256+ | Merkle tree | No | Fastest pure-software hash; parallel | 2020; no FIPS status |

### 5.3 Length-Extension Attack

Merkle-Damgård hashes (MD5, SHA-1, SHA-2 family) are vulnerable: given `H(secret || m)` and `len(secret || m)`, an attacker can compute `H(secret || m || pad || extension)` *without knowing the secret*. This breaks naïve `MAC = H(key || message)` constructions. Flickr's API was bitten in 2009.

**Mitigations:**
- Use HMAC (engineered to defeat this) — see §6.
- Use SHA-3 / BLAKE2/3 / SHA-512/256 — sponge or truncated, not vulnerable.

#### Go: SHA-256, SHA-3, BLAKE2b, BLAKE3

```go
package hashes

import (
    "crypto/sha256"
    "crypto/sha512"

    "golang.org/x/crypto/blake2b"
    "golang.org/x/crypto/sha3"
    "lukechampine.com/blake3"
)

func Sha256(m []byte) [32]byte  { return sha256.Sum256(m) }
func Sha512_256(m []byte) [32]byte { return sha512.Sum512_256(m) } // length-ext safe
func Sha3_256(m []byte) [32]byte { return sha3.Sum256(m) }
func Blake2b256(m []byte) []byte {
    h, _ := blake2b.New256(nil)
    h.Write(m)
    return h.Sum(nil)
}
func Blake3_256(m []byte) []byte {
    h := blake3.New(32, nil)
    h.Write(m)
    return h.Sum(nil)
}
```

#### Java: SHA-256, SHA-3, BLAKE2 (BouncyCastle)

```java
import java.security.MessageDigest;
import java.security.Security;

import org.bouncycastle.jce.provider.BouncyCastleProvider;

public class Hashes {
    static { Security.addProvider(new BouncyCastleProvider()); }

    public static byte[] sha256(byte[] m) throws Exception {
        return MessageDigest.getInstance("SHA-256").digest(m);
    }
    public static byte[] sha512_256(byte[] m) throws Exception {
        return MessageDigest.getInstance("SHA-512/256").digest(m); // length-ext safe
    }
    public static byte[] sha3_256(byte[] m) throws Exception {
        return MessageDigest.getInstance("SHA3-256").digest(m);
    }
    public static byte[] blake2b256(byte[] m) throws Exception {
        return MessageDigest.getInstance("BLAKE2B-256", "BC").digest(m);
    }
}
```

### 5.4 Demonstration: length-extension on naïve `SHA256(secret || m)`

```go
// Pseudo-code: an attacker who controls 'm' and knows |secret|+|m|
// can construct M' = m || pad || extension such that
//     SHA256(secret || M') = SHA256( H_state, extension )
// where H_state is the *publicly observed* hash digest reinterpreted as the
// internal SHA-256 state. Libraries like 'hash-extender' automate this.
// LESSON: never use raw H(secret || msg). Use HMAC.
```

> **Engineering rule:** Stop typing `sha256(key + data)`. Type `hmac_sha256(key, data)`.

---

## 6. MAC and HMAC

### 6.1 What a MAC Buys You

A MAC (Message Authentication Code) takes a key and a message and produces a tag. It provides:

- **Integrity** (the message was not modified)
- **Authenticity** (the message came from someone who holds the key)

A MAC does *not* provide **non-repudiation** — both sender and receiver hold the same key, so either could have produced the tag.

### 6.2 HMAC (RFC 2104, FIPS 198)

HMAC wraps a hash function `H` to make a secure MAC even when `H` is vulnerable to length extension:

```
HMAC(K, m) = H( (K' XOR opad) || H( (K' XOR ipad) || m ) )
```

where `K'` is the key padded/derived to the hash's block size, `ipad = 0x36...`, `opad = 0x5c...`.

#### HMAC-SHA256 (Go)

```go
package macs

import (
    "crypto/hmac"
    "crypto/sha256"
    "crypto/subtle"
)

func Sign(key, msg []byte) []byte {
    m := hmac.New(sha256.New, key)
    m.Write(msg)
    return m.Sum(nil)
}

func Verify(key, msg, tag []byte) bool {
    expected := Sign(key, msg)
    return subtle.ConstantTimeCompare(expected, tag) == 1 // constant-time
}
```

#### HMAC-SHA256 (Java)

```java
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.security.MessageDigest;

public class HmacSha256 {
    public static byte[] sign(byte[] key, byte[] msg) throws Exception {
        Mac m = Mac.getInstance("HmacSHA256");
        m.init(new SecretKeySpec(key, "HmacSHA256"));
        return m.doFinal(msg);
    }
    public static boolean verify(byte[] key, byte[] msg, byte[] tag) throws Exception {
        byte[] expected = sign(key, msg);
        return MessageDigest.isEqual(expected, tag); // constant-time in JDK 6+
    }
}
```

> **Constant-time comparison is mandatory.** `bytes.Equal`, `Arrays.equals`, and `==` on tags all leak timing. Use `crypto/subtle.ConstantTimeCompare` (Go) and `MessageDigest.isEqual` (Java).

### 6.3 GMAC

GMAC is the authentication-only variant of GCM. Useful when you need an integrity tag but no encryption (think network packets where headers must be visible but tamper-evident).

### 6.4 KMAC (NIST SP 800-185)

KMAC is the Keccak-based MAC. Domain-separated, variable-length output. Use it when you've adopted SHA-3 and want a MAC from the same primitive — or for SHAKE-based KDF chains.

### 6.5 Encrypt-then-MAC vs MAC-then-Encrypt vs Encrypt-and-MAC

| Composition | Examples | IND-CCA2? | Notes |
|---|---|---|---|
| **Encrypt-then-MAC** | IPsec ESP, modern designs | Yes (if MAC is SUF-CMA, cipher IND-CPA) | The only safe pattern |
| **MAC-then-Encrypt** | SSL/TLS ≤1.2 (CBC ciphersuites) | No in general; led to Lucky 13 | Avoid |
| **Encrypt-and-MAC** | SSH-2 (some variants) | No in general | Avoid |

**Always Encrypt-then-MAC** — but you should be using AEAD (§8), which gives this to you for free.

---

## 7. Digital Signatures

### 7.1 What Signatures Buy You

Signatures provide **authenticity** *and* **non-repudiation** (only the holder of the private key could have produced the tag). They are the only crypto tool that lets a third party — a judge, an auditor, another service — verify origin.

### 7.2 RSA Signatures: PKCS#1 v1.5 vs PSS

| Aspect | PKCS#1 v1.5 | PSS (RFC 8017 §9.1) |
|---|---|---|
| Year | 1993 | 1998 (RFC 3447) |
| Padding | Deterministic | Randomised |
| Security proof | Heuristic; structural issues | Tight reduction to RSA in random oracle model |
| Real-world breaks | BERserk, MGF confusion, Bleichenbacher e=3 signature forgery (2006, recurring) | None structural |
| Recommendation | Legacy only (e.g., older TLS, CMS) | **Use for all new RSA signatures** |

#### Go — RSA-PSS

```go
package rsasigs

import (
    "crypto"
    "crypto/rand"
    "crypto/rsa"
    "crypto/sha256"
)

func SignPSS(priv *rsa.PrivateKey, msg []byte) ([]byte, error) {
    h := sha256.Sum256(msg)
    return rsa.SignPSS(rand.Reader, priv, crypto.SHA256, h[:],
        &rsa.PSSOptions{SaltLength: rsa.PSSSaltLengthEqualsHash})
}

func VerifyPSS(pub *rsa.PublicKey, msg, sig []byte) error {
    h := sha256.Sum256(msg)
    return rsa.VerifyPSS(pub, crypto.SHA256, h[:], sig,
        &rsa.PSSOptions{SaltLength: rsa.PSSSaltLengthEqualsHash})
}
```

#### Java — RSA-PSS

```java
import java.security.*;
import java.security.spec.MGF1ParameterSpec;
import java.security.spec.PSSParameterSpec;

public class RsaPss {
    public static byte[] sign(PrivateKey priv, byte[] msg) throws Exception {
        Signature s = Signature.getInstance("RSASSA-PSS");
        s.setParameter(new PSSParameterSpec("SHA-256", "MGF1",
                MGF1ParameterSpec.SHA256, 32, 1));
        s.initSign(priv);
        s.update(msg);
        return s.sign();
    }
    public static boolean verify(PublicKey pub, byte[] msg, byte[] sig) throws Exception {
        Signature s = Signature.getInstance("RSASSA-PSS");
        s.setParameter(new PSSParameterSpec("SHA-256", "MGF1",
                MGF1ParameterSpec.SHA256, 32, 1));
        s.initVerify(pub);
        s.update(msg);
        return s.verify(sig);
    }
}
```

### 7.3 ECDSA Nonce Reuse — The Recurring Disaster

#### Attack

Given two signatures over `m1, m2` with the same nonce `k`:

```
s1 = k^-1 (H(m1) + r d)
s2 = k^-1 (H(m2) + r d)
=> k = (H(m1) - H(m2)) / (s1 - s2)
=> d = (s1 k - H(m1)) / r
```

Real incidents:
- **Sony PS3** (2010): static `k` in production firmware exposed master key.
- **Android Bitcoin wallets** (2013): broken `SecureRandom` reused `k`; thousands of BTC stolen.
- **TPM-FAIL** (2020): biased `k` in Intel firmware TPM, full key recovery via lattice analysis.

#### Mitigation

- **RFC 6979** deterministic ECDSA: derive `k = HMAC_DRBG(d || H(m))`. The nonce is a byte-exact function of the private key and the message; no RNG involved at signing time. Many libraries (`github.com/codahale/rfc6979`, BouncyCastle's `org.bouncycastle.crypto.signers.ECDSASigner` with `HMacDSAKCalculator`, Python's `ecdsa.SigningKey.sign_deterministic`) implement this.
- **Hedged signatures** (a.k.a. *XEdDSA-style* or *hedged-deterministic*): `k = HMAC(d, random || H(m))` — deterministic if the RNG returns all zeros (no catastrophic key recovery on a broken RNG) but fresh per signature when the RNG works. Go's `crypto/ecdsa.SignASN1` (Go 1.19+) uses **hedged-deterministic** nonce derivation — concretely a SHA-512–based KDF over `(priv ⊕ entropy, m)` — which is *not* byte-exact with RFC 6979, but provides the same "broken-RNG-survival" property. Do **not** assume two Go releases or two stdlib invocations will produce identical signatures from the same `(key, message)`.
- **Java SunEC ECDSA signing remains randomized** (FIPS 186-5 default `k`). The CVE-2022-21449 fix patched signature *verification* (rejecting `r=0, s=0`), not signing. For deterministic ECDSA in Java, pin the BouncyCastle provider explicitly: `Signature.getInstance("SHA256withECDSA", "BC")` and configure `ECDSASigner` with `HMacDSAKCalculator(new SHA256Digest())`, or use the JCA name `"SHA256WITHCVC-ECDSA"` on BC versions that expose it (verify against your BC version — names have shifted across releases).
- **Ed25519**: deterministic by construction per RFC 8032 — `r = SHA-512(prefix || M)` derived from a per-key prefix and the message. No per-signature randomness at all; no implementation choice involved.

> **Summary table — what your stdlib actually does**
>
> | Library | Signing nonce | RFC 6979 byte-exact? |
> |---|---|---|
> | Go `crypto/ecdsa.SignASN1` (≥1.19) | Hedged-deterministic via SHA-512 KDF | **No** |
> | Go + `github.com/codahale/rfc6979` | RFC 6979 | Yes |
> | Java `Signature.getInstance("SHA256withECDSA")` SunEC | Randomized | n/a |
> | Java `Signature.getInstance("SHA256withECDSA", "BC")` + `HMacDSAKCalculator` | RFC 6979 | Yes |
> | Ed25519 (Go, Java, libsodium) | Deterministic per RFC 8032 | n/a — not ECDSA |

### 7.4 Ed25519 — The Default for New Code

```go
package ed25519demo

import (
    "crypto/ed25519"
    "crypto/rand"
)

func Demo() {
    pub, priv, _ := ed25519.GenerateKey(rand.Reader)
    sig := ed25519.Sign(priv, []byte("hello"))
    if !ed25519.Verify(pub, []byte("hello"), sig) {
        panic("verify failed")
    }
}
```

```java
import java.security.*;

public class Ed25519Demo {
    public static void main(String[] args) throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("Ed25519");
        KeyPair kp = g.generateKeyPair();

        Signature s = Signature.getInstance("Ed25519");
        s.initSign(kp.getPrivate());
        s.update("hello".getBytes());
        byte[] sig = s.sign();

        Signature v = Signature.getInstance("Ed25519");
        v.initVerify(kp.getPublic());
        v.update("hello".getBytes());
        if (!v.verify(sig)) throw new IllegalStateException("verify failed");
    }
}
```

### 7.5 CVE-2022-21449 — "Psychic Signatures" in Java

JDK **15.0.0 through 17.0.2 and 18.0.0** (i.e., the SunEC code path that landed in JDK 15 when EC was rewritten from C to Java, fixed in 17.0.3 / 18.0.1 — Oracle CPU April 2022) accepted ECDSA signatures with `(r=0, s=0)` as valid against any message and any public key. JDK 7, 8, 11 LTS used a different code path and were not affected. The bug was a missing rejection of zero scalars after the parser stage — `if (r.signum() == 0 || s.signum() == 0) return false` was simply absent in the new Java implementation. Lesson: ECDSA verifiers must reject `r=0`, `s=0`, and values `≥ n`. **Always patch the JVM (17.0.3+/18.0.1+ at minimum for affected ranges); never trust the platform implicitly.**

### 7.6 Signature Algorithm Comparison Table

| Algorithm | Public Key | Signature | Speed (sign / verify) | Determinism | Status (2026) |
|---|---|---|---|---|---|
| RSA-PSS-3072 | 384 B | 384 B | Slow / Fast | Randomised | OK; legacy preference |
| RSA-PKCS#1 v1.5 | 384 B | 384 B | Slow / Fast | Deterministic | Verify-only for legacy |
| ECDSA P-256 | 64 B | 64–72 B | Fast / Fast | Deterministic (RFC 6979) | OK |
| Ed25519 | 32 B | 64 B | Very fast / Fast | Deterministic | **Preferred** |
| Ed448 | 57 B | 114 B | Fast / Fast | Deterministic | Higher margin |
| ML-DSA-65 | 1952 B | 3293 B | Fast / Fast | Hedged | **PQ default** (FIPS 204) |
| SLH-DSA-128s | 32 B | 7856 B | Slow / Fast | Stateless hash sig | PQ backup (FIPS 205) |

---

## 8. AEAD Modes — Deep Dive

### 8.1 What AEAD Is

AEAD = **Authenticated Encryption with Associated Data** (RFC 5116). A single primitive that takes `(key, nonce, plaintext, associated_data)` and returns `(ciphertext, tag)` (often concatenated). On decryption, you supply the same `(key, nonce, ciphertext, tag, associated_data)` and get plaintext or a hard authentication error.

- **Associated Data** is authenticated but not encrypted — perfect for envelope headers, packet routing fields, version numbers.
- AEAD must be IND-CPA + INT-CTXT, i.e., **IND-CCA2** safe.

### 8.2 GCM Internals (NIST SP 800-38D)

```mermaid
graph LR
    subgraph "AES-GCM"
        K[K] --> H[H = AES_K(0)]
        N[Nonce 96b] --> J0["J0 = N || 0x00000001"]
        J0 --> CTR0[AES_K(J0)] --> T0[Tag XOR seed]
        K --> CTR1[CTR mode] --> CT[Ciphertext]
        CT --> G[GHASH using H]
        AAD --> G
        G --> XT[XOR with T0]
        XT --> TAG[Tag 128b]
    end
```

- Encrypt with CTR mode starting at `J0+1`.
- Authenticate AAD || CT || lengths using GHASH — polynomial evaluation in `GF(2^128)`.
- Final tag = `GHASH(...) XOR AES_K(J0)`.

### 8.3 GCM Pitfalls

| Pitfall | Consequence | Mitigation |
|---|---|---|
| **Nonce reuse** under same key | Recover `H` (the auth key) → forge arbitrary ciphertexts; XOR leaks of plaintext via keystream | Strict nonce uniqueness; cap at 2^32 random 96-bit nonces *per key*; rotate |
| **Truncated tag** (<96 bits) | Forgery probability inflates | Always use 128-bit tag |
| **Releasing plaintext before tag verify** | Plaintext exposure on attacker-modified data; gives CCA oracle | Buffer until verification or use stream-AEAD constructions (e.g., MRAE chunked, age) |
| **Very long single message** (>~64 GB per nonce) | Confidentiality + integrity weaken | Chunk and reseed; many AEAD libs cap at 2^36 bytes per nonce |
| **Random 96-bit nonces** across `~2^32` messages | Birthday collision risk | Use deterministic counter or switch to XChaCha20-Poly1305 / AES-GCM-SIV |

### 8.4 GCM-SIV (RFC 8452) — Nonce-Misuse-Resistant

If nonce uniqueness cannot be enforced (e.g., stateless serverless functions encrypting independently), GCM-SIV degrades gracefully under reuse: identical `(K, N, AD, P)` produce identical ciphertext; distinct plaintexts under reused nonce remain confidential except via equality testing. Use AES-GCM-SIV (`github.com/secure-io/siv-go`, BouncyCastle's `GCMSIVBlockCipher`).

### 8.5 ChaCha20-Poly1305 (RFC 8439)

- Stream cipher (ChaCha20) + one-time MAC (Poly1305).
- Constant-time on every CPU.
- No timing variance.
- ~3× faster than AES-GCM on hardware without AES-NI (ARM mid-range, low-end x86).
- TLS 1.3 ciphersuite `TLS_CHACHA20_POLY1305_SHA256`.

#### Go

```go
package aeads

import (
    "crypto/rand"
    "golang.org/x/crypto/chacha20poly1305"
)

func ChaChaSeal(key, plaintext, aad []byte) ([]byte, error) {
    aead, err := chacha20poly1305.New(key) // 32-byte key
    if err != nil {
        return nil, err
    }
    nonce := make([]byte, aead.NonceSize()) // 12 bytes
    if _, err := rand.Read(nonce); err != nil {
        return nil, err
    }
    return append(nonce, aead.Seal(nil, nonce, plaintext, aad)...), nil
}

func XChaChaSeal(key, plaintext, aad []byte) ([]byte, error) {
    aead, err := chacha20poly1305.NewX(key) // 192-bit nonce — safe for random
    if err != nil {
        return nil, err
    }
    nonce := make([]byte, aead.NonceSize()) // 24 bytes
    if _, err := rand.Read(nonce); err != nil {
        return nil, err
    }
    return append(nonce, aead.Seal(nil, nonce, plaintext, aad)...), nil
}
```

#### Java (BouncyCastle for XChaCha)

```java
import org.bouncycastle.crypto.engines.ChaCha20Poly1305;
import org.bouncycastle.crypto.modes.AEADCipher;
import org.bouncycastle.crypto.params.AEADParameters;
import org.bouncycastle.crypto.params.KeyParameter;

import java.security.SecureRandom;

public class ChaChaAead {
    public static byte[] seal(byte[] key, byte[] plaintext, byte[] aad) throws Exception {
        byte[] nonce = new byte[12];
        new SecureRandom().nextBytes(nonce);
        AEADCipher c = new ChaCha20Poly1305();
        c.init(true, new AEADParameters(new KeyParameter(key), 128, nonce, aad));
        byte[] out = new byte[c.getOutputSize(plaintext.length)];
        int off = c.processBytes(plaintext, 0, plaintext.length, out, 0);
        c.doFinal(out, off);
        byte[] result = new byte[nonce.length + out.length];
        System.arraycopy(nonce, 0, result, 0, nonce.length);
        System.arraycopy(out, 0, result, nonce.length, out.length);
        return result;
    }
}
```

### 8.6 Wrong-Way / Right-Way: GCM Nonces

```go
// WRONG — counter that resets across restarts collides with previous run
var counter uint64
func badNonce() []byte {
    counter++
    n := make([]byte, 12)
    binary.BigEndian.PutUint64(n[4:], counter)
    return n
}

// RIGHT — random 96-bit nonces, cap usage; or persist & monotonic counter with
// fence (e.g., epoch || counter) durable on disk before any encryption.
func goodNonceRandom() []byte {
    n := make([]byte, 12)
    if _, err := rand.Read(n); err != nil {
        panic(err) // do not silently degrade
    }
    return n
}
```

```java
// WRONG — Java equivalent: in-memory AtomicLong reset on restart
private static final AtomicLong CTR = new AtomicLong();
static byte[] badNonce() {
    long v = CTR.incrementAndGet();
    ByteBuffer b = ByteBuffer.allocate(12);
    b.position(4); b.putLong(v);
    return b.array();
}

// RIGHT — random or durable counter
static byte[] goodNonceRandom() {
    byte[] n = new byte[12];
    new SecureRandom().nextBytes(n);
    return n;
}
```

---

## 9. Entropy and Randomness

### 9.1 Why Random Numbers Are the Root of All Crypto

Every key, every nonce, every salt, every blinding factor depends on a reliable random source. A broken RNG silently breaks everything above it. Real disasters:

- **Debian OpenSSL 2006–2008** — patch reduced entropy to a 15-bit space. Years of generated keys had to be revoked.
- **Android SecureRandom 2013** — `SecureRandom` seeded from broken PRNG; Bitcoin wallets lost.
- **Juniper Dual_EC 2015** — backdoor in default DRBG; nation-state-grade VPN compromise.
- **Infineon TPM 2017 (ROCA)** — biased RSA primes from buggy RNG; weak keys in millions of TPMs and smart cards.

### 9.2 Pseudorandom vs True Random vs CSPRNG

| Source | Description | Use for Crypto? |
|---|---|---|
| `rand()` / `Random` | Linear congruential / Mersenne Twister | **Never** |
| `/dev/urandom`, `getrandom(2)` | Kernel CSPRNG seeded from entropy pool | **Yes** |
| `/dev/random` | Blocks on entropy depletion | Rarely needed; modern kernels do not require it |
| Hardware RNG (RDRAND/RDSEED, TPM) | CPU instruction or TPM noise source | OK as *one* input; mix with kernel pool |
| TRNG (true RNG board) | Physical noise (avalanche diode, ring oscillator) | Used for HSMs and seeding |

### 9.3 The Right Calls

| Platform | Right Call |
|---|---|
| Linux ≥3.17 / glibc ≥2.25 | `getrandom(buf, len, 0)` syscall |
| macOS / iOS | `getentropy(3)`, `SecRandomCopyBytes` |
| Windows | `BCryptGenRandom(NULL, buf, len, BCRYPT_USE_SYSTEM_PREFERRED_RNG)` |
| Go | `crypto/rand.Read` — uses `getrandom` / `BCryptGenRandom` / `/dev/urandom` |
| Java | `SecureRandom.getInstanceStrong()` or default `SecureRandom` (which is `NativePRNG` on Linux, `Windows-PRNG` on Windows) |
| Node | `crypto.randomBytes`, `crypto.randomFill` |
| Python | `secrets` module |

### 9.4 Go Examples

```go
package randutil

import (
    "crypto/rand"
    "encoding/binary"
    "math/big"
)

func RandBytes(n int) ([]byte, error) {
    b := make([]byte, n)
    if _, err := rand.Read(b); err != nil {
        return nil, err
    }
    return b, nil
}

// Uniform integer in [0, max). Use crypto/rand.Int — handles bias correctly.
func RandIntBelow(max int64) (int64, error) {
    n, err := rand.Int(rand.Reader, big.NewInt(max))
    if err != nil {
        return 0, err
    }
    return n.Int64(), nil
}

func RandUint64() (uint64, error) {
    var b [8]byte
    if _, err := rand.Read(b[:]); err != nil {
        return 0, err
    }
    return binary.BigEndian.Uint64(b[:]), nil
}
```

### 9.5 Java Examples

```java
import java.security.SecureRandom;

public class RandUtil {
    // Cache: do NOT call getInstanceStrong() per request; it can block.
    private static final SecureRandom RNG = new SecureRandom();

    public static byte[] randBytes(int n) {
        byte[] b = new byte[n];
        RNG.nextBytes(b);
        return b;
    }

    // Bias-free integer in [0, bound).
    public static int randIntBelow(int bound) {
        return RNG.nextInt(bound); // SecureRandom override is bias-safe
    }
}
```

#### Caveat: `SecureRandom.getInstanceStrong()` on Linux

By default this maps to `NativePRNGBlocking`, which reads `/dev/random`. In containers with low entropy at startup this *blocks indefinitely*. Diagnose by checking `/proc/sys/kernel/random/entropy_avail` and prefer `new SecureRandom()` (non-blocking, uses `/dev/urandom`) plus `-Djava.security.egd=file:/dev/urandom` system property.

### 9.6 Forking and Seeding

Any RNG that is seeded once and then forked across processes will produce the **same stream in every child**. The kernel CSPRNG (`getrandom`) is fork-safe; userspace DRBGs (e.g., OpenSSL's internal RAND) are not always. Reseed after `fork()`. Java's `SecureRandom` delegates to the OS, so it is fork-safe.

### 9.7 Sanity Checks in CI

Statistical tests (NIST SP 800-22, dieharder) catch only catastrophic bugs. Better mitigation: **integration test that produces 1 GB of bytes and feeds them to `ent`** (entropy estimator) and that **fails the build if zero bytes are produced** (the Android failure mode).

---

## 10. Perfect Forward Secrecy

### 10.1 Definition

A protocol provides **Perfect Forward Secrecy (PFS)** if the compromise of *long-term* keys does not enable decryption of *past* recorded sessions. Achieved by **ephemeral key agreement** for every session — typically (EC)DHE.

### 10.2 Without PFS (RSA Key Exchange)

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello
    S->>C: Server cert (RSA pubkey)
    C->>S: Encrypted pre-master under RSA_pub
    Note over C,S: If attacker later steals RSA priv key, every recorded session decrypts.
```

### 10.3 With PFS (ECDHE)

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello (supports X25519)
    S->>C: ServerHello + ephemeral pub + signature with long-term key
    C->>S: Client ephemeral pub
    Note over C,S: Shared secret = ECDH(eph_C, eph_S). Long-term key signs but never encrypts.
    Note over C,S: After session, both delete ephemerals. Past sessions safe even if long-term key is later stolen.
```

### 10.4 Configuration

- **TLS 1.3** mandates (EC)DHE for all ciphersuites — PFS by default.
- **TLS 1.2** — disable non-PFS ciphersuites: deny anything with `_RSA_WITH_` (key exchange RSA) and `_DH_` (static DH). Allow `ECDHE_` and `DHE_`.
- **SSH** — `KexAlgorithms curve25519-sha256@libssh.org,curve25519-sha256` is PFS.
- **Signal Double Ratchet** — PFS *and* post-compromise security.

### 10.5 Post-Compromise Security

PFS protects the past. Post-compromise security (PCS) protects the *future* once the attacker loses access. Achieved by per-message ratcheting (Signal, MLS). For high-stakes long-lived sessions consider MLS (RFC 9420) over plain TLS.

---

## 11. Post-Quantum Cryptography

### 11.1 The Threat

A cryptographically relevant quantum computer (CRQC) breaks:

- All RSA (Shor's algorithm)
- All ECC (Shor's variant) — ECDH, ECDSA, Ed25519
- Symmetric: Grover gives a quadratic key-search speed-up → AES-128 ≈ 64-bit effective security; AES-256 retains ~128-bit effective key-search security and is the conservative choice.

Hashes remain relatively comfortable:
- **Preimage** under Grover: `O(2^(n/2))` — SHA-256 retains ~128-bit preimage security.
- **Collision** under Brassard–Høyer–Tapp (BHT): `O(2^(n/3))` *with* `O(2^(n/3))` quantum memory and matching query bandwidth. The memory requirement (~`2^85` qubits for SHA-256) is wildly unrealistic for the foreseeable future; the practical collision security of SHA-256 against any realistic adversary remains `2^128` (classical birthday). Engineers should not down-rate hash output sizes for "PQ" reasons — keep SHA-256/384/512 as-is.

**Harvest-Now-Decrypt-Later** is the operational threat *today*: nation-state-grade adversaries archive ciphertext today and decrypt when CRQC arrives. Data with > 10-year confidentiality requirements should already be migrating.

### 11.2 NIST PQC Status (as of 2026)

| Standard | Algorithm | Purpose | Status |
|---|---|---|---|
| **FIPS 203** | ML-KEM (Kyber) | Key encapsulation | **Finalised Aug 2024**; production hybrids deploying through 2025–2026 |
| **FIPS 204** | ML-DSA (Dilithium) | Signatures (lattice) | **Finalised Aug 2024** |
| **FIPS 205** | SLH-DSA (SPHINCS+) | Signatures (hash-based, stateless) | **Finalised Aug 2024** |
| **FIPS 206 (draft)** | FN-DSA (Falcon) | Signatures (lattice, smaller) | Draft 2025 |
| **HQC** | KEM backup | KEM (code-based) | Round-4 winner; standard draft 2026 |

### 11.3 Hybrid TLS

Browser and server stacks (Chrome, Cloudflare, AWS) shipped **X25519MLKEM768** as the default TLS 1.3 key-exchange group through 2024–2025. The shared secret is `KDF(X25519_secret || MLKEM_secret)`, so an attacker must break **both** to compromise the session — a smooth migration path that preserves classical security if the PQ algorithm is later broken.

### 11.4 Engineering Use of ML-KEM (Go via CIRCL)

```go
package mlkemdemo

import (
    "crypto/rand"
    "github.com/cloudflare/circl/kem/mlkem/mlkem768"
)

func RoundTrip() error {
    pub, priv, err := mlkem768.GenerateKey(rand.Reader)
    if err != nil {
        return err
    }
    ct, ss1, err := pub.Encapsulate(rand.Reader)
    if err != nil {
        return err
    }
    ss2, err := priv.Decapsulate(ct)
    if err != nil {
        return err
    }
    _ = ss1; _ = ss2 // equal; pass through HKDF
    return nil
}
```

### 11.5 Java (BouncyCastle 1.78+)

```java
import org.bouncycastle.jcajce.spec.KEMExtractSpec;
import org.bouncycastle.jcajce.spec.KEMGenerateSpec;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.bouncycastle.pqc.jcajce.provider.BouncyCastlePQCProvider;

import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import java.security.*;

public class MlKemDemo {
    static {
        Security.addProvider(new BouncyCastleProvider());
        Security.addProvider(new BouncyCastlePQCProvider());
    }
    public static void roundtrip() throws Exception {
        KeyPairGenerator g = KeyPairGenerator.getInstance("ML-KEM-768", "BCPQC");
        KeyPair kp = g.generateKeyPair();

        KeyGenerator kemGen = KeyGenerator.getInstance("ML-KEM-768", "BCPQC");
        kemGen.init(new KEMGenerateSpec(kp.getPublic(), "AES"));
        SecretKeyWithEncapsulation enc = (SecretKeyWithEncapsulation) kemGen.generateKey();

        KeyGenerator kemExt = KeyGenerator.getInstance("ML-KEM-768", "BCPQC");
        kemExt.init(new KEMExtractSpec(kp.getPrivate(), enc.getEncapsulation(), "AES"));
        SecretKey shared = kemExt.generateKey();
        // shared.getEncoded() equals enc.getEncoded(); pass through HKDF.
    }
}
```

### 11.6 PQ Signature Sizes (Engineering Reality)

| Algorithm | Pub key | Sig | Notes |
|---|---|---|---|
| Ed25519 | 32 B | 64 B | Classical baseline |
| ML-DSA-65 | 1952 B | 3293 B | Lattice; default PQ |
| SLH-DSA-128s | 32 B | 7856 B | Tiny key, huge sig; slow signing |
| Falcon-512 | 897 B | 666 B | Smaller sigs, complex constant-time impl |

Migration math: signature *size* matters more than CPU. A 3 KB signature on every JWT or every X.509 in your PKI is a real bandwidth and storage cost. Audit TLS handshakes, OCSP, CT logs, code-signing pipelines.

---

## 12. Cryptographic Agility

### 12.1 Why It Matters

Algorithms break. SHA-1 went from "fine" to "broken" in a decade. RSA-1024 was retired. PQ migration begins now. Systems that hard-code "AES-256-GCM" in protocols, file formats, or DB columns become technical debt overnight.

### 12.2 Versioned Ciphertext Envelope

The canonical pattern:

```
ciphertext = version || alg_id || params || ct_body
```

Where:
- `version` (1 byte) — protocol version.
- `alg_id` (2 bytes) — IANA-style identifier.
- `params` — nonce, salt, KDF iter count, etc.
- `ct_body` — the actual AEAD ciphertext.

The decryption code dispatches on `(version, alg_id)`, allowing two algorithms to coexist during migration.

### 12.3 Go Sketch

```go
package envelope

import (
    "crypto/aes"
    "crypto/cipher"
    "encoding/binary"
    "errors"
    "golang.org/x/crypto/chacha20poly1305"
)

type AlgID uint16
const (
    AlgAES128GCM       AlgID = 0x0001
    AlgChaCha20Poly1305 AlgID = 0x0002
)

func Seal(alg AlgID, key, plaintext, aad []byte) ([]byte, error) {
    var aead cipher.AEAD
    var err error
    switch alg {
    case AlgAES128GCM:
        block, e := aes.NewCipher(key); if e != nil { return nil, e }
        aead, err = cipher.NewGCM(block)
    case AlgChaCha20Poly1305:
        aead, err = chacha20poly1305.New(key)
    default:
        return nil, errors.New("unknown alg")
    }
    if err != nil { return nil, err }

    nonce := make([]byte, aead.NonceSize())
    // fill via crypto/rand in real code
    ct := aead.Seal(nil, nonce, plaintext, aad)

    out := make([]byte, 0, 3+len(nonce)+len(ct))
    out = append(out, 0x01) // version
    out = binary.BigEndian.AppendUint16(out, uint16(alg))
    out = append(out, nonce...)
    out = append(out, ct...)
    return out, nil
}
```

### 12.4 Anti-Patterns

- **`alg = "none"` in JWT** — let attackers strip the signature. Reject unconditionally; pin the allowed algorithms per key.
- **Negotiating down to MD5 in CMS / PKCS#7** — explicitly reject hash algorithms < SHA-256.
- **Downgrade attacks** — version field must be part of AAD or signed transcript.

### 12.5 PQ Hybrid Envelope

```
v=2 || alg=X25519+MLKEM768+AES256GCM || x25519_eph || mlkem_ct || nonce || aead_ct
```

The KDF input is `H(x25519_ss || mlkem_ss || transcript)` — both must be broken for confidentiality to fail.

---

## 13. Deterministic vs Randomized Encryption

### 13.1 Definitions

- **Randomised encryption:** same plaintext → different ciphertexts each time (because of fresh nonce/IV). Default for AEAD.
- **Deterministic encryption:** same `(key, plaintext)` → same ciphertext. Examples: SIV mode (RFC 5297), AES-GCM-SIV under reused nonce, AES Key Wrap (RFC 3394).

### 13.2 When Determinism Is Necessary

- **Searchable encryption / DB column equality search:** `WHERE encrypted_email = ?` works only if encryption is deterministic.
- **Key wrapping:** wrapping a DEK with a KEK; a deterministic wrap simplifies storage.
- **Deduplication:** two writers should produce the same ciphertext for the same plaintext.

### 13.3 The Cost

Determinism leaks **equality** between plaintexts. If 30% of users have password `Password1!`, deterministic encryption of password column reveals which rows share a value — a near-perfect histogram for offline guessing.

### 13.4 SIV Mode in Practice

```go
package siv

import (
    "github.com/secure-io/siv-go" // AES-GCM-SIV
)

func RoundTrip() error {
    key := make([]byte, 32) // K1 || K2
    aead, err := siv.NewGCM(key)
    if err != nil { return err }
    nonce := []byte("00000000000000000000")[:aead.NonceSize()]
    pt := []byte("equal plaintexts")
    c1 := aead.Seal(nil, nonce, pt, nil)
    c2 := aead.Seal(nil, nonce, pt, nil)
    // c1 == c2 (deterministic under reused nonce). Tag still validates.
    _ = c1; _ = c2
    return nil
}
```

### 13.5 Mitigation for DB Search

Use **deterministic encryption only on a tokenized index column** (HMAC-SHA256 over a normalised value, with a key separate from the DEK). Store the encrypted blob in a different column with randomised AEAD. Equality search hits the index; range queries require ORE/OPE (and those leak even more).

---

## 14. Replay Protection

### 14.1 Threat

An attacker who cannot decrypt or forge can still **replay** captured authenticated messages. Examples:
- Replaying a captured `POST /pay` request.
- Replaying TLS records out of order (if absent of sequence numbers).
- Re-using a stolen but valid JWT.

### 14.2 Defences

| Mechanism | How | Where Used |
|---|---|---|
| **Sequence numbers** | Increment per message, include in AAD; reject if `recv ≤ last_seen` | TLS records, IPsec ESP, Noise framework |
| **Nonces** | Random per request, server caches recent nonces | OAuth `nonce`, OpenID Connect, OAuth PKCE |
| **Timestamps** | Reject if `|now − ts| > window`; require monotonic per-client | Kerberos, AWS SigV4, SAML |
| **Sliding window** | Cache `n` last sequence numbers, accept out-of-order within window | IPsec ESP, QUIC, DTLS |
| **One-time tokens** | Server marks consumed | Magic links, email confirmation |

### 14.3 Sliding Window — Go Sketch

```go
package replay

import "sync"

type Window struct {
    mu     sync.Mutex
    top    uint64       // highest seen
    bitmap uint64       // 64 most recent
}

// Check returns true if seq is new and acceptable; updates state.
func (w *Window) Check(seq uint64) bool {
    w.mu.Lock(); defer w.mu.Unlock()
    if seq > w.top {
        shift := seq - w.top
        if shift >= 64 {
            w.bitmap = 0
        } else {
            w.bitmap <<= shift
        }
        w.bitmap |= 1
        w.top = seq
        return true
    }
    diff := w.top - seq
    if diff >= 64 {
        return false // too old
    }
    mask := uint64(1) << diff
    if w.bitmap&mask != 0 {
        return false // already seen
    }
    w.bitmap |= mask
    return true
}
```

### 14.4 Sliding Window — Java

```java
public final class ReplayWindow {
    private long top = 0;
    private long bitmap = 0;

    public synchronized boolean check(long seq) {
        if (seq > top) {
            long shift = seq - top;
            bitmap = (shift >= 64) ? 0 : (bitmap << shift);
            bitmap |= 1L;
            top = seq;
            return true;
        }
        long diff = top - seq;
        if (diff >= 64) return false;
        long mask = 1L << diff;
        if ((bitmap & mask) != 0) return false;
        bitmap |= mask;
        return true;
    }
}
```

### 14.5 Pitfalls

- **Clock drift breaks timestamp windows.** Sync with NTP; widen window to ~5 min; require monotonic per-client.
- **JWT replay** — short `exp`, bind to client (`cnf` / mTLS thumbprint, DPoP RFC 9449), use refresh tokens with rotation.
- **Cross-session replay** — sequence numbers must reset only at new session, and the session id must be part of AAD.

---

## 15. Nonce and IV Management

### 15.1 Vocabulary

| Term | Required Property | Example |
|---|---|---|
| **IV (CBC)** | Unique **and** unpredictable (random) | TLS 1.1+ CBC explicit IV |
| **Nonce (CTR/GCM)** | Unique per key — predictable is fine | AES-GCM 96-bit |
| **Salt (KDF)** | Unique per derived key | HKDF salt |

### 15.2 GCM 96-bit Nonce Strategies

| Strategy | Safe Volume | Failure Mode |
|---|---|---|
| **Random 96-bit** | ~2^32 messages per key (birthday) | Two messages with same nonce: catastrophic |
| **Counter (4-byte epoch + 8-byte ctr)** | 2^64 messages per epoch | Counter rollback if not durable |
| **Per-thread counter (thread_id || counter)** | Per-thread 2^64 | Thread id reuse across machines |
| **XChaCha20-Poly1305 (192-bit nonce)** | ~2^80 random nonces before birthday-bound collision risk becomes non-trivial (well beyond any practical workload) | Slower than AES-GCM on AES-NI machines |
| **AES-GCM-SIV** | Nonce reuse only leaks equality | Slightly slower; less hardware support |

### 15.3 The Birthday Bound, Concretely

For random 96-bit nonces, collision probability after `q` messages is `≈ q^2 / 2^97`. To keep collision probability under `2^-32`, limit `q < 2^32 ≈ 4.3 billion`. NIST SP 800-38D requires rekeying before `2^32` invocations.

### 15.4 Wrong-Way / Right-Way: Nonce Source

```go
// WRONG — derive nonce from message hash. Same plaintext → same nonce → catastrophe.
nonce := sha256.Sum256(plaintext)[:12]

// WRONG — time.Now().UnixNano() — collisions inside the same nanosecond on busy hosts.
binary.BigEndian.PutUint64(nonce, uint64(time.Now().UnixNano()))

// RIGHT — crypto/rand 96-bit, with a runtime guard that switches to GCM-SIV / XChaCha after 2^32 uses per key.
```

```java
// WRONG — Java equivalent
byte[] nonce = MessageDigest.getInstance("SHA-256").digest(plaintext); // first 12 bytes used

// RIGHT — SecureRandom + per-key counter alarm
```

### 15.5 Counter With Durability

The durability-critical points: (1) reload the persisted counter on startup, (2) bump it by a large safety margin to skip past any values that may have been issued but not yet committed before a crash, (3) check for wrap **before** composing the nonce, (4) persist the new value **before** returning it, and (5) use a fixed `instance_id` in the first 4 bytes so the structure follows NIST SP 800-38D §8.2.1 (`fixed_field || invocation_field`).

```go
package noncectr

import (
    "encoding/binary"
    "errors"
    "fmt"
    "io"
    "os"
    "path/filepath"
    "sync"
)

// SafetyMargin is added to the on-disk value at load time so we skip past
// any counter values that may have been issued but lost between issue and
// the next durable flush. Choose larger if your crash window is wider.
const SafetyMargin uint64 = 1_000_000

type Counter struct {
    mu         sync.Mutex
    path       string
    instanceID [4]byte // fixed_field per NIST SP 800-38D §8.2.1
    n          uint64
}

// NewCounter loads the persisted value (if any), bumps by SafetyMargin to
// skip past any potentially-issued-but-uncommitted values, and persists the
// bumped value before returning.
func NewCounter(path string, instanceID [4]byte) (*Counter, error) {
    c := &Counter{path: path, instanceID: instanceID}
    b, err := os.ReadFile(path)
    switch {
    case errors.Is(err, os.ErrNotExist):
        c.n = 0
    case err != nil:
        return nil, err
    case len(b) < 8:
        return nil, fmt.Errorf("counter file corrupt: %d bytes", len(b))
    default:
        c.n = binary.BigEndian.Uint64(b[:8])
    }
    // Skip past any in-flight values from a prior crashed run.
    c.n += SafetyMargin
    if err := c.persist(); err != nil {
        return nil, err
    }
    return c, nil
}

// persist writes the current counter value atomically (write-temp + rename
// + fsync of the directory) before returning. Required to defend against
// power loss between WriteAt() and Sync() on the original file.
func (c *Counter) persist() error {
    dir := filepath.Dir(c.path)
    tmp, err := os.CreateTemp(dir, ".ctr-*")
    if err != nil {
        return err
    }
    var b [8]byte
    binary.BigEndian.PutUint64(b[:], c.n)
    if _, err := tmp.Write(b[:]); err != nil {
        tmp.Close()
        os.Remove(tmp.Name())
        return err
    }
    if err := tmp.Sync(); err != nil {
        tmp.Close()
        os.Remove(tmp.Name())
        return err
    }
    if err := tmp.Close(); err != nil {
        os.Remove(tmp.Name())
        return err
    }
    if err := os.Rename(tmp.Name(), c.path); err != nil {
        os.Remove(tmp.Name())
        return err
    }
    // fsync the directory so the rename itself is durable.
    d, err := os.Open(dir)
    if err != nil {
        return err
    }
    defer d.Close()
    return d.Sync()
}

func (c *Counter) Next() ([]byte, error) {
    c.mu.Lock()
    defer c.mu.Unlock()

    // Check for wrap FIRST so we never emit a nonce we cannot persist.
    if c.n == ^uint64(0) {
        return nil, errors.New("counter wrapped — rotate key")
    }
    c.n++

    // Persist BEFORE returning the nonce. If persistence fails, the nonce
    // is never observed and the on-disk value is unchanged.
    if err := c.persist(); err != nil {
        c.n-- // roll back in memory; caller must retry or rotate key
        return nil, err
    }

    nonce := make([]byte, 12)
    copy(nonce[:4], c.instanceID[:])             // fixed_field
    binary.BigEndian.PutUint64(nonce[4:], c.n)   // invocation_field
    return nonce, nil
}

var _ = io.EOF // keep import set stable if unused
```

```java
// Java equivalent — same invariants: load + bump + atomic write before return.
import java.io.*;
import java.nio.*;
import java.nio.channels.FileChannel;
import java.nio.file.*;
import java.util.concurrent.locks.ReentrantLock;

public final class DurableNonceCounter {
    public static final long SAFETY_MARGIN = 1_000_000L;

    private final Path path;
    private final byte[] instanceId; // 4 bytes
    private final ReentrantLock lock = new ReentrantLock();
    private long n;

    public DurableNonceCounter(Path path, byte[] instanceId) throws IOException {
        if (instanceId.length != 4) throw new IllegalArgumentException("instanceId must be 4 bytes");
        this.path = path;
        this.instanceId = instanceId.clone();
        long loaded = 0L;
        if (Files.exists(path)) {
            byte[] raw = Files.readAllBytes(path);
            if (raw.length < 8) throw new IOException("counter file corrupt");
            loaded = ByteBuffer.wrap(raw, 0, 8).getLong();
        }
        this.n = loaded + SAFETY_MARGIN;
        persist(); // commit the bumped value before any Next() can be served
    }

    private void persist() throws IOException {
        Path dir = path.toAbsolutePath().getParent();
        Path tmp = Files.createTempFile(dir, ".ctr-", ".tmp");
        try (FileChannel ch = FileChannel.open(tmp,
                StandardOpenOption.WRITE, StandardOpenOption.SYNC)) {
            ByteBuffer b = ByteBuffer.allocate(8).putLong(n);
            b.flip();
            while (b.hasRemaining()) ch.write(b);
            ch.force(true);
        }
        Files.move(tmp, path, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        // fsync directory so the rename is durable
        try (FileChannel d = FileChannel.open(dir, StandardOpenOption.READ)) {
            d.force(true);
        }
    }

    public byte[] next() throws IOException {
        lock.lock();
        try {
            if (n == Long.MAX_VALUE) throw new IOException("counter wrapped — rotate key");
            n++;
            try {
                persist();
            } catch (IOException e) {
                n--; // roll back in memory
                throw e;
            }
            ByteBuffer nonce = ByteBuffer.allocate(12);
            nonce.put(instanceId);   // fixed_field
            nonce.putLong(n);        // invocation_field (8 bytes)
            return nonce.array();
        } finally {
            lock.unlock();
        }
    }
}
```

> **Durability caveats:**
> - A flat-file counter is the *minimum* viable design. For true crash-safe durability across power loss, replication, or container restarts, prefer a **transactional store**: SQLite with `PRAGMA synchronous=FULL` and `journal_mode=WAL`, etcd / Consul with linearisable writes, or HashiCorp Vault Transit's `convergent_encryption` (Vault manages the counter inside its sealed storage).
> - Even with `fsync` on file *and* directory, some filesystems (notably ext4 with `data=writeback`) and some hardware (consumer SSDs that lie about flush) will not honour the durability contract. Test with `dm-flakey` or `power-cut` test rigs.
> - When durability cannot be guaranteed, **switch to a nonce-misuse-resistant AEAD** — AES-GCM-SIV (RFC 8452) or AES-GCM with **XChaCha20-Poly1305**-style 192-bit random nonces. A counter you cannot trust is more dangerous than a random nonce inside the birthday-safe budget.
> - For most apps, prefer random 96-bit nonces with key rotation before `~2^32` messages, or XChaCha20-Poly1305 with a random 192-bit nonce.

---

## 16. Padding Attacks

### 16.1 PKCS#7 Padding Oracle (Vaudenay 2002)

CBC mode requires plaintext to be a block multiple. PKCS#7 pads with `N` bytes of value `N`. A decryption that returns *distinguishable* errors for "bad pad" vs "good pad, bad MAC" is an **oracle**.

```mermaid
sequenceDiagram
    participant A as Attacker
    participant S as Server
    loop For each byte
        A->>S: Submit modified C[i-1] || C[i]
        S-->>A: Either "padding error" or "MAC error"
        Note over A: 1 bit per query → recover plaintext byte in ~128 queries
    end
```

**Real impact:** ASP.NET (2010, MS10-070), Steam (2010), JSF view-state attacks.

### 16.2 Lucky 13 (AlFardan & Paterson 2013)

A *timing* padding oracle against TLS CBC. MAC verification time depends on padding length. The fix shipped in OpenSSL/Java required constant-time MAC verification across all padding values. Modern engineering response: **delete CBC ciphersuites from TLS configs.**

### 16.3 Bleichenbacher 1998 (PKCS#1 v1.5 Encryption)

For RSA PKCS#1 v1.5 encryption, decryption returns a distinguishable error for "bad pad" (`00 02 ...`). About `2^20` adaptive queries recover the message. Variants resurface every few years: ROBOT (2017), CAT (2019), against improperly mitigated TLS servers.

**Mitigation in libraries:** *Implicit rejection* — on bad pad, return a deterministic pseudo-random "plaintext" derived from `H(K_priv || ciphertext)` so the application proceeds with garbage and fails uniformly later. Modern OpenSSL, BoringSSL, JDK do this. **Operationally, do not use PKCS#1 v1.5 encryption.** Use RSA-OAEP or, better, an ECDH-based KEM / HPKE.

### 16.4 The Cure: AEAD

All three attacks are CBC-with-separate-MAC or PKCS#1-v1.5 phenomena. AEAD constructions:

- Use `Encrypt-then-MAC` semantics with a tightly bound construction.
- Verify the tag *before* exposing any decrypted bytes.
- Return a single uniform error.

### 16.5 Right-Way Recap

```go
// Always: AEAD only. If you find CBC in your codebase, it's a migration target.
gcm.Open(nil, nonce, ct, aad) // returns ([]byte, error) - tag verified internally
```

```java
// Always: AEAD only.
c.doFinal(ct); // throws AEADBadTagException on tamper; no oracle.
```

---

## 17. Side-Channel Attacks

### 17.1 The Threat Surface

A side channel leaks information about secret data through observable behaviour of the *implementation* — not the algorithm.

| Channel | Observation | Example Attack |
|---|---|---|
| **Timing** | Wall-clock or branch-time differences | Lucky 13, Kocher 1996 against RSA |
| **Cache** | Cache hits/misses | Flush+Reload AES on T-tables; ECDSA key recovery |
| **Power** | Power-rail draw | DPA / CPA against smart cards |
| **EM** | Radiated EM emissions | TEMPEST, near-field EM probing |
| **Branch prediction** | µarch state | Spectre v1/v2; PortSmash on SMT |
| **Fault** | Glitches → wrong output | Boneh–DeMillo–Lipton on RSA-CRT |

### 17.2 Constant-Time Programming

Constant-time means:
1. No data-dependent **branches** on secrets.
2. No data-dependent **memory addresses** (table lookups indexed by secret bytes).
3. No data-dependent **early exits** (e.g., `strncmp` on MAC).
4. Use constant-time primitives from the standard library — do not write your own.

### 17.3 Wrong-Way / Right-Way: Tag Comparison

```go
// WRONG — bytes.Equal short-circuits at the first mismatch; timing leak.
if bytes.Equal(expectedTag, providedTag) { allow() }

// RIGHT — constant-time, returns 1 if equal.
if subtle.ConstantTimeCompare(expectedTag, providedTag) == 1 { allow() }
```

```java
// WRONG — Arrays.equals short-circuits.
if (Arrays.equals(expectedTag, providedTag)) allow();

// RIGHT — constant time since JDK 6.
if (MessageDigest.isEqual(expectedTag, providedTag)) allow();
```

### 17.4 Real Incidents

- **CVE-2018-0737** OpenSSL RSA key generation cache-timing leak.
- **CVE-2019-13628** GnuTLS ECDSA cache attack.
- **Minerva (2019)** — ECDSA biased `k` leak via timing in many smart cards and JS engines.
- **TPM-FAIL (2020)** — Intel firmware TPM ECDSA timing/lattice.
- **Hertzbleed (2022)** — frequency scaling reveals power side channel even over network.

### 17.5 Constant-Time `subtle` Primitives (Go)

```go
import "crypto/subtle"

subtle.ConstantTimeCompare(a, b)                         // 1 if equal
subtle.ConstantTimeSelect(cond, x, y)                    // cond ? x : y
subtle.ConstantTimeByteEq(a, b)                          // byte equality
subtle.ConstantTimeLessOrEq(x, y)                        // x <= y
subtle.XORBytes(dst, a, b)                               // constant-time XOR
```

### 17.6 Java Equivalents

- `MessageDigest.isEqual(a, b)` — constant-time array equality.
- For numerical operations, use `BigInteger.modPow` only with care — JDK >= 17 hardens modular exponentiation. For curve operations, prefer `XECPublicKey`/`XECPrivateKey` (X25519/X448) which delegate to constant-time native implementations.

### 17.7 Operational Mitigations

- **Compile flags:** `-fno-stack-protector` is *not* a fix; constant-time selection is. On Go, the runtime + compiler do not actively defeat side channels — write the code constant-time yourself.
- **Process isolation:** dedicated nodes for key material, no co-tenancy with untrusted workloads, disable SMT on signing hosts.
- **Rate limiting** dramatically raises the cost of timing attacks.
- **HSMs / TPMs** for high-value keys — but verify firmware patch level against TPM-FAIL et al.

---

## 18. Fault Injection

### 18.1 RSA-CRT Fault

Modern RSA decryption uses the Chinese Remainder Theorem (CRT):

```
m_p = c^(d mod p-1) mod p
m_q = c^(d mod q-1) mod q
m   = CRT-combine(m_p, m_q)
```

If a fault corrupts `m_p` but `m_q` is correct, then `gcd(m_faulty - c^d mod n, n)` factors `n`. A single faulty signature exposes the private key.

### 18.2 Mitigations

- **Verify before release:** re-encrypt the signature with the public key and check it matches the input hash before returning to the caller. This catches faulty CRT computation. OpenSSL does this; check your library.
- **Hardware:** use ECC-rich SDRAM, voltage/clock glitch detectors, redundant computation in the HSM.
- **Algorithmic switch:** Ed25519 has no analogue to RSA-CRT faults and is fault-tolerant by design.

### 18.3 Java/Go Behaviour

- **Go `crypto/rsa.Decrypt`** (when used via `PrivateKey.Sign` for PSS or PKCS1v15) does the verify-after-sign by default since Go 1.18.
- **JDK SunRsaSign** does the same.
- **BouncyCastle**: ensure you use `RSADigestSigner` rather than constructing CRT yourself.

> If you ever see code that performs raw CRT decryption without verification, replace it.

---

## 19. Secure Key Derivation

### 19.1 Two Distinct Use Cases

| Use Case | Primitive | Why |
|---|---|---|
| **Derive multiple keys from a high-entropy secret** (ECDH output, master key) | **HKDF** (RFC 5869) | Cheap; salt + info gives domain separation |
| **Derive a key from a low-entropy secret** (password, PIN) | **PBKDF2 / scrypt / Argon2id** | Memory- and time-hard to slow offline guessing |

### 19.2 HKDF (RFC 5869)

Two stages:

```
PRK = HMAC(salt, IKM)        // extract — concentrate entropy
OKM = HMAC(PRK, info || ctr) // expand — produce arbitrary length
```

Use `info` for **domain separation** — e.g., `info = "myapp v1 enc"` vs `info = "myapp v1 mac"` to derive separate keys for separate purposes from the same secret.

#### Go

```go
package kdf

import (
    "crypto/sha256"
    "golang.org/x/crypto/hkdf"
    "io"
)

func DeriveKeys(ikm, salt []byte) (encKey, macKey []byte, err error) {
    encKey = make([]byte, 32)
    macKey = make([]byte, 32)
    rEnc := hkdf.New(sha256.New, ikm, salt, []byte("myapp v1 enc"))
    if _, err = io.ReadFull(rEnc, encKey); err != nil { return }
    rMac := hkdf.New(sha256.New, ikm, salt, []byte("myapp v1 mac"))
    _, err = io.ReadFull(rMac, macKey)
    return
}
```

#### Java (BouncyCastle)

```java
import org.bouncycastle.crypto.digests.SHA256Digest;
import org.bouncycastle.crypto.generators.HKDFBytesGenerator;
import org.bouncycastle.crypto.params.HKDFParameters;

public class HkdfDemo {
    public static byte[] derive(byte[] ikm, byte[] salt, byte[] info, int outLen) {
        HKDFBytesGenerator g = new HKDFBytesGenerator(new SHA256Digest());
        g.init(new HKDFParameters(ikm, salt, info));
        byte[] out = new byte[outLen];
        g.generateBytes(out, 0, outLen);
        return out;
    }
}
```

JDK 24+ has `javax.crypto.KDF` with `"HKDF-SHA256"`; for older JDKs, BouncyCastle is the standard answer.

### 19.3 Password Hashing — Decision Tree

```mermaid
graph TD
    A[Need to store passwords?] -->|No| B[Don't. Use OIDC / passkeys]
    A -->|Yes| C{Compliance constraint?}
    C -->|FIPS only| D[PBKDF2-HMAC-SHA256, >= 600,000 iter]
    C -->|None| E[Argon2id]
    E --> F[OWASP 2023/2024: m=46 MiB, t=1, p=1 baseline]
    D --> G[Salt 16B random per user, store iter+salt+hash]
```

### 19.4 PBKDF2 (RFC 8018) — Tuning

| Parameter | Recommendation (2026) |
|---|---|
| PRF | HMAC-SHA-256 (or SHA-512 on 64-bit servers) |
| Salt | 16 bytes from CSPRNG, per password |
| Iterations | ≥ 600,000 for SHA-256 (OWASP 2025); ≥ 210,000 for SHA-512 |
| Output | 32 bytes |

#### Go PBKDF2

```go
import "golang.org/x/crypto/pbkdf2"
import "crypto/sha256"

func HashPwPBKDF2(pw, salt []byte) []byte {
    return pbkdf2.Key(pw, salt, 600_000, 32, sha256.New)
}
```

#### Java PBKDF2

```java
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

public class Pbkdf2 {
    public static byte[] hash(char[] pw, byte[] salt) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(pw, salt, 600_000, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                                   .generateSecret(spec).getEncoded();
        } finally {
            spec.clearPassword();
        }
    }
}
```

### 19.5 Argon2id (RFC 9106) — Preferred

Argon2id resists both GPU and ASIC cracking via memory-hardness. Parameter selection should follow **OWASP Password Storage Cheat Sheet (2023/2024)** — see also Section 2 §5.4, which uses the same numbers and must be kept in sync with this table.

| Parameter | Meaning | OWASP 2023/2024 baseline |
|---|---|---|
| `memory` | RAM in KiB | **m=46 MiB (= 47104)** baseline; alternatives `m=19 MiB`, `m=12 MiB`, `m=9 MiB`, `m=7 MiB` (lower memory ↔ higher `t`) |
| `time` (iterations) | Sequential passes | **t=1** at m=46 MiB; `t=2` at m=19 MiB; `t=3` at m=12 MiB; etc. |
| `parallelism` | Lanes (threads) | **p=1** (server-side; raise only if you reserve cores) |
| `salt` | Random | 16 bytes |
| `key length` | Output | 32 bytes |

> **Cross-reference:** Section 2 §5.4 enumerates the full OWASP option matrix. Use *the same row in both files* — if you change one, change the other. The values above match `02_algorithms.md §5.4` verbatim.

#### Go Argon2id

```go
import "golang.org/x/crypto/argon2"

func HashPwArgon2(pw, salt []byte) []byte {
    // OWASP 2023/2024 baseline: m=46 MiB (47104 KiB), t=1, p=1, keyLen=32.
    // Must match 02_algorithms.md §5.4.
    return argon2.IDKey(pw, salt, 1, 47104, 1, 32)
}
```

#### Java Argon2id (BouncyCastle)

```java
import org.bouncycastle.crypto.generators.Argon2BytesGenerator;
import org.bouncycastle.crypto.params.Argon2Parameters;

public class Argon2id {
    public static byte[] hash(byte[] pw, byte[] salt) {
        // OWASP 2023/2024 baseline: m=46 MiB, t=1, p=1. Match 02_algorithms.md §5.4.
        Argon2Parameters params = new Argon2Parameters.Builder(Argon2Parameters.ARGON2_id)
                .withSalt(salt)
                .withMemoryAsKB(47104) // 46 MiB
                .withIterations(1)
                .withParallelism(1)
                .withVersion(Argon2Parameters.ARGON2_VERSION_13)
                .build();
        Argon2BytesGenerator g = new Argon2BytesGenerator();
        g.init(params);
        byte[] out = new byte[32];
        g.generateBytes(pw, out, 0, out.length);
        return out;
    }
}
```

### 19.6 Storage Format

Store `algorithm || params || salt || hash` (the PHC string format is standard: `$argon2id$v=19$m=65536,t=3,p=2$<salt>$<hash>`). This enables:

- Algorithm upgrade (move from PBKDF2 to Argon2id).
- Parameter upgrade (raise memory cost as hardware improves).
- Re-hashing on next successful login (cheap silent migration).

### 19.7 scrypt (RFC 7914)

scrypt predates Argon2 and remains acceptable. Parameters: `N` (CPU/memory cost, e.g. `2^17`), `r` (block size, 8), `p` (parallelism, 1), `dkLen` (32).

```go
import "golang.org/x/crypto/scrypt"
key, _ := scrypt.Key(pw, salt, 1<<17, 8, 1, 32)
```

### 19.8 Pepper

A **pepper** is a server-wide secret added to passwords *before* hashing, stored in HSM or KMS — *not* in the database. If your DB is exfiltrated alone, peppered hashes resist offline cracking even with weak passwords. Implement as `HMAC(pepper, password)` then feed to Argon2id, or use `secret_data` parameter in Argon2.

### 19.9 Verifying — Constant Time

```go
import "crypto/subtle"

func VerifyArgon2(pw, salt, expected []byte) bool {
    // Same parameters as HashPwArgon2 — OWASP 2023/2024 baseline.
    actual := argon2.IDKey(pw, salt, 1, 47104, 1, 32)
    return subtle.ConstantTimeCompare(actual, expected) == 1
}
```

```java
import java.security.MessageDigest;

public static boolean verify(byte[] pw, byte[] salt, byte[] expected) {
    byte[] actual = Argon2id.hash(pw, salt);
    return MessageDigest.isEqual(actual, expected);
}
```

---

## 20. Key Takeaways

- **Name the property.** Confidentiality alone is rarely the goal. Spell out integrity, authenticity, non-repudiation, forward secrecy, and replay protection explicitly. If a property is not listed, it is not provided.
- **AEAD is the default.** Use AES-128/256-GCM or ChaCha20-Poly1305 for every new design. CBC, ECB, CTR-without-MAC, and raw RSA encryption belong in legacy migration plans, not new code.
- **Asymmetric is for key establishment and signatures, not bulk data.** Use hybrid (KEM + DEM, envelope, HPKE) for any payload beyond a single key's worth of bytes.
- **RNGs are sacred.** Always `crypto/rand` (Go) or `SecureRandom` (Java). Never `math/rand`, `java.util.Random`, `time.Now().UnixNano()`. Verify the source survives forks and container starts.
- **Nonce uniqueness or GCM dies.** Random 96-bit nonces are safe to ~2^32 messages per key. Beyond that, rotate or use XChaCha20-Poly1305 / AES-GCM-SIV.
- **Constant time is non-negotiable.** Use `crypto/subtle.ConstantTimeCompare` and `MessageDigest.isEqual`. Audit all tag and MAC comparisons.
- **Sign with Ed25519 by default.** Use RSA-PSS only when forced by interop. Never PKCS#1 v1.5 for new encryption.
- **PFS is a checkbox, not a feature.** TLS 1.3 enforces it; older protocols need explicit ciphersuite pruning.
- **Begin PQ migration now.** Long-confidentiality data is already harvest-now-decrypt-later territory. Adopt hybrid X25519+ML-KEM in TLS termination, plan PKI for ML-DSA signatures.
- **Be cryptographically agile.** Versioned ciphertext envelopes with algorithm identifiers in AAD make tomorrow's migration a config change, not a rewrite.
- **Pick the right KDF.** HKDF for high-entropy secrets, Argon2id (or PBKDF2 ≥ 600k iter under FIPS) for passwords. Pepper from HSM if your threat model includes DB exfiltration.
- **Trust libraries; verify with tests.** Roll nothing yourself. Pin allowed algorithms, reject downgrades, include fuzz and property-based tests that try malformed ciphertexts and replayed sequences.
- **Threat model first, code second.** Every primitive answers a question; the wrong primitive answers it wrongly with no compiler warning. The cost of a missing requirement is a CVE.

---

## Section 1 — Revision History

**2026-05** — Applied review fixes from `REVIEW_part1.md`:

- §15.5 Durable Nonce Counter: rewrote Go example and added a Java equivalent to (a) reload the counter from disk on startup, (b) bump by `SafetyMargin = 1_000_000` to skip past potentially-issued-but-uncommitted values, (c) check wrap **before** composing the nonce, (d) persist via atomic write-temp + rename + fsync of file and directory **before** returning the nonce, (e) populate the 4-byte fixed `instance_id` field per NIST SP 800-38D §8.2.1. Added durability caveat recommending transactional stores (SQLite WAL, etcd, Vault Transit `convergent_encryption`) and noting AES-GCM-SIV as the safer fallback when durable counters are infeasible.
- §11.1 Grover/PQC threat: corrected the quantum cost claim — Grover gives `O(2^(n/2))` preimage (SHA-256 → ~128-bit preimage), BHT collision needs `O(2^(n/3))` time *and* `O(2^(n/3))` quantum memory (impractical); AES-256 retains ~128-bit effective key-search security under Grover.
- §15.2 XChaCha20-Poly1305 nonce-safety bound: softened from "~2^96 messages, random safe" to "~2^80 random nonces before birthday-bound collision risk becomes non-trivial".
- §7.5 CVE-2022-21449 ("Psychic Signatures"): narrowed the affected range from "JDK 15–18" to **"JDK 15.0.0 through 17.0.2 and 18.0.0"**, noted JDK 7/8/11 LTS were not affected (different code path), and clarified that the fix patched verification (zero-scalar rejection), not signing.
- §7.3 ECDSA determinism: removed the inaccurate claim that Go stdlib `ecdsa.SignASN1` implements RFC 6979 byte-exact and that Java SunEC derives `k` deterministically since JDK 17. Replaced with a precise distinction — Go uses *hedged-deterministic* nonce derivation (SHA-512-based KDF, not byte-exact with RFC 6979); Java SunEC ECDSA signing remains randomized; the CVE-2022-21449 fix was for verification only. Added a summary table covering Go, BC, Java SunEC, and Ed25519.
- §19.5 Argon2id parameters: synchronised with `02_algorithms.md` §5.4 — OWASP 2023/2024 baseline `m=46 MiB (47104 KiB), t=1, p=1`. Updated the Go and Java code samples and the §19.3 decision-tree node and §19.9 verify example to match. Added an explicit cross-reference note.
- §6.2, §17.3, §19.9 constant-time comparison snippets: verified Go uses `crypto/subtle.ConstantTimeCompare` and Java uses `MessageDigest.isEqual` throughout (no `bytes.Equal` or `Arrays.equals` slip-ups in the right-way examples).

---

*End of Section 1. Continue to Section 2 — Transport & Channel Security.*
