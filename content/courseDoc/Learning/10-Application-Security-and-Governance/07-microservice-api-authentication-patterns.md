# Microservice API authentication patterns

## Why it matters
In a microservice system, authentication and authorization are cross-cutting concerns that every service needs. A common failure is authenticating once at the edge and leaving backend services open. This doc covers the authentication options in the source paper, with corrections where the 2018 paper is outdated or wrong.

## Core ideas
- **Cross-cutting concern**: a requirement (security, logging, tracing, transactions) that affects many modules and is hard to isolate in one class. The paper suggests aspect-oriented ideas and a gateway to centralise such concerns.
- **API gateway**: single entry point for clients; a natural place for authentication, rate limiting and routing.
- **Edge-only authentication risk** (paper): many architectures authenticate the client once and then let internal calls proceed with no authentication or authorization on backend calls. Defence in depth requires each service to verify the caller and enforce authorization.
- Options described: HTTP Basic, IP allowlisting, OAuth 2.0 with tokens, JWT, and HTTP message signatures.

## How it works

| Option | How it works | Strengths | Weaknesses |
|---|---|---|---|
| HTTP Basic | `Authorization: Basic base64(user:pass)` on each request | Trivial | Base64 is encoding, not encryption; credentials sent every request; only acceptable over TLS and rarely appropriate for user-facing APIs |
| IP allowlisting | Accept only listed source addresses | Simple network control | Cloud IPs are elastic and change; IP is not identity; not enough alone |
| OAuth 2.0 access tokens | Client obtains a token (and refresh token) from an authorization server; service validates it | Delegated, scoped, revocable | Token store or introspection load; tokens behave like passwords and must be protected |
| JWT bearer tokens | Signed JSON claims (header.payload.signature); services verify signature locally | No central lookup per request; scales well | Cannot be revoked before expiry without extra state; contents readable unless encrypted; grows with claims |
| HTTP message signatures | Client signs the whole HTTP message so path, headers and body are covered | End-to-end message integrity | More complex client and server logic |

### JWT specifics from the paper
A JWT has three Base64URL-encoded parts: header, claims, signature. The header names the signing algorithm. Verification checks the signature plus claims such as `exp`. Because validation needs no I/O, it is cheap to scale. Downsides listed: banning a user or changing roles takes effect only after expiry unless you keep a deny list; a `jti` claim gives each token an ID so a small revocation list can be cached; large claim sets bloat every request.

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.<payload>.<signature>
```

Correct validation in a service (Python, PyJWT):
```python
import jwt
claims = jwt.decode(
    token, public_key,
    algorithms=["RS256"],            # fixed; never read alg from the token
    audience="orders-api",
    issuer="https://idp.example.com",
)
# then enforce authorization: claims["scope"], roles, tenant, ownership
```

## Example
Pattern for service-to-service calls: client gets a short-lived access token from the identity provider; the gateway validates it and forwards the request; each downstream service validates the token again (signature, `iss`, `aud`, `exp`) and checks scope, then enforces object-level authorization. This avoids "trust the internal network". For mutual authentication between services, use mTLS or workload identity in addition (see [`../09-Architecture-and-Design-Patterns/`](../09-Architecture-and-Design-Patterns/)).

## Pitfalls and misconceptions
> **Note (source conflict):** the paper's sample JWT header uses `"alg": "AES256"`. That is not a valid JWT signature algorithm; AES is a cipher. Valid values include `HS256` (HMAC with a shared secret), `RS256` and `ES256` (asymmetric signatures).

> **Note (source conflict):** the paper says the signature is made by "using a private key to hash the header and claims". For `HS256` a shared secret is used; for `RS256`/`ES256` the private key signs and the public key verifies. Either way verifiers must not be given the signing secret unless they are also trusted to mint tokens; with asymmetric algorithms, distribute only the public key.

> **Note (source conflict):** the paper describes JWTs as "medium life" with expiry "from a few weeks to significantly longer". Current practice is short-lived access tokens (minutes) with refresh tokens, which limits the revocation problem. The paper's "user-agent flow" (implicit) and "username-password flow" are also discouraged today; use the authorization code flow with PKCE for user-facing clients, and client credentials for service-to-service. See [`../08-Identity-OAuth-OIDC/`](../08-Identity-OAuth-OIDC/).

> **Note (source conflict):** the paper says that with JWT only "the Authorization header" is signed so an attacker holding the token can alter the body. More precisely, a JWT signs only its own contents; it does not bind the token to a particular HTTP request. A stolen bearer token can be used with any request. Mitigations: sender-constrained tokens (DPoP, mTLS-bound tokens) and HTTP message signatures. [added background] The signed-message work referenced as a draft in the paper was later published as RFC 9421 (HTTP Message Signatures).

- JWTs are signed, not encrypted by default; do not put secrets or unnecessary PII in claims.
- Do not put a private/signing key in browser code.
- Treating a valid signature as authorization. Signature proves who issued the claims, not that this caller may touch this object.
- Using IP allowlists as a substitute for identity in elastic cloud environments.
- Validating only at the gateway and letting internal services trust any caller.

## Interview questions
1. **Why not authenticate only at the API gateway?** A compromised or misrouted internal call bypasses it; each service must verify identity and authorization (defence in depth, Zero Trust).
2. **JWT trade-offs?** Stateless verification and scale versus hard revocation, readable claims and size growth.
3. **How can you revoke a JWT before expiry?** Short lifetimes, a deny list keyed on `jti` or user ID (cached), or token introspection for sensitive calls.
4. **Why is Basic auth weak?** Base64 is reversible and credentials accompany every request; only safe inside TLS, still poor practice for user auth.
5. **What does an HTTP message signature add over a bearer token?** It binds the signature to the message (method, path, headers, body), so a captured token alone is not enough to forge or alter requests.

## Recap
- Authenticate and authorize at every service, not only at the edge.
- IP allowlists are weak in elastic clouds.
- JWT: fixed algorithm, verify `iss`, `aud`, `exp`; keep lifetimes short.
- Revocation requires state (deny list by `jti`) or short expiry.
- Bearer tokens are not request-bound; sender-constrain or sign messages when needed.
- Source paper has several outdated or incorrect details; use the corrected notes above.

## Sources
- `secImg/owasp/microservices+API+security.pdf` (Section VI "API Security", sub-sections A to E; Sections II to V skimmed for context only). Coverage: key sections.
- `secImg/owasp/Underprotected+APIs+-+links.docx` (and identical "(1)" copy): reference only. It notes that OWASP discontinued the "underprotected APIs" item and points to the OWASP REST Security Cheat Sheet (`https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html`) and OWASP source code analysis tools list.
- Cross-links: [OWASP API Top 10 part 1](03-owasp-api-top-10-part1.md), [Identity, OAuth and OIDC](../08-Identity-OAuth-OIDC/)
