# PKI components

## Why it matters
"PKI" is a set of cooperating components, and almost every production incident is one of them missing, unreachable or misconfigured: an unpublished intermediate, a stale CRL, a root left online. Knowing what each component does, how it fails and how it is attacked is the basis for design reviews and for the later chapters on lifecycle, hybrid and cloud-native PKI.

## Core ideas
- **Root CA.** Self-signed trust anchor. Its certificate is distributed into trust stores. Kept offline; used rarely to sign intermediates and CRLs.
- **Intermediate / issuing CA.** Online CA signed by the root (or another intermediate) that issues leaf certificates. Limits root exposure and allows per-purpose CAs scoped by constraints.
- **Offline root as a practice.** "Offline" is a ceremony discipline (witnessed, scripted, M-of-N custodians), not a property of the certificate. The failure mode is process failure.
- **RA (Registration Authority).** Vets the requester (domain control, organisation, employee, device) before the CA signs.
- **Directory (LDAP) and AIA.** Publish certificates. AIA (Authority Information Access) is an extension with two access methods: "CA Issuers" (where to fetch the issuer cert) and "OCSP" (responder URL).
- **CRL and CDP.** A CA-signed, dated list of revoked serial numbers, found via the CRL Distribution Points extension. Has `thisUpdate` and `nextUpdate`.
- **OCSP.** Per-certificate signed status query (good, revoked, unknown), defined in RFC 6960. **OCSP stapling** lets the server fetch and attach its own response. **Must-Staple** (TLS Feature extension, RFC 7633) tells clients to require a staple.
- **CT (Certificate Transparency).** Append-only public logs of issued certificates; each submission returns a Signed Certificate Timestamp (SCT). It detects mis-issuance; it does not prevent it.
- **HSM.** Hardware that protects CA keys (depth in the later HSM chapter).
- **TSA (Timestamp Authority).** RFC 3161 signed time assertion, so signatures stay verifiable after the signing certificate expires or is revoked.
- **Validation Authority.** The component (or the relying party's own stack) that aggregates chain, revocation and policy checks into accept/reject.
- **Policy Authority, CP and CPS.** The CP states what a certificate means; the CPS states how the CA operates to honour it (framework: RFC 3647 [added background]).
- **Cross-certification vs bridge CA.** Pairwise CA-to-CA certificates versus a hub that exists only to cross-certify members. Covered in detail in [07-hybrid-pki.md](07-hybrid-pki.md).

## How it works
One certificate touches almost every component, once at issuance and again at every validation.

```mermaid
flowchart TD
    Root["Root CA - offline trust anchor"] -->|signs| Int["Intermediate / issuing CA - online"]
    RA["RA: identity vetting"] -->|approves CSR| Int
    HSM["HSM protects CA key"] -.-> Int
    Int -->|signs leaf| Leaf["Leaf certificate"]
    Leaf -->|published| Dir["Directory / AIA"]
    Leaf -->|submitted| CT["CT logs: SCT returned"]
    Leaf -->|presented to| RP["Relying party"]
    RP -->|checks| Rev["CRL / OCSP / stapled response"]
    RP --> Dec["Accept or reject"]
```

Component failure and attack summary:

| Component | Typical failure | Typical attack |
|---|---|---|
| Root | Ceremony sloppiness | Key theft; online root compromise |
| Intermediate | Missing from server chain | Mis-issuance via weak vetting |
| RA | Skipped validation | Social engineering, exception requests |
| AIA | Dead or stale URL: "not trusted" errors | Hijack (usually plain HTTP); mostly DoS since the signature is still checked |
| CRL | Growth, staleness | Replay of an older valid CRL; DoS on CDP |
| OCSP | Responder outage forces soft/hard fail decision | Block the request (soft-fail bypass); responder key compromise |
| CT | Log equivocation; unmonitored | Leaks internal hostnames if internal certs are logged publicly |
| TSA | Clock error | TSA key compromise lets signatures be backdated |
| CP/CPS | Policy drift from practice | Pressure for one-off exceptions |

Design points worth stating:
- AIA and CDP use plain HTTP by tradition to avoid a circular dependency (validating the fetch would need the very chain you are fetching). Treat them as production infrastructure with CDN and monitoring.
- CRL options: delta CRLs (only changes since the base; a client that mishandles delta merging under-reports revocations), partitioned CRLs, and a short `nextUpdate`.
- OCSP nonces are incompatible with stapling (the server cannot pre-fetch for a nonce it has not seen), so stapled deployments rely on short response validity instead.
- Cross-certification is dangerous through **transitive trust**: a low-assurance member becomes a backdoor. Constrain with name constraints, policy OIDs and policy mapping.
- CT is only valuable if someone watches the logs for names they own. Internal CAs should not log to public CT; some run private CT-like logs.

## Example
Parse an issuer certificate fetched from an AIA "CA Issuers" URL (the response may be DER or PEM; this handles PEM):

```go
func parseIssuerCert(pemBytes []byte) (*x509.Certificate, error) {
    block, _ := pem.Decode(pemBytes)
    if block == nil || block.Type != "CERTIFICATE" {
        return nil, fmt.Errorf("no valid PEM certificate block")
    }
    return x509.ParseCertificate(block.Bytes)
}
```

Inspecting the AIA, CDP and SCT extensions of a live certificate:

```bash
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null \
  | openssl x509 -noout -text | grep -A2 -E "Authority Information Access|CRL Distribution|CT Precertificate"
```

## Pitfalls and misconceptions
- A root and an issuing CA certificate look alike; "offline" is operational. A root on a networked server is not offline.
- "Works in my browser" but fails elsewhere is usually a missing intermediate (the browser cached or fetched it via AIA). Servers should send the full intermediate chain.
- CT does not prevent mis-issuance; it makes it discoverable.
- Soft-fail OCSP is equivalent to no revocation check against an attacker who can block the request (see [04-certificate-lifecycle.md](04-certificate-lifecycle.md)).
- Submitting internal certificates to public CT leaks hostnames, and subdomain enumeration via CT is a standard recon technique.
- Letting every application team write its own validation logic yields inconsistent trust decisions. Centralise validation in libraries or a shared service.

> **Note (source conflict):** the source presents OCSP and CRL as the standing revocation toolkit. Industry practice has moved: since the CA/Browser Forum change effective 2024 (ballot SC-063) OCSP is optional and CRLs are mandatory for publicly trusted CAs, and some large public CAs have announced or completed OCSP shutdowns [added background; verify current CA status]. Browsers rely on aggregated approaches (Chrome CRLSets, Mozilla CRLite). For a private CA, OCSP and CRL are still your design choice.

## Interview questions
1. **Why not one CA do everything?** Root key exposure. The root is the trust anchor shipped in stores and hard to replace; keeping it offline and delegating to intermediates limits blast radius and lets you retire a compromised intermediate.
2. **OCSP stapling vs Must-Staple?** Stapling removes the client's live dependency and the privacy leak, but is optional so an attacker can strip it. Must-Staple makes a missing staple a hard failure, at the cost of the server's staple pipeline becoming an availability dependency.
3. **Cross-certification or bridge CA for partner trust?** Two parties with a stable scope: cross-certify with name constraints. Three or more or changing membership: bridge, since it makes trust O(N). The hard part is policy mapping and governance.
4. **What does CT buy you if it does not stop mis-issuance?** Detection and deterrence: domain owners can see unexpected certificates quickly, and CAs know misissuance becomes public. It needs active monitoring.
5. **Design revocation for 2M IoT devices with weeks-long offline gaps.** Do not rely on live OCSP or CRL fetches. Prefer short-lived certificates with automated renewal, device-side allow/deny lists pushed on connection, and revoke at the enrolment or authorisation layer on the server side.

## Additional material (sections 3.3, 3.4, 3.9, 3.11, exercise, threat model; read in gap pass)

### RA: the vetting step (3.3)
The CA is cryptographic (sign what it is told to sign); the RA decides whether a request should be signed. If the RA is fooled, the certificate is cryptographically perfect and factually false. This is the mechanism behind domain-validation abuse (dangling DNS, briefly controlled subdomain) and enterprise RA fraud (a CSR claiming `finance-service` approved by a lax process).
- Attack vectors: social engineering of operators; subverting automated validation (BGP-hijack-assisted domain validation is a documented class); insider approval.
- Design choices: tiered vetting (automated ACME-style or attestation for high-volume low-assurance; human review for code signing, CA operator and payment certificates); separate RA and CA roles for separation of duties, with the RA-to-CA handoff itself authenticated and tamper-evident; re-vetting at renewal, since an employee or domain-ownership fact may no longer be true.

```mermaid
sequenceDiagram
    Requester->>RA: CSR
    RA->>RA: vet domain / org / device
    alt passes
        RA->>CA: approved CSR
        CA->>Requester: certificate
    else fails
        RA->>Requester: reject
    end
```

### Directory services, LDAP (3.4)
LDAP is the traditional publication point for certificates and CRLs, especially ADCS, which publishes CA certificates and CRLs into the Active Directory configuration partition. It is on the validation critical path:
- A slow or unreachable directory makes validation fail or, with soft-fail clients, silently skip the check. A stale CRL from an unreplicated replica equals no revocation checking.
- Attacks: write access lets an attacker inject a CA certificate (control of "who may make clients trust a new CA"); denial of service to push clients to fail-open; exploiting replication lag between publication and the replica a client queries.
- Decide the maximum tolerable revocation staleness and check that worst-case replication lag fits under it. Lock down write ACLs on the certificate and CRL containers; these are often scrutinised less than the CA itself.
- Public Web PKI distributes CRLs and AIA over HTTP, not LDAP (no directory client, firewall-friendly, CDN-cacheable). LDAP remains mostly in on-premises Windows environments.

### HSM, brief (3.9)
HSM keys are generated and used inside the module boundary and are never extractable, which is the control that makes root-key compromise defensible. Operational risks: hardware failure without a tested backup and quorum restore means permanent key loss (same availability result as compromise); loss of custodian quorum can make the key permanently unusable by design. Attacks: supply-chain tampering, side channels, and a compromised administrator with legitimate quorum authorising malicious signing inside the module's rules. Validation: FIPS 140-2 or 140-3 (140-2 certificates are moving to the historical list [added background]). Full depth: later HSM module.

### Validation Authority (3.11)
A VA is whatever performs the complete accept/reject: chain building, signature check at each hop, expiry, revocation, name and policy constraints, KU/EKU. Usually this is library code, sometimes a central service. The main risk is inconsistency: each application implementing its own subset (one skips revocation, another mishandles name constraints, a third trusts a cached expired intermediate). Mitigation: a shared library at minimum, a validation service at most, plus an organisational policy point (for example "only our internal issuing CA for internal mTLS even though a public root validates").

```java
List<Certificate> chain = List.of(leafCert, intermediateCert);
CertPath path = CertificateFactory.getInstance("X.509").generateCertPath(chain);
PKIXParameters params = new PKIXParameters(trustAnchors); // Set<TrustAnchor>
params.setRevocationEnabled(true);
PKIXCertPathValidatorResult r = (PKIXCertPathValidatorResult)
    CertPathValidator.getInstance("PKIX").validate(path, params);
```
```go
opts := x509.VerifyOptions{Roots: roots, Intermediates: inter, CurrentTime: time.Now()}
if _, err := leaf.Verify(opts); err != nil { return fmt.Errorf("chain invalid: %w", err) }
```

> **Note (source conflict, clarification):** the source suggests a central service "via a protocol like SCVP". SCVP (RFC 5055) exists but has very little real-world deployment; in practice centralisation means a shared library or a policy-enforcing proxy/mesh [added background]. Also, Go's `x509.Verify` does **not** check revocation, and Java's `setRevocationEnabled(true)` needs a configured CRL/OCSP source (and `PKIXRevocationChecker` options to choose soft or hard fail). Do not read either snippet as complete revocation enforcement.

### Worked exercise: hierarchy for three business units (Retail, Payments, Healthcare-Devices)
Constraints: PCI DSS for Payments, device regulation for Healthcare-Devices, mTLS for all, HSM-backed transaction signing for Payments, long-lived device certificates with intermittent connectivity.
1. Start from blast-radius containment and auditable isolation, not from "how many CAs is normal".
2. One offline root, three dedicated issuing CAs (one ceremony and custodian roster, one trust anchor). Three separate roots is a legitimate stricter option, especially if units may be divested.
3. Constrain each intermediate with name constraints and a distinct policy OID, so a Retail RA mistake cannot yield a certificate valid for a Payments name.
4. Payments transaction signing is a separate key, HSM partition and quorum from the TLS issuing CA; the audit blast radius differs.
5. Healthcare-Devices changes lifecycle policy, not topology: longer validity, best-effort revocation for low-risk telemetry, fail-closed for provisioning and firmware update, factory-time enrolment.
6. Retail stays simple (short-lived automated mTLS); proportionality is part of a good answer.
Weak answers: three roots with no cost analysis, or one shared issuing CA that cannot demonstrate isolation to an auditor.

### Component threat model (condensed)
| Component | Dominant attack | Mitigation |
|---|---|---|
| Root CA | Physical theft, ceremony fraud | Offline, M-of-N, witnessed ceremony |
| Issuing CA | HSM compromise, in-scope mis-issuance | Name/policy constraints, issuance monitoring |
| RA | Social engineering, weak automated validation | Tiered vetting, re-vetting, tamper-evident handoff |
| Cross/Bridge | Transitive trust | Policy mapping, name constraints |
| Directory | Poisoning, replication lag, ACLs | Tight write ACLs, lag SLAs, HTTP offload |
| AIA / CRL | Hosting outage, stale list | Redundant hosting, delta CRLs, enforced nextUpdate |
| OCSP | Soft-fail bypass | Stapling plus Must-Staple |
| CT | Split view, no monitoring | Multiple logs, active monitoring |
| TSA | Key compromise enabling backdating | Multiple TSAs, CA-grade key protection |
| Validation | Inconsistent logic | Central library, policy point |
| CP/CPS | Drift | Audits (WebTrust, ETSI), tooling-enforced policy |

### More interview questions
1. **Why is a valid chain not enough for internal mTLS?** Chain validity is authentication. Policy must also require the issuer to be the internal issuing CA, otherwise any public-root certificate validates.
2. **What happens if the CRL in LDAP has not replicated?** Clients served by that replica see an old CRL, equivalent to not checking for newly revoked certificates until replication catches up.
3. **Why does separation of RA and CA matter?** No single actor can both approve and sign a fraudulent request.
4. **Why keep Payments transaction signing off the TLS issuing CA?** Different key, audit regime and blast radius; bundling blurs both the security boundary and the audit.

## Recap
- Root offline, intermediates online, RA vets, HSM guards keys.
- AIA fetches issuer certs; CDP and OCSP convey revocation; all three need production-grade hosting.
- CRL: large and stale by design. OCSP: fresh but an availability and privacy problem. Stapling helps; Must-Staple enforces.
- CT is detection, not prevention, and needs monitoring.
- TSA keeps signatures verifiable beyond certificate expiry.
- CP/CPS governance fails by drift; enforce policy in tooling where possible.
- Cross and bridge trust are transitive: constrain them.

## Sources
- `PKI/chapters/part01-foundations/03-pki-components.md` sections 3.1 "End-to-End Flow", 3.2 "Root, Intermediate, Offline, Cross, Bridge", 3.5 AIA, 3.6 CRL, 3.7 OCSP, 3.8 CT, 3.10 TSA, 3.12 Policy Authority, interview questions. Sections 3.3, 3.4, 3.9, 3.11, architecture exercise and threat model read in the gap pass (GAP-PKI-A).
