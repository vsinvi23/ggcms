# Enterprise PKI case studies

## Why it matters
Cryptography is the same everywhere (X.509, asymmetric keys, CA hierarchies). What differs is the operational constraint each organisation is built around. Case studies teach you to name that dominant constraint first, which is what an architect is judged on.

> **Source framing (read first):** the source states these are plausible, illustrative reconstructions from public material (Google's BeyondCorp papers, Netflix's public Lemur talks, AWS documentation), not insider knowledge. Four are explicitly "illustrative composites". Treat numbers and details as teaching models.

## Core ideas
Seven cases, each with a different dominant constraint:

| Case | Dominant constraint | Signature pattern |
|---|---|---|
| Microsoft ADCS in a large enterprise | Active Directory integration at directory scale | Offline root, online issuing CA, templates and GPO autoenrolment |
| Google BeyondCorp (per public papers) | Per-request trust re-evaluation | Device certificate plus device inventory plus access proxy |
| Netflix internal mTLS (per public talks) | Service count outpaces human review | Self-service issuance (Lemur broker), service identity, mTLS |
| AWS Private CA with EKS (reference pattern) | Avoid running your own CA | Managed CA plus cert-manager plus mesh sidecars |
| Large bank (composite) | Regulatory auditability, blast-radius segregation | CDE-specific CA and HSM cluster, heavy change control |
| Manufacturing and IoT (composite) | Connectivity uncertainty | Factory-injected identity, first-boot enrolment, long validity |
| Venafi and cert-manager automation transformation (composite) | Organisational change | Discover, centralise visibility, then automate |

## How it works
**ADCS (16.1).** Offline root, online issuing CA (optionally a policy tier). Templates encode who may request what; Group Policy autoenrolment issues and renews machine and user certs with no ticket. Failure modes the source names:
- AD or GPO breakage silently stops autoenrolment; nobody notices until certs expire weeks later.
- **CDP and AIA rot**: CA renamed or a VIP changed, so URLs baked into issued certs stop resolving; clients soft-fail or hard-fail and it can go unnoticed for months.
- **Template permission sprawl**: an over-permissive template (client-auth, arbitrary SAN, broad enrol rights) is a well-known privilege-escalation class (the public "ESC" misconfiguration families).
- Not built for cloud-native issuance velocity; teams usually end up building a second PKI.

**BeyondCorp (16.2).** Managed device holds a certificate bound to device hardware (TPM or platform keystore where available), linked to an inventory record that tracks posture. An access proxy evaluates user, device cert, device trust tier and context per request. The network is treated as hostile. The device cert says "a device we provisioned", not "a trustworthy human"; it is deliberately insufficient alone. Prerequisite: a reliable, real-time inventory. Without it the cert degrades to "chains to our root", the anti-pattern from [09-zero-trust-identity.md](09-zero-trust-identity.md).

**Netflix (16.3).** Lemur brokers between engineering teams and one or more backend CAs through a self-service API. Services present certs for mTLS, identifying the service, not network zone. Abstracting the CA allows swapping or diversifying CAs. Self-service needs policy-as-code guardrails.

**AWS Private CA with EKS (16.4).** AWS Private CA is the managed root or subordinate (AWS manages the CA key storage); cert-manager in the cluster uses an issuer plugin and `Certificate` resources to issue, renew and rotate short-lived certs for pods, ingress and mesh sidecars. Trade-off: no ceremony or HSM burden for you, but dependency on the cloud provider's controls.

**Bank (16.5, composite).** Segregated CDE CA with its own HSM cluster, separate from corporate IT CA; HSM-backed root with dual control; compliance-driven rotation; strict change control because auditors ask for every change to trust posture. Customer-facing sites still use a public browser-trusted CA.

**IoT (16.6, composite).** Secure element or line HSM injects a unique key pair and a certificate signed by a Device Manufacturing CA at the factory. First-boot enrolment (EST or SCEP family) binds an operational identity. The manufacturing CA key is among the highest-value secrets (compromise lets an attacker mint identities for the whole install base). Many fleets keep very long or never-rotated factory identity because connectivity cannot be assumed; crypto-agility is a first-class requirement. Revocation is "nearly meaningless" for many field devices, so compensate with segmentation, anomaly detection and cloud-side deny lists (see Q4 below).

**Automation transformation (16.7, composite).** Phase 1 discovery (the real count is usually far above the spreadsheet), Phase 2 central visibility and policy before automation, Phase 3 automate highest-volume, lowest-risk populations first (internal Kubernetes via cert-manager), then legacy and visible properties later. Skipping discovery means automating only the certs you already knew about.

### Trade-offs and lessons per case (source 16.3-16.7)
- **Netflix:** self-service is only safe with guardrails on SANs, key usages and validity, or it is a fast path to over-permissioned certs (the ADCS template-sprawl lesson in automated form). Risk shifts from "a human forgot to renew" to "a pipeline bug silently stops rotating thousands of certs", so monitor the fleet's age and expiry distribution, not ticket queues. mTLS everywhere costs provisioning into every container, validation overhead and harder local development; accepted deliberately to remove implicit network trust. Interview point: why self-service tooling becomes necessary once services go from dozens to hundreds.
- **AWS Private CA plus EKS:** you never handle root key material (AWS manages HSM-backed storage), trading ceremony burden for dependency on provider controls. cert-manager reconciles `Certificate` resources so pods never handle CSRs, which makes hours-to-days validity viable at pod-churn rates. Risk shifts from key custody to automation reliability: a stalled controller (RBAC, webhook failure, AWS Private CA API rate limit) causes an outage fast. Cost: per-CA and per-certificate billing means very short lifetimes plus frequent pod restarts can produce a surprising bill (per source). Scope who can request which profiles by namespace and RBAC.
- **Bank:** heavy change control exists because auditors ask for every change to trust posture, not just current state. Segregation is the control, but it multiplies hierarchies to operate and monitor (headcount cost). HSM procurement cycles are long, so plan CA capacity far ahead. Name the dominant constraint (regulatory auditability, blast-radius segregation) before proposing anything.
- **IoT:** factory-injected identity solves the bootstrap problem (a device with no network must still prove it is genuine). Long or never-rotated factory certs are justified only by connectivity. Batch-level flaws (for example a weak RNG on one production run) can affect huge numbers of devices silently and are usually found externally. The manufacturing CA needs root-level protection. Interview point: PKI design is driven by connectivity assumptions, not just threat models; frequent rotation for remote sensors is unimplementable.
- **Automation transformation:** discovery first (otherwise you automate only what you already knew); policy layer before automation (automating a bad cert's renewal means it is never reviewed again); start with high-volume, low-risk Kubernetes certs for early wins. It is an organisational change problem needing executive sponsorship, usually after an outage. Legacy without ACME stays a long tail: reduce blast radius and monitor. Most-cited outcome: fewer expiry outages. Reach for this story for "fix an outage-prone organisation".

### Hybrid-architecture whiteboard exercise (source 16.9)
Prompt: an industrial maker of connected HVAC units (about 500,000 per year, decade-long field life, intermittent connectivity) with about 200 backend microservices; one legacy ADCS signs everything, including device certs by hand in small batches, with device signing keys on the same CA as corporate IT.
1. Split CAs by risk tier and connectivity profile before choosing tools; device identity never shares a hierarchy with corporate IT.
2. Devices: dedicated offline, HSM-protected Device Manufacturing CA integrated into the factory line, first-boot EST/SCEP enrolment, long-lived certs justified by connectivity.
3. Microservices: leave ADCS; cert-manager plus an internal CA or managed service (AWS Private CA if on AWS), self-service under policy-as-code.
4. Keep ADCS, scoped down, for domain-joined machines and users via GPO autoenrolment; remove device signing and microservice issuance from it.
5. Sequence: Device Manufacturing CA and factory signing first (most acute exposure), microservices next, corporate ADCS scope unchanged; name what is deprioritised.
"One modern CA for everything" misses the lesson: the right architecture is plural.

### Threat model of the IoT fleet (source 16.10)
| Design decision | Attack surface | Mitigation |
|---|---|---|
| Identity injected at manufacture by factory HSM | Compromised factory process or line insider injects counterfeit identities | Physical security of the line, dual control on the Device Manufacturing CA, supply-chain integrity checks |
| Long-lived or non-rotating device certs | One leaked device key valid for the whole field life | Hardware-protected on-device keys; per-device behavioural monitoring instead of rotation |
| Revocation rarely checked | A known-bad device keeps authenticating if it never checks in | Backend anomaly detection; short-lived operational tokens after enrolment |
| One Device Manufacturing CA for the whole line | Its compromise threatens every device shipped, past and future | Offline HSM, dual-control ceremonies; segment CAs by product line or batch for large fleets |
| Crypto-agility deferred | Decade-plus life outlives chosen algorithms (PQC) | Design for agility at manufacture; plan field-update paths where firmware update exists |

## Example
Decision exercise: the bank's CTO wants Netflix-style self-service issuance across the whole organisation including the CDE. A defensible response:
1. Agree for non-CDE internal workloads: self-service is the right model there.
2. Keep the CDE CA, HSM cluster and change control separate. Auditability and segregation are the control.
3. Offer self-service inside the CDE only for pre-approved, narrow templates, with policy-as-code (name constraints, key type, validity), dual-controlled template changes, and full logging to the SIEM.
4. Report on measurable gains (issuance latency, expiry incidents) so the extension decision is evidence-based.

Dominant-constraint check you can run on any new scenario: ask which of directory integration, per-request trust, human review capacity, outsourcing the CA, regulation, connectivity, or organisational change is the binding one, and design around it.

## Pitfalls and misconceptions
- Presenting the composites as real company facts.
- Calling ADCS "legacy, so ignore": it persists because autoenrolment is excellent for slow-moving machine and user identities.
- Believing a device certificate equals trust (BeyondCorp).
- Self-service without guardrails.
- Concluding "IoT PKI has failed" because revocation does not work in the field. The guarantee changes; add compensating controls.
- Automating before discovering.
- Putting customer-facing sites on an internal root that browsers do not trust.

## Interview questions
1. **ADCS autoenrolment: biggest risk and mitigation?** (Corrected to the source answer; the earlier composed answer gave only the AD/GPO-coupling risk from 16.1.) Source: issuance becomes silent, so a misconfigured or over-permissive template becomes a large-scale problem at the next GPO refresh, because every eligible machine or user picks it up automatically. Mitigate with least-privilege enrolment rights reviewed on a cadence, restrictive EKUs on every template so a cert cannot be repurposed, and CA-side monitoring for anomalous issuance volume or unexpected template use. The AD/GPO-health coupling (monitor expiry and enrolment success independently of AD; alert on CDP and AIA reachability) is a second, valid risk from the 16.1 body.
2. **Device inventory 10% stale in BeyondCorp. Effect?** (Aligned to source.) It weakens the trust decision, not authentication: the cert still proves possession of a key we issued, but the posture attached to the record (patch level, compliance) may be wrong for about one device in ten. Treat it as a trust-layer problem. Tighten refresh for high-sensitivity tiers, add a request-time posture check for the most sensitive apps instead of trusting the cached record, and make stale devices default to a lower tier. Tolerable only because trust is re-evaluated continuously, not granted once.
3. **Self-service issuance in the bank's CDE?** (Aligned to source.) Split the decision. Self-service with policy-as-code is right for corporate IT and non-CDE services. In the CDE, PCI DSS and audit need a reviewable change-control trail, so wholesale self-service fails an audit even if technically sound. Still automate issuance and renewal mechanically in the CDE (manual is slower and more error-prone, not more secure) but keep policy definition, template approval and changes to what a CDE identity may request under formal change control. Automate the mechanical work, not the governance decision.
4. **IoT revocation is nearly meaningless; has the design failed?** No. Revocation is not the primary control for this threat model. The design leans on prevention: secure key generation at manufacture, physical security of the factory, and protecting the Device Manufacturing CA as a root-tier secret. A deliberately de-emphasised control is acceptable if you compensate and state the residual risk; the failure is pretending revocation works and building no compensating controls. Compensations: segmentation, backend anomaly detection, cloud-side deny lists, short-lived operational credentials after enrolment where connectivity allows.
5. **One pattern across all cases?** Identify the dominant operational constraint before choosing tools.

## Recap
- Same crypto, different binding constraints.
- ADCS: strong autoenrolment, brittle CDP, AIA and template hygiene.
- BeyondCorp: device cert plus inventory plus per-request decision.
- Netflix: issuance as a self-service platform capability.
- AWS Private CA plus cert-manager: offload CA operations, keep short-lived automation.
- Bank: segregation is the control.
- IoT: factory identity, long validity, compensating controls.
- Transformations: discover, then see, then automate.

Related: [12-enterprise-challenges.md](12-enterprise-challenges.md), [14-pki-operations.md](14-pki-operations.md).

## Sources
- `PKI/chapters/part14-case-studies/16-case-studies.md`: framing note, 16.1 and 16.2 (read), 16.3, 16.4, 16.5, 16.6, 16.3-16.7 (read in full in the gap pass), 16.8 Q1-Q5 (all source answers read; Q1 corrected, Q2-Q4 aligned), 16.9 exercise and 16.10 threat model (gap pass).
- ESC misconfiguration families, Lemur and BeyondCorp details are as stated in the source; not independently verified.
