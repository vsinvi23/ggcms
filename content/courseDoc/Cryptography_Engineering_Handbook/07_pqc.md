# Section 7 — Post-Quantum Cryptography (PQC)

> As of May 2026. All algorithm parameters, IANA codepoints, library APIs and regulatory timelines reflect the public state of the art on that anchor date. Where the standards landscape is still moving (FIPS 206, JEP 452 in non-LTS JDKs, BCJSSE PQ KEX groups), the text says so explicitly.

---

## Table of Contents

- 7.1 Why PQC — the Need
- 7.2 Quantum Computing Primer (Engineering View)
- 7.3 PQC Algorithm Families
- 7.4 NIST PQC Standardization
- 7.5 ML-KEM (FIPS 203) Deep Dive
- 7.6 ML-DSA (FIPS 204) Deep Dive
- 7.7 SLH-DSA (FIPS 205) Deep Dive
- 7.8 FN-DSA / Falcon (FIPS 206 Pending)
- 7.9 Classic McEliece
- 7.10 PQC Comparison Tables
- 7.11 Hybrid Cryptography
- 7.12 PQC in TLS 1.3
- 7.13 PQC in PKI
- 7.14 PQC in Other Protocols
- 7.15 Use Cases by Industry & Risk Class
- 7.16 PQ Migration Roadmap
- 7.17 PQC Performance & Engineering Tradeoffs
- 7.18 Common Misconceptions & Anti-patterns
- 7.19 Crypto-Agility Patterns
- 7.20 Compliance & Regulatory Landscape
- 7.21 Practical Deployment Playbook
- 7.22 Working Code Examples (Go + Java)
- 7.23 Mermaid Diagrams
- 7.24 FAQ
- 7.25 Closing — Recommended Defaults (2025–2026)
- PQC Hardening Checklist
- When to Act — Decision Tree

---

## 7.1 Why PQC — the Need

A **cryptographically relevant quantum computer (CRQC)** is a quantum machine capable of running Shor's algorithm at scale large enough to break classical public-key cryptography. The engineering question is not *whether* such a machine arrives but *whether the data we ship today will still be sensitive when it does*. That single shift in framing — from "is it real" to "what is my data lifetime vs the CRQC arrival distribution" — is what makes PQC a 2026 problem and not a 2035 problem.

### 7.1.1 What Shor and Grover Actually Break

**Shor's algorithm (1994)** factors integers and computes discrete logarithms in polynomial time on a sufficiently large fault-tolerant quantum computer. Its consequence:

- **RSA** (any modulus size): broken — factoring N reveals private key.
- **Finite-field Diffie–Hellman (DH)**: broken — discrete log over Z_p* is polynomial.
- **Elliptic-curve DH and ECDSA (P-256, P-384, X25519, Ed25519, secp256k1)**: broken — EC discrete log is polynomial.
- **DSA**: broken.

In short: **every widely deployed public-key algorithm is broken** by a CRQC of sufficient size. Estimates for "sufficient size" cluster around several million physical qubits (with current surface-code overhead, that maps to a few thousand logical qubits) to break RSA-2048 or ECC P-256. The number drops every year as better quantum-error-correction codes and algorithmic improvements are published.

**Grover's algorithm (1996)** gives a quadratic speedup for unstructured search:

- **Symmetric key brute force**: O(2^n) → O(2^(n/2)). AES-128 has 64-bit quantum security; **AES-256 has 128-bit quantum security and is considered post-quantum safe**.
- **Hash preimage**: O(2^n) → O(2^(n/2)). SHA-256 preimage drops to 128-bit quantum. SHA-384/SHA-512 remain comfortably PQ-safe.
- **Hash collision** (BHT, Brassard–Høyer–Tapp): O(2^(n/2)) → O(2^(n/3)). SHA-256 collision drops from 128-bit classical to ~85-bit quantum, which is *uncomfortably close*. SHA-384 collision sits at 128-bit quantum and is the safer choice.

> **Engineering take-away.** Symmetric crypto (AES-256, ChaCha20, SHA-384) survives with parameter tweaks. **Public-key crypto must be replaced.** Hashes used only for integrity or in HMAC keep working with full bit security (HMAC-SHA-256 is fine — Grover does not help against keyed PRFs).

### 7.1.2 CRQC Timeline — Best Public Estimates

There is no consensus single date. Reasonable bands as of May 2026, drawn from NIST IR 8547, Global Risk Institute "Quantum Threat Timeline 2024", NSA CNSA 2.0 guidance, and academic Q&A in *Nature* and *Communications of the ACM*:

| Scenario | Probability CRQC exists by | Likely earliest |
|---|---|---|
| Optimistic (industry roadmaps) | 2030–2033 | ~2032 |
| Central estimate (GRI survey median) | 2035–2040 | ~2036 |
| Conservative | 2045+ | ~2050 |

The arrival is *probabilistic*, not scheduled. A single algorithmic breakthrough (better factoring circuit, smaller surface-code distance, better magic-state distillation) compresses the timeline by years.

### 7.1.3 Harvest-Now, Decrypt-Later (HNDL)

The dominant near-term threat is not real-time decryption. It is **passive capture today, decryption later**. State-level adversaries already record encrypted traffic at scale (TLS sessions, IPsec tunnels, VPN flows, e-mail in transit, file backups). Any RSA/ECDH key exchange captured today is decryptable the moment a CRQC exists. Concrete worked examples:

- **Diplomatic cables** (50+ year secrecy): a TLS 1.3 session protecting an embassy cable in 2026, recorded by an adversary, is forward-secret only against classical attackers. ECDH key exchange = recoverable post-CRQC.
- **Health records** with 80-year subject lifetime (paediatric records, genomic data): anything you encrypt with RSA-OAEP today is a ticking clock.
- **Long-lived signed firmware** for satellites, industrial control systems, automotive ECUs (15–25 year fleets): signature *forgery* post-CRQC means signed-rollback or counterfeit-firmware attacks against deployed hardware.
- **Trade secrets / IP** in M&A escrow, court-sealed documents: secrecy windows of 20–50 years.
- **Banking transaction repudiation**: a signed authorisation today, replayed and forged 12 years later when the CRQC arrives, has legal weight if the underlying signature scheme was ECDSA.

### 7.1.4 Data Classification by Quantum-Vulnerability Lifespan

| Class | Examples | Confidentiality lifetime | Action |
|---|---|---|---|
| C1 — Ephemeral | session cookies, OTPs, short-lived JWTs | <1 day | low PQ urgency |
| C2 — Short | TLS sessions to public web apps | minutes–hours | hybrid TLS by 2026 prudent |
| C3 — Medium | OAuth refresh tokens, app data at rest | 1–5 years | begin migration now |
| C4 — Long | health records, financial archives, contracts | 10–30 years | **must** be PQ-encrypted today |
| C5 — Indefinite | state secrets, IP, genomic data | 30+ years | **already late** — PQ-encrypt aggressively |

The integrity (signature) side has its own classification: any signature on firmware or a root CA that must remain trustworthy past ~2035 needs PQ today.

---

## 7.2 Quantum Computing Primer (Engineering View)

A one-page operational mental model — sufficient to reason about PQC, *not* a physics course.

### 7.2.1 Qubits, Superposition, Entanglement

A **classical bit** is 0 or 1. A **qubit** is a unit vector in a 2-dimensional complex Hilbert space, parameterised by amplitudes α|0⟩ + β|1⟩ with |α|² + |β|² = 1. The amplitudes interfere on measurement, collapsing to 0 with probability |α|² or 1 with |β|².

- **Superposition**: a single n-qubit register holds 2^n complex amplitudes simultaneously. A quantum operation acts on all amplitudes in one step — this is the *parallelism* exploited by Shor and Grover.
- **Entanglement**: qubits whose joint state cannot be written as a tensor product of single-qubit states. Entanglement is the resource that lets quantum algorithms outperform classical ones.

### 7.2.2 Logical vs Physical Qubits — the Brutal Overhead

Real qubits are noisy. Gate error rates today (2026) sit around 10⁻³ for the best superconducting and trapped-ion systems. Running Shor requires *millions* of fault-free gate applications. The fix is **quantum error correction (QEC)**: encode 1 *logical* qubit as a redundant block of *physical* qubits.

- The **surface code** at code distance d ≈ 25 needs roughly **1,000–10,000 physical qubits per logical qubit**, depending on physical error rate.
- Breaking RSA-2048 requires roughly **4,000 logical qubits** plus magic-state factories.
- That maps to **~10–20 million physical qubits**.

Hardware as of May 2026: IBM Condor (1,121 qubits), IBM Heron (156 high-quality qubits per chip with modular interconnect), Atom Computing 1,180-atom array, IonQ Forte Enterprise (~80 algorithmic qubits), Quantinuum H2 (56 trapped ions, very high fidelity). All are *noisy intermediate-scale quantum* (NISQ) — no fault-tolerant logical qubit at the scale required for Shor. The gap from ~10³ noisy qubits today to 10⁷ fault-tolerant qubits is *years to a decade or two*, but each year shaves the requirement.

### 7.2.3 What This Means Operationally

For a defender, the question is not "how many qubits exist this quarter" but: *given the distribution of CRQC arrival times, what is the present-value loss of any data still protected by ECC/RSA*? For HNDL-vulnerable data the answer is binary: migrate.

---

## 7.3 PQC Algorithm Families

PQC schemes derive their security from problems believed hard for both classical and quantum computers. Five families dominate.

### 7.3.1 Lattice-Based

Hard problems: **Learning With Errors (LWE)**, **Module-LWE**, **Ring-LWE**, **Short Integer Solution (SIS)**, **Module-SIS**, **NTRU**. Used in **ML-KEM (Kyber)**, **ML-DSA (Dilithium)**, **FN-DSA (Falcon)**.

- *Pros*: Smallest keys/sigs among PQ families. Fast. Strong theoretical reductions to worst-case lattice problems.
- *Cons*: Larger than ECC. Side-channel sensitive (modular arithmetic, rejection sampling). Falcon uses floating-point FFT — very hard to implement constant-time.

### 7.3.2 Hash-Based Signatures

Security rests *only* on the preimage/collision resistance of an underlying hash. Used in **SLH-DSA (SPHINCS+)**, **LMS** (RFC 8554), **XMSS** (RFC 8391).

- *Pros*: Most conservative security assumptions in cryptography. SLH-DSA is stateless and bullet-proof against state-reuse pitfalls.
- *Cons*: Signatures are big (7–49 KB). Stateful schemes (XMSS, LMS) require operational care never to reuse a one-time signing index — catastrophic if violated.

### 7.3.3 Code-Based

Hard problem: decoding random linear codes. Used in **Classic McEliece**, **HQC**, **BIKE**.

- *Pros*: McEliece has 45+ years of cryptanalysis, considered very conservative.
- *Cons*: McEliece public keys are huge (~261 KB to 1.3 MB).

### 7.3.4 Multivariate Quadratic

Hard problem: solving systems of multivariate quadratic equations. Schemes: Rainbow, GeMSS.

- **Rainbow was broken in 2022** by Beullens (key recovery in ~53 hours on a laptop). The entire signature family is essentially dead for standardisation.

### 7.3.5 Isogeny-Based

Hard problem: walks on supersingular isogeny graphs. Scheme: **SIDH/SIKE**.

- **SIKE was broken in 2022** by Castryck and Decru (polynomial time on a single core). SIKE was withdrawn from NIST Round 4. CSIDH variants still under study but no NIST standard.

### 7.3.6 Summary

The two families that survived NIST standardisation are **lattices** (for KEM and most signatures) and **hash-based** (for the conservative stateless signature). Code-based persists as a backup KEM (HQC).

---

## 7.4 NIST PQC Standardization

### 7.4.1 Process Timeline

| Year | Event |
|---|---|
| 2016 | NIST PQC Project announced |
| 2017 | Round 1: 69 submissions accepted |
| 2019 | Round 2: 26 candidates |
| 2020 | Round 3: 7 finalists + 8 alternates |
| 2022 | Selections announced: **Kyber** (KEM), **Dilithium**, **Falcon**, **SPHINCS+** (signatures). Round 4 begun for backup KEMs: BIKE, HQC, Classic McEliece, SIKE (SIKE broken later that year). |
| Aug 13 2024 | **FIPS 203 (ML-KEM), FIPS 204 (ML-DSA), FIPS 205 (SLH-DSA) finalized.** |
| Mar 2025 | NIST announces **HQC** as the Round 4 backup KEM standard (draft FIPS in progress). |
| 2025–2026 | **FIPS 206 (FN-DSA / Falcon)** in draft — *pending as of May 2026*. |
| Ongoing | "PQC On-Ramp" signature competition: 14 candidates advanced to Round 2 (Oct 2024) including MAYO, SQIsign, UOV. |

### 7.4.2 What's a Standard

- **FIPS 203** — ML-KEM (formerly CRYSTALS-Kyber). Three parameter sets: ML-KEM-512, -768, -1024 at NIST security categories 1, 3, 5.
- **FIPS 204** — ML-DSA (formerly CRYSTALS-Dilithium). Three parameter sets: ML-DSA-44, -65, -87 at categories 2, 3, 5.
- **FIPS 205** — SLH-DSA (formerly SPHINCS+). Twelve parameter sets across SHA2/SHAKE × 128/192/256-bit security × small ("s") / fast ("f").
- **FIPS 206** — FN-DSA (Falcon). *Draft, expected finalization 2026.*

### 7.4.3 Naming Convention to Memorize

NIST renamed all standards to remove "marketing" names:

| Submission name | FIPS / ML name |
|---|---|
| CRYSTALS-Kyber | ML-KEM (Module-Lattice KEM) |
| CRYSTALS-Dilithium | ML-DSA (Module-Lattice DSA) |
| SPHINCS+ | SLH-DSA (Stateless Hash-Based DSA) |
| Falcon | FN-DSA (FFT over NTRU DSA) |

When reading code, libraries often still use the old names (`Kyber768`, `Dilithium3`, `SPHINCSPlus`). The wire format and constants match the FIPS-final versions if the library version is current (post Aug 2024).

---

## 7.5 ML-KEM (FIPS 203) Deep Dive

### 7.5.1 Module-LWE Intuition

LWE: given (A, b = A·s + e mod q) where s and e are small, recovering s is hard. Geometrically, b is a noisy point near the lattice spanned by A·s; recovering s is the closest-vector problem.

Module-LWE uses A as a small matrix over a ring R_q = Z_q[X]/(X^n + 1), giving compact key sizes (modules of small rank over polynomial rings) while retaining a worst-case-to-average-case reduction. ML-KEM uses q = 3329, n = 256, ring R_q = Z_3329[X]/(X^256 + 1).

### 7.5.2 Parameter Sets and Sizes

| Parameter | Category | k (rank) | Encaps key (ek) | Decaps key (dk) | Ciphertext (ct) | Shared secret (ss) |
|---|---|---|---|---|---|---|
| ML-KEM-512 | 1 | 2 | 800 B | 1632 B | 768 B | 32 B |
| ML-KEM-768 | 3 | 3 | 1184 B | 2400 B | 1088 B | 32 B |
| ML-KEM-1024 | 5 | 4 | 1568 B | 3168 B | 1568 B | 32 B |

**Recommended defaults**:
- Commercial / web: **ML-KEM-768** (hybrid with X25519).
- CNSA 2.0 / NSS: **ML-KEM-1024**.

### 7.5.3 Operations

- **KeyGen()** → (ek, dk). Sample matrix A (deterministically from a seed ρ via SHAKE-128), sample s, e small, compute t = A·s + e. ek = (ρ, t). dk includes s, ek, and a randomness z.
- **Encaps(ek)** → (ct, ss). Sample message m, compute (K, r) = G(m‖H(ek)), generate ciphertext as a noisy encryption of m under ek, derive ss = K.
- **Decaps(dk, ct)** → ss. Decrypt ct to recover m', recompute (K', r') from m', re-encrypt with r' and compare ciphertext bit-for-bit (Fujisaki–Okamoto transform). If equal, return K'; else return an implicit-reject value (hash of z and ct). This **IND-CCA2** transform is what makes ML-KEM safe for the long-lived public key.

### 7.5.4 Performance Anchor (May 2026)

On a modern x86 with AVX2:

| Op | ML-KEM-512 | ML-KEM-768 | ML-KEM-1024 |
|---|---|---|---|
| KeyGen | ~25 µs | ~40 µs | ~60 µs |
| Encaps | ~30 µs | ~50 µs | ~75 µs |
| Decaps | ~30 µs | ~50 µs | ~75 µs |

These dominate over X25519 (~30 µs scalar mul) by less than 2× and are comparable to a single RSA-2048 verify.

### 7.5.5 Go — `crypto/mlkem` (Go 1.24+)

```go
package main

import (
    "crypto/mlkem"
    "crypto/subtle"
    "fmt"
)

func main() {
    // Alice generates a decaps (private) key. The encaps (public) key is derived.
    dk, err := mlkem.GenerateKey768()
    if err != nil {
        panic(err)
    }
    ekBytes := dk.EncapsulationKey().Bytes() // 1184 bytes
    fmt.Printf("ek bytes: %d\n", len(ekBytes))

    // Bob parses Alice's ek and encapsulates a fresh shared secret.
    ek, err := mlkem.NewEncapsulationKey768(ekBytes)
    if err != nil {
        panic(err)
    }
    ssBob, ct := ek.Encapsulate() // ct 1088 bytes, ss 32 bytes

    // Alice decapsulates.
    ssAlice, err := dk.Decapsulate(ct)
    if err != nil {
        panic(err)
    }
    if subtle.ConstantTimeCompare(ssAlice, ssBob) != 1 {
        panic("shared-secret mismatch")
    }
    fmt.Printf("ML-KEM-768 ok: ss=%x ct=%d\n", ssAlice[:8], len(ct))
}
```

### 7.5.6 Java — JEP 452 KEM API (JDK 24 GA) + BC fallback

```java
import javax.crypto.KEM;
import javax.crypto.SecretKey;
import java.security.*;
import java.security.spec.NamedParameterSpec;

public final class MlKemDemo {
  public static void main(String[] args) throws Exception {
    // JDK 24+: java.security.KeyPairGenerator + javax.crypto.KEM speak ML-KEM-768.
    KeyPairGenerator kpg = KeyPairGenerator.getInstance("ML-KEM");
    kpg.initialize(NamedParameterSpec.ML_KEM_768);
    KeyPair kp = kpg.generateKeyPair();

    // Bob: encapsulate using Alice's public key.
    KEM kem = KEM.getInstance("ML-KEM-768");
    KEM.Encapsulator enc = kem.newEncapsulator(kp.getPublic());
    KEM.Encapsulated e = enc.encapsulate();          // shared key + ct
    SecretKey ssBob = e.key();
    byte[] ct       = e.encapsulation();             // 1088 bytes

    // Alice: decapsulate with her private key.
    KEM.Decapsulator dec = kem.newDecapsulator(kp.getPrivate());
    SecretKey ssAlice = dec.decapsulate(ct);

    if (!MessageDigest.isEqual(ssAlice.getEncoded(), ssBob.getEncoded()))
      throw new IllegalStateException("KEM mismatch");
    System.out.printf("ML-KEM-768 ok: ct=%d ss=%d%n",
        ct.length, ssAlice.getEncoded().length);
  }
}
```

**BouncyCastle fallback (JDK 21 LTS, BC 1.78+).** Note that the BC class exposed for the KEM result is `org.bouncycastle.crypto.SecretWithEncapsulation`, which is *not* the JCA `KEM` interface but the lower-level BC crypto provider primitive:

```java
import org.bouncycastle.crypto.SecretWithEncapsulation;
import org.bouncycastle.pqc.crypto.mlkem.*;
import org.bouncycastle.crypto.AsymmetricCipherKeyPair;

public final class MlKemBcDemo {
  public static void main(String[] args) {
    MLKEMKeyPairGenerator kpg = new MLKEMKeyPairGenerator();
    kpg.init(new MLKEMKeyGenerationParameters(
        new java.security.SecureRandom(), MLKEMParameters.ml_kem_768));
    AsymmetricCipherKeyPair kp = kpg.generateKeyPair();

    MLKEMGenerator gen = new MLKEMGenerator(new java.security.SecureRandom());
    SecretWithEncapsulation swe = gen.generateEncapsulated(kp.getPublic());
    byte[] ssBob = swe.getSecret();
    byte[] ct    = swe.getEncapsulation();

    MLKEMExtractor ext = new MLKEMExtractor((MLKEMPrivateKeyParameters) kp.getPrivate());
    byte[] ssAlice = ext.extractSecret(ct);
    if (!java.security.MessageDigest.isEqual(ssAlice, ssBob))
      throw new RuntimeException("ML-KEM mismatch");
  }
}
```

---

## 7.6 ML-DSA (FIPS 204) Deep Dive

### 7.6.1 Construction

ML-DSA is a "Fiat–Shamir with aborts" lattice signature: prover commits to short randomness y, derives a challenge c from H(commitment ‖ message), responds z = y + c·s; if z leaks the secret, *reject and resample* (rejection sampling). The result is a non-interactive zero-knowledge proof of knowledge of the small secret s, signed against m.

### 7.6.2 Parameter Sets and Sizes

| Parameter | Category | Public key | Secret key | Signature |
|---|---|---|---|---|
| ML-DSA-44 | 2 | 1312 B | 2560 B | 2420 B |
| ML-DSA-65 | 3 | 1952 B | 4032 B | 3309 B |
| ML-DSA-87 | 5 | 2592 B | 4896 B | 4627 B |

**Recommended defaults**:
- Commercial: **ML-DSA-65**.
- CNSA 2.0 / NSS: **ML-DSA-87**.

### 7.6.3 Deterministic vs Randomized

FIPS 204 supports both:
- **Deterministic** (Ed25519-style): signature is a function only of (sk, m). Good for testability and reproducible builds. Vulnerable to fault attacks that flip a bit and observe two signatures of the same message — can leak the key.
- **Hedged / randomized**: mix fresh randomness ρ' into the nonce derivation. Defends against fault injection. **Recommended default.**

The Go circl API and Java BC API both expose a `signRandomized` / `Sign(... rand io.Reader ...)` flavour.

### 7.6.4 Go — circl `sign/mldsa/mldsa65`

```go
package main

import (
    "crypto/rand"
    "fmt"
    "github.com/cloudflare/circl/sign/mldsa/mldsa65"
)

func main() {
    pk, sk, err := mldsa65.GenerateKey(rand.Reader)
    if err != nil {
        panic(err)
    }
    msg := []byte("post-quantum hello")

    // Hedged signing: pass a context (empty here) and random reader.
    sig := make([]byte, mldsa65.SignatureSize)
    if err := mldsa65.SignTo(sk, msg, nil, true, sig); err != nil {
        panic(err)
    }

    ok := mldsa65.Verify(pk, msg, nil, sig)
    fmt.Printf("ML-DSA-65 verify=%v  pk=%d sig=%d\n",
        ok, mldsa65.PublicKeySize, len(sig))

    // Serialise for transport.
    pkBytes := make([]byte, mldsa65.PublicKeySize)
    pk.MarshalBinary()
    _ = pkBytes
}
```

### 7.6.5 Java — BouncyCastle `MLDSAKeyPairGenerator`

```java
import org.bouncycastle.pqc.crypto.mldsa.*;
import org.bouncycastle.crypto.AsymmetricCipherKeyPair;
import java.security.SecureRandom;

public final class MlDsaDemo {
  public static void main(String[] args) {
    SecureRandom rng = new SecureRandom();

    MLDSAKeyPairGenerator kpg = new MLDSAKeyPairGenerator();
    kpg.init(new MLDSAKeyGenerationParameters(rng, MLDSAParameters.ml_dsa_65));
    AsymmetricCipherKeyPair kp = kpg.generateKeyPair();

    byte[] msg = "post-quantum hello".getBytes();

    MLDSASigner signer = new MLDSASigner();
    signer.init(true, new ParametersWithContext(   // hedged via ctx + rng
        new ParametersWithRandom(kp.getPrivate(), rng), new byte[0]));
    signer.update(msg, 0, msg.length);
    byte[] sig = signer.generateSignature();

    MLDSASigner v = new MLDSASigner();
    v.init(false, kp.getPublic());
    v.update(msg, 0, msg.length);
    boolean ok = v.verifySignature(sig);
    System.out.printf("ML-DSA-65 verify=%s sig=%d bytes%n", ok, sig.length);
  }
}
```

---

## 7.7 SLH-DSA (FIPS 205) Deep Dive

### 7.7.1 Why Stateless Hash-Based

SLH-DSA is built from **only** a hash function and is **stateless** (unlike XMSS / LMS, where reusing a one-time signing index leaks the key). Security rests on standard hash assumptions (preimage / collision / second-preimage). It is the **most conservative** signature standard NIST ever produced — and the right choice for things that must remain verifiable for 30+ years (firmware, root-of-trust signatures).

### 7.7.2 Construction (One Paragraph)

A hyper-tree of *Merkle trees of XMSS one-time signatures*; the leaf is a **FORS** (Forest of Random Subsets) few-time signature on a hash of the message. The signing index is selected pseudorandomly from the message and a per-key secret, making each signature standalone-verifiable from the public key (32–64 bytes) at the cost of large signatures (7–49 KB).

### 7.7.3 Parameter Sets and Sizes

| Parameter | Hash | NIST cat | Public key | Signature | KeyGen | Sign | Verify |
|---|---|---|---|---|---|---|---|
| SLH-DSA-SHA2-128s | SHA-256 | 1 | 32 B | 7,856 B | slow | very slow | very fast |
| SLH-DSA-SHA2-128f | SHA-256 | 1 | 32 B | 17,088 B | fast | fast | fast |
| SLH-DSA-SHA2-192s | SHA-256 | 3 | 48 B | 16,224 B | slow | very slow | very fast |
| SLH-DSA-SHA2-192f | SHA-256 | 3 | 48 B | 35,664 B | fast | fast | fast |
| SLH-DSA-SHA2-256s | SHA-256 | 5 | 64 B | 29,792 B | slow | very slow | very fast |
| SLH-DSA-SHA2-256f | SHA-256 | 5 | 64 B | 49,856 B | fast | fast | fast |

SHAKE-256 variants exist with identical sizes (`SLH-DSA-SHAKE-128s` …).

**"s" vs "f"**: the small ("s") variants minimise signature size at the cost of signing time (hundreds of milliseconds); "f" trades signature size up to minimise signing time. For firmware where you sign rarely but verify on every boot, **always pick "s"**. For runtime signing services, "f".

### 7.7.4 Use Case: Firmware Signing

SLH-DSA-SHA2-128s = **32-byte public key**, ~7.8 KB signature, ~10 ms verify on a microcontroller. The 7.8 KB cost is dwarfed by the protection it gives a 15-year automotive ECU. Stateful XMSS/LMS would be smaller but a single state-mismanagement bug bricks the device's trust anchor — SLH-DSA's statelessness removes that operational risk entirely.

### 7.7.5 Go — circl `sign/slhdsa`

```go
package main

import (
    "crypto/rand"
    "fmt"
    "github.com/cloudflare/circl/sign/slhdsa"
)

func main() {
    inst := slhdsa.ParamIDSHA2Small128
    pk, sk, err := slhdsa.GenerateKey(rand.Reader, inst)
    if err != nil {
        panic(err)
    }
    msg := []byte("firmware-v1.2.3 sha2-256=abcdef...")

    sig, err := slhdsa.SignDeterministic(sk, msg, nil)
    if err != nil {
        panic(err)
    }
    ok := slhdsa.Verify(pk, msg, nil, sig)
    fmt.Printf("SLH-DSA-SHA2-128s verify=%v sig=%d B (≈%.1f KiB)\n",
        ok, len(sig), float64(len(sig))/1024)
}
```

### 7.7.6 Java — BouncyCastle `SLHDSAKeyPairGenerator`

```java
import org.bouncycastle.pqc.crypto.slhdsa.*;
import org.bouncycastle.crypto.AsymmetricCipherKeyPair;
import java.security.SecureRandom;

public final class SlhDsaDemo {
  public static void main(String[] args) {
    SecureRandom rng = new SecureRandom();

    SLHDSAKeyPairGenerator kpg = new SLHDSAKeyPairGenerator();
    kpg.init(new SLHDSAKeyGenerationParameters(rng,
        SLHDSAParameters.sha2_128s));
    AsymmetricCipherKeyPair kp = kpg.generateKeyPair();

    byte[] msg = "firmware-v1.2.3 sha2-256=abcdef...".getBytes();

    SLHDSASigner s = new SLHDSASigner();
    s.init(true, kp.getPrivate());
    byte[] sig = s.generateSignature(msg);   // ~7856 B

    SLHDSASigner v = new SLHDSASigner();
    v.init(false, kp.getPublic());
    boolean ok = v.verifySignature(msg, sig);
    System.out.printf("SLH-DSA-SHA2-128s verify=%s sig=%d bytes%n",
        ok, sig.length);
  }
}
```

---

## 7.8 FN-DSA / Falcon (FIPS 206 Pending)

### 7.8.1 Why Falcon

Falcon offers **the smallest PQ signatures** (Falcon-512 sig ~666 B, Falcon-1024 ~1280 B) — close to ECDSA in wire footprint. The construction is *Hash-and-Sign over NTRU lattices*, sampled with the Gaussian sampler over an NTRU trapdoor.

### 7.8.2 Why It Is Hard to Implement

Falcon's trapdoor sampler uses **floating-point FFT** to sample short lattice vectors. Floating-point arithmetic is *notoriously hard to make constant-time*: subnormal handling, denormals-are-zero modes, FMA fusing, x87 80-bit registers, ARM NEON differences. A naïve port leaks the secret key through timing channels. Reference implementations use *emulated* fixed-point or carefully audited FP, and even then there are CVEs (e.g. timing leaks in early `pqclean` builds).

### 7.8.3 Status as of May 2026

- FIPS 206 in **draft**, finalization expected late 2026.
- Available in libraries: BouncyCastle (`FalconKeyPairGenerator`), liboqs, OpenSSL via `oqs-provider`, circl `sign/falcon`.
- **Use only if** (a) signature size is the dominant constraint and (b) you can afford an audited FP-safe implementation or you sign offline on a hardened HSM. Otherwise, **prefer ML-DSA-65** for online signing and **SLH-DSA** for archival.

### 7.8.4 Sizes (Draft)

| Parameter | Pub key | Sig (avg) |
|---|---|---|
| Falcon-512 | 897 B | ~666 B |
| Falcon-1024 | 1793 B | ~1280 B |

---

## 7.9 Classic McEliece

### 7.9.1 The Conservative KEM

Based on the difficulty of decoding random binary Goppa codes — a problem **studied continuously since 1978**. Few schemes can match that cryptanalytic track record. McEliece is the favourite of conservative-government use cases that prioritise security margin over operational cost.

### 7.9.2 Sizes That Hurt

| Parameter | Public key | Ciphertext | Shared secret |
|---|---|---|---|
| mceliece348864 | 261 KB | 96 B | 32 B |
| mceliece460896 | 524 KB | 156 B | 32 B |
| mceliece6688128 | 1,044 KB | 208 B | 32 B |
| mceliece6960119 | 1,047 KB | 194 B | 32 B |
| mceliece8192128 | 1,357 KB | 208 B | 32 B |

**261 KB to 1.3 MB public keys** are operationally hostile for TLS. Practical niche: long-lived, infrequently re-keyed offline trust anchors (e.g. classified diplomatic key exchange), or out-of-band key pinning where the key is published once and cached forever.

### 7.9.3 NIST Status

Classic McEliece remained a Round 4 candidate but **was not selected** as the on-ramp KEM standard; NIST picked **HQC** in March 2025 for its smaller keys. McEliece may still be standardised separately by ISO/IEC 18033-2 amendments, and is available in BouncyCastle, liboqs, and circl for those who need it.

---

## 7.10 PQC Comparison Tables

### 7.10.1 KEM Comparison

| Algorithm | Sec cat | Public key | Ciphertext | Shared secret | Encaps speed | Notes |
|---|---|---|---|---|---|---|
| X25519 (classical) | — | 32 B | 32 B | 32 B | ~30 µs | quantum-broken |
| ML-KEM-512 | 1 | 800 B | 768 B | 32 B | ~30 µs | weak end of PQ |
| **ML-KEM-768** | **3** | **1184 B** | **1088 B** | **32 B** | **~50 µs** | **commercial default** |
| ML-KEM-1024 | 5 | 1568 B | 1568 B | 32 B | ~75 µs | CNSA 2.0 |
| HQC-128 (R4) | 1 | 2,249 B | 4,497 B | 64 B | ~120 µs | backup KEM |
| Classic McEliece-348864 | 1 | 261 KB | 96 B | 32 B | very slow KeyGen | conservative niche |

### 7.10.2 Signature Comparison

| Algorithm | Sec cat | Pub key | Sig | Sign speed | Verify speed | Notes |
|---|---|---|---|---|---|---|
| Ed25519 (classical) | — | 32 B | 64 B | ~30 µs | ~80 µs | quantum-broken |
| ECDSA P-256 (classical) | — | 64 B | 64 B | ~30 µs | ~100 µs | quantum-broken |
| RSA-2048 (classical) | — | 256 B | 256 B | ~600 µs | ~30 µs | quantum-broken |
| ML-DSA-44 | 2 | 1312 B | 2420 B | ~120 µs | ~50 µs | TLS handshake fast |
| **ML-DSA-65** | **3** | **1952 B** | **3309 B** | **~180 µs** | **~80 µs** | **commercial default** |
| ML-DSA-87 | 5 | 2592 B | 4627 B | ~280 µs | ~120 µs | CNSA 2.0 |
| Falcon-512 (draft) | 1 | 897 B | ~666 B | ~250 µs | ~70 µs | smallest PQ sig |
| Falcon-1024 (draft) | 5 | 1793 B | ~1280 B | ~480 µs | ~140 µs | small but FP-hard |
| SLH-DSA-SHA2-128s | 1 | 32 B | 7856 B | ~300 ms | ~3 ms | firmware-friendly |
| SLH-DSA-SHA2-128f | 1 | 32 B | 17088 B | ~10 ms | ~1 ms | runtime signing |
| SLH-DSA-SHA2-256s | 5 | 64 B | 29792 B | ~1.5 s | ~5 ms | long-term archival |

### 7.10.3 Classical-vs-PQ Size Blow-Up

| Pair | Classical | PQ | Multiplier |
|---|---|---|---|
| KEM ciphertext | X25519 32 B | ML-KEM-768 1088 B | 34× |
| Sig (small) | Ed25519 64 B | Falcon-512 ~666 B | ~10× |
| Sig (lattice default) | ECDSA P-256 64 B | ML-DSA-65 3309 B | 52× |
| Sig (conservative) | RSA-2048 256 B | SLH-DSA-128s 7856 B | 30× |
| TLS server cert chain (typical 3 certs, sigs only) | ~192 B | ML-DSA-65 ≈ 9.9 KB | ~50× |

### 7.10.4 TLS 1.3 Handshake Bloat

| Configuration | Server Hello + Certificate + CertVerify (rough) |
|---|---|
| X25519 + Ed25519 chain (3 sigs + 3 ECC pubkeys) | ~1.5 KB |
| **X25519MLKEM768 + ECDSA chain** | ~3.0 KB (KEM share dominant) |
| **X25519MLKEM768 + ML-DSA-65 chain** (full PQ) | ~17–22 KB |
| X25519MLKEM768 + SLH-DSA-128s chain | ~26–35 KB |

Handshake bloat is a real performance issue on lossy mobile networks (every additional packet triples-handshake-delay if a TCP retransmit lands). The pragmatic 2026 stance: **hybrid KEM now (the cheap win); PQ signatures only once IETF's QUIC and TLS extensions for cert compression land in production**.

---

## 7.11 Hybrid Cryptography

### 7.11.1 Why Hybrid

A hybrid scheme combines a classical and a PQ algorithm such that the result is secure **as long as at least one of the two is secure**. Reasons to use it:

1. **PQ algorithms are young.** Lattice cryptanalysis is an active field; a Falcon-class break could happen. Classical X25519 has 20+ years of attack scrutiny.
2. **Regulatory hedge.** Many regulators (BSI, ANSSI, NCSC) explicitly require hybrid during transition.
3. **HNDL defence today.** A captured X25519-only handshake is exposed post-CRQC; an X25519+ML-KEM-768 handshake is safe even if Kyber is broken (assuming X25519 holds) *and* safe today against passive recording (assuming Kyber holds against future quantum).

### 7.11.2 KEM Combiner Construction

The combiner *must* be IND-CCA2 secure even if one component is broken. Standard construction (per draft-ietf-tls-hybrid-design and used by NIST's SP 800-227 draft):

```
shared_secret = KDF( ss_classical || ss_pq || ct_classical || ct_pq [|| pub_classical || pub_pq] )
```

Concrete instantiation for `X25519MLKEM768`:

```
ss = HKDF-Extract(salt = empty, IKM = ss_ECDH(X25519) || ss_KEM(ML-KEM-768))
```

Most current libraries simply *concatenate* the two shared secrets and feed the result into HKDF; this is provably secure when the underlying KEM is IND-CCA2 and the KDF is modelled as a random oracle. **Do not XOR**; XOR loses the dual-PRF property.

### 7.11.3 Composite vs Hybrid Signatures

- **Composite** (draft-ietf-lamps-pq-composite-sigs): one wire object containing both signatures, verified as `accept = verify_classical AND verify_pq`. Stronger but bigger.
- **Hybrid (parallel)**: two independent signatures bound by a common message hash and context string; the verifier picks one or both.

For X.509, the **composite** form is currently winning IETF rough consensus, encoded with OIDs like `id-MLDSA65-ECDSA-P256-SHA256`.

### 7.11.4 Go — Hybrid KEM Combiner (X25519 || ML-KEM-768)

```go
package main

import (
    "crypto/ecdh"
    "crypto/mlkem"
    "crypto/rand"
    "crypto/sha256"
    "fmt"
    "golang.org/x/crypto/hkdf"
    "io"
)

// HybridShared derives a 32-byte shared secret from an X25519 ECDH and an
// ML-KEM-768 KEM, following the draft-ietf-tls-hybrid-design combiner.
func HybridShared(ecdhSecret, kemSecret, ctxLabel []byte) ([]byte, error) {
    ikm := append(append([]byte{}, ecdhSecret...), kemSecret...)
    h := hkdf.New(sha256.New, ikm, nil /*salt*/, ctxLabel)
    out := make([]byte, 32)
    if _, err := io.ReadFull(h, out); err != nil {
        return nil, err
    }
    return out, nil
}

func main() {
    // ---- ECDH side (X25519) ----
    curve := ecdh.X25519()
    aliceECDH, _ := curve.GenerateKey(rand.Reader)
    bobECDH, _ := curve.GenerateKey(rand.Reader)
    aliceECDHss, _ := aliceECDH.ECDH(bobECDH.PublicKey())
    bobECDHss, _ := bobECDH.ECDH(aliceECDH.PublicKey())

    // ---- KEM side (ML-KEM-768) ----
    dk, _ := mlkem.GenerateKey768()
    ssBobKEM, ct := dk.EncapsulationKey().Encapsulate()
    ssAliceKEM, _ := dk.Decapsulate(ct)

    // ---- Combiner ----
    label := []byte("hybrid X25519+ML-KEM-768 v1")
    ssAlice, _ := HybridShared(aliceECDHss, ssAliceKEM, label)
    ssBob, _ := HybridShared(bobECDHss, ssBobKEM, label)
    fmt.Printf("hybrid ss match=%v len=%d\n",
        string(ssAlice) == string(ssBob), len(ssAlice))
}
```

### 7.11.5 Java — Hybrid KEM Combiner

```java
import javax.crypto.*;
import javax.crypto.spec.SecretKeySpec;
import java.security.*;
import java.security.spec.NamedParameterSpec;

public final class HybridKemDemo {

  static byte[] hkdfExtract(byte[] salt, byte[] ikm) throws Exception {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(salt.length == 0 ? new byte[32] : salt, "HmacSHA256"));
    return mac.doFinal(ikm);
  }
  static byte[] hkdfExpand(byte[] prk, byte[] info, int len) throws Exception {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(prk, "HmacSHA256"));
    byte[] out = new byte[len];
    byte[] t = new byte[0];
    int pos = 0, ctr = 1;
    while (pos < len) {
      mac.reset();
      mac.update(t); mac.update(info); mac.update((byte)ctr++);
      t = mac.doFinal();
      int n = Math.min(t.length, len - pos);
      System.arraycopy(t, 0, out, pos, n); pos += n;
    }
    return out;
  }

  public static void main(String[] args) throws Exception {
    // ---- ECDH (X25519) ----
    KeyPairGenerator xkpg = KeyPairGenerator.getInstance("XDH");
    xkpg.initialize(NamedParameterSpec.X25519);
    KeyPair a = xkpg.generateKeyPair(), b = xkpg.generateKeyPair();
    KeyAgreement ka = KeyAgreement.getInstance("XDH");
    ka.init(a.getPrivate()); ka.doPhase(b.getPublic(), true);
    byte[] ecdhSs = ka.generateSecret();

    // ---- KEM (ML-KEM-768, JEP 452 GA in JDK 24) ----
    KeyPairGenerator kpg = KeyPairGenerator.getInstance("ML-KEM");
    kpg.initialize(NamedParameterSpec.ML_KEM_768);
    KeyPair kp = kpg.generateKeyPair();
    KEM kem = KEM.getInstance("ML-KEM-768");
    KEM.Encapsulated e = kem.newEncapsulator(kp.getPublic()).encapsulate();
    SecretKey kemSs = kem.newDecapsulator(kp.getPrivate())
                         .decapsulate(e.encapsulation());

    byte[] ikm = new byte[ecdhSs.length + kemSs.getEncoded().length];
    System.arraycopy(ecdhSs, 0, ikm, 0, ecdhSs.length);
    System.arraycopy(kemSs.getEncoded(), 0, ikm, ecdhSs.length,
                     kemSs.getEncoded().length);

    byte[] prk = hkdfExtract(new byte[0], ikm);
    byte[] out = hkdfExpand(prk, "hybrid X25519+ML-KEM-768 v1".getBytes(), 32);
    System.out.printf("hybrid ss len=%d%n", out.length);
  }
}
```

---

## 7.12 PQC in TLS 1.3

### 7.12.1 The Codepoint Landscape (IANA TLS Supported Groups, May 2026)

| Group | Codepoint | Meaning |
|---|---|---|
| `x25519` | 0x001D | classical |
| `secp256r1` | 0x0017 | classical |
| `secp384r1` | 0x0018 | classical |
| **`X25519MLKEM768`** | **0x11EC** | **hybrid — current production default** |
| `secp256r1mlkem768` | 0x11ED | hybrid alt |
| `secp384r1mlkem1024` | 0x11EE | hybrid CNSA-aligned |

These supersede earlier experimental codepoints (`X25519Kyber768Draft00` 0x6399, etc.) that Cloudflare and Chrome used in 2023–2024. Anything new in 2026 should target **0x11EC**.

### 7.12.2 Deployment Status (May 2026)

- **Cloudflare**: 0x11EC enabled by default on all reverse-proxied domains since late 2024.
- **Google Chrome 124+**: 0x11EC offered by default; telemetry shows >40% of HTTPS connections to Google front-ends use it.
- **Apple**: macOS Sequoia and iOS 18 use 0x11EC for iCloud and many system services.
- **Microsoft Edge**: enabled in 2025; Azure Front Door supports hybrid.
- **Firefox 128+**: hybrid behind pref, default-on for nightly.
- **Server-side OpenSSL 3.5+**: ships hybrid groups in stock build; older 3.x via `oqs-provider`.
- **NGINX**: native support via OpenSSL 3.5+.
- **Java**: `SunJSSE` does **not** yet ship hybrid TLS groups as of May 2026; production Java servers must use **BCJSSE** or front Java services with NGINX/Envoy.

### 7.12.3 Go 1.24+ — Hybrid TLS Server

```go
package main

import (
    "crypto/tls"
    "log"
    "net/http"
)

func main() {
    cert, err := tls.LoadX509KeyPair("server.crt", "server.key")
    if err != nil {
        log.Fatal(err)
    }
    cfg := &tls.Config{
        MinVersion:   tls.VersionTLS13,
        Certificates: []tls.Certificate{cert},
        // X25519MLKEM768 is the IANA-blessed hybrid group.
        CurvePreferences: []tls.CurveID{
            tls.X25519MLKEM768, // 0x11EC, Go 1.24+
            tls.X25519,         // fallback for clients without PQ
            tls.CurveP256,
        },
    }
    srv := &http.Server{
        Addr:      ":8443",
        TLSConfig: cfg,
        Handler:   http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
            w.Write([]byte("PQ hello over TLS 1.3 hybrid\n"))
        }),
    }
    log.Fatal(srv.ListenAndServeTLS("", ""))
}
```

### 7.12.4 Java — BCJSSE Hybrid Server

```java
import java.security.Security;
import javax.net.ssl.*;
import org.bouncycastle.jsse.provider.BouncyCastleJsseProvider;
import org.bouncycastle.jce.provider.BouncyCastleProvider;

public final class BcJsseHybridServer {
  public static void main(String[] args) throws Exception {
    Security.insertProviderAt(new BouncyCastleProvider(), 1);
    Security.insertProviderAt(new BouncyCastleJsseProvider(), 2);

    char[] pw = "changeit".toCharArray();
    java.security.KeyStore ks = java.security.KeyStore.getInstance("PKCS12");
    try (var in = new java.io.FileInputStream("server.p12")) { ks.load(in, pw); }
    KeyManagerFactory kmf = KeyManagerFactory.getInstance("PKIX", "BCJSSE");
    kmf.init(ks, pw);

    SSLContext ctx = SSLContext.getInstance("TLSv1.3", "BCJSSE");
    ctx.init(kmf.getKeyManagers(), null, null);

    SSLServerSocketFactory ssf = ctx.getServerSocketFactory();
    try (SSLServerSocket s = (SSLServerSocket) ssf.createServerSocket(8443)) {
      // BCJSSE exposes hybrid named groups via system property:
      // -Dorg.bouncycastle.jsse.client.namedGroups=X25519MLKEM768,x25519
      s.setEnabledProtocols(new String[] { "TLSv1.3" });
      System.out.println("BCJSSE hybrid server :8443");
      try (var conn = s.accept()) {
        conn.getOutputStream().write(
          "HTTP/1.1 200 OK\r\nContent-Length:3\r\n\r\nhi\n".getBytes());
      }
    }
  }
}
```

Set `-Dorg.bouncycastle.jsse.server.namedGroups=X25519MLKEM768,x25519,secp256r1` on the JVM. BCJSSE understands `X25519MLKEM768` since BC-JSSE 1.78+.

---

## 7.13 PQC in PKI

### 7.13.1 Encoding: Composite vs Hybrid Certificates

Two competing approaches for cross-signed transition certificates:

- **Composite** (single subjectPublicKeyInfo / signatureAlgorithm with both keys / sigs inside; OID `id-MLDSA65-ECDSA-P256-SHA256` etc.). One cert that validates both ways. Cleaner, larger.
- **Parallel hybrid**: two certs (one classical, one PQ) for the same subject, selected based on TLS extension; or one cert with a non-critical `subjectAltPublicKeyInfo` + `altSignatureAlgorithm` + `altSignatureValue` per X.509 amendment 5 / ITU-T X.509 (2019).

CT log impact: ML-DSA-65 signatures are 3.3 KB; a typical CT-logged cert grows from ~1.5 KB to ~5–6 KB → ~3–4× CT log storage costs. Major CT operators (Google Argon, Sectigo Sabre) already plan storage capacity expansion.

### 7.13.2 CA Hierarchy Migration

Root CAs are signed and trusted **decades** ahead. A 25-year root issued in 2024 with ECDSA P-384 is *exposed* to CRQC forgery during its life. The pragmatic plan:

1. **2025–2027**: dual-issue subordinate / TLS server certs (classical-only + composite PQ).
2. **2027–2030**: re-issue cross-signed PQ roots; OEM trust stores update.
3. **2030+**: new roots PQ-only; classical roots phase out as devices update.

### 7.13.3 Go — Self-Signed ML-DSA-65 Certificate via circl

```go
package main

import (
    "crypto/rand"
    "crypto/x509"
    "crypto/x509/pkix"
    "encoding/pem"
    "math/big"
    "os"
    "time"

    "github.com/cloudflare/circl/sign/mldsa/mldsa65"
)

func main() {
    pk, sk, _ := mldsa65.GenerateKey(rand.Reader)

    tmpl := &x509.Certificate{
        SerialNumber: big.NewInt(1),
        Subject:      pkix.Name{CommonName: "pq.example"},
        NotBefore:    time.Now(),
        NotAfter:     time.Now().Add(365 * 24 * time.Hour),
        KeyUsage:     x509.KeyUsageDigitalSignature | x509.KeyUsageCertSign,
        IsCA:         true,
        BasicConstraintsValid: true,
    }
    // x509.CreateCertificate accepts any signer.Interface that implements
    // crypto.Signer; circl's mldsa65 key satisfies it as of v1.5+.
    der, err := x509.CreateCertificate(rand.Reader, tmpl, tmpl, pk, sk)
    if err != nil {
        panic(err)
    }
    pem.Encode(os.Stdout, &pem.Block{Type: "CERTIFICATE", Bytes: der})
    _ = pk
}
```

### 7.13.4 Java — ML-DSA-65 CSR + Self-Signed Cert (BouncyCastle)

```java
import org.bouncycastle.asn1.x500.X500Name;
import org.bouncycastle.cert.X509v3CertificateBuilder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.bouncycastle.operator.ContentSigner;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;
import org.bouncycastle.pkcs.PKCS10CertificationRequest;
import org.bouncycastle.pkcs.jcajce.JcaPKCS10CertificationRequestBuilder;

import java.math.BigInteger;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.Date;

public final class MlDsaCertDemo {
  public static void main(String[] args) throws Exception {
    Security.addProvider(new BouncyCastleProvider());

    KeyPairGenerator kpg = KeyPairGenerator.getInstance("ML-DSA-65", "BC");
    KeyPair kp = kpg.generateKeyPair();

    X500Name dn = new X500Name("CN=pq.example, O=PQ Demo");

    // ---- CSR ----
    PKCS10CertificationRequest csr =
        new JcaPKCS10CertificationRequestBuilder(dn, kp.getPublic())
            .build(new JcaContentSignerBuilder("ML-DSA-65").setProvider("BC")
                .build(kp.getPrivate()));
    System.out.println("CSR bytes: " + csr.getEncoded().length);

    // ---- Self-signed cert ----
    long now = System.currentTimeMillis();
    X509v3CertificateBuilder cb = new X509v3CertificateBuilder(
        dn, BigInteger.ONE, new Date(now), new Date(now + 365L*86400_000),
        dn,
        org.bouncycastle.asn1.x509.SubjectPublicKeyInfo
            .getInstance(kp.getPublic().getEncoded()));
    ContentSigner signer = new JcaContentSignerBuilder("ML-DSA-65")
        .setProvider("BC").build(kp.getPrivate());
    X509Certificate cert = new JcaX509CertificateConverter()
        .setProvider("BC").getCertificate(cb.build(signer));
    cert.verify(kp.getPublic(), "BC");
    System.out.printf("ML-DSA-65 cert OK, encoded=%d bytes%n",
        cert.getEncoded().length);
  }
}
```

ACME with PQ: Let's Encrypt and ZeroSSL ran public PQ pilots in late 2025. Boulder added `MLDSA65` issuance behind a feature flag; production rollout follows once CT logs and major browser trust stores ingest ML-DSA-signed certificates.

---

## 7.14 PQC in Other Protocols

### 7.14.1 SSH

- OpenSSH 9.0+ defaulted to **`sntrup761x25519-sha512@openssh.com`** (hybrid Streamlined NTRU Prime + X25519).
- OpenSSH 9.9+ (Oct 2024) added **`mlkem768x25519-sha256`** as an additional hybrid KEX.
- Migration path: keep `sntrup761x25519` enabled for compatibility, add `mlkem768x25519` once your fleet supports it.

### 7.14.2 IPsec / IKEv2

- **RFC 8784** (Dec 2020) defined Post-Quantum Pre-Shared Keys (PQ-PSK) injected into IKEv2 key derivation — a transitional defence.
- **RFC 9370** (May 2023) defined the "Multiple Key Exchanges" extension for IKEv2 — chain up to 7 KEX (e.g. ECDH followed by ML-KEM).
- All major IPsec stacks (strongSwan 5.9.13+, libreswan 4.15+) support ML-KEM hybrid via RFC 9370.

### 7.14.3 S/MIME and CMS

- IETF LAMPS WG draft `draft-ietf-lamps-pq-composite-sigs` and `draft-ietf-lamps-cms-mldsa` define composite ML-DSA-65 + ECDSA-P256 algorithm identifiers for CMS / S/MIME.
- Outlook, Thunderbird, and Apple Mail PQ pilots in 2026; production switch tied to enterprise CA support.

### 7.14.4 Code Signing

- **SLH-DSA preferred** — statelessness, conservative security, perfectly long-lived.
- Microsoft Authenticode roadmap (PowerShell signed scripts, MSIX): SLH-DSA-SHA2-128s for code signing certificates, composite with RSA/ECDSA during transition.
- Apple notarisation: ML-DSA-65 trial for developer ID 2026.

### 7.14.5 JOSE / JWT

- **`draft-ietf-cose-pq-pqc`** defines algorithm identifiers:
  - JWS / JWA: `ML-DSA-44`, `ML-DSA-65`, `ML-DSA-87`, `SLH-DSA-SHA2-128s`, etc.
  - JWE alg: `ML-KEM-768`.
- Nimbus-jose-jwt, jose-jwt (Go via `square/go-jose` v4) have early PQ branches as of 2026.

---

## 7.15 Use Cases by Industry & Risk Class

| Sector | Recommended algorithms (KEM / sig) | Hybrid? | Deployment urgency | Notes |
|---|---|---|---|---|
| Critical infrastructure (utilities, SCADA) | ML-KEM-1024 / ML-DSA-87 | Yes | High | 20–40 year asset lifetime |
| Defense / CNSA 2.0 NSS | **ML-KEM-1024 / ML-DSA-87** | **No (PQ-only by 2030)** | Mandatory | NSA CNSA 2.0 directive |
| Financial services (banking, payments) | ML-KEM-768 / ML-DSA-65 (composite with ECDSA) | Yes | High | regulator-driven, ECB & FFIEC |
| Healthcare (EHR, genomics) | ML-KEM-768 / ML-DSA-65 + SLH-DSA for archives | Yes | High | data lifetime 30+ years |
| Government identity / eMRTD passports | ML-DSA-65 + ECDSA composite | Yes | Medium | ICAO 9303 PQ amendments 2025–2027 |
| Telecom 5G AKA | ML-KEM-768 (hybrid X25519) | Yes | Medium | 3GPP Release 19 study |
| Cloud SaaS / web apps | X25519MLKEM768 / classical sig (today), ML-DSA later | Yes (KEM); No (sig yet) | Medium | TLS hybrid is free win |
| IoT firmware (10–15 year fleets) | **SLH-DSA-128s for code sig**, ML-KEM-768 if KEM in use | Yes | High | statelessness essential |
| Generic code signing | SLH-DSA-SHA2-128s (or 192s for ultra-long) | Yes | High | conservative + long-lived |
| Document signing (eIDAS QSigC) | ML-DSA-65 composite ECDSA | Yes | Medium | eIDAS 2.0 PQ readiness |
| Long-term archival / WORM | SLH-DSA-256s + AES-256-GCM | Yes | High | archive lifetime = decades |

---

## 7.16 PQ Migration Roadmap

### 7.16.1 The Five Phases

1. **Inventory (CBOM)** — discover every use of cryptography: TLS endpoints, HSM keys, JWT signers, code-signing certs, KMIP entries, embedded firmware. Output: a **Cryptographic Bill of Materials**.
2. **Crypto-agility abstraction** — refactor code so the algorithm is *data* (a 1-byte alg tag in the envelope), not *code* (a hard-wired call to `RSA.encrypt`). See §7.19.
3. **Hybrid deployment** — turn on hybrid KEM in TLS, IPsec, SSH; offer composite signatures alongside classical for clients that understand them.
4. **PQ-only greenfield** — new systems built after 2027 ship PQ-only by default; classical only when interoperating with legacy.
5. **Classical deprecation** — turn off classical algorithms by policy; remove from trust stores; deprecate code paths.

### 7.16.2 Timeline Anchors

| Year | NSA CNSA 2.0 | Commercial Best Practice |
|---|---|---|
| 2025 | hybrid PQ allowed | hybrid TLS / IPsec / SSH being enabled |
| 2027 | NSS hybrid where supported | hybrid the default for new builds |
| 2030 | **PQ-only preferred** for SW/FW signing, NSS | PQ signatures in CT logs, code-signing |
| 2031 | ML-KEM mandatory in NSS networks | PQ-only greenfield |
| **2033** | **classical disabled for NSS sw/fw signing** | classical TLS deprecation begins |
| **2035** | **classical disabled across NSS** | major browsers warn on classical-only TLS |

(NSM-10 dates from May 2022; CNSA 2.0 dates per NSA "Commercial National Security Algorithm Suite 2.0" v1.1, 2024.)

---

## 7.17 PQC Performance & Engineering Tradeoffs

### 7.17.1 Latency, Throughput, Bandwidth

- **CPU.** ML-KEM-768 and ML-DSA-65 are CPU-cheap on x86 (AVX2) — handshakes <200 µs end-to-end. SLH-DSA signing is the only outlier at hundreds of ms (a function of the FORS tree depth).
- **Bandwidth.** The dominant cost. Hybrid handshakes add 1–2 KB; full PQ signature chains add 10–20 KB. On a typical mobile RTT of 80 ms with packet loss 1%, a 20 KB Server Hello (15 packets) increases handshake completion latency by ~150–250 ms when one packet drops. Mitigation: TLS Certificate Compression (RFC 8879) with Brotli — ML-DSA sigs compress poorly (high-entropy), but cert fields and OIDs compress well.
- **Throughput.** ML-DSA verify at ~80 µs sustains ~12k verifies/sec/core, broadly equivalent to RSA-2048 verify.

### 7.17.2 Memory and CPU on Constrained Devices

| Device | Notes |
|---|---|
| Cortex-M4 (Pi Pico-class) | ML-KEM-768 keygen ~10 ms, encaps ~5 ms — viable. SLH-DSA-128s verify ~50 ms — viable. SLH-DSA sign 1–3 s — only for offline. |
| Cortex-M0 / 8-bit AVR | Lattice ops sit awkwardly; SLH-DSA verify is the realistic fit. |
| Smart card (Java Card 3.1+) | Vendor-provided SLH-DSA / ML-DSA applets shipping in 2025. ML-KEM landing 2026. |
| Server (x86 AVX-512) | All ops trivial. ML-DSA-65 verify ~50 µs. |

### 7.17.3 Constant-Time Implementation on Lattices

Lattice schemes have **rejection sampling** (ML-DSA), **NTT (number-theoretic transform)**, and **centered binomial sampling** (ML-KEM). All of these branch or array-index on secret data when written naïvely. Production implementations:

- Use **NTT** that operates on full polynomials with fixed loop bounds.
- Sample using **bit-sliced** routines with no data-dependent branching.
- For ML-DSA, rejection re-runs whole signature computation rather than peeking and branching.

Reference implementations from `pq-crystals` are constant-time; **never roll your own**.

### 7.17.4 Side-Channel Attacks Specific to Lattices

- **Power analysis (DPA) on NTT butterflies**: leaks polynomial coefficients. Defence: masked NTT (Heinz et al., 2022).
- **Cache timing on the secret polynomial s**: defence: load secret into vector registers and avoid table lookups indexed by secret values.
- **Fault injection on rejection sampling**: a single bit flip during rejection check can leak a coefficient. Defence: redundant verification of the final signature against the public key before output.
- **Decapsulation oracle attacks (Plaintext-Checking)**: any leakage of "did decapsulation succeed before the implicit-reject" defeats IND-CCA2. Defence: identical control flow whether the FO check passes or fails.

### 7.17.5 Hardware Acceleration as of May 2026

- **AVX2 / AVX-512** — production-grade lattice kernels in `pq-crystals`, `libpqclean`, OpenSSL `oqs-provider`.
- **ARM SVE / SVE2** — kernels landed in 2024; ARM Neoverse V2 / Cortex-X series accelerate ML-KEM by 2–3× over scalar.
- **RISC-V Vector** — early ports, ML-KEM in `riscv-pq` repo.
- **Dedicated PQ ASICs** — Rambus, Synopsys offer ML-KEM/ML-DSA IP cores for ASIC/FPGA; first commercial HSMs (Thales Luna 7 firmware 7.7+, Entrust nShield 13.4+) expose ML-DSA-65 and ML-KEM-768 in 2025–2026.

---

## 7.18 Common Misconceptions & Anti-patterns

1. **"We have decades — no need to act."** Wrong for HNDL-vulnerable data (C4/C5 in §7.1.4). Anything you encrypt today with classical KEX, captured today, is recoverable post-CRQC. The horizon for *protected* data, not the CRQC date, is what matters.
2. **"Just switch to ML-KEM, drop classical."** Premature. Lattice cryptanalysis is young. Hybrid is the regulator-blessed transitional default for a reason.
3. **"Bigger keys always more secure."** No. ML-KEM-1024 is *not* meaningfully more secure than ML-KEM-768 against any known classical or quantum attack — it is just at NIST category 5 vs 3. Use 1024 only if regulation (CNSA 2.0) demands it.
4. **"Wait for FIPS validation."** ML-KEM (FIPS 203), ML-DSA (FIPS 204), SLH-DSA (FIPS 205) **are FIPS-finalised since Aug 2024**. FIPS 140-3 module validations of vendor implementations are landing through 2025–2026. Argument no longer holds.
5. **"PQ signatures are interchangeable."** They are not. SLH-DSA is conservative but slow and big; ML-DSA is fast but lattice-young; Falcon is small but FP-fragile. Pick by use case (see §7.15).
6. **"Composite and hybrid mean the same thing."** No. **Composite** = one wire object containing both; **hybrid (parallel)** = two distinct objects, possibly verified independently. Both are "PQ + classical", but the wire format and verification semantics differ.
7. **"I'll implement ML-KEM myself for performance."** Don't. Constant-time lattice implementation is research-grade engineering. Use `crypto/mlkem` (Go), JEP 452 (Java), `liboqs`, BouncyCastle.
8. **"PQ signatures are too big for HSMs."** Modern HSMs handle multi-KB blobs fine; the bottleneck is the older PKCS#11 v2.40 spec that capped some attribute sizes. PKCS#11 v3.1 (2023) defines PQ mechanisms and lifts size caps.
9. **"Hybrid doubles my attack surface."** A vulnerability in *either* component must be exploitable in the *combiner* to break security — and combiners are constructed to require breaking *both*. The attack surface is the union of code, but the security is the intersection.
10. **"AES needs to grow to AES-512."** No. AES-256 has 128-bit quantum security, equivalent to AES-128 classically — well above any practical break threshold.

---

## 7.19 Crypto-Agility Patterns

### 7.19.1 Principles

- **Algorithm identifiers are first-class data**, not constants. Every ciphertext, signature, certificate, JWT header carries a `alg` field.
- **Versioned envelopes.** A 1-byte (or larger) algorithm tag at the start of every blob tells the decoder which code path to take.
- **Library indirection.** Application code calls `cryptoengine.Decrypt(envelope)` — never `aesGcm.Open(...)` directly.
- **Key IDs**, not raw key bytes, in transport headers. Resolution to the actual material happens behind the abstraction.
- **Negotiation defaults**. Prefer mutual capability discovery over hard-coded.

### 7.19.2 Envelope Schema (CBOR / Compact Binary)

```
[
  alg_id   : uint8   ; 0x01=X25519+AES-256-GCM, 0x02=ML-KEM-768+AES-256-GCM
  key_id   : bytes(8)
  kem_ct   : bytes(var)   ; 32 bytes for X25519; 1088 for ML-KEM-768
  nonce    : bytes(12)
  ct       : bytes(var)
  tag      : bytes(16)
]
```

### 7.19.3 Go — Crypto-Agility Envelope (Handles Both Paths)

```go
package envelope

import (
    "crypto/aes"
    "crypto/cipher"
    "crypto/ecdh"
    "crypto/mlkem"
    "crypto/rand"
    "crypto/sha256"
    "encoding/binary"
    "errors"
    "golang.org/x/crypto/hkdf"
    "io"
)

const (
    AlgX25519AESGCM    byte = 0x01
    AlgMLKEM768AESGCM  byte = 0x02
)

type DecapsKey struct {
    X25519 *ecdh.PrivateKey
    MLKEM  *mlkem.DecapsulationKey768
}

func deriveKey(ss []byte, info string) []byte {
    out := make([]byte, 32)
    h := hkdf.New(sha256.New, ss, nil, []byte(info))
    _, _ = io.ReadFull(h, out)
    return out
}

func Open(env []byte, keyID [8]byte, dk DecapsKey) ([]byte, error) {
    if len(env) < 1+8+12+16 {
        return nil, errors.New("short envelope")
    }
    alg := env[0]
    p := env[1:]
    var got [8]byte
    copy(got[:], p[:8])
    if got != keyID {
        return nil, errors.New("wrong key id")
    }
    p = p[8:]
    var kemCt []byte
    var ss []byte
    switch alg {
    case AlgX25519AESGCM:
        kemCt = p[:32]; p = p[32:]
        peer, err := ecdh.X25519().NewPublicKey(kemCt)
        if err != nil { return nil, err }
        ss, err = dk.X25519.ECDH(peer)
        if err != nil { return nil, err }
    case AlgMLKEM768AESGCM:
        kemCt = p[:1088]; p = p[1088:]
        var err error
        ss, err = dk.MLKEM.Decapsulate(kemCt)
        if err != nil { return nil, err }
    default:
        return nil, errors.New("unknown alg")
    }
    nonce := p[:12]
    ct := p[12:]
    aead, _ := cipher.NewGCM(must(aes.NewCipher(deriveKey(ss, "envelope-v1"))))
    return aead.Open(nil, nonce, ct, []byte{alg})
}
func must(b cipher.Block, err error) cipher.Block { if err != nil { panic(err) }; return b }
var _ = binary.BigEndian
```

### 7.19.4 Java — Crypto-Agility Envelope

```java
import javax.crypto.*;
import javax.crypto.spec.*;
import java.security.*;
import java.security.spec.NamedParameterSpec;
import java.nio.ByteBuffer;

public final class Envelope {
  public static final byte ALG_X25519_AES = 0x01;
  public static final byte ALG_MLKEM_AES  = 0x02;

  public static byte[] open(byte[] env, byte[] keyId,
                            KeyPair x25519Kp, KeyPair mlkemKp) throws Exception {
    ByteBuffer bb = ByteBuffer.wrap(env);
    byte alg = bb.get();
    byte[] kid = new byte[8]; bb.get(kid);
    if (!java.util.Arrays.equals(kid, keyId)) throw new IllegalArgumentException("kid");

    byte[] ss;
    switch (alg) {
      case ALG_X25519_AES: {
        byte[] peer = new byte[32]; bb.get(peer);
        KeyAgreement ka = KeyAgreement.getInstance("XDH");
        ka.init(x25519Kp.getPrivate());
        ka.doPhase(KeyFactory.getInstance("XDH")
            .generatePublic(new java.security.spec.XECPublicKeySpec(
              NamedParameterSpec.X25519,
              new java.math.BigInteger(1, reverse(peer)))), true);
        ss = ka.generateSecret(); break;
      }
      case ALG_MLKEM_AES: {
        byte[] ct = new byte[1088]; bb.get(ct);
        KEM kem = KEM.getInstance("ML-KEM-768");
        ss = kem.newDecapsulator(mlkemKp.getPrivate()).decapsulate(ct).getEncoded();
        break;
      }
      default: throw new IllegalArgumentException("alg=" + alg);
    }
    byte[] nonce = new byte[12]; bb.get(nonce);
    byte[] ct = new byte[bb.remaining()]; bb.get(ct);

    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(new byte[32], "HmacSHA256"));
    byte[] prk = mac.doFinal(ss);
    mac.init(new SecretKeySpec(prk, "HmacSHA256"));
    mac.update("envelope-v1".getBytes()); mac.update((byte)1);
    byte[] aesKey = java.util.Arrays.copyOf(mac.doFinal(), 32);

    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
    c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(aesKey, "AES"),
           new GCMParameterSpec(128, nonce));
    c.updateAAD(new byte[]{alg});
    return c.doFinal(ct);
  }

  static byte[] reverse(byte[] in) {
    byte[] o = in.clone();
    for (int i=0,j=o.length-1;i<j;i++,j--){byte t=o[i];o[i]=o[j];o[j]=t;}
    return o;
  }
}
```

---

## 7.20 Compliance & Regulatory Landscape

| Source | Document | Stance (May 2026) |
|---|---|---|
| US NSA | **CNSA 2.0** (2022, updated 2024) | ML-KEM-1024 + ML-DSA-87 mandatory for NSS by 2035 |
| US White House | **NSM-10** (May 2022) | directs PQ migration of NSS |
| US OMB | **M-23-02** | requires inventory of cryptographic systems |
| US NIST | **IR 8547** (April 2024) | "Transition to PQC Standards" — migration guidance |
| US NIST | **SP 800-227 (draft)** | hybrid KEM combiner construction guidance |
| EU | **ENISA PQC report** (2024) | recommends hybrid through 2030+ |
| Germany | **BSI TR-02102-1** (2025 edition) | hybrid required for high-protection scenarios |
| France | **ANSSI** position paper (2022; updated 2024) | hybrid mandatory; PQ-only forbidden until 2030 |
| UK | **NCSC** PQC guidance (2024) | hybrid preferred; specific schemes endorsed |
| EU | **eIDAS 2.0** | PQ readiness required for QSCD by 2027 |
| ETSI | **Quantum-Safe Cryptography WG** | TS 103 744 (hybrid KEM combiner) |
| ISO/IEC | **JTC 1/SC 27 WG 2** | PQ amendments to 18033, 14888 in progress |

---

## 7.21 Practical Deployment Playbook

A pragmatic sequence to take a heterogeneous estate from classical-only to hybrid in 12–18 months.

### 7.21.1 Step 1 — Cryptographic Bill of Materials (CBOM)

Tools: **IBM CBOMkit**, **Sandia Labs CryptoInventory**, **PQShield CryptoSense**, custom scanners that parse `openssl` configs, JVM `java.security` files, language-level crypto calls. Output a CycloneDX 1.6+ CBOM listing every algorithm, library version, key length, and where it is used.

### 7.21.2 Step 2 — Pick First Hybrid TLS Endpoint

Choose a low-blast-radius public endpoint (a marketing site, an API gateway with diverse clients) and enable `X25519MLKEM768`. Measure: handshake success rate, p50/p99 latency, error code distribution. **Goal: ≥99.9% handshake success and <10% latency degradation.**

### 7.21.3 Step 3 — Library Upgrades

| Stack | Minimum version for hybrid TLS |
|---|---|
| OpenSSL | 3.5+ (native) or 3.0+ with `oqs-provider` |
| Go | 1.24+ |
| Java | BCJSSE 1.78+; SunJSSE pending |
| Node.js | 22+ with OpenSSL 3.5 backend |
| nginx | OpenSSL 3.5 build |
| Envoy | 1.32+ |
| HAProxy | 3.0+ (with OpenSSL 3.5) |

### 7.21.4 Step 4 — Rollback Strategy

- Always keep classical groups (`x25519`, `secp256r1`) in the preference list **after** hybrid for at least 12 months.
- Feature-flag the hybrid group enable per region / per Listener.
- Alert on `handshake_failure` rate increase > 0.01 percentage points week-over-week.

### 7.21.5 Step 5 — Observability

- Export the negotiated TLS group as a label on TLS metrics (`tls_handshakes_total{group="X25519MLKEM768"}`).
- Capture client `ClientHello` `supported_groups` extensions at the edge — gives you a real-world deployment view of which clients are PQ-ready.

---

## 7.22 Working Code Examples (Go + Java)

This section consolidates the eight required end-to-end examples in both languages.

### 7.22.1 ML-KEM-768 KeyGen/Encaps/Decaps

See §7.5.5 (Go) and §7.5.6 (Java).

### 7.22.2 ML-DSA-65 KeyGen/Sign/Verify

See §7.6.4 (Go) and §7.6.5 (Java).

### 7.22.3 SLH-DSA-SHA2-128s KeyGen/Sign/Verify

See §7.7.5 (Go) and §7.7.6 (Java).

### 7.22.4 Hybrid KEM Combiner

See §7.11.4 (Go) and §7.11.5 (Java).

### 7.22.5 Versioned Ciphertext Envelope

See §7.19.3 (Go) and §7.19.4 (Java).

### 7.22.6 TLS 1.3 Hybrid Server

See §7.12.3 (Go) and §7.12.4 (Java).

### 7.22.7 ML-DSA-65 CSR + Self-Signed Certificate

See §7.13.3 (Go) and §7.13.4 (Java).

### 7.22.8 Firmware Signing with SLH-DSA + Anti-Rollback Counter

**Go**:

```go
package fwsign

import (
    "crypto/sha256"
    "encoding/binary"
    "errors"
    "github.com/cloudflare/circl/sign/slhdsa"
)

type FirmwareMeta struct {
    Version  uint32
    BuildTS  uint64
    Counter  uint64  // anti-rollback
    SHA256   [32]byte
}

func canonical(m FirmwareMeta) []byte {
    b := make([]byte, 4+8+8+32)
    binary.BigEndian.PutUint32(b[0:], m.Version)
    binary.BigEndian.PutUint64(b[4:], m.BuildTS)
    binary.BigEndian.PutUint64(b[12:], m.Counter)
    copy(b[20:], m.SHA256[:])
    return b
}

func Sign(sk slhdsa.PrivateKey, m FirmwareMeta, image []byte) ([]byte, error) {
    h := sha256.Sum256(image)
    m.SHA256 = h
    return slhdsa.SignDeterministic(sk, canonical(m), nil)
}

func Verify(pk slhdsa.PublicKey, m FirmwareMeta, image []byte,
            sig []byte, lastCounter uint64) error {
    if m.Counter <= lastCounter {
        return errors.New("anti-rollback: counter not increased")
    }
    h := sha256.Sum256(image)
    if h != m.SHA256 {
        return errors.New("image hash mismatch")
    }
    if !slhdsa.Verify(pk, canonical(m), nil, sig) {
        return errors.New("signature invalid")
    }
    return nil
}
```

**Java**:

```java
import org.bouncycastle.pqc.crypto.slhdsa.*;
import org.bouncycastle.crypto.AsymmetricCipherKeyPair;
import java.nio.ByteBuffer;
import java.security.MessageDigest;
import java.security.SecureRandom;

public final class FirmwareSign {
  public record Meta(int version, long buildTs, long counter, byte[] sha256) {}

  static byte[] canonical(Meta m) {
    ByteBuffer b = ByteBuffer.allocate(4+8+8+32);
    b.putInt(m.version()).putLong(m.buildTs()).putLong(m.counter()).put(m.sha256());
    return b.array();
  }

  public static byte[] sign(SLHDSAPrivateKeyParameters sk,
                            Meta m, byte[] image) throws Exception {
    byte[] h = MessageDigest.getInstance("SHA-256").digest(image);
    Meta m2 = new Meta(m.version(), m.buildTs(), m.counter(), h);
    SLHDSASigner s = new SLHDSASigner();
    s.init(true, sk);
    return s.generateSignature(canonical(m2));
  }

  public static void verify(SLHDSAPublicKeyParameters pk, Meta m, byte[] image,
                            byte[] sig, long lastCounter) throws Exception {
    if (m.counter() <= lastCounter) throw new SecurityException("rollback");
    byte[] h = MessageDigest.getInstance("SHA-256").digest(image);
    if (!MessageDigest.isEqual(h, m.sha256())) throw new SecurityException("hash");
    SLHDSASigner v = new SLHDSASigner();
    v.init(false, pk);
    if (!v.verifySignature(canonical(m), sig))
      throw new SecurityException("sig");
  }

  public static AsymmetricCipherKeyPair gen(SecureRandom rng) {
    SLHDSAKeyPairGenerator kpg = new SLHDSAKeyPairGenerator();
    kpg.init(new SLHDSAKeyGenerationParameters(rng, SLHDSAParameters.sha2_128s));
    return kpg.generateKeyPair();
  }
}
```

---

## 7.23 Mermaid Diagrams

### 7.23.1 Classical vs Quantum Threat Surface

```mermaid
flowchart LR
  subgraph Classical["Pre-CRQC adversary"]
    A1[Brute force AES-128: 2^128]
    A2[Factor RSA-2048: ~2^112 cost]
    A3[ECDLP P-256: ~2^128 cost]
  end
  subgraph Quantum["Post-CRQC adversary"]
    Q1[Grover AES-128: 2^64 quantum] --> Q1b[AES-256: 2^128 quantum, SAFE]
    Q2[Shor RSA-2048: polynomial, BROKEN]
    Q3[Shor ECDLP: polynomial, BROKEN]
  end
  A1 -.-> Q1
  A2 ==> Q2
  A3 ==> Q3
```

### 7.23.2 HNDL Timeline

```mermaid
gantt
  title Harvest-Now, Decrypt-Later threat windows
  dateFormat YYYY
  section Adversary
  Passive recording (ongoing)            :active, h1, 2015, 2040
  CRQC plausible window                  :crit,   c1, 2030, 2040
  section Defender
  Hybrid TLS rollout                     :active, d1, 2024, 2030
  PQ-only greenfield                     :        d2, 2027, 2035
  Classical disabled (CNSA 2.0)          :        d3, 2033, 2035
```

### 7.23.3 NIST PQC Standardization Timeline

```mermaid
timeline
  title NIST PQC Process
  2016 : NIST PQC Project announced
  2017 : Round 1 (69 submissions)
  2019 : Round 2 (26 candidates)
  2020 : Round 3 (7 finalists)
  2022 : Selections (Kyber, Dilithium, Falcon, SPHINCS+)
       : Round 4 (BIKE, HQC, Classic McEliece, SIKE-broken)
  2024 : FIPS 203/204/205 finalized (Aug 13)
  2025 : HQC chosen as Round-4 backup KEM
  2026 : FIPS 206 (FN-DSA) in draft
```

### 7.23.4 Hybrid KEM Derivation Flow

```mermaid
flowchart TD
  A[Client] -->|ClientHello + X25519 pk + ML-KEM-768 ek| S[Server]
  S -->|ECDH X25519| ss1[ss_ECDH 32B]
  S -->|ML-KEM Encaps| ss2[ss_KEM 32B]
  S -->|ServerHello + ECDH share + ML-KEM ct| A
  A -->|ECDH| ss1
  A -->|ML-KEM Decaps| ss2
  ss1 --> CAT[Concatenate]
  ss2 --> CAT
  CAT --> HKDF[HKDF-Extract / Expand]
  HKDF --> SS[Hybrid shared secret 32B]
```

### 7.23.5 Hybrid TLS 1.3 Handshake

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  C->>S: ClientHello (supported_groups=[X25519MLKEM768, x25519], key_share=[ML-KEM-768 ek + X25519 pk])
  S->>C: ServerHello (selected_group=X25519MLKEM768, key_share=[ML-KEM-768 ct + X25519 pk])
  Note over C,S: Derive ss_ECDH and ss_KEM; combiner -> hybrid shared secret
  S->>C: EncryptedExtensions, Certificate (ML-DSA-65 or ECDSA), CertVerify, Finished
  C->>S: Finished
  Note over C,S: Application data
```

### 7.23.6 Crypto-Agility Envelope

```mermaid
flowchart LR
  PT[plaintext] --> ENC[envelope-encode]
  ENC --> ALG{alg tag?}
  ALG -->|0x01| P1[X25519 + AES-256-GCM]
  ALG -->|0x02| P2[ML-KEM-768 + AES-256-GCM]
  ALG -->|0x03| P3[future PQ alg]
  P1 --> OUT[wire blob: alg|kid|kemct|nonce|ct|tag]
  P2 --> OUT
  P3 --> OUT
```

### 7.23.7 CNSA 2.0 Migration Timeline

```mermaid
gantt
  title NSA CNSA 2.0 timeline
  dateFormat YYYY
  section Hybrid permitted
  Hybrid PQ in NSS                       :active, h, 2025, 2035
  section PQ-preferred
  Software / firmware signing PQ-only    :crit, s, 2030, 2033
  Web browsers, traditional networking   :crit, w, 2031, 2035
  section Classical disabled
  All NSS classical off                  :crit, x, 2035, 2036
```

### 7.23.8 Inventory → Hybrid → PQ-Only

```mermaid
flowchart LR
  I[Inventory / CBOM] --> A[Crypto-agility refactor]
  A --> H[Hybrid deployment]
  H --> G[PQ-only greenfield]
  G --> D[Classical deprecation]
  D --> P[Post-quantum estate]
```

---

## 7.24 FAQ

**Q1. Do I need AES-512?**
No. AES-256 has 128-bit quantum security (Grover). That is comfortably above any practical attack threshold for the foreseeable future. The AES-512 proposal exists academically; no standard adopts it.

**Q2. Is Argon2id still safe in the PQ era?**
Yes. Argon2id is a memory-hard KDF; quantum attacks against it offer no significant advantage beyond Grover-style search on the password space, which is mitigated by sufficient memory cost (≥256 MiB) and a strong password policy. No PQ-specific replacement is needed.

**Q3. How much bigger is my TLS handshake with hybrid?**
The KEX adds ~1.5–2.0 KB (ML-KEM-768 ek 1184 B and ct 1088 B), giving a ~3 KB ServerHello+EncryptedExtensions. If you also switch certificates to ML-DSA-65, add roughly 10–17 KB for the chain. Mobile networks feel this on lossy paths; consider Certificate Compression (RFC 8879).

**Q4. Can I use ML-KEM for signatures?**
No. ML-KEM is a KEM (key encapsulation mechanism), used to derive a shared symmetric key. For signatures use ML-DSA, SLH-DSA, or Falcon (when FIPS 206 finalises).

**Q5. Is hybrid safer or does it double my attack surface?**
The cryptographic *security* is the better of the two components — security goal is "secure if at least one is secure". The *code* attack surface (parser bugs, side channels) is larger; a well-engineered hybrid combiner and constant-time implementations reduce that risk to acceptable levels. All major regulators (NSA, BSI, ANSSI, NCSC) endorse hybrid for the transition era.

**Q6. Do smart cards and HSMs support PQ today?**
Vendor PQ support landed in 2024–2026:
- **Thales Luna Network HSM 7** (FW 7.7+): ML-KEM-768/1024 and ML-DSA-65/87.
- **Entrust nShield 13.4+**: ML-DSA and SLH-DSA.
- **AWS CloudHSM**: ML-KEM in 2025.
- **Java Card 3.1** spec amendment 2024 adds ML-DSA; vendor cards arriving 2025–2026.
- **YubiKey 5.7**: ed25519 only as of May 2026; PQ on roadmap.

**Q7. Do I need to reissue every X.509 cert?**
Eventually yes, but pragmatically: short-lived leaf certs naturally migrate as they renew; medium-lifetime issuing CAs migrate via composite cert reissuance; long-lifetime root CAs cross-sign new PQ roots to bootstrap trust during the transition.

**Q8. Are there patents on PQ algorithms?**
**Kyber and Dilithium had IP claims that were resolved by NIST and the patent holders during standardisation; the FIPS 203/204 standards are encumbrance-free.** SPHINCS+ / SLH-DSA is patent-free by design. Falcon: similar resolution. The IP cleanliness is one reason NIST selected these particular schemes.

**Q9. What is the migration path for code signing?**
Authenticode, Sigstore, GPG/OpenPGP, etc. are all working on composite signatures (ECDSA + SLH-DSA or ML-DSA). For deeply embedded code-signing trust anchors (firmware, secure boot), prefer **SLH-DSA** for its statelessness and 30+ year security margin.

**Q10. Will eMRTD passport readers break?**
ICAO is amending Doc 9303 with PQ extensions; existing readers cannot verify ML-DSA today, so deployments use composite (classical + PQ) for backwards compatibility through 2030+.

**Q11. Why is ML-DSA-65 picked over ML-DSA-44 if both are listed?**
ML-DSA-65 sits at NIST category 3 (matching AES-192) which gives a healthy margin over the minimum acceptable security level for new deployments. ML-DSA-44 (category 2) is for constrained environments only.

**Q12. Can I disable classical algorithms today?**
Not yet for public services — too many clients still cannot speak PQ. For internal-only services with controlled clients, yes, and CNSA 2.0 NSS roadmap mandates it by 2035.

**Q13. What is the impact on QUIC?**
QUIC inherits TLS 1.3 cryptography. Hybrid KEM groups (X25519MLKEM768) work identically. The ClientHello bloat is more noticeable in QUIC because of the 1-RTT design; Cloudflare published telemetry in 2025 showing ~2% additional retransmits, well within tolerance.

**Q14. Are XMSS and LMS still useful?**
Yes — in narrowly-scoped, **state-managed** environments such as boot ROM signing where the signing index is tightly tracked. RFC 8554 (LMS) and RFC 8391 (XMSS) are FIPS approved via NIST SP 800-208. For any environment where state management is fragile, prefer **SLH-DSA** (stateless).

**Q15. What about ML-KEM for at-rest disk encryption?**
KEM-then-AES-256-GCM is a clean construction (use ML-KEM-768 to wrap a 256-bit AES key per object). For backup/archive systems where the key wrap is recorded, this is exactly the HNDL scenario where PQ matters most.

**Q16. Does hybrid handshake leak which client is "modern" to a passive observer?**
Yes — the `supported_groups` extension is in plaintext. Mitigation: ECH (Encrypted Client Hello) hides it. Modern clients combine hybrid groups + ECH.

**Q17. How do I test PQ TLS without breaking clients?**
Set up a dedicated hostname (e.g. `pq-test.example.com`) with PQ groups in the preference list and monitor handshake outcomes. Cloudflare exposes `tls13.cloudflare.com` for the same testing purpose.

---

## 7.25 Closing — Recommended Defaults (2025–2026)

| Use case | Classical default (legacy) | Hybrid recommendation (today) | PQ-only target (2030+) |
|---|---|---|---|
| TLS session keys | X25519 | **X25519MLKEM768** (0x11EC) | ML-KEM-768 |
| TLS server signature | ECDSA P-256 | composite ECDSA + ML-DSA-65 | ML-DSA-65 |
| Code signing (apps) | RSA-3072 / ECDSA P-256 | composite ECDSA + ML-DSA-65 | ML-DSA-65 |
| Firmware signing (long-life) | ECDSA P-256 / RSA-3072 | composite + **SLH-DSA-SHA2-128s** | SLH-DSA-SHA2-128s |
| Document signing (eIDAS QSigC) | RSA-3072 / ECDSA P-256 | composite + ML-DSA-65 | ML-DSA-65 |
| Long-term archival (>20y) | AES-256-GCM + RSA-OAEP | AES-256-GCM + ML-KEM-768 wrap | AES-256-GCM + ML-KEM-1024 wrap + SLH-DSA-256s |
| Code repo commit signing | Ed25519 | composite Ed25519 + ML-DSA-65 | ML-DSA-65 |
| SSH | Ed25519 + X25519 KEX | sntrup761x25519 or mlkem768x25519 KEX | ML-KEM-768 KEX + ML-DSA-65 host key |
| VPN / IPsec | X25519 ECDH | X25519 + ML-KEM-768 via RFC 9370 | ML-KEM-768 |
| JWT signing | EdDSA / ES256 | composite (when standardised) | ML-DSA-65 |
| Disk-at-rest key wrap | AES-KW | AES-KW + ML-KEM-768 hybrid | ML-KEM-768 wrap |
| CA root / intermediate (>10y) | RSA-4096 / ECDSA P-384 | composite ECDSA P-384 + ML-DSA-87 | ML-DSA-87 / SLH-DSA-192s |

---

## PQC Hardening Checklist

1. **Inventory** — Produce a Cryptographic Bill of Materials (CBOM) covering every TLS/IPsec/SSH endpoint, every signing key, every KMS/HSM entry, and every embedded firmware trust anchor.
2. **Classify data by lifetime** — Mark anything with confidentiality lifetime ≥10 years as C4/C5 and prioritise its PQ migration.
3. **Hybrid TLS** — Enable `X25519MLKEM768` (IANA 0x11EC) on all public-facing TLS 1.3 endpoints; keep classical groups as fallback for ≥12 months.
4. **Hybrid SSH** — Set `KexAlgorithms` to include `mlkem768x25519-sha256,sntrup761x25519-sha512@openssh.com` on all bastions; deprecate raw ECDH-only KEX.
5. **Hybrid IPsec** — Configure IKEv2 to chain ECDH and ML-KEM-768 (RFC 9370) on site-to-site tunnels.
6. **Symmetric audit** — Ensure AES-256 (not AES-128) for any data with >5 year lifetime; SHA-384 / SHA-512 for any new collision-resistance use.
7. **Composite signatures** — Begin issuing composite (classical + ML-DSA-65) certificates for new internal CAs; pilot composite Authenticode / Sigstore signing.
8. **Firmware signing migration** — Adopt **SLH-DSA-SHA2-128s** for any boot-ROM or anti-rollback firmware trust anchor on hardware shipping after 2026.
9. **HSM / KMS readiness** — Upgrade HSM firmware to versions exposing ML-KEM-768/1024 and ML-DSA-65/87 (Thales Luna 7.7+, Entrust nShield 13.4+, AWS CloudHSM 2025+).
10. **PKCS#11 v3.1** — Migrate to PKCS#11 v3.1 to gain native PQ mechanisms; replace any v2.40-pinned client libraries.
11. **Crypto-agility envelope** — Tag every ciphertext blob with a 1-byte algorithm identifier; route to algorithm-specific code via a dispatch table.
12. **Key IDs everywhere** — Replace any raw-key-bytes-in-payload patterns with `kid` references resolved by a key-management abstraction.
13. **JWT/JOSE upgrade** — Track `draft-ietf-cose-pq-pqc`; plan to add `ML-DSA-65` JWS alg once IETF approves; start emitting composite signatures.
14. **CT log impact** — Communicate to your CT log operator that PQ certs are ~3–4× larger and budget storage and query bandwidth accordingly.
15. **Performance test** — Benchmark TLS handshake p50/p99 with hybrid groups on representative production load; alert on >10% degradation.
16. **Telemetry** — Add the negotiated TLS group as a metric label; track the fraction of handshakes hitting `X25519MLKEM768`.
17. **Constant-time libraries only** — Prohibit any in-house PQ implementation; use `crypto/mlkem` (Go), JEP 452 (Java), BouncyCastle 1.78+, liboqs, or `oqs-provider`.
18. **Side-channel review** — For HSM and smartcard PQ implementations, require vendor evidence of masked NTT, fault-injection countermeasures, and DPA-resistance test reports.
19. **Patent & license check** — Verify FIPS 203/204/205 are unencumbered for your geography (they are, but corporate counsel sign-off remains policy).
20. **Vendor SBOM/CBOM clauses** — Require vendors to disclose PQ readiness and migration plan as part of procurement (ISO 21434 for automotive, NIST 800-161 for federal).
21. **Disaster-recovery plan** — Have a rollback plan: feature-flag hybrid TLS per region; ability to disable PQ globally in <5 minutes via config push.
22. **Training** — Brief security, SRE, and crypto SMEs on PQ basics; ensure on-call engineers know what `X25519MLKEM768` is and how to disable it.
23. **PQ in ACME / cert automation** — Pin which ACME server and which renewal client supports PQ; pilot before broad rollout.
24. **Long-term storage migration** — Re-encrypt archives older than 5 years that contain HNDL-vulnerable data by wrapping their DEK with ML-KEM-768 (or 1024 for CNSA-aligned environments).

---

## When to Act — Decision Tree

```mermaid
flowchart TD
  Start[Asset under review] --> Q1{Confidentiality<br/>required for >10 years?}
  Q1 -->|Yes| HNDL[Treat as HNDL-vulnerable]
  Q1 -->|No| Q2{Signature must remain<br/>verifiable >10 years?}
  Q2 -->|Yes| LongSig[Use SLH-DSA-SHA2-128s or<br/>composite ML-DSA-65 + ECDSA]
  Q2 -->|No| Q3{Public-facing<br/>service?}

  HNDL --> Q1a{Public-facing<br/>service?}
  Q1a -->|Yes| Hybrid[Enable hybrid TLS<br/>X25519MLKEM768<br/>NOW]
  Q1a -->|No| Q1b{Data at rest?}
  Q1b -->|Yes| WrapPQ[Re-wrap DEKs with<br/>ML-KEM-768/1024]
  Q1b -->|No| Internal[Hybrid IPsec/SSH<br/>per RFC 9370 / mlkem768x25519]

  Q3 -->|Yes| Plan[Plan hybrid TLS<br/>within 12 months]
  Q3 -->|No| Q4{Constrained device<br/>or smart card?}
  Q4 -->|Yes| Conserv[Use SLH-DSA-128s for sigs;<br/>ML-KEM-768 if KEM in use]
  Q4 -->|No| Default[Adopt hybrid as<br/>part of next refresh]

  Hybrid --> Done[Monitor handshake metrics]
  WrapPQ --> Done
  Internal --> Done
  LongSig --> Done
  Plan --> Done
  Conserv --> Done
  Default --> Done
```

---

> **Bottom line, May 2026.** ML-KEM, ML-DSA, and SLH-DSA are FIPS-final and production-deployable. The cheapest, highest-leverage move is **hybrid TLS with `X25519MLKEM768`** — it defeats harvest-now-decrypt-later on public-facing services with a sub-2-KB handshake cost and no new dependency on PQ being unbroken. Signatures follow when ecosystem support matures; firmware and archival paths move to SLH-DSA today. Crypto-agility is the durable engineering practice that makes the *next* transition (FIPS 206 Falcon, post-on-ramp signatures, lattice-replacement) routine instead of heroic.
