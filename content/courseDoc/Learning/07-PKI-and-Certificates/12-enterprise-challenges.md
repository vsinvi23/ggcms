# Enterprise PKI challenges at scale

## Why it matters
At enterprise scale PKI fails in messy, organisational ways: millions of certificates, acquired companies, offline networks, unpatched legacy, shadow CAs. Staff and Principal interviews test whether you have operated PKI in that mess, not whether you can define a CSR.

## Core ideas
- **Scale changes which failure modes dominate.** Inventory is a means; automation is the goal ("automation or outage").
- **Decide under uncertainty with asymmetric costs.** Over-reacting to a suspected CA compromise costs operations; under-reacting is catastrophic and irreversible.
- **Most hard problems are ownership problems**, not cryptography problems (shadow PKI, expiry outages, M&A).
- **Isolate exceptions** (legacy, air-gap, jurisdiction) rather than weakening policy for the whole estate.

## How it works
Each scenario below follows the source's scenario, cause, playbook pattern.

| Scenario | Root cause | Playbook (short) |
|---|---|---|
| Suspected root or intermediate compromise | Key exposure cannot be ruled out; root has no parent to revoke it | Contain first, prove second. Assume compromise. Map blast radius (every intermediate, chain and pinned trust store). Private root: new root under clean ceremony, re-issue or cross-sign. Public root: trust-store operators decide timing. Communicate to relying parties specifically. Rebuild and fix the root cause |
| Air-gapped or offline | ACME, EST and SCEP assume connectivity | Longer validity with compensating controls; "sneakernet" renewal as a defined, audited process; batch pre-issuance before known disconnections; local offline-capable intermediate for large sites; never weaken crypto because "offline" |
| Mergers and acquisitions | Two CA hierarchies each carry years of trust | Inventory both. The "better" hierarchy does not automatically win. Bridge or cross-certify first, standardise policy second, consolidate infrastructure last, over years. Name the organisational problem (two PKI teams) |
| Legacy systems | Old devices need weak algorithms | Segment; track exceptions as a risk register with owners and expiry; translate protocols at a boundary proxy; budget crypto-agility into procurement; treat residual support as business risk acceptance |
| Multi-region and jurisdiction conflicts | PKI centralises, residency mandates localise | Separate trust root from data residency; regional intermediates keep keys and logs in-region under one global offline root; map requirements per jurisdiction; local mandated government CA is handled as a separate trust relationship; keep a living compliance map |
| Certificate-caused outage | Silent deferred failure, diffuse ownership, optional monitoring, manual renewal | Fix incident, then blameless postmortem on systems; layered prevention (see below) |
| Issuance throughput | HSM signing ceiling, protocol overhead, thundering herd (source example: 15,000 pods each requesting certs) | Tier CAs for throughput; cache or batch where the security model allows; know your HSM's rated ops per second; backpressure and graceful degradation; load-test the issuance path |
| Ownership sprawl and shadow PKI | Central process slow or absent | Accountable owner with budget and authority; amnesty discovery; make the sanctioned path fast and self-service; consolidate like an M&A; yearly discovery scan |

**Outage prevention, layered** (no single control is enough):
1. Expiry alerts at 30/14/7/1 days to a team list and on-call rotation, never one person's inbox.
2. Shorter validity so failures surface in weeks.
3. Full automation of issuance and renewal.
4. Ownership by team or service, with HR offboarding feeds triggering ownership review.
5. Synthetic monitoring: real TLS handshakes to production endpoints, independent of inventory accuracy.
6. Platform-team-owned guarantee, not per-team opt-in.

## Managing millions of certificates (source 12.1)
Scenario: a financial firm finds no authoritative certificate count (estimates 80,000 to 300,000). Some are internal-CA, some public certs bought on corporate cards, some self-signed and unexplained; three teams each think they own certificate management. Causes: issuance is decentralised by default but ownership is not; no reconciled source of truth; expiry is a silent liability that surfaces after the requester has left; discovery is always incomplete (certs inside opaque compute, embedded devices, SaaS).

Playbook:
1. **Inventory before automation.** Active discovery (TLS handshake scans of internal CIDRs and known ports), passive discovery (CA issuance logs, ACME/EST logs, cloud certificate-manager APIs), and manual attestation (intake form for anything outside the automated path). Expect certs nobody can explain on the first pass.
2. **Owner field, not just a hostname.** "Unowned" becomes a queryable, escalatable state.
3. **Automate or die.** Past roughly 500 certs (per source) manual tracking has a non-zero per-cert failure rate, which guarantees outages. Use ACME, EST, Vault PKI or cert-manager with short validity so a missed renewal is retried days later, not a year later.
4. **Make the inventory the enforcement point.** Certs that do not register at issuance fail a policy check, like an untagged cloud resource.
5. **Reduce the population.** Shorten validity and consolidate CAs and issuance paths.

One-liner: at small scale it is a tracking problem; at large scale it is automation-or-outage, and the inventory's job is to show where automation has not reached.

## Scenario detail added from the playbooks (source 12.3-12.6, 12.8)
- **Air-gap.** The sneakernet runbook is: CSR generated on the offline device, moved by approved removable media with integrity checks (a CSR is only a public key plus attributes, so tampering risk is limited but the path is still controlled), signed on the connected side, returned the same way. Pre-issue the next cert before a known disconnection so the device carries current and next certs. A permanently air-gapped site can run a local subordinate CA with its own ceremony and sync audit and revocation data out through a one-way or scheduled diode transfer. Offline devices are hard to patch, so they need stronger, not weaker, initial assurance.
- **M&A.** Source example: Company A (RSA-2048, 1-year certs) buys Company B (ECDSA P-256, 90-day, cert-manager). Migration cost can favour the weaker hierarchy: a root pinned into 50,000 non-updatable customer IoT devices beats one pinned into 200 internal services. Sequence: bridge or cross-trust first, standardise policy before infrastructure (merging roots first inherits the weaker policy), migrate leaves in waves from lowest blast radius, retire the losing root only when the inventory shows no dependants. Source says tell leadership early that 2-3 years is realistic, not 12 months.
- **Legacy.** Source example: a 2011 load balancer limited to RSA/SHA-1 and a payment switch unpatchable until a 2029 decommission. Issue from a dedicated isolated intermediate scoped to the legacy population; put a reverse proxy in front that speaks modern TLS outside and the legacy protocol only on an isolated segment; record each exception as named, owned and time-bound; make algorithm-rotation support a procurement condition; where a device truly cannot be touched, the output is a leadership-signed, time-bound risk acceptance.
- **Jurisdiction.** Regional intermediates with in-region HSM and logs under one global offline root usually satisfy residency. A mandated local government CA is a separate, narrowly scoped issuance path for only the certificate classes the rule covers. Do not conflate residency rules with local-CA mandates.
- **Issuance throughput.** The HSM ops-per-second ceiling does not move with traffic. ACME/EST round trips and RA queuing often bottleneck before the HSM. Source also floats pre-warming pools of short-lived certs before known scaling windows, relaxing freshness granularity (1 hour instead of 1 minute), and moving less-sensitive leaf signing to a weaker-protected tier as deliberate, pre-agreed trade-offs. Startup should degrade to retry-with-backoff, not a crash loop that adds load to the struggling CA. Insight: short-lived certs turn PKI from an occasional operation into continuous-throughput infrastructure that needs capacity planning.

## Hands-on: 90-day roadmap exercise (source 12.11)
Prompt: new Principal Security Architect; 250,000 certs across five business units, no inventory, three internal CAs (one from M&A), a SHA-1-only mainframe payment switch, two cert-caused outages in 18 months; 90 days to produce a board roadmap.
1. **Weeks 1-2:** inventory and triage, not fixes. Discovery from scans, CA logs and cloud APIs; build the owner field (most start "unowned"); handle everything expiring in the next 90 days in parallel.
2. **Weeks 2-4:** stop outage risk. Synthetic monitoring and layered expiry alerts on payment paths and customer-facing endpoints first.
3. **Weeks 4-8:** explicit architecture decisions. Bridge or cross-certify the three CAs (no full consolidation in this window); isolate the SHA-1 mainframe as a segmented, risk-accepted exception with a decommission date.
4. **Weeks 8-12:** automation investment case and ownership model, framed as risk reduction with a cost.
5. **Do not promise** in 90 days: full automation across 250,000 certs, one unified hierarchy, or elimination of every legacy exception. Name the 12-24 month items.

## Example
Scenario: an expired certificate on an internal load balancer takes down a payment API at 02:00. The original requester left 14 months ago and no alert fired.

1. Fix: issue and deploy a replacement, then verify with a real handshake (a replaced file is not proof; a reload or restart is a common miss).
   ```bash
   openssl s_client -connect lb.internal.example:443 -servername lb.internal.example </dev/null 2>/dev/null \
     | openssl x509 -noout -subject -issuer -enddate
   ```
2. Postmortem: root cause is the missing system (monitoring, ownership, automation), not the requester.
3. Prevent: the layered list above, plus add the endpoint to synthetic checks and the inventory.

## Pitfalls and misconceptions
- Waiting for forensic certainty before containing a suspected CA compromise.
- Forgetting relying-party communication; a correct revocation nobody was told about becomes an outage.
- Assuming the better-engineered hierarchy wins an M&A.
- Weakening the enterprise algorithm policy for one legacy device.
- Treating expiry as one person's mistake.
- Punishing the teams that created shadow CAs, which drives the next one underground.
- Planning only for availability DR and never rehearsing the trust-recovery path.

> **Note (source conflict):** the source suggests cross-signing a new root with the old when compromise is only *suspected*. Treat this cautiously: a signature from a key you cannot trust extends trust in it, and it does not help relying parties that must stop trusting the old key. A clean-ceremony new root distributed through an out-of-band trust-store update is the safer default; cross-signing only buys a transition window for clients that cannot yet receive the new anchor, and only if the risk is explicitly accepted.

## Interview questions
1. **An unknown expired cert caused an outage. Response and prevention?** Fix and verify with a handshake; blameless postmortem; layered prevention (alerts to teams, shorter validity, automation, ownership, synthetic monitoring, platform ownership).
2. **Merging two companies' CA hierarchies?** Inventory, bridge or cross-certify with scoped trust, standardise policy, consolidate last. Whose root wins is rarely the real question.
3. **Suspected intermediate key exposure?** Contain immediately; map blast radius; if the root is clean, revoke and re-issue the intermediate under it; if the root is suspect, escalate to the root-compromise process; communicate in parallel; run a stricter ceremony for the replacement.
4. **Why do air-gapped devices need a different renewal strategy?** Automated protocols need connectivity. Use deliberate extended validity with compensating controls, audited manual renewal, or pre-issuance.
5. **Scale issuance for a mesh spike?** Tier CAs, cache, size HSMs to the measured ceiling, add backpressure, load-test, spread renewal jitter.
6. **Fix shadow PKI without a policy memo?** Owner with authority, amnesty discovery, make the central path fast and self-service, migrate like an M&A, annual rescans.

## Recap
- At scale, automate or have outages.
- Treat suspected CA compromise as compromised; contain, then investigate.
- M&A: bridge, then standardise, then consolidate.
- Quarantine legacy and offline exceptions; do not lower the global floor.
- Regional intermediates reconcile residency with one global root.
- Expiry outages are systemic; fix ownership, monitoring and automation together.
- Shadow PKI means the sanctioned path is too slow.

Related: key custody in [11-hsm.md](11-hsm.md), operations in [14-pki-operations.md](14-pki-operations.md), threat view in [13-threat-modeling.md](13-threat-modeling.md).

## Sources
- `PKI/chapters/part10-enterprise-challenges/12-enterprise-challenges.md` sections 12.2 and 12.7, 12.9 (read in full); 12.3-12.6, 12.8 (read in full in the gap pass); 12.1, 12.11 (gap pass); 12.10 Q3; 12.12; Summary.
