# Developer-centric crypto guide: defaults, checklists, runbooks

## Why it matters
A developer deciding "what do I use for X" needs a short, opinionated answer plus a way to review a pull request. The "Cryptography Unlocked for Developers" brief asks for a safe, implementation-focused guide for web apps, mobile, APIs, microservices and IoT. This doc is the condensed version of that intent, reconciled with the corrections from the handbook review. The brief is a request, not a source of facts, so every default here was cross-checked against the other docs in this module.

## Core ideas
- **Boring, automated, observable, policy-driven.** The brief's closing rule: if a design needs custom cryptography, hidden trust assumptions or manual certificate handling at scale, redesign it.
- **Write the threat model first.** Assets, adversaries, capabilities, trust boundaries, failure impact.
- **Most failures are lifecycle and integration mistakes**, not broken AES or SHA-256.
- **Defaults beat choices.** Pick one approved option per use case; deviations need a written reason.

## How it works
### Opinionated defaults (2025-2026, adapt to compliance needs)
| Use case | Default | Notes |
|---|---|---|
| Symmetric encryption | AES-256-GCM or ChaCha20-Poly1305 (XChaCha20 for random nonces at volume) | AEAD only; unique nonce per key; ChaCha20 is not FIPS-approved |
| Hashing | SHA-256 / SHA-384; BLAKE2/3 for non-compliance speed | Not for passwords |
| MAC | HMAC-SHA-256 | Constant-time verify |
| Password storage | Argon2id, per-user salt, optional pepper in KMS/HSM | Source gives a baseline of about 46 MiB, t=1, p=1 (OWASP minimum form); tune upward; if FIPS needed, PBKDF2-HMAC-SHA-256 with at least 600,000 iterations |
| Signatures | Ed25519 or ECDSA P-256 (P-384 for CNSA-style); RSA-PSS for compatibility | Avoid PKCS#1 v1.5 in new designs |
| Key agreement | X25519 or ECDHE P-256; hybrid X25519MLKEM768 where supported | Avoid RSA key exchange |
| Transport | TLS 1.3, TLS 1.2 only if needed | HSTS on web; no TLS 1.0/1.1 |
| Public web app | Signed Secure HttpOnly cookies, HMAC-signed webhooks, central secret store | See doc 10 |
| Internal microservices | mTLS, short-lived workload certs, automated rotation, URI SANs (SPIFFE-like) | Authorisation separate from identity |
| Mobile backend | TLS 1.3, keys in server KMS/HSM, minimal secrets on device | See doc 11 |
| IoT | Hardware-backed identity, secure boot, signed firmware with anti-rollback, bootstrap then operational cert | Gateway-assisted enrollment for constrained devices |
| PKI program | Offline root, purpose-separated intermediates, issuing keys in HSM, inventory and expiry alerting | |

### Pull request crypto checklist (condensed from the handbook's 46 items)
**Algorithms and constructions**
1. Encryption is AEAD; no ECB; no CBC without a vetted encrypt-then-MAC construction.
2. No MD5/SHA-1/DES/3DES/RC4 outside legacy shims.
3. RSA at least 2048 (prefer 3072 for new long-lived keys), OAEP for encryption, PSS for signatures.
4. No custom protocols or "encrypt-then-maybe-hash" inventions.

**Keys and randomness**
5. Keys come from a CSPRNG; long-term keys sit in KMS/HSM/Keystore.
6. Key ids travel with ciphertexts and tokens; rotation is documented and rehearsed.
7. Separate keys per purpose.
8. Nonces unique per key; random 96-bit GCM nonces limited to 2^32 messages per key (NIST).
9. `math/rand`, `java.util.Random`, time seeds are banned near security.
10. No secrets in source, images, mobile binaries or firmware images.

**Validation**
11. Verify signatures before using signed data.
12. Algorithm, key source and `typ` chosen by the verifier, not the token.
13. JWT claims `iss`, `aud`, `exp`, `nbf` checked; `kid` validated against an allowlist; `jku`/`x5u` ignored.
14. TLS verification and hostname check on; revocation or short lifetimes planned.
15. Secret comparisons are constant-time (doc 13). Decryption failures give one generic error.

**Hardening and ops**
16. HSTS, secure cookies, CORS allowlist, CSP; sender-constrained tokens for high-value APIs.
17. Pinning only with backup pins and rotation plan.
18. Dependencies pinned, SBOM generated, upstream signatures verified; CI uses short-lived OIDC credentials; artifacts signed.
19. Logs contain no keys, tokens, decrypted payloads.
20. KATs, property tests and fuzzing exist for crypto wrappers and parsers.
21. Runbooks exist for key compromise, signing-key leak, CA compromise, library CVE; time sync and expiry monitoring in place.
22. A crypto inventory entry exists for each new use (algorithm, library, owner, rotation).

### Runbook starters (from the brief)
- **Certificate expiry**: find affected certs; decide whether automation or ownership failed; reissue; validate chain and hostname; fix the monitoring gap.
- **Compromised private key**: contain, revoke if revocation applies, generate fresh keys in a clean environment, reissue, hunt for misuse, rotate related secrets, preserve evidence.
- **CA compromise**: stop issuance, scope the compromise, notify relying parties, stand up replacement hierarchy, update trust stores, write the incident report.
- **Failed automated renewal**: check ACME/EST/SCEP/CMP path, challenge dependencies, CA availability and policy, then add days-to-expiry alerts.
Full versions: doc 15.

## Example
A reviewer's walkthrough of one risky PR line: `if (Arrays.equals(expectedMac, receivedMac))`.

1. Checklist item 15 fails: not constant-time.
2. Replace with `MessageDigest.isEqual(expectedMac, receivedMac)`.
3. Check that `expectedMac` is computed over the full context (method, path, timestamp, body hash) with unambiguous encoding.
4. Add a test with a tampered MAC in every byte position and confirm the same error is returned.

## Pitfalls and misconceptions
- Anti-patterns the brief lists: reusing nonces, AES-ECB, CBC without safe integrity, SHA-256 for passwords, weak randomness on embedded devices, private keys in apps/firmware, hardcoded JWT HMAC secrets, disabled certificate validation, pinning without rotation, one certificate profile for every purpose, treating mTLS as authorisation, rolling your own KMS, ignoring time sync, long-lived device credentials with no renewal path.
- "Argon2id parameters from a blog": the source files conflict on parameters (REVIEW_part1); take them from the current OWASP cheat sheet and benchmark on your hardware.
- RSA "legacy only" claims: RS256 PKCS#1 v1.5 signatures are not broken, but PSS or EdDSA is preferred for new systems.
- Brief's mention of "Ed25519 or ECDSA P-256" ignores compliance: Ed25519 is not part of CNSA, and many FIPS modules only ship it recently. Check the module.
- Treating the brief's list as exhaustive; it has no PQC section, so see doc 18.

## Interview questions
1. **What is your default for encrypting application data and why?** AEAD (AES-256-GCM, or ChaCha20-Poly1305 without AES hardware) through a high-level API, because it gives confidentiality and integrity and removes padding oracles.
2. **How do you store passwords?** Argon2id with a per-user salt, tuned memory cost, optional pepper held in KMS/HSM; PBKDF2-HMAC-SHA-256 with at least 600k iterations if FIPS is required.
3. **mTLS is on; is the service authorised?** No. mTLS proves identity; authorisation is a separate policy decision.
4. **First three questions in a crypto design review?** Who holds the key, what happens if it leaks, how will we rotate it.
5. **What would you check in a PR that adds JWT validation?** Pinned algorithm, JWKS source, `iss`/`aud`/`exp`, `kid` validation, tests for `alg: none` and HS/RS confusion.

## Recap
- Pick defaults; justify deviations.
- Threat model before algorithm.
- Constant-time compare, AEAD, CSPRNG, versioned envelopes.
- Keys in KMS/HSM with rotation and runbooks.
- Pin and sign the supply chain; log without secrets.
- Plan for PQ with inventory and agility.

## Sources
- `Developer-centric cryptography bible request.docx` (sections "Threat Models", "Operational Runbooks and Checklists", "Common Anti-Patterns", "2025 Algorithm and Parameter Recommendations", "Opinionated Defaults", "Final Notes"). Used as a brief only.
- `Cryptography_Engineering_Handbook/05_platform_and_secdev.md` "Crypto Code Review Checklist (40+ items)", B1.4, "Threat-Modeling Quick Hits"
- `Cryptography_Unlocked.docx` Chapter 18 "Security Best Practices"
- `Cryptography_Engineering_Handbook/REVIEW_part1.md` (Argon2id parameter conflict)
