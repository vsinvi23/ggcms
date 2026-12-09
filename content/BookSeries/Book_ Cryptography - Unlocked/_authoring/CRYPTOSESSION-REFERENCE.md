# Cryptography concept reference (general, for all volumes)

Purpose: a general concept map for checking drafts. It uses public standards and textbook knowledge only.
It contains no slide content, no training-material wording, no photos and no company material.

## 1. The cryptology hierarchy (used in Volume 1, chapter 10, Figure 10.7)

- Cryptology is the whole field.
  - Cryptography builds protection. Its goals are confidentiality, integrity, authentication and non-repudiation.
    - Confidentiality: encryption (Volume 2 covers algorithms).
    - Integrity: hashes and message authentication codes (Volume 2).
    - Authentication: proving who you are, with keys, passwords and certificates (Volume 4 for systems).
    - Non-repudiation: proving who sent a message, with digital signatures (Volume 2 for algorithms).
  - Cryptanalysis tests protection by breaking it (Volume 3).

Note: authentication is a separate goal from integrity. A hash can detect a change, but only a key or signature shows who made it.

## 2. Volume map

| Topic | Volume |
|---|---|
| Cryptology, the goals, plain concepts | 1 Foundations |
| Encryption, hashes, MACs, signatures, libraries | 2 Engineering |
| Attacks, side channels, padding oracles, cryptanalysis | 3 Battlefield |
| Certificates, PKI, identity, HSMs, key management in systems | 4 Architecture |
| Advanced cryptography, post-quantum transition | 5 Frontier |

## 3. Accuracy facts to check drafts against

- SHA-2 is a family of hash functions (224, 256, 384, 512 bits and truncated variants).
- Hash collisions always exist (pigeonhole principle). Describe collision resistance as a cost, not a guarantee.
- Quantum key distribution (for example BB84) distributes keys using physics. It does not protect against quantum computers.
- RSA: a 2048-bit key gives about 112 bits of security; 3072-bit gives about 128 bits (NIST SP 800-57 Part 1 Rev. 5). Use OAEP for encryption and PSS for signatures.
- Diffie-Hellman alone gives no authentication and needs a key derivation function. Ephemeral Diffie-Hellman gives forward secrecy.
- Post-quantum standards: ML-KEM (FIPS 203) for key establishment, ML-DSA (FIPS 204) and SLH-DSA (FIPS 205) for signatures. Check the current status of any NIST deadline against the latest NIST publication before quoting it.

## 4. Open items

- None from training material. Any new statement in the book must be checked against a public source first.
