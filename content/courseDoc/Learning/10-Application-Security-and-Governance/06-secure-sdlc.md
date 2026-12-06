# Secure SDLC (SSDLC)

## Why it matters
Fixing a design flaw after release costs far more than fixing it at requirements or design time. A secure SDLC embeds named security activities, owners and deliverables in every phase so that security is a process, not a final gate.

## Core ideas
- **Shift left**: move security work earlier (requirements, design, code review, CI) instead of waiting for penetration testing.
- **Phase / activity / owner / deliverable**: the source image defines nine phases, each with activities, how they are done, who owns them and what evidence results.
- **Security gate**: a release checkpoint where findings are reviewed and either fixed or formally risk-accepted.
- **Security champions** (source slides): engineers embedded in teams who ask design-time questions about authorization, data exposure and threat modeling.
- **Defence in depth through the pipeline**: SAST, SCA, secret scanning, container and IaC scans in build; DAST, IAST, pen test and fuzzing in test.

## How it works

![Secure SDLC: phases, activities, how, owners and deliverables](assets/secure-sdlc-phases-activities-deliverables.png)

The image is a large table with nine phases down the left and columns for activity, what is done, how, primary owner and deliverables. It is summarised below.

| Phase | Key activities (how) | Typical owner | Deliverables |
|---|---|---|---|
| 1 Requirements | Security requirements gathering (stakeholder workshops, PCI DSS/HIPAA/GDPR/ISO 27001 review, data classification); asset identification; initial security risk assessment | Business analyst, product owner, security architect | Security requirements spec, compliance matrix, data classification, asset inventory, initial risk register |
| 2 Design and architecture | Architecture review (trust boundaries, authz flow); threat modeling (DFD, STRIDE, attack trees, MITRE ATT&CK, DREAD/CVSS); security design review (sessions, OAuth/OIDC, JWT, encryption, secrets, rate limits, CSRF/XSS protections); control selection (WAF, MFA, RBAC, CSP, HSTS, mTLS, PKCE) | Security architect | Architecture review report, threat model, security design document, control matrix |
| 3 Development | Secure coding (OWASP ASVS, OWASP Top 10, CERT secure coding); secure code review (SQLi, XSS, SSRF, CSRF, hard-coded secrets, insecure deserialization); secret management (vault, cloud secrets manager); dependency management (SCA, CVE monitoring, license validation) | Developers, champions, DevOps | Secure source code, code review report, secure secret storage, dependency scan report |
| 4 Build / CI-CD | SAST; SCA (Maven, npm, pip, Docker dependencies); secret scanning of repos; container image scanning; IaC scanning (Terraform, Kubernetes manifests) | DevSecOps | SAST, SCA, secret, container and IaC reports |
| 5 Testing | DAST; IAST; penetration testing; API security testing (JWT, OAuth flows, BOLA, rate limiting, mass assignment, injection); fuzz testing | Security testers, pen testers, QA | DAST, IAST, pen test, API assessment and fuzzing reports |
| 6 Release | Security gate review (no open Critical/High unless risk-accepted); formal risk acceptance | Security architect, release manager, business owner | Security sign-off, risk acceptance record |
| 7 Deployment | Secure configuration (CIS benchmarks, hardened OS, TLS, Kubernetes); IAM least privilege; secrets and certificate deployment (KMS, HSM, vault, automated rotation); WAF and network security | Infrastructure, cloud/IAM, DevOps, network security | Hardened environment, IAM configuration, key management, protected production |
| 8 Operations | Security monitoring (SIEM); incident response; vulnerability management; patch management; logging and auditing | SOC, incident response, infrastructure | Monitoring dashboard, incident reports, vulnerability dashboard, patch report, audit logs |
| 9 Maintenance | Periodic threat modeling (repeat STRIDE after major changes); security review of changes; compliance audit; lessons learned | Security architect, compliance, security team | Updated threat model, review report, audit report, improvement plan |

```mermaid
flowchart LR
  R[Requirements] --> D[Design and threat model] --> C[Code and review] --> B[Build: SAST SCA secrets IaC]
  B --> T[Test: DAST IAST pen test fuzz] --> G{Release gate}
  G --> P[Deploy hardened] --> O[Operate: monitor respond patch] --> M[Maintain: re-model, audit, learn]
  M --> R
```

## Example

Wiring phase 4 into CI (illustrative GitHub Actions job; tool choices are examples, not mandated by the source):
```yaml
jobs:
  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Dependency scan (SCA)
        run: trivy fs --exit-code 1 --severity HIGH,CRITICAL .
      - name: Secret scan
        run: gitleaks detect --no-banner
```
The gate rule ("fail the build on Critical/High") implements the phase 6 "no open Critical/High without risk acceptance" criterion. Pin tool versions rather than pulling "latest" (see [incident lessons](10-security-incident-lessons.md)).

## Pitfalls and misconceptions
- Running SAST/DAST and calling it a secure SDLC. Without requirements, threat modeling and design review you catch only implementation bugs.
- Treating the gate as a veto at the end. Unresolved risks need a named owner and a formal acceptance record.
- SAST, DAST and IAST are not interchangeable: SAST reads source, DAST attacks a running app from outside, IAST instruments the running app.
- Tool output without triage floods teams. Prioritise by exploitability, reachability and exposure.
- Skipping the maintenance phase: new features and dependencies invalidate the old threat model.
- Scanners miss authorization and business-logic flaws (BOLA, BFLA); these need human review and design-time questions. See [OWASP API Top 10](03-owasp-api-top-10-part1.md).
- Secrets scanning after the fact is not enough; a leaked secret must be rotated, not just removed from the repo.

## Interview questions
1. **What is shift left?** Doing security activities earlier (requirements, design, code, CI) where defects are cheaper to fix.
2. **What security activities belong in design?** Architecture review, threat modeling (STRIDE), security design review, control selection.
3. **SAST vs DAST vs IAST vs SCA?** SAST static source analysis; DAST black-box runtime testing; IAST agent-based runtime analysis; SCA finds vulnerable and non-compliant third-party components.
4. **What is a security gate?** A release checkpoint that blocks on unresolved Critical/High findings unless the business formally accepts the risk.
5. **How do you keep a threat model current?** Re-run it after major architectural changes and new features; track outcomes in the maintenance phase.

## Recap
- Nine phases: requirements, design, development, build/CI-CD, testing, release, deployment, operations, maintenance.
- Each has an owner and a deliverable that serves as audit evidence.
- Threat modeling sits in design and recurs in maintenance.
- Build stage automates SAST, SCA, secrets, container and IaC scans.
- The release gate ties findings to risk acceptance.
- Lessons learned feed the next cycle.

## Sources
- `secImg/SecureSDLC.png` (full image table)
- `OWASP-API-Security-Top-10.pdf` pp.30-31 ("Shift Left", "Defense in Depth")
- Cross-links: [Threat modeling with STRIDE](02-threat-modeling-stride.md), [Architecture and design patterns](../09-Architecture-and-Design-Patterns/)
