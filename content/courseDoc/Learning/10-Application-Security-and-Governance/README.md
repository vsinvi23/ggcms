# Application Security and Governance: module guide

## Purpose and audience

Application security fundamentals, STRIDE, OWASP API Top 10, web security basics, secure SDLC, vulnerability disclosure, open-source governance, incident lessons and cloud security. Written for an engineer who owns the security of a product and its supply chain.

## Suggested study path

Read in this order. The link text is each document's title.

1. [Security fundamentals](01-security-fundamentals.md)
2. [Threat modeling with STRIDE](02-threat-modeling-stride.md)
3. [OWASP API Security Top 10 (2023), part 1: API1 to API5](03-owasp-api-top-10-part1.md)
4. [OWASP API Security Top 10 (2023), part 2: API6 to API10](04-owasp-api-top-10-part2.md)
5. [Web security basics: XSS and CSRF](05-web-security-basics.md)
6. [Secure SDLC (SSDLC)](06-secure-sdlc.md)
7. [Microservice API authentication patterns](07-microservice-api-authentication-patterns.md)
8. [Coordinated vulnerability disclosure](08-vulnerability-disclosure.md)
9. [Open-source governance, licensing and supply-chain risk](09-open-source-governance-and-licensing.md)
10. [Security incident lessons](10-security-incident-lessons.md)
11. [Cloud security essentials](11-cloud-security-essentials.md)
12. [Security interview cheat sheet](12-security-interview-cheatsheet.md)

## Prerequisites

Web and API development basics. Modules 06 and 08 supply the cryptography and identity detail that this module links to.

## Coverage and limits

Levels used in the review files: Full, Key sections, Headings only.

- Sources: SecuirtyIntroduction.docx, WebSecurity.docx, the OWASP API Security Top 10 deck, a coordinated vulnerability disclosure PDF, an OSS guidelines docx and a security incidents training PDF were read in full. A microservices API security paper was read as Key sections (Section VI; others skimmed).
- The Cloud Security Essentials PDF (16 pages) was read by **viewing rendered page images; no OCR was used**, and it is recorded as Key sections. No source in this module is left waiting for OCR.
- Not read by this module's agent: two microservice survey PDFs (assigned to modules 08 and 09). Statistics from the decks are kept "per source". The OWASP Web Top 10 2025 list is not reproduced because it is not in the sources.
- Cyber Resilience Act dates are not in the source; doc 08 tells the reader to verify.

## Source conflicts

7 groups of flagged conflicts (passwords, XSS, microservices paper, API deck facts, OSS incident descriptions, and others), listed in `_Review/APPSEC.md`, section "Source conflicts".

## Review files

Review files are in `_Review/`:

- [APPSEC.md](../_Review/APPSEC.md)
- [index-APPSEC.md](../_Review/index-APPSEC.md)
- [Start here: all modules](../00-START-HERE.md)
