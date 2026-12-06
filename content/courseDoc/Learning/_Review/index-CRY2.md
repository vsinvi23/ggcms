# Cryptography Engineering, second half (CRY2): docs 10-19

Recommended reading order:

1. [10-web-jwt-and-oauth-crypto.md](06-Cryptography-Engineering/10-web-jwt-and-oauth-crypto.md) - cookies, HSTS, CSRF, JWT/JOSE attacks, JWKS rotation, DPoP, PKCE and OAuth/OIDC validation rules.
2. [11-mobile-and-iot-crypto.md](06-Cryptography-Engineering/11-mobile-and-iot-crypto.md) - Android Keystore/StrongBox, Secure Enclave, attestation, pinning, secure boot, BRSKI, SUIT.
3. [12-secure-coding-for-crypto-apis.md](06-Cryptography-Engineering/12-secure-coding-for-crypto-apis.md) - AEAD and nonce discipline, anti-patterns with fixes, testing, SAST, supply-chain signing.
4. [13-constant-time-and-side-channels.md](06-Cryptography-Engineering/13-constant-time-and-side-channels.md) - timing, cache, oracle and fault attacks, constant-time APIs, lattice side-channel notes.
5. [14-key-management-hsm-and-kms.md](06-Cryptography-Engineering/14-key-management-hsm-and-kms.md) - tier model, HSMs, PKCS#11, envelope encryption, ceremonies, Kubernetes and multi-region.
6. [15-crypto-operations-incident-response-and-agility.md](06-Cryptography-Engineering/15-crypto-operations-incident-response-and-agility.md) - metrics, audit chains, incident runbooks, versioned envelopes and migration.
7. [16-fips-and-compliance-for-crypto.md](06-Cryptography-Engineering/16-fips-and-compliance-for-crypto.md) - FIPS 140-3, CNSA 2.0, framework mapping, inventory and evidence, with verify flags.
8. [17-case-studies-and-incident-lessons.md](06-Cryptography-Engineering/17-case-studies-and-incident-lessons.md) - ten reference architectures and well-known real incidents with lessons.
9. [18-post-quantum-cryptography.md](06-Cryptography-Engineering/18-post-quantum-cryptography.md) - ML-KEM, ML-DSA, SLH-DSA, hybrid TLS, library status, migration plan, corrected facts.
10. [19-developer-crypto-checklist.md](06-Cryptography-Engineering/19-developer-crypto-checklist.md) - opinionated defaults, PR checklist and runbook starters shaped by the developer-guide brief.

## Suggested study path
- Start with 12 and 13 for the code-level habits, then 10 for the token-validation traps interviewers ask about.
- Read 14 then 15 to understand key custody and what to do when it fails.
- Read 18 for PQC, and treat every date and codepoint as "verify".
- Use 16 only after you know the algorithms; it is a map of standards, not a tutorial.
- Skim 17 for talking points, then finish with 19 as a revision checklist.
- Cross-read CRY1 docs 01-08 (foundations, AEAD, TLS, mistakes) before doc 10 if the basics are rusty.
