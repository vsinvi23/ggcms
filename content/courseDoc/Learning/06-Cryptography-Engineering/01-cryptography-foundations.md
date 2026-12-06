# 01 - Cryptography foundations and threat models

## Why it matters
Cryptography lets you make precise claims about data on a hostile network or host. Each claim holds only against a stated adversary and only if the primitive is used correctly. Most real failures come from misuse (bad nonces, wrong mode, no authentication), not from broken maths.

## Core ideas
**Security properties** (know which ones your design provides and which it does not):

| Property | Meaning | Primary tool |
|---|---|---|
| Confidentiality | Adversary learns nothing about plaintext except its length | Encryption (AEAD) |
| Integrity | Modification is detected | MAC, AEAD, signature |
| Authenticity | Data came from the claimed party | MAC (shared key), signature (public key) |
| Non-repudiation | Origin cannot later be denied | Signature only. A MAC does not give it, because both sides hold the key |
| Forward secrecy (FS) | Later theft of long-term keys does not decrypt recorded past sessions | Ephemeral key agreement (ECDHE, X25519) |
| Post-compromise security | Session recovers after the attacker loses access | Ratcheting (Signal, MLS) |

Availability is part of the classic CIA triad but is not a cryptographic property.

**Threat model.** A contract naming the adversary, their capabilities, and the security goal. A scheme proven secure under one model can fail under a stronger one.

**Attacker capabilities** (weakest to strongest):
1. COA: ciphertext only.
2. KPA: known plaintext/ciphertext pairs.
3. CPA: can obtain encryptions of chosen plaintexts (for example reflected user input).
4. CCA1: can obtain decryptions before seeing the challenge.
5. CCA2: adaptive chosen-ciphertext. This is the realistic model for any system that reveals anything about decryption failure (error code, timing, log line).

**Security goals.** IND-CPA (ciphertexts indistinguishable), INT-CTXT (forged ciphertexts rejected). Authenticated encryption = IND-CPA + INT-CTXT, which implies IND-CCA2. Design rule: use AEAD so the system is safe even against CCA2.

**Kerckhoffs's principle** [added background]: the system stays secure when everything except the key is public. Never rely on secret algorithms.

**Security strength** [added background]: measured in bits, `n` bits means about `2^n` work. 128-bit strength is the usual target; an n-bit hash gives about n/2 bits against collisions.

## How it works
STRIDE mapped to cryptographic countermeasures:

| STRIDE | Countermeasure |
|---|---|
| Spoofing | Signatures, mutual TLS, MACs |
| Tampering | AEAD, MAC, signatures |
| Repudiation | Signatures plus trusted timestamps and audit logs |
| Information disclosure | Encryption in transit and at rest, forward secrecy |
| Denial of service | Rate-limit before expensive crypto (signature verify, key exchange); stateless cookies |
| Elevation of privilege | Properly validated tokens (pin JWT algorithms), scoped capabilities |

The standard building-block picture: asymmetric crypto establishes or authenticates keys; symmetric crypto does the bulk work (hybrid model).

```mermaid
graph LR
    A[Asymmetric: key agreement / signatures] --> K[Shared session keys via HKDF]
    K --> S[Symmetric AEAD: bulk data]
    A --> I[Identity: certificates / signatures]
```

![Cryptography cheat sheet: asymmetric, symmetric, hashes, MACs, signatures, KDFs, RNG, TLS 1.3 flow and use cases](assets/cryptography-complete-cheat-sheet.png)

The image is a one-page cheat sheet. It has ten panels: RSA/ECC/EdDSA/Diffie-Hellman/ML-KEM, AES and modes, ChaCha20-Poly1305, hashes, MACs, signatures, KDFs, RNG, a TLS 1.3 flow summary, an algorithm comparison matrix and a use-case summary. Use it for recall only; where it differs from this module, this module is the checked version (see the note in `08-common-mistakes-and-hardening.md`).

**Hybrid encryption (KEM/DEM).** A KEM (key encapsulation mechanism) wraps a fresh random key under the recipient's public key. A DEM (AEAD) encrypts the data under that key. Envelope encryption in cloud KMS is the same shape: a data-encryption key (DEK) encrypts the data, and a key-encryption key (KEK) in a KMS or HSM wraps the DEK. HPKE (RFC 9180) standardises KEM+KDF+AEAD for public-key encryption.

**Crypto agility.** Version every ciphertext or signature (an algorithm identifier plus key id) so algorithms can be replaced without a flag day. Do not let the attacker pick the algorithm (see JWT `alg` confusion in `08-common-mistakes-and-hardening.md`).

## Example
Worked threat-model line for "API token sent over a network":
- Adversary: on-path attacker who can read, replay and modify (active network attacker, CCA2 capable if the server returns distinguishable errors).
- Goals: confidentiality of the token, integrity, server authenticity, replay resistance.
- Controls: TLS 1.3 (AEAD, server authentication via certificate, FS); short-lived tokens; reject replays with nonce or expiry.
- Not covered: a compromised client host, a malicious insider with the key, a stolen token used legitimately.

## Pitfalls and misconceptions
- "Encrypted means safe": encryption without authentication is malleable (CBC, CTR, raw stream ciphers).
- A MAC is not a signature; it gives no non-repudiation.
- Cryptography does not fix a vulnerable application protocol, an insider who holds the key, or a side channel in the implementation.
- A broken RNG breaks everything above it (see `02-randomness-and-nonces.md`).
- Proving a scheme secure in one model and deploying it in another (CPA proof, CCA2 reality) is a common failure.
- Inventing your own primitives or compositions. Use well-reviewed libraries and high-level APIs.

## Interview questions
1. **Name the properties beyond CIA that real systems need.** Authenticity, non-repudiation, forward secrecy, post-compromise security.
2. **Why design for CCA2?** Any observable difference on decryption failure turns the system into a decryption oracle; padding-oracle and Bleichenbacher attacks are CCA2 attacks on systems designed only for CPA.
3. **Why is a MAC not non-repudiation?** Sender and verifier share the key, so either could have produced the tag.
4. **What is hybrid encryption and why?** Asymmetric operations are slow and size-limited, so they wrap a symmetric key; AEAD encrypts the bulk data.
5. **What does forward secrecy protect against?** Decryption of recorded past traffic after a later long-term key compromise.

## Recap
- State the threat model first: adversary, capabilities, goal.
- Know the seven properties and which tool provides each.
- Default to AEAD to stay safe under CCA2.
- Asymmetric establishes keys and identity; symmetric moves data.
- A MAC authenticates but cannot prove origin to a third party.
- Version algorithms so you can migrate (agility).
- Crypto does not cover insiders, app-logic bugs or side channels.

## Sources
- `Cryptography_Engineering_Handbook/01_foundations.md` sections 1 (1.1-1.5), 3.1, 4 (hybrid/envelope/HPKE), 12 (agility, summary only).
- `secImg/cryptography.png` (cheat sheet, copied as `assets/cryptography-complete-cheat-sheet.png`).
- Kerckhoffs and strength-in-bits notes are [added background].
