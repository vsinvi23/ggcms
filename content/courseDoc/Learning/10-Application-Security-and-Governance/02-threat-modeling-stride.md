# Threat modeling with STRIDE

## Why it matters
Threat modeling finds design flaws before code exists, when fixes are cheapest. STRIDE gives a fixed checklist of six threat categories, each tied to one security property, so you can walk every element of a design and ask the same questions.

## Core ideas
- **Threat model**: a structured view of what you are protecting, who might attack it, how, and what stops them.
- **Data flow diagram (DFD)**: processes, data stores, external entities, data flows, and **trust boundaries** (where the level of trust changes, for example internet to DMZ, service to database).
- **STRIDE** (Microsoft): Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege.
- Each category is the opposite of a security property.

| STRIDE category | What it means | Property violated | Typical controls |
|---|---|---|---|
| **S**poofing | Pretending to be someone or something else | Authentication | MFA, strong passwords, mutual TLS and certificate validation, identity federation (OIDC/SAML), device and network verification |
| **T**ampering | Altering data or requests in transit or at rest | Integrity | Input validation and output encoding, TLS and encryption at rest, hashes and digital signatures, parameterized queries, change management and code review |
| **R**epudiation | Denying having performed an action | Non-repudiation / accountability | Centralised immutable logging, signatures and timestamps, audit trails, separation of duties, tamper-evident (WORM) storage |
| **I**nformation disclosure | Exposing information to unauthorised parties | Confidentiality | Data classification and minimisation, encryption in transit and at rest, secrets management, least-privilege access control, DLP, masking, tokenisation |
| **D**enial of service | Making a system unavailable to legitimate users | Availability | Rate limiting and throttling, DDoS protection/WAF, autoscaling and load balancing, resource quotas and circuit breakers, monitoring and alerting |
| **E**levation of privilege | Gaining more permissions than intended | Authorization | Least privilege, RBAC/ABAC, privileged access management, secure configuration and hardening, patching, anomaly monitoring |

(Table content from the STRIDE image; property names are the standard ones.)

## How it works

![STRIDE relationships, impacts, controls and security properties](assets/stride-relationships-controls-properties.png)

The image has four parts: a "STRIDE at a glance" table (meaning, property, impact), a hexagon diagram showing how threats feed each other around the goal "more access, more data, more control", a table of preventive and detective controls per threat, and a worked attack chain with real-world scenario mappings (stolen JWT, leaked cloud keys, SQL injection, phishing). Its key message: STRIDE threats are not independent; one weakness enables several.

Steps:
1. **Scope and assets**: what are you protecting (data, credentials, availability)?
2. **Draw the DFD** with trust boundaries. Include third-party integrations and APIs.
3. **Enumerate threats**: for each element and each flow crossing a boundary, ask which STRIDE categories apply. Typical applicability: external entities (S, R); processes (all six); data stores (T, R, I, D); data flows (T, I, D). [added background - this is the STRIDE-per-element convention]
4. **Rate risk**: DREAD or CVSS, or simple likelihood x impact. The SSDLC image names "STRIDE, attack trees, MITRE ATT&CK, abuse cases; rank using DREAD/CVSS".
5. **Choose mitigations** and map each threat to a control and an owner.
6. **Validate and repeat** after architectural changes.

```mermaid
flowchart LR
  U[User - external entity] -- HTTPS --> W[Web app process]
  subgraph TB1[Trust boundary: internal network]
    W -- SQL --> D[(Database)]
    W -- token --> I[Identity provider]
  end
```
Each arrow crossing the boundary gets the STRIDE questions: can the caller be spoofed, can the request be altered, is it logged, can it leak, can it be flooded, can it be used to escalate?

## Example

Attack chain on a web app (from the image): XSS steals a JWT from the browser (Information disclosure) -> attacker replays it as the user (Spoofing) -> alters a transfer request (Tampering) -> deletes logs to hide it (Repudiation) -> edits own role to admin (Elevation of privilege) -> disables fraud detection (Denial of service). The image maps a stolen JWT, leaked AWS keys, SQL injection and phishing to similar chains.

Breaking the chain: HttpOnly cookies or short-lived tokens bound to the client (stops the first link), signed and server-side-checked requests (T), append-only central logs (R), server-side role checks (E).

## Pitfalls and misconceptions
- Treating STRIDE as six unrelated checkboxes. Model how one flaw chains into others.
- Skipping trust boundaries; most findings live where data crosses them.
- Modelling only the happy path, not abuse cases.
- One-off modelling. The SSDLC image schedules re-modelling after major changes and new features.
- Confusing the property with the threat. Authentication is the property; spoofing is the threat.
- Listing threats without mapping each to a concrete mitigation and an owner.

## Interview questions
1. **Name STRIDE and the property each violates.** Spoofing/authentication, Tampering/integrity, Repudiation/non-repudiation, Information disclosure/confidentiality, Denial of service/availability, Elevation of privilege/authorization.
2. **How do you apply STRIDE?** Draw a DFD with trust boundaries, apply the six categories to each element and boundary-crossing flow, rate and mitigate.
3. **Which STRIDE categories does SQL injection map to?** Primarily Tampering and Information disclosure, and potentially Elevation of privilege (the image's chain lists Tampering, Disclosure, Elevation, Repudiation, DoS).
4. **Control for repudiation?** Centralised, tamper-evident audit logs with timestamps and signatures; separation of duties.
5. **When do you threat model?** At design time and again after significant architectural changes.

## Recap
- STRIDE = six threats, each opposing one security property.
- Start from a DFD with trust boundaries.
- Pair every threat with a preventive and a detective control.
- Threats chain; defend in layers.
- Re-run the model when the architecture changes.
- Tooling note: Microsoft Threat Modeling Tool (.tm7) automates STRIDE per element.

## Sources
- `secImg/Stride_Relstionship_prop.png` (root `Stride.png` is byte-identical, same MD5)
- `secImg/SecureSDLC.png` (Design and Maintenance phases)
- Cross-links: [Secure SDLC](06-secure-sdlc.md), [Architecture and design patterns](../09-Architecture-and-Design-Patterns/)
