# Enterprise PKI & Trust Architecture
### From Cryptography to Zero Trust Workload Identity
**Senior Security Engineer & Security Architect Interview Guide**

> Status legend: ✅ Written in full · 🚧 Scaffolded (outline only, pending full content)

---

## Part 1 — Foundations
*Become better than 90% of engineers.*

| Ch | Title | File | Status |
|----|-------|------|--------|
| 1 | Why PKI Exists | [chapters/part01-foundations/01-why-pki-exists.md](chapters/part01-foundations/01-why-pki-exists.md) | ✅ |
| 2 | Cryptography Deep Dive | [chapters/part01-foundations/02-cryptography-deep-dive.md](chapters/part01-foundations/02-cryptography-deep-dive.md) | ✅ |
| 3 | PKI Components | [chapters/part01-foundations/03-pki-components.md](chapters/part01-foundations/03-pki-components.md) | ✅ |

## Part 2 — Certificate Lifecycle
| Ch | Title | File | Status |
|----|-------|------|--------|
| 4 | The Full Certificate Lifecycle (Request → Issuance → Distribution → Validation → Rotation → Revocation → Expiration) | [chapters/part02-certificate-lifecycle/04-certificate-lifecycle.md](chapters/part02-certificate-lifecycle/04-certificate-lifecycle.md) | ✅ |

## Part 3 — TLS Deep Dive
| Ch | Title | File | Status |
|----|-------|------|--------|
| 5 | TLS 1.2/1.3 Handshake, Packets & Wire-Level Detail | [chapters/part03-tls-deep-dive/05-tls-deep-dive.md](chapters/part03-tls-deep-dive/05-tls-deep-dive.md) | ✅ |

## Part 4 — Enterprise PKI
| Ch | Title | File | Status |
|----|-------|------|--------|
| 6 | Enterprise PKI Platforms (ADCS, EJBCA, Vault, Cloud CAs, Venafi, DigiCert, step-ca...) | [chapters/part04-enterprise-pki/06-enterprise-pki-platforms.md](chapters/part04-enterprise-pki/06-enterprise-pki-platforms.md) | ✅ |

## Part 5 — Hybrid PKI
| Ch | Title | File | Status |
|----|-------|------|--------|
| 7 | Hybrid PKI Architectures, Roots, Cross-Certification, M&A | [chapters/part05-hybrid-pki/07-hybrid-pki.md](chapters/part05-hybrid-pki/07-hybrid-pki.md) | ✅ |

## Part 6 — Cloud Native PKI
| Ch | Title | File | Status |
|----|-------|------|--------|
| 8 | SPIFFE/SPIRE, Service Mesh, Kubernetes cert-manager, Workload Identity | [chapters/part06-cloud-native-pki/08-cloud-native-pki.md](chapters/part06-cloud-native-pki/08-cloud-native-pki.md) | ✅ |

## Part 7 — Zero Trust Identity
| Ch | Title | File | Status |
|----|-------|------|--------|
| 9 | From VPN/Firewall to Continuous, Risk-Based, Identity-Centric Trust | [chapters/part07-zero-trust-identity/09-zero-trust-identity.md](chapters/part07-zero-trust-identity/09-zero-trust-identity.md) | ✅ |

## Part 8 — mTLS Brokerage
| Ch | Title | File | Status |
|----|-------|------|--------|
| 10 | Identity/Certificate/Trust Brokerage, SPIFFE Federation, Gateways | [chapters/part08-mtls-brokerage/10-mtls-brokerage.md](chapters/part08-mtls-brokerage/10-mtls-brokerage.md) | ✅ |

## Part 9 — HSM
| Ch | Title | File | Status |
|----|-------|------|--------|
| 11 | HSM Architecture, FIPS, PKCS#11, Key Ceremonies, Cloud HSM | [chapters/part09-hsm/11-hsm.md](chapters/part09-hsm/11-hsm.md) | ✅ |

## Part 10 — Enterprise Challenges
| Ch | Title | File | Status |
|----|-------|------|--------|
| 12 | Real-World Failure Scenarios (2M certs, root compromise, air-gapped, IoT, banking ATMs...) | [chapters/part10-enterprise-challenges/12-enterprise-challenges.md](chapters/part10-enterprise-challenges/12-enterprise-challenges.md) | ✅ |

## Part 11 — Threat Modeling PKI
| Ch | Title | File | Status |
|----|-------|------|--------|
| 13 | STRIDE for PKI + Every Named Attack (Bleichenbacher, ROBOT, Heartbleed, POODLE...) | [chapters/part11-threat-modeling/13-threat-modeling.md](chapters/part11-threat-modeling/13-threat-modeling.md) | ✅ |

## Part 12 — PKI Operations
| Ch | Title | File | Status |
|----|-------|------|--------|
| 14 | Monitoring, Discovery, Auditing, DR, Compliance (PCI/SOC2/HIPAA/FedRAMP/NIST) | [chapters/part12-pki-operations/14-pki-operations.md](chapters/part12-pki-operations/14-pki-operations.md) | ✅ |

## Part 13 — Interview Masterclass
| Ch | Title | File | Status |
|----|-------|------|--------|
| 15 | 250+ Interview Questions by Level (Junior → Principal) with Model Answers | [chapters/part13-interview-masterclass/15-interview-masterclass.md](chapters/part13-interview-masterclass/15-interview-masterclass.md) | ✅ |

## Part 14 — Real Enterprise Case Studies
| Ch | Title | File | Status |
|----|-------|------|--------|
| 16 | Microsoft, Google BeyondCorp, Netflix, AWS EKS, Azure, Thales IDCloud, Banking, Manufacturing, Government, Multi-Cloud | [chapters/part14-case-studies/16-case-studies.md](chapters/part14-case-studies/16-case-studies.md) | ✅ |

## Part 15 — Future of PKI
| Ch | Title | File | Status |
|----|-------|------|--------|
| 17 | PQC, Hybrid Certs, ACME at Scale, Confidential Computing, SPIFFE Federation, Passkeys, AI Agent Identity | [chapters/part15-future-of-pki/17-future-of-pki.md](chapters/part15-future-of-pki/17-future-of-pki.md) | ✅ |

---

## Companion Reference
- [00-Flow-Diagram.md](00-Flow-Diagram.md) — the conceptual map this book is built from (PKI → Trust Model/Crypto/Lifecycle → Enterprise PKI → Cloud Native → Zero Trust/Brokerage/HSM/Quantum)

## How to use this book
1. **Interview prep in 1–2 weeks:** read Part 1 fully, skim Parts 2–4, then go straight to Part 13 (Interview Masterclass) and Part 14 (Case Studies).
2. **Real design work:** use Part 4 (Enterprise PKI), Part 5 (Hybrid PKI), Part 6 (Cloud Native), Part 9 (HSM) as living reference material — decision matrices are meant to be reused in design reviews.
3. **Principal/Staff-level prep:** Parts 5, 7, 8, 10, 11, 15 are where those interviews are actually won or lost.

Each chapter follows the same internal shape: **Concepts → Enterprise Scenarios → Architecture & Trade-offs → Threat Model → Interview Q&A (with model answers) → Hands-on Exercise.**
