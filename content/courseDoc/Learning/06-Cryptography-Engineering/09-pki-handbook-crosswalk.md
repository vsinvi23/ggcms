# 09 - Crosswalk: handbook PKI section to the PKI book and PKI module

## Why it matters
`Cryptography_Engineering_Handbook/03_pki.md` (about 117 KB) is a second, code-heavy treatment of PKI. The PKI module (`../07-PKI-and-Certificates/`) is built from the PKI book chapters under `secImg/PKI/chapters/`. This page tells you which PKI chapter covers each handbook section, so you read PKI material once, and lists what is unique to the handbook so the PKI module can keep it.

## Core ideas
- Coverage here was decided from the handbook's headings and keyword searches across the PKI chapters, not from a full read of `03_pki.md`. Treat "covered" as "same topic present", not "same depth".
- PKI book chapters are named by number: ch 01 `01-why-pki-exists`, ch 02 `02-cryptography-deep-dive`, ch 03 `03-pki-components`, ch 04 `04-certificate-lifecycle`, ch 05 `05-tls-deep-dive`, ch 06 `06-enterprise-pki-platforms`, ch 07 `07-hybrid-pki`, ch 08 `08-cloud-native-pki`, ch 09 `09-zero-trust-identity`, ch 10 `10-mtls-brokerage`, ch 11 `11-hsm`, ch 12 `12-enterprise-challenges`, ch 13 `13-threat-modeling`, ch 14 `14-pki-operations`, ch 15 `15-interview-masterclass`, ch 16 `16-case-studies`, ch 17 `17-future-of-pki`.
- Each chapter reference below links to the matching document in `../07-PKI-and-Certificates/` (same numbering as the book chapters).

## How it works
Handbook section to PKI book chapter:

| Handbook `03_pki.md` section | PKI book chapter covering it | Overlap |
|---|---|---|
| 3.1.1 Trust models | ch [01](../07-PKI-and-Certificates/01-why-pki-exists.md) (1.1, 1.3, 1.4 trust problem, identity vs trust); ch [03](../07-PKI-and-Certificates/03-pki-components.md) (3.2) | Full |
| 3.1.2-3.1.4 Root, intermediate, issuing CAs | ch [03](../07-PKI-and-Certificates/03-pki-components.md) (3.2 CAs: root, intermediate, offline, issuing) | Full |
| 3.1.5 Cross-certification and bridge CAs | ch [03](../07-PKI-and-Certificates/03-pki-components.md) (3.2); ch [07](../07-PKI-and-Certificates/07-hybrid-pki.md) (7.5 cross-certification mechanics) | Full |
| 3.1.6 Subordinate CA constraints (path length, name constraints) | ch [03](../07-PKI-and-Certificates/03-pki-components.md) (name constraints); ch [07](../07-PKI-and-Certificates/07-hybrid-pki.md); ch [13](../07-PKI-and-Certificates/13-threat-modeling.md) | Partial |
| 3.1.7 Multi-cloud PKI | ch [06](../07-PKI-and-Certificates/06-enterprise-pki-platforms.md) (6.4 cloud-managed CAs); ch [07](../07-PKI-and-Certificates/07-hybrid-pki.md) (hybrid models) | Partial |
| 3.1.8 Service mesh PKI | ch [08](../07-PKI-and-Certificates/08-cloud-native-pki.md) (8.2 service mesh integration); ch [10](../07-PKI-and-Certificates/10-mtls-brokerage.md) | Full |
| 3.1.9 SPIFFE/SPIRE | ch [08](../07-PKI-and-Certificates/08-cloud-native-pki.md) (8.1) | Full |
| 3.2 X.509 anatomy (TBSCertificate, DN, serial, validity, SPKI, extensions) | ch [03](../07-PKI-and-Certificates/03-pki-components.md) (3.5 AIA and extension use); ch [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md) (4.1 request, 4.2 issuance); this module `07-ssl-tls-certificates-and-validation.md` (field summary) | Partial; see unique list |
| 3.3 Certificate lifecycle (keygen, CSR, RA, issuance, distribution, deployment, monitoring, rotation, revocation, recovery) | ch [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md) (4.1-4.7); ch [03](../07-PKI-and-Certificates/03-pki-components.md) (3.3 RA); ch [14](../07-PKI-and-Certificates/14-pki-operations.md) (14.1-14.2) | Full |
| 3.3.10 Five stakeholder perspectives | ch [14](../07-PKI-and-Certificates/14-pki-operations.md) (operations); ch [12](../07-PKI-and-Certificates/12-enterprise-challenges.md) (ownership) | Partial |
| 3.4 Revocation (CRL, OCSP, stapling, Must-Staple, CRLite, short-lived) | ch [03](../07-PKI-and-Certificates/03-pki-components.md) (3.6 CRL, 3.7 OCSP); ch [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md) (4.6 revocation, CRLite); ch [17](../07-PKI-and-Certificates/17-future-of-pki.md) (17.4 short-lived) | Full |
| 3.4.4 OCSP multi-stapling (RFC 6961 / RFC 8954 per source) | none | Unique |
| 3.5 Certificate Transparency (RFC 6962/9162, SCT embedding, monitoring) | ch [03](../07-PKI-and-Certificates/03-pki-components.md) (3.8 CT logs); ch [13](../07-PKI-and-Certificates/13-threat-modeling.md) (13.7 CT as detective control) | Full |
| 3.6.1 ACME (RFC 8555) | ch [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md); ch [17](../07-PKI-and-Certificates/17-future-of-pki.md) (17.5 ACME beyond the web); ch [08](../07-PKI-and-Certificates/08-cloud-native-pki.md) | Full |
| 3.6.2-3.6.4 ACME EAB, ARI, profiles | none | Unique |
| 3.6.5-3.6.7 EST, SCEP, CMP | ch [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md) (SCEP, EST, CMP mentions); ch [06](../07-PKI-and-Certificates/06-enterprise-pki-platforms.md) (platform support); ch [07](../07-PKI-and-Certificates/07-hybrid-pki.md) | Partial |
| 3.6.8 BRSKI (RFC 8995) and IoT bootstrap | none (IoT only in ch [16.6](../07-PKI-and-Certificates/16-case-studies.md) as a case) | Unique |
| 3.7.1 cert-manager | ch [08](../07-PKI-and-Certificates/08-cloud-native-pki.md) (8.3) | Full |
| 3.7.2-3.7.4 Vault PKI, step-ca, cloud private CAs | ch [06](../07-PKI-and-Certificates/06-enterprise-pki-platforms.md) (6.3 internal CAs, 6.4 cloud CAs) | Full |
| 3.7.5 Auto-rotation patterns | ch [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md) (4.5 rotation); ch [14](../07-PKI-and-Certificates/14-pki-operations.md) (14.2) | Full |
| 3.7.6 CI/CD signing (cosign, in-toto) | none | Unique |
| 3.8.1 CP/CPS (RFC 3647) | ch [03](../07-PKI-and-Certificates/03-pki-components.md) (3.12 policy authority) | Full |
| 3.8.2-3.8.4 Approvals, audit logs, compliance frameworks | ch [14](../07-PKI-and-Certificates/14-pki-operations.md) (14.3 assurance, 14.5 compliance) | Full |
| 3.8.5 HSM operations | ch [11](../07-PKI-and-Certificates/11-hsm.md) (all) | Full |
| 3.9 Working code examples (15 Go and Java programs) | ch [04.9](../07-PKI-and-Certificates/04-certificate-lifecycle.md), [07.7](../07-PKI-and-Certificates/07-hybrid-pki.md), [08.7](../07-PKI-and-Certificates/08-cloud-native-pki.md), [10.7](../07-PKI-and-Certificates/10-mtls-brokerage.md), [11.12](../07-PKI-and-Certificates/11-hsm.md) (hands-on exercises, mostly OpenSSL/shell) | Unique as Go/Java code |
| 3.10 OpenSSL CLI cookbook | exercises in ch [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md), [07](../07-PKI-and-Certificates/07-hybrid-pki.md) | Partial |
| 3.11 Real-world pitfalls | ch [12](../07-PKI-and-Certificates/12-enterprise-challenges.md) (12.7 outages); ch [13](../07-PKI-and-Certificates/13-threat-modeling.md) | Partial |
| 3.12 Mermaid diagrams (hierarchy, root ceremony, ACME, OCSP stapling, CT, cross-cert, IoT, mesh rotation) | ch [03](../07-PKI-and-Certificates/03-pki-components.md), [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md), [07](../07-PKI-and-Certificates/07-hybrid-pki.md), [08](../07-PKI-and-Certificates/08-cloud-native-pki.md), [11.4](../07-PKI-and-Certificates/11-hsm.md) | Full except the IoT/BRSKI diagram |
| 3.13 PKI maturity model (5 levels) | ch [06](../07-PKI-and-Certificates/06-enterprise-pki-platforms.md), [12](../07-PKI-and-Certificates/12-enterprise-challenges.md), [14](../07-PKI-and-Certificates/14-pki-operations.md) mention maturity; no 5-level model | Unique |
| 3.14 Anti-patterns cheat sheet | ch [12](../07-PKI-and-Certificates/12-enterprise-challenges.md), [13](../07-PKI-and-Certificates/13-threat-modeling.md) | Partial |

TLS and cryptography parts of the PKI book that overlap with this module:

| PKI book | This module |
|---|---|
| ch [02](../07-PKI-and-Certificates/02-cryptography-deep-dive.md) cryptography deep dive (RSA, ECC, hashing, signatures, key exchange, PQC) | `05-public-key-and-signatures.md`, `04-hashes-macs-and-kdfs.md` |
| ch [05](../07-PKI-and-Certificates/05-tls-deep-dive.md) TLS deep dive (1.2 vs 1.3, handshake, resumption, FS, renegotiation, ALPN/SNI/ECH) | `06-tls-13-handshake-and-records.md` |
| ch [04.4](../07-PKI-and-Certificates/04-certificate-lifecycle.md) certificate validation | `07-ssl-tls-certificates-and-validation.md` |

## Example
A reader who wants OCSP stapling end to end: read `07-ssl-tls-certificates-and-validation.md` (client behaviour), then PKI book ch [03](../07-PKI-and-Certificates/03-pki-components.md) section 3.7 (OCSP) and ch [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md) section 4.6 (revocation), then handbook `03_pki.md` 3.4.3-3.4.4 and 3.9.8 for the Go client check and multi-stapling.

## Pitfalls and misconceptions
- Assuming "unique to the handbook" means "important": some items (BRSKI, CMP) matter only for IoT or specific enterprise setups.
- Not reconciling RFC numbers: the handbook cites OCSP multi-stapling as RFC 8954 in a heading; RFC 8954 is the OCSP "nonce" update and multi-stapling is RFC 6961 (TLS 1.2 `status_request_v2`). I could not verify the handbook's exact citation from headings alone; check section 3.4.4 before reusing.
- The handbook states ACME, EAB and ARI items partly by IETF draft names (`draft-ietf-acme-ari`, `draft-aaron-acme-profiles`). Drafts may have been renumbered or published as RFCs; re-check the status.
- Treating handbook code as production-ready: the handbook's own `REVIEW*.md` files record known defects; section 3 was reported to have no critical defects but a fresh review is recommended.

> **Note (source conflict):** per `INDEX.md`, `03_pki.md` received no fixes in the May 2026 review pass while sections 1, 2, 4, 5 and 6 did. Its code and RFC citations are therefore the least re-checked part of the handbook.

## Interview questions
1. **Where do cross-certification and bridge CAs fit in PKI design?** Joining separate trust domains (mergers, partner PKIs) without sharing roots; mechanics in PKI ch [07.5](../07-PKI-and-Certificates/07-hybrid-pki.md).
2. **Why does the PKI book treat TLS separately from the certificate lifecycle?** Lifecycle is about issuing and managing certificates; TLS is the protocol that consumes and validates them.
3. **Name PKI topics in the handbook not in the PKI book.** BRSKI/IoT bootstrap, ACME EAB/ARI/profiles, OCSP multi-stapling, CI/CD signing with cosign/in-toto, a 5-level maturity model, 15 Go/Java code samples.

## Recap
- Most of handbook section 3 is already covered by PKI book ch [03](../07-PKI-and-Certificates/03-pki-components.md), [04](../07-PKI-and-Certificates/04-certificate-lifecycle.md), [06](../07-PKI-and-Certificates/06-enterprise-pki-platforms.md), [08](../07-PKI-and-Certificates/08-cloud-native-pki.md), [11](../07-PKI-and-Certificates/11-hsm.md), [13](../07-PKI-and-Certificates/13-threat-modeling.md), [14](../07-PKI-and-Certificates/14-pki-operations.md).
- Keep these unique handbook items in the PKI module: BRSKI/IoT bootstrap, ACME EAB/ARI/profiles, OCSP multi-stapling, cosign/in-toto signing, the 5-level maturity model, ASN.1/DER, DN and serial-number entropy detail, the Go/Java code and OpenSSL cookbook (3.9-3.10), hot-reload TLS servers (3.9.14-3.9.15).
- Re-verify RFC and draft citations before reuse.
- Do not duplicate PKI book content in this cryptography module; link instead.

## Sources
- `Cryptography_Engineering_Handbook/03_pki.md` (headings only; sections 3.0-3.14 outline).
- `Cryptography_Engineering_Handbook/INDEX.md` (section scope and review status; full).
- `secImg/PKI/chapters/part01-foundations` to `part15-future-of-pki` (headings and keyword searches only).
