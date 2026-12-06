# Cryptography deep dive for PKI

## Why it matters
A certificate is a signature over a hash, backed by an asymmetric key pair, and the TLS handshake around it uses key exchange to get a symmetric session key. Choosing the wrong algorithm, key size or hash is how real certificate and protocol failures happen. This chapter keeps only what PKI needs; general primitives belong in [../06-Cryptography-Engineering/](../06-Cryptography-Engineering/).

## Core ideas
- **Symmetric vs asymmetric.** Symmetric ciphers (AES) are fast but need a shared key. Asymmetric schemes (RSA, ECC) have a public/private pair. PKI uses asymmetric crypto to authenticate and agree on keys, then symmetric crypto for bulk data.
- **RSA.** Security rests on the difficulty of factoring. Typical sizes: 2048 (current baseline for public certs), 3072, 4096 (roots, HSM keys). Public exponent is almost always 65537.
- **ECC (ECDSA, ECDH).** Same guarantees with much smaller keys. Common curves: P-256 (secp256r1), P-384, and Curve25519 (X25519 for key exchange, Ed25519 for signatures).
- **Hash properties.** Preimage resistance, second-preimage resistance, collision resistance. Certificates depend most on collision resistance, because the CA signs the hash of the certificate body.
- **Digital signature.** Hash the data, sign the hash with the private key; the verifier hashes the data and checks the signature with the public key. A certificate is exactly this, signed by the issuer over the TBSCertificate structure [added background].
- **Key exchange and forward secrecy.** (EC)DHE with ephemeral keys gives each session independent keys. A later compromise of the long-term certificate key does not decrypt past recorded traffic.
- **Security level, not key size,** is the comparable number across families.

## How it works
Where each primitive sits in certificate issuance and use:

```mermaid
flowchart LR
    K["Subject key pair"] --> CSR["CSR signed by subject key: proof of possession"]
    CSR --> CA["CA hashes TBSCertificate with SHA-256 and signs with CA private key"]
    CA --> Cert["Certificate"]
    Cert --> V["Verifier: hash TBS, verify signature with CA public key"]
```

**Forward secrecy.** In TLS 1.2 static RSA key exchange, the client encrypts the pre-master secret to the server's long-term public key. Anyone who later steals that private key can decrypt every recorded session. With ECDHE both sides generate fresh key pairs per handshake, derive the shared secret, then discard the ephemeral keys. The certificate's role is only authentication: it signs (or in TLS 1.3 CertificateVerify, signs the transcript) so a man in the middle cannot substitute their own ephemeral value. Anonymous DH is trivially MITM-able.

**Why hash collisions break certificates.** If an attacker finds two certificate bodies with the same hash, they get the CA to sign the harmless one and substitute the other; the signature still verifies. This killed MD5 (rogue CA certificate demonstrated in 2008) and SHA-1 (SHAttered, 2017). SHA-256 is the default; SHA-384 pairs with P-384; SHA-3 is a structural hedge.

**Algorithm comparison (security level, approximate):**

| Algorithm | Key size | Security level | Typical PKI use |
|---|---|---|---|
| RSA | 2048 / 3072 | 112 / 128 bits | Legacy-compatible TLS, roots, code signing |
| ECDSA P-256 | 256 | 128 | Modern TLS and mTLS certificates |
| ECDSA P-384 | 384 | 192 | High-assurance / government profiles |
| Ed25519 | 256 | ~128 | SSH, WireGuard, TLS 1.3 handshake; not in public Web PKI |
| SHA-256 / SHA-384 | 256 / 384 digest | 128 / 192 (collision) | Certificate signature hash |
| ML-KEM | varies | post-quantum | Hybrid key exchange in TLS |
| ML-DSA, SLH-DSA | varies | post-quantum | Emerging PQ signatures |

> **Note (source conflict):** the source table lists RSA-4096 at about 152-bit security. NIST maps 3072-bit to 128 and 7680-bit to 192; 4096-bit is commonly cited at roughly 140 bits [added background]. Treat the point as "4096 buys little margin for notable CPU cost".

**Post-quantum.** Shor's algorithm on a large fault-tolerant quantum computer breaks RSA, DH, ECDSA and ECDH (factoring and discrete log), regardless of key size. Symmetric crypto and hashes are only weakened (Grover), so doubling symmetric key length suffices [added background]. "Harvest now, decrypt later" means recorded traffic protected by classical key exchange is at risk, so key exchange migrates before signatures. NIST finalised in 2024: ML-KEM (FIPS 203, from Kyber), ML-DSA (FIPS 204, from Dilithium), SLH-DSA (FIPS 205, from SPHINCS+). Deployed pattern: hybrid, for example X25519 plus ML-KEM in TLS key exchange [added background]. Post-quantum certificates are not yet in the public Web PKI.

Migration basics from the source: inventory first, prioritise by data sensitivity and exposure window, build crypto-agility (swap algorithms without re-architecture), hybrid before pure PQ, and give long-validity high-consequence certs (code signing) earlier attention.

## Example
Go: ECDSA over P-256 with a fresh nonce handled by the standard library, and a TLS 1.3 server config that forbids the static RSA path by construction.

```go
priv, _ := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
digest := sha256.Sum256(message)
sig, _ := ecdsa.SignASN1(rand.Reader, priv, digest[:])
ok := ecdsa.VerifyASN1(&priv.PublicKey, digest[:], sig)

cfg := &tls.Config{
    MinVersion:       tls.VersionTLS13,
    CurvePreferences: []tls.CurveID{tls.X25519, tls.CurveP256},
}
```

## Pitfalls and misconceptions
- **RSA padding oracles.** Raw RSA is deterministic and malleable. Bleichenbacher (1998) showed that distinguishing valid from invalid PKCS#1 v1.5 padding leaks plaintext; ROBOT (2017) found the same bug class in modern TLS stacks. The primitive was sound; the protocol leaked a bit. Use OAEP for encryption and avoid static RSA key exchange.
- **ECDSA nonce reuse or bias reveals the private key.** Sony PS3 (2010) reused the nonce. Ed25519 derives the nonce deterministically. RFC 6979 gives deterministic ECDSA, and Go's standard library hedges the nonce with the private key and message [added background]. Never write your own nonce logic.
- **Weak randomness at key generation** produces factorable RSA keys through shared primes (seen in embedded devices).
- **"Bigger key means safer" across families.** A 256-bit EC key is roughly a 3072-bit RSA key.
- **SHA-1 and MD5 are not dead everywhere,** only where adversarial collision resistance matters, such as certificate signing.
- **"4096-bit RSA is quantum-safe."** It is not; Shor's algorithm breaks RSA at any practical size.
- Ed25519 is excellent but not accepted in public Web PKI certificates (CA/Browser Forum baseline requirements do not permit it), which is ecosystem inertia, not a technical flaw [added background].

## Interview questions
1. **Why does PKI need both symmetric and asymmetric crypto?** Asymmetric solves key distribution and authentication but is slow and size-limited; symmetric is fast for bulk data. The handshake authenticates and derives a symmetric key.
2. **Why is RSA-2048 fine but SHA-1 not?** RSA-2048 has no practical attack, while SHA-1 has practical collisions, and certificate signing relies precisely on collision resistance.
3. **What happens if an ECDSA nonce repeats?** Two signatures with the same k let an attacker solve for the private key with algebra. This happened with the PS3 firmware signing key.
4. **What does forward secrecy protect against, and why did TLS 1.3 drop static RSA?** It protects past sessions from future long-term key compromise. Static RSA decrypts every recorded session once the server key leaks, and invited Bleichenbacher-style attacks.
5. **A vendor says 4096-bit RSA is quantum-resistant. Respond.** Shor's algorithm factors RSA in polynomial time on a large quantum computer irrespective of size. Quantum resistance needs a different hardness assumption, such as ML-DSA or SLH-DSA.
6. **Plan a PQ migration for a PKI with 10-year code-signing certs.** Inventory algorithms and certs, prioritise long-lived signing and long-confidentiality data, introduce hybrid, make systems crypto-agile, and start with key exchange for harvest-now risk.

## Additional material (sections 2.1, 2.5, 2.9, 2.11, 2.12, read in gap pass)

### Why PKI needs asymmetric keys specifically (2.1)
A certificate is a public value tied to a name. That only works if the bound key can be published safely, which is true only of the public half of an asymmetric pair. Publishing a symmetric key would hand out the ability to decrypt and forge. Trapdoors: RSA multiplies primes (easy) and factoring is hard; ECC does scalar multiplication on a curve (easy) and the discrete log is hard. One-line answer: "asymmetric for identity and key agreement, symmetric for throughput." Key generation in Java: `KeyGenerator "AES"` (256) for symmetric; `KeyPairGenerator "RSA"` (2048) or `"EC"` with `secp256r1` for pairs.

### Signatures mapped onto issuance (2.5)
Two key pairs do two jobs in one certificate: the applicant's key proves possession (CSR signature, later the handshake); the CA's key proves issuance (signature over the TBSCertificate). Failure of either hash or signature scheme yields the same outcome, a certificate that verifies but should not, so requirements specify signature algorithm and hash as a pair.

```java
X509Certificate cert = /* issued certificate */;
try {
    cert.verify(caCert.getPublicKey()); // recompute digest, check CA signature over TBS
} catch (SignatureException | InvalidKeyException e) {
    // reject
}
```

> **Note (source conflict):** the source says the CA "encrypts the hash with its private key". That is a teaching shorthand. RSA signatures encode the digest in a padded structure (PKCS#1 v1.5 DigestInfo, or RSASSA-PSS) and apply the private operation; ECDSA and Ed25519 are not encryption at all (Ed25519 hashes internally, so it signs the message, not a pre-computed hash). "Sign" and "verify" are the correct terms [added background].

### Common pitfalls, extended (2.9)
- Weak entropy at generation: internet-wide scans found duplicate and factorable RSA moduli from embedded devices with poor boot-time entropy. Audit the entropy source, not only the algorithm.
- Algorithm confusion: treat signature algorithm and hash as one unit; verifiers must not accept a signature algorithm the policy did not choose.
- Downgrade: FREAK and Logjam forced export-grade parameters. The fix is removing weak options from negotiation, which TLS 1.3 did structurally.
- Key reuse across purposes (signing and encryption, or unrelated services) widens blast radius; KU/EKU extensions enforce purpose binding.
- Do not roll your own padding or protocol: use OAEP/PSS and current TLS. A 256-bit RSA key is trivially factorable while a 256-bit EC key is strong.

> **Note (source conflict):** the source lumps "signature verification confusion" under Bleichenbacher. Bleichenbacher 1998 is the PKCS#1 v1.5 encryption padding oracle; Bleichenbacher's 2006 attack forged RSA signatures against lax verifiers with exponent 3. Both are padding-handling bugs but distinct [added background].

### Whiteboard: crypto profile for a new internal CA (2.11)
Scenario: about 5,000 workload identities on 24-hour certificates, plus 5-year root and intermediates.
1. Tier by exposure window. Root and intermediates are long-lived and cascade on compromise: ECDSA P-384 or RSA-4096 with SHA-384, biased conservative.
2. Workload certificates favour volume: ECDSA P-256 with SHA-256 (small, fast, ample margin for 24 hours).
3. Say the mismatch out loud: an attacker's window on a workload key is bounded by that certificate's lifetime, not the CA's.
4. Build crypto-agility now so a hybrid or PQ signature can be added later.
5. If ECDSA rather than Ed25519 (tooling compatibility), confirm the library uses deterministic (RFC 6979) or hedged nonces from a verified CSPRNG.

### Threat model (2.12)
| Decision | Attack surface |
|---|---|
| Sign a hash | Collision lets a forged body ride a legitimate signature |
| Classical hardness assumptions | Shor breaks RSA and ECC; harvest-now-decrypt-later is active today |
| ECDSA nonce | Reuse or bias leaks the private key (PS3) |
| Long-term key also used for static key exchange | Later key theft decrypts recorded sessions |
| RSA padding and error handling | Bleichenbacher/ROBOT oracles |
| Legacy algorithms kept for compatibility | Downgrade to the weakest offered option |

Theme: most PKI failures were a padding scheme, a nonce, an RNG or a negotiation fallback around sound math.

### More interview questions
1. **What do the CA and the applicant each prove with their key pairs?** The applicant's key proves possession of the private key (CSR, handshake). The CA's key proves it vouched for the binding.
2. **Why can RSA-256 never be used but EC-256 is fine?** Factoring is sub-exponential (NFS), so RSA needs far larger keys; the best generic attack on a good curve is fully exponential.
3. **Why use different algorithms for a 24-hour leaf and a 5-year root?** Exposure window and consequence differ; leaves favour speed and size, roots favour margin.
4. **Is "encrypt the hash with the private key" an accurate description of signing?** No; it is a simplification. Use "sign" and "verify" and name the scheme (PKCS#1 v1.5, PSS, ECDSA, EdDSA).

## Recap
- Certificates are signatures over hashes; collision resistance is the property that matters.
- Use RSA 2048+ or ECDSA P-256/P-384; SHA-256 or better.
- ECDHE gives forward secrecy; the certificate only authenticates the exchange.
- ECDSA needs a safe nonce; Ed25519 avoids the problem by design.
- Compare algorithms by security level, not bit length.
- Shor breaks RSA/ECC at any size; migrate key exchange first, build crypto-agility.
- NIST 2024 PQC: ML-KEM, ML-DSA, SLH-DSA; deploy hybrid.

## Sources
- `PKI/chapters/part01-foundations/02-cryptography-deep-dive.md` sections 2.2 "RSA" (key sizes, weaknesses), 2.3 "ECC" (curves, nonce problem), 2.4 "Hashing", 2.6 "Key Exchange and Forward Secrecy", 2.7 "Algorithm Comparison Table", 2.8 "Post-Quantum Cryptography and PKI", 2.10 questions. Sections 2.1, 2.5, 2.9, 2.11, 2.12 read in the gap pass (GAP-PKI-A).
