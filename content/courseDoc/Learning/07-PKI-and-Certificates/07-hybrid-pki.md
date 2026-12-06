# Hybrid PKI: multiple roots, cross-certification and M&A

## Why it matters
Real organisations rarely have one PKI. Active Directory, several clouds, Kubernetes, partners, acquisitions and IoT each bring their own CA. The skill is connecting independently operated PKIs so that relying parties can validate each other's certificates without either side ceding control, and doing it without a flag day. Almost nobody practises this more than once or twice, so interviewers use it to separate staff-level from senior-level answers.

Terminology: here "hybrid PKI" means **multiple PKIs and trust domains interoperating** (on-prem plus cloud plus partner). It does not mean hybrid classical-plus-post-quantum certificates, which is a separate topic in [02-cryptography-deep-dive.md](02-cryptography-deep-dive.md).

## Core ideas
- **Trust anchor / trust store.** The roots a relying party accepts. Explicit and auditable stores beat "whatever the OS ships".
- **Cross-certificate.** A certificate where CA-A is the issuer and the subject is CA-B's key. Direction matters: A issuing to B lets A's relying parties trust B's certificates. Bidirectional trust needs two cross-certificates.
- **Bridge CA.** A CA that issues only cross-certificates to members; each member cross-certifies once. O(N) instead of O(N^2).
- **Name constraints** (RFC 5280, must be critical). Restrict which DNS names, emails or directory names a subordinate or cross-certified CA may issue for.
- **Policy mapping and constraints.** `certificatePolicies`, `policyMappings`, `policyConstraints` and `inhibitPolicyMapping` define which assurance level in one PKI is treated as equivalent in another.
- **Path length constraint.** Limits chain depth beneath a CA.
- **Trust federation.** Federation at protocol level (SPIFFE federation, OIDC, SAML, a brokerage layer) instead of certificate level.

## How it works
Five options for letting independent CAs interoperate:

| Pattern | Parties | Governance | Time to stand up | Scales with members | Legacy-friendly |
|---|---|---|---|---|---|
| A. One root (consolidate) | Any, if you own them | Low after consolidation | Very high (full reissuance) | Poor: each member re-issues | Yes |
| B. Independent roots, trust-store entries | 2-3 | Very low | Very low | Poor, O(N^2), all-or-nothing | Yes |
| C. Cross-certification | Exactly 2 | Medium | Medium | Poor for N>2 | Yes |
| D. Bridge CA | 3+ | High (policy mapping) | High | Good, O(N) | Yes |
| E. Protocol-level federation | Any, high churn | Medium | Low-medium | Excellent | No, needs federation-aware clients |

Cross-certification mechanics. The Org A relying party trusts only Root-A, yet validates an Org B leaf, because the cross-certificate **is** the trust decision:

```mermaid
flowchart LR
    RootA["Root CA-A: trust anchor"] --> IA["Issuing CA-A"]
    RootB["Root CA-B"] --> IB["Issuing CA-B"]
    RootA -.->|"signs cross-cert: subject Issuing CA-B"| X["Cross-certificate A to B"]
    X --> Leaf["Org B leaf certificate"]
    IB --> Leaf
```

Chain seen by an Org A client: `Root CA-A -> cross-cert(subject = Issuing CA-B) -> Org B leaf`. Root CA-B never appears.

Constrained subordinates (the single-organisation model). One offline root, with issuing CAs per business unit or cloud, each limited by `nameConstraints`, `pathLenConstraint` and policy OIDs, so a compromised AWS issuing CA cannot mint certificates for the on-prem namespace. It distributes one trust anchor, but only works inside a unified organisation, because onboarding means re-issuance.

```mermaid
flowchart TD
    Root["Enterprise root: offline, HSM"] --> A["On-prem CA: permitted DNS corp.internal"]
    Root --> B["Azure CA: permitted DNS azure.corp"]
    Root --> C["AWS CA: permitted DNS aws.corp"]
    Root --> D["Partner-facing CA: permitted DNS partner-edge"]
```

Bridge-mediated federation. Members keep their own roots. Each cross-certifies with the bridge, which maps policies. Chain: `Org A root -> A-bridge cross-cert -> bridge-C cross-cert -> Org C leaf`. The hard part is not cryptography but governance: agreeing what "medium assurance" means across organisations and maintaining that as membership changes.

**Migration drivers and the "no flag day" pattern.**
- **M&A (source example: ~30,000 plus ~8,000 certificates, shared services in 90 days, full integration 18-24 months).** Phase 0 (weeks 1-2): discovery and evaluation of the acquired CA. Phase 1: narrow, bilateral, name-constrained cross-certification with a short validity (12-18 months) for the shared services only. Phase 2: migrate the acquired estate into the surviving hierarchy issuer by issuer with dual trust during each cutover. Phase 3: retire the legacy CA and revoke the cross-certificate. "One root, reissue everything" fails because the estate is partly undocumented and the deadline is short.
- **Cloud adoption.** Extend the constrained-subordinate model with a cloud-side issuing CA (or short-lived issuance via Vault, cert-manager, SPIFFE) under the on-prem root or an independent root, depending on assurance and connectivity. Failure case: teams stand up self-signed in-cluster CAs that nobody governs.
- **Acquired companies / temporary dual trust.** Time-box the trust itself, not just the certificates: expiry date on the trust relationship, minimal scope, a named owner with a recorded justification, and a review cadence. Failure case: the cross-certificate outlives a divested business unit.
- **Partner mTLS.** Usually Option B (add the partner CA or a specific issuing CA to a scoped trust store for one integration component) or a lightweight federation layer. Cross-certification only when the relationship is long-lived and scoped.

What breaks first when you federate with a CA you do not control: you inherit its issuance hygiene silently, you cannot verify its revocation reliability, and scope creeps as other teams reuse the trust.

## Example
Cross-certificate with a critical name constraint using OpenSSL, then verify through it without trusting Org B's root. This adapts the book's lab; a single-line setup is shown.

```bash
# ext file: cross-cert A signs for B's issuing CA, limited to one namespace
cat > ncB.ext <<'EOF'
basicConstraints=critical,CA:true,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
nameConstraints=critical,permitted;DNS:orgb-shared.example.com
EOF

openssl x509 -req -in issuingB.csr -CA rootA.crt -CAkey rootA.key -CAcreateserial \
  -days 730 -sha256 -extfile ncB.ext -out crosscert_A-trusts-B.crt

# Org A trust store holds ONLY rootA.crt; the cross-cert is supplied as an intermediate
openssl verify -CAfile rootA.crt -untrusted crosscert_A-trusts-B.crt svc.crt   # inside namespace: OK
openssl verify -CAfile rootA.crt -untrusted crosscert_A-trusts-B.crt rogue.crt # outside: permitted subtree violation
```

Always run the negative test. A happy-path test only proves the chain builds, not that the constraint is enforced. In the book's lab the constraint was written `DNS:.orgb-shared.example.com`; RFC 5280 does not define a leading dot for dNSName constraints, so prefer the plain domain form above, which matches the name and its subdomains [added background].

Explicit multi-anchor trust store in Go (scoped, not the system pool):

```go
pool := x509.NewCertPool()
for _, p := range []string{"enterprise-root.pem", "orgb-root.pem"} {
    pem, err := os.ReadFile(p)
    if err != nil { log.Fatal(err) }
    if !pool.AppendCertsFromPEM(pem) { log.Fatalf("bad PEM %s", p) }
}
cfg := &tls.Config{RootCAs: pool}
```

## Pitfalls and misconceptions
- Proposing one root for an M&A scenario. It is the textbook answer and almost never achievable in the time.
- Cross-certifying without name constraints and policy mapping. That is equivalent to trusting every certificate they will ever issue, for any purpose.
- Assuming relying parties enforce name constraints. Validator bugs have existed; verify the library and version in scope, and treat constraints as necessary but not sufficient (add issuance monitoring).
- Transitive trust leaks. B cross-certifies C, and A's users now implicitly trust C.
- Policy mapping abuse: a low-assurance policy mapped to a high-assurance one. Use `inhibitPolicyMapping` and `requireExplicitPolicy` appropriately [added background].
- Ad hoc `.pem` additions to trust bundles that nobody can later explain.
- Temporary trust that never expires.
- Path-building complexity in bridge topologies: malformed or numerous cross-certificates can cause pathological path discovery.

## Interview questions
1. **Cross-certification vs bridge CA?** Cross-certification is pairwise and symmetric only if you issue both directions; it is O(N^2) for many parties. A bridge issues only cross-certificates and turns the mesh into hub-and-spoke O(N), at the price of governance and policy mapping.
2. **When is a bridge CA right?** Three or more organisations needing mutual trust with changing membership, such as government consortia. For exactly two parties it is overkill.
3. **What breaks first when federating with a partner PKI you do not control?** Their issuance hygiene and revocation reliability become your risk, and scope creep follows. Mitigate with narrow constraints, an owner, expiry on the relationship and re-verification.
4. **Two merged companies, each with a 20-year-old PKI. Design the path.** Discover first; narrow, name-constrained, short-lived cross-certification for the immediate need; migrate issuer by issuer with dual trust; decommission and revoke the cross-certificate.
5. **Explain name constraints.** A critical CA extension limiting which names a CA may issue for, containing blast radius in hybrid designs; only effective if validators enforce it.
6. **Partner wants full unconditional cross-certification. Response?** Decline the unconditional form; offer scoped cross-certification or a scoped trust-store entry with name and policy constraints, a time limit and an owner.
7. **A temporary cross-certificate is active three years after the business unit was sold. How, and how to prevent it?** Nobody tied the trust lifecycle to the business event. Prevent with an expiry on the trust, owner, inventory entry and periodic review.

## Additional material (7.3.2, 7.3.3, 7.4.2-7.4.4, 7.8; read in gap pass)

### Federated roots with policy mapping via a bridge (7.3.2, 7.3.3)
Topology: Orgs A, B and C each keep their own root and issuing CAs; each cross-certifies with the bridge exactly once (the bridge issues a certificate to the member CA and the member CA issues one to the bridge). The bridge normally issues no end-entity certificates; it exists for policy translation.
- **Advantages:** O(N) relationships; a member leaves by revoking one cross-certificate; a new member negotiates with the bridge's governance body, not every member.
- **Trade-offs:** the bridge is a single point of governance failure even though it is not a single point of cryptographic failure; path building is harder than in a linear hierarchy and under-tested in many TLS stacks (they need explicit anchor and cross-certificate configuration or a path-building library); standing one up is a multi-quarter governance project.
- **Highest-value failure case:** a member's issuing CA is compromised. Other members' relying parties keep accepting its certificates until the bridge revokes that member's cross-certificate **and** relying parties actually enforce the revocation, which soft-fail OCSP defeats (see [04](04-certificate-lifecycle.md)).
- **Migration:** incremental; start with the highest-value relationship, then widen membership as governance matures.
- **Policy mapping is the real trust decision.** The bridge maps Org C's "Basic Assurance" policy to Org A's "Medium Assurance" equivalent (or refuses) in the cross-certificate's `policyMappings` extension. Relying parties then apply their own policy ("Medium or higher for VPN"). Senior answer: bridges connect PKIs. Staff answer: bridges connect policies; the chain is only the delivery mechanism.

```mermaid
flowchart LR
    IA["Org A issuing CA"] <-->|cross-cert| BR["Bridge CA"]
    IB["Org B issuing CA"] <-->|cross-cert| BR
    IC["Org C issuing CA"] <-->|cross-cert| BR
```

> **Note (source conflict, clarification):** the source describes a path for an Org A relying party as "trust anchor, then the cross-certificate the Bridge issued to Org A (reverse direction used during path discovery), then the bridge cross-certificate issued to Org C". Under RFC 5280 path validation the path runs forward from the relying party's anchor: Org A root, Org A issuing CA, the certificate Org A's CA issued to the Bridge, the Bridge, the certificate the Bridge issued to Org C's CA, Org C issuing CA, end entity. Each hop is an issuer-to-subject certificate. Which cross-certificate is used in which direction is therefore decided by the direction of issuance, not "reversed" [added background].

### Cloud adoption: extending on-prem trust into cloud issuance (7.4.2)
Scenario: ADCS for a decade, now EKS and AKS workloads that need certificates trusted both ways. Forcing every pod certificate through on-prem ADCS (NDES/SCEP) creates a connectivity and latency dependency that cloud-native design tries to avoid. Preferred design: issue a **name-constrained subordinate CA** from the on-prem root to a cloud issuing CA (AWS Private CA, or step-ca/Vault behind cert-manager). It issues short-lived workload certificates locally at pod-churn velocity with no runtime dependency on on-prem, and on-prem relying parties trust them because they chain to the same root. The constraint stops a compromised cloud CA minting outside its namespace.
- Costs: the on-prem root must be reachable occasionally (to renew the subordinate); governance must define what each subordinate may issue for.
- Failure case: a team stands up cert-manager with a self-signed in-cluster CA, never linked to the enterprise root; "fixed" by pushing that self-signed root into every trust store, which recreates ungoverned sprawl (Option B).

### Acquired companies: temporary dual trust (7.4.3)
Time-boxed Option C or Option B, made consciously, with three non-negotiables: (1) an expiry on the **trust relationship**, for example a short-validity cross-certificate that forces review; (2) minimal scope from day one (name constraints or trust-store entries limited to the shared services), since the acquired hygiene is unknown until audited; (3) a named owner and a written reason. Failure case: the unit is divested, the cross-certificate is never revoked because it was never tracked as debt, and an audit finds a live trust relationship to an unaffiliated organisation.

### Partner trust without a shared root (7.4.4)
Usually Option B done narrowly, or a lightweight Option E, not C or D.
- **Simple and static:** exchange the partner's specific leaf, intermediate or issuing CA into an allow-list used by that integration component only, never the organisation-wide trust store.
- **High volume or many partners:** a brokerage or mTLS-terminating gateway holds partner trust centrally; onboarding or offboarding is one configuration change.
- **Cross-certification** only for strategic, durable relationships (large supply-chain or clearing relationships).
- **What breaks first when you federate with a PKI you do not control:** (1) you silently inherit their issuance hygiene and any key compromise; (2) revocation reliability becomes a trust assumption you cannot verify or fix, so the only lever is hard-fail, which risks your availability; (3) scope creep, where another team reuses the "already trusted" CA for an unrelated purpose because trust was not tied to one component.

### Threat model of hybrid trust (7.8)
| Threat | Mitigation |
|---|---|
| Transitive trust leak (A trusts B, B informally extends to C) | Cross-certificates must not grant re-delegation; bridge governance forbids unilateral extension; audit `pathLenConstraint` and `nameConstraints` |
| Name-constraint non-enforcement (historical validator bugs) | Test the real library and version in each relying-party environment; add issuance monitoring |
| Policy mapping abuse (low assurance mapped to high) | Audit members' real vetting; relying parties check policy OIDs, not just "chains to a trusted root" |
| Inherited compromise of a partner or acquired CA | Narrow scope, re-verify their key management, enforce revocation |
| Stale temporary trust | Cross-certificate validity matching the temporary window; owned inventory reviewed on a cadence |
| Path-building DoS or ambiguity | Bound path-building work; avoid redundant cross-certificates; use well-tested libraries |
| Trust-store sprawl | Change review like firewall rules; scope additions to the integration component; discovery scans |

### The driving scenario (7.1)
Hybrid PKI is the default topology of any mature enterprise, arising by accretion rather than design: 15-year-old AD with ADCS and GPO auto-enrolment; Azure (Entra ID, AKS, Key Vault); AWS (ACM for public load balancers, Private CA internally, unaware of the ADCS root); GCP with its own CAS; several Kubernetes clusters each able to create its own CA; partners using mTLS who will not hand over CA control; IoT devices with vendor-issued factory certificates; MDM-enrolled mobile devices (SCEP/EST); and public Web PKI for anything internet-facing. The real task is one coherent trust story: an auditor can say what a certificate from system X proves and who vouches for it, and an incident in one branch (partner CA, leaked IoT root) has a known, contained blast radius. Accretion is how a 2009-era acquired CA ends up still trusted by a production system.

### Decision: extend enterprise trust into a cluster, or let it run its own root? (Q7)
It depends on whether anything outside the cluster must validate its certificates. A self-contained mesh with no external relying parties can use an independent root; forcing high-churn workload certificates to chain to an enterprise root is unnecessary coupling. As soon as on-prem services, other clusters or external parties must validate them, use a name-constrained subordinate under the enterprise root (one anchor to distribute and audit, local issuance velocity) rather than distributing the cluster's self-signed root.

### More interview questions
1. **Why not push a cloud cluster's self-signed root into every enterprise trust store?** It recreates ungoverned sprawl and makes every cluster root an enterprise trust anchor. Chain the cluster CA to the enterprise root with name constraints instead.
2. **What makes a bridge a governance risk even when it is cryptographically sound?** Its policy-mapping decisions and operational security affect every member at once.
3. **How do you stop "temporary" trust becoming permanent?** Validity matching the temporary window, a recorded owner and reason tied to organisational-change triggers (divestiture, contract end), and a regularly reviewed inventory of cross-certificates and trust-store entries.

## Recap
- Hybrid means many PKIs interoperating; the core question is how, without ceding CA control.
- Five options: single root, independent roots, cross-certification, bridge CA, protocol federation.
- Pick by dominant constraint: number of parties, legacy systems, timeline, membership churn.
- Name constraints and policy mapping carry the actual trust decision.
- M&A pattern: discover, narrow time-boxed cross-certify, migrate in parallel, decommission.
- Trust relationships are inventory with owners and expiry dates.
- Federation to a foreign CA means inheriting its hygiene.

## Sources
- `PKI/chapters/part05-hybrid-pki/07-hybrid-pki.md` sections 7.2 "Core Architectural Question" (7.2.1-7.2.6), 7.3.1 "Single Root With Constrained Subordinates", 7.3.2 bridge model (opening), 7.4 "Migration Drivers" (7.4.1 read, 7.4.2-7.4.4 later read in full), 7.5 "Cross-Certification Mechanics", 7.7 lab, 7.8 threat table, Q5. Sections 7.1, 7.3.2-7.3.3, 7.4.2-7.4.4, 7.8 and Q7-Q8 read in the gap pass (GAP-PKI-A); Q1-Q4, Q6 were consistent with existing answers.
