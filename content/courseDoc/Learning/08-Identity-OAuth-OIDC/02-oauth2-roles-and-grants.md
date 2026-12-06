# OAuth 2.0 roles, endpoints and grant types

## Why it matters
OAuth 2.0 (RFC 6749) is the base for almost every API login and delegation scheme. Knowing the roles, the two channels and which grant to pick answers most design questions before you get into flow details. The current guidance (RFC 9700, OAuth 2.0 Security Best Current Practice) narrows the safe choices, and several diagrams in the source material pre-date or soften it.

## Core ideas
- **Resource owner:** the user who owns the data.
- **Client:** the application requesting access. *Confidential* clients can keep a secret or private key (server-side apps). *Public* clients cannot (SPAs, mobile, desktop, CLI).
- **Authorization server (AS):** authenticates the user, obtains consent, issues tokens.
- **Resource server (RS):** the API that accepts access tokens.
- **Grant:** the method a client uses to obtain an access token. **Flow:** the concrete sequence of requests and responses for a grant. (Source cheat sheet; example: grant = authorization code, flow = authorization code with PKCE.)
- **Front channel:** requests carried by the user's browser through redirects (visible and tamperable by the user or malware). **Back channel:** direct client-to-AS or client-to-RS calls over TLS.
- **Endpoints:** `/authorize` (front channel), `/token` (back channel), plus introspection (RFC 7662), revocation (RFC 7009), and for some features `/par`, `/device_authorization`.
- **Scope:** a space-delimited string naming the access requested. **State:** opaque value echoed back to bind the response to the request.
- **Access token:** presented to the RS. **Refresh token:** presented only to the AS.

## How it works
### The four classic grants plus extensions

![OAuth 2.0 grant types comparison](assets/oauth-grant-types-comparison.png)

The image compares four grants side by side (authorization code, implicit, client credentials, resource owner password) with step lists, key parameters, a "when to use what" table and per-grant security tips. It marks authorization code and client credentials "recommended", implicit "legacy / not recommended" and password "not recommended".

| Grant | User involved | Uses /authorize | Uses /token | Status under RFC 9700 and OAuth 2.1 draft |
|---|---|---|---|---|
| Authorization code + PKCE | Yes | Yes | Yes | Recommended for all clients |
| Client credentials | No | No | Yes | Fine for machine-to-machine |
| Device authorization (RFC 8628) | Yes, on another device | No | Yes (polling) | Fine for input-constrained devices |
| Refresh token | No (after first login) | No | Yes | Fine, with rotation or sender-constraint |
| Implicit | Yes | Yes | No | Should not be used (RFC 9700); removed in the OAuth 2.1 draft |
| Resource owner password (ROPC) | Yes (client sees password) | No | Yes | Must not be used (RFC 9700); removed in the OAuth 2.1 draft |
| JWT bearer, SAML bearer, token exchange | Varies | No | Yes | Extension grants, see [06](06-token-lifecycle-refresh-and-extension-grants.md) |

### Choosing a grant

```mermaid
flowchart TD
  A[Need a token] --> B{User involved?}
  B -- No --> CC[Client credentials]
  B -- Yes --> C{Device has browser and can redirect?}
  C -- Yes --> AC[Authorization code + PKCE]
  C -- No --> DF[Device authorization grant]
  AC --> R[Refresh token for long sessions]
  DF --> R
  B -- Have a token and need another audience --> TE[Token exchange]
```

### What every authorization request and token response contains
- `/authorize` request: `response_type=code`, `client_id`, `redirect_uri`, `scope`, `state`, `code_challenge`, `code_challenge_method=S256`.
- Token response: `access_token`, `token_type` (usually `Bearer`), `expires_in`, optional `refresh_token`, `scope`.
- Error codes from the interview cheat sheet: `invalid_grant` (code expired, already used), `invalid_client` (client authentication failed), `invalid_scope`, `redirect_uri_mismatch` (implementation-specific; the RFC uses `invalid_request` for bad redirect URIs), `unauthorized_client`, `access_denied` (user denied), `unsupported_grant_type`, `invalid_request`.

## Example
Two token requests, one per grant style. Values are placeholders.

```http
POST /oauth/token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded
Authorization: Basic base64(client_id:client_secret)

grant_type=client_credentials&scope=read:orders
```

```http
POST /oauth/token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code&code=SplxlOBeZQQYbYS6WxSbIA
&redirect_uri=https%3A%2F%2Fapp.example.com%2Fcallback
&client_id=abc123client&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
```

## Pitfalls and misconceptions
- OAuth 2.0 does not authenticate users; an access token says nothing standard about who the user is. Use OIDC for that.
- "Confidential client does not need PKCE" is outdated. RFC 9700 says clients should use PKCE for the authorization code flow regardless of client type (the source threat-model document says the same).
- Redirect URIs must be pre-registered and compared by exact string match (no wildcards). Only the loopback port in native apps may vary (RFC 8252).
- Access tokens in query strings leak through logs and Referer headers; send them in the `Authorization` header.
- Scopes are not a full authorization model; the RS must still enforce object-level checks.

> **Note (source conflict):** the interview cheat sheet marks ROPC as "Recommended: No (Discouraged)" and the password-grant diagram describes it for "highly trusted first-party apps". RFC 9700 (January 2025) says the resource owner password credentials grant MUST NOT be used. Treat "discouraged" as too soft.

> **Note (source conflict):** the grant comparison marks the implicit grant as a possible legacy SPA option. RFC 9700 says clients SHOULD NOT use the implicit grant (or other response types that return access tokens in the authorization response) unless the access token is sender-constrained and injection is prevented. Use authorization code with PKCE.

## Interview questions
1. **Grant versus flow?** A grant is the credential or method to get a token; a flow is the step-by-step message sequence.
2. **Which grant for an SPA? For service-to-service? For a smart TV?** Authorization code with PKCE; client credentials; device authorization.
3. **Front channel versus back channel?** Front channel passes through the browser via redirects and can be observed or altered; back channel is direct TLS between servers and is where secrets and tokens should travel.
4. **Why are implicit and ROPC deprecated?** Implicit exposes tokens in URLs and the browser; ROPC gives the client the user's password and bypasses MFA and consent screens.
5. **What does a refresh token do and who receives it?** It obtains new access tokens without user interaction; it is sent only to the AS.

## Recap
- Four roles: resource owner, client, AS, RS; two channels: front and back.
- Authorization code + PKCE is the default for users; client credentials for machines; device flow for limited input.
- Implicit and ROPC should not be used (RFC 9700).
- PKCE for every authorization code client, exact redirect URI matching, `state` or PKCE for CSRF.
- Tokens go in the `Authorization` header, never in the URL.
- OAuth authorizes; OIDC authenticates.

## Sources
- `secImg/Oauth/comp_grant.png` (grant comparison diagram, full)
- `secImg/OauthIntervie.png` (sections 1-3, 8)
- `secImg/Oauth/Oauth Security Model.docx` (sections "Front Channel Vulnerabilities", "Best Practices Summary")
