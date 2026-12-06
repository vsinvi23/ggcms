# OWASP API Security Top 10 (2023), part 1: API1 to API5

## Why it matters
APIs expose business logic and data directly, so most serious API flaws are authorization failures: the caller is authenticated but the server does not check what they may do. This part covers the first five risks; [part 2](04-owasp-api-top-10-part2.md) covers API6 to API10.

## Core ideas
The source deck is the **OWASP API Security Top 10 - 2023** edition, and the names below match that edition. The full list:

| ID | Name |
|---|---|
| API1:2023 | Broken Object Level Authorization (BOLA) |
| API2:2023 | Broken Authentication |
| API3:2023 | Broken Object Property Level Authorization (BOPLA) |
| API4:2023 | Unrestricted Resource Consumption |
| API5:2023 | Broken Function Level Authorization (BFLA) |
| API6:2023 | Unrestricted Access to Sensitive Business Flows |
| API7:2023 | Server Side Request Forgery (SSRF) |
| API8:2023 | Security Misconfiguration |
| API9:2023 | Improper Inventory Management |
| API10:2023 | Unsafe Consumption of APIs |

Three levels of authorization failure to keep distinct:
- **Object level** (API1): the wrong record.
- **Property level** (API3): the wrong field of a record.
- **Function level** (API5): the wrong operation.

Context from the source deck (statistics are quoted per source and not independently verified): API traffic is a large share of dynamic internet traffic; shadow APIs exceed what organizations know about; most organizations reported an API security incident in the prior year.

## How it works

### API1: Broken Object Level Authorization (BOLA)
**Description**: the API takes an object ID from the request and returns or changes the object without checking that the caller owns or may access it. Also called IDOR.

**Vulnerable example** (from the source):
```http
GET /api/v1/invoices/10042
Authorization: Bearer <user_A_token>
```
User A requests invoice 10042; the API returns an invoice belonging to User B because only the token is checked, not ownership.
```python
# Vulnerable: authenticated, but no ownership check
@app.get("/invoices/{invoice_id}")
def get_invoice(invoice_id: int, user=Depends(current_user)):
    return db.invoices.get(invoice_id)
```

**Fix**: check ownership or entitlement on every object access, centrally.
```python
@app.get("/invoices/{invoice_id}")
def get_invoice(invoice_id: int, user=Depends(current_user)):
    inv = db.invoices.get(invoice_id)
    if inv is None or inv.owner_id != user.id:   # 404 avoids confirming existence
        raise HTTPException(404)
    return inv
```
Other mitigations in the source: centralised authorization, opaque IDs (a defence in depth measure, not a substitute for the check), automated testing.

**Test idea**: log in as two users; request user B's object IDs with user A's token and expect 403/404. Automate this across every endpoint with an ID parameter, including nested resources and bulk endpoints.

**Incident cited by the source**: attackers queried user IDs through an unprotected API (T-Mobile, 2021, "76M records"). > **Note (source conflict):** the source labels the root cause as BOLA. Public accounts of T-Mobile incidents differ in mechanism and year; verify before quoting this as a BOLA case.

### API2: Broken Authentication
**Description**: authentication mechanisms implemented incorrectly, so tokens can be compromised, users impersonated or login bypassed.

**Vulnerable patterns** (source): JWTs accepted with `alg: none`; refresh tokens that never expire; no rate limit on login; OAuth `state` not validated; tokens in URLs.
```python
# Vulnerable: trusts the algorithm named in the token header
jwt.decode(token, key, algorithms=jwt.get_unverified_header(token)["alg"])
```
**Fix**:
```python
claims = jwt.decode(token, public_key, algorithms=["RS256"],
                    audience="orders-api", issuer="https://idp.example.com")
```
Hard-code the algorithm server-side, fully verify the signature, check `exp`, `iss`, `aud`, use short-lived tokens, rate limit auth endpoints, require MFA for privileged operations, rotate refresh tokens, hash passwords with bcrypt or Argon2, enforce PKCE, validate `state`, allowlist redirect URIs, protect client secrets.

**Test idea**: tamper with the token (change algorithm to `none`, alter claims, expire it) and expect rejection; script 100 failed logins and expect throttling or lockout; replay a used refresh token.

See [`../08-Identity-OAuth-OIDC/`](../08-Identity-OAuth-OIDC/) for the OAuth/OIDC and JWT details.

### API3: Broken Object Property Level Authorization (BOPLA)
**Description**: combines two older categories: **excessive data exposure** (response returns properties the caller should not see) and **mass assignment** (request binds properties the caller should not set).

**Vulnerable example** (source):
```json
{"id":"usr_123","email":"alice@example.com","password_hash":"[redacted]","internal_role":"admin"}
```
The client shows only the email, but the full object travels over the wire and is visible in DevTools or a proxy. And:
```http
PATCH /api/users/me
{"name":"Alice","isAdmin":true,"creditBalance":99999}
```
If the server binds every JSON field to the model, the caller becomes admin.

**Fix**: explicit response DTOs/schemas (never return raw ORM objects); allowlist accepted request properties per endpoint and reject unknown fields; flag sensitive fields (passwords, roles, internal IDs, PII) and exclude them from public responses; enable framework guards (Rails strong parameters; in Spring avoid binding request bodies straight to JPA entities).
```python
class UserUpdate(BaseModel):          # pydantic v2
    model_config = ConfigDict(extra="forbid")   # reject unknown fields
    name: str
```
**Test idea**: diff the response against the documented schema for leaked fields; send extra properties (`isAdmin`, `role`, `balance`) in create/update calls and confirm they are rejected or ignored and not persisted.

### API4: Unrestricted Resource Consumption
**Description**: no limits on request rate, payload size, query complexity or compute cost, enabling denial of service, credential stuffing, resource exhaustion and cloud cost amplification.

**Examples** (source): thousands of logins per second; multi-GB uploads or deeply nested JSON; deeply nested GraphQL queries causing N+1 storms; triggering paid operations (SMS, AI inference) at scale. The source cites attackers abusing a CI/CD platform's free compute for cryptocurrency mining (per source).

**Fix**: per-user, per-IP and per-endpoint rate limits (stricter on auth, password reset, OTP, payments); maximum body, upload, array and string sizes enforced at gateway and app; timeouts and GraphQL depth/complexity limits; per-account quotas and cost monitoring with anomaly alerts.

**Test idea**: load-test the endpoint to confirm 429s; send an oversized body and a deeply nested JSON/GraphQL query; check that paid operations have per-account quotas.

### API5: Broken Function Level Authorization (BFLA)
**Description**: BOLA is the wrong object; BFLA is calling the wrong function. Privileged operations lack role checks.

**Examples** (source): a regular user calls `DELETE /api/v1/admin/users/9876` with their own token and it succeeds; `POST /api/orders/123` is allowed for users, `PUT /api/orders/123` should be admin-only but the method is not checked.

**Fix**: inventory all sensitive functions; deny by default and allow explicit roles; authorize each HTTP method separately, not just the path; never rely on hidden URLs.

**Test idea**: replay every admin endpoint and every method (GET/POST/PUT/PATCH/DELETE) with a low-privilege token and with no token; expect 403/401.

## Example
Combined walk-through: a `PATCH /api/users/{id}` endpoint. API1 asks whether `{id}` belongs to the caller; API3 asks which fields in the body may be set; API5 asks whether changing the `role` field is an admin-only function; API4 asks whether the endpoint is rate limited; API2 asks whether the token was validated properly. One endpoint, five checks.

## Pitfalls and misconceptions
- "Opaque or UUID IDs fix BOLA." They only make guessing harder; ownership checks are still required.
- Authorizing on the client or in the UI. The server must enforce every check.
- Returning 403 for another user's object can confirm it exists; consider 404.
- Blocklisting sensitive fields instead of allowlisting.
- Checking the path but not the HTTP method (API5).
- Applying a rate limit only per IP; attackers rotate IPs. Limit per account and per token too.
- Treating API1, API3, API5 as the same bug; they need different tests.

## Interview questions
1. **BOLA vs BFLA?** BOLA: accessing another user's object by changing an ID. BFLA: invoking a function (often admin) the role should not reach.
2. **What does BOPLA combine?** Excessive data exposure and mass assignment.
3. **How do you prevent mass assignment?** Explicit input DTOs/allowlists, reject unknown fields, framework guards.
4. **Give a JWT validation checklist.** Fixed algorithm, verify signature, check `exp`, `iss`, `aud`, short lifetime, never accept `none`.
5. **How do you protect against resource exhaustion?** Rate limits, size limits, timeouts, complexity limits, quotas, cost monitoring.

## Recap
- 2023 list names: API1 BOLA, API2 Broken Authentication, API3 BOPLA, API4 Unrestricted Resource Consumption, API5 BFLA.
- Authorization (object, property, function) is the core failure class.
- Enforce checks on the server, centrally, deny by default.
- Use DTOs for both input and output.
- Limits on rate, size, time and cost are security controls.
- Automate two-user and role-swap tests.

## Sources
- `OWASP-API-Security-Top-10.pdf` pp.5-19 (API1 to API5 slides, mitigations, incident stories)
- Cross-links: [Identity, OAuth and OIDC](../08-Identity-OAuth-OIDC/)
