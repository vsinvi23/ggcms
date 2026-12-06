# Review: PKI-A

- Agent key: PKI-A
- Sources assigned: PKI book chapters 01-08 (plus `00-TOC.md`, `00-Flow-Diagram.md`) under `C:\Vivek\Personal\courseDoc\secImg\PKI\`
- Date: 2026-11-04
- Output module: `C:\Vivek\Personal\courseDoc\Learning\07-PKI-and-Certificates\` (docs 01-08; PKI-B owns 09-17)

## Source table

| Source file | Type | Size | Coverage | Disposition | Notes |
|---|---|---|---|---|---|
| `00-TOC.md` | md | ~5 KB | Full | Reference only | Used for chapter order |
| `00-Flow-Diagram.md` | md | ~4 KB | Full | Reference only | Book map; not duplicated |
| `part01-foundations/01-why-pki-exists.md` | md | 46,750 B | Key sections | Consolidated into 01-why-pki-exists.md | Read 1.1, 1.6, 1.7, Summary; 1.2-1.5, 1.8-1.11 skimmed by headings. Date fix: Kohnfelder 1978 |
| `part01-foundations/02-cryptography-deep-dive.md` | md | 63,346 B | Key sections | Consolidated into 02-cryptography-deep-dive.md | Read 2.2-2.4, 2.6-2.8. Skipped 2.1, 2.5, 2.9 detail, 2.11. RSA-4096 security level flagged |
| `part01-foundations/03-pki-components.md` | md | 72,644 B | Key sections | Consolidated into 03-pki-components.md | Read 3.1, 3.2, 3.5-3.8, 3.10, 3.12. 3.3, 3.4, 3.9, 3.11 headings only. OCSP/CRL status updated |
| `part02-certificate-lifecycle/04-certificate-lifecycle.md` | md | 83,065 B | Key sections | Consolidated into 04-certificate-lifecycle.md | Read 4.0-4.1, 4.2 protocol table, 4.4-4.7, Q7. 4.3, 4.8 (other Qs), 4.9, 4.10 not read in detail. CMP RFC date and validity schedule corrected |
| `part03-tls-deep-dive/05-tls-deep-dive.md` | md | 65,450 B | Key sections | Consolidated into 05-tls-deep-dive.md | Read 5.1-5.6, 5.10, Summary. 5.7 packet walkthrough (placeholders), 5.8, 5.9 Q7-Q8 not read. 0-RTT forward-secrecy wording corrected |
| `part04-enterprise-pki/06-enterprise-pki-platforms.md` | md | 77,984 B | Key sections | Consolidated into 06-enterprise-pki-platforms.md | Read 6.1, 6.2, 6.3.1, 6.3.3 (part), 6.4.1, 6.5, 6.7, 6.10. EJBCA, step-ca, Azure, GCP, Venafi sections not read in detail. Product facts are dated |
| `part05-hybrid-pki/07-hybrid-pki.md` | md | 82,514 B | Key sections | Consolidated into 07-hybrid-pki.md | Read 7.2, 7.3.1, 7.4.1, 7.5, 7.7, 7.8, 7.9, Q5; 7.3.2-7.3.3 and 7.4.2-7.4.4 skimmed |
| `part06-cloud-native-pki/08-cloud-native-pki.md` | md | 76,361 B | Key sections | Consolidated into 08-cloud-native-pki.md | Read 8.0-8.5, Q7, 8.8, Summary. 8.1.5 and 8.2.5b-8.2.6 diagrams, 8.7 kind lab not read |
| `app\` (viewer web app) | code | n/a | Not opened | Low value - not used | Instructed to ignore |

Honest coverage tally: 0 Full for the 8 chapters, 8 Key sections, 0 Headings only (2 front-matter files Full). Roughly 35-45 percent of each chapter by volume was read; interview Q&A beyond those cited, exercises and several product sections were not read.

## Image table

| Image | What it shows (1 line) | Used in doc | Action |
|---|---|---|---|
| (none found) | The book contains no image files outside `app\`; all diagrams are ASCII and Mermaid | n/a | Mermaid diagrams re-drawn or condensed in the docs; no assets folder created |

## Duplicates
- No exact duplicates (different file sizes). Content overlaps between chapters: revocation and OCSP appear in ch3 and ch4 (consolidated into 03 and 04 with cross-links); cross-cert/bridge CA appears in ch3 and ch7 (03 gives summary, 07 holds detail); cert-manager and ACME span ch4, ch6, ch8 (cross-linked).

## Source conflicts and corrections made
1. Kohnfelder certificate idea dated "early 1980s"; it is his 1978 MIT thesis (01).
2. RFC 2459 presented as the PKIX profile; superseded by RFC 5280 (01).
3. RSA-4096 listed at ~152-bit security; commonly ~140-bit, NIST table has 3072=128, 7680=192 (02).
4. OCSP/CRL presented as the standing revocation model; CA/B Forum made OCSP optional and CRL mandatory (SC-063, 2024) and some CAs have shut down OCSP; browsers use CRLSets/CRLite (03, 04). Flagged "verify".
5. CMP RFC 4210 dated 1999; published 2005 (RFC 2510 was 1999); RFC 9480 updates it (04).
6. Validity change described as prospective "398 to 47 days"; CA/B Forum SC-081v3 schedule is 200 days from 2026-03-15, 100 from 2027-03-15, 47 from 2029-03-15; given the current date the 200-day tier is active (04). Flagged "verify".
7. Public CAs described as interchangeable for trust; Entrust public TLS trust was restricted by Chrome/Mozilla from late 2024 and its public business sold to Sectigo; Venafi now CyberArk (06). Flagged "verify".
8. 0-RTT described as potentially forward-secret "for that first flight"; early data is not forward secret (05).
9. FIPS 140-2 Level 3 claims for cloud HSMs may now be 140-3 (06).
10. Linkerd cert lifetime "as low as minutes"; docs default 24 hours (08). Flagged "verify".
11. Chapter 8 cross-reference "Chapter 5/16 (Part 5, Hybrid PKI)" for bridge CA is wrong (should be ch3/ch7); and SPIFFE federation is bundle exchange, not cross-certification (08).
12. Hybrid lab uses `DNS:.orgb-shared.example.com`; RFC 5280 does not define a leading dot for dNSName constraints (07).
13. Public CAs moving to serverAuth-only EKU (affects mTLS reuse of public certificates) is an addition, not in the source (04, 05).

## Open questions
- The book's vendor and product claims (AWS Private CA ACME support, Google CAS protocol support, step-ca Enterprise clustering, Vault 1.14 ACME) were not independently verified; Vault ACME in 1.14 matches my knowledge, the others are "per source".
- The exact current status of Let's Encrypt OCSP and Must-Staple, and the Chrome root programme EKU dates, should be confirmed before publication.
- `../06-Cryptography-Engineering/` was empty at writing time, so cross-links point to the folder rather than specific files; update when the handbook files exist.
- Interview Q&A, exercises (kind lab, packet walkthrough, ADCS/EJBCA lab) of the book were largely not carried over; PKI-B/orchestrator may decide whether a separate hands-on doc is wanted.
