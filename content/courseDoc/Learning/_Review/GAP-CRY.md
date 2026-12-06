# Review: GAP-CRY (gap fill for Cryptography Engineering)

Agent key: GAP-CRY. Date: 2026-11-04. Scope: unread parts listed in `CRY2.md` and `CRY1.md`. Nothing was compiled or run; API checks are by reading against what I know of the libraries and are marked as such.

## 1. Case studies in `06_ops_compliance_cases.md` (doc 17)

| Section | Source lines | Read status | Added to doc 17 |
|---|---|---|---|
| C2 P2PE gateway | 1901-2043 | Full | New "Part C" entry: scenario, root cause (XOR-fold pseudo-DUKPT, since removed), failed control, lesson, checklist |
| C4 SPIFFE/SPIRE | 2201-2327 | Full | Same format. Added: removing a registration entry does not kill an issued SVID until expiry [added background] |
| C5 Healthcare HIE | 2329-2448 | Full | Same format. `AtnaLog` is a structured slog record, not the ATNA wire format |
| C6 SaaS BYOK/HYOK | 2450-2597 | Full | Same format. Regex JSON parsing (fixed in source), fail-open `backend()` routing |
| C8 Industrial IoT | 2732-2853 | Full | Same format. Source Go `VerifyFirmware`: `parseCert` stub returns nil, no `KeyUsages` in `Verify`; Java truststore empty |
| C9 Mobile banking | 2855-2977 | Full | Same format. Delimiter forgery in `DynamicLink`; per-use biometric auth needs `BiometricPrompt` CryptoObject [added background] |
| C10 Government PKI | 2979-3102 | Full | Same format. `VerifySOD` uses `dsc.SignatureAlgorithm` (the CSCA-over-DSC algorithm) to verify the SOD |

Also read: D1-D4 (Part D, lines 3106-3198) as a by-product; nothing added (outside the task).
These are reference architectures, not real incidents; doc 17 says so. Unverifiable figures (HIPAA penalty, 24-72 h notifications, 5 min kill-switch response) are marked per source.

## 2. `07_pqc.md` code sections (doc 18)

| Section | Read status | Added to doc 18 |
|---|---|---|
| 7.13 PQC in PKI (lines 882-994) | Full | Explanation of composite vs hybrid certs and migration plan; API check. Go `x509.CreateCertificate` with a circl ML-DSA key will not work (crypto/x509 supports only RSA/ECDSA/Ed25519): source conflict note. Java BC names plausible, string `"ML-DSA-65"` to verify |
| 7.19 Crypto-agility (1131-1290) | Full | API check (crypto/mlkem, ecdh, hkdf, JDK KEM/XDH names correct as I recall); five defects listed (unchecked slice bounds, ignored GCM error, header not authenticated, pure-ML-KEM id contradicts hybrid advice, trusts attacker-supplied alg); corrected Go `Open` supplied |
| 7.22 Working code examples (1350-1478) | Full (it is an index plus 7.22.8) | Cross-references to 7.5.5, 7.6.4, 7.7.5, 7.11.4, 7.12.3 and Java counterparts noted but those bodies not re-read. 7.22.8 SLH-DSA firmware signing: design explained, circl `slhdsa` signatures unverified (pointer types, message wrapper, `Verify` argument order), BC `slhdsa` names match my recollection |

Not re-read by me: 7.5.5, 7.5.6, 7.6.4, 7.6.5, 7.7.5, 7.7.6, 7.11.4, 7.11.5, 7.12.3, 7.12.4 (code bodies referenced from 7.22). Doc 18 states this.

## 3. Handbooks 01, 02, 04 (CRY1 skipped sections)

Coverage after this pass (Key sections only, now broader; not Full).

| File | Sections read now | Added to |
|---|---|---|
| 01_foundations.md | 2.3 (start), 4.1/4.2/4.5, 13, 14.1-14.2, 14.5, 18, 19.7-19.9 | doc 02 (blind-index equality search), doc 08 (fault injection; Ed25519 conflict) |
| 02_algorithms.md | 2.3-2.8 (full), 4.2-4.5, 6.2-6.3, App F | doc 03 (CTR, SIV, CCM, KW/KWP, ChaCha/XChaCha details; two conflict notes), doc 04 (KMAC, BLAKE2/3, pepper, scrypt; BC import conflict), doc 08 (App F calendar caveat) |
| 04_tls.md | F, G.1-G.6, J, K, M | doc 06 (resumption/STEK fleet, latency, constrained stacks/DTLS/EDHOC, debugging, alerts), doc 07 (SAN identity, per-env client CA, pin rotation with emergency key) |

Duplicate check: grep over docs 01-08 before each addition. Already covered and therefore not re-added: HPKE, replay/sliding window, SIV/CCM/KW at summary level, RSA-CRT (one line), STEK (one line), ECH, SPKI pin and backup pin, OCSP stapling.

Still unread (headings only or not read): 01 sections 2.3 body and 2.4 (ECB code), 3.2-3.5 (RSA, DH, ECDSA hazards, performance), 4.3-4.4 (envelope code), 5.3-5.4, 6.x, 7.x, 8.x (CRY1 read these), 11 and 12 (PQC/agility; CRY2 territory), 14.3-14.4, 16, 17; 02 sections 2.1-2.2, 3.1-3.3, 3.5-3.9, 4.1, 4.4 sample, 5.x, 7 detail, 8 (PQC, CRY2), appendices A-D, G, H; 04 sections L (server config cookbook), N (Go/Java code), Q (diagrams), B.7-B.10 detail, C, D.2-D.4, E.3 detail, H.1-H.5 detail. 03_pki.md remains headings only (PKI module).

Corrections recorded as source-conflict notes: handbook 02 SIV FIPS/CNSA inconsistency, RFC 7253 and RFC 8709 mis-citations, AES-KW "KCV" label, BC SHAKE/BLAKE3 imports, handbook 04 `javax.net.ssl.keyLogFile`, SPIFFE host-only check, decrypt_error "PSK clock skew", handbook 01 Ed25519 "fault-tolerant by design".

## 4. Decorative images

All 10 images opened and viewed (extracted from the .docx media folders into a temp directory, nothing written to the module).

| Image | What it shows | Decision |
|---|---|---|
| Cryptography_Unlocked image1.png (31.9 KB) | Dark navy background, faint hexagon grid, concentric circles, corner brackets | Decorative, confirmed |
| Cryptography_Unlocked image2.png (6.4 KB) | Plain dark navy fill | Decorative, confirmed |
| Cryptography_Unlocked image3.png (18.4 KB) | Dark navy, faint concentric circles, corner brackets | Decorative, confirmed |
| Developer-centric... image1-7.png (212-249 B) | A single black bullet dot each | Decorative bullets, confirmed |

CRY1's images (the two cheat sheets) are content images and stay used; unchanged.

## Open questions
- circl `slhdsa` exact API and whether circl `mldsa65` keys can be wrapped for X.509 in any current release.
- JDK algorithm string for `KEM.getInstance` ("ML-KEM" vs "ML-KEM-768"); BC registration of the bare "ML-DSA-65" name.
- CMVP status of AES-SIV and AES-GCM-SIV; Go version that added RSA verify-after-sign.
