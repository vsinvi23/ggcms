# Security interview cheat sheet

## Why it matters
A compact revision sheet for application-security and security-architecture interviews. It restates the module's key mappings so you can answer quickly and then go deep on any item by following the links.

## Core ideas

**Golden principles** (from the handbook image): least privilege, defence in depth, fail secure (default deny), assume breach, secure by design, continuous monitoring. Mindset line: "think like an attacker, then design like a defender."

**Primitive picker**

| Need | Use |
|---|---|
| Hide data | Encryption (AES-GCM / ChaCha20-Poly1305) |
| Detect change | Hash (SHA-256/384, SHA-3) |
| Change + sender authenticity (shared secret) | HMAC-SHA256 |
| Change + identity + non-repudiation | Signature (RSA-PSS, ECDSA, Ed25519) |
| Passwords | Argon2id / bcrypt / scrypt, unique salt |
| Key agreement | ECDH, ephemeral, forward secrecy |

**STRIDE to property to control**

| Threat | Property | Typical control |
|---|---|---|
| Spoofing | Authentication | MFA, mTLS |
| Tampering | Integrity | Signatures, validation, TLS |
| Repudiation | Non-repudiation | Immutable audit logs |
| Information disclosure | Confidentiality | Encryption, least privilege |
| Denial of service | Availability | Rate limits, DDoS protection |
| Elevation of privilege | Authorization | Least privilege, RBAC/ABAC |

**OWASP API Security Top 10 (2023)**: API1 BOLA, API2 Broken Authentication, API3 BOPLA, API4 Unrestricted Resource Consumption, API5 BFLA, API6 Unrestricted Access to Sensitive Business Flows, API7 SSRF, API8 Security Misconfiguration, API9 Improper Inventory Management, API10 Unsafe Consumption of APIs.

**OWASP Top 10 (web), as shown in the handbook image (2021 edition)**: A01 Broken Access Control, A02 Cryptographic Failures, A03 Injection, A04 Insecure Design, A05 Security Misconfiguration, A06 Vulnerable and Outdated Components, A07 Identification and Authentication Failures, A08 Software and Data Integrity Failures, A09 Security Logging and Monitoring Failures, A10 Server-Side Request Forgery. A source training deck refers to a newer 2025 edition; check the current OWASP list before quoting numbers.

## How it works

**Answer pattern for "how would you secure X?"**
1. Name the asset and trust boundaries.
2. Walk STRIDE over the flows.
3. Pick preventive plus detective controls.
4. Say how you would test it.
5. Map to OWASP (API Top 10 for APIs).

**Quick fixes you should be able to state**
- BOLA/IDOR: server-side ownership check on every object access.
- Mass assignment: DTO allowlists, reject unknown fields.
- XSS: contextual output encoding, CSP, HttpOnly cookies.
- CSRF: anti-CSRF token, SameSite cookies, no state change on GET.
- SSRF: allowlist, block private/metadata addresses, IMDSv2.
- SQL injection: parameterized queries.
- Brute force: rate limit per account and per IP, lockout/backoff, MFA.
- Session: HttpOnly, Secure, SameSite cookies; short idle timeout; regenerate session ID after login; invalidate on logout; never put tokens in URLs.
- JWT: fixed algorithm, verify signature, `iss`, `aud`, `exp`, short expiry; prefer RS256/ES256 for multi-party verification.
- Secrets: vault, runtime injection, rotation; never in Git or CI variables.
- Dependencies: SCA, SBOM, pin versions/digests, delay new releases, track licenses.

## Example

Model answer, "Design secure authentication for a public API": OAuth 2.0 authorization code with PKCE for user clients and client credentials for services; short-lived JWT access tokens validated at the gateway and again in each service (fixed algorithm, `iss`, `aud`, `exp`, scope); refresh token rotation; rate limits and lockout on login; MFA for privileged operations; object-, property- and function-level authorization checks server-side; logging into a SIEM; two-user and role-swap tests in CI. Details: [OWASP API part 1](03-owasp-api-top-10-part1.md), [microservice authentication](07-microservice-api-authentication-patterns.md), [`../08-Identity-OAuth-OIDC/`](../08-Identity-OAuth-OIDC/).

## Pitfalls and misconceptions
- Reciting tool names without saying what they detect (SAST vs DAST vs IAST vs SCA).
- Confusing authentication with authorization, or encoding with encryption.
- Offering "WAF" as the answer to authorization or business-logic flaws.
- Forgetting detection and response (logging, SIEM, incident process).
- Ignoring licensing and governance when the question is about open-source use.
- Quoting unverified statistics.

## Interview questions
1. **CIA triad with one control each?** Confidentiality: encryption/RBAC; integrity: hashing/signatures; availability: redundancy/backups.
2. **What is Zero Trust in one sentence?** Never trust by network location; verify identity, device and context for every request, with least privilege.
3. **BOLA vs BFLA vs BOPLA?** Wrong object, wrong function, wrong property.
4. **How does a secure SDLC differ from "test before release"?** Security activities, owners and deliverables in every phase, starting at requirements and design.
5. **GPL vs MIT in a shipped product?** MIT needs attribution only; GPL requires releasing the complete corresponding source of the combined work on distribution.
6. **Someone reports a vulnerability in your product. What happens?** Intake with evidence, triage (real, affected, urgent), engineering impact and fix, CVE/regulatory coordination as needed, synchronised disclosure artifacts, closure after the reporter loop is closed.
7. **A new critical library CVE is announced.** Use the SBOM to find affected builds, assess reachability, patch or mitigate, rotate exposed secrets, verify and communicate.

## Recap
- Map every control to a property and every threat to STRIDE.
- Authorization failures dominate API risk.
- Know the 2023 API Top 10 names in order.
- Know the fixes and a test for each.
- Supply chain: inventory, pin, verify, delay.
- Secrets: vault, short-lived, rotate.
- Always add how you detect and respond.

## Sources
- `secImg/Sec_Concept.png`, `SecuirtyIntroduction.docx`, `OWASP-API-Security-Top-10.pdf`, `secImg/Stride_Relstionship_prop.png`; synthesis of docs 01 to 11 in this module.
- Cross-links: [Security fundamentals](01-security-fundamentals.md), [Threat modeling](02-threat-modeling-stride.md), [Cloud security](11-cloud-security-essentials.md)
