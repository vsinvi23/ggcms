# Token lifecycle, refresh tokens and extension grants

## Why it matters
After login, the real work is keeping access short-lived, renewing it without bothering the user, validating tokens at APIs, and revoking them when something goes wrong. Bearer tokens are the weak point; refresh-token rotation and sender-constrained tokens (DPoP, mTLS) are the standard answers. Extension grants (JWT bearer, SAML bearer, token exchange) cover service-to-service and federation cases.

## Core ideas
- **Access token:** short-lived (source: 5-60 minutes), sent to the RS in the `Authorization` header.
- **Refresh token:** long-lived credential (source: days to weeks) sent only to the AS token endpoint to get new access tokens. Not issued in client credentials or implicit.
- **Refresh token rotation:** each refresh returns a new refresh token and invalidates the old one. Reuse of an old one signals theft, and the AS revokes the whole token family.
- **Introspection (RFC 7662):** RS asks the AS whether an opaque token is active and for its metadata. **Revocation (RFC 7009):** client asks the AS to invalidate a token.
- **JWT access token:** self-contained, validated locally; cannot be revoked before `exp` unless the RS also checks a deny list or introspects.
- **Sender-constrained token:** bound to a key or certificate so theft alone is useless. **DPoP (RFC 9449)** binds at application layer; **mTLS (RFC 8705)** at transport layer.
- **Audience (`aud`):** the intended RS. **Scope:** permissions granted.

## How it works
### Refresh token grant

![OAuth 2.0 refresh token grant flow](assets/oauth-refresh-token-flow.png)

The diagram shows initial authentication returning an access token and a refresh token, then six steps: the access token expires, the client posts `grant_type=refresh_token` to `/token`, the AS validates (token validity, expiry, revocation, client binding), returns a new access token and optionally a new refresh token, and the client calls the API again. Side panels give best practices and example lifetimes.

1. Client holds `access_token` and `refresh_token` from the original grant (authorization code + PKCE, or device flow).
2. Access token expires (or is about to).
3. Client sends `POST /token` with `grant_type=refresh_token`, `refresh_token`, `client_id` (and client authentication if confidential; optional `scope` which can only narrow).
4. AS validates the refresh token: not expired, not revoked, issued to this client, still within the user's consent.
5. AS returns a new access token and, with rotation, a new refresh token. The client must replace the stored refresh token.
6. If the refresh token is expired or revoked the AS returns `invalid_grant` and the user must log in again.

```mermaid
sequenceDiagram
  participant C as Client
  participant AS as Authorization server
  participant RS as Resource server
  C->>RS: API call with access token
  RS-->>C: 401 (expired)
  C->>AS: POST /token grant_type=refresh_token
  AS->>AS: validate, rotate (invalidate old refresh token)
  AS->>C: new access_token + new refresh_token
  C->>RS: retry with new access token
```

The second source diagram (`RefreshTOken_grant_s.png`) shows the same refresh flow after a full authorization code exchange. It is a near-duplicate and adds a "common errors" box (`invalid_grant`, `invalid_client`, `revoked_token`, reuse of a rotated token) and a token lifecycle strip. It is not embedded here; see the conflict note below.

### Validating an access token at the resource server
Per the source ("Securing OAuth Access Tokens"):
1. Accept the token via the `Authorization` header (POST body optional; query string deprecated and unsafe because of logs and Referer).
2. Check validity (issued by your AS), integrity (JWT signature, algorithm pinned, never `none`), expiry, and revocation (introspection or a revocation list; no standard push list).
3. Check `iss` and `aud`.
4. Check scopes against the requested resource: a token with `photos.read` must be rejected on `/contacts`.
5. Enforce object-level authorization in the API itself; scopes alone are coarse.

### Sender-constrained tokens
**DPoP** (source and RFC 9449):
1. Client generates a key pair and sends a DPoP proof JWT (header `DPoP`, with public key as `jwk` in the JWT header) to the token endpoint.
2. AS binds the token to that key (`cnf.jkt` thumbprint) and returns `token_type=DPoP`.
3. For each API call the client sends `Authorization: DPoP <token>` and a fresh `DPoP` proof with claims `htm` (HTTP method), `htu` (target URI), `iat`, `jti` (replay protection) and `ath` (hash of the access token).
4. RS verifies the proof signature, the claims, and that its key matches the token binding.

**mTLS** (RFC 8705): the client authenticates with a certificate at the token endpoint, the AS puts the certificate thumbprint in the token (`cnf` with `x5t#S256`), and the RS requires the same certificate on the TLS connection. Strong, but hard for public clients and behind TLS-terminating proxies. Cross-link for certificate handling: [../07-PKI-and-Certificates/](../07-PKI-and-Certificates/).

### Extension grants

![OAuth 2.0 extension grants: JWT bearer, SAML bearer, token exchange](assets/oauth-extension-grants.png)

The diagram shows three side-by-side flows, each a POST to `/token` with an existing credential (JWT, SAML assertion, or an existing token), validation steps at the AS, a token response and an API call, with claim tables and a comparison table.

| Grant | `grant_type` | Input | Typical use |
|---|---|---|---|
| JWT bearer (RFC 7523) | `urn:ietf:params:oauth:grant-type:jwt-bearer` | `assertion=<signed JWT>` | Workload identity, service-to-service, assertions from a trusted issuer |
| SAML 2.0 bearer (RFC 7522) | `urn:ietf:params:oauth:grant-type:saml2-bearer` | `assertion=<base64url SAML>` | Convert an enterprise SAML assertion into an access token |
| Token exchange (RFC 8693) | `urn:ietf:params:oauth:grant-type:token-exchange` | `subject_token`, `subject_token_type`, optional `audience`, `scope`, `actor_token` | Downscope a token, change audience for a downstream service, delegation or impersonation ("on behalf of") |

The AS validates signature, issuer, audience (the token endpoint or AS), expiry and `jti` (JWT) or `AudienceRestriction`, `NotBefore`/`NotOnOrAfter` and subject confirmation (SAML). For token exchange it also checks the client is allowed to exchange and the audience and scope rules.

## Example
Refresh request and response (placeholders):

```http
POST /token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token&refresh_token=def50200bc29d4f3a2...&client_id=abc123client
```

```json
{
  "access_token": "new_access_token...",
  "refresh_token": "new_refresh_token...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "openid profile email"
}
```

Token exchange to reach a downstream service with a narrower token:

```http
POST /token HTTP/1.1
Content-Type: application/x-www-form-urlencoded

grant_type=urn:ietf:params:oauth:grant-type:token-exchange
&subject_token=eyJ...&subject_token_type=urn:ietf:params:oauth:token-type:access_token
&audience=https://api.example.com&scope=api.read
```

## Pitfalls and misconceptions
- **Long-lived refresh token in browser storage.** XSS steals it. For browser apps use rotation with reuse detection, bind it to the client (DPoP), or keep it server-side. RFC 9700 requires public-client refresh tokens to be sender-constrained or rotated. [added background]
- **No rotation, no reuse detection.** A stolen refresh token then lasts until expiry.
- **Refresh tokens are bearer too.** Store in Keychain, Keystore or server-side secure storage; never in URLs or logs.
- **Trusting a JWT forever.** Signature validity does not mean the token is still allowed; revocation needs introspection or short lifetimes.
- **Accepting any valid JWT.** Always check `aud` and `iss`; pin allowed algorithms.
- **Scope widening on refresh.** A refresh request may only narrow scope.
- **Using the access token as a log field.** Log `jti` or a hash instead.

> **Note (source conflict):** `RefreshTOken_grant_s.png` is internally inconsistent: step numbers repeat ("2, 2"), and its initial `/authorize` request has no `code_challenge` while the following token request has a `code_verifier`. It also says `revoked_token` is a common error; the RFC 6749 error for a revoked or invalid refresh token is `invalid_grant`. Use `RefreshTOken_grant.png` as the cleaner reference. The two images are not byte-identical but cover the same flow.

> **Note (source conflict):** the TokenGrant diagram says confidential `Client Secret?` is "Optional (confidential recommended)" for JWT and SAML bearer, and "Yes (recommended)" for token exchange. The RFCs do not mandate client authentication for the JWT and SAML bearer grants in all deployments, but production use should authenticate the client.

## Interview questions
1. **Why refresh tokens and short access tokens?** Limits the damage window of a stolen access token while avoiding repeated logins.
2. **What is refresh token rotation and reuse detection?** Each refresh invalidates the old token and issues a new one; presenting an old one means theft, so the AS revokes the family.
3. **How do you revoke a JWT access token?** Keep lifetimes short; use introspection or a deny list at the RS; revoke the refresh token so no new ones are issued.
4. **DPoP versus mTLS?** Both sender-constrain tokens. DPoP signs a per-request proof with a client key at the application layer, good for SPAs and mobile. mTLS binds to a client certificate in the TLS layer, good for server-to-server.
5. **When use token exchange?** A service holding a user token needs a downstream token with a different audience or narrower scope, or needs to act on behalf of the user.

## Recap
- Short-lived access tokens, longer-lived refresh tokens that only go to the AS.
- Rotate refresh tokens; detect reuse; sender-constrain for public clients.
- RS checks signature, `iss`, `aud`, `exp`, revocation, scopes, and enforces object-level authz.
- Tokens go in the header, never in the query string.
- DPoP (RFC 9449) and mTLS (RFC 8705) make stolen tokens unusable.
- JWT bearer, SAML bearer and token exchange convert existing credentials into access tokens.

## Sources
- `secImg/RefreshTOken_grant.png` and `secImg/RefreshTOken_grant_s.png` (full)
- `secImg/TokenGrant.png` (full)
- `secImg/Oauth/Oauth Security Model.docx` (section "Securing OAuth Access Tokens")
- `secImg/OIDC.png` (items 12 and 13, DPoP and mTLS-bound tokens)
