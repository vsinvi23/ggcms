# OAuth, OIDC and SAML interview cheat sheet

## Why it matters
This is the compressed revision sheet for the module: grants at a glance, decision rules, error codes, token facts and rapid-fire Q&A. Use it the night before an interview, then follow the links when something is unclear.

## Core ideas
- OAuth 2.0 = authorization framework. OIDC = authentication layer on OAuth. SAML = XML SSO for enterprise.
- Grant = how a token is obtained; flow = step sequence.
- Default for users: authorization code + PKCE. Machines: client credentials. Limited-input devices: device grant.
- Access token goes to the RS; refresh token goes to the AS; ID token goes to the client.

![OAuth 2.0 complete interview cheat sheet](assets/oauth-interview-cheatsheet.png)

The poster has 12 panels: core concepts and roles, a grant-type table, extension grants, a "when to use which" table, flow pattern comparison, access versus refresh token, security best practices, common errors, quick Q&A, a sample token response, common token types and a memory aid. The identical `Oauth_Cheat.png` is the same file.

## How it works
### Grant selection table

| Scenario | Grant | PKCE | Notes |
|---|---|---|---|
| User logs into web, mobile, desktop or SPA | Authorization code | Yes (all clients) | [03](03-authorization-code-and-pkce.md) |
| Backend calls another backend, jobs, microservices | Client credentials | No | No user, no refresh token; [04](04-client-credentials-and-device-flow.md) |
| TV, CLI, IoT, printer | Device authorization (RFC 8628) | No | Poll; user approves elsewhere |
| Keep session alive after access token expiry | Refresh token | n/a | Rotate; [06](06-token-lifecycle-refresh-and-extension-grants.md) |
| Trusted JWT or SAML assertion in hand | JWT bearer / SAML bearer | n/a | Extension grants |
| Have a token, need a different audience or scope | Token exchange (RFC 8693) | n/a | Downscoping, on-behalf-of |
| Old SPA with token in URL fragment | Implicit | No | Do not use; RFC 9700 |
| Client collects username and password | ROPC | No | Do not use; RFC 9700 |

### Flow pattern comparison (from source)

| Grant | Browser redirect | Token endpoint call | Polling |
|---|---|---|---|
| Authorization code | Yes | Yes | No |
| Implicit | Yes | No | No |
| Client credentials | No | Yes | No |
| ROPC | No | Yes | No |
| Device | On another device | Yes | Yes |
| Refresh | No | Yes | No |

### Access token versus refresh token

| | Access token | Refresh token |
|---|---|---|
| Purpose | Call APIs | Get new access tokens |
| Sent to | Resource server | Authorization server (token endpoint only) |
| Lifetime | Minutes | Days to months |
| Exposure risk | Lower (short-lived) | Higher (can mint tokens) |
| Storage | Memory or secure storage | Very secure storage, rotate, revoke |
| Revocation | Optional (short TTL) | Important on logout or compromise |

### Common errors
- `invalid_grant`: code expired, already used, or refresh token invalid.
- `invalid_client`: client authentication failed.
- `invalid_scope`: requested scope not allowed.
- `unauthorized_client`: client not allowed to use this grant.
- `access_denied`: user denied consent.
- `unsupported_grant_type`: grant not enabled.
- `invalid_request`: malformed or missing parameters (RFC 6749 also uses this for bad `redirect_uri`).
- Device flow: `authorization_pending`, `slow_down`, `expired_token`.

### Security best practices (all grants)
HTTPS always; exact redirect URI matching (no wildcards); PKCE for all authorization code clients; `state` for CSRF (and `nonce` for OIDC); short-lived access tokens; rotate refresh tokens and revoke on logout; strong client authentication (mTLS or private key JWT) for confidential clients; sender-constrain tokens where possible (DPoP or mTLS); least-privilege scopes; log and monitor token activity. RFC 9700 is the reference.

## Example
A one-minute answer to "walk me through login with OIDC":

> The app generates `state`, `nonce` and a PKCE verifier, and redirects the browser to the provider's `/authorize` with `scope=openid`. The user logs in and consents; the provider redirects back with a code. The app's backend POSTs the code and the verifier to `/token`, authenticating itself, and gets an ID token and access token. It validates the ID token (signature via JWKS, `iss`, `aud`, `exp`, `nonce`), starts its own session cookie, and calls APIs with the access token.

## Pitfalls and misconceptions
- Saying "OAuth authenticates users". It does not; OIDC does.
- Calling the implicit grant acceptable for SPAs. Use code + PKCE.
- Saying "confidential clients do not need PKCE".
- Using an ID token to call an API.
- Treating a JWT as revocable; it is valid until `exp` unless the RS checks.
- Putting tokens in query strings, logs or `localStorage`.
- Confusing `prompt=login` (always re-authenticate) with `max_age` (only if older than N seconds).
- Confusing PAR (back-channel transport) with JAR (signed request).

> **Note (source conflict):** the cheat sheet marks ROPC as "No (Discouraged)" and ties implicit to "Legacy only". RFC 9700 says ROPC MUST NOT be used and implicit SHOULD NOT be used. See [05](05-implicit-and-deprecated-flows.md).

> **Note (source conflict):** the cheat sheet's PKCE column for authorization code reads "Yes (Recommended / Expected)". Current guidance: PKCE should be used by all clients (RFC 9700) and is mandatory in the OAuth 2.1 draft.

## Interview questions
1. **Difference between OAuth 2.0 and OIDC?** OAuth authorizes API access; OIDC adds an ID token, UserInfo and discovery so the client can authenticate the user. [07](07-openid-connect.md)
2. **Which grant for a SPA, a backend job, a smart TV?** Code + PKCE; client credentials; device authorization.
3. **What is a refresh token and why rotate it?** A credential to get new access tokens; rotation limits stolen-token lifetime and enables reuse detection.
4. **What is PKCE?** A per-request secret (verifier) with a hashed challenge that binds an authorization code to the client instance that requested it.
5. **OIDC versus SAML?** OIDC: JSON/JWT, mobile and API friendly. SAML: XML assertions, enterprise browser SSO. [08](08-saml-and-sso.md)
6. **How do you secure a bearer token?** Header only, short lifetime, audience checks, sender-constrain with DPoP or mTLS, safe storage. [09](09-oauth-threat-model.md)
7. **How do cookies and sessions fit in?** After login the app holds a session cookie with Secure, HttpOnly and SameSite plus CSRF tokens. [10](10-cookies-and-session-security.md)
8. **How is authorization handled across microservices?** Layered: gateway, shared PDP library or sidecar, business code; signed internal identity propagation; mTLS between services. [11](11-microservice-authz-patterns.md)

## Recap
- Pick the grant by who the caller is and what device it runs on.
- Code + PKCE, client credentials, device flow, refresh are current; implicit and ROPC are not.
- Validate every token: signature, `iss`, `aud`, `exp`, scopes (and `nonce` for ID tokens).
- Sender-constrained tokens and signed, back-channel requests raise the bar in high-risk sectors.
- Cookies: Secure, HttpOnly, SameSite, CSRF protection, session ID rotation.
- Know your error codes and one-line answers.

## Sources
- `secImg/OauthIntervie.png` (all 12 panels; `secImg/Oauth_Cheat.png` is byte-identical)
- `secImg/OIDC.png` (common interview questions panel)
- Other module documents as linked above
