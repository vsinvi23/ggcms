# Review: CRY1 (Cryptography Engineering, first half)

Agent key: CRY1. Date: 2026-11-04. Module folder: `Learning/06-Cryptography-Engineering/` (docs 01-09, `assets/`).

Sources assigned: handbook 01, 02, 03 (crosswalk only), 04, INDEX; `TLS13_Deep_Technical_Guide.docx` (text extract); `Understanding SSL Certificates for Secure Web Connections.md`; `Certificate.txt`; three images.

## Source table

| Source file | Type | Size | Coverage | Disposition | Notes |
|---|---|---|---|---|---|
| Cryptography_Engineering_Handbook/01_foundations.md | md | 92 KB | Key sections (1, 2.1-2.2, 3, 5-10, 15-17, 19; headings for rest) | Consolidated into 01-05, 08 | Sections 11 (PQC), 12 (agility), 13, 14, 18 only summarised; PQC is CRY2 territory (07_pqc.md) |
| Cryptography_Engineering_Handbook/02_algorithms.md | md | 111 KB | Key sections (2.9-2.10, 3.4, 7, 9, App. E) plus headings | Consolidated into 03, 05, 06, 08 | PQC sections 8, appendices B-D, F-H not used in detail |
| Cryptography_Engineering_Handbook/03_pki.md | md | 117 KB | Headings only | Reference only (cross-linked) | Covered by `09-pki-handbook-crosswalk.md`; PKI content owned by PKI module |
| Cryptography_Engineering_Handbook/04_tls.md | md | 99 KB | Key sections (A-E, H, I, O, P; headings for F, G, J-N, Q) | Consolidated into 06, 07, 08 | Server config cookbook, Go/Java app code (L, N) not reproduced; low added value over doc code |
| Cryptography_Engineering_Handbook/INDEX.md | md | 8 KB | Full | Reference only | Used for scope and review status |
| TLS13_Deep_Technical_Guide.docx (text) | docx | 4.6 KB text | Full | Consolidated into 06 (Outdated - flagged for HKDF sections) | Overview quality; simplifies key schedule incorrectly |
| Understanding SSL Certificates for Secure Web Connections.md | md | 6 KB | Full | Consolidated into 07 | EV green bar and CA list outdated, flagged |
| Certificate.txt | txt | 5 KB | Full | Consolidated into 07 | Generic X.509/EKU/SAN/OCSP study notes. Not a personal certificate or credential; no keys or identifiers present. Nothing redacted |
| cryptography.png (root) | png | 2.3 MB | Viewed | See image table | |
| secImg/cryptography.png and cryptography1.png | png | 2.1 MB each | Viewed | Duplicate of each other | |

Coverage totals: Full 4 (INDEX, docx text, SSL md, Certificate.txt); Key sections 3 (01, 02, 04); Headings only 1 (03).

## Image table

| Image | What it shows (1 line) | Used in doc | Action |
|---|---|---|---|
| cryptography.png (root) | 8-panel symmetric crypto sheet: AES, modes, GCM, nonces/IV, GCM vs CBC+HMAC, nonce reuse, key management | 02, 03 | Copied as `assets/symmetric-crypto-aes-gcm-cheat-sheet.png` |
| secImg/cryptography.png | One-page "Cryptography Cheat Sheet - Complete Guide": RSA/ECC/EdDSA/DH/PQC, symmetric, hashes, MAC, signatures, KDF, RNG, TLS 1.3 flow, comparison matrix, use cases | 01, 04, 05, 08 | Copied as `assets/cryptography-complete-cheat-sheet.png` |
| secImg/cryptography1.png | Byte-identical to secImg/cryptography.png | none | Skipped - exact duplicate (MD5 c5d6e747ea4789a363d752546e391be7, 2,079,524 bytes) |

## Duplicates
- `secImg/cryptography1.png` = `secImg/cryptography.png` (identical hash). The root `cryptography.png` is a different image (different hash, different content).

## Conflicts between sources and corrections made
- TLS13 docx simplifies the HKDF schedule (no `"derived"` salts, single label for both traffic secrets, signs only transcript hash). Corrected in doc 06.
- `04_tls.md`: KeyUpdate flag values reversed (`update_requested(0)`); HRR "never reveals group"; anti-replay cited to RFC 8470 instead of RFC 8446 section 8; hybrid group name `mlkem768x25519` and codepoints 0x11ED/0x11EE likely wrong (0x11EB/0x11EC/0x11ED per my knowledge); Mozilla Modern "five suites" vs three; PCI DSS and "fundamentally broken" overstatements; "Logjam-CCS" term not standard.
- `01_foundations.md`: ML-DSA-65 signature 3293 B is the pre-standard value (final 3309 B); RSA minimum 3072 attributed to NIST SP 800-57; ROCA described as an RNG bug.
- `02_algorithms.md`: GCM-SIV/SIV "FIPS 140-3 Yes" unverified; Java `setNamedGroups("x25519_mlkem768")` "JDK 24+" contradicts `04_tls.md` P.3; "hybrid mandatory from 2026" is policy, not a standard.
- Images: Ed25519 "256-bit security" and Ed448 "448-bit security" are key sizes, not security levels.
- SSL md: EV green bar (IE only), Symantec CA listed, IP-address certificates claim.

## Open questions
- Exact IANA codepoints for `SecP256r1MLKEM768` and `SecP384r1MLKEM1024` and whether ECH is now an RFC (draft-ietf-tls-esni): not verified (no network lookup).
- Current CMVP status of AES-GCM-SIV/SIV.
- JDK version that first supports hybrid PQ TLS groups in stock JSSE.
- Handbook 03 section 3.4.4 RFC number for OCSP multi-stapling (RFC 6961 is my understanding).
- PKI module document filenames were unavailable, so doc 09 refers to PKI book chapters.

## Not done
- No Go/Java code was compiled or run; snippets were checked by reading against standard library APIs from memory.
- No README written (per instructions). CRY2 owns docs 10-19.
