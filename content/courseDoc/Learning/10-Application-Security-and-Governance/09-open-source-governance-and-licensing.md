# Open-source governance, licensing and supply-chain risk

## Why it matters
Most modern codebases are mostly open-source code. That brings three kinds of risk: security (known and unknown vulnerabilities, compromised packages), legal (license obligations), and operational (unmaintained projects). A written policy plus automated tooling turns this from ad hoc decisions into a managed process. This is general engineering background, not legal advice.

## Core ideas

**License families**

| Family | Examples | Core obligation |
|---|---|---|
| Public domain / zero clause | CC0 | None; user takes all risk |
| Permissive | MIT, BSD (2/3-clause), Apache 2.0 | Keep copyright and license notice; may be used in closed-source products |
| Weak copyleft | LGPL, MPL 2.0 | Changes to the licensed component stay under the same license; you may link or combine with proprietary code |
| Strong copyleft | GPL v2/v3 | Distributing a work that includes or is based on GPL code requires the complete corresponding source under GPL |
| Network copyleft | AGPL | Like GPL, plus users interacting over a network can request the source of a modified version |

Per-license points from the source:
- **MIT**: simplest; include license text and copyright notice.
- **BSD**: 2-clause (simplified), 3-clause (adds non-endorsement), original 4-clause (adds advertising clause, incompatible with copyleft licenses). No patent grant.
- **Apache 2.0**: include license, attribution and notices of modification; includes an explicit patent grant; no use of the foundation's name or logo to suggest endorsement. Compatible with GPLv3, not with GPLv2 (patent clause).
- **GPL**: obligations are triggered by **distribution**, not by use. "Complete and corresponding source code" includes build scripts and configuration needed to rebuild the delivered binary; obfuscation is not allowed. A written offer for source must stay valid for at least three years and anyone may request it. GPLv3 adds an explicit patent license and a cure period after violation (source: up to 30 days for first-time offenders) where GPLv2 termination is automatic.
- **LGPL**: dynamic linking permitted; users must be able to modify the library and relink; give notice and license copy.
- **MPL 2.0**: file-level copyleft; modified MPL files stay MPL and source must be available; new separate files need not be.
- **AGPL**: closes the "ASP loophole" where SaaS providers run modified GPL code without distributing it.
- **Open source vs free software**: free software emphasises four user freedoms (run, study, modify, share); "free as in speech, not free beer"; freeware is simply no-cost software, usually without source.
- **Dual licensing**: the same product offered under a commercial license and an open-source license (the source cites a database product and a PDF library); choose the version matching your use case.
- **Re-licensing** needs consent of all copyright holders; with many contributors it can take years (the source cites several projects as examples).

**OWASP Top 10 risks for open source software** (names as in the source):

| ID | Risk | Mitigation themes |
|---|---|---|
| OSS-RISK-1 | Known Vulnerabilities | SCA in CI/CD; prioritise using known-exploited (CISA KEV) and exploit-prediction (EPSS) data and reachability |
| OSS-RISK-2 | Compromise of a Legitimate Package | Verify maintainers, access control, supply-chain frameworks |
| OSS-RISK-3 | Name Confusion Attacks | Typosquatting/brand-jacking detection, naming verification |
| OSS-RISK-4 | Unmaintained Software | Evaluate project health, maintainers, release cadence |
| OSS-RISK-5 | Outdated Software | Automate updates, audit dependencies |
| OSS-RISK-6 | Untracked Dependencies | SCA and SBOM |
| OSS-RISK-7 | License and Regulatory Risk | Document licenses, avoid unlicensed components |
| OSS-RISK-8 | Immature Software | Assess maturity, use OpenSSF Scorecard |
| OSS-RISK-9 | Unapproved Change (Mutable) | Immutable identifiers, verify signatures/digests |
| OSS-RISK-10 | Under/Over-Sized Dependency | Minimal, well-scoped components |

## How it works

**Building an OSS policy** (source):
1. Identify stakeholders early: developers, IT, team managers, legal, architects, and an executive approver; include sceptics.
2. State goals and scope: what is covered, which licenses are allowed for which use (internal vs shipped), who owns the policy (usually a review board) and how exceptions work.
3. Define sourcing and selection: approved repositories, who may download, an approval process for new components, and criteria (code quality, support, maturity, community, governance).
4. Define support and maintenance: who follows security advisories, how new versions are evaluated, limit the number of versions in use (ideally one or two), how bugs are reported and whether employees may contribute upstream.
5. Define how to open-source your own project: goals, resources, governance, license choice, contribution guidelines, legal and technical review (remove internal dependencies and comments).
6. Approval request content: requester, package and version, source, licenses, business reason, platform, integration and modification plan, distribution plan, support and update plan.
7. Audit: compile a list of known OSS use, scan code (fingerprint scanners can miss modified or stripped code and give false positives), analyse licenses with legal and developers, then plan remediation (provide source, add notices, update the EULA, or replace the component).
8. Align with related policies and standards: OWASP Software Component Verification Standard (SCVS), SLSA, IP and privacy policies.

**Tooling**
- **SBOM** (software bill of materials): a machine-readable inventory of components. Formats: CycloneDX and SPDX.
- **SCA** (software composition analysis): identifies dependencies (including transitive), checks them against vulnerability and license data, and reports policy violations. Methods: manifest scanning (for example `package-lock.json`), binary scanning of build artifacts (reflects what actually ships), or both.
- **Package URL (purl)** gives a uniform component name across ecosystems.

![OWASP Dependency-Track project view with component list, versions, licenses and risk scores](assets/dependency-track-component-view.png)

The screenshot shows a sample npm project (1,360 components) in Dependency-Track: summary counts of findings by severity at the top, tabs for Components, Audit Vulnerabilities and Policy Violations, and a table listing component, version, license (for example MIT, LGPL, ISC), risk score and vulnerability counts.

## Example

purl identifiers from the source and a CycloneDX-style SBOM fragment:
```text
pkg:npm/react@17.0.1
pkg:maven/org.springframework/spring-core@5.3.4?packaging=jar
pkg:pypi/flask@2.0.1
```
```json
{
  "bomFormat": "CycloneDX",
  "specVersion": "1.5",
  "components": [
    {"type": "library", "name": "react", "version": "17.0.1",
     "purl": "pkg:npm/react@17.0.1",
     "licenses": [{"license": {"id": "MIT"}}]}
  ]
}
```
Policy check example: a CI gate that fails if SCA reports a GPL-family license on a component that is statically linked into a distributed product, or a Critical vulnerability that is in the CISA KEV catalog.

## Pitfalls and misconceptions
- "We only use it internally/as a service, so GPL does not apply." GPL triggers on distribution; AGPL also triggers on network use of a modified version. Check which license applies.
- "A written offer for source is a loophole." It only time-shifts the obligation (at least three years, open to any requester) and is costly.
- "Scanners solve compliance." Scanners help, but run too late or too early on their own; they need a governance program and legal review.
- "Open source is safe because many eyes review it." Review depth varies enormously; see [incident lessons](10-security-incident-lessons.md).
- Allowing every team to pull any package leads to many versions of the same component and repeated evaluation effort. A fully curated internal mirror has its own maintenance burden and often falls out of date.
- License compatibility: GPLv3 can combine with Apache 2.0 (the result is GPLv3); Apache 2.0 and GPLv2 are incompatible; 4-clause BSD is incompatible with copyleft licenses.
> **Note (source conflict):** in the OSS-RISK-4 example the source says the Apache Struts component behind the 2017 Equifax breach "was unmaintained". Struts was actively maintained and a fix had been released before the breach; the failure was not applying it promptly. In the OSS-RISK-3 example it describes the `event-stream` npm incident as typosquatting by an "event-streams" package. As publicly reported, `event-stream` was compromised after a new maintainer was given control and added a malicious dependency; it was a maintainer-trust/package-compromise case (closer to OSS-RISK-2). Verify against primary reports before quoting either.
> **Note (source conflict):** the source's Oracle v. Google paragraph says the Java API was "licensed under GPLv2". The dispute concerned copyright in the Java API declarations; the US Supreme Court ruled (6-2) that Google's use was fair use. Treat the source's licensing description as inaccurate.
- Statistics in the source (percentage of code that is open source, share of codebases with high-risk vulnerabilities) come from a vendor report and are quoted per source, not verified here. Examples without named incidents (the healthcare input-validation case, the unnamed 2019 GPL litigation, the "popular Python library" hijack) cannot be checked from the source; do not repeat them as facts.

## Interview questions
1. **Permissive vs copyleft?** Permissive licenses (MIT, BSD, Apache) allow use in proprietary products with attribution; copyleft licenses (GPL, AGPL, weaker LGPL/MPL) require derived works or modifications to be shared under the same terms.
2. **What triggers GPL obligations?** Distribution of the software (binary or source) to others, not private use.
3. **What is an SBOM and why do you need one?** An inventory of components and versions; lets you answer "are we affected?" when a new vulnerability appears and supports license compliance.
4. **How do you handle a transitive dependency vulnerability?** Identify it through SCA/SBOM, check reachability and exploitation status, upgrade or override the dependency, mitigate if no fix, and track to closure.
5. **What goes into an open-source policy?** Goals, scope, allowed licenses, approval process, sourcing criteria, support and update rules, contribution rules, audit, and ownership.

## Recap
- Two license buckets: permissive and copyleft (with weak/strong/network variants).
- GPL obligations attach on distribution; AGPL extends to network use.
- OWASP OSS Top 10 covers vulnerability, compromise, name confusion, maintenance, tracking, license, maturity, mutability, size.
- SBOM plus SCA plus an approval process is the working core of governance.
- Prefer binary-level scanning of what ships.
- Contribute fixes upstream rather than maintaining private forks.

## Sources
- `OSS Guidelines and Use.docx` (sections "Introduction", "Open Source License Categories", "Using Open Source Licenses Correctly", "Overview of OWASP Top 10 Risks for Open Source Software", "Managing open-source software risk", "Building an Open Source Policy"; image3 = Dependency-Track screenshot)
- Cross-links: [Security incident lessons](10-security-incident-lessons.md), [Secure SDLC](06-secure-sdlc.md), [Vulnerability disclosure](08-vulnerability-disclosure.md)
