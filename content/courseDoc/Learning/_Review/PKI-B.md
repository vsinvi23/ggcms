# Review: PKI-B

- Agent key: PKI-B
- Sources: PKI book chapters 09-17 under `C:\Vivek\Personal\courseDoc\secImg\PKI\chapters\` (parts 07-15)
- Date: 2026-11-04
- Output: `Learning/07-PKI-and-Certificates/09-...17-*.md` (9 docs, about 13,200 words)

## Source table

| Source file | Type | Size | Coverage | Disposition | Notes |
|---|---|---|---|---|---|
| part07-zero-trust-identity/09-zero-trust-identity.md | md | 50 KB | Key sections | Consolidated into 09-zero-trust-identity.md | Read 9.2, 9.4-9.6, Q6, threat table, summary, exercise. 9.1, 9.3 (partly), other Qs skimmed |
| part08-mtls-brokerage/10-mtls-brokerage.md | md | 65 KB | Key sections | Consolidated into 10-mtls-brokerage.md | Read 10.1-10.4, Q6-Q8, threat table, summary. 10.5 worked architectures and 10.7 hands-on not read |
| part09-hsm/11-hsm.md | md | 49 KB | Key sections | Consolidated into 11-hsm.md | Read 11.2-11.11 (Q5), 11.13, summary. 11.1, 11.12 not read |
| part10-enterprise-challenges/12-enterprise-challenges.md | md | 49 KB | Key sections | Consolidated into 12-enterprise-challenges.md | 12.2, 12.7, 12.9, Q3, 12.12, summary read; 12.3-12.6, 12.8 playbook headings only; 12.1, 12.11 not read |
| part11-threat-modeling/13-threat-modeling.md | md | 44 KB | Key sections | Consolidated into 13-threat-modeling.md | 13.1-13.5, 13.7, 13.9-13.11 read. STRIDE table cells only partly visible (truncated), so rewritten. 13.6, 13.8, 13.13, Q answers not read |
| part12-pki-operations/14-pki-operations.md | md | 70 KB | Key sections | Consolidated into 14-pki-operations.md | 14.2-14.5 read; 14.1 metrics only; Q answers composed from chapter content, not copied |
| part13-interview-masterclass/15-interview-masterclass.md | md | 39 KB | Key sections | Consolidated into 15-interview-masterclass.md (question bank) | 15.1-15.2, 15.4-15.6, 15.8 read; 15.3 partial; 15.7 mock transcript only debrief read |
| part14-case-studies/16-case-studies.md | md | 46 KB | Key sections | Consolidated into 16-case-studies.md | 16.1-16.2 read; 16.3-16.7 partial; Q answers mostly composed; 16.9, 16.10 not read |
| part15-future-of-pki/17-future-of-pki.md | md | 55 KB | Key sections | Consolidated into 17-future-of-pki.md | 17.1-17.12 read; 17.13, 17.14 headings only |
| chapters 01-08, 00-TOC.md, 00-Flow-Diagram.md | md | - | Not read | Reference only (PKI-A scope) | Cross-references to them are described by chapter name |

## Image table

| Image | What it shows | Used in doc | Action |
|---|---|---|---|
| (none) | The nine chapters contain no embedded images (grep for `![` found none); all diagrams are ASCII, rewritten as Mermaid or tables | - | N/A |

## Duplicates
None among the nine files (distinct hashes). Internal overlap: Chapter 15's rapid-fire list repeats earlier chapters' content (folded into the question bank). Threat-model tables recur at the end of every chapter (folded into each doc).

## Source conflicts and corrections made (all marked in the docs)
1. Ch9: SVID "SAN carries workload attestation selectors" is wrong. An X.509-SVID has one URI SAN (the SPIFFE ID); selectors live in SPIRE registration.
2. Ch10: Envoy cert extraction via `header_to_metadata` is not the usual mechanism (`forward_client_cert_details` / XFCC / peer-cert formatters).
3. Ch11: FIPS 140-2 sunset described loosely (submissions closed Sept 2021, certificates historical from Sept 2026); KMIP "originally XML" (TTLV is primary); AWS CloudHSM "Luna-based" and GCP Cloud HSM described inconsistently (11.6 vs 11.10). Kept as "per source". Ch11 "Next" link points to a stale IoT chapter title.
4. Ch12: cross-signing a new root with a suspected-compromised old root flagged as risky.
5. Ch14: PCI DSS requirement numbers match v3.2.1, not v4.0 (3.6/3.7); FedRAMP "U.S. person" claim stated too generally.
6. Ch15: OCSP currency (CA/B Forum made OCSP optional; Let's Encrypt ended OCSP in 2025), EV indicator removal, mTLS vs bearer nuance (RFC 8705, DPoP), STAR example's fail-open step.
7. Ch17: SLH-DSA sizes ("tens of KB" vs about 8-50 KB), synced passkeys "never leave the device", FN-DSA status, 47-day schedule dates added (CA/B Forum SC-081v3, recalled, flagged to verify).
8. Cross-chapter references in the source are inconsistent (for example ch15 cited for ACME, ch9 cited for CP/CPS, ch12 "Next" link). Not propagated.

## Added background (marked `[added background]` in docs)
PKCS#11/KMIP detail, FIPS 140-2 timeline, PCI DSS v4.0 numbering, OCSP/EV currency, CA/B Forum dates, Grover note, SoftHSM2 and OpenSSL examples, STRIDE for ACME, Envoy example. Code examples are original, not from the source; the Envoy and OpenSSL 3.5 examples were not executed here.

## Open questions
- Verify current FN-DSA, HQC and OpenSSL 3.5 hybrid-group status and the CA/B Forum 47-day dates against live sources.
- Verify vendor and product claims in ch10 (4.3-4.5) and ch11 (11.6, 11.10, FIPS levels, Azure Dedicated HSM availability): left as "per source".
- Interview answers in docs 14 and 16 were composed from the chapter content where the source answer was not read; a reviewer may want to compare with the source Q&A.
- Unread sections (listed per source above) could hold additional worked examples worth adding.
