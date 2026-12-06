# FIPS and compliance for cryptography

## Why it matters
Auditors and customers ask three things: which algorithms, which validated modules, and where is the evidence. "We use AES-256" is not an answer. You need a mapping from control to implementation, a crypto inventory, and the habit of generating evidence automatically. Standards and dates change, so this doc flags what to verify.

## Core ideas
- **FIPS 140-3**: US/Canada standard for cryptographic **modules** (based on ISO/IEC 19790). Validation is performed by labs and recorded by CMVP. A module is validated, not an algorithm.
- **CAVP**: algorithm validation (test vectors). A CAVP algorithm certificate is not a module validation.
- **FIPS-approved algorithm**: one in a FIPS/SP standard (AES, SHA-2/3, HMAC, RSA, ECDSA, EdDSA via FIPS 186-5, ML-KEM, ML-DSA, SLH-DSA via FIPS 203/204/205).
- **Common Criteria**: product security evaluation scheme; separate from FIPS. EU qualified signature devices are assessed on a CC basis.
- **CNSA 2.0**: NSA suite for National Security Systems (NSS).
- **Crypto inventory / CBOM**: record of every use of cryptography.
- **Crypto-agility**: required to comply as rules change (see doc 15).

## How it works
### Framework map (crypto-relevant)
| Framework | What it asks |
|---|---|
| NIST SP 800-53 Rev 5 | SC-8 (transit), SC-12 (key management), SC-13 (use of crypto), SC-28 (at rest), AU-10 (non-repudiation) |
| NIST SP 800-57 | key lifecycle, strengths, crypto periods |
| NIST SP 800-131A | algorithm transitions |
| PCI DSS v4.x | protect stored account data and keys, strong crypto in transit, annual review of cipher suites and protocols (12.3.3) |
| HIPAA Security Rule | encryption is "addressable" at rest and in transit |
| GDPR Art. 32 | "appropriate technical measures", encryption and pseudonymisation named as examples |
| ISO/IEC 27001:2022 and 27002:2022 | control A.8.24 "Use of cryptography" |
| SOC 2 | CC6.1, CC6.6, CC6.7 |
| OWASP ASVS / MASVS | application and mobile crypto verification requirements |
| eIDAS / eIDAS 2 | qualified signatures and seals, QSCD |
| NIS2, DORA (EU) | risk management duties; crypto policy and incident reporting [added background] |

### Algorithm status quick view (verify with current NIST/NSA text)
| Algorithm | Status note |
|---|---|
| AES-256-GCM | approved; CNSA wants 256-bit |
| ChaCha20-Poly1305 | not a NIST-approved algorithm; do not assume FIPS-scope use |
| AES-GCM-SIV | not on the approved list per source |
| 3DES (TDEA) | encryption disallowed after 2023 |
| SHA-1 | disallowed for signatures; NIST plans broader retirement by 2030 |
| RSA-2048 | acceptable today; NIST IR 8547 (draft) proposes deprecation after 2030, disallow after 2035 |
| ECDSA P-256 | approved; CNSA 1.0 and 2.0 use P-384 / ML-DSA-87, not P-256 |
| Ed25519 | approved in FIPS 186-5; not in CNSA |
| ML-KEM-768 / ML-DSA-65 | approved parameter sets in FIPS 203/204; commercial default |
| ML-KEM-1024 / ML-DSA-87 | required by CNSA 2.0 for NSS |
| LMS/HSS, XMSS | SP 800-208; CNSA 2.0 firmware signing; stateful |

> **Note (source conflict):** Source and review disagree on ChaCha20-Poly1305 FIPS status (source: "Yes (some modules)"; reviewer: effectively no). ChaCha20-Poly1305 is not in NIST's approved list as far as I know, so treat it as non-FIPS. Verify before relying on this.

> **Note (source conflict):** Source B1 says SP 800-131A has "RSA-2048 deprecated 2030"; the reviewer says Rev 3 changes this to "disallowed after 2030". As I understand NIST IR 8547 (initial public draft, November 2024), 112-bit-strength public-key algorithms (RSA-2048, P-224) are deprecated after 2030 and quantum-vulnerable public-key algorithms generally are disallowed after 2035. SP 800-131A Rev 3 was a draft when I last knew; check its status.

> **Note (source conflict):** Source A9.2 calls NIST IR 8547 "final (April 2024)". My understanding is that the initial public draft appeared in November 2024. Verify before relying on this.

### Architecture implications
- **FIPS-only environment**: use a validated module. For Go, the source's `import "crypto/internal/boring"` is invalid (internal package). Options: Go's FIPS 140-3 module mode (Go 1.24+, selected with the `GOFIPS140` setting; verify certificate status), or BoringCrypto with `GOEXPERIMENT=boringcrypto` and the public `crypto/boring.Enabled()`. For Java, run with a validated provider (such as BC-FJA or an OpenSSL/NSS-based module); for services, use OS or library FIPS modes.
- **PCI tokenisation** shrinks scope: store tokens, keep PAN in a vault or PCI-scoped service.
- **HIPAA "addressable"** means implement or document an equivalent measure; it does not mean optional.
- **GDPR pseudonymisation** protects with separated key custody; it does not make data anonymous.

### CNSA 2.0 timeline (verify against the current NSA document)
NSA guidance says to prefer CNSA 2.0 algorithms for software/firmware signing and for web, cloud and networking equipment from 2025-2026, with exclusive use by about 2030 for signing and networking equipment, about 2033 for web/cloud/OS, and all NSS by 2035. NSA does not require hybrid; it prefers pure CNSA 2.0 algorithms, while allowing hybrid where protocols need it.

> **Note (source conflict):** Source 7.16.2 shows "2031 ML-KEM mandatory in NSS networks", "2033 classical disabled for NSS sw/fw signing" and "NSM-10 ... hybrid allowed". These dates do not match my recollection of CNSA 2.0 (firmware signing exclusive by 2030). Treat the source table as unreliable and use the NSA document.

### Evidence pipeline
Auditors want: algorithm inventory, key inventory with owner and rotation date, module validation certificate numbers, HSM and KMS audit logs, rotation proofs, incident drills. Automate: scheduled export of KMS key metadata, certificate inventory, TLS scans, immutable storage (S3 Object Lock) for evidence. Inventory schema fields: asset, algorithm, key size, key id/owner, library and version, validation certificate number, TLS cipher suite, next rotation due.

## Example
Compliance control to implementation, using the source's mapping with a correction.

| Control | NIST 800-53 | ISO 27002:2022 | Implementation |
|---|---|---|---|
| Encrypt at rest | SC-28 | A.8.24 | KMS envelope encryption |
| Encrypt in transit | SC-8 | A.8.24 | TLS 1.3, mTLS in mesh |
| Key custody | SC-12 | A.8.24 | HSM, M-of-N ceremony |
| Algorithm inventory | CM-8 | A.8.24 | CBOM pipeline |

> **Note (source conflict):** The source's PCI column (3.5.1, 3.6.1, 3.6.4 ...) uses a mix of v3.2.1-style and v4.0 numbering as far as I can tell; PCI DSS v4.0 groups key management as 3.6 and 3.7. Check the current PCI DSS v4.0.1 text before quoting requirement numbers. Also, A.5.32 in ISO 27002:2022 is "Intellectual property rights", not cryptography; the source already corrected this to A.8.24.

## Pitfalls and misconceptions
- Quoting algorithm approval as module validation.
- Regex-based "crypto inventory" scanners: they miss most uses because key sizes rarely appear in identifiers. Use AST tools (CodeQL, Semgrep) plus runtime TLS scanning.
- EU QSCDs: the source says "FIPS 140-2 L3+ or CC EAL4+"; the review corrects this to a Common Criteria basis (the source cites EN 419 211; verify the exact EN 419 2xx part for the device type).
- Treating CNSA 2.0 as binding on commercial systems; it is for NSS. Commercial TLS commonly uses ML-KEM-768.
- Assuming "TLS 1.3 + ML-KEM" is currently mandated by CNSA 2.0 (the source already softened this to 2027+).

## Interview questions
1. **FIPS 140-3 versus CAVP?** 140-3 validates a whole module; CAVP validates an algorithm implementation against test vectors.
2. **Does HIPAA require encryption?** Addressable: implement it or document and implement an equivalent alternative.
3. **Why is ChaCha20-Poly1305 awkward in FIPS scope?** It is not an approved algorithm in NIST standards.
4. **What evidence do auditors ask for key management?** Inventory, ownership, rotation records, dual control, HSM/KMS logs.
5. **CNSA 2.0 parameters?** ML-KEM-1024, ML-DSA-87, LMS/XMSS for firmware, AES-256, SHA-384/512.

## Recap
- Validate modules, not just algorithms.
- Keep a live crypto inventory with library and validation cert fields.
- Map controls to implementations once, automate evidence.
- Treat all dates and numbers here as "verify".
- Separate NSS mandates from commercial defaults.
- Retire disallowed algorithms with the agility mechanism from doc 15.

## Sources
- `Cryptography_Engineering_Handbook/06_ops_compliance_cases.md` sections A2.1, B1, B2, B3, B4, D3
- `Cryptography_Engineering_Handbook/07_pqc.md` sections 7.16.2, 7.20
- `Cryptography_Engineering_Handbook/REVIEW_part3.md` Section 6 compliance matrix review
- NIST/NSA dates and FIPS 186-5 / SP 800-131A facts: [added background], verify before relying on them
