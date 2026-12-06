# Chapter 14 — PKI Operations

> Status: ✅ Full content.
>
> Chapter 4 taught you the certificate lifecycle as a state machine — request, issuance,
> distribution, validation, rotation, revocation, expiration. That chapter answered "what happens
> to one certificate." This chapter answers a different question, the one that actually consumes
> most of a PKI team's calendar time: **what does it take to run PKI as a *service*, for an
> organization with tens of thousands of certificates, dozens of consuming teams, several
> compliance regimes, and a 2 a.m. pager rotation?** Chapter 12 catalogued the ugly one-off
> scenarios (2 million certs, root compromise, air-gapped renewal). This chapter is about the
> steady-state discipline that either prevents those scenarios from happening or determines how
> well you survive them when they do: visibility, operational rigor, assurance, resilience, and
> compliance. A Staff/Principal interview increasingly probes this layer directly, because
> "I understand X.509" is now table stakes — "I have run a PKI service at scale, with SLOs, audits,
> and an incident process that actually works" is the differentiator.

---

## 14.1 Visibility — Monitoring, Inventory, Discovery

### The central operational truth: you do not know where all your certificates are

Every mature PKI team eventually arrives at the same uncomfortable conclusion: **the authoritative
list of certificates in an enterprise is never the list your CA issued.** It's larger, messier, and
constantly drifting, because certificates get created outside your controlled issuance path in
ways that are individually reasonable and collectively unmanageable:

- A developer runs `openssl req -x509` to self-sign a cert for a dev environment that later gets
  promoted to production without anyone noticing.
- A SaaS vendor's load balancer terminates TLS with a certificate from a public CA that your org
  pays for but doesn't track centrally, because procurement happened in a different team's budget.
- An acquired subsidiary (Chapter 7's hybrid-PKI territory) brings an entire independent CA
  hierarchy with it, unknown to the parent org's PKI team until an audit or an outage surfaces it.
- A network appliance (a load balancer, an API gateway, an IoT gateway) ships with a vendor-default
  self-signed certificate that nobody replaces, because it "just worked" at install time three years
  ago.
- A team spins up an internal service with a certificate issued by a personal Let's Encrypt account
  or a local step-ca instance they stood up themselves, because the central PKI's ticket-based
  issuance process was too slow for their sprint.

None of these are exotic edge cases — they are the **default state** of certificate sprawl in any
organization past a few hundred employees, and they are precisely what Chapter 1's "shadow IT"
framing and Chapter 12's "we have 2 million certificates" scenario are describing from two
different angles. The practical consequence: **a spreadsheet or a database seeded once from your
CA's issuance log is not an inventory — it's a snapshot that starts decaying the moment it's taken.**
Real visibility has to be built from continuous, multi-source discovery, not a static registry.

### Discovery sources, and what each one actually finds

No single discovery method covers the whole estate. A mature program layers several, because each
one has a specific blind spot the others cover:

| Discovery method | What it finds | What it misses |
|---|---|---|
| **Internal CA issuance logs / API export** | Everything your own CA(s) legitimately issued — the "known good" baseline | Anything issued outside your CA: self-signed certs, shadow public-CA accounts, subsidiary CAs, vendor-default certs |
| **Active network scanning** (port 443/8443/etc. across known IP ranges, subnet sweeps, cloud VPC scans) | Any certificate actually presented on a live TLS listener within scanned ranges — including things nobody told you about | Anything not listening on a scanned port/range: internal-only mTLS between services not exposed on a scanned subnet, certs used for non-TLS purposes (code signing, S/MIME, document signing), and anything behind a firewall boundary the scanner can't reach |
| **Certificate Transparency (CT) log monitoring** | Every publicly trusted certificate ever issued for your domains, by *any* CA — including ones nobody in your org requested (a classic early-warning signal for both shadow IT and actual misissuance/compromise) | Internal, non-publicly-trusted certificates entirely — CT only covers certs chaining to CAs in the public Web PKI CT-logging ecosystem |
| **Cloud provider / secrets-manager API export** (AWS ACM, Azure Key Vault, GCP Certificate Manager, HashiCorp Vault PKI secrets engine) | Certificates managed through each cloud's native certificate service — usually accurate and current for what's registered there | Certificates a team provisioned by hand outside the managed service (uploaded a `.pem` into a load balancer config directly, bypassing the certificate manager) |
| **Endpoint/agent-based inventory** (config management fact-gathering, EDR/asset-management agent certificate enumeration) | Certificates sitting on disk or in an OS/application trust store, even if never presented on the wire (dormant, unused, or client-auth-only certs) | Coverage is only as good as agent deployment — unmanaged or unmanageable devices (IoT, some network appliances) have no agent to report |
| **Application/service self-registration** (a required onboarding step: "declare your certificate's issuer, SAN, and owner in the service catalog") | Ownership and business-context metadata that no automated scan can infer (who owns this, what happens if it expires, is this customer-facing) | Nothing, if teams don't comply — this is a process control, not a technical one, and it decays exactly like the spreadsheet problem described above unless it's enforced (e.g., tied to a deployment gate) |

**The interview-ready synthesis**: no single source is sufficient, and the gaps between them are
not random — they correlate with exactly the populations most likely to be a security or
compliance risk (unmanaged shadow IT, unaudited subsidiary infrastructure, forgotten vendor
defaults). A credible discovery architecture runs all of these in parallel, **reconciles them into
a single inventory keyed by something more stable than "who told us about it"** — typically a
combination of SHA-256 fingerprint, subject/SAN, and issuing CA — and treats any certificate that
shows up in scanning or CT but *not* in the internal CA export as a first-class alert, not a
data-quality nuisance to clean up later.

### Metrics that matter for visibility

- **Inventory coverage ratio**: certificates confirmed via at least two independent discovery
  sources, divided by total certificates found by any source. A low ratio means your inventory is
  still mostly single-sourced and therefore unreliable.
- **Unknown-issuer rate**: percentage of discovered certificates whose issuing CA is not one of
  your organization's approved/tracked CAs. This is your shadow-IT and rogue-issuance signal in one
  number.
- **Mean time to discovery (MTTD) for new certificates**: how long between a certificate being
  issued/deployed and it appearing in your inventory. For CT-log-monitored public certs this can be
  near-real-time; for internal self-signed sprawl it's often measured in months unless active
  scanning cadence is tight.
- **Orphaned certificate rate**: certificates with no identifiable owner in the service catalog.
  This number directly predicts your future expiration-incident rate, because an orphaned
  certificate has no one whose job it is to notice it's expiring.

---

## 14.2 Lifecycle Ops — The Operational Discipline Around Renewal and Rotation

Chapter 4 covered the *mechanics* of rotation and renewal — blue/green, rolling, canary patterns,
ACME automation, reload semantics. This section covers something different and frequently
under-taught: **the organizational discipline that makes those mechanics actually run reliably,
week after week, across dozens of teams who don't think about PKI for a living.** Automation
handles the common case; operational discipline is what handles everything automation doesn't
cover and determines whether a failure gets caught in minutes or in a customer-facing outage.

### Ownership — the single most common gap

Every certificate needs an answer to: **who gets paged if this fails to renew, and who has the
authority to approve an emergency reissuance?** In practice, this answer is missing for a large
fraction of any enterprise's certificate population, for entirely mundane reasons — the engineer
who requested it left the company, the service moved teams during a reorg, the certificate was
provisioned by a platform team on behalf of an application team and neither considers themselves
the "owner."

A workable ownership model requires:
- **A mandatory owner field at issuance time** — not optional metadata, a blocking field in the
  issuance workflow, tied to a team/service identifier that exists in your service catalog (not a
  personal name, which becomes stale the moment that person changes roles).
- **Ownership inherited by the workload, not the requester.** If `payments-api` requests a
  certificate, the owner is the `payments-api` service record, so ownership survives personnel
  churn automatically.
- **A defined default/fallback owner** (the PKI platform team itself) for anything that falls
  through the cracks — an explicit "if nobody claims it, it's ours" policy is far better than a
  silent gap, because it converts an invisible risk into a visible backlog item.
- **Periodic ownership attestation** — a recurring (quarterly is typical) automated process that
  asks each recorded owner to confirm the certificate is still needed and the ownership record is
  still correct, flagging non-responses for follow-up rather than assuming silence means "fine."

### Runbooks — the artifact that separates a mature program from tribal knowledge

A PKI operations team should have a written, tested runbook for each of the following, not
tribal knowledge in one senior engineer's head:

1. **Routine renewal failure** — automation attempted and failed (permissions, rate limit, DNS
   challenge failure). Runbook covers: how to diagnose the specific failure class, how to trigger a
   manual/expedited issuance safely, and how to feed the root cause back into the automation so the
   same failure doesn't recur for the next certificate on the same path.
2. **Certificate approaching expiry with no successful renewal recorded** — the tiered alerting
   scenario from Chapter 4 Section 4.7. Runbook covers escalation timing and who gets paged at each
   threshold.
3. **Unexpected/unauthorized issuer detected** (via CT monitoring or scanning) — runbook covers
   triage (is this shadow IT, a genuine misissuance, or a legitimate certificate from a source not
   yet onboarded to the inventory) and the decision tree for each outcome.
4. **Weak-algorithm or policy-violating certificate discovered** (e.g., a 1024-bit RSA key, a
   SHA-1 signature, a validity period exceeding current CA/Browser Forum limits) — runbook covers
   remediation timeline and forced-rotation authority.
5. **Emergency revocation and rotation** — who has authority to declare an emergency, what the
   communication tree looks like, and how it hands off into the incident response process
   (Section 14.4).

**Escalation design**: runbooks should specify escalation paths as a function of *business impact*,
not just technical severity — a certificate expiring on an internal dev tool and a certificate
expiring on a customer-facing payment gateway are the same technical event (expiration) with
wildly different urgency, and a runbook that doesn't distinguish them either over-pages the team on
low-stakes events (alert fatigue, which erodes trust in the whole system) or under-reacts to
high-stakes ones.

### The operational maturity ladder

It's useful to describe PKI lifecycle operations as a maturity progression, because it gives you a
concrete answer when an interviewer asks "how would you improve this org's PKI operations":

1. **Ad hoc** — certificates requested and renewed manually, on a per-team basis, with no central
   visibility. Failure mode: routine expiration outages, no way to answer "how many certs do we
   have" with confidence.
2. **Centralized issuance, manual renewal tracking** — one CA, but renewal is still a human
   checking a spreadsheet or calendar reminder. Failure mode: the spreadsheet drifts from reality
   (Section 14.1), and renewal reliability is bounded by human diligence.
3. **Automated renewal, manual onboarding** — ACME/EST-based automation exists and works well for
   anything onboarded to it, but bringing a new service under automation is still a manual,
   often-skipped step. Failure mode: exactly the gap Chapter 4's Q8 model answer describes — the
   certificate that "fell through the cracks" was never in the automated fleet in the first place.
4. **Automated issuance, automated onboarding, continuous discovery** — new services are
   automatically enrolled as part of their deployment pipeline (e.g., a Kubernetes `Certificate`
   resource is part of the standard service scaffold, not an opt-in step), and discovery
   (Section 14.1) continuously finds and flags anything that isn't. Failure mode: shrinking, mostly
   limited to genuinely unmanageable populations (legacy hardware, air-gapped systems).
5. **Self-healing, policy-as-code** — the platform doesn't just detect drift (weak algorithms,
   policy violations, unowned certificates) but automatically remediates or blocks it at the point
   of issuance (an issuance request for a non-compliant key size or missing SAN is rejected before
   a human ever sees it), and SLOs (Section 14.3) are tracked and reported as a first-class service
   metric, not an afterthought.

Most real organizations sit at level 2 or 3 for the majority of their estate, with pockets of level
4–5 in their most modern (cloud-native, Chapter 8) infrastructure — naming that unevenness
explicitly, rather than claiming a uniform maturity level, is itself a credible signal in an
interview.

---

## 14.3 Assurance — Auditing, SIEM Integration, Metrics, and SLOs

### Why PKI needs its own SLO/SLA, distinct from general infrastructure SLOs

An internal issuing CA is a *service*, consumed by every other team that needs a certificate, and
like any service it needs explicit service-level objectives — not because it's fashionable SRE
vocabulary, but because without explicit SLOs, "the CA is slow" or "the CA is unreliable" become
subjective complaints with no way to prioritize engineering investment against them, and no way to
know whether an incident actually breached an agreed bar or is just someone's bad day.

### Concrete example SLOs for an internal issuing CA service

| SLO category | Example target | Why this specific number |
|---|---|---|
| **Issuance latency** | 99% of automated (ACME/EST) issuance requests complete in under 30 seconds; 95% of manual/RA-reviewed requests complete within 4 business hours | Automated issuance should be near-instant because nothing is waiting on a human; manual issuance has a human-review floor, but 4 hours (not "next business day") keeps it from becoming a deployment blocker |
| **CA/OCSP/CRL availability** | 99.95% monthly availability for the issuing CA's signing endpoint and its OCSP responder | Every downstream TLS handshake that does live revocation checking depends on OCSP availability (Chapter 4 Section 4.6) — an outage here doesn't just block new issuance, it can degrade validation for every existing certificate depending on client hard-fail/soft-fail configuration |
| **Renewal success rate** | 99.9% of certificates enrolled in automated renewal successfully renew without manual intervention, measured over a rolling 90 days | This is the single number that best predicts your expiration-incident rate — track success, not attempts, per Chapter 4 Section 4.7 |
| **Revocation propagation time** | A revocation request is reflected in the CA's OCSP responder within 15 minutes, and in the next published CRL within 1 hour | Revocation that takes days to propagate is functionally useless for incident response — this SLO should be tight enough to matter during an active compromise scenario |
| **Discovery latency (unknown-issuer detection)** | A certificate issued by an unauthorized/unknown CA for an owned domain is detected (via CT monitoring) within 24 hours of CT log inclusion | This is your shadow-issuance and misissuance detection SLO — 24 hours is achievable with near-real-time CT monitoring services and is fast enough to still be an early warning rather than a forensic finding |
| **Time to emergency mass revocation** | In a declared key-compromise incident, the ability to revoke and begin reissuing an affected certificate population within 1 hour of declaration | This is the SLO that Chapter 12's "root CA compromised" and "2 million certificates" scenarios are actually measuring against — it should be tested via game-day exercises (Section 14.4), not assumed |
| **Audit log completeness/integrity** | 100% of issuance, revocation, and administrative actions on the CA are logged to an append-only, tamper-evident store, with zero tolerance gaps (this one is a hard requirement, not a percentile) | Compliance regimes (Section 14.5) generally treat CA audit log gaps as a finding regardless of root cause — this SLO has no acceptable failure budget the way latency SLOs do |

**A note on SLA vs SLO in this context**: the SLO is the internal engineering target the PKI team
designs and operates against; the SLA is what gets formally promised to consuming teams (and,
where the CA issues certificates that end up in customer-facing products, potentially to external
customers or auditors). It's normal and healthy for the SLA to be slightly looser than the internal
SLO — e.g., promise 99.9% CA availability externally while operating internally against a 99.95%
target — so that normal operational variance doesn't constantly breach the externally-visible
commitment.

### Auditing and logging — what a CA audit trail actually needs to capture

At minimum, a defensible CA audit trail records, for every request:
- Requestor identity (service account, human identity, or automation pipeline identity — never
  just "system")
- The full CSR content (or a hash plus retained copy) as submitted
- The vetting/approval decision and by what method (automated domain validation, RA human approval,
  which specific approver)
- The issued certificate's serial number, fingerprint, full SAN list, validity period, and key
  algorithm
- Any subsequent lifecycle event against that certificate: renewal, revocation (with reason code),
  expiration
- Administrative actions on the CA itself: template changes, policy changes, key ceremony events
  (Chapter 11), access grants/revocations to CA administration

This log needs to be **append-only and tamper-evident** (write-once storage, cryptographic
chaining/hashing of log entries, or a dedicated audit-logging service outside the CA's own
administrative control) — because an attacker who has compromised a CA badly enough to misissue
certificates has every incentive to also edit the log describing what they did, and an audit trail
an attacker can edit is not an audit trail at all, just a diary.

### SIEM integration

CA and PKI infrastructure events should flow into the organization's SIEM as first-class security
telemetry, not sit in an isolated CA-specific log store nobody else queries. Concretely worth
forwarding and alerting on:
- Any certificate issuance for a SAN not matching an expected naming pattern or owned domain list.
- Any issuance using a template/profile with unusually broad EKU or KU (e.g., a request that
  somehow gets `CA:TRUE` — Chapter 4's misissuance trap — should be a page, not a log line).
- Administrative access to CA signing infrastructure or HSM (Chapter 11), especially outside
  planned change windows or key-ceremony schedules.
- A spike in issuance volume from a single requestor/automation identity (a classic signature of a
  compromised automation credential being used to mass-issue fraudulent certificates).
- Repeated failed vetting/validation attempts against the RA (potential probing of the issuance
  path for a weakness).
- Revocation requests, correlated against HR/identity-lifecycle events (a certificate revoked *for*
  a service that was just decommissioned is routine; a certificate revoked for a reason that
  doesn't match any known change is worth a closer look).

The general principle: **PKI infrastructure is a Tier-0 security asset** (compromising it lets an
attacker impersonate anything it can issue certificates for), and it should receive the same SIEM
correlation and alerting rigor as identity providers, domain controllers, and secrets managers —
not a lighter-touch treatment just because it's "just certificates."

---

## 14.4 Resilience — Incident Response, DR, Key Escrow, Backup/Recovery

### PKI-specific incident response

General incident response frameworks (detect, contain, eradicate, recover, learn) apply, but PKI
incidents have a few properties that make a generic IR playbook insufficient on its own:

- **The blast radius is trust-shaped, not just data-shaped.** A compromised database leaks data
  within its own boundary. A compromised CA lets an attacker mint *new, cryptographically valid*
  trusted identities for anything the CA is trusted to vouch for — the compromise doesn't stay
  contained to "things that already existed," it can manufacture new attack surface indefinitely
  until the CA is revoked or the compromise is otherwise closed.
- **Containment usually means revoking trust, which itself breaks things.** Unlike most incident
  containment (isolate a host, block an IP), containing a CA compromise typically means distrusting
  the CA or its intermediate — which simultaneously breaks every *legitimate* certificate that CA
  issued. This is a genuinely different risk calculus than most IR: you are deliberately causing a
  large, controlled outage to prevent an unbounded, uncontrolled one.
- **Recovery requires re-establishing trust, not just restoring service.** Restoring a compromised
  server from backup is straightforward. Restoring trust in a CA hierarchy after compromise requires
  a new root or intermediate, a re-issuance campaign across every affected certificate, and — the
  part most teams underestimate — getting every relying party to actually trust the new hierarchy,
  which (per Chapter 12's mass-rotation scenario) can take far longer than the technical reissuance
  itself.

**A PKI-specific IR runbook skeleton**:

1. **Detect and triage severity.** Distinguish "a single leaf certificate's private key is
   compromised" (contained, revoke and reissue that one certificate) from "an intermediate or root
   CA's signing key is compromised" (existential — every certificate that chains through it is now
   suspect) as early as possible, because the response scales completely differently.
2. **Declare and assemble.** PKI incidents of the root/intermediate-compromise class should trigger
   the same severity-1 organizational response as a major outage — legal, communications, and
   executive stakeholders included, not just the PKI engineering team, because customer-facing
   trust and regulatory notification obligations are frequently in scope.
3. **Contain**: revoke the compromised key/certificate at the CA level (not just stop using it),
   publish updated CRL/OCSP status immediately (this is exactly why the revocation-propagation SLO
   in Section 14.3 exists — you need it fast during precisely this moment), and if the compromise is
   at the intermediate/root level, begin the process of distrust (removing the root from trust
   stores, or letting it expire under close monitoring if immediate hard removal would cause more
   harm than the residual risk of leaving it briefly trusted while remediation completes).
4. **Eradicate**: determine and close the actual compromise vector (was it a key-ceremony failure,
   an HSM misconfiguration, a stolen admin credential, a software vulnerability in the CA software
   itself) — reissuing certificates from the same compromised infrastructure without closing the
   vector just resets the clock on the same incident recurring.
5. **Recover**: stand up new signing infrastructure if the compromise reached the CA's own keys,
   execute the mass-reissuance campaign (Chapter 12's playbook), and — critically — track relying
   party adoption of the new trust anchor as an explicit recovery metric, not just "we reissued
   everything," because reissuance without relying-party trust adoption is an incomplete recovery.
6. **Learn**: a full postmortem that treats the *detection gap* (how long between compromise and
   discovery) as equally important as the compromise itself — a CA compromise sitting undetected
   for weeks is a materially worse outcome than one caught in hours, and the postmortem should
   produce concrete monitoring/control changes, not just a narrative.

### Disaster recovery planning

DR for PKI has two largely independent failure domains that get conflated too often:

- **Availability DR** — the CA infrastructure itself goes down (data center failure, cloud region
  outage, software failure) with no compromise involved. Recovery objective: restore signing and
  OCSP/CRL service from backup/replica infrastructure within the availability SLO (Section 14.3).
  This is standard infrastructure DR — geographically redundant HSMs (Chapter 11), replicated CA
  databases, documented and *tested* failover procedures.
- **Integrity/trust DR** — covered above under incident response; the CA's *keys or issuance
  integrity* are compromised, not just its availability. Recovery here is not "restore from backup"
  (restoring a compromised key from backup restores the compromise) — it's "establish new trust
  and migrate away from the old."

A common and costly mistake is designing DR runbooks only for the availability case (which is the
easier, more familiar problem) and discovering during an actual root-compromise incident that no
one has ever rehearsed the integrity-DR path — which is exactly the scenario Chapter 12's "root CA
compromised" runbook exercise is built to force teams to confront before it's real.

### Key escrow — the policy trade-off, stated plainly

**Key escrow** means a trusted third party (or a designated internal custodian) retains a copy of a
private key, separate from its normal holder, specifically to enable recovery if the primary key
holder loses access. It is a genuinely contested design decision, and a Staff/Principal-level
answer should be able to argue both sides honestly rather than declaring escrow simply "good" or
"bad":

**Arguments for escrow**:
- **Business continuity for encryption keys specifically.** If a private key is used purely for
  *decryption* (e.g., an S/MIME encryption certificate, a data-at-rest encryption key), and that
  key is lost with no escrow, the *data* encrypted under it is permanently unrecoverable — this is
  a real, not hypothetical, business risk (an employee leaves and their encrypted mail archive
  becomes permanently inaccessible; a departed admin's key was the only copy of a data-encryption
  key).
- **Regulatory/legal discovery obligations** in some jurisdictions and industries require an
  organization to retain the ability to decrypt data it holds, for e-discovery, subpoena
  compliance, or internal investigation purposes — escrow is sometimes not optional.
- **Enterprise CA operations already implicitly escrow root/intermediate signing keys** by
  necessity — the entire chain-of-trust model requires that key to persist reliably across
  personnel and equipment changes, and Chapter 11's key ceremony discipline exists precisely to make
  that a controlled, auditable form of escrow rather than an ad hoc one.

**Arguments against escrow**:
- **It directly undermines non-repudiation.** If a key used for *signing* is escrowed, more than
  one party could have produced a given signature — which breaks the "only the private key holder
  could have signed this" guarantee that Chapter 1 identified as one of asymmetric cryptography's
  core benefits. This is why **signing keys are generally not appropriate candidates for escrow**,
  while **encryption/decryption keys often are** — a distinction worth stating explicitly, because
  conflating the two is a common design mistake.
- **It creates a new, concentrated high-value target.** Whatever system or custodian holds the
  escrowed keys becomes a single point of catastrophic compromise — defeating much of the
  distributed-trust benefit PKI was built to provide in the first place (Chapter 1's O(N²)→O(N)
  argument doesn't help you if the "O(N)" trust anchor is itself now duplicated into an escrow
  vault with its own, potentially weaker, access controls).
- **It raises a legitimate insider-trust and legal-liability question**: who has access to the
  escrow store, under what authorization process, logged how, and reviewable by whom — an escrow
  policy without strict multi-party authorization (dual control, similar in spirit to Chapter 11's
  key-ceremony M-of-N controls) for *retrieval*, not just storage, is a policy waiting to be abused
  or subpoenaed in ways the organization didn't intend.

**The practical resolution most mature organizations land on**: escrow encryption keys (with strict
dual-control retrieval and full audit logging of every access), and do **not** escrow signing keys
— instead, for signing-key continuity, rely on properly managed key ceremonies, HSM-backed
redundancy, and organizational succession planning for who holds ceremony authority, rather than a
literal duplicate copy of the signing key sitting in a vault somewhere.

### Backup and recovery procedures

- **CA database and configuration backups** (issuance records, templates, policy configuration)
  should be encrypted, geographically separated from the primary CA, and — this is the step most
  often skipped — **their restoration procedure should be tested on a schedule**, not assumed to
  work because a backup job reports success. A backup that has never been test-restored is a backup
  you don't actually have.
- **HSM-protected root/intermediate keys** are backed up according to the HSM vendor's own secure
  key-backup mechanism (typically an encrypted key blob split across multiple custodians under an
  M-of-N scheme — Chapter 11 covers this mechanism in full), never exported in the clear, and the
  backup/restore procedure is itself part of the key-ceremony discipline, executed under the same
  witnessed, recorded, dual-control conditions as the original key generation.
- **Recovery time objective (RTO) and recovery point objective (RPO) should be explicit numbers**
  for CA infrastructure, matched against the availability SLO from Section 14.3 — an RTO that's
  looser than what the SLO promises consuming teams is a contradiction that will surface publicly
  during exactly the wrong moment.

---

## 14.5 Compliance — Mapping Regulatory Frameworks to PKI Controls

Compliance frameworks don't invent new cryptographic requirements so much as they **codify specific
operational disciplines** — many of which overlap heavily with what Sections 14.1–14.4 already
described as good practice regardless of any auditor. The value of knowing the mapping explicitly
is that it lets you answer "why do we do X" with "because it's both good practice *and* a named
control in framework Y," which is exactly the kind of answer that signals real operational
experience rather than rote compliance-checklist memorization.

### PCI DSS

PCI DSS (Payment Card Industry Data Security Standard) is the most prescriptive of the frameworks
here specifically about **key management**, because cardholder data protection depends directly on
cryptographic key security. Requirement 3 (protect stored cardholder data) and Requirement 4
(protect data in transit) both reach directly into PKI operations:

- **Requirement 3.5/3.6 (key management)** mandates documented key-management procedures covering
  generation, distribution, storage, and destruction of cryptographic keys — this maps directly to
  formal key ceremonies (Chapter 11) for any CA involved in issuing certificates that protect
  cardholder data flows, and to the documented backup/recovery procedures in Section 14.4.
- **Split knowledge and dual control for manual key-management operations** is an explicit PCI DSS
  concept — no single individual should have access to a complete cryptographic key. This is the
  direct regulatory ancestor of the M-of-N custodian scheme in HSM key ceremonies (Chapter 11) —
  PCI DSS doesn't just recommend this, it requires it for cardholder-data-protecting keys.
- **Key rotation on a defined cryptoperiod**, with mandatory rotation if a key is suspected of
  compromise — this maps to a concrete, auditable rotation policy and cadence for any certificate
  or key touching the cardholder data environment (CDE), not an informal "we rotate when it's
  convenient" practice.
- **HSM implication**: PCI DSS strongly incentivizes (and for certain key types, effectively
  requires) HSM-backed key storage rather than software-only key management, because HSMs provide
  the auditable, tamper-resistant environment the standard's key-management requirements assume.

### SOC 2

SOC 2 doesn't prescribe specific cryptographic mechanisms the way PCI DSS does — it evaluates
whether your **stated controls actually operate effectively**, against the Trust Services Criteria
(security, availability, processing integrity, confidentiality, privacy). For PKI, this means:

- Your **audit logging practice (Section 14.3)** is directly what a SOC 2 auditor will sample
  against — they will ask to see evidence that issuance, revocation, and administrative actions on
  your CA are logged, retained, and reviewed, not just that logging is theoretically possible.
- Your **access control model for CA administration** (who can approve issuance, who can revoke,
  who has HSM/ceremony authority) needs to be documented, enforced, and demonstrably reviewed
  periodically — this maps to the ownership and access-review discipline from Section 14.2.
- **Availability commitments (your SLOs from Section 14.3)** become directly relevant under the
  Availability criterion if your CA service supports customer-facing systems — SOC 2 auditors will
  ask for evidence your organization tracks and meets its own stated availability targets.
- The critical SOC 2 mindset shift: it's not "do you have good crypto," it's "do you do what you
  say you do, consistently, with evidence" — which is why runbooks (Section 14.2) and audit trails
  matter as much to SOC 2 compliance as the underlying PKI architecture does.

### HIPAA

HIPAA's Security Rule doesn't mandate PKI specifically, but its requirements for protecting
electronic Protected Health Information (ePHI) in transit and at rest push implementations toward
PKI-backed controls as the practical path to compliance:

- **Transmission security (§164.312(e))** requires technical measures to guard against unauthorized
  access to ePHI transmitted over networks — TLS with proper certificate validation is the standard
  implementation, which means Chapter 4's revocation and validation discipline (soft-fail risk,
  chain validation) is directly compliance-relevant, not just a theoretical security nicety.
- **Device and media controls**, combined with HIPAA's general expectation of appropriate technical
  safeguards, is where healthcare's characteristic device-identity problem (Chapter 1's healthcare
  scenario — long device lifespans, embedded medical devices, minimal crypto-agility) collides with
  compliance: a device that can never receive a new root or algorithm because it has no update path
  is a standing compliance risk that has to be explicitly risk-assessed and documented, since it
  can't simply be "fixed" the way a server certificate can.
- **Audit controls (§164.312(b))** require the ability to record and examine activity in systems
  that contain or use ePHI — for PKI infrastructure protecting ePHI transmission, this again maps
  directly to Section 14.3's audit-trail and SIEM-integration requirements.
- HIPAA is notably *outcome-focused rather than mechanism-prescriptive* (it doesn't say "use
  RSA-2048" or "use OCSP"), which means the compliance argument has to be made affirmatively: you
  document why your PKI design (algorithm choices, validation behavior, key management) constitutes
  a "reasonable and appropriate" safeguard, rather than pointing to a checklist item.

### FedRAMP

FedRAMP governs cloud services used by U.S. federal agencies and layers NIST 800-53 controls onto
cloud PKI operations, generally the strictest of the frameworks discussed here regarding
algorithm/parameter specifics:

- **FIPS 140-2/140-3 validation is generally mandatory** for cryptographic modules (including HSMs)
  used in FedRAMP-authorized systems — this directly constrains HSM vendor/model selection (Chapter
  11) to specifically validated hardware, not just "an HSM," and validated *operating mode*
  (FIPS mode must actually be enabled and enforced, not merely available).
- **NIST SP 800-57**-aligned key length and algorithm requirements are enforced more strictly and
  with less flexibility than in commercial contexts — legacy algorithm support (short RSA keys,
  SHA-1, weak curve choices) that might be tolerated elsewhere for compatibility reasons is
  frequently a hard blocker for FedRAMP authorization.
- **Continuous monitoring (ConMon)** requirements mean the visibility and metrics work from Section
  14.1 and 14.3 isn't a one-time audit artifact — it has to be an ongoing, reportable program with
  defined cadences (monthly/quarterly deliverables to the authorizing agency), which pushes
  organizations toward exactly the "continuous discovery" maturity level described in Section 14.2's
  maturity ladder, as a compliance necessity rather than a best-practice aspiration.
- **Supply chain and personnel vetting requirements** extend into who can operate CA/HSM
  infrastructure — U.S. person requirements and background-check obligations for personnel with
  administrative access to cryptographic infrastructure are a FedRAMP-specific constraint that
  doesn't appear in the other frameworks covered here.

### ISO 27001

ISO 27001 is a management-system standard — it certifies that an organization has a functioning
Information Security Management System (ISMS), evaluated against Annex A controls, rather than
prescribing specific cryptographic parameters:

- **A.8.24 (use of cryptography)** requires a documented cryptography policy covering when and how
  cryptographic controls (including PKI) are used, key management practices, and algorithm/key
  length standards — this is the direct organizational-policy anchor for everything Chapter 4 and
  this chapter describe operationally; ISO 27001 wants to see it written down, approved, and
  followed, with evidence.
- **Risk assessment methodology** underlies the whole standard — for PKI, this means your choices
  (validity periods, HSM usage, escrow policy, DR posture) need to trace back to a documented risk
  assessment, not just "this is how we've always done it." An assessor will ask *why* a given
  control exists, and "because our risk assessment identified X" is the expected answer shape.
- **Supplier/third-party management controls** apply directly to public CA relationships and any
  outsourced PKI-as-a-service arrangement — your organization's ISO 27001 scope extends to
  demonstrating oversight of a third-party CA's practices if you rely on one for anything in scope.
- ISO 27001's strength relative to the others here is **breadth and management-system rigor**
  rather than cryptographic specificity — it's the framework most likely to ask "is this
  *documented, approved, and reviewed on a cadence*" rather than "is this AES-256."

### NIST guidance (SP 800-57, SP 800-32, and related)

NIST publications aren't a certification regime like the others — they're the **technical reference
baseline** that many of the above frameworks point to or incorporate by reference (FedRAMP most
directly, but PCI DSS, HIPAA guidance, and ISO 27001 risk assessments all frequently cite NIST
recommendations as the objective technical standard for "is this cryptography adequate").

- **SP 800-57** (key management recommendations) is the source for cryptoperiod guidance (how long
  a given key type should remain in use before rotation), key-length-to-security-strength mapping,
  and algorithm transition guidance — this is the document underlying most organizations' internal
  "minimum key size" and "approved algorithm" policy tables.
- **SP 800-32** provides the foundational PKI conceptual framework the U.S. government uses, and is
  a common reference point for organizations building an internal PKI policy document from scratch.
- NIST's ongoing **post-quantum cryptography standardization** (Chapter 17) is itself becoming a
  compliance input — expect FedRAMP and federal-adjacent requirements in particular to begin
  mandating PQC-readiness timelines as NIST's PQC guidance matures from "recommended" to "required."
- **The practical use of NIST guidance in an interview or design review**: cite it as the technical
  justification *underneath* whichever compliance framework is actually driving the requirement —
  "PCI DSS requires strong cryptography; NIST SP 800-57 is what we use to define what 'strong'
  means in years and bits" is a precise, defensible answer.

### Compliance-to-control mapping table

| Framework | Primary PKI-relevant requirement | Concrete control it drives |
|---|---|---|
| **PCI DSS** | Req 3/4 — key management, dual control, split knowledge, defined cryptoperiods | HSM-backed key storage for CDE-touching keys; M-of-N ceremony custodianship; documented rotation cadence with compromise-triggered emergency rotation |
| **SOC 2** | Trust Services Criteria — security, availability, evidenced operating effectiveness | Audit logging of every issuance/revocation/admin action (Section 14.3); documented and reviewed access control for CA administration; tracked and reported SLOs |
| **HIPAA** | Security Rule — transmission security, audit controls, "reasonable and appropriate" safeguards | TLS with enforced certificate validation for all ePHI transmission; documented risk assessment for long-lived/non-agile medical devices; audit trail retention for ePHI-adjacent PKI infrastructure |
| **FedRAMP** | NIST 800-53 control baseline — FIPS validation, continuous monitoring, personnel vetting | FIPS 140-2/140-3 validated HSMs operated in FIPS mode; continuous (not point-in-time) discovery and monitoring program; vetted/cleared personnel for CA/HSM administrative access |
| **ISO 27001** | Annex A.8.24 — documented cryptography policy, risk-driven controls | Written, approved cryptography and key-management policy; risk assessment tracing every major PKI design decision (validity periods, escrow policy, DR posture); documented third-party CA oversight |
| **NIST SP 800-57 / 800-32** | Technical baseline for key strength, cryptoperiods, algorithm selection | Minimum key-size and approved-algorithm tables referenced by internal policy; cryptoperiod-driven rotation schedules; PQC transition planning inputs (Chapter 17) |

**The synthesis to carry into an interview**: every framework above is pointing at the *same*
underlying operational disciplines — key management rigor, audit evidence, access control,
continuous (not point-in-time) monitoring, and documented risk-based decisions — through a slightly
different lens and vocabulary. An organization that builds Sections 14.1–14.4 well, as genuine
operational practice rather than a compliance-driven checkbox exercise, finds that most of Section
14.5's requirements are already satisfied as a byproduct; an organization that builds compliance
controls *only* to pass an audit, without the underlying operational discipline, tends to fail the
very next audit cycle when the control has silently decayed (exactly the inventory-drift problem
from Section 14.1, generalized to every other control in this chapter).

---

## Interview Questions

### Q1 (Junior/Senior boundary): "How would you find out how many TLS certificates your company actually has in production?"

**What the interviewer is testing**: whether you understand that a single source of truth doesn't
exist and needs to be actively built, not just "check the CA."

**Model answer**: "I wouldn't trust a single source, because no single source is complete. I'd
start with an export from our internal CA's issuance database as a baseline, but I'd assume it's
incomplete by design, since certificates get created outside the managed issuance path all the
time — self-signed certs someone stood up for a dev environment that got promoted, vendor-default
certs on network appliances nobody replaced, or certificates from a public CA account a team paid
for directly. So I'd layer in active network scanning across our known IP ranges and cloud VPCs to
find anything actually listening with TLS, and I'd set up Certificate Transparency log monitoring
for our domains, which catches anything publicly trusted that was issued by any CA, including ones
we never approved. I'd reconcile all of that into one inventory keyed by certificate fingerprint,
and specifically flag anything that shows up in scanning or CT but not in our own CA's records,
because that gap is exactly where shadow IT and potential misissuance live. The honest answer to
'how many certificates do we have' is always a number with an uncertainty range until you've built
that reconciliation — a spreadsheet number is a false precision."

### Q2 (Senior): "What SLOs would you set for an internal issuing CA service, and why?"

**What the interviewer is testing**: whether you think about PKI as an operated service with
measurable commitments, not just infrastructure that either works or doesn't.

**Model answer**: "I'd set a handful of SLOs that map to the ways the service actually fails in
practice, not a generic uptime number. First, issuance latency — something like 99% of automated
ACME/EST requests completing in under 30 seconds, because that's fast enough not to become a
deployment bottleneck, with a separate, looser SLO for anything requiring human RA review. Second,
CA and OCSP/CRL availability — I'd target something like 99.95% monthly, because OCSP availability
in particular affects every live TLS handshake doing revocation checking, not just new issuance.
Third, and probably the most operationally important one, renewal success rate — 99.9% of
certificates enrolled in automation actually renewing without manual intervention over a rolling
window, because that number is the best predictor of expiration-related outages, which are by far
the most common real-world PKI incident. Fourth, revocation propagation time — how fast a
revocation actually shows up in OCSP and the next CRL, because during an active compromise that
number determines how long a bad certificate stays usable. And finally, I'd set a specific SLO
around emergency mass-revocation capability — being able to revoke and begin reissuing an affected
population within an hour of declaring an incident — and I'd actually test that one with game-day
exercises, because it's the SLO most likely to be aspirational rather than real if it's never been
rehearsed."

### Q3 (Senior): "How do you build certificate discovery for infrastructure you don't fully control — shadow IT, or an acquired subsidiary's environment?"

**What the interviewer is testing**: whether you can reason about visibility under adversarial or
politically-difficult conditions, not just in a green-field environment you already own.

**Model answer**: "The core problem is the same as normal discovery, just with worse starting
visibility and less authority to mandate cooperation, so I lean harder on the discovery methods
that don't require the other side's participation. Certificate Transparency monitoring is the
strongest one here — if the subsidiary or shadow-IT team is using publicly trusted certificates for
anything under domains we own or that resolve to our infrastructure, CT logs surface it regardless
of whether they told us. Active network scanning across any IP ranges we can identify as belonging
to the acquired entity is the second leg — even without cooperation, I can find what's actually
listening. For an acquisition specifically, I'd also push during integration due diligence to get
direct access to their CA infrastructure and issuance records if they run their own internal CA,
because that's the fastest way to close the gap, and I'd treat 'we don't know what CA hierarchy
they're running' as a real finding to escalate, not something to quietly work around, because
Chapter 7's hybrid-PKI trust-boundary problems get much worse if you don't know what you're
inheriting. For shadow IT specifically within our own organization, beyond the technical discovery,
I'd also address the root cause — usually shadow IT exists because the sanctioned issuance path was
too slow or too restrictive for a team's actual need, so part of the fix is making self-service,
policy-compliant issuance fast enough that going around it stops being the path of least
resistance."

### Q4 (Senior/Staff boundary): "Walk through mapping PCI DSS key-management requirements to your HSM and CA operations."

**What the interviewer is testing**: whether you can translate a compliance requirement into a
concrete technical and operational control, rather than treating compliance as a separate paperwork
exercise from actual PKI design.

**Model answer**: "PCI DSS Requirement 3 and 4 are the relevant ones — protecting stored cardholder
data and data in transit — and the key-management language in there maps almost one-to-one onto
things I'd want to do anyway for a well-run CA, which makes the mapping straightforward. The
requirement for documented key-generation, distribution, storage, and destruction procedures maps
directly to running formal key ceremonies for any CA that issues certificates protecting
cardholder-data flows — witnessed, scripted, recorded ceremonies rather than an engineer generating
a key on a laptop. The split-knowledge and dual-control requirement — no single person holding a
complete key — maps directly to an M-of-N custodian scheme for the HSM's key backup and recovery
material, so no individual custodian can reconstruct the key alone. The defined-cryptoperiod
requirement maps to an explicit, documented rotation cadence for any key or certificate touching
the cardholder data environment, plus a mandatory emergency-rotation trigger if compromise is even
suspected, not just confirmed. And PCI DSS's expectations around strong cryptography and secure key
storage push us toward FIPS-validated HSMs rather than software-only key management for anything in
scope, because that's the auditable, tamper-resistant environment the standard is implicitly
assuming when it talks about 'secure key storage.' The way I'd actually present this to an auditor
is evidence-first: here's the key ceremony record, here's the custodian list and their
authorization, here's the rotation schedule and proof it's been followed, here's the HSM's FIPS
validation certificate — because PCI DSS assessors want to see the control operating, not just
described."

### Q5 (Staff): "Your CA's audit logs show a spike in issuance volume from one automation service account over the last hour. How do you investigate, and what do you do while investigating?"

**What the interviewer is testing**: incident triage instinct — do you contain first and
investigate in parallel, or investigate first and risk letting active misuse continue.

**Model answer**: "I wouldn't wait for a full investigation before containing, because an issuance
spike from a single automation identity is a classic signature of a compromised credential being
used to mass-issue certificates, and every minute of delay is more fraudulent certificates in the
wild. First move is to check whether the spike correlates with a known, legitimate event — a
planned mass rotation, a new service onboarding a large certificate batch — because if it's
explained, I'm done in five minutes. If it's not explained, I'd suspend or rate-limit that
automation identity's issuance privileges immediately, which stops the bleeding without necessarily
declaring a full incident yet, since a false positive here is much cheaper than letting a real
compromise continue. In parallel, I'd pull the actual issued certificates from that spike — what
SANs, what templates, what EKUs — because that tells me the blast radius and intent; certificates
for domains or services that identity has no legitimate reason to touch is a strong compromise
signal, versus certificates that at least plausibly match its normal scope, which points more
toward a benign bug or misconfiguration in the calling automation. If it looks like genuine
compromise, this escalates into the full PKI incident response process — revoke the issued
certificates, rotate the automation credential itself, and figure out how it was obtained. Either
way, I'd treat 'why didn't we alert on this sooner, before a human happened to notice the spike' as
its own finding, because a well-instrumented SIEM integration should have paged automatically on an
issuance-volume anomaly rather than relying on someone reviewing a dashboard."

### Q6 (Staff): "Should signing keys ever be escrowed? Walk through the trade-off."

**What the interviewer is testing**: whether you understand the specific interaction between escrow
and non-repudiation, not just a generic "escrow is risky" answer.

**Model answer**: "Generally, no — and the reason is specific, not just a vague risk-aversion
instinct. Escrow means a second copy of a private key exists somewhere outside its normal holder.
For a signing key, that directly breaks non-repudiation, because the whole value of a signature is
that only the private key holder could have produced it — if a second party had a copy, you can no
longer prove which of them actually signed a given document or transaction, and that guarantee is
often the entire reason the signing key exists in a high-assurance context in the first place, like
a code-signing key or a transaction-authorization key in banking. Encryption keys are a completely
different case — if a decryption key is lost with no escrow, the data encrypted under it becomes
permanently unrecoverable, which is a real business-continuity risk and sometimes a legal
discovery obligation, so escrowing encryption keys, with strict dual-control retrieval and full
audit logging, is often the right call. The mistake I'd push back on is treating 'key escrow' as
one policy applied uniformly — the right answer depends entirely on whether the key's job is to
sign or to decrypt, and conflating those two is how organizations end up either losing data
permanently that they legally needed to keep, or undermining non-repudiation guarantees they were
relying on for a signing use case."

### Q7 (Principal): "A ransomware-adjacent incident has your team debating whether to revoke your intermediate CA immediately or wait 6 hours to prepare a coordinated communication and reissuance plan. How do you decide?"

**What the interviewer is testing**: whether you can reason about the trade-off between immediate
containment and coordinated recovery under genuine uncertainty, rather than reciting "always
contain immediately" as a rule with no judgment attached.

**Model answer**: "This is a real trade-off, not a case where one answer is obviously correct, and
I'd want to be explicit about that rather than pretending there's a clean rule. Revoking
immediately minimizes the window an attacker has to abuse the compromised intermediate — if they
can mint arbitrary trusted-looking certificates, every hour of delay is more potential fraudulent
issuance. But revoking without a coordinated reissuance plan can cause a self-inflicted outage as
bad as or worse than the compromise itself, because every legitimate certificate under that
intermediate stops validating for any relying party checking revocation properly, and if I haven't
lined up the reissuance and relying-party trust-adoption plan, I've traded an uncertain, contained
attacker risk for a certain, fleet-wide outage. My actual decision process: first, assess whether
there's evidence of active exploitation right now versus a suspected-but-unconfirmed compromise —
if I have concrete evidence of an attacker actively issuing fraudulent certificates, I revoke
immediately and accept the outage, because active abuse trumps outage risk every time. If it's
suspected but not yet confirmed active, I'd use the 6 hours, but not passively — I'd spend it
doing the two things that make immediate revocation safer later: confirming the compromise scope
and pre-staging the new intermediate and reissuance automation so that when I do revoke, the
recovery starts immediately rather than starting the reissuance planning only after the outage has
already begun. The failure mode I'd be most worried about as a Principal here isn't picking the
wrong number of hours — it's not having a rehearsed, pre-built reissuance pipeline ready to go
before this incident happened, which is exactly why game-day exercises for this scenario need to
happen before it's real."

### Q8 (Principal): "How do you decide whether an organization's PKI operations are 'compliant' versus 'actually secure'? Are those the same thing?"

**What the interviewer is testing**: whether you can articulate the gap between passing an audit
and having a genuinely resilient program — a distinction that separates architects who've actually
run PKI at scale from those who've only studied the frameworks.

**Model answer**: "They're related but not the same thing, and conflating them is a common and
costly mistake. Compliance frameworks — PCI DSS, SOC 2, HIPAA, FedRAMP, ISO 27001 — are largely
codifying the same underlying operational disciplines: documented key management, audit logging,
access control, continuous monitoring, risk-based decisions. If you build those disciplines as
genuine operational practice — the kind of visibility, lifecycle ops, and assurance work that
should exist regardless of any auditor — compliance tends to fall out as a byproduct, because
you're already doing the thing the framework is checking for. The failure mode is building controls
*only* to pass a specific audit cycle, without the underlying discipline: you can absolutely pass a
point-in-time SOC 2 audit with an inventory that's accurate on audit day and badly decayed three
months later, or pass a PCI assessment with a key ceremony that was executed correctly once but
whose custodianship has since informally drifted because nobody re-attested it. That gap — a
control that's compliant on the day it's checked but not operationally alive the rest of the year —
is where real incidents happen, and it's exactly why continuous discovery and periodic attestation
matter more than the point-in-time audit artifact itself. So my honest answer is: compliance is a
useful, externally-verified floor, and treating it as the ceiling is the mistake. I'd design the
operational program first, for real resilience, and let compliance evidence be a natural export of
that program rather than the other way around — an organization that only ever asks 'what does the
auditor require' tends to end up with security theater that happens to also be audit-passing, which
is a much worse position than it looks from the outside."

---

## Hands-on Exercise

**Design a certificate inventory and discovery pipeline, with concrete alerting thresholds.**

Sketch out the following as if you were presenting it in a design review:

### 1. Pipeline architecture

```
                    ┌─────────────────────────┐
                    │   Internal CA(s) export   │
                    │  (issuance DB / API pull)  │──────┐
                    └─────────────────────────┘      │
                                                        │
                    ┌─────────────────────────┐      │
                    │  Active network scanner   │      │
                    │ (internal ranges, cloud    │──────┤
                    │  VPCs, scheduled sweeps)   │      │
                    └─────────────────────────┘      │
                                                        ├──▶  Reconciliation
                    ┌─────────────────────────┐      │        engine
                    │  CT log monitor           │      │   (fingerprint +
                    │ (owned domains + fuzzy     │──────┤    SAN + issuer
                    │  brand/domain matching)    │      │    matching)
                    └─────────────────────────┘      │        │
                                                        │        ▼
                    ┌─────────────────────────┐      │   ┌──────────────┐
                    │ Cloud provider cert APIs   │──────┘   │  Unified      │
                    │ (ACM, Key Vault, GCP CM,    │          │  Inventory   │
                    │  Vault PKI secrets engine)  │          │  (fingerprint │
                    └─────────────────────────┘             │  keyed)      │
                                                              └──────┬───────┘
                    ┌─────────────────────────┐                    │
                    │ Service catalog self-       │◀───ownership────┘
                    │ registration (owner, tier)  │
                    └─────────────────────────┘                    │
                                                                      ▼
                                                          ┌────────────────────┐
                                                          │  Alerting / SIEM    │
                                                          │  (thresholds below) │
                                                          └────────────────────┘
```

### 2. Reconciliation logic (sketch)

- Key every discovered certificate by **SHA-256 fingerprint** as the primary join key.
- Secondary matching by **SAN set + issuer + serial number** for cases where fingerprint alone
  doesn't dedupe cleanly (e.g., a re-issued cert with the same SAN but a new serial).
- Tag each fingerprint with **every source that found it** (internal CA, scanner, CT, cloud API,
  self-registration) — a certificate found by only one source is lower-confidence than one
  corroborated across two or more.
- Any certificate found by scanning or CT but **absent from the internal CA export** is tagged
  `unknown-issuer` and routed to the alerting engine, not silently added to inventory.

### 3. Alerting thresholds

| Condition | Threshold | Severity | Action |
|---|---|---|---|
| **Approaching expiry, renewal automation confirmed on track** | 30 days remaining | Informational | Logged, no page |
| **Approaching expiry, no confirmed successful renewal yet** | 14 days remaining | Warning | Notify owning team via ticket + Slack |
| **Approaching expiry, no confirmed renewal, high-tier service** | 72 hours remaining | Page | Page owning team on-call + PKI platform on-call |
| **Certificate expired** | 0 hours (any tier) | Critical page | Immediate escalation, treated as a live incident, not a ticket |
| **Unexpected/unauthorized issuer detected for owned domain (via CT)** | Any occurrence | High — investigate within 4 hours | Route to PKI security on-call; triage as shadow IT vs. misissuance vs. compromise |
| **Weak algorithm/key found** (RSA < 2048, SHA-1 signature, ECDSA on a deprecated curve) | Any occurrence in production scope | High | Ticket with a forced-remediation deadline (e.g., 30 days), escalating to a block-new-deployment gate if missed |
| **Validity period exceeds current policy maximum** (e.g., a public cert issued for longer than CA/Browser Forum limits, or an internal cert exceeding your own policy ceiling) | Any occurrence | Medium | Flag for reissuance under policy-compliant parameters at next rotation window, immediate if the excess is large |
| **Certificate with no identified owner in service catalog** | Any occurrence, reviewed weekly | Medium | Assigned to PKI platform team as default owner; tracked as a backlog item, not ignored |
| **Issuance volume spike from a single requestor/automation identity** | > 3x that identity's trailing 7-day average in a 1-hour window | High | SIEM-correlated alert to PKI security on-call; consider automatic issuance suspension pending review |
| **Inventory coverage ratio drops** (fewer certificates corroborated by 2+ sources than the trailing baseline) | > 10% drop week-over-week | Medium | Investigate whether a discovery source (scanner, CT feed, cloud API integration) has silently failed |

### 4. What this exercise should demonstrate in a real design review

- Discovery is **multi-source by design**, not a single feed with alerting bolted on.
- Thresholds are **tiered by business impact**, not a flat "expired = page" rule, to avoid both
  alert fatigue and under-reaction.
- The pipeline treats **absence of corroboration** (a cert seen by only one source, or a source
  that suddenly stops reporting) as its own signal, not just presence of a problem certificate.
- Ownership is a **first-class, enforced field**, with an explicit default-owner fallback, so
  nothing is silently orphaned.
- The design explicitly closes the loop back to Chapter 4's expiration/renewal-failure model and
  Chapter 12's mass-rotation scenarios — this pipeline is the sensor network that makes those
  processes possible to trigger in time rather than after the fact.

---

## Summary

- Certificate visibility can never rely on a single source of truth — internal CA records, active
  network scanning, Certificate Transparency monitoring, cloud provider APIs, and self-registration
  each cover a different blind spot, and the gaps between them are exactly where shadow IT,
  misissuance, and unmanaged risk live.
- Lifecycle operations discipline (explicit ownership tied to the workload not the requester,
  written and tested runbooks, tiered escalation by business impact) is what makes Chapter 4's
  automation actually reliable at scale — automation handles the common case, discipline handles
  everything else.
- An internal issuing CA is a service and needs explicit SLOs — issuance latency, CA/OCSP
  availability, renewal success rate, revocation propagation time, discovery latency, and
  emergency mass-revocation capability are the concrete metrics that matter, not a generic uptime
  number.
- PKI infrastructure is a Tier-0 security asset and its audit trail must be append-only,
  tamper-evident, and integrated into SIEM with the same rigor as identity providers and secrets
  managers.
- PKI incidents differ from generic IR because containment (revoking a CA) often means
  deliberately causing a large controlled outage to prevent an unbounded uncontrolled one, and
  recovery requires re-establishing relying-party trust, not just restoring service.
- Key escrow is a genuine trade-off, not a flat good-or-bad policy: encryption keys are reasonable
  escrow candidates with strict dual control; signing keys generally should not be escrowed because
  it directly undermines non-repudiation.
- PCI DSS, SOC 2, HIPAA, FedRAMP, ISO 27001, and NIST guidance all converge on the same underlying
  operational disciplines — key management rigor, audit evidence, access control, continuous
  monitoring, documented risk-based decisions — through different vocabularies and enforcement
  mechanisms; building the operational discipline first makes compliance a byproduct rather than a
  separate, decaying checkbox exercise.
- The organizations that survive real PKI incidents well are the ones that rehearsed the resilience
  path (game days, tested DR, tested backup restoration) before the incident, not the ones building
  the response for the first time under pressure.

**Next**: [Chapter 15 — Interview Masterclass](../part13-interview-masterclass/15-interview-masterclass.md)
pulls every concept from Parts 1–12 together into a structured, level-by-level interview
preparation pass — 250+ questions spanning Junior through Principal, organized the way an actual
interview loop is structured rather than by book chapter.
