# PKI and security-architect interview masterclass: question bank

## Why it matters
PKI architect interviews calibrate to level. The most common failure is answering every question at the same depth: a Staff candidate who gives correct facts with no trade-offs fails just as surely as a Junior who bluffs Principal-level abstraction. This document gives the method, then a consolidated question bank by topic with corrected answers drawn from the whole book (chapters 9-17 of the source, plus the rapid-fire list).

## Core ideas
**What each level tests**

| Level | Years (per source) | Tested on | Typical question |
|---|---|---|---|
| Junior/Mid | 0-4 | Facts: components, what they do | CRL vs OCSP? |
| Senior | 4-8 | A defended decision with its downsides | Design rotation for 500 internal services |
| Staff | 8-14, cross-team | Ambiguity, multi-team design, second-order effects | Design PKI for a multinational |
| Principal | 14+, org-wide | Direction, saying no, multi-year migrations, influence | Business wants to drop a control to hit a deadline |

Calibration heuristic: a fact-only answer is Junior; naming a trade-off is Senior; trade-off plus clarifying questions first is Staff; navigating business constraints with no clean technical answer is Principal.

**Red flags** (from source): diagram before clarifying questions; naming a tool instead of a design; no voluntary trade-offs; conflating authentication and authorisation, or identity and trust; "we have a CRL" as a revocation answer; no key protection (HSM, ceremony) in a CA design; over-engineering a small ask (multi-region HSM bridge CA for 40 services); no downside for a past decision; defensiveness under pushback; no blast radius or failure mode anywhere.

## How it works
**Whiteboard method (Staff level)**
1. Ask clarifying questions: separate legal or security domains? residency or sovereign-CA rules? cloud footprint and workload churn? IoT size and connectivity? greenfield or migration? what triggered the project? State assumptions if the interviewer will not answer all.
2. Restate requirements aloud.
3. Build incrementally and narrate.
4. Raise trade-offs before being asked.
5. Handle pushback by updating, not capitulating or digging in.

```mermaid
flowchart TD
    R[Offline root CA<br/>HSM, M-of-N, ceremony-only] --> H[HQ policy CA]
    R --> A[Subsidiary-A policy CA]
    R --> B[Subsidiary-B policy CA]
    H --> HH[Human issuing CA<br/>RA identity proofing]
    H --> HD[Device issuing CA<br/>automated enrolment]
    H --> HW[Workload issuing CA<br/>hours-to-days, attested, ACME / SPIFFE]
    H --> HI[IoT RA<br/>factory identity then EST/SCEP]
    H -. cross-cert or bridge .-> A
```
Layers in the source's 50,000-employee example: offline root; split by trust domain (subsidiaries can operate, revoke or be divested independently) and by identity class (human vs device); a separate short-lived workload branch (same root, different velocity and vetting model); an IoT branch with long validity and compensating controls; cross-certification or a bridge only if subsidiaries must trust each other directly.

Pushback answers that work: one global issuing CA is fine to a few thousand certs in one domain, but at this scale it merges every subsidiary's blast radius; IoT certs without live revocation give "vetted at manufacture and key not visibly leaked", a weaker guarantee that needs network-layer compensating controls; a root HSM failure is survivable only if the ceremony produced backup under the same M-of-N control.

**STAR for PKI incidents**: give Action detail and own the trade-off. Source example: an intermediate CA certificate expiring at 02:00 broke mTLS for about 300 services; response used a pre-authorised emergency-reissue runbook against the offline root, then fixed monitoring of CA-certificate expiry. 

> **Note (source conflict):** the source's STAR example includes temporarily relaxing chain validation to fail-open for 30 minutes on non-payment services. Present that as a deliberate, time-boxed, risk-accepted decision with approver and rollback, or avoid it; many interviewers will probe it and an unrecorded fail-open is itself a red flag.

**Questions to ask back**: how is the CA key protected (HSM with M-of-N or a standing admin)? MTTD for an expiring cert and last expiry outage? how many independent CA hierarchies exist? is there a Zero Trust or workload-identity initiative? what drove the last two key or certificate incidents?

**Leveling**: negotiate on scope of impact with evidence (systems owned, org boundaries crossed, incidents led). Clarify on-call and escalation expectations for production PKI before accepting.

## Example
A condensed question bank by topic. Answers are corrected where the source was loose (marked).

### A. Foundations and validation
1. **What does asymmetric crypto solve at scale, and what does PKI add?** No shared-secret bootstrap; the remaining problem is proving a public key's authenticity, which a CA-signed certificate addresses. (Bulk data still uses symmetric keys.)
2. **Why is the root key offline?** It signs only intermediates, rarely, so exposure is minimal. An online root is a live attack surface.
3. **DV vs OV vs EV?** Different vetting depth; the cryptography is identical. Note: major browsers no longer show a distinct EV indicator [added background], so EV's practical value is mainly process and contractual.
4. **First check for a 02:00 certificate outage?** Whether the expired certificate is a leaf or an intermediate or root. Intermediate expiry breaks every leaf beneath it at once.
5. **Why is mixing human and device issuance under one CA poor practice?** Different vetting, velocity and risk; policy and audit get muddy; blast radius is shared.

### B. Revocation
6. **CRL vs OCSP trade-off?** CRL: whole list, bandwidth-heavy, works offline once cached. OCSP: per-cert query, a live dependency, tracking and latency issues; stapling mitigates.
7. **What is OCSP stapling and why?** The server staples a recent signed response into the handshake: better privacy, latency and availability.
8. **What is soft-fail and why a weakness?** If the responder is unreachable the client proceeds. An attacker who can block OCSP suppresses revocation. Hard-fail breaks availability instead.
9. **Why do short-lived certs help?** Smaller compromise window and less reliance on revocation; the price is dependable automation.

> **Note (source conflict / currency):** source treats OCSP as the standard live-revocation answer. Public CAs have been moving away from it: the CA/Browser Forum made OCSP optional for publicly trusted TLS certificates and Let's Encrypt ended its OCSP service in 2025 in favour of CRLs [added background; verify current dates]. Internal PKI still commonly uses OCSP and stapling.

### C. CA hierarchy, HSM, ceremonies (see [11-hsm.md](11-hsm.md))
10. **Risk of an HSM-less CA key?** The key exists in extractable form; host compromise exports the CA's whole signing capability.
11. **What is an M-of-N ceremony?** M of N custodians must be present for sensitive operations, delivering split knowledge and dual control.
12. **FIPS 140 Level 3 vs 4?** Level 3 adds tamper-response and identity-based authentication; Level 4 adds environmental-attack protection. Level 3 is the usual CA floor.
13. **Why separate issuing CAs per business line?** Blast-radius containment and independent audit boundaries.
14. **What is a bridge CA?** A structure that lets independently rooted hierarchies establish trust through cross-certification without adopting each other's roots.

### D. Zero Trust, mTLS, workload identity (see [09-zero-trust-identity.md](09-zero-trust-identity.md), [10-mtls-brokerage.md](10-mtls-brokerage.md))
15. **Why is authentication necessary but not sufficient in Zero Trust?** A valid chain proves identity at one moment; trust is a continuously re-evaluated policy decision using context.
16. **Why is mTLS often considered stronger than a bearer JWT?** mTLS proves live key possession on each handshake; a plain bearer token works for whoever holds it. Nuance: sender-constrained tokens (RFC 8705 certificate-bound tokens, DPoP) restore proof of possession for tokens, but only if verifiers enforce the binding.
17. **SPIFFE ID vs certificate subject?** A URI (`spiffe://trust-domain/path`) in a URI SAN, bound to runtime attestation rather than human vetting, built for automated ephemeral issuance.
18. **Why can't Web PKI practices apply directly to Kubernetes identity?** Workloads churn in seconds to minutes at high volume; human-reviewed vetting is impossible, so attestation-based issuance (SPIFFE/SPIRE) is used.
19. **Sidecar mesh vs native mTLS?** The sidecar owns certificate handling and rotation so application code never touches TLS.
20. **What is the broker's biggest risk?** It is trusted to mint or translate identity; compromise is close to worst case. Bound it with short TTL, HSM key, narrow scope, audit.
21. **Why does PKI still matter in a JWT/OAuth world?** Those run over TLS and fetch keys over HTTPS; they depend on PKI, they do not replace it. See [../08-Identity-OAuth-OIDC/](../08-Identity-OAuth-OIDC/).

### E. Operations and incidents (see [12-enterprise-challenges.md](12-enterprise-challenges.md), [14-pki-operations.md](14-pki-operations.md))
22. **Main operational risk of long-lived certs?** Manual rotation and missing monitoring cause surprise expiries; the problem is mostly operational.
23. **IoT devices cannot check revocation. Is PKI useless there?** No, but the guarantee changes to "vetted at manufacture, key not visibly leaked"; pair with segmentation and anomaly detection.
24. **EST and SCEP for IoT?** Standard enrolment protocols: a device with a factory identity requests its operational certificate on first connection.
25. **Suspected CA compromise?** Contain first, map blast radius, decide re-issue vs new root, communicate to relying parties, fix the root cause.
26. **Escrow signing keys?** Generally no; escrow encryption keys with dual control.
27. **How do you decide "compliant" vs "secure"?** Compliance is evidence that controls operated; security is whether they actually reduce risk. Check for decayed controls and use incidents and detection time as measures.

### F. Threat modelling (see [13-threat-modeling.md](13-threat-modeling.md))
28. **Most valuable STRIDE insight for PKI?** Separation between "can request" and "can approve or issue" is the recurring failure.
29. **DigiNotar vs Comodo?** Detection speed and segmentation determined blast radius.
30. **What does CT not do?** Prevent issuance, judge correctness, or cover unmonitored domains and internal CAs.

### G. Future (see [17-future-of-pki.md](17-future-of-pki.md))
31. **Crypto-agility and why for PQC?** Swapping algorithms without redesigning systems or replacing hardware; PQC will force changes across decade-lifespan systems.
32. **Why does HNDL matter now?** Data recorded today can be decrypted later; migrate when (confidentiality lifetime + migration lead time) could exceed time to Q-Day.
33. **Passkey vs certificate?** Same asymmetric proof-of-possession primitive, but passkeys are a first-party pairwise login credential with no CA or chain; they complement PKI.

### H. Case-study and judgement (see [16-case-studies.md](16-case-studies.md))
34. **Autoenrolment via GPO, biggest risk?** Coupling to AD health and silent failure; mitigate with expiry monitoring independent of AD.
35. **One pattern true in every case study?** The cryptography is the same; the dominant operational constraint shapes the design. Name it first.
36. **Business wants a deadline control dropped?** State risk, propose a time-boxed risk acceptance with owner, compensating controls and expiry; escalate rather than silently comply.

### I. Worked STAR answer and mock transcript (source 15.3, 15.7, read in the gap pass)
**STAR detail.** Situation: an intermediate issuing CA cert (not a leaf) expired at 02:00 on a Saturday; about 300 mTLS microservices failed handshakes at once while the leaf certs were still in date. Task: on-call architect; fix it and find why monitoring missed it. Action: use the documented, pre-authorised emergency-reissue fast path to cut a new intermediate from the still-valid offline root; in parallel a time-boxed 30-minute fail-open on non-payment services only (payment path stayed hard-fail); confirm handshakes mesh-wide before closing. Root cause: expiry alerts covered leaves only, on the assumption intermediates were "long-lived enough". Result: recovery under 90 minutes; alerts on every cert in the chain with lookahead scaled to each cert's validity; the reissue runbook added to quarterly game-days; any incident fail-open gets the same post-incident review as a security exception. Source claims zero recurrence in 18 months. What makes it strong: an owned trade-off, root cause separated from symptom, systemic fixes. (See the fail-open note above.)

**Mock round, Staff level (600 microservices, two clusters in two regions, Istio present but mTLS not enforced, ADCS exists for employees only).** The candidate:
1. Asked clarifying questions first (regions, existing CA, mesh product) and parked the human-to-mesh case as out of scope.
2. Proposed short-lived, hours-scale SVIDs tied to Kubernetes service account SPIFFE IDs, from an internal issuing CA (istiod's built-in CA, or Vault PKI for key management outside the control plane); the sidecar rotates, so apps never touch certs. [The source says "Citadel/istiod"; Citadel is the old component name, istiod is current `added background`.]
3. Defended against "just use Istio's self-signed root": that puts the trust anchor in the same cluster it protects, so etcd or control-plane compromise lets an attacker impersonate any service. Want the root, or at least the working intermediate, externally protected.
4. On "no HSMs here": fall back to HSM-backed managed cloud KMS with IAM-scoped access (no hardware to run); if even that is refused, record an explicit risk acceptance with compensating controls (short root rotation, strong RBAC on control-plane storage). Do not block, do not leave it unrecorded.
5. On extending to intermittently connected on-prem IoT gateways: say the design does not stretch. Same root, separate issuing path, longer-lived certs renewed opportunistically, and tell the business it accepts a longer undetected-compromise window on that branch.
6. On the CFO's buy-versus-build: take it seriously; mature open-source and commercial SPIFFE issuance exists, so the real spend is integration and policy (how services authenticate to the issuer, IoT certificate policy, who owns ceremonies) whichever CA sits underneath.

Debrief (source): strengths were clarifying first, volunteering trade-offs, adjusting to pushback without capitulating, flagging scope change, honest build-versus-buy. Gaps: never raised revocation (with short-lived certs expiry is the primary mechanism, which should be said) and gave no rollout plan (permissive mode first, then per-service strict enforcement). Principal answers include the migration path.

## Pitfalls and misconceptions
- Reciting definitions at Staff level.
- Treating the question bank as scripts; interviewers push on your own reasoning.
- Memorising vendor feature lists instead of patterns.
- Stale facts: OCSP status, EV indicators, certificate lifetimes (see 17), FIPS 140-2 sunset.
- Leaving out the migration path (permissive mode first, then per-service enforcement) when describing a steady state; the source debrief flags this omission.

## Interview questions
Meta-questions about the interview itself:
1. **How should you start an underspecified design question?** Clarifying questions, then explicit stated assumptions, then incremental design.
2. **What do interviewers want from a Principal?** Judgment, influence across teams, multi-year sequencing, and credible no-answers.
3. **Why ask the interviewer about CA key access?** It shows you know where the real risk lives and reveals organisational maturity.

## Recap
- Depth scales with level: facts, trade-offs, ambiguity, judgment.
- Clarify, restate, build incrementally, volunteer trade-offs.
- Always cover key protection, revocation reality, blast radius and failure modes.
- Own trade-offs and show systemic follow-through in STAR answers.
- Keep facts current (OCSP, EV, lifetimes, FIPS status).
- Prepare questions that expose operational maturity.

## Sources
- `PKI/chapters/part13-interview-masterclass/15-interview-masterclass.md` sections 15.1, 15.2 (steps 1-5), 15.3 (STAR example, full in gap pass), 15.4, 15.5, 15.6, 15.7 (mock transcript and debrief, full in gap pass), 15.8 (all 25 rapid-fire items). Additional question content from the Interview Questions sections of chapters 9-14, 16, 17 (headings and sampled answers).
