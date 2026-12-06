# 05 - Public-key cryptography, key exchange and signatures

## Why it matters
Asymmetric cryptography solves two problems symmetric cryptography cannot: agreeing on a key with a stranger over an open channel, and letting anyone verify who produced data. Every certificate, TLS handshake, SSH login, code signature and JWT rests on it. Its pitfalls are mostly padding choices, nonce handling and weak parameters.

## Core ideas
- **Key pair**: public key (shareable) and private key (secret).
- **Key agreement**: both sides contribute to a shared secret (Diffie-Hellman). Output must go through a KDF.
- **KEM**: key encapsulation; the sender produces `(ciphertext, shared_secret)` from the receiver's public key. RSA-KEM, ECDH-based KEMs (HPKE), ML-KEM.
- **Digital signature**: sign with the private key, verify with the public key. Provides authenticity, integrity and non-repudiation.
- **Forward secrecy (PFS)**: ephemeral key pairs per session, deleted afterwards, so theft of long-term keys does not reveal past sessions.

| Algorithm | Type | Use | Notes |
|---|---|---|---|
| RSA | Encryption/KEM and signatures | Legacy interop, certificates | 2048-bit is about 112-bit strength; 3072-bit about 128-bit |
| ECDSA (P-256, P-384) | Signature | WebPKI certificates, TLS | Needs a good per-signature nonce |
| Ed25519 / Ed448 (RFC 8032) | Signature | New designs, SSH, internal PKI | Deterministic, fast, 32-byte public key, 64-byte signature (Ed25519) |
| DH / ECDH / X25519 (RFC 7748) | Key agreement | TLS, SSH, WireGuard, Signal | Ephemeral for FS |
| ML-KEM (FIPS 203) | KEM | Post-quantum key exchange | Deployed as hybrid X25519MLKEM768 |
| ML-DSA (FIPS 204), SLH-DSA (FIPS 205) | Signature | Post-quantum | Larger keys and signatures |

## How it works
**RSA.** Public key `(n, e)` with `e = 65537` normally; private key `d` (plus CRT parameters for speed). Padding decides security:
- Encryption: OAEP (RFC 8017). With a 2048-bit key and SHA-256, the maximum message is `256 - 2*32 - 2 = 190` bytes, so RSA wraps keys, not data.
- Signatures: PSS (RFC 8017). PKCS#1 v1.5 signatures remain in existing certificates and TLS 1.2 but should not be chosen for new designs.
- Never use textbook RSA (no padding) or PKCS#1 v1.5 encryption (Bleichenbacher).
- Use separate keys for encryption and signing.

**Diffie-Hellman.**

```mermaid
sequenceDiagram
    participant A as Alice
    participant B as Bob
    A->>B: A_pub = a*G (ephemeral)
    B->>A: B_pub = b*G (ephemeral)
    Note over A,B: Both compute S = ab*G. Derive keys with HKDF(S, transcript).
```

Unauthenticated DH is vulnerable to man-in-the-middle, so the exchange must be authenticated, in TLS by a signature from the server certificate's key over the handshake transcript. Validate peer public keys (point on the curve, correct subgroup). For X25519, RFC 7748 clamps scalars; TLS 1.3 requires aborting if the computed shared secret is all zero (RFC 8446 section 7.4.2).

Finite-field DH needs at least 2048-bit groups from a known-good set (RFC 7919 `ffdhe*`); avoid custom groups (Logjam) [added background].

**Why forward secrecy works.** Static RSA key exchange (client encrypts a pre-master secret to the server's certificate key) means the long-term private key decrypts every recorded session. With ECDHE the long-term key only signs, and the ephemeral secrets are discarded. TLS 1.3 removed static RSA and static DH and makes ephemeral exchange mandatory for certificate-based handshakes.

**Signatures.** Hash then sign: `sig = Sign(sk, H(m))` (Ed25519 hashes internally with SHA-512). Verification: `Verify(pk, m, sig)`.

*ECDSA* signature `s = k^-1 (H(m) + r*d) mod n`, where `k` is a per-signature secret nonce. If `k` repeats, an attacker solves `k = (H(m1) - H(m2)) / (s1 - s2)` and then `d = (s1*k - H(m1)) / r`. Predictable or biased `k` leaks the key through lattice attacks. Real incidents: Sony PS3 (2010, constant `k`), Android Bitcoin wallets (2013, RNG failure), Minerva and TPM-FAIL (timing leaks of `k` bits). Mitigations: RFC 6979 deterministic ECDSA, hedged nonces (Go's `crypto/ecdsa` hedges), or Ed25519.

*Ed25519* derives the nonce from the private key and message with SHA-512, so there is no signing-time randomness to fail.

*Verifier bugs*: CVE-2022-21449 ("psychic signatures") let Java accept ECDSA signatures with `r = 0, s = 0` for any message (affected JDK 15 to 17.0.2 and 18; fixed in 17.0.3 and 18.0.1). Verifiers must reject `r` or `s` equal to 0 or at least the group order.

| Signature | Public key | Signature size | Notes |
|---|---|---|---|
| RSA-PSS 3072 | 384 B | 384 B | Slow sign, fast verify |
| ECDSA P-256 | 64 B | 64 B raw (about 70-72 B DER) | WebPKI default |
| Ed25519 | 32 B | 64 B | Preferred for new non-WebPKI use |
| ML-DSA-65 | 1952 B | 3309 B (final FIPS 204) | Post-quantum |
| SLH-DSA-SHA2-128s | 32 B | 7856 B | Hash-based, stateless |

> **Note (source conflict):** `01_foundations.md` lists the ML-DSA-65 signature as 3293 B, the pre-standard CRYSTALS-Dilithium value. FIPS 204 (final) gives 3309 B for ML-DSA-65 (public key 1952 B).

> **Note (source conflict):** source states RSA minimum modulus is 3072 bits "per NIST 800-57 r5". NIST treats 2048-bit RSA as acceptable (112-bit strength) for now with a planned transition away by 2030-2035; 3072 is the choice for 128-bit strength. Check current NIST guidance for your compliance regime.

**Quantum note** [added background]: Shor's algorithm breaks RSA, DH and ECC on a large quantum computer; Grover only halves symmetric and hash strength, so AES-256 and SHA-256/384 stay acceptable. Hybrid key exchange (X25519 plus ML-KEM-768) addresses "harvest now, decrypt later". The PQC details are covered in a later module doc.

![Cheat sheet panels for RSA, ECC, EdDSA, Diffie-Hellman, ML-KEM and signatures](assets/cryptography-complete-cheat-sheet.png)

The top row of the cheat sheet compares RSA (key sizes 1024 insecure, 2048 minimum, 3072 strong), ECC (P-256/384/521, ECDSA vs ECDH), EdDSA (Ed25519, Ed448), Diffie-Hellman variants (DH, DHE, ECDH, ECDHE, X25519) and post-quantum ML-KEM/ML-DSA/Falcon. Panel 5 shows the sign-then-verify flow.

## Example
X25519 key agreement then HKDF (Go 1.20+ `crypto/ecdh`):

```go
package main

import (
	"crypto/ecdh"
	"crypto/rand"
	"crypto/sha256"
	"io"

	"golang.org/x/crypto/hkdf"
)

func main() {
	a, _ := ecdh.X25519().GenerateKey(rand.Reader)
	b, _ := ecdh.X25519().GenerateKey(rand.Reader)

	sA, _ := a.ECDH(b.PublicKey()) // returns an error for all-zero output
	sB, _ := b.ECDH(a.PublicKey())
	_ = sB // equal to sA

	key := make([]byte, 32)
	r := hkdf.New(sha256.New, sA, nil, []byte("example v1 session key"))
	_, _ = io.ReadFull(r, key)
}
```

Ed25519 signing and verification (Go):

```go
pub, priv, _ := ed25519.GenerateKey(rand.Reader)
sig := ed25519.Sign(priv, []byte("message"))
ok := ed25519.Verify(pub, []byte("message"), sig) // true
```

(Imports: `crypto/ed25519`, `crypto/rand`.)

## Pitfalls and misconceptions
- Using RSA to encrypt bulk data or using PKCS#1 v1.5 for encryption.
- Same RSA key for decrypting and signing: a decryption oracle can become a signing oracle.
- Using ECDSA with a bad RNG or without deterministic/hedged nonces.
- Using the raw DH output as a key, or skipping peer-key validation.
- Unauthenticated DH is not secure against an active attacker.
- A signature is over the exact bytes hashed. Canonicalization bugs (XML signature wrapping, JSON re-serialization) let attackers sign one thing and get another accepted.
- "Public-key crypto is more secure than symmetric": it is slower and needs authenticated public keys (PKI).
- Trusting the library blindly: patch JVMs and crypto libraries (CVE-2022-21449).

## Interview questions
1. **How does Diffie-Hellman give a shared secret without sending it?** Each side combines its private scalar with the peer's public value; both obtain `ab*G`. Security rests on the discrete log problem (ECDLP for ECDH).
2. **What stops a man-in-the-middle on ECDHE?** The server signs the handshake transcript (including its ephemeral share) with its certificate key; the client verifies it against a trusted certificate.
3. **RSA-OAEP vs PKCS#1 v1.5 vs PSS?** OAEP is for encryption, PSS for signatures; v1.5 is legacy and exposed to Bleichenbacher (encryption) and structural issues (signatures).
4. **Why is ECDSA nonce reuse fatal and how do you avoid it?** Two signatures with one `k` give the private key by algebra; use RFC 6979, hedged nonces or Ed25519.
5. **What is forward secrecy and which TLS versions guarantee it?** Past sessions stay secret after long-term key theft. TLS 1.3 always (for certificate handshakes); TLS 1.2 only with ECDHE/DHE suites.

## Recap
- Hybrid model: asymmetric for key agreement and identity, symmetric for data.
- Prefer X25519/P-256 ECDHE for key exchange and always run output through HKDF.
- RSA only with OAEP (encryption) or PSS (signatures), 3072-bit for new use where policy allows.
- Prefer Ed25519 where interoperability allows; ECDSA P-256 for WebPKI.
- Nonce failures are fatal for ECDSA; Ed25519 removes the problem.
- Authenticate the key exchange, validate public keys, plan for hybrid PQ.

## Sources
- `Cryptography_Engineering_Handbook/01_foundations.md` sections 3 (RSA, DH/ECDH, ECDSA hazards), 7 (signatures, ECDSA nonce reuse, Ed25519, CVE-2022-21449), 10 (PFS), 11 (PQC summary).
- `Cryptography_Engineering_Handbook/02_algorithms.md` sections 3.1-3.9 (ECC curves, EdDSA, X25519; key sections).
- `secImg/cryptography.png` top row panels 1.1-1.5 and 5.
- Quantum note and RFC 7919 note are [added background].
