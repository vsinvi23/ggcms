# Post-quantum cryptography: ML-KEM, ML-DSA, SLH-DSA, hybrids and migration

## Why it matters
A large fault-tolerant quantum computer running Shor's algorithm would break RSA, finite-field and elliptic-curve Diffie-Hellman, DSA, ECDSA and EdDSA. Data captured today can be decrypted later (harvest now, decrypt later, HNDL), and long-lived signatures (firmware, roots) become forgeable. PQC standards exist and are shipping in TLS and SSH; the work is inventory, hybrid deployment and agility. Treat dates and version numbers below as "verify before relying on this".

## Core ideas
- **Shor**: polynomial-time factoring and discrete log. Breaks all widely deployed public-key algorithms.
- **Grover**: quadratic speed-up for search. Halves effective symmetric key bits: AES-256 retains about 128-bit quantum strength; AES-128 about 64. HMAC and hashes with 256+ bits remain fine. No need for "AES-512".
- **CRQC**: cryptographically relevant quantum computer. Arrival date is uncertain; HNDL makes the risk current for data with long confidentiality needs.
- **KEM** (key encapsulation mechanism): `KeyGen`, `Encaps(pk) -> (ct, ss)`, `Decaps(sk, ct) -> ss`. Replaces key exchange and RSA key transport.
- **Standards (NIST, final 13 Aug 2024)**: FIPS 203 ML-KEM (Kyber), FIPS 204 ML-DSA (Dilithium), FIPS 205 SLH-DSA (SPHINCS+). FIPS 206 FN-DSA (Falcon) was in draft last I knew; verify. HQC was selected as a backup KEM in March 2025 (draft standard expected later; verify). Stateful hash-based signatures LMS/HSS and XMSS are in NIST SP 800-208.
- **Hybrid**: classical plus PQ combined so security holds if either holds.
- **Composite signature**: one signature object holding both signatures, valid only if both verify.

## How it works
### Parameter sets and sizes
| Scheme | Param | Category | Public key | Secret/decaps key | Ciphertext / signature |
|---|---|---|---|---|---|
| ML-KEM | 512 | 1 | 800 B | 1632 B | ct 768 B |
| ML-KEM | 768 | 3 | 1184 B | 2400 B | ct 1088 B |
| ML-KEM | 1024 | 5 | 1568 B | 3168 B | ct 1568 B |
| ML-DSA | 44 | 2 | 1312 B | 2560 B | sig 2420 B |
| ML-DSA | 65 | 3 | 1952 B | 4032 B | sig 3309 B |
| ML-DSA | 87 | 5 | 2592 B | 4896 B | sig 4627 B |
| SLH-DSA | SHA2-128s | 1 | 32 B | 64 B | sig 7856 B |
| SLH-DSA | SHA2-128f | 1 | 32 B | 64 B | sig 17088 B |

ML-KEM shared secret is 32 B for all sets. Compare X25519 (32 B key) and Ed25519 (64 B signature). Falcon-512 (draft FN-DSA) signatures are about 666 B with 897 B public keys but need floating-point Gaussian sampling, which is hard to implement safely.

> **Note (source conflict):** `Cryptography_Unlocked.docx` Chapter 17 gives ML-DSA-65 signatures as 3293 bytes. That was the earlier Dilithium round-3 size; FIPS 204 final is 3309 bytes.

> **Note (source conflict):** Source 7.2.2 estimates 10-20 million physical qubits for RSA-2048. Later published resource estimates (Gidney, 2025) reduced this to under one million noisy qubits for roughly a week of runtime, as I recall. Estimates keep falling; this is a reason to start now. Verify before quoting.

### Choosing algorithms
- **KEM**: ML-KEM-768 for commercial (hybrid with X25519); ML-KEM-1024 where CNSA 2.0 applies. ML-KEM-1024 is not "more secure in practice", just a higher NIST category.
- **Signatures**: ML-DSA-65 default online; ML-DSA-87 for CNSA 2.0; SLH-DSA for very long-lived or conservative roots (large signatures, slow signing; choose "s" variants when you sign rarely and verify often); LMS/XMSS for firmware where you can manage state; Falcon only if size dominates and you have a vetted implementation.
- **Signing mode**: FIPS 204 supports hedged (randomised) and deterministic signing; hedged is the default and protects against fault attacks.
- **Symmetric**: AES-256, SHA-384/512 where policy requires.

### Hybrid key exchange in TLS 1.3
```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello, key_share: X25519MLKEM768 = ML-KEM-768 ek (1184 B) || X25519 pub (32 B)
    S->>C: ServerHello, key_share: ML-KEM ct (1088 B) || X25519 pub (32 B)
    Note over C,S: shared secret = ML-KEM ss || X25519 ss, fed into the TLS 1.3 key schedule
    S->>C: Certificate (classical signature today)
```
Hybrid named group `X25519MLKEM768` has code point 0x11EC; `SecP256r1MLKEM768` is 0x11EB; `SecP384r1MLKEM1024` is 0x11ED (IETF draft `draft-ietf-tls-ecdhe-mlkem`, verify against the IANA registry). In X25519MLKEM768 the ML-KEM component comes first in both the key share and the concatenated secret. Hybrids help against HNDL, which concerns key exchange; certificate signatures need not be PQ for today's confidentiality, but PQ signature migration for PKI is slower (large certs, CA ecosystem).

> **Note (source conflict):** Source 7.12.1 lists `secp256r1mlkem768` as 0x11ED and `secp384r1mlkem1024` as 0x11EE. I believe 0x11EB and 0x11ED are correct (and the review notes flag a duplicate-codepoint problem in the TLS chapter). Do not copy codepoints from the source; verify with IANA.

> **Note (source conflict):** Source says Chrome 124 offers 0x11EC by default. Chrome 124 shipped the earlier Kyber draft group (`X25519Kyber768Draft00`, 0x6399); Chrome switched to X25519MLKEM768 in a later release (I recall 131). Verify.

> **Note (source conflict):** Source 7.11.2 writes the combiner as `ss_ECDH || ss_KEM`. For X25519MLKEM768 the order is ML-KEM first. Order matters for interoperability; use your library's group and do not reimplement.

### Library status (verify versions)
- **Go**: `crypto/mlkem` in the standard library from Go 1.24, and `crypto/tls` offers `X25519MLKEM768` by default from 1.24. There is no `golang.org/x/crypto/mldsa` package as far as I know (the source's snippet would not compile); use `github.com/cloudflare/circl` for ML-DSA and SLH-DSA.
- **Java**: JEP 452 (KEM API, JDK 21); JEP 496 (ML-KEM) and JEP 497 (ML-DSA) delivered in JDK 24. Bouncy Castle provides ML-KEM, ML-DSA, SLH-DSA, LMS. The source's heading "JEP 452 KEM API (JDK 24 GA)" mixes them; REVIEW_part1 calls JEP 496 "preview", which I believe is wrong for JDK 24. SunJSSE hybrid TLS groups: per source not shipped; use BCJSSE or a proxy; verify for your JDK.
- **OpenSSL 3.5** (April 2025): ML-KEM, ML-DSA, SLH-DSA built in; hybrid default key share. **OpenSSH**: `sntrup761x25519-sha512` default since 9.0; `mlkem768x25519-sha256` added in 9.9 and default in 10.0 (verify).
- **IPsec**: RFC 9370 (multiple key exchanges in IKEv2) and RFC 8784 (post-quantum pre-shared keys).
- **PKCS#11**: source says v3.1 added PQ mechanisms; as I recall PQ mechanisms arrived with v3.2. Verify.

### Migration plan
1. Inventory (CBOM): TLS endpoints, HSM keys, token signers, code signing, firmware, stored ciphertexts and their retention.
2. Classify by confidentiality lifetime and signature lifetime; prioritise long-lived confidentiality (HNDL) and long-lived signatures.
3. Add agility (algorithm id in envelopes; doc 15).
4. Turn on hybrid KEM in TLS, SSH, IPsec where endpoints support it; keep a rollback switch.
5. Plan PQ signatures for firmware and PKI; handle bigger certificates and handshake sizes.
6. Retire classical algorithms by policy as regulators and ecosystems allow.

## Example
ML-KEM-768 encapsulate/decapsulate in Go 1.24 (standard library, from the handbook; API checked against my memory of Go 1.24).

```go
package main

import (
    "crypto/mlkem"
    "crypto/subtle"
    "fmt"
)

func main() {
    dk, err := mlkem.GenerateKey768()
    if err != nil { panic(err) }
    ek, err := mlkem.NewEncapsulationKey768(dk.EncapsulationKey().Bytes()) // 1184 bytes on the wire
    if err != nil { panic(err) }
    ssBob, ct := ek.Encapsulate()          // ct is 1088 bytes, ss is 32 bytes
    ssAlice, err := dk.Decapsulate(ct)
    if err != nil { panic(err) }
    fmt.Println(subtle.ConstantTimeCompare(ssAlice, ssBob) == 1)
}
```
Never use the raw shared secret as a key directly in your own protocol; pass it through a KDF with context, and prefer the protocol's standard hybrid construction (TLS) over inventing a combiner.

### Handbook code sections 7.13, 7.19 and 7.22 (read in full, API check by reading only)
Nothing here was compiled or run. "API check" means comparing names with what I know of the libraries; confirm against current docs before use.

**7.13 PQC in PKI (Go with circl, Java with Bouncy Castle).** The text says composite certificates carry both keys and signatures in one object, while a parallel hybrid uses two certificates or the X.509 `subjectAltPublicKeyInfo` / `altSignatureAlgorithm` / `altSignatureValue` extensions. It estimates a CT-logged certificate growing from about 1.5 KB to 5-6 KB with ML-DSA-65 (per source), and a root migration plan of dual-issue 2025-2027, cross-signed PQ roots 2027-2030, PQ-only new roots after 2030 (a policy sketch, not a standard).
- Go snippet: generates a key with `github.com/cloudflare/circl/sign/mldsa/mldsa65` (`mldsa65.GenerateKey(rand.Reader)` returns public key, private key, error; that name is correct) and then calls `x509.CreateCertificate(rand.Reader, tmpl, tmpl, pk, sk)`.

> **Note (source conflict):** the source says circl's key "satisfies" `crypto.Signer` so `x509.CreateCertificate` accepts it. Satisfying the interface is not enough: Go's `crypto/x509` only maps RSA, ECDSA and Ed25519 public keys to signature algorithms and public-key encodings, so I expect it to fail for ML-DSA with an unsupported-key error. Also the snippet ignores the `GenerateKey` error. Treat the snippet as non-working. The portable equivalent is to build the TBSCertificate yourself (or use a library with ML-DSA X.509 support, such as Bouncy Castle or OpenSSL 3.5), then sign its DER with `sk.Sign`.

- Java snippet: `KeyPairGenerator.getInstance("ML-DSA-65", "BC")`, `JcaContentSignerBuilder("ML-DSA-65")`, `X509v3CertificateBuilder` (the six-argument constructor with issuer, serial, notBefore, notAfter, subject, SubjectPublicKeyInfo is correct) and `cert.verify(pub, "BC")`. The classes are real Bouncy Castle APIs. ML-DSA support arrived in BC 1.79 as I recall, and I am less sure that the bare string `"ML-DSA-65"` is registered as both a key-generator and signature name; if it fails, use the `MLDSAParameterSpec` route. The cert has no BasicConstraints or KeyUsage, so it is a demo, not a CA certificate. The ACME paragraph (Let's Encrypt/ZeroSSL PQ pilots, Boulder `MLDSA65` flag) is per source and unverified.

**7.19 Crypto-agility envelope (Go and Java).** Layout per source: `alg_id (1 B) | key_id (8 B) | kem_ct | nonce (12 B) | ct | tag (16 B)`, with `0x01` = X25519 + AES-256-GCM and `0x02` = ML-KEM-768 + AES-256-GCM. The key is `HKDF-SHA256(ss, info="envelope-v1")`, and the AAD is the one `alg` byte. API check: Go `crypto/mlkem` (`DecapsulationKey768.Decapsulate(ct)` returns `(ss, err)`), `crypto/ecdh` X25519 and `golang.org/x/crypto/hkdf` names are correct. Java `KeyAgreement "XDH"`, `XECPublicKeySpec` with a byte-reversed `BigInteger` (X25519 is little-endian, so the reversal is right) and `KEM.getInstance("ML-KEM-768")` with `newDecapsulator(...).decapsulate(ct)` match JDK 24 as I recall (JEP 496; verify the algorithm string). The Java HKDF written out with HMAC (zero salt, `info || 0x01`) gives the same 32-byte key as Go's `hkdf.New` with a nil salt, so the two are interoperable.

Defects in the source code (fix before copying):
- Slices `p[:32]`, `p[:1088]`, `p[:12]` are taken after only a 37-byte minimum length check, so a short envelope panics in Go and throws `BufferUnderflowException` in Java. Check the length per algorithm.
- `cipher.NewGCM(must(...))` ignores the error and `must` panics; return the error.
- Only `alg` is authenticated. The key id and `kem_ct` are not in the AAD or the KDF info, so they can be swapped without changing the derived key. Put the whole header (`alg || key_id || kem_ct`) in the AAD and the KDF info.
- Option `0x02` is pure ML-KEM, which contradicts the hybrid advice above. Add a `0x03` hybrid id (ML-KEM and X25519 secrets concatenated into the KDF) for production.
- The decryptor trusts the attacker-supplied `alg`. Pin the accepted algorithm to the key (the key id should imply the algorithm) to prevent downgrade to the weaker path.

A corrected Go `Open`, using only the APIs named above:

```go
func Open(env []byte, keyID [8]byte, dk DecapsKey) ([]byte, error) {
    const hdr = 1 + 8
    if len(env) < hdr {
        return nil, errors.New("short envelope")
    }
    alg := env[0]
    if [8]byte(env[1:hdr]) != keyID {
        return nil, errors.New("wrong key id")
    }
    var kemLen int
    switch alg {
    case AlgX25519AESGCM:
        kemLen = 32
    case AlgMLKEM768AESGCM:
        kemLen = mlkem.CiphertextSize768 // 1088
    default:
        return nil, errors.New("unknown alg")
    }
    if len(env) < hdr+kemLen+12+16 {
        return nil, errors.New("short envelope")
    }
    aad := env[:hdr+kemLen]       // alg || key_id || kem_ct
    rest := env[hdr+kemLen:]      // nonce || ct || tag

    var ss []byte
    var err error
    if alg == AlgX25519AESGCM {
        var peer *ecdh.PublicKey
        if peer, err = ecdh.X25519().NewPublicKey(aad[hdr:]); err != nil {
            return nil, err
        }
        ss, err = dk.X25519.ECDH(peer)
    } else {
        ss, err = dk.MLKEM.Decapsulate(aad[hdr:])
    }
    if err != nil {
        return nil, err
    }
    key := make([]byte, 32)
    info := append([]byte("envelope-v1/"), aad...)
    if _, err := io.ReadFull(hkdf.New(sha256.New, ss, nil, info), key); err != nil {
        return nil, err
    }
    block, err := aes.NewCipher(key)
    if err != nil {
        return nil, err
    }
    aead, err := cipher.NewGCM(block)
    if err != nil {
        return nil, err
    }
    return aead.Open(nil, rest[:12], rest[12:], aad)
}
```
(`[8]byte(env[1:hdr])` needs Go 1.20 or later. Both sides must change `info` and AAD together.) A nil `dk.X25519` or `dk.MLKEM` for the chosen algorithm should also be rejected before use.

**7.22 Working code examples.** This section is an index: items 7.22.1-7.22.7 are cross-references (ML-KEM to 7.5.5/7.5.6, ML-DSA to 7.6.4/7.6.5, SLH-DSA to 7.7.5/7.7.6, hybrid combiner to 7.11.4/7.11.5, envelope to 7.19.3/7.19.4, TLS server to 7.12.3/7.12.4, certificate to 7.13.3/7.13.4). I did not re-read those other code sections; 7.5.5 is the Go example above. Only 7.22.8 has new code: firmware signing with SLH-DSA-SHA2-128s plus an anti-rollback counter.
- Design (same in Go and Java): signed metadata is `version (4 B) | build time (8 B) | counter (8 B) | SHA-256(image) (32 B)`, big-endian, 52 bytes fixed length, so there is no delimiter ambiguity. The signature covers the metadata, which binds the image through its hash. The verifier checks `counter > lastCounter`, then the image hash, then the signature.
- Go API check: the source uses `github.com/cloudflare/circl/sign/slhdsa` with `slhdsa.PrivateKey`, `SignDeterministic(sk, msg, nil)` and `Verify(pk, msg, nil, sig)`. I cannot confirm these signatures. My recollection is that circl's `slhdsa` takes key pointers, wraps messages in a message type and takes a context argument, and the argument order of `Verify` may differ. Verify against the circl version you pin; the logic is independent of the call names.
- Java API check: Bouncy Castle `org.bouncycastle.pqc.crypto.slhdsa` (`SLHDSASigner`, `SLHDSAKeyPairGenerator`, `SLHDSAKeyGenerationParameters`, `SLHDSAParameters.sha2_128s`) matches the BC lightweight API as I recall; `init(true, sk)` without random parameters gives deterministic signing. FIPS 205 recommends hedged signing by default; deterministic signing is allowed, but with a hash-based scheme a fault during signing is the concern, so use an HSM where you can.
- Operational notes: persist `lastCounter` only after a full successful verify, and in tamper-resistant storage (fuses or a secure element), or the check is bypassable. The Java `canonical` throws if `sha256` is not 32 bytes; validate the length. SLH-DSA signatures are large (7,856 B for 128s, per table above), so size the flash slot for them. This is not a stateful scheme, so there is no index to persist on the signing side (unlike LMS/XMSS).

## Pitfalls and misconceptions
- "We have decades." Wrong for data with a 15-30 year confidentiality need.
- "Just replace RSA with ML-KEM." Premature without hybrid and agility; lattice cryptanalysis is younger.
- XOR-combining shared secrets. Use concatenation into a KDF (or the protocol's specified combiner).
- Assuming PQ signatures are drop-in: sizes and verification costs affect certificates, tokens, QR codes, embedded flash.
- Stateful signatures (LMS/XMSS) without HSM-managed state: one index reuse breaks security.
- Believing the CNSA 2.0 dates in the source; see doc 16.
- Claiming Grover makes SHA-256 collision resistance 85 bits in practice; see doc 13.
- HSM firmware claims (source lists specific HSM versions exposing ML-DSA/ML-KEM): per source, unverified.

## Interview questions
1. **What does harvest-now-decrypt-later imply?** Key exchange that protects long-lived secrets must go hybrid or PQ now, even before a CRQC exists.
2. **Why hybrid rather than pure ML-KEM today?** Hedges against unforeseen lattice cryptanalysis and implementation bugs; classical X25519 has long scrutiny; regulators in several countries expect hybrid.
3. **ML-KEM-768 versus 1024?** Category 3 versus 5; commercial TLS uses 768; CNSA 2.0 requires 1024.
4. **When use SLH-DSA over ML-DSA?** Very long-lived trust anchors and conservative assumptions; accept 8-50 KB signatures and slow signing.
5. **What is implicit rejection?** On an invalid ciphertext, Decaps returns a pseudorandom key rather than an error, so failures are not an oracle.

## Recap
- Public-key crypto must be replaced; AES-256 and SHA-2/3 stay.
- FIPS 203/204/205 are final (Aug 2024); FN-DSA and HQC follow.
- ML-KEM-768 hybrid with X25519 is the commercial TLS default; CNSA 2.0 demands ML-KEM-1024 and ML-DSA-87.
- Do not trust codepoints, dates or version claims copied from the source; verify against IANA, NIST, NSA.
- Inventory and agility come first; hybrid deployment next.
- Use library implementations; never hand-roll lattice code.

## Sources
- `Cryptography_Engineering_Handbook/07_pqc.md` sections 7.1, 7.3-7.12, 7.14-7.20; sections 7.13, 7.19 and 7.22 read in full (GAP-CRY)
- `Cryptography_Engineering_Handbook/06_ops_compliance_cases.md` A9 (PQ roadmap), `02_algorithms.md` references per REVIEW
- `Cryptography_Engineering_Handbook/REVIEW.md`, `REVIEW_part1.md`, `REVIEW_part2.md` (T1 duplicate codepoint), `REVIEW_part3.md` (A9.3, A9.5)
- `Cryptography_Unlocked.docx` Chapter 17 "Post-Quantum Cryptography"
