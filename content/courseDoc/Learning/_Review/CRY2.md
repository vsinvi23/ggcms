# CRY2 review: Cryptography Engineering, second half (docs 10-19)

Agent key: CRY2. Date: 2026-11-04.
Sources assigned: handbook chapters 05, 06, 07; REVIEW.md, REVIEW_part1/2/3.md; Cryptography_Unlocked.docx; Developer-centric cryptography bible request.docx.
Module folder: `Learning/06-Cryptography-Engineering/` (docs 10-19 are CRY2; 01-08 are CRY1).

## Source table

| Source file | Type | Size | Coverage | Disposition | Notes |
|---|---|---|---|---|---|
| Cryptography_Engineering_Handbook/05_platform_and_secdev.md | md | ~120 KB | Key sections (headings all; web, JWT, mobile/IoT, SDLC, anti-patterns, checklist, revision history read) | Consolidated into 10, 11, 12, 13, 14, 19 | Revision history shows several review findings already patched in source |
| Cryptography_Engineering_Handbook/06_ops_compliance_cases.md | md | ~130 KB | Key sections (A1, A2, A3 intro, A7.1, A8, A9, B1, B2, C1, C3, C7 read; rest by headings and review) | Consolidated into 14, 15, 16, 17 | Case study code not reproduced |
| Cryptography_Engineering_Handbook/07_pqc.md | md | ~82 KB | Key sections (7.1-7.12 key parts, 7.14-7.20); code in 7.13, 7.19, 7.22 headings only | Consolidated into 18 (and 13 for side channels) | Several date/codepoint errors flagged |
| Cryptography_Engineering_Handbook/REVIEW.md | md | ~59 KB | Key sections (summary, sections 5-6, PQC cross-refs) | Reference only (cross-linked) | Used as checklist |
| Cryptography_Engineering_Handbook/REVIEW_part1.md | md | ~42 KB | Key sections (PQC/JEP/Argon2id items via grep) | Reference only | Partly wrong on JEP 496 |
| Cryptography_Engineering_Handbook/REVIEW_part2.md | md | ~51 KB | Key sections (TLS codepoint finding only) | Reference only | TLS chapter is CRY1's |
| Cryptography_Engineering_Handbook/REVIEW_part3.md | md | ~56 KB | Full for sections 5-6 | Reference only | Main checklist |
| Cryptography_Unlocked.docx (text) | docx | ~56 KB | Key sections (chapters 17, 18) | Consolidated into 18, 13, 19; rest is CRY1 territory | ML-DSA-65 sig size outdated |
| Developer-centric cryptography bible request.docx (text) | docx | ~36 KB | Key sections (TOC, runbooks, anti-patterns, defaults) | Consolidated into 19 (brief only, not a fact source) | Earlier sections overlap CRY1 topics |

## Image table

| Image | What it shows | Used in doc | Action |
|---|---|---|---|
| Cryptography_Unlocked/image1.png | Dark cover background with circles/hexagon pattern | none | skipped - decorative |
| Cryptography_Unlocked/image2.png | Plain dark background | none | skipped - decorative |
| Cryptography_Unlocked/image3.png | Dark background with faint circle pattern | none | skipped - decorative |
| Developer-centric.../image1-7.png | 7 tiny black bullet dots (200-250 byte files, distinct hashes) | none | skipped - decorative list bullets |

No assets copied; the `assets/` folder is CRY1's. All images were opened and viewed.

## Review corrections: applied, rejected, already fixed

Applied to concept docs:
- Play Integrity token is JWE-then-JWS, decode server-side (doc 11).
- Android attestation: validate chain to pinned root before reading extension; levels 0/1/2 (doc 11).
- StrongBox request throws without fallback; try/catch (doc 11).
- DPoP: non-empty jti, tighter window, algorithm allowlist (doc 10).
- Never honour jku/x5u (doc 10); JWKS keep-for-verification vs signing window (doc 10).
- Spring aud validation (doc 10, via aud rule).
- `[]byte ==` does not compile in Go (doc 12).
- Envelope parsing: bounds checks, KEK allowlist (doc 14).
- Audit chain canonicalisation (RFC 8785 / deterministic CBOR) (doc 15).
- Algorithm id byte truncation assert (doc 15).
- Magic constant inconsistency (doc 15).
- Metrics `crypto_key_age_seconds`, `signature_verify_fail_total{reason}` (doc 15).
- Go FIPS: `crypto/internal/boring` invalid (doc 16).
- TR-31 B=TDEA, D=AES; AES DUKPT 2^32 counter (doc 17).
- CNSA 2.0 is ML-KEM-1024/ML-DSA-87; ML-KEM-768 is commercial (docs 16, 18).
- ISO 27002 A.5.32 is not cryptography (doc 16).
- QSCD is CC-based, not FIPS (docs 16, 17).
- ChaCha20-Poly1305 not FIPS-approved (docs 16, 19).
- HQC selected 2025; FIPS 206 pending (doc 18).
- No `x/crypto/mldsa` package (doc 18).
- Key ceremony quorum: 3-of-5/4-of-7 are usual (doc 14).
- Vault auto-unseal is a trade-off, not unconditional best practice (docs 14, 15).
- C9 delimiter forgery (doc 17); C6 regex-on-JSON (doc 17).
- Duplicate TLS codepoint issue and ML-KEM-first combiner order (doc 18, own check).

Judged wrong or not applicable (with reason):
- REVIEW_part3 "CRITICAL: `toJSONObject(true)` leaks private keys". The source was already patched. In Nimbus the boolean is `publicKeysOnly`, so `true` omits private params; the source's FOOTGUN comment looks inverted. `toPublicJWKSet()` remains the safe call. Flagged in doc 10 with "verify".
- REVIEW_part1 "JEP 496 is preview in JDK 24". I believe JEP 496 (ML-KEM) and 497 (ML-DSA) were final in JDK 24; JEP 452 is the KEM API (JDK 21). Doc 18.
- REVIEW.md "PCI audit log retention under Req 10.7.1". I recall retention as 10.5.1 (12 months, 3 immediately available). Doc 14, flagged verify.
- REVIEW_part3 "SP 800-131A Rev 3 disallows RSA-2048 after 2030". NIST IR 8547 draft says deprecate after 2030, disallow after 2035. Doc 16.
- REVIEW_part3 "CNSA 2.0 mandates P-384" in algorithm table: P-384 belongs to CNSA 1.0; CNSA 2.0 uses ML-DSA-87/LMS/XMSS. Doc 16.
- REVIEW_part3 "RFC 9482 for CBOR enrolment": could not confirm; doc 11 says verify.
- REVIEW_part2 "standalone ML-KEM codepoints 0x0768-0x076A": I believe 0x11ED is SecP384r1MLKEM1024 and standalone ML-KEM groups are in a different range; not asserted in docs.
- Several findings (XOR DUKPT, TR-31 versions, boring import, BCLMSPublicKey, regex JSON, ISO A.5.32, QSCD) were already fixed in the source revision histories; the REVIEW files are stale on those.

## Source conflicts found (all noted in docs)
- Source 7.5/7.1.1 vs Gidney 2025 on RSA-2048 qubit cost (doc 18).
- Source 7.12.1 TLS codepoints 0x11ED/0x11EE vs 0x11EB/0x11ED (doc 18).
- Source Chrome 124 hybrid claim (doc 18).
- Source combiner order ss_ECDH||ss_KEM vs ML-KEM first (doc 18).
- Source 7.16.2 CNSA 2.0 dates (doc 16).
- Source NIST IR 8547 "final April 2024" vs draft Nov 2024 (doc 16).
- Source GCM "2^48 birthday bound" vs NIST 2^32 (doc 12).
- Source `runtime.MemClr` not a public Go API (doc 12).
- Unlocked ML-DSA-65 signature 3293 vs FIPS 204 3309 (doc 18).
- Source PKCS#11 v3.1 PQ mechanisms (doc 18, verify).
- Source PCI numbering mixes v3.2.1 and v4.0 (doc 16).

## Duplicates
- Cryptography_Unlocked.docx chapters 1-16 and the bible brief's early sections overlap CRY1's material and the handbook's foundations; not duplicated here.
- No exact duplicate files found among the 10 images (md5 distinct for bible images; sizes differ).

## Open questions
- Verify current status: FIPS 206, HQC draft, SP 800-131A Rev 3, SP 800-227, NIST IR 8547 final, FIPS 140-2 historical date outcome, PKCS#11 PQ version, Java hybrid TLS in SunJSSE, Chrome/Firefox hybrid release numbers, BC version supporting final FIPS 203/204/205.
- Case studies C2, C4, C5, C6, C8, C9, C10 were summarised from headings and the review notes, not read in full.
- PQC sections 7.13, 7.19, 7.21, 7.22 (certificates, envelope code, playbook) were only skimmed by heading.
- No code was executed or compiled; snippets are written to match APIs as recalled.
