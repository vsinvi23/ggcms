# Cryptography Engineering: module guide

## Purpose and audience

A developer-focused treatment of cryptography: primitives, TLS 1.3, certificates, key management, side channels, post-quantum, compliance and a practical checklist. Written for an engineer who has to choose and use crypto correctly and defend those choices.

## Suggested study path

Read in this order. The link text is each document's title.

1. [01 - Cryptography foundations and threat models](01-cryptography-foundations.md)
2. [02 - Randomness, nonces and IVs](02-randomness-and-nonces.md)
3. [03 - Symmetric encryption, modes and AEAD](03-symmetric-encryption-and-aead.md)
4. [04 - Hashes, MACs and key derivation](04-hashes-macs-and-kdfs.md)
5. [05 - Public-key cryptography, key exchange and signatures](05-public-key-and-signatures.md)
6. [06 - TLS 1.3: handshake, key schedule and record protection](06-tls-13-handshake-and-records.md)
7. [07 - SSL/TLS certificates and certificate validation](07-ssl-tls-certificates-and-validation.md)
8. [08 - Common implementation mistakes and hardening](08-common-mistakes-and-hardening.md)
9. [09 - Crosswalk: handbook PKI section to the PKI book and PKI module](09-pki-handbook-crosswalk.md)
10. [Web, JWT/JOSE and OAuth: the crypto that app developers actually touch](10-web-jwt-and-oauth-crypto.md)
11. [Mobile and IoT cryptography: hardware keys, attestation, secure boot](11-mobile-and-iot-crypto.md)
12. [Secure coding for crypto APIs](12-secure-coding-for-crypto-apis.md)
13. [Constant-time code and side channels](13-constant-time-and-side-channels.md)
14. [Key management: HSMs, cloud KMS, envelope encryption, ceremonies](14-key-management-hsm-and-kms.md)
15. [Crypto operations: observability, incident runbooks, crypto-agility](15-crypto-operations-incident-response-and-agility.md)
16. [FIPS and compliance for cryptography](16-fips-and-compliance-for-crypto.md)
17. [Case studies and incident lessons](17-case-studies-and-incident-lessons.md)
18. [Post-quantum cryptography: ML-KEM, ML-DSA, SLH-DSA, hybrids and migration](18-post-quantum-cryptography.md)
19. [Developer-centric crypto guide: defaults, checklists, runbooks](19-developer-crypto-checklist.md)

## Prerequisites

Programming experience and basic networking. Module 07 (PKI) extends the certificate material; module 08 uses these primitives for JWT and OAuth.

## Coverage and limits

Levels used in the review files: Full, Key sections, Headings only.

- Sources: the Cryptography Engineering Handbook (7 large files), a TLS 1.3 technical guide, two certificate notes, the Cryptography Unlocked book, review files for the handbook and a developer-crypto brief.
- Coverage by source: handbook 01, 02, 04, 05, 06, 07 were read as **Key sections** (broadened by a gap pass, still not Full); handbook 03 (PKI) was **Headings only** and is handled by the crosswalk doc; INDEX, the TLS 1.3 guide text, the SSL certificates note and Certificate.txt were Full; Cryptography Unlocked was Key sections (mainly chapters 17-18).
- Not re-read in full: some PQC code bodies (handbook 7.5.5, 7.6.4, 7.7.5 and others). Case studies C2, C4-C6 and C8-C10 were first summarised from headings and read later by the gap pass.
- No code was compiled or run; library API names are checked by reading and from memory. Standards status (FIPS 206, HQC, NIST IR 8547, codepoints, JDK versions) is flagged "verify" in the docs.

## Source conflicts

About 17 flagged conflicts (6 in the first half, 11 in the second), plus a list of review findings that were applied or rejected. See `_Review/CRY1.md` and `_Review/CRY2.md`, and `_Review/GAP-CRY.md` for later additions.

## Review files

Review files are in `_Review/`:

- [CRY1.md](../_Review/CRY1.md)
- [CRY2.md](../_Review/CRY2.md)
- [GAP-CRY.md](../_Review/GAP-CRY.md)
- [index-CRY1.md](../_Review/index-CRY1.md)
- [index-CRY2.md](../_Review/index-CRY2.md)
- [Start here: all modules](../00-START-HERE.md)
