# Review: APPSEC (Application Security and Governance)
Agent key: APPSEC. Date: 2026-11-04. Module: `Learning/10-Application-Security-and-Governance/` (12 docs, 12 assets).

## Source table
| Source file | Type | Size | Coverage | Disposition | Notes |
|---|---|---|---|---|---|
| SecuirtyIntroduction.docx | docx | 44 KB | Full | Consolidated into 01-security-fundamentals.md | Crypto section kept as a decision guide; links to module 06. Corrected password hashing and signature wording. |
| secImg/WebSecurity/WebSecurity.docx | docx | 83 KB | Full | Consolidated into 05-web-security-basics.md | XSS and CSRF only. Blacklist advice corrected. 2 images used. |
| OWASP-API-Security-Top-10.pdf | pdf (33 slides) | 3.4 MB | Full | Consolidated into 03 and 04 | Edition is OWASP API Security Top 10 - 2023; names match. Slide statistics kept "per source". |
| secImg/owasp/microservices+API+security.pdf | pdf (7 pp) | 1.1 MB | Key sections (Section VI API Security; others skimmed) | Consolidated into 07-microservice-api-authentication-patterns.md | 2018 paper; four source-conflict notes added. |
| secImg/owasp/Underprotected+APIs+-+links.docx | docx | 14 KB | Full | Reference only (cross-linked) | Only the OWASP REST cheat sheet link kept; old owasp.org wiki link dropped as dead/legacy. |
| secImg/owasp/Underprotected+APIs+-+links (1).docx | docx | 14 KB | Full | Duplicate of Underprotected+APIs+-+links.docx | Same size and MD5 (9533E921...). |
| Coordinated_Vulnerability_Disclosure_FINAL.pdf | pdf (22 pp) | 355 KB | Full | Consolidated into 08-vulnerability-disclosure.md | Internal limited-distribution deck; company, presenter and tool names omitted; role model generalised. |
| OSS Guidelines and Use.docx | docx | 2.1 MB | Full | Consolidated into 09 and 10 | Case studies moved to doc 10. Three factual conflicts flagged. |
| Security Spotlight_Security Incidents  Secure Code Training.pdf | pdf (15 pp) | 1.4 MB | Full | Consolidated into 10-security-incident-lessons.md | Internal ticket ids, vendors and product promotion (pp.10-15) omitted. |
| Security Spotlight Cloud Security Essentials.pdf | pdf (16 pp, scanned) | 2.5 MB | Key sections - all 16 pages viewed as rendered images (no OCR) | Consolidated into 11-cloud-security-essentials.md | Slides were legible, so no OCR needed; transcription is manual from images. Rendered to `c:\tmp\appsec_scan\`. |
| secImg/Stride.png | png | 1.8 MB | n/a | Duplicate of secImg/Stride_Relstionship_prop.png | MD5 B7154B8D identical; root copy used only as a duplicate. |

## Image table
| Image | What it shows (1 line) | Used in doc | Action |
|---|---|---|---|
| secImg/Stride_Relstionship_prop.png | STRIDE table, relationships, controls, attack chain | 02 | copied (stride-relationships-controls-properties.png) |
| Stride.png (root) | Identical to above | - | skipped - duplicate (same hash) |
| secImg/SecureSDLC.png | Nine-phase SSDLC activities and deliverables | 06 | copied |
| secImg/Sec_Concept.png | Security architect handbook one-pager | 01, 12 | copied |
| secImg/Sec_password.png | Password security and storage cheat sheet | 01 | copied. Not authentication flow; it is password storage (crypto/auth boundary). The IAM agent may also reference it; no duplicate copy conflict since each module has its own assets folder. |
| WebSecurity/image1.png | Stored XSS flow | 05 | copied (xss-attack-flow.png) |
| WebSecurity/image2.png | Reflected XSS flow | 05 | copied (reflected-xss-flow.png) |
| OSS Guidelines and Use/image1.png | Log4j JNDI attack flow (GovCERT.ch) | 10 | copied |
| OSS Guidelines and Use/image2.png | XZ Utils supply chain attack flow | 10 | copied |
| OSS Guidelines and Use/image3.png | Dependency-Track component view | 09 | copied |
| Cloud Security Essentials p3, p7, p12 | Shared responsibility, private-by-default, top-5 exposures slides | 11 | rendered from PDF with PyMuPDF and copied |
| Cloud Security Essentials other pages | Remaining slides | 11 | text transcribed only; not copied (mostly decorative) |

## Duplicates found
- `Underprotected+APIs+-+links.docx` and its "(1)" copy (identical hash).
- `Stride.png` and `Stride_Relstionship_prop.png` (identical hash).

## Source conflicts (corrected in docs with notes)
- Passwords: "SHA-256 + salt" vs current guidance of Argon2id/bcrypt/scrypt (doc 01).
- "Signature = encrypted hash" is a simplification (doc 01). 3DES described as legacy (doc 01).
- XSS: "blacklist HTML tags" vs allowlist and output encoding (doc 05).
- Microservices paper: JWT `alg: AES256` invalid; signing key description; multi-week token life; deprecated OAuth flows; JWT does not sign the HTTP request; HTTP Signatures draft later became RFC 9421 (doc 07).
- OWASP API deck: T-Mobile 2021 labelled as BOLA; public accounts differ (doc 03). Statistics (57%, 30%, 85%, 87M, 300,000) kept per source.
- OSS guide: Equifax/Struts "unmaintained" (doc 09); event-stream described as typosquatting (doc 09); Oracle v. Google described as GPLv2 licensing issue (doc 09); XZ backdoor "in the compiled binary" vs release tarballs (doc 10).
- Web Top 10: handbook image shows the 2021 list; the training deck mentions a 2025 edition; list not reproduced for 2025 because it is not in the sources.

## Open questions
- Verify with primary sources: Trivy compromise exposure windows and version numbers (doc 10, per source); the 2015 insurance-company Commons Collections example and other unnamed examples in the OSS guide (not used as facts).
- CRA reporting dates are not in the source; doc 08 only mentions CRA as an overlay and tells readers to verify the text.
- Confirm whether the IAM agent also uses Sec_password.png; if so, consider cross-linking instead of duplicating.
- Untouched by this agent: `secImg/owasp/AUTHENTICATION+AND+AUTHORIZATION+IN+MICROSERVICE-BASED+SYSTEMS...pdf` and `SECURING+MICROSERVICES...pdf` were not in assignment (microservice surveys), left for architecture/identity agents.
