# Index fragment: PKI-B (07-PKI-and-Certificates, docs 09-17)

Recommended reading order:
1. `09-zero-trust-identity.md` - Zero Trust components (PEP, PDP, PIP, identity graph), context vs risk vs adaptive trust, continuous verification, and why machine identity is PKI.
2. `10-mtls-brokerage.md` - Identity, certificate and trust brokerage; lossy cert/JWT/SAML translation; trust exchange without a shared root; broker threat model.
3. `11-hsm.md` - HSMs, FIPS 140 levels, Common Criteria, key ceremonies, M-of-N, PKCS#11 vs KMIP, deployment, cloning and performance trade-offs.
4. `12-enterprise-challenges.md` - Scale-driven scenarios: CA compromise, air-gap, M&A, legacy, jurisdiction, expiry outages, throughput, shadow PKI.
5. `13-threat-modeling.md` - STRIDE-per-component table for PKI, root-key and mis-issuance attack trees, real incidents, CT limits, risk register, workshop.
6. `14-pki-operations.md` - Discovery metrics, maturity ladder, SLOs, audit and SIEM, incident response, DR, escrow, compliance mapping.
7. `16-case-studies.md` - ADCS, BeyondCorp, Netflix, AWS Private CA with EKS, bank, IoT, automation transformation.
8. `17-future-of-pki.md` - HNDL and NIST PQC, hybrid migration, 47-day certificates, ACME, passkeys, DIDs and VCs, roadmap.
9. `15-interview-masterclass.md` - Interview method by level and a consolidated, corrected question bank by topic (best read last as revision).

Suggested study path:
- Read 09-11 for the trust and key-custody foundations, then 12-14 for how PKI actually fails and is operated.
- Do the STRIDE table in 13 against a real PKI you know, and write down residual risks.
- Use 16 to practise naming the dominant constraint of a scenario before designing.
- Read 17 to build the PQ and short-lifetime roadmap and verify the dated facts flagged there.
- Finish with the question bank in 15; answer aloud before reading the answers.
- Pair with `../06-Cryptography-Engineering/` for primitives and `../08-Identity-OAuth-OIDC/` for tokens and federation.
