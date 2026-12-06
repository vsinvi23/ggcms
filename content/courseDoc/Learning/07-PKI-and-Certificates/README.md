# PKI and Certificates: module guide

## Purpose and audience

A study guide to PKI: why it exists, CAs and certificate lifecycle, TLS, enterprise and cloud platforms, zero trust, mTLS, HSMs, operations, case studies and the interview round. Written for a security or platform engineer who runs or reviews certificate infrastructure.

## Suggested study path

Read in this order. The link text is each document's title.

1. [Why PKI exists](01-why-pki-exists.md)
2. [Cryptography deep dive for PKI](02-cryptography-deep-dive.md)
3. [PKI components](03-pki-components.md)
4. [Certificate lifecycle](04-certificate-lifecycle.md)
5. [TLS 1.2 and 1.3 deep dive](05-tls-deep-dive.md)
6. [Enterprise PKI platforms](06-enterprise-pki-platforms.md)
7. [Hybrid PKI: multiple roots, cross-certification and M&A](07-hybrid-pki.md)
8. [Cloud-native PKI: SPIFFE/SPIRE, service mesh and cert-manager](08-cloud-native-pki.md)
9. [Zero trust identity and PKI](09-zero-trust-identity.md)
10. [mTLS brokerage across trust boundaries](10-mtls-brokerage.md)
11. [Hardware security modules, key ceremonies and key custody](11-hsm.md)
12. [Enterprise PKI challenges at scale](12-enterprise-challenges.md)
13. [Threat modelling PKI systems](13-threat-modeling.md)
14. [PKI operations: visibility, lifecycle, assurance, resilience, compliance](14-pki-operations.md)
15. [PKI and security-architect interview masterclass: question bank](15-interview-masterclass.md)
16. [Enterprise PKI case studies](16-case-studies.md)
17. [The future of PKI: post-quantum, short lifetimes, ACME, passkeys, decentralised identity](17-future-of-pki.md)

## Prerequisites

Module 06 (hashes, signatures, TLS basics) is strongly recommended. Module 08 builds on these ideas for identity.

## Coverage and limits

Levels used in the review files: Full, Key sections, Headings only.

- Source: the PKI book, chapters 01-17 (chapter files only). Every chapter was read as **Key sections**, none as Full. The first pass covered roughly 35-45 percent per chapter; two gap passes added more and the reviews estimate roughly 90-97 percent by line volume. Those percentages are estimates, not measurements.
- **The book's own exercises and labs, and most of its interview answers, were not carried over as separate hands-on material.** Some were read in the gap pass and summarised; doc 15 holds an interview question bank, and several composed answers were replaced with the source answers.
- Not opened: the book's viewer web app.
- Vendor and product claims (cloud CA features, HSM validation levels, product versions) are "per source" or flagged "verify"; CA/B Forum dates and OCSP status are recalled, not looked up.

## Source conflicts

13 flagged conflicts for chapters 1-8 and 8 more for chapters 9-17 (plus 3 added by the gap pass), listed in `_Review/PKI-A.md`, `_Review/PKI-B.md` and `_Review/GAP-PKI-B.md`. Examples: OCSP now optional, 47-day validity schedule, SVID SAN claim.

## Review files

Review files are in `_Review/`:

- [PKI-A.md](../_Review/PKI-A.md)
- [PKI-B.md](../_Review/PKI-B.md)
- [GAP-PKI-A.md](../_Review/GAP-PKI-A.md)
- [GAP-PKI-B.md](../_Review/GAP-PKI-B.md)
- [index-PKI-A.md](../_Review/index-PKI-A.md)
- [index-PKI-B.md](../_Review/index-PKI-B.md)
- [Start here: all modules](../00-START-HERE.md)
