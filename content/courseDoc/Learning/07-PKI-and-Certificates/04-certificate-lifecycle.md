# Certificate lifecycle

## Why it matters
Most PKI outages and incidents are lifecycle failures: a wrong SAN or EKU baked in at request time, a renewal that failed silently, a revocation that no client enforced. Issuance happens once, but validation happens on every connection for the life of the certificate, so the lifecycle is mostly about what happens after the CA signs.

## Core ideas
- **State machine.** Key pair generated, CSR created, submitted, vetted, issued, distributed, in use (validated on every use), then rotated or revoked, then expired or retired.
- **Rotation vs revocation.** Rotation is planned replacement. Revocation is unplanned early termination. They differ in urgency, automation needs and blast radius.
- **CSR (PKCS#10, RFC 2986).** Contains version, subject, SubjectPublicKeyInfo and attributes, self-signed by the private key. The signature is proof of possession only; it says nothing about whether the subject name is true.
- **SAN vs Subject CN.** For TLS server identity only the Subject Alternative Name is used (browsers stopped honouring CN around 2017). SAN types: `dNSName`, `iPAddress`, `rfc822Name`, `uniformResourceIdentifier`. SPIFFE IDs travel as a URI SAN.
- **Key Usage vs Extended Key Usage.** KU constrains cryptographic operations (`digitalSignature`, `keyEncipherment`, `keyAgreement`, `keyCertSign`, `cRLSign`; the bit called `nonRepudiation` in older text is now `contentCommitment`). EKU constrains application purposes (`serverAuth`, `clientAuth`, `codeSigning`, `emailProtection`, `OCSPSigning`, `timeStamping`). Both are enforced and independent.
- **Other key extensions.** Basic Constraints (`CA:TRUE/FALSE`, `pathLenConstraint`), Certificate Policies, Subject and Authority Key Identifiers (path building), CRL Distribution Points, AIA, Name Constraints.
- **Enrollment protocols.** SCEP, EST, ACME, CMP.
- **Soft-fail vs hard-fail.** What a client does when revocation status cannot be determined: proceed (soft) or reject (hard).
- **Pinning.** Hard-coding the expected certificate or public key.

## How it works
```mermaid
stateDiagram-v2
    [*] --> KeyGenerated
    KeyGenerated --> CSRCreated
    CSRCreated --> Vetted
    Vetted --> Issued
    Issued --> Distributed
    Distributed --> InUse
    InUse --> InUse: validated on every connection
    InUse --> Rotated: nearing expiry or policy refresh
    InUse --> Revoked: compromise or decommission
    Rotated --> InUse
    Rotated --> Expired
    Revoked --> Expired
    Expired --> [*]
```

**Request.** Generate the key (ideally where it will live, never transported), build a CSR with correct SANs and requested extensions, and submit to the RA/CA. A well-run pipeline catches a missing SAN, wrong EKU, over-broad KU or stray `CA:TRUE` here, because those become outages or incidents later.

**Issuance and enrollment protocols.**

| | SCEP | EST | ACME | CMP |
|---|---|---|---|---|
| Standard | De facto, Cisco-originated; RFC 8894 (2020) [added] | RFC 7030 (2013) | RFC 8555 (2019) | RFC 4210 (updated by RFC 9480) |
| Transport | HTTP, PKCS#7 | HTTPS | HTTPS | HTTP/TCP/other |
| Enrollment auth | Challenge password or manual approval | Existing client certificate or credentials over TLS | Domain control (HTTP-01, DNS-01, TLS-ALPN-01) | Rich: shared secret, certificates |
| Typical use | Legacy network devices, MDM | Modern IoT and device enrolment | Public Web PKI automation, internal ACME | Telecom, government, full management |
| Weakness | Weak legacy crypto defaults, shared secret risk | Less vendor support in old fleets | Validates control of identifiers, not organisation | Complexity |

> **Note (source conflict):** the source dates CMP (RFC 4210) to 1999. RFC 4210 was published in 2005; the 1999 document is RFC 2510, which it obsoleted. RFC 9480 (2023) updates CMP.

Reason from constraints: vendor firmware that only speaks SCEP means SCEP with a short-lived bootstrap secret; public TLS automation means ACME; private automation increasingly means ACME on step-ca or Vault; CMP when you already run a CMP CA.

**Validation (every connection).** Two separate jobs: build and verify a chain, then check revocation. Chain validation follows RFC 5280 path validation: build a path from leaf to a trust anchor, verify each signature, check validity periods, Basic Constraints and path length, that each issuer has `keyCertSign`, name constraints and policy. Several valid paths can exist (cross-signed roots), and AKI/SKI disambiguate them. Servers should send the full intermediate chain.

```mermaid
flowchart BT
    Leaf["Leaf: SAN, EKU serverAuth"] -->|signed by| Int["Intermediate: keyCertSign, pathLen"]
    Int -->|signed by| Root["Root: trust anchor in store"]
```

**Rotation patterns.** Blue/green (parallel environment, cut over), rolling (subset at a time), canary (small slice first, best when changing CA, algorithm or validity), emergency (compressed, needs pre-built rehearsed automation), mass (retiring a CA or a policy change across a fleet). Rotation is incomplete until the running process reloads the new certificate.

**Renewal automation.** Reconcile certificates as declarative state; begin renewal at around two-thirds of the lifetime, escalate as the window closes, and automate the reload as part of the same workflow.

```mermaid
flowchart LR
    A["Issued"] --> B["66 percent: renewal starts"]
    B --> C{"Renewed?"}
    C -->|yes| D["Deploy and reload"]
    C -->|no| E["85 percent: warn and retry"]
    E --> F{"Renewed?"}
    F -->|yes| D
    F -->|no| G["95 percent or later: page and escalate"]
```

**Revocation.** CRL (full or delta) and OCSP, with the soft-fail problem: most clients proceed when status cannot be fetched, so a network attacker who can block the check defeats it. Mitigations: OCSP Must-Staple, very short-lived certificates (the strongest practical control), and aggregated revocation data pushed to clients (CRLite, CRLSets).

**Expiration.** Predictable and preventable, and still a leading cause of outages. Use continuous discovery (network scans, cloud APIs, CT logs), tiered alerts (for example 30, 14 and 3 days), and monitor renewal success, not just attempts.

**Validity limits.**

> **Note (source conflict):** the source speaks of the public TLS maximum going "from 398 days to 47 days over the next few years" as if still prospective. Under CA/Browser Forum ballot SC-081v3 (as I know it, verify before relying on dates) the maximum falls to 200 days for certificates issued from 15 March 2026, 100 days from 15 March 2027 and 47 days from 15 March 2029, with domain-validation reuse shrinking alongside [added background]. Given today's date, the 200-day tier is already in force. The limit applies to publicly trusted certificates; private CAs set their own.

Another point to carry: Chrome's root programme policy is moving public TLS hierarchies to serverAuth-only EKU, so a public TLS certificate cannot be assumed usable as a client certificate for mTLS [added background; verify current dates].

## Example
Generate a P-256 key and a CSR with a SAN, then inspect it:

```bash
openssl ecparam -name prime256v1 -genkey -noout -out svc.key
openssl req -new -key svc.key -subj "/O=Example Inc/CN=svc-a.internal" \
  -addext "subjectAltName=DNS:svc-a.internal" -out svc.csr
openssl req -in svc.csr -noout -text -verify   # shows SAN and "verify OK" (proof of possession)
```

Go check for expiry, usable in a monitor:

```go
cert, _ := x509.ParseCertificate(block.Bytes)
if time.Until(cert.NotAfter) < 14*24*time.Hour {
    log.Printf("%s expires %s", cert.Subject, cert.NotAfter)
}
```

## Pitfalls and misconceptions
- "The certificate identifies the server by Common Name." Outdated; SAN is what clients match.
- Mixing up KU and EKU, or leaving `CA:TRUE` on a leaf, is a classic misissuance.
- A CSR signature proves key possession, not identity.
- Assuming revocation works. Soft-fail makes "could not check" equal to "checked, fine".
- Pinning to a leaf is brittle and causes self-inflicted outages on rotation. Chrome removed HPKP, and CT monitoring covers the threat better. Where pinning remains, pin an intermediate or a SPKI with backup pins.
- Counting renewal attempts as success. A job that fails silently is no renewal.
- Rotating the file but not reloading the process.
- Manual steps anywhere in the loop do not survive 200-day or 47-day lifetimes at fleet scale.

## Interview questions
1. **KU vs EKU?** KU limits cryptographic operations; EKU limits application purposes. Both must permit the use. A CA needs `keyCertSign` (and `cRLSign` for CRLs); an OCSP responder needs `OCSPSigning`.
2. **ACME vs SCEP?** ACME is HTTPS, standardised, domain-validation based and built for unattended renewal. SCEP is older, uses a shared challenge, and survives mainly where device firmware requires it.
3. **Why has pinning fallen out of favour?** Operational fragility (rotation breaks clients), short lifetimes make fixed pins impractical, and CT provides detection of rogue issuance. Intermediate pinning remains defensible in narrow high-security apps.
4. **Why does soft-fail OCSP neutralise revocation?** An on-path attacker just blocks the request; "unavailable" is treated as "good". Mitigate with stapling plus Must-Staple, short lifetimes, and CRLite-style aggregated data.
5. **Zero-downtime renewal for 50,000 TLS certificates across three clouds?** Central inventory and discovery, ACME or API-driven issuance, renew at about two-thirds of lifetime, canary then rolling deployment, automated reload and a post-deploy handshake check, success-based alerting.
6. **A cert expires in 6 hours and automation has been failing for two weeks.** Issue and deploy manually now (through the break-glass path), verify the handshake, then find why renewal failed (permissions, rate limit, DNS challenge), add alerting on renewal success, and review similar jobs.

## Additional material (sections 4.3, 4.8, 4.9, 4.10; read in gap pass)

### Distribution by platform (4.3)
Distribution is finished only when (a) the consuming trust store recognises any new issuing CA and (b) the running process reloads the new material. Most "we rotated and still had an outage" postmortems trace to one of those two steps.

| Platform | Delivery and trust update | Wrinkle |
|---|---|---|
| Windows | Machine/user cert stores via ADCS auto-enrolment, GPO or `.pfx` import; roots pushed by GPO | `.pfx` password is often the weak link; DPAPI binding complicates migration |
| Linux | Files (`/etc/ssl/certs`, `/etc/pki/tls/certs`) via config management; run `update-ca-certificates` (Debian family) or `update-ca-trust` (RHEL family) | Forgetting that step leaves a new root untrusted; apps need reload (SIGHUP, systemd reload) |
| Kubernetes | `kubernetes.io/tls` Secrets reconciled by cert-manager; private roots via ConfigMap trust-bundle | Renewed Secret does not reach a running pod unless it watches the mounted file or is rolled |
| Mobile | MDM profile (SCEP payload) | OS vendors increasingly distrust user-installed CAs; some apps ignore them |
| IoT | Factory provisioning or first-boot EST/SCEP | Trust anchor baked into firmware; no update path means no new root ever (crypto-agility in its starkest form) |
| Containers | Inject via init container, Vault Agent or CSI driver; never bake keys into the image | Sidecar pattern decouples cert from image lifecycle but adds a startup-ordering dependency |

### Interview answers not yet in this doc (4.8)
- **Blast radius of an emergency mass rotation, and rehearsal (Q6).** Larger than the certificate count: every relying party that cached, pinned or embedded the old chain must pick up the new one before the old is withdrawn; includes partners, firmware with immutable anchors, and the automation that itself relies on TLS. Rehearse with a game day against a non-production hierarchy, run the real tooling, and measure how long it takes to identify trust-store dependencies, whether issuance and DNS rate limits survive full-fleet concurrency, and whether staged rollout holds at scale.
- **47-day public validity as a forcing function (Q7).** Treat it as the deadline to finish automation, not as a renewal-window tweak: inventory every manually renewed certificate, move them to ACME, shorten internal lifetimes too (same automation, smaller key-compromise window), and plan exceptions or private-CA carve-outs for offline or human-vetted populations. The limit applies to publicly trusted certificates only. See the schedule and verify note earlier in this doc.
- **Zero-downtime renewal at 50,000 certificates (Q5), extra points.** Isolate providers so one cloud's DNS API rate limit does not block the others; prefer DNS-01 where load balancer topology breaks HTTP-01; the pipeline must trigger the reload, not just place a file; alert on failed renewal attempts, not only on approaching expiry.
- **Incident order for the 6-hour expiry (Q8).** Stop customer impact first (expedited issuance through the same ACME client, deploy with the normal rollout tooling to avoid a forgotten reload), then do two root causes: why renewal failed, and why nothing alerted on two weeks of failures.

### Hands-on lab: ACME against step-ca (4.9)
The source gives steps, not outputs, so none are shown here.
1. Initialise step-ca with root, intermediate and an ACME provisioner.
2. Create a CSR by hand with SAN `DNS:test.local` and EKU `serverAuth`; check with `openssl req -text -noout -verify`.
3. Run an ACME client (certbot, acme.sh or `step ca certificate`) with DNS-01 or a local HTTP-01 server; identify account registration, order, challenge, validation, finalisation and download in the debug log or a capture.
4. Inspect SAN, EKU, Basic Constraints, AIA and CDP; confirm chain with `openssl verify`.
5. Force renewal; expect a new serial and validity window (same or new key depending on client config).
6. Make the OCSP responder unreachable and watch whether your client rejects (most defaults proceed): the clearest demonstration of soft-fail.
7. Stretch: revoke through step-ca, then compare a hard-fail client with a soft-fail one.

### Lifecycle stage and attack surface (4.10)
| Stage | Attack surface |
|---|---|
| Request | Over-broad SAN, wrong EKU or Basic Constraints signed as-is when vetting does not catch them |
| Issuance | Weak SCEP shared-secret bootstrap; compromised or coerced CA |
| Distribution | Key exposed in an image or unprotected `.pfx`; trust-store update skipped |
| Validation | Soft-fail OCSP; missing intermediate causing failure or fail-open |
| Rotation | Unrehearsed emergency rotation extends dwell time; skipped reload self-inflicts an outage |
| Revocation | Soft-fail means revocation is not enforced against a network-positioned attacker |
| Expiration | Operators under pressure disable TLS verification, a security failure triggered by an availability incident |

### More interview questions
1. **Why is distribution a separate lifecycle stage?** Issued does not mean in use: platform trust stores and process reloads differ, and both silently fail.
2. **Why do containers use sidecar or init-injected certificates instead of baking them in?** A leaked image would leak the key, and cert lifetime should be independent of image lifetime. Cost: start-up ordering.
3. **Would you ever still pin?** A narrow case: a high-security mobile app pinning a stable intermediate (not the leaf), with a backup pin and an update path.
4. **What does an expiry incident tell you beyond availability?** Pressure leads to disabled verification; the process gap (no alert on failed renewals) is the bigger finding than the one certificate.

## Recap
- Lifecycle is a state machine; validation is a continuous loop, not one step.
- Get the CSR right: SAN, KU, EKU, Basic Constraints.
- Choose enrollment protocol by constraint: ACME, EST, SCEP, CMP.
- Rotation is planned, revocation is unplanned; rehearse the emergency path.
- Revocation is the weakest link; short lifetimes do real security work.
- Public TLS maximum validity is shrinking (200 days now, 47 by 2029 per CA/B Forum); automate everything.
- Monitor discovery and renewal success, not a static spreadsheet.

Related: TLS use of these certificates in [05-tls-deep-dive.md](05-tls-deep-dive.md); ACME and cert-manager in [08-cloud-native-pki.md](08-cloud-native-pki.md).

## Sources
- `PKI/chapters/part02-certificate-lifecycle/04-certificate-lifecycle.md` sections 4.0 "Lifecycle as a State Machine", 4.1 "Certificate Request" (PKCS#10, SAN, KU/EKU, extensions), 4.2 "Enrollment protocols", 4.4 "Certificate Validation", 4.5 "Rotation", 4.6 "Revocation", 4.7 "Expiration", Q7 on validity. Sections 4.3, 4.8, 4.9, 4.10 read in the gap pass (GAP-PKI-A).
