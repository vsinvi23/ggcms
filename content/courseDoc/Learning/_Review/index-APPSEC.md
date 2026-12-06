# Module 10: Application Security and Governance (index fragment)

## Concept docs (recommended reading order)
1. [01-security-fundamentals.md](01-security-fundamentals.md) - CIA, threat/vulnerability/risk, AAA, Zero Trust, attack surface reduction, crypto primitive picker, password storage.
2. [02-threat-modeling-stride.md](02-threat-modeling-stride.md) - DFDs and trust boundaries, STRIDE table (property violated, controls), attack chains.
3. [03-owasp-api-top-10-part1.md](03-owasp-api-top-10-part1.md) - OWASP API Security Top 10 (2023) list; API1 to API5 with vulnerable example, fix and test idea.
4. [04-owasp-api-top-10-part2.md](04-owasp-api-top-10-part2.md) - API6 to API10 plus defence in depth and common mistakes.
5. [05-web-security-basics.md](05-web-security-basics.md) - XSS (stored, reflected, DOM) and CSRF, with defences and cookie settings.
6. [06-secure-sdlc.md](06-secure-sdlc.md) - nine-phase secure SDLC with owners, tooling (SAST/SCA/DAST/IAST) and deliverables.
7. [07-microservice-api-authentication-patterns.md](07-microservice-api-authentication-patterns.md) - Basic, IP allowlist, OAuth, JWT, HTTP signatures for microservices, with corrections to the source paper.
8. [08-vulnerability-disclosure.md](08-vulnerability-disclosure.md) - coordinated disclosure workflow, roles, CVE and regulatory tracks, evidence package.
9. [09-open-source-governance-and-licensing.md](09-open-source-governance-and-licensing.md) - license families, GPL obligations, OWASP OSS Top 10, SBOM/SCA, building an OSS policy.
10. [10-security-incident-lessons.md](10-security-incident-lessons.md) - Log4Shell, XZ Utils, default credentials, AI agent on endpoint, compromised CI scanner.
11. [11-cloud-security-essentials.md](11-cloud-security-essentials.md) - shared responsibility, IAM, private by default, secrets, top cloud exposures.
12. [12-security-interview-cheatsheet.md](12-security-interview-cheatsheet.md) - revision tables and model answers.

## Suggested study path
- Start with 01 and 02 to get the vocabulary (CIA, AAA, STRIDE) and a method for reasoning about designs.
- Read 03 and 04 next and practise writing a vulnerable example, a fix and a test for each of the ten API risks.
- Add 05 and 07 for browser and token-based authentication details; pair with the Identity module (`../08-Identity-OAuth-OIDC/`) and Cryptography module (`../06-Cryptography-Engineering/`).
- Read 06 to see where each activity fits in a delivery pipeline, then 09 and 10 for supply-chain and governance.
- Use 08 for the process side of handling reports; use 11 for the cloud configuration baseline.
- Finish with 12 as a revision sheet and rehearse the model answers aloud.
