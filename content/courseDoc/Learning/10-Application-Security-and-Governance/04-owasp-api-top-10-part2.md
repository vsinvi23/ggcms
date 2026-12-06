# OWASP API Security Top 10 (2023), part 2: API6 to API10

## Why it matters
The second half of the list moves from per-request authorization to business abuse, server-side request handling, configuration, inventory and trust in third parties. These are the risks scanners handle worst and design reviews handle best.

## Core ideas
Edition: OWASP API Security Top 10 - 2023, as in the source deck. The list and first five risks are in [part 1](03-owasp-api-top-10-part1.md).

| ID | Name | One line |
|---|---|---|
| API6:2023 | Unrestricted Access to Sensitive Business Flows | Legitimate flow, abused at scale by automation |
| API7:2023 | Server Side Request Forgery (SSRF) | API fetches an attacker-chosen URL from inside your network |
| API8:2023 | Security Misconfiguration | Defaults, debug, permissive CORS, missing headers |
| API9:2023 | Improper Inventory Management | Unknown, old or undocumented endpoints |
| API10:2023 | Unsafe Consumption of APIs | Over-trusting third-party API responses |

## How it works

### API6: Unrestricted Access to Sensitive Business Flows
**Description**: not a coding bug but a business-logic weakness. High-value flows (purchase, promotion, registration, voting) lack protection against automated abuse.

**Vulnerable example**: a checkout API for a limited-stock item with no per-account or per-device purchase limit; scalper bots buy everything in seconds. Others (source): promo and referral abuse via mass account creation, fake reviews and votes, account farming of free tiers.

**Fix**: device fingerprinting, CAPTCHA on high-risk steps, behaviour-based rate limiting (not just raw counts), multi-step verification for high-value actions, anomaly detection, server-side business-rule validation (for example one coupon per verified identity).

**Test idea**: write a script that performs the flow 1,000 times across fresh accounts and measure what stops it; test whether the limit holds when IP, user-agent and account change.

### API7: Server Side Request Forgery (SSRF)
**Description**: the API accepts a URL and makes a server-side request to it, letting the attacker reach internal services, loopback, or cloud metadata endpoints.

**Vulnerable example** (source): `/api/fetch-preview?url=...` pointed at the cloud instance metadata service; the server fetches it and returns IAM credentials to the attacker.
```python
# Vulnerable
@app.get("/preview")
def preview(url: str):
    return requests.get(url, timeout=5).text
```
**Fix** (source plus standard practice): allowlist schemes and domains; resolve the hostname and block private ranges (RFC 1918), loopback, link-local and metadata IPs; re-check after redirects and DNS rebinding [added background]; use IMDSv2 (token required) on AWS; never pass user-supplied URLs to internal HTTP clients unvalidated.
```python
from urllib.parse import urlparse
import ipaddress, socket

ALLOWED_HOSTS = {"images.example.com"}

def safe_target(url: str) -> bool:
    u = urlparse(url)
    if u.scheme != "https" or u.hostname not in ALLOWED_HOSTS:
        return False
    ip = ipaddress.ip_address(socket.gethostbyname(u.hostname))
    return not (ip.is_private or ip.is_loopback or ip.is_link_local)
```
(The DNS lookup must be pinned for the actual request to avoid rebinding; this snippet shows the policy, not a complete defence.)

**Test idea**: submit `http://127.0.0.1`, `http://169.254.169.254/`, internal hostnames, decimal/hex IP encodings, redirects to internal addresses, and a hostname that resolves to a private IP; all must be refused.

### API8: Security Misconfiguration
**Description**: insecure defaults and exposed internals.

**Examples** (source): Swagger/OpenAPI and debug endpoints reachable in production; permissive CORS; missing security headers; verbose errors with stack traces; weak or no TLS; default credentials.

**Fix and review checklist** (source): review gateway config (authentication enforced, TLS versions, CORS policy, IP allowlisting for admin routes, WAF coverage); confirm `/health`, `/metrics`, `/actuator`, Swagger UI and OpenAPI JSON are disabled or access-controlled in production; return generic errors and log details server-side only; automate security-header assertions in CI.

**Test idea**: crawl for known debug and documentation paths; send malformed input and confirm no stack trace; assert headers (for example `Strict-Transport-Security`, `X-Content-Type-Options`) in integration tests; send a cross-origin request from an untrusted origin and verify CORS rejects it.

### API9: Improper Inventory Management
**Description**: you cannot secure what you do not know exists. Shadow APIs, deprecated versions (`/v1` still live) and undocumented endpoints sit outside controls and monitoring.

**Vulnerable example**: `/api/v2/` enforces authentication and rate limits, but `/api/v1/` was never decommissioned and has neither.

**Fix** (source): discover endpoints from traffic analysis, gateway logs, code and network scans; record owner, purpose, authentication method, data sensitivity and consumers (no owner = high risk); require all APIs, including service-to-service, to route through the gateway; formal deprecation with end-of-life date and hard shutdown; alert on endpoints seen in traffic but missing from inventory.

**Test idea**: diff gateway/traffic logs against the OpenAPI inventory; probe older version prefixes and unlisted hosts or ports.

### API10: Unsafe Consumption of APIs
**Description**: your service trusts data or behaviour from third-party APIs more than from users.

**Examples** (source): a third-party response containing injection payloads (SQL injection, stored XSS, path traversal) that your app processes; API substitution via DNS poisoning or BGP hijack redirecting calls; data poisoning from a compromised upstream; blindly forwarding OAuth tokens to third parties. The source also cites a social-network platform whose API let apps harvest friends' data (~87M profiles via an app used by ~300,000 people, per source) as a trust failure in both directions.

**Fix**: treat third-party responses as untrusted input (validate and sanitize); enforce TLS and certificate validation, never disable it (certificate pinning is optional extra hardening); request minimal OAuth scopes and audit third-party app permissions; set timeouts and size limits on outbound calls.

**Test idea**: stub the upstream with a mock returning malicious or oversized payloads and verify the consumer rejects or escapes them; verify the client fails when the certificate is invalid.

## Example
Defense in depth for an API (source slide): perimeter (WAF, DDoS, IP filtering) -> API gateway (authentication, rate limit, schema validation, TLS) -> application logic (authorization, input validation, business rules) -> data layer (object ownership, tenant isolation, field-level access) -> observability (logging, alerting, anomaly detection). "No single control is sufficient; each layer catches what the layer above missed."

Common mistakes the source lists: trusting client-side authorization; returning excessive data; missing rate limiting; no API inventory; long-lived tokens; Swagger/OpenAPI exposed in production; missing tenant isolation; weak JWT validation; overprivileged APIs.

## Pitfalls and misconceptions
- Assuming a WAF stops business-flow abuse (API6); it cannot know the business rules.
- Blocklisting `localhost` for SSRF; attackers use alternative encodings, redirects, DNS rebinding.
- Hiding Swagger behind obscurity instead of access control.
- Believing internal APIs need no inventory or gateway; internal sprawl creates shadow APIs.
- Trusting responses from "partner" or "trusted" APIs.
- Treating a scanner pass as proof of safety: BOLA, BFLA and business-logic issues need human understanding of context and roles (source).

## Interview questions
1. **Why is API6 different from the others?** It is a business-logic abuse risk; the requests are valid but automated at harmful scale, so the controls are behavioural and business-rule based.
2. **How do you defend against SSRF?** Allowlist schemes/domains, block private/loopback/metadata addresses after DNS resolution and redirects, IMDSv2, no raw user URLs to internal clients.
3. **What is a zombie API and how do you handle it?** An old version still reachable without current controls; inventory, deprecate with an end-of-life date, and shut it down.
4. **What is API10?** Unsafe Consumption of APIs: trusting third-party API data and tokens without validation or least privilege.
5. **Which layers make up defense in depth for APIs?** Perimeter, gateway, application logic, data layer, observability.

## Recap
- API6 Sensitive Business Flows: limit and detect automation on high-value flows.
- API7 SSRF: validate outbound URLs strictly; protect metadata endpoints.
- API8 Misconfiguration: hardened defaults, no debug/docs in prod, generic errors, headers.
- API9 Inventory: discover, document, own, decommission.
- API10 Unsafe Consumption: validate third-party data, minimal scopes, TLS.
- Authorization failures (API1, 3, 5) remain the dominant class.

## Sources
- `OWASP-API-Security-Top-10.pdf` pp.20-31 (API6 to API10, common mistakes, defense in depth)
- Cross-links: [Cloud security essentials](11-cloud-security-essentials.md) for metadata and misconfiguration; [Architecture and design patterns](../09-Architecture-and-Design-Patterns/) for API gateway patterns
