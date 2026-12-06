# Chapter 13 — Threat Modeling PKI Systems

> Status: ✅ Full content.
>
> Every prior chapter built a piece of PKI and, in passing, named the attack surface that piece
> creates (Chapter 1, Section 1.11 planted this seed deliberately). This chapter does the job
> properly: a systematic STRIDE walkthrough of every PKI component, attack trees for the two
> attacks that matter most (root key compromise, mis-issuance), five real-world case studies
> distilled into architectural lessons, and a risk register you could genuinely bring into a
> design review. The Staff/Principal signal in this chapter isn't reciting STRIDE's six letters —
> it's mapping each letter to a *specific PKI component* and naming the control that already
> exists, or doesn't.

---

## 13.1 Why Threat Model PKI Specifically

PKI is unusual among security controls: it *is* the trust anchor other controls depend on, which
means a flaw in PKI doesn't just weaken one system — it silently invalidates every downstream
assumption built on "this certificate chain validated successfully." A misconfigured firewall rule
fails closed or fails open in a bounded, local way. A compromised CA fails **globally and
silently** — every relying party that trusts that CA accepts fraudulent identities as genuine,
with no local signal that anything is wrong. That asymmetry (huge blast radius, no built-in
detection) is exactly why PKI threat modeling deserves its own dedicated discipline rather than
being folded into generic infrastructure threat modeling.

---

## 13.2 STRIDE Applied to PKI Components

STRIDE — Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of
Privilege — was designed for generic software systems. Applying it well to PKI means resisting the
urge to write generic answers ("tampering: attacker modifies data in transit") and instead naming
the PKI-specific mechanism.

| STRIDE Category | Root/Issuing CA | RA | Repository (CRL/OCSP) | HSM | End-Entity Cert | TLS Handshake |
|---|---|---|---|---|---|---|
| **Spoofing** | Rogue CA cross-signs or a fraudulent intermediate is issued, impersonating the legitimate hierarchy | Attacker impersonates a legitimate requester to a real RA (identity-vetting bypass) | Attacker stands up a lookalike OCSP responder / poisons DNS for the CRL distribution point | Attacker spoofs HSM API responses to a compromised host application | Attacker obtains a cert for a domain they don't control (domain validation bypass) | Attacker presents a valid-but-wrong cert (name confusion, wildcard misuse) during handshake |
| **Tampering** | CA software or signing policy modified to bypass issuance checks (supply chain) | RA vetting workflow tampered to auto-approve requests | CRL/OCSP response tampered in transit or at rest to hide a revocation | Firmware/config tampering on the HSM itself | CSR fields modified between submission and signing (SAN injection) | Downgrade of negotiated cipher suite/TLS version mid-handshake |
| **Repudiation** | CA issuance logs deleted or not signed, so a fraudulent issuance can't be forensically attributed | RA approver denies having approved a malicious request; no audit trail ties action to operator | No signed audit trail of who queried/altered revocation status | HSM operator denies performing a signing operation; audit log gaps | Certificate holder denies using the private key for a signed transaction | No record of exactly which cert/cipher was negotiated for a session |
| **Information Disclosure** | Root/intermediate private key material or key ceremony details leak | RA leaks applicant PII/vetting documents | CRL/OCSP responses leak which specific certs are being checked (privacy leak — OCSP query correlates to relying party's traffic) | HSM key material extracted via side-channel or firmware exploit | Cert reveals internal hostnames/org structure via SANs (info leak, common in internal PKI) | Session metadata (SNI in cleartext) leaks the destination even with encryption |
| **Denial of Service** | CA issuance pipeline flooded, blocking legitimate cert renewal (expiry-driven outage) | RA vetting queue flooded, delaying legitimate approvals | CRL/OCSP responder overwhelmed, causing relying parties to soft-fail (or hard-fail and break) | HSM throughput exhausted, blocking signing operations fleet-wide | Certificate allowed to expire unnoticed (self-inflicted DoS, most common PKI outage cause in practice) | OCSP stapling absent + responder down = handshake failures across the fleet |
| **Elevation of Privilege** | Attacker escalates from "requester" to "CA signing authority" via a software bug or logic flaw | RA operator escalates own privilege to auto-issue without second approval (single-operator bypass) | Attacker gains write access to CRL, marking arbitrary certs as revoked (or *not* revoked) to sabotage or protect | Attacker with limited HSM API access escalates to unrestricted signing (missing quorum/ACL enforcement) | Cert issued with unintended EKU (e.g., codeSigning granted to a TLS-only requester) enables privilege elevation downstream | Client cert with narrow intended scope is accepted for a broader-privileged endpoint (authorization conflated with authentication — Chapter 1, Section 1.3) |

**Reading this table as an interviewer would**: notice that almost every "Elevation of Privilege"
cell and half the "Spoofing" cells reduce to the same root cause across components — **insufficient
separation between "can request" and "can approve/issue."** That recurring pattern is the single
most valuable takeaway from doing this exercise properly, and it's exactly what the RA-collusion
defense-in-depth question (Section 13.12, Q3) is testing for.

---

## 13.3 Attack Tree — Root CA Private Key Compromise

Attack trees make the AND/OR logic of a compound attack explicit — useful because "compromise the
root key" sounds monolithic but is actually a set of alternative (OR) paths, several of which
require multiple simultaneous (AND) conditions.

```
GOAL: Attacker obtains usable root CA private key material
│
├── (OR) 1. Direct extraction from HSM
│     ├── (AND) 1.1 Physical access to HSM device
│     │     AND 1.2 Bypass tamper-evidence / tamper-response
│     │     AND 1.3 Defeat key-wrapping / non-extractability guarantees (firmware exploit)
│     └── (AND) 1.4 Supply-chain compromised HSM firmware
│           AND 1.5 Firmware backdoor survives vendor attestation/FIPS validation gaps
│
├── (OR) 2. Ceremony-time compromise
│     ├── (AND) 2.1 Insider present at key-generation ceremony
│     │     AND 2.2 Colludes with >= quorum threshold of other participants (defeats M-of-N control)
│     └── (AND) 2.3 Compromised ceremony hardware/software
│           AND 2.4 Undetected by witnesses/auditors present at ceremony
│
├── (OR) 3. Key material exfiltrated from backup/escrow
│     ├── (AND) 3.1 Backup media (smartcards/shares) location known/accessible
│     │     AND 3.2 Sufficient shares (M-of-N) obtained or coerced
│     └── (AND) 3.3 Offsite/disaster-recovery copy has weaker physical or logical controls than primary
│
├── (OR) 4. Software/logical compromise of signing operator host
│     ├── (AND) 4.1 Malware on air-gapped signing system (requires physical media/USB vector)
│     │     AND 4.2 Bridges air-gap undetected (e.g., malicious update media)
│     └── (AND) 4.3 Network-connected issuing CA (root normally offline — this path implies a
│           design flaw: root should never be reachable this way)
│
├── (OR) 5. Coercion / insider threat
│     └── (AND) 5.1 Sufficient number of quorum-holding personnel coerced or bribed simultaneously
│           AND 5.2 No independent detection (dual control logging, out-of-band verification) triggers
│
└── (OR) 6. Cryptographic break
      └── (AND) 6.1 Underlying algorithm (RSA/ECDSA) broken (classical or quantum)
            AND 6.2 Break achieved before migration to PQC-safe algorithms completes (Chapter 17)
```

**Defensive reading**: notice every branch that reaches "compromise" requires an AND of at least
two independent failures except branch 4.3 — which is precisely why keeping the root CA **offline,
air-gapped, and used only during scheduled signing ceremonies** (Chapter 11) collapses the
highest-probability branch (4) down to something requiring physical air-gap bridging (4.1+4.2),
converting a network-exploitable path into a much harder physical/supply-chain one. This is the
architectural payoff of the offline-root design pattern, made visible by drawing the tree.

---

## 13.4 Attack Tree — Mis-Issuance of a Fraudulent Certificate for a High-Value Domain

```
GOAL: Attacker obtains a validly-signed certificate for example-bank.com they don't control
│
├── (OR) 1. Domain Validation (DV) bypass
│     ├── (AND) 1.1 Hijack DNS for the target domain (registrar account compromise, BGP hijack,
│     │     or DNS cache poisoning)
│     │     AND 1.2 Complete DV challenge (HTTP-01/DNS-01/TLS-ALPN-01) before hijack is detected
│     │     AND 1.3 CA does not use multi-perspective/multi-vantage-point validation
│     └── (AND) 1.4 Compromise a host that legitimately serves example-bank.com content
│           AND 1.5 Place challenge-response file or DNS record before revocation of access
│
├── (OR) 2. RA/vetting process compromise (for OV/EV certs)
│     ├── (AND) 2.1 Insider RA operator approves a request with insufficient/falsified evidence
│     └── (AND) 2.2 Social-engineer an RA operator with forged organizational documents
│
├── (OR) 3. CA software/logic flaw
│     ├── (AND) 3.1 Exploit a parsing or validation bug in the CA's issuance pipeline (e.g.,
│     │     null-byte injection in CSR CN, malformed SAN parsing)
│     └── (AND) 3.2 Bypass CAA (Certification Authority Authorization) record checking or exploit
│           a CA that doesn't check CAA at all
│
├── (OR) 4. Compromise the CA directly (see Section 13.3 tree — same sub-tree applies,
│     scoped to an intermediate rather than root)
│     └── (AND) 4.1 Attacker with issuance capability signs the fraudulent cert directly
│
├── (OR) 5. Cross-sign / sub-CA abuse
│     └── (AND) 5.1 Obtain (or compromise) a subordinate CA with unconstrained name-space
│           AND 5.2 Subordinate CA lacks technical Name Constraints restricting issuance scope
│
└── (OR) 6. Cryptographic forgery of the signature itself
      └── (AND) 6.1 Hash collision found for the CA's signing algorithm (see Flame/MD5, Section 13.5)
            AND 6.2 Attacker can predict/control enough of the certificate's-to-be-signed bytes to
                  engineer the collision (requires a CA that issues predictable serial numbers/fields)
```

**Detective control overlay**: branches 1–5 all produce a validly signed certificate that **will
appear in Certificate Transparency logs** if the CA is CT-compliant (nearly all public CAs are, as
of browser policy since 2018) — meaning even a fully "successful" attack along any OR branch above
is discoverable *after the fact* by CT monitoring (Section 13.7). This is why CT is described as a
detective, not preventive, control: it doesn't block any branch above, it shortens the window
before the fraud is noticed.

---

## 13.5 Real-World Case Studies

Each case study below is presented at the conceptual/publicly-documented level — enough to extract
the architectural lesson without re-deriving forensic detail.

**DigiNotar (2011).** A Dutch CA was breached and the attacker issued over 500 fraudulent
certificates, including one for `*.google.com`, used to conduct MITM surveillance against Iranian
users via intercepted traffic. What made it catastrophic rather than merely embarrassing: (1)
DigiNotar's internal network segmentation between its public-facing CA and its more sensitive
government-facing CA infrastructure was weak — a breach of one exposed issuance capability across
both; (2) detection took **weeks**, not hours, because DigiNotar had no real-time issuance
monitoring and no external transparency mechanism existed yet; (3) DigiNotar's own incident
response and disclosure were slow and initially incomplete, extending the exposure window; (4) the
business consequence was total — browsers removed DigiNotar from every trust store, and the
company was bankrupt within months. **Architectural lesson**: a CA breach's severity is determined
less by the initial intrusion and more by *how fast it's detected and how contained the blast
radius is* — which is exactly what CT (built directly in response to this incident) and
network-segmented CA architectures now address.

**Comodo RA compromise (2011).** An RA account tied to a Comodo partner was compromised, and the
attacker used the RA's legitimate issuance authority to obtain 9 fraudulent certificates for
high-value domains. Compared to DigiNotar, the blast radius was far smaller and detection much
faster — Comodo revoked and disclosed within days. **Architectural lesson**: this is the clean
illustration of *why the RA is a first-class attack surface*, not a secondary one — the attacker
never touched CA signing infrastructure directly, only the trusted RA relationship the CA already
delegated to. Compare directly against DigiNotar: same category of "authority abused by an
attacker," wildly different blast radius, because Comodo's issuance had better monitoring and
faster kill-switch response.

**Superfish (2015) and eDellRoot (2015).** Lenovo and Dell, respectively, pre-installed adware/
diagnostic software that silently added a self-signed root CA to the OS trust store, with the
**private key embedded identically across all affected machines** (and in Superfish's case,
protected by a trivially crackable password). Any attacker who extracted that one private key
could forge a trusted certificate for *any* domain on *every* affected device — turning a
convenience feature (the adware performed its own TLS interception to inject ads) into a mass
pre-installed skeleton key. **Architectural lesson**: trust-store manipulation by *legitimate*
vendors for non-security purposes is functionally indistinguishable, from a threat-model
standpoint, from a malicious rogue CA — the moment a private key is shared across many devices
instead of unique per-device, the "root of trust" property is void, because a single extraction
compromises the entire fleet simultaneously (an inversion of the O(N²)->O(N) trust benefit from
Chapter 1 into an O(1)-compromise, O(N)-victim liability).

**Flame malware (2012).** Flame forged a Microsoft code-signing certificate by exploiting a
still-supported **MD5**-based signing path in Microsoft's Terminal Services licensing CA,
constructing a chosen-prefix collision so a malicious binary's signature validated as if
Windows Update had signed it. This let Flame propagate via what looked like legitimate Windows
Update traffic. **Architectural lesson**: algorithm deprecation isn't just about avoiding
theoretical weakness — it's that "some obscure internal issuance path still uses the deprecated
algorithm" is exactly the kind of long-tail legacy dependency real attackers find, because
organizations reliably underestimate how many issuance paths reference an old algorithm by
default/legacy configuration rather than deliberate choice. This is the single best real-world
argument for aggressive, fleet-wide cryptographic inventory (Chapter 17 territory) rather than
"we upgraded the main path."

**Bleichenbacher / ROBOT (1998, resurfaced 2017).** Bleichenbacher's original 1998 attack against
RSA PKCS#1 v1.5 padding showed that a server's *distinguishable error behavior* on malformed
padding (valid-padding vs invalid-padding responses/timing) lets an attacker use the server itself
as a decryption oracle, recovering the pre-master secret through many thousands of adaptive
queries — without ever touching the private key. ROBOT (2017) found that despite being a
20-year-old, well-known attack, a large fraction of popular TLS implementations and hardware load
balancers had *reintroduced* the same vulnerable padding-oracle behavior. **Architectural lesson**:
padding-oracle-class vulnerabilities are a protocol-level MITM/decryption risk that exists entirely
independent of whether the certificate itself, the CA, or the key material is sound — a perfectly
valid certificate chain provides zero protection against a padding oracle in the handshake
implementation underneath it. It's the clearest case in this book of "certificate validity and
connection security are different guarantees," and it's why TLS 1.3 removed the vulnerable
RSA key-exchange mode entirely rather than trying to patch around it indefinitely.

---

## 13.6 MITM Attack Surfaces Across the Certificate Lifecycle

A useful way to organize MITM risk is by *where in the lifecycle* the attacker inserts themselves,
because the appropriate control differs at each stage:

- **Issuance-time (rogue CA / mis-issuance)**: an attacker with issuance capability (compromised
  CA, compromised RA, compromised sub-CA lacking name constraints) mints a certificate that will
  pass validation for a domain they don't control. Control: CT monitoring, CAA records, multi-
  perspective domain validation, name-constrained sub-CAs.
- **Validation-time (DNS hijacking + domain validation bypass)**: DV issuance trusts that whoever
  controls DNS/HTTP for a domain *is* the domain owner — a fundamentally weak binding if DNS itself
  can be hijacked (registrar compromise, unsigned zones without DNSSEC, cache poisoning). An
  attacker who controls DNS for a window of minutes can pass DV and receive a fully legitimate
  certificate. Control: DNSSEC, CAA, multi-vantage-point DV (querying from several network
  locations simultaneously so a localized hijack doesn't fool every vantage point), short DV token
  lifetimes.
- **Routing-time (BGP hijacking)**: an attacker announces a more specific or higher-priority BGP
  route for the victim's IP space, redirecting traffic (including DV challenge traffic and,
  separately, live production traffic) through attacker-controlled infrastructure. This has been
  used in practice to both intercept live TLS sessions *and* to fraudulently pass DV challenges for
  domains the attacker doesn't legitimately control. Control: RPKI (Resource Public Key
  Infrastructure — route origin validation), BGP monitoring, multi-perspective validation reducing
  reliance on any single network path.
- **Trust-store-time (rogue/adware root CA)**: as in Superfish/eDellRoot, an attacker (or careless
  vendor) inserts a trusted root, after which every subsequent TLS connection on that device can be
  silently intercepted regardless of how sound the rest of the PKI ecosystem is. Control: OS/browser
  trust-store hardening, endpoint detection for unauthorized root CA installation, root program
  policies (CA/Browser Forum) restricting who can be a trusted root.
- **CT-log-gaming**: an attacker (or a compromised/malicious CA) attempts to issue a fraudulent
  certificate while avoiding detection — e.g., by logging to a CT log they control or one with weak
  monitoring, by using "CT poisoning" (submitting a precertificate to get an SCT without ever
  publishing the final cert in a way monitors reliably see), or simply by issuing and using the
  cert fast enough that detection lags behind exploitation. Control: mandatory dual/triple CT
  logging with SCTs from logs run by *different, independent* operators, active monitoring
  services (not passive log existence), short validity windows limiting the exploitation window
  even if detection is delayed.

The unifying theme: **every one of these attack surfaces exploits the gap between "cryptographic
signature is valid" and "the real-world binding the signature is supposed to represent is still
true."** DV certificates encode "whoever controlled this DNS/HTTP endpoint at issuance time," not
"the legitimate long-term owner of this domain" — and every MITM technique above is, at bottom, an
attempt to control that endpoint transiently.

---

## 13.7 Certificate Transparency as a Detective Control

**Mechanics**: CT requires (via browser policy, not a network-layer mandate) that a certificate
carry Signed Certificate Timestamps (SCTs) from independent, append-only, publicly auditable logs
before major browsers will trust it. Each log is a Merkle tree that anyone can audit for
consistency (has anything been altered/removed retroactively) and inclusion (is a specific
certificate really in there). Domain owners — and third-party monitoring services — can watch CT
logs for any certificate issued for their domains, whether they requested it or not.

**What CT actually catches**: any certificate issued by *any* CT-log-participating CA for a domain,
even one issued fraudulently, becomes visible to the domain owner within the log's merge delay
(typically hours). This is precisely how several real fraudulent-issuance incidents post-2013 were
caught fast — by domain owners or third parties monitoring CT logs and noticing an unexpected
issuance, then triggering revocation and public disclosure.

**Limitations — say these unprompted in an interview, it's the highest-signal part of this
section**:
1. **CT is detective, not preventive.** It does nothing to stop a fraudulent certificate from being
   issued or used; it only shortens the window before *someone* notices, provided someone is
   actively monitoring the logs for the domain in question. An unmonitored domain gets no benefit
   at all beyond "the evidence exists somewhere."
2. **Monitoring is opt-in and non-trivial.** CT logs are enormous (hundreds of millions of entries);
   an organization needs to run or subscribe to a monitoring service that watches specifically for
   its domains. A small organization without that operational maturity gets no practical detection
   benefit from CT's mere existence.
3. **CT does not validate correctness, only transparency.** A CA can issue a fraudulent certificate
   and log it entirely correctly — CT doesn't stop the CA from making a bad issuance decision, it
   just guarantees that decision is publicly visible and can't later be denied or quietly hidden.
4. **Log operator trust is distributed but not zero.** CT's security relies on gossip/auditing
   actually catching a misbehaving log (one that shows different views to different parties, or
   silently drops an entry) — this has held up well in practice but is a real, if small, residual
   trust assumption.
5. **Private/internal PKI generally isn't in public CT logs at all**, so CT provides essentially no
   detective coverage for internal enterprise CAs unless the organization deliberately runs its own
   equivalent log infrastructure.

---

## 13.8 Insider Threats

PKI insider-threat scenarios are worth separating from generic insider-threat material because the
compensating controls are specifically cryptographic/procedural, not just "trust but verify":

- **RA operator abuse**: an RA operator with legitimate approval authority either colludes with an
  external requester or simply cuts corners on vetting under workload pressure, approving a request
  that doesn't meet policy. Mitigation: dual-control approval for high-value domains/cert classes
  (no single RA operator can unilaterally approve), out-of-band verification requirements that
  can't be satisfied by document forgery alone, and — critically — **making the CA's issuance
  decision independently auditable against the RA's recorded justification**, so a mismatch between
  "what was approved" and "what evidence exists" is detectable after the fact even if it wasn't
  prevented in real time.
- **HSM operator collusion below quorum**: HSM key ceremonies use M-of-N secret sharing (Chapter
  11) specifically so no single operator, or a subset below the threshold, can reconstruct or use
  the key. The insider risk is collusion reaching the threshold — mitigated by choosing M and N
  such that the number of colluders required exceeds what's operationally plausible (e.g., 3-of-5
  or 5-of-8 with participants from genuinely independent reporting lines, not five people who all
  report to the same manager and socialize daily), plus witness/audit presence at every ceremony,
  plus geographic/organizational diversity of shareholders so collusion requires coordinated
  travel/communication that's itself a detectable signal.
- **CA software supply chain tampering**: an insider (or a compromised vendor/contractor) modifies
  the CA software itself — the issuance logic, the audit logging module, or a dependency — to
  create a hidden bypass (e.g., "if requester email matches X, skip validation"). Mitigation:
  reproducible builds and code signing for CA software releases, mandatory code review with
  separation of duties for anyone touching issuance-critical logic, independent security review of
  CA software updates before deployment to production issuance systems, and runtime integrity
  verification (hash-checking deployed binaries against a known-good, independently attested
  reference) rather than trusting that "the deployed code matches what was reviewed."

The pattern across all three: **no single trusted individual should be able to complete a
sensitive action alone, and every completed action should be independently reconstructible from an
audit trail that the actor themselves cannot alter.** This is the same "no single point of
compromise" principle from Chapter 1's O(N²)->O(N) trust-collapse argument, applied internally to
the CA's own operations rather than externally to relying parties.

---

## 13.9 Cryptographic Downgrade and Algorithm Confusion Attacks

**Downgrade attacks** exploit protocol negotiation: if a handshake allows falling back to a weaker
cipher suite, protocol version, or key-exchange mode for backward compatibility, an active MITM can
manipulate the negotiation (or exploit a missing integrity check *over* the negotiation itself) to
force both endpoints onto the weakest mutually supported option, then attack that weaker option.
Classic examples: POODLE (forcing fallback to SSLv3), FREAK and Logjam (forcing export-grade RSA/
DH key sizes), and the general lesson TLS 1.3 acted on by removing negotiation flexibility for
legacy/weak modes entirely rather than continuing to patch around them.

**Algorithm confusion attacks** exploit ambiguity in how a cryptographic object is interpreted —
for example, a JWT signature verification path that doesn't strictly pin the expected algorithm
family, letting an attacker present an RS256-signed-looking token that gets verified as if it were
HS256-MAC'd using the *public key* as the HMAC secret (a well-known real-world JWT library flaw
class). The PKI-adjacent version: a certificate or signed object whose parser doesn't strictly
enforce which signature algorithm and key type were actually used, opening room for an attacker to
substitute a weaker or attacker-favorable interpretation of the same bytes.

**The unifying defensive principle** for both categories: **never let the attacker (or a
backward-compatibility default) choose the cryptographic algorithm on your behalf.** Pin expected
algorithms explicitly in verification code, disable negotiation paths to deprecated modes entirely
rather than merely deprioritizing them, and treat "we still support algorithm X for legacy
compatibility" as a standing risk item requiring an explicit expiration date, not a permanent
accommodation.

---

## 13.10 PKI Risk Register

| # | Threat | Likelihood | Impact | Mitigation | Residual Risk |
|---|---|---|---|---|---|
| 1 | Root CA private key compromise | Low | Catastrophic | Offline air-gapped root, HSM with M-of-N quorum, scheduled ceremonies only | Low (mostly physical/insider) |
| 2 | Issuing (online) CA compromise | Medium | High | Network segmentation, HSM-backed signing, restricted issuance API, monitoring | Medium |
| 3 | RA operator approves fraudulent request | Medium | High | Dual-control approval, out-of-band verification, audit reconciliation | Medium-Low |
| 4 | DNS hijacking enabling DV bypass | Medium | High | DNSSEC, CAA records, multi-perspective validation | Medium-Low |
| 5 | BGP hijack enabling DV bypass or MITM | Low-Medium | High | RPKI route origin validation, BGP monitoring | Medium |
| 6 | Fraudulent cert undetected (CT gaming/monitoring gap) | Medium | Medium-High | Mandatory multi-log CT, active domain monitoring service | Medium |
| 7 | Vendor pre-installs shared-key rogue root (Superfish-class) | Low | Catastrophic (per-fleet) | Endpoint EDR detection of unauthorized trust-store roots, vendor security review, root program policy enforcement | Low-Medium |
| 8 | Legacy weak algorithm still in use on an issuance path (Flame-class) | Medium | High | Fleet-wide crypto inventory, deprecation with hard cutoff dates, no exceptions without compensating controls | Medium |
| 9 | Padding-oracle / protocol downgrade (Bleichenbacher/ROBOT-class) | Low (well-known now) | High | TLS 1.3 adoption, disable legacy key-exchange modes, constant-time implementations | Low |
| 10 | CRL/OCSP responder DoS causing fleet-wide handshake failures | Medium | Medium-High | OCSP stapling, redundant responders, soft-fail policy tuned per risk tolerance | Medium |
| 11 | CA software supply chain tampering | Low | Catastrophic | Reproducible builds, code signing, independent review, runtime integrity verification | Low-Medium |
| 12 | Sub-CA without Name Constraints abused for out-of-scope issuance | Low-Medium | High | Enforce technical Name Constraints on all subordinate CAs, restrict cross-signing | Low |
| 13 | Certificate expiry causing unplanned outage (self-inflicted) | High | Medium | Automated renewal, expiry monitoring/alerting, inventory of all certs including internal/embedded | Low (with automation) |
| 14 | HSM operator collusion below stated quorum | Low | Catastrophic | Independent reporting lines for shareholders, witnessed ceremonies, geographic/organizational diversity | Low |

---

## 13.11 Running a PKI Threat-Modeling Workshop

**Participants**: PKI/CA architecture owner, security architect (facilitator), RA/operations lead,
an application/relying-party representative (someone who actually consumes certificates
day-to-day), a network/DNS owner (for MITM-surface coverage), and — critically — someone who did
*not* build the system, to ask naive questions that insiders stop noticing.

**Inputs to bring**: current architecture diagram (CA hierarchy, RA flow, repository/OCSP
topology, HSM boundaries), the last 12 months of issuance/revocation incident history if any exist,
current CP/CPS (Certificate Policy / Certification Practice Statement), and a list of every relying
party/consumer of certificates issued by this PKI (this list is usually incomplete going in — that
gap is itself a finding).

**Process — STRIDE per component**: walk the architecture diagram component by component (CA, RA,
repository, HSM, end-entity, handshake — the same list as Section 13.2's table), and for each one
force an explicit answer to all six STRIDE categories, even when the answer is "not applicable
here, because X control already prevents it" — recording the *reason* it's not applicable is what
prevents the same gap from being silently assumed away next year when a control changes. For each
identified threat, score likelihood and impact (Section 13.10's format), and explicitly separate
**existing mitigation** from **residual risk after that mitigation** — a workshop that stops at
"here's the threat" without reaching "here's what's still exposed after our current controls" has
not actually finished the job.

**Output artifacts**: an updated risk register (Section 13.10's structure, specific to the actual
system), at least one attack tree per catastrophic-impact threat identified (Sections 13.3/13.4's
format), a prioritized remediation backlog with owners and target dates for anything landing in
Medium-High residual risk or above, and — this is the artifact most workshops skip — an explicit
**re-review trigger list**: specific architecture changes (new sub-CA, new relying party
integration, HSM vendor change, CP/CPS revision) that require re-running this workshop rather than
waiting for the next scheduled annual review. Threat models rot the moment the architecture changes
underneath them; naming the trigger conditions up front is what keeps the model alive.

---

## 13.12 Interview Questions

### Q1 (Senior): "Walk me through a STRIDE analysis of a certificate issuance flow using ACME."

**What the interviewer is testing**: whether you can apply STRIDE concretely to a specific,
real protocol rather than reciting the six categories abstractly.

**Model answer**: "ACME's flow is: client generates a key pair and CSR, requests an order, gets a
challenge (HTTP-01, DNS-01, or TLS-ALPN-01), completes the challenge, and the CA issues the
certificate once validation succeeds. Walking STRIDE against that: **Spoofing** — the core risk is
the challenge itself being satisfied by someone who isn't the real domain owner, most commonly via
DNS hijacking for DNS-01 or a compromised host for HTTP-01; mitigated by short challenge validity
windows and, ideally, multi-perspective validation so a localized hijack doesn't fool every vantage
point. **Tampering** — an attacker on-path could tamper with the challenge response or the CSR
between submission and validation; TLS protects the ACME channel itself, but the *content being
validated* (DNS records, HTTP responses) travels outside that protected channel and is the weaker
link. **Repudiation** — ACME issuance should log the full transaction, and because certificates are
required to go into CT logs, there's an independent, tamper-evident record that issuance happened,
which is actually stronger non-repudiation than most manual RA-based issuance provides.
**Information Disclosure** — the ACME account key and any stored challenge tokens need protecting;
also DNS-01 in particular can leak information about internal naming if used carelessly for
internal domains. **Denial of Service** — a client with automated renewal that fails silently is a
self-inflicted DoS risk (cert expires unnoticed); also a malicious actor could attempt to exhaust
rate limits on a target domain to block a legitimate renewal, which is why CAs impose per-domain
rate limits carefully tuned to avoid enabling that. **Elevation of Privilege** — the entire trust
model rests on 'whoever can complete the challenge is treated as the domain owner' — automation
makes this fast and cheap, which is a feature for legitimate renewal at scale, but it also means
ACME provides no assurance beyond domain control, which is exactly why ACME-issued certs are DV
only, never OV/EV, and why that distinction matters when someone asks 'can we automate our EV
certs with ACME' — no, because ACME's validation model structurally can't provide the organizational
vetting EV requires."

### Q2 (Staff): "What made the DigiNotar breach so catastrophic compared to other CA incidents, from an architecture perspective?"

**What the interviewer is testing**: whether you can articulate *architectural* root causes rather
than just retelling the story, and whether you can compare it meaningfully against a less
catastrophic incident (Comodo) to isolate what actually mattered.

**Model answer**: "The signature-level attack — issuing fraudulent certificates using a
compromised CA's authority — isn't unique to DigiNotar; Comodo had essentially the same category of
incident that same year and it was contained within days with minimal lasting damage. What made
DigiNotar different comes down to three architectural gaps, not the initial breach itself. First,
weak internal segmentation: DigiNotar ran multiple CA hierarchies, including a more sensitive
government-facing one, on infrastructure that wasn't meaningfully isolated from the publicly-facing
CA that got breached first — so the blast radius spread across trust domains that should have been
independent. Second, there was no real-time issuance monitoring and no external transparency
mechanism yet — Certificate Transparency didn't exist. That meant the only way anyone found out was
after the certificates were already being used maliciously in the wild against Iranian users, which
is a detection lag measured in weeks rather than hours. Third, the incident response and
disclosure were slow and initially understated the scope, which extended the window relying parties
remained exposed even after the compromise was known internally. So the actual lesson isn't 'CAs
get breached' — that's a given, threat model for it — it's that **detection speed and blast-radius
containment are what separate a contained incident from a fatal one**, and DigiNotar is the
canonical case where both failed simultaneously. It's also literally why CT exists: the industry's
direct response was 'we cannot rely on a CA to self-report a breach fast enough — issuance itself
must be publicly, independently auditable in near real time.'"

### Q3 (Principal): "How would you design a defense-in-depth strategy so that a single compromised RA operator cannot result in a trusted mis-issued certificate?"

**What the interviewer is testing**: whether you can design layered, independent controls rather
than proposing one silver-bullet fix, and whether you understand that this maps to the same
"no single point of compromise" principle used everywhere else in PKI (key ceremonies, HSM quorum).

**Model answer**: "I'd treat this the same way we treat HSM key ceremonies — no single actor should
be able to complete the sensitive action alone, and every completed action should be independently
verifiable after the fact. Concretely, in layers: first, **dual-control approval** for any request
above a defined risk threshold — high-value domains, EV/OV requests, anything touching a sensitive
namespace — requiring a second, independent RA operator's sign-off before issuance proceeds, with
the two approvers structurally prevented from being the same person or colluding easily (different
reporting lines, ideally different physical/organizational locations). Second, **automated
technical checks that don't trust the RA operator's judgment alone** — CAA record verification,
WHOIS/registration consistency checks, and domain-control re-verification independent of whatever
evidence the RA operator reviewed manually, so a socially-engineered or careless approval still has
to pass a machine check that doesn't care about the operator's conclusion. Third, **out-of-band
verification for high-value requests** — a callback to a phone number or contact independently
sourced from existing records, not supplied by the requester, so a forged document alone can't
carry the whole approval. Fourth, **post-issuance detective controls that don't depend on the RA
at all** — mandatory CT logging so any issuance is publicly visible regardless of how it was
approved internally, plus internal reconciliation that automatically flags any issued certificate
whose recorded justification doesn't match the automated checks from layer two, so even a
successful RA-level bypass gets caught within hours rather than remaining invisible until external
discovery. Fifth, **name-constrained scope** — the RA and its associated issuing CA should only be
capable of issuing within a bounded namespace in the first place, so even a fully compromised RA
operator can't reach outside whatever scope was architecturally assigned to that RA. The point of
stacking all five is that no single failure — a careless operator, a forged document, a missed
technical check — is sufficient on its own; the attacker needs multiple independent controls to
fail simultaneously, and at least one of those layers (CT, reconciliation) doesn't depend on
anything the RA operator did or didn't do correctly."

---

## 13.13 Hands-on / Whiteboard Exercise

**Prompt**: You're brought in to threat-model an internal enterprise PKI that issues certificates
for (a) internal web services via a semi-automated RA workflow, (b) employee smart-card/PIV-style
authentication, and (c) code-signing for the company's release pipeline. You have one whiteboard
session (60–90 minutes) before a design review.

**Framework for a strong session**:
1. **Draw the actual architecture first** — root CA, issuing CA(s), RA workflow, repository, HSM
   boundary, and every distinct relying-party class (web services, employee auth, release
   pipeline) — before naming a single threat. A threat model against an architecture nobody agreed
   on is worthless.
2. **Run STRIDE per component**, using Section 13.2's table as a starting checklist but forcing
   the room to name the *specific* mechanism for this system rather than accepting the generic
   answer.
3. **Draw at least one attack tree for the highest-impact goal in the room** — almost certainly
   "attacker obtains a code-signing certificate for our release pipeline without going through
   legitimate build automation," since that's the branch with supply-chain-wide blast radius
   (echoes the Flame case study directly).
4. **Separate likelihood from impact explicitly** for every threat surfaced, and insist the room
   commit to a residual-risk number *after* naming existing mitigations — this is where sessions
   most often go soft, accepting "we have a control for that" without asking whether the control
   actually reduces likelihood/impact enough to justify the residual rating claimed.
5. **Leave with the artifacts from Section 13.11**, not just a list of scary things — a
   prioritized backlog with owners is the deliverable a design review can act on; a list of threats
   with no owner or priority is not.

---

## 13.14 Summary

- PKI threat modeling deserves its own discipline because a PKI compromise fails globally and
  silently — every relying party inherits the failure with no local signal anything is wrong.
- STRIDE applied properly to each PKI component (CA, RA, repository, HSM, end-entity cert,
  handshake) surfaces a recurring root cause: insufficient separation between "can request" and
  "can approve/issue."
- Attack trees make compound attacks' AND/OR structure explicit — drawing them reveals *why*
  specific architectural choices (offline root, HSM quorum, name-constrained sub-CAs) collapse the
  highest-probability attack branches.
- Real-world incidents (DigiNotar, Comodo, Superfish/eDellRoot, Flame, Bleichenbacher/ROBOT) each
  map to a distinct architectural lesson: detection speed and blast-radius containment, RA as a
  first-class attack surface, shared-key roots as fleet-wide single points of failure, legacy
  algorithm long-tails, and the independence of protocol-level security from certificate validity.
- MITM surfaces span the entire certificate lifecycle — issuance, validation, routing, trust-store,
  and CT-log-gaming — and each requires a distinct control, not one generic fix.
- Certificate Transparency is a detective, not preventive, control — it shortens the detection
  window but does nothing to stop fraudulent issuance and requires active monitoring to provide any
  real benefit.
- Insider threats (RA collusion, HSM quorum collusion, CA supply chain tampering) are addressed by
  the same principle used throughout PKI: no single actor completes a sensitive action alone, and
  every action is independently auditable after the fact.
- A PKI risk register (threat, likelihood, impact, mitigation, residual risk) turns abstract threat
  modeling into a design-review-ready artifact — and a proper workshop ends with a prioritized,
  owned remediation backlog, not just a list of scary findings.

**Next**: [Chapter 14 — PKI in Regulated Industries](../part12-regulated-industries/14-regulated-industries.md)
applies this threat-modeling discipline against the specific compliance regimes (PCI DSS, HIPAA,
government assurance levels) that shape how much residual risk is actually acceptable.
