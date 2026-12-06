# Zero trust identity and PKI

## Why it matters
Zero Trust replaces "inside the network means trusted" with "every request is verified against identity and context". For most traffic in a modern estate (service-to-service) that identity is a PKI-issued certificate. A Zero Trust programme without a mature, automated PKI has not solved machine identity, however good its MFA and analytics are.

## Core ideas
- **Perimeter trust**: network location grants implicit trust (VPN, firewall zone). Lateral movement after one foothold is easy.
- **Zero Trust**: authentication and authorisation happen at every hop, and are re-evaluated over time. Network location is not a trust signal. NIST SP 800-207 gives the standard vocabulary.
- **Context-aware trust** (input): signals beyond the credential, such as device posture, location, time, resource sensitivity.
- **Risk-based trust** (decision): signals are combined into a risk score, and policy is expressed as thresholds on that score.
- **Adaptive trust** (behaviour): the access actually granted changes with the score (step-up MFA, shorter session, reduced scope).
  - Precise answer: context-aware is the input layer, risk-based is the scoring layer, adaptive is the resulting behaviour. They are layers, not synonyms.
- **Identity graph**: the relationships between human, device and workload identities (user uses device, device runs workload, workload calls service). Decisions are relational, so poisoning one edge corrupts every decision that uses it.
- **Policy components (SP 800-207)**:
  - PEP (policy enforcement point): gateway, mesh sidecar or access proxy. Enforces, does not decide.
  - PDP / policy engine: evaluates policy and returns a decision.
  - PIPs (policy information points): feed signals (IdP, MDM/EDR, CA or SPIRE server, UEBA, threat intel).
  - Trust broker: mediates trust across domains (see [10-mtls-brokerage.md](10-mtls-brokerage.md)).
- **Continuous verification**: re-querying the PDP during a session, because authentication has a shelf life.

## How it works
```mermaid
sequenceDiagram
    participant C as Client (user device or workload)
    participant P as PEP (gateway / sidecar)
    participant D as Policy engine (PDP)
    participant I as PIPs (CA/OCSP, MDM, UEBA)
    participant R as Resource
    C->>P: 1. mTLS handshake, presents PKI-issued cert
    P->>D: 2. validated identity + request metadata
    D->>I: 3. cert status, device posture, behavioural risk
    I-->>D: signals
    D-->>P: 4. allow / deny / step-up / scoped allow
    P->>R: 5. forward over its own mTLS hop
    I-->>D: continuous signals keep flowing
    D-->>P: re-evaluation (interval or event)
```
1. The client proves possession of a private key during the handshake (proof of possession, not a bearer token).
2. The PEP validates the chain and passes identity to the PDP. The PEP is deliberately "dumb"; intelligence lives in the PDP, so policy can change without touching every enforcement point.
3. The PDP returns a decision richer than boolean: allow with reduced scope, require step-up, or shorten the session.
4. Re-evaluation is triggered by a timer (source suggests 5-15 minutes), by a pushed state change (EDR detection), or by revocation. Source suggests caching a decision for about 60 seconds rather than for the life of the TLS connection.

**Why one-time auth is not enough** (four concrete reasons): session theft after login (adversary-in-the-middle phishing relays a live MFA-approved session); device posture degrades mid-session; certificates or accounts are revoked mid-session; risk accrues from in-session behaviour.

**How PKI underpins it**:
- Every mTLS hop is chain validation plus revocation checking (OCSP, CRL, or "SPIRE stopped attesting it").
- Workload identity (a SPIFFE SVID is an X.509 certificate whose URI SAN is the SPIFFE ID) is issued and rotated like any PKI credential, only faster. Short lifetimes are what make this operable.
- Identity-graph workload nodes are created by issuance events. If the CA cannot say what it attested and under which policy, the graph has a hole.
- Revocation (or refusal to re-issue) is the mechanical backbone of continuous verification for machines.
- Cross-domain brokering is the cross-certification and federation problem in new clothes.
- Device identity should be a device certificate, not a spoofable ID string in an MDM database.

See [../06-Cryptography-Engineering/](../06-Cryptography-Engineering/) for the signature and key-exchange primitives, and [../08-Identity-OAuth-OIDC/](../08-Identity-OAuth-OIDC/) for the human and token side (IdP, step-up, session binding).

### Perimeter versus Zero Trust, in detail (source 9.1, 9.3)
| Dimension | VPN and firewall | Zero Trust |
|---|---|---|
| Unit of trust | Network segment or IP range | Verified identity (user, device, workload) |
| Authentication | Once at the perimeter | At every hop, continuously |
| Authorisation basis | L3/L4 rules (a firewall sees IP and port, not who) | Identity attributes, context and policy |
| Trust duration | Life of the VPN session | Re-evaluated; revocable mid-session |
| Lateral movement | Broad, internal network is flat-trust | Narrow, each hop gates independently |
| Machine-to-machine | Usually unauthenticated inside the data centre | mTLS with workload identity |
| Enforcement | Perimeter firewall or VPN concentrator | Distributed PEPs (proxies, sidecars, gateways) |

Key one-liner (source): Zero Trust does not remove the perimeter, it collapses it to the size of a single resource. Policy reads "`spiffe://prod/payments-service` may call `POST /transactions` on `spiffe://prod/ledger-service`", not "10.2.4.0/24 may reach 10.2.9.0/24 on 8443". A programme that hardens only human login (better MFA at the VPN) but leaves service-to-service traffic flat has "Zero-Trust-ed the login page". Workload identity is the part vendors skip and the part that needs PKI expertise.

Identity graph nodes (source 9.3): human (IdP-issued, MFA-bound), device (MDM-enrolled, certificate-based), workload (SPIFFE ID or SVID, Kubernetes service account), session or request context (risk score, geolocation, time) and resource (for example `POST /transactions`). Beyond relational decisions, the graph enables blast-radius queries after a device compromise (which sessions, service tokens and downstream resources trusted it), which a flat credential store cannot answer. The source says Istio Citadel / SPIRE Server implicitly maintain the workload part; Citadel is the older Istio component name (istiod today) `[added background]`.

### Risk-based session design (source Q4)
Signals: MDM and EDR posture (disk encryption, patch level, EDR health, recent malware), plus geolocation consistency and behavioural anomaly score, combined into a composite where a hard signal such as active malware dominates. Source example tiers: score under 20 grants the default session (about 8 hours, tied to device cert validity); 20 to 60 shortens it to about 1 hour and requires step-up MFA above low-sensitivity resources; over 60 terminates the session and alerts. MDM and EDR push posture-change events to the policy engine so the session is re-scored immediately, not at TTL expiry. Anchor device identity in a certificate, not a self-reported device ID, so posture is tied to the device making the request. Thresholds are the source's illustrations.

### Selling the migration to a VPN team (source Q7)
Do not claim it is operationally free; manual short-lived cert handling is worse than a VPN. Argue from what the VPN cannot do: after the tunnel there is no checkpoint, so one phished credential or laptop gets broad lateral reach. The fix is collapsing the perimeter per resource, which needs automated issuance, a policy engine and PEPs. Automate the certificate lifecycle first (SPIFFE/SPIRE or Vault-backed CA with short TTLs, no manual step) so the feared pain never appears, then layer policy-based authorisation. Say it is a multi-quarter programme, not a cutover.

## Example
Decision flow for `payments-service` receiving `POST /charge` from `checkout-service` (adapted from the source exercise):

| Step | Signal | PKI-backed? |
|---|---|---|
| mTLS handshake | Caller cert, SPIFFE ID `spiffe://prod/checkout-service`, 1 hour validity | Yes |
| Revocation / SPIRE state | Is the serial still valid? | Yes |
| Attestation freshness | Was the SVID issued against a healthy node attestation? | Yes (issuance-time binding) |
| Behaviour baseline | Call volume and pattern vs history | No (context), cross-checked against the identity |
| Resource sensitivity | `/charge` is "high" tier, needs risk score below a tight threshold | Policy |

Outcome: allow with a short-lived cached decision, PEP forwards over its own mTLS identity, resource trusts the PEP and the decision.

> **Note (source conflict):** the source exercise says the SVID's SAN "carries workload attestation selectors (k8s namespace, service account)". Per the SPIFFE X.509-SVID spec an SVID carries exactly one URI SAN (the SPIFFE ID). Selectors are used by the SPIRE server at attestation and registration time and are not placed in the certificate.

## Pitfalls and misconceptions
- "Zero Trust means trust nothing." It means trust is explicit, evidence-based and re-evaluated; the cert chain is necessary, never sufficient.
- Using context-aware, adaptive and risk-based interchangeably.
- A PEP that can be bypassed: a leftover direct route or a mesh exclusion defeats the whole model. Default-deny at the network layer.
- Treating the policy engine as ordinary software. It is as high-value as a CA: compromise it and every PEP obeys.
- Trusting posture feeds blindly. Spoofed "healthy" MDM responses keep a bad session low-risk; authenticate PIP channels with mTLS and sign posture attestations.
- A PKI that can issue but cannot revoke or expire quickly can authenticate but cannot enforce continuous trust.

Threat summary (from the source's threat table):

| Threat | Mitigation |
|---|---|
| Policy engine compromise | CA-grade access control, signed policy updates, fail-closed redundancy, decision audit |
| Identity graph poisoning | Graph-populating events must be cryptographically attested, alert on anomalous new edges |
| Risk signal spoofing / replay | mTLS between PIPs and PDP, signed posture, treat "too good" jumps as anomalies |
| Certificate or attestation replay | Short TTLs, node-bound attestation, fast revocation |
| PEP bypass | Default-deny, audit sidecar injection and firewall exceptions |
| Post-auth session theft | Short re-evaluation windows, bind tokens to device or TLS context (see RFC 8705 in [10-mtls-brokerage.md](10-mtls-brokerage.md)) |
| Trust broker abuse | Narrow federated scope, reduced privilege by default, audit bundle changes |

## Interview questions
1. **What changes architecturally moving from VPN to Zero Trust?** Trust moves from network location (one check at the perimeter) to per-request decisions at PEPs, driven by identity, device and context, with continuous re-evaluation.
2. **Distinguish context-aware, adaptive and risk-based trust.** Input signals, scoring and policy thresholds, and resulting changed behaviour respectively.
3. **How does a policy engine use a certificate identity?** PEP validates chain and proof of possession, passes subject/SAN/serial to the PDP, which checks revocation, attestation freshness, posture and resource tier, then returns a scoped decision.
4. **A workload's private key is stolen. What stops the attacker?** Short-lived certs bound the window; explicit revocation or SPIRE refusing to re-attest cuts it at every hop; per-workload authorisation limits reach; the identity graph scopes blast radius. Caveat: none of it helps if issuance or attestation is itself compromised.
5. **Why continuous verification if MFA passed?** MFA proves the login moment only; session theft, posture drift, revocation and behavioural risk all happen afterwards.

## Recap
- Zero Trust moves trust from network location to verified identity plus context, evaluated at every hop and over time.
- Context-aware = inputs, risk-based = score, adaptive = behaviour.
- PEP enforces, PDP decides, PIPs supply signals. Keep the PEP simple.
- The identity graph is relational; a poisoned edge poisons decisions.
- Machine identity in Zero Trust is PKI at high velocity: short-lived certs, fast revocation or expiry, attested issuance.
- The policy engine and attestation pipeline are Tier-0 targets.

## Sources
- `PKI/chapters/part07-zero-trust-identity/09-zero-trust-identity.md` sections 9.1-9.6, 9.7 (Q1-Q7 all read; gap pass), 9.1 and 9.3 detail (gap pass), Hands-on Exercise, Threat Modeling, Summary. NIST SP 800-207 terminology per source and standard usage.
