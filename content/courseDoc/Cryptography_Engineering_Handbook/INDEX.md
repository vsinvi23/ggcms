# Cryptography Engineering Handbook

A developer-centric, research-grade reference for designing, implementing, operating, and governing cryptographic systems in modern web, mobile, cloud-native, distributed, and IoT environments.

**Audience.** Security architects, cryptography engineers, backend/frontend/mobile/IoT developers, DevSecOps engineers, PKI administrators, platform engineers, security operations teams, enterprise security leaders.

**Code coverage.** Every applicable topic in every section is accompanied by paired **Go** and **Java** implementations. Where the platform demands it (mobile clients, embedded targets), Kotlin/Swift/C examples appear alongside the Go/Java backend pairings.

---

## Sections

| # | File | Scope | Approx. lines / size |
|---|------|-------|----------------------|
| 1 | [01_foundations.md](01_foundations.md) | Foundational cryptography: CIA + authenticity, symmetric/asymmetric primitives, AEAD, hashing, MAC/HMAC, signatures, KDFs, randomness, PFS, PQC overview, crypto agility, replay/nonce/side-channel/fault-injection defenses. | ~2,330 lines / 92 KB |
| 2 | [02_algorithms.md](02_algorithms.md) | Algorithm-by-algorithm reference: AES (GCM/CBC/CTR/SIV/CCM/KW), ChaCha20-Poly1305, RSA (OAEP/PSS), ECC (P-256/384/521, X25519/X448, secp256k1), ECDSA + deterministic, Ed25519/Ed448, SHA-2/3, BLAKE2/3, HKDF/PBKDF2/scrypt/Argon2, HMAC/KMAC/Poly1305, TLS 1.3 suites, ML-KEM/ML-DSA/SLH-DSA/Falcon, hybrid TLS. Plus decision trees and a 2025-2026 defaults table. | ~2,430 lines / 111 KB |
| 3 | [03_pki.md](03_pki.md) | PKI deep dive: trust models, CA hierarchy, ceremony, X.509 anatomy (every extension), cert lifecycle (5 perspectives), revocation (CRL/OCSP/stapling/short-lived), Certificate Transparency, enrollment (ACME/EST/SCEP/CMP/BRSKI), automation (cert-manager, Vault PKI, step-ca, cloud CAs), governance (CP/CPS, WebTrust, ETSI), HSM operations. Plus 15 working Go + Java code examples, OpenSSL cookbook, 25 real-world pitfalls, 8 Mermaid diagrams, 5-level maturity model, 20-item anti-patterns cheat sheet. | ~2,930 lines / 117 KB |
| 4 | [04_tls.md](04_tls.md) | TLS 1.2 / 1.3 deep dive: record layer, key schedule, full handshakes (Mermaid), cipher-suite negotiation, forward secrecy, resumption, mTLS, certificate validation, downgrade protection, performance, mobile/IoT, server config cookbook (NGINX/Envoy/HAProxy/Apache/Caddy/CDN), debugging (openssl s_client, SSLKEYLOGFILE), full Go + Java application examples, anti-patterns, migration playbook (incl. PQ hybrid), hardening checklist, 30-row 1.2 vs 1.3 comparison. | ~1,830 lines / 99 KB |
| 5 | [05_platform_and_secdev.md](05_platform_and_secdev.md) | Platform-specific & secure development: Web (HTTPS, cookies, CSRF, CORS, CSP, WebCrypto, WebAuthn/passkeys); JWT/JOSE (alg-none, key confusion, JWKS rotation, DPoP, mTLS-bound); OAuth 2.0 / OIDC (PKCE, PAR, RAR, mTLS, DPoP); Mobile (Android Keystore, iOS Secure Enclave, pinning, attestation); IoT (secure boot, IDevID, BRSKI, SUIT firmware signing). Plus secure SDLC, secret management, key rotation, secure storage, logging restrictions, testing, SAST, dependency risk, 10 anti-patterns cookbook (Go + Java vulnerable/fixed pairs), 40+ item code review checklist, CI/CD signing (cosign, sigstore, SLSA). | ~2,680 lines / 121 KB |
| 6 | [06_ops_compliance_cases.md](06_ops_compliance_cases.md) | Operational cryptography, DevSecOps, compliance, and real-world case studies. Part A — enterprise secrets management, HSM ops, cloud KMS envelope encryption, Kubernetes crypto ops, multi-region replication & DR, observability, 11 incident runbooks, crypto-agility, PQ migration. Part B — compliance mapping (NIST, FIPS 140-3, FIPS 203/204/205, PCI-DSS v4.0, HIPAA, SOC 2, ISO 27001/27002:2022, GDPR, OWASP ASVS v5 / MASVS v2, CIS, CNSA 2.0, eIDAS) with three matrices. Part C — 10 case studies (Tier-1 bank, payment gateway, IdP, zero-trust enterprise, healthcare HIE, cloud-native SaaS, 10M IoT fleet, industrial IoT, mobile banking, government PKI). Part D — operational crypto maturity model, crypto inventory schema, 12-month roadmap template. | ~3,240 lines / 130 KB |
| 7 | [07_pqc.md](07_pqc.md) | **Post-Quantum Cryptography (dedicated chapter).** Why PQC: Shor's, Grover's, CRQC timeline, harvest-now-decrypt-later. Quantum primer. PQC families. NIST PQC standardization (FIPS 203/204/205). Deep dives on ML-KEM, ML-DSA, SLH-DSA, FN-DSA/Falcon, Classic McEliece. Comparison tables. Hybrid cryptography (X25519 ‖ ML-KEM-768 combiner). PQC in TLS 1.3 / PKI / SSH / IPsec / S/MIME / code signing / JOSE. Use cases by industry & risk class. 5-phase PQ migration roadmap. Performance & engineering tradeoffs. Misconceptions & anti-patterns. Crypto-agility patterns with versioned ciphertext envelope. Compliance & regulatory landscape (CNSA 2.0, NSM-10, ENISA, BSI, ANSSI, eIDAS 2.0). Practical deployment playbook. 8 working Go + Java code examples (ML-KEM/ML-DSA/SLH-DSA KeyGen/Sign/Verify; hybrid KEM combiner; versioned envelope; hybrid TLS server; ML-DSA-65 CSR; SLH-DSA firmware signing). 8 Mermaid diagrams. 15+ FAQ. Recommended defaults table. 24-item PQC hardening checklist. "When to Act" decision tree. | ~1,750 lines / 82 KB |

**Total**: ~17,200 lines / ~750 KB of technical reference content.

---

## Independent Technical Review

| File | Purpose |
|------|---------|
| [REVIEW.md](REVIEW.md) | Executive master review with grades per section, top fixes, recommended enhancements, final verdict, and estimated remediation effort. |
| [REVIEW_part1.md](REVIEW_part1.md) | Line-anchored deep review of §1 Foundations and §2 Algorithms. |
| [REVIEW_part2.md](REVIEW_part2.md) | Line-anchored deep review of §3 PKI and §4 TLS. |
| [REVIEW_part3.md](REVIEW_part3.md) | Line-anchored deep review of §5 Platform/SecDev and §6 Ops/Compliance/Cases. |

The review identifies factual errors, code defects, fictitious library APIs, mis-cited RFCs, compliance over-claims, and editorial inconsistencies, with severity-ranked, line-anchored fixes.

**Status (May 2026):** Required review fixes have been applied to sections 1, 2, 4, 5, and 6. Each modified section now ends with a "Revision History" block listing the applied fixes (e.g., §2 retired all fictitious Go imports like `golang.org/x/crypto/mldsa` and the bogus `subtle.NewAES*` family; §4 corrected the duplicate `0x11EC` codepoint and the SPKI-pinning hostname-verification bug; §5 fixed the JWKS `toJSONObject(true)` private-key leak and added Android attestation chain validation; §6 replaced XOR-folding DUKPT with X9.24-3 §6 CMAC-AES, corrected TR-31 version semantics, CNSA 2.0 scope, QSCD evaluation regime, and ISO 27002:2022 control IDs). Section 3 had no critical defects flagged. A fresh independent review pass is recommended to confirm.

---

## Production-Ready Build Notes

- **Go modules** referenced across the handbook: `crypto/*` (stdlib), `crypto/ecdh` (Go 1.20+), `crypto/mlkem` (where available), `golang.org/x/crypto/*` (ssh, ocsp, hkdf, chacha20poly1305, argon2, curve25519), `github.com/go-jose/go-jose/v4`, `github.com/lestrrat-go/jwx/v2`, `github.com/quic-go/quic-go`, `github.com/spiffe/go-spiffe/v2`, `github.com/hashicorp/vault/api`, AWS/GCP/Azure cloud SDKs.
- **Java dependencies** referenced: JDK 21+ (preferred 24+ for KEM / KDF preview APIs), JCA/JCE, BouncyCastle `bcprov-jdk18on` + `bcpkix-jdk18on`, Tink, Nimbus JOSE+JWT, Spring Security OAuth Resource Server, Vault Java driver, AWS / GCP / Azure SDKs, Netty (for SSLEngine examples).
- **Toolchain**: OpenSSL 3.x, cert-manager v1.14+, HashiCorp Vault 1.16+, cosign 2.x, gosec, find-sec-bugs, Semgrep, CodeQL.

Before adopting any specific code snippet in production, refer to `REVIEW*.md` for known issues in that subsection.

---

## How to Read

- New to applied crypto? Start with §1 Foundations, then read §2 algorithm-by-algorithm sections for whichever primitives your system uses.
- Designing PKI? Start with §3, then §4 for transport.
- Building product features? Jump to §5 by platform (Web / Mobile / IoT) and §5 Part B for secure-development practice.
- Running ops? §6 is your daily reference; pair with the case study closest to your domain.
- Compliance / audit prep? §6 Part B + the three compliance matrices.

---

*This handbook supersedes the earlier "Cryptography Unlocked for Developers" document. Use the per-section files, not a single monolithic PDF, so that targeted updates remain tractable.*
