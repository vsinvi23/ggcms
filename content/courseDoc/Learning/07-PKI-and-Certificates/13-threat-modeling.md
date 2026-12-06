# Threat modelling PKI systems

## Why it matters
PKI is the trust anchor other controls rely on. A firewall mistake fails in a bounded, local way; a compromised CA fails globally and silently, because every relying party accepts the forged identity with no local warning. Huge blast radius plus no built-in detection is why PKI deserves its own threat-modelling discipline.

## Core ideas
- **STRIDE**: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege. Apply it per component and name the PKI-specific mechanism, not generic text.
- **Attack tree**: AND/OR decomposition of a goal. "Compromise the root key" is really several alternative paths, most needing multiple simultaneous failures.
- **Detective vs preventive control**: Certificate Transparency (CT) detects mis-issuance; it does not prevent it.
- **Recurring pattern**: almost every Elevation-of-privilege cell and half the Spoofing cells reduce to insufficient separation between "can request" and "can approve or issue".
- **Risk register**: likelihood, impact, mitigation, residual risk, per threat.

## How it works
### STRIDE per PKI component (practical table)
Entries name the mechanism. Components: root CA, issuing CA (online), RA (registration and vetting), repository (CRL, OCSP), HSM, end-entity key and certificate, TLS handshake (relying party).

| | Spoofing | Tampering | Repudiation | Info disclosure | DoS | Elevation of privilege |
|---|---|---|---|---|---|---|
| **Root CA** | Rogue cross-sign or fraudulent intermediate under the hierarchy | Signing policy or CA software altered (supply chain) | Ceremony and signing logs missing or unsigned | Key material or ceremony secrets leak | Root unavailable when an intermediate must be re-signed (rare, high impact) | Requester path reaches signing authority via a logic flaw |
| **Issuing CA** | Fraudulent issuance impersonating a domain or identity | CSR fields changed before signing (SAN injection); template edited to broaden EKU | Issuance log editable or not tamper-evident | Private key or CA database exposure | Issuance pipeline flooded, blocking renewals | Over-permissive template (for example any user can request client-auth with arbitrary SAN), `CA:TRUE` slips into a leaf |
| **RA** | Attacker impersonates a legitimate requester to the vetting step | Approval workflow modified to auto-approve | Approver denies action, no operator-bound audit | Applicant PII and vetting documents leak | Vetting queue flooded | Single operator can approve and issue without a second approver |
| **Repository (CRL, OCSP)** | Lookalike responder, poisoned DNS for the CDP | Response altered in transit or at rest to hide a revocation | No signed trail of status changes | OCSP queries reveal which sites a client visits | Responder overwhelmed, clients soft-fail (revocation suppressed) or hard-fail (outage) | Write access to revocation data marks arbitrary certs revoked or not revoked |
| **HSM** | Fake HSM API answers to a compromised host | Firmware or config tampering | Operator denies a signing operation, audit gaps | Key extraction via side channel or firmware flaw | Throughput exhausted, fleet-wide signing stops | Limited API access escalates to unrestricted signing (no quorum or ACL enforcement) |
| **End-entity key and cert** | Cert obtained for a domain the attacker does not control (validation bypass) | Cert replaced or key swapped on host | Holder denies a signed transaction | SANs reveal internal hostnames and org structure | Cert allowed to expire unnoticed (most common real PKI outage) | Cert issued with unintended EKU (for example code signing) |
| **TLS handshake** | Valid cert for the wrong name accepted (missing hostname check) | Downgrade of version or cipher | No record of which cert and cipher were negotiated | Cleartext SNI leaks destination | Stapling absent and responder down | Weak validation lets a low-trust cert act as a high-trust one |

#### Source STRIDE table, rebuilt in full (source 13.2)
The table above is a condensed, component-per-row rewrite. The source's own table (Root and Issuing CA combined; one column per component) reads as follows. Cells are lightly shortened but keep the mechanism.

| STRIDE | Root/Issuing CA | RA | Repository (CRL/OCSP) | HSM | End-entity cert | TLS handshake |
|---|---|---|---|---|---|---|
| **S** | Rogue CA cross-signs, or fraudulent intermediate issued, impersonating the hierarchy | Attacker impersonates a legitimate requester to a real RA (vetting bypass) | Lookalike OCSP responder; DNS poisoning of the CRL distribution point | Spoofed HSM API responses to a compromised host application | Cert for a domain the attacker does not control (domain-validation bypass) | Valid-but-wrong cert presented (name confusion, wildcard misuse) |
| **T** | CA software or signing policy modified to bypass issuance checks (supply chain) | RA vetting workflow tampered to auto-approve | CRL/OCSP response altered in transit or at rest to hide a revocation | Firmware or config tampering on the HSM | CSR fields modified between submission and signing (SAN injection) | Cipher suite or TLS version downgraded mid-handshake |
| **R** | Issuance logs deleted or unsigned, so fraud cannot be attributed | RA approver denies approval; no audit trail ties action to operator | No signed audit trail of who queried or altered revocation status | HSM operator denies a signing operation; audit gaps | Holder denies using the private key for a signed transaction | No record of which cert and cipher were negotiated |
| **I** | Root or intermediate key material, or ceremony details, leak | RA leaks applicant PII and vetting documents | CRL/OCSP queries leak which certs are checked (OCSP correlates to the relying party's traffic) | Key extracted via side channel or firmware exploit | SANs reveal internal hostnames and org structure (common in internal PKI) | Cleartext SNI leaks the destination despite encryption |
| **D** | Issuance pipeline flooded, blocking renewals (expiry-driven outage) | Vetting queue flooded | Responder overwhelmed; relying parties soft-fail or hard-fail | HSM throughput exhausted, fleet-wide signing blocked | Cert expires unnoticed (self-inflicted DoS, most common real PKI outage) | No OCSP stapling and responder down gives fleet-wide handshake failures |
| **E** | Attacker escalates from requester to CA signing authority via bug or logic flaw | RA operator auto-issues without second approval (single-operator bypass) | Write access to CRL marks arbitrary certs revoked, or not revoked | Limited HSM API access escalates to unrestricted signing (no quorum or ACL enforcement) | Cert issued with unintended EKU (for example codeSigning to a TLS-only requester) | Narrowly scoped client cert accepted by a broader endpoint (authentication conflated with authorisation) |

Source reading note: almost every E cell and half the S cells reduce to insufficient separation between "can request" and "can approve or issue", which is what the RA-collusion question (Q3) tests. The condensed table above adds a Root-versus-Issuing split and items such as `CA:TRUE` slipping into a leaf `[added background]`; it is not in the source table.

### MITM surfaces by lifecycle stage (source 13.6)
Organise MITM risk by where the attacker enters, because the control differs:
- **Issuance-time (rogue CA or mis-issuance):** compromised CA, RA or sub-CA without name constraints mints a passing cert. Controls: CT monitoring, CAA, multi-perspective validation, name-constrained sub-CAs.
- **Validation-time (DNS hijack plus DV bypass):** DV trusts whoever controls DNS or HTTP for the domain. Registrar compromise, unsigned zones or cache poisoning for minutes is enough to get a fully legitimate cert. Controls: DNSSEC, CAA, multi-vantage DV, short DV token lifetimes.
- **Routing-time (BGP hijack):** a more-specific route redirects live traffic and DV challenge traffic through attacker infrastructure; used in practice for both. Controls: RPKI route-origin validation, BGP monitoring, multi-perspective validation.
- **Trust-store-time (rogue or adware root):** Superfish and eDellRoot pattern; every later TLS session on the device is silently interceptable. Controls: trust-store hardening, endpoint detection of unauthorised roots, root-program policy.
- **CT-log gaming:** log to a weak or attacker-run log, abuse precertificate-only SCTs so monitors do not reliably see the final cert, or exploit and move faster than detection. Controls: SCTs from independent log operators, active monitoring, short validity.

Unifying theme: each exploits the gap between "signature is valid" and "the binding it represents is still true". A DV cert encodes "whoever controlled that endpoint at issuance", not "the long-term owner", and each technique tries to control that endpoint transiently.

### Insider threats (source 13.8)
- **RA operator abuse** (collusion or cutting corners): dual-control for high-value classes; out-of-band checks that forged documents cannot satisfy; make the CA's issuance decision independently auditable against the RA's recorded justification so a mismatch is detectable afterwards.
- **HSM operators colluding up to quorum:** choose M and N (source examples 3-of-5, 5-of-8) with holders from genuinely independent reporting lines, witnesses at every ceremony, geographic and organisational diversity so collusion needs detectable coordination.
- **CA software supply-chain tampering** (hidden bypass such as "if requester email matches X, skip validation"): reproducible builds and signed releases, reviewed changes with separation of duties, independent security review before production, runtime hash-checks of deployed binaries against an attested reference.

Pattern: no single person completes a sensitive action alone, and every action is reconstructible from an audit trail the actor cannot alter.

### Whiteboard exercise (source 13.13)
Prompt: threat-model an internal PKI issuing (a) internal web certs via a semi-automated RA, (b) PIV-style employee smart-card certs, (c) code-signing certs for the release pipeline, in a 60-90 minute session. Strong approach: draw the agreed architecture and every relying-party class first; run STRIDE per component forcing system-specific mechanisms; draw an attack tree for the top goal (almost certainly "obtain a code-signing cert for the release pipeline outside build automation", echoing Flame); separate likelihood from impact and commit to a residual rating after mitigations (where sessions go soft on "we have a control"); leave with the section 13.11 artefacts, especially a prioritised backlog with owners.

| Component | Key mitigations |
|---|---|
| Root CA | Offline, air-gapped, HSM with M-of-N, scheduled ceremonies only |
| Issuing CA | Segmentation, HSM-backed signing, restricted issuance API, template review, append-only logs, SIEM alerts |
| RA | Dual approval, out-of-band verification, reconcile approvals against issuance |
| Repository | Signed responses, stapling, redundant responders, fail policy tuned to risk |
| HSM | Signed firmware, quorum and role ACLs, vendor CVE tracking, upgrade as ceremony |
| End-entity | Automation, expiry monitoring, CAA, CT monitoring, EKU and name constraints |
| TLS | TLS 1.3, strict hostname and chain validation, no legacy modes |

### Root-key attack tree (summary)
OR branches: (1) extract from HSM (physical access AND defeat tamper response AND firmware exploit, or a supply-chain firmware backdoor); (2) ceremony-time compromise (colluding quorum or compromised ceremony hardware undetected by witnesses); (3) backup or escrow exfiltration (M shares obtained, or DR copy weaker than primary); (4) signing host compromise (air-gap bridging, or a networked root, which is a design flaw); (5) coercion of quorum holders with no independent detection; (6) cryptographic break before migration completes. Defensive reading: every branch except a networked root needs two or more independent failures, which is the payoff of the offline root.

### Mis-issuance attack tree (summary)
OR branches: domain-validation bypass (DNS or BGP hijack, no multi-perspective validation); RA compromise or forged documents (OV/EV); CA software or parsing flaw, CAA not checked; direct CA compromise; sub-CA without technical Name Constraints; signature forgery via hash collision (the Flame pattern). All branches 1-5 produce a validly signed cert that appears in CT logs if the CA is CT-compliant, so CT shortens detection time.

### Real incidents and their lessons (per source, plus well-known public record)
| Incident | What happened | Lesson |
|---|---|---|
| DigiNotar (2011) | CA breached; 500+ fraudulent certs incl. `*.google.com`; used for MITM against Iranian users; detection took weeks | Severity depends on detection speed and segmentation. CT was created in response |
| Comodo RA (2011) | Partner RA account abused; 9 fraudulent certs; revoked within days | The RA is a first-class attack surface |
| Superfish and eDellRoot (2015) | Vendors pre-installed a root with an identical private key on every device | Shared-key root is one extraction for the entire fleet; vendor trust-store changes equal a rogue CA |
| Flame (2012) | Forged Microsoft code-signing cert via an MD5 path in a licensing CA | Long-tail legacy issuance paths; inventory algorithms fleet-wide |
| Bleichenbacher (1998) and ROBOT (2017) | RSA PKCS#1 v1.5 padding oracle recovering secrets without touching the key | Valid cert does not mean a secure connection; TLS 1.3 removed RSA key exchange |

### CT limits (say these unprompted)
Detective not preventive; monitoring is opt-in and non-trivial; proves transparency not correctness; log operators are a small residual trust assumption; internal PKI is generally not in public logs.

### Downgrade and algorithm confusion
Downgrade: POODLE (SSLv3 fallback), FREAK and Logjam (export-grade parameters). Algorithm confusion: a JWT verifier that accepts RS256 tokens as HS256 using the public key as the HMAC secret. Principle: never let the attacker or a compatibility default choose the algorithm; pin expected algorithms and remove legacy paths with an expiry date.

### Risk register (sample)
| # | Threat | L | I | Core mitigation | Residual |
|---|---|---|---|---|---|
| 1 | Root key compromise | Low | Catastrophic | Offline root, HSM, M-of-N | Low |
| 2 | Online issuing CA compromise | Med | High | Segmentation, HSM, monitoring | Med |
| 3 | RA approves fraud | Med | High | Dual control, out-of-band checks | Med-Low |
| 4 | DNS or BGP hijack for validation | Med / Low-Med | High | DNSSEC, CAA, multi-perspective validation, RPKI | Med |
| 5 | Expiry outage | High | Med | Automation and monitoring | Low |
| 6 | Sub-CA without Name Constraints | Low-Med | High | Enforce constraints, limit cross-signing | Low |
| 7 | OCSP or CRL DoS | Med | Med-High | Stapling, redundancy, tuned fail policy | Med |

(Source register has 14 rows; likelihood and impact ratings are the source's judgments.)

### Running a workshop
Participants: PKI owner, security architect (facilitator), RA lead, a relying-party representative, network and DNS owner, and someone who did not build it. Inputs: architecture diagram, 12 months of incidents, CP/CPS, list of relying parties (an incomplete list is itself a finding). Walk components, force an answer for all six STRIDE categories (record why "not applicable"). Outputs: risk register with existing mitigation vs residual risk, attack trees for catastrophic items, backlog with owners, and a re-review trigger list (new sub-CA, new integration, HSM vendor change, CP/CPS change).

## Example
STRIDE walk of ACME issuance (condensed):
- Spoofing: attacker passes DNS-01 or HTTP-01 for a domain they do not control (hijack, dangling DNS). Mitigate with CAA, multi-vantage validation, scoped account bindings.
- Tampering: CSR altered in transit or a CA policy bug lets extra SANs through. Mitigate with TLS to the ACME server, strict issuance policy engine, SAN allow-lists.
- Repudiation: no binding of an order to an account and operator. Mitigate with signed, append-only issuance logs.
- Information disclosure: internal hostnames leaked in SANs and public CT logs. Mitigate with wildcard or internal CA and name-redaction awareness.
- DoS: order flood blocks renewals. Mitigate with rate limits per account and backpressure.
- Elevation: a compromised automation credential mass-issues. Mitigate with per-account name constraints and anomaly alerts on issuance volume.

### ACME STRIDE: points from the source model answer (13.12 Q1)
- Tampering: TLS protects the ACME channel, but the content being validated (DNS records, HTTP responses) travels outside it and is the weaker link.
- Repudiation: CT inclusion gives an independent tamper-evident issuance record, arguably stronger than many manual RA flows.
- Information disclosure: protect the ACME account key and stored challenge tokens; DNS-01 can leak internal naming.
- DoS: silent renewal failure is a self-inflicted outage; an attacker may also try to exhaust a domain's rate limits to block a legitimate renewal.
- Elevation: ACME proves domain control only, so ACME certs are DV, never OV/EV. "Can we automate EV with ACME?" No: its validation model cannot provide organisational vetting.

### Five-layer defence against one bad RA operator (source 13.12 Q3)
1. Dual-control approval above a risk threshold, approvers from different reporting lines and locations.
2. Automated checks that do not trust the operator: CAA, WHOIS or registration consistency, independent domain-control re-verification.
3. Out-of-band verification via contacts sourced from existing records, not supplied by the requester.
4. Post-issuance detection independent of the RA: mandatory CT logging plus automatic reconciliation of issued certs against the automated checks.
5. Name-constrained scope so even a fully compromised RA cannot reach outside its namespace.
At least layers 4 (CT, reconciliation) do not depend on anything the operator did correctly.

## Pitfalls and misconceptions
- Generic STRIDE text ("attacker modifies data") with no PKI mechanism.
- Treating CT as protection. It is detection, and only if someone watches.
- Treating the RA as secondary.
- Believing a valid chain protects against padding oracles and downgrade.
- Stopping at "here is the threat" without recording residual risk.
- Threat models rot: define triggers for re-review.

## Interview questions
1. **STRIDE for an ACME issuance flow?** See the example; always name the validation method, account binding, CSR integrity, logs, and automation credentials.
2. **Why was DigiNotar so much worse than Comodo?** Weak segmentation across CA functions, weeks to detect, no transparency, slow disclosure. Comodo's blast radius was bounded to a delegated RA and caught quickly.
3. **Stop a single compromised RA operator producing a trusted bad cert?** Dual approval, independent out-of-band verification, issuance-side policy engine (CAA, name constraints, high-value domain deny-list), CT monitoring, anomaly alerts, rapid revocation.
4. **What does CT not do?** It does not prevent issuance, does not judge correctness, and does nothing for unmonitored domains or internal CAs.

## Recap
- PKI failures are global and silent; model them separately.
- STRIDE per component, with PKI-specific mechanisms.
- "Can request" versus "can approve or issue" separation is the recurring control.
- Offline root plus HSM plus quorum collapses most root-key attack paths.
- CT is detective, with real limits.
- Registers need residual risk and re-review triggers.

Related: [11-hsm.md](11-hsm.md), [14-pki-operations.md](14-pki-operations.md). JWT algorithm confusion background: [../08-Identity-OAuth-OIDC/](../08-Identity-OAuth-OIDC/). Padding oracles and collisions: [../06-Cryptography-Engineering/](../06-Cryptography-Engineering/).

## Sources
- `PKI/chapters/part11-threat-modeling/13-threat-modeling.md` sections 13.1-13.5, 13.7, 13.9-13.12 (Q1-Q3 skimmed), Summary. The first STRIDE table is a condensed rewrite with added mitigations [added background]; the full source 13.2 table is rebuilt below it (gap pass). 13.6, 13.8, 13.13 and the Q1-Q3 answers were added in the gap pass.
