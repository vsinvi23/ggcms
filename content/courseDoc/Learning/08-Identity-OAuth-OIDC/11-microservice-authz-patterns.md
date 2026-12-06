# Authentication and authorization patterns in microservices

## Why it matters
Once OAuth or OIDC has authenticated a user at the edge, dozens of internal services still need to know who is calling and whether they may do the thing. A survey of the research literature (Barabanov and Makrushin) classifies the patterns and gives recommendations that map directly onto API gateway, service mesh and policy-engine decisions.

## Core ideas
The survey splits the problem into four sub-functions: edge-level authorization, service-level authorization, external entity identity propagation and service-to-service authentication.

- **Edge-level authorization:** the API gateway checks the access token and coarse permissions for all downstream services.
- **Service-level authorization:** each microservice enforces its own, finer-grained rules.
- **External entity identity propagation:** passing the end user's identity (ID, roles, groups) down the call chain.
- **Service-to-service authentication:** proving which service is calling (mTLS or tokens).
- **NIST access control functional points:**

| Point | Role |
|---|---|
| PAP (Policy Administration Point) | Create, manage, test rules |
| PDP (Policy Decision Point) | Evaluate policy and return a decision |
| PEP (Policy Enforcement Point) | Enforce the decision at the resource |
| PIP (Policy Information Point) | Supply attributes the PDP needs |

- **Defence in depth:** enforce at several layers, not a single gate.

## How it works
### Edge-level authorization
The gateway authenticates the external caller (token in `Authorization` or `Cookie`, or mTLS) and enforces authorization centrally. Drawbacks per the survey:
- Rules become hard to manage with many roles.
- The gateway becomes a single point of decision, against defence in depth.
- Operations teams usually own the gateway, so developers cannot change authorization quickly.
- Internal services must not be reachable directly (gateway bypass); use mutual authentication and network controls.

In most systems teams combine coarse checks at the edge with fine checks in the service.

### Service-level patterns

```mermaid
flowchart LR
  subgraph Decentralized
    S1[Service: PDP + PEP in code]
  end
  subgraph CentralPDP[Centralized, single PDP]
    S2[Service PEP] -->|network call| P[Central PDP]
    PAP2[PAP] --> P
  end
  subgraph EmbeddedPDP[Centralized, embedded PDP]
    S3[Service PEP] --> E[PDP library or sidecar]
    PAP3[PAP / policy repo] -->|distribute rules + data| E
  end
```

| Pattern | Scalability | Latency | 3rd-party dependency | Change rules at runtime |
|---|---|---|---|---|
| Decentralized (rules in service code) | Low | Low | None | No |
| Centralized, single PDP | High | High (network call; mitigate with decision caching) | Yes | Yes |
| Centralized, embedded PDP (library or sidecar) | High | Low | Yes | Yes |

1. **Decentralized:** each team codes PDP and PEP in the service. Very domain-specific and fine-grained, but error-prone, needs code changes and regression tests for every rule change, and is hard to audit.
2. **Single central PDP:** rules defined in the PAP and evaluated centrally; services call the PDP. Benefits: change policy without redeploying services, discoverable policy, anomaly response. Costs: added latency, PDP must be highly available. Cache decisions with care: stale decisions can apply outdated rules. Languages: XACML and NGAC; the survey notes XACML largely failed on complexity.
3. **Embedded PDP:** rules defined centrally but stored and evaluated next to the service (in-memory library or service-mesh sidecar), updated by polling or publish-subscribe. Low latency, resilient. The survey's example is an Open Policy Agent-style architecture: policy portal and repository, data aggregator, distributor, PDP library.

Survey recommendation: externalise authorization from code using a policy language; prefer **centralized with embedded PDP** for service-level authorization, run it as a platform capability owned by a platform security team, use widely adopted components rather than a custom engine, and keep a checklist for business rules that cannot be expressed centrally. Enforce at three layers: gateway (coarse), service via shared library (fine) and business code (domain-specific). Run policy through formal development, approval and roll-out.

### External entity identity propagation
- **Pass the original access token down.** Simplest, but the survey calls it highly insecure: token leakage risk, internal services must understand every external token type (JWT, cookie, OIDC), and the token is valid for many services.
- **Plain or self-signed identity structure** (for example a JSON header with user ID or a self-signed JWT). Only for a fully trusted environment because any compromised or malicious service can set any user ID or role.
- **Identity structure signed by a trusted issuer:** the edge verifies the external token, creates an internal structure (example from the survey: a "Passport" structure with user ID and attributes protected by HMAC) and forwards it. Internal services read it, optionally pass it on, and never expose it outside. This is external-token-agnostic and centralisable.

Survey recommendations: decouple external tokens from the internal representation; edge verifies and issues the internal token; sign it (symmetric or asymmetric); make it extensible; never leak it to browsers or external devices.

### Service-to-service authentication
- **mTLS:** each service has a key pair and certificate, usually from an internal PKI. Gives identity, confidentiality and integrity. Challenges: key provisioning and trust bootstrap, revocation, rotation. Survey: the most popular option and recommended; make it a platform-level solution (often a service mesh), not custom code. See [../07-PKI-and-Certificates/](../07-PKI-and-Certificates/).
- **Token-based (JWT):** service obtains a token from a security token service with its own credentials and attaches it to calls; works over TLS. In OAuth terms: client credentials ([04](04-client-credentials-and-device-flow.md)) or token exchange with a narrow audience ([06](06-token-lifecycle-refresh-and-extension-grants.md)).
- **Network segmentation only ("trust the network"):** not accepted as primary control; use as a secondary layer.

The threat-model diagram's API-to-API boundary lists service impersonation, token forwarding, lateral movement and over-privileged tokens, with controls mTLS, SPIFFE/SPIRE service identity, token exchange and audience-restricted tokens ([09](09-oauth-threat-model.md)).

## Example
Token flow through a gateway and two services:

```text
Client --(access token, aud=api)--> API gateway
Gateway: validate JWT (iss, aud, exp, signature), coarse scope check
Gateway --(mTLS + signed internal identity token: sub, roles, tenant, short exp)--> Orders service
Orders service: embedded PDP decides "can sub read order 42?" using policy + attributes
Orders service --(mTLS + token exchange, aud=payments)--> Payments service
```

A policy decision input and result for an embedded PDP (JSON, generic shape):

```json
{ "input": { "subject": {"id": "u-1", "roles": ["support"]}, "action": "read",
             "resource": {"type": "order", "id": "42", "tenant": "t-9"} } }
{ "result": { "allow": true } }
```

Further reading kept from the source "Underprotected APIs - links" file: the OWASP REST Security Cheat Sheet at `https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html`.

## Pitfalls and misconceptions
- **Gateway-only authorization.** Anything that reaches a service directly bypasses it; also coarse rules miss object-level checks (BOLA/IDOR).
- **Forwarding the user's access token to every service.** Expands the blast radius; use audience-restricted exchanged tokens or an internal identity token.
- **Trusting identity headers** (`X-User-Id`) from any peer; require mTLS and a signed structure.
- **Caching PDP decisions too long** gives stale permissions after role revocation.
- **Hard-coded authorization in each team's code** scales badly and cannot be audited.
- **Custom PDP and custom mTLS stacks** require deep crypto expertise and have no community support.
- **Skipping internal TLS** because "the network is private".
- The paper is a 2020-era literature survey and is not a standard; treat its recommendations as design guidance. [added background]

## Interview questions
1. **Where do you enforce authorization in a microservice system?** Coarse at the gateway, fine in each service through a shared library or sidecar PDP, and business-specific rules in code (defence in depth).
2. **Embedded versus central PDP?** Embedded has low latency and no runtime network dependency; central has simpler operation but adds latency and an availability dependency unless cached.
3. **How do you propagate user identity between services?** Edge verifies the external token and issues an internal signed identity structure; services forward it and never expose it externally.
4. **mTLS or JWT for service-to-service?** mTLS is the most common and gives transport identity; tokens carry caller ID and permissions at the app layer. Many systems use mTLS plus tokens.
5. **Why not forward the original access token everywhere?** Leakage, coupling to external token formats and over-broad validity.

## Recap
- Four sub-functions: edge authz, service authz, identity propagation, service-to-service auth.
- Layered authorization: gateway, shared library or sidecar, business code.
- Recommended: central policy definition with embedded PDP evaluation.
- Propagate identity as a signed internal token, not the raw external token.
- mTLS (platform-provided) for service identity; token exchange for audience scoping.
- Avoid custom, per-team authorization and unsigned identity headers.

## Sources
- `secImg/owasp/AUTHENTICATION+AND+AUTHORIZATION+IN+MICROSERVICE-BASED+SYSTEMS-+SURVEY+OF+ARCHITECTURE+PATTERNS.pdf` (sections 1-3, pages 1-10; section 4 related work and references skimmed only)
- `secImg/owasp/Underprotected+APIs+-+links.docx` (one useful link; duplicate "(1)" copy)
- `secImg/OauthThreatModel.png` (API-to-API boundary)
