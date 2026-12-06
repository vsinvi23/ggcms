# PKI operations: visibility, lifecycle, assurance, resilience, compliance

## Why it matters
"I understand X.509" is table stakes. Running PKI as a service means inventory you can trust, SLOs, an audit trail an attacker cannot edit, an incident process that works at 02:00, and mapping to the regulations your auditors use. Chapter 12 listed the failures; this is the steady-state discipline that prevents or contains them.

## Core ideas
- **Central truth**: you do not know where all your certificates are. Inventory is built from several independent discovery sources and measured for coverage.
- **Tier-0 asset**: PKI deserves the same SIEM and alerting rigor as identity providers, domain controllers and secrets managers.
- **SLO vs SLA**: SLO is the internal target; the SLA promised to consumers is normally slightly looser.
- **Two DR domains**: availability DR (restore from backup) and integrity or trust DR (new keys, new trust, restoring a compromised key restores the compromise).
- **Escrow**: encryption keys often yes (with dual-control retrieval); signing keys generally no (breaks non-repudiation).

## How it works
### 1. Visibility
Discovery sources (source section 14.1, headings only here): network and port scans, CT-log monitoring for public names, CA database exports, cloud and cluster APIs, endpoint agents. Metrics that matter:
- **Inventory coverage ratio**: certs seen by two or more independent sources over all certs found.
- **Unknown-issuer rate**: certs whose issuer is not an approved CA (shadow IT signal).
- **MTTD for new certs**: time from deployment to inventory.
- **Orphaned-cert rate**: certs with no owner; predicts future expiry incidents.

### 2. Lifecycle operations
Ownership at team or service level, runbooks (not tribal knowledge), and a maturity ladder:

| Level | State | Failure mode |
|---|---|---|
| 1 Ad hoc | Manual, per team | Routine expiry outages |
| 2 Central issuance, manual tracking | Spreadsheet renewal | Spreadsheet drifts |
| 3 Automated renewal, manual onboarding | ACME or EST for onboarded services | Services never onboarded fall through |
| 4 Automated onboarding, continuous discovery | Cert request in the service scaffold | Only unmanageable populations remain |
| 5 Self-healing, policy-as-code | Non-compliant requests rejected at issuance | Few |

Real organisations are uneven; saying so is a credible signal.

### 3. Assurance: SLOs, audit, SIEM
Example SLOs for an internal issuing CA (source examples, tune to your risk):

| SLO | Example target |
|---|---|
| Issuance latency | 99% of automated requests under 30 s; 95% of RA-reviewed within 4 business hours |
| CA and OCSP availability | 99.95% monthly |
| Renewal success | 99.9% of enrolled certs renew without intervention (rolling 90 days) |
| Revocation propagation | OCSP within 15 min, next CRL within 1 hour |
| Unknown-issuer detection | Within 24 h of CT inclusion |
| Emergency mass revocation | Begin reissue within 1 hour of declaration |
| Audit log completeness | 100%, append-only and tamper-evident |

Audit trail must capture: requester identity (never just "system"), the CSR or its hash, the vetting decision and approver, serial, fingerprint, SANs, validity and key algorithm, later lifecycle events with revocation reason, and CA administrative actions (templates, policy, ceremonies, access grants). It must be append-only (write-once storage, hash chaining, or a separate logging service) because an attacker who can mis-issue will also edit the log.

SIEM alerts worth having: issuance for unexpected SANs; broad EKU or `CA:TRUE` (page, not log); administrative or HSM access outside change windows; issuance spikes from one automation identity; repeated vetting failures; revocations that do not match any known change.

### 4. Resilience
PKI incident response differs: blast radius is trust-shaped; containment (distrust) itself breaks legitimate certs; recovery means re-establishing trust, and relying-party adoption of the new anchor is a recovery metric.

Runbook skeleton: detect and triage (leaf key vs CA key); declare Sev-1 with legal, comms and executives; contain (revoke at the CA, publish CRL and OCSP immediately, begin distrust where appropriate); eradicate the vector before re-issuing; recover with new signing infrastructure and mass reissue; learn, treating detection gap as seriously as the compromise.

Backups: encrypted, geographically separate, restore tested on a schedule; HSM key backups only via the vendor's wrapped mechanism under M-of-N; explicit RTO and RPO matched to the availability SLO.

### 5. Compliance mapping
| Framework | Core PKI-relevant demand | Control it drives |
|---|---|---|
| PCI DSS | Key management, split knowledge and dual control, defined cryptoperiods | HSM-backed keys for CDE, M-of-N custodianship, documented rotation |
| SOC 2 | Controls operate effectively with evidence | Audit logging, reviewed CA access, tracked SLOs |
| HIPAA Security Rule | Transmission security (§164.312(e)), audit controls (§164.312(b)); outcome-based | TLS with enforced validation, documented risk assessment for non-agile devices |
| FedRAMP | NIST 800-53 baseline: FIPS-validated modules in FIPS mode, continuous monitoring, personnel vetting | Validated HSMs, continuous discovery, vetted administrators |
| ISO 27001 | Annex A.8.24 cryptography policy, risk-based decisions, supplier oversight | Written crypto and key-management policy, third-party CA oversight |
| NIST SP 800-57 and 800-32 | Technical baseline for cryptoperiods, strengths, PKI concepts | Approved-algorithm and key-size tables, rotation schedule |

Synthesis: all point at key-management rigor, audit evidence, access control, continuous monitoring and documented risk decisions. Build the operations well and most compliance follows; build controls only to pass an audit and they decay.

### Discovery sources and blind spots (source 14.1)
Why a CA-seeded spreadsheet is not an inventory: certs appear outside the managed path by default (dev self-signed promoted to production, a SaaS or vendor load balancer on a public-CA account bought elsewhere, an acquired subsidiary's whole hierarchy, vendor-default appliance certs, a team's personal Let's Encrypt or local step-ca because ticket-based issuance was too slow).

| Source | Finds | Misses |
|---|---|---|
| CA issuance logs or API export | Everything your CAs issued (known-good baseline) | Self-signed, shadow public-CA accounts, subsidiary CAs, vendor defaults |
| Active network scanning | Certs on live TLS listeners in scanned ranges, including unknown ones | Unscanned ports or ranges, internal-only mTLS, non-TLS certs (code signing, S/MIME), firewalled segments |
| CT-log monitoring | Every publicly trusted cert for your domains from any CA (shadow IT and mis-issuance early warning) | All internal, non-public certs |
| Cloud and secrets-manager APIs (ACM, Key Vault, GCP CM, Vault PKI) | Certs managed through those services | PEMs uploaded by hand outside the managed service |
| Endpoint or agent inventory | Certs on disk or in trust stores, even if never presented on the wire | Devices with no agent (IoT, some appliances) |
| Service-catalog self-registration | Owner and business context no scan can infer | Anything teams do not comply with; needs a deployment gate |

The gaps correlate with the riskiest populations. Reconcile into one inventory keyed by SHA-256 fingerprint plus subject/SAN and issuer, and treat a cert seen by scan or CT but absent from the CA export as a first-class alert.

### Hands-on: inventory pipeline and alert thresholds (source exercise)
Pipeline: CA export, scanner, CT monitor (owned domains plus fuzzy brand matching), cloud APIs and service-catalog registration feed a reconciliation engine, then a fingerprint-keyed inventory, then alerting/SIEM. Reconciliation: join on SHA-256 fingerprint; secondary match on SAN set, issuer and serial; tag each cert with every source that found it (single-source is lower confidence); anything from scan or CT but not the CA export is tagged `unknown-issuer` and routed to alerting, not silently added.

| Condition | Threshold | Severity and action |
|---|---|---|
| Expiry, renewal on track | 30 days | Informational, logged |
| Expiry, no confirmed renewal | 14 days | Warning: ticket and chat to owning team |
| Expiry, no renewal, high-tier service | 72 hours | Page owning on-call and PKI platform on-call |
| Expired | 0 hours | Critical page, live incident |
| Unexpected issuer for an owned domain (CT) | any | High, investigate within 4 hours (shadow IT vs mis-issuance vs compromise) |
| Weak algorithm or key (RSA < 2048, SHA-1, deprecated curve) | any in production | High; ticket with remediation deadline (example 30 days), then deployment block |
| Validity above policy maximum | any | Medium; reissue at next rotation, immediately if far over |
| No owner in service catalog | any, reviewed weekly | Medium; default owner is PKI platform team |
| Issuance spike from one identity | over 3x its trailing 7-day average in 1 hour | High; SIEM alert, consider automatic suspension |
| Coverage ratio drop | over 10% week over week | Medium; a discovery source may have silently failed |

Design-review points: multi-source by design; thresholds tiered by business impact; absence of corroboration (or a source going quiet) is itself a signal; ownership is an enforced field with a default-owner fallback. Thresholds are the source's examples.

## Example
Reconciliation job for inventory coverage (sketch, Python):

```python
# Each source returns {fingerprint_sha256: {"subject":..., "issuer":..., "not_after":..., "owner":None|str}}
sources = {"scan": scan(), "ct": ct_monitor(), "ca_db": ca_export(), "k8s": cluster_certs()}

seen = {}
for name, certs in sources.items():
    for fp, meta in certs.items():
        entry = seen.setdefault(fp, {"meta": meta, "sources": set()})
        entry["sources"].add(name)

total = len(seen)
multi = sum(1 for e in seen.values() if len(e["sources"]) >= 2)
approved = load_approved_issuers()
unknown = [fp for fp, e in seen.items() if e["meta"]["issuer"] not in approved]
orphaned = [fp for fp, e in seen.items() if not e["meta"].get("owner")]

coverage = multi / total          # alert if it falls
unknown_rate = len(unknown) / total
orphan_rate = len(orphaned) / total
```
Alert on falling coverage, any unknown issuer for an owned domain, and any orphaned cert expiring inside 30 days.

## Pitfalls and misconceptions
- Believing the spreadsheet. It always drifts from reality.
- Alerts routed to an individual's inbox.
- SLOs without revocation-propagation and emergency-mass-revocation targets.
- Writable audit logs.
- Designing DR only for availability.
- Escrowing signing keys, or escrow without dual-controlled retrieval.
- Equating "compliant" with "secure". Compliance is a floor, evidence of controls operating, and decays without the discipline underneath.
- Backups never restore-tested.

> **Note (source conflict):** the PCI DSS requirement numbers cited in the source (3.5/3.6 for key management) match v3.2.1. In PCI DSS v4.0 key-management controls sit in Requirements 3.6 and 3.7 [added background], and v3.2.1 was retired in March 2024. Cite the version you are audited against.
> The source's claim that FedRAMP imposes "U.S. person" requirements on CA/HSM administrators is stated generally; personnel screening comes from the NIST 800-53 PS family and specific restrictions depend on baseline and agency. Treat as "per source".

## Interview questions
1. **How many TLS certificates does the company have in production?** Combine independent sources (scans, CT, CA exports, cluster and cloud APIs, endpoint agents), measure coverage ratio and unknown-issuer rate, accept that the number is an estimate with a confidence level.
2. **SLOs for an internal issuing CA?** Issuance latency, CA and OCSP availability, renewal success rate, revocation propagation, discovery latency, emergency revocation time, audit completeness. Renewal success best predicts expiry incidents.
3. **Discovery for infrastructure you do not control?** CT for public names (works without their cooperation), network scanning of ranges you can attribute, cloud-account APIs, direct access to an acquired entity's CA records during integration due diligence, and treat "we do not know their CA hierarchy" as an escalated finding. For internal shadow IT, fix the root cause as well: make sanctioned self-service issuance fast enough that bypassing it stops being easier.
4. **Spike in issuance from one service account: what do you do?** (Replaced with the source answer; the earlier composed answer omitted the first and last steps.) First check whether the spike matches a known event (planned mass rotation, a large onboarding); if explained, done in minutes. If not, suspend or rate-limit that automation identity immediately (a false positive costs far less than letting a real compromise run), without necessarily declaring a full incident yet. In parallel pull the issued certs: SANs, templates, EKUs. Certs for names the identity has no reason to touch signal compromise; certs plausibly in its scope point to a bug or misconfiguration. If compromise: full PKI incident response, revoke, rotate the credential, find how it was obtained. Either way, record "why did a human notice this before the SIEM paged" as its own finding.
5. **Should signing keys be escrowed?** Generally no. Escrow creates a second copy, so you can no longer prove which party signed, which breaks non-repudiation (the reason code-signing and transaction-authorisation keys exist). Encryption keys are different: losing one makes data permanently unrecoverable, a business-continuity and sometimes legal-discovery risk, so escrow with dual-control retrieval and full audit is often right. The mistake is one uniform escrow policy regardless of whether the key signs or decrypts.
6. **Revoke an intermediate now or wait six hours to coordinate?** (Source answer replaces the earlier composed "always contain now".) It is a real trade-off. Revoking at once limits attacker abuse but, without a reissuance and trust-adoption plan, causes a fleet-wide outage for every cert under that intermediate. Decide on evidence: concrete active abuse, revoke immediately and accept the outage; suspected but unconfirmed, use the six hours actively to confirm scope and pre-stage the new intermediate and reissuance automation so recovery starts the moment you revoke. The real failure is not having a rehearsed reissuance pipeline before the incident, hence game-day exercises.
7. **PCI DSS key management mapped to HSM and CA operations?** Source cites Requirements 3 and 4 (see the version note above). Documented key generation, distribution, storage and destruction maps to formal witnessed ceremonies; split knowledge and dual control map to M-of-N custodians for HSM backup and recovery material; defined cryptoperiods map to a documented rotation cadence for CDE keys plus an emergency-rotation trigger on suspected compromise; strong cryptography and secure key storage push towards FIPS-validated HSMs. Present evidence-first: ceremony record, custodian list and authorisations, rotation schedule with proof, the HSM's validation certificate.
8. **Compliant versus actually secure?** Related, not the same. Frameworks codify the same disciplines (key management, logging, access control, monitoring, risk decisions); build those for real and compliance follows. The failure is controls built only for the audit: an inventory accurate on audit day and decayed three months later, or a ceremony done once whose custodianship has drifted. Compliance is a floor, not the ceiling; use continuous discovery and periodic re-attestation, and let audit evidence be an export of the program.

## Recap
- Inventory from many sources and measure coverage.
- Ownership and runbooks separate mature programs from tribal knowledge.
- Define PKI SLOs, including revocation and emergency response.
- Audit logs must be tamper-evident and feed the SIEM.
- Plan both availability DR and trust-recovery DR.
- Escrow encryption keys, not signing keys.
- Map frameworks to the same disciplines; do not just pass audits.

Related: [12-enterprise-challenges.md](12-enterprise-challenges.md), [11-hsm.md](11-hsm.md).

## Sources
- `PKI/chapters/part12-pki-operations/14-pki-operations.md` sections 14.1 (metrics read, discovery sources headings only), 14.2 (maturity ladder), 14.3, 14.4, 14.5 (read), Interview Q1-Q8 and Hands-on Exercise (read in the gap pass; Q4, Q6 answers replaced with the source answers, Q7 and Q8 added), 14.1 discovery table. The Python example above is original. Summary not read.
