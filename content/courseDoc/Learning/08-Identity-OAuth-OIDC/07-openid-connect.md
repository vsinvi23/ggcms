# OpenID Connect (OIDC)

## Why it matters
OIDC is how modern apps log users in. It reuses OAuth 2.0 plumbing and adds a standard identity layer, so "login with Google", enterprise SSO to modern apps, and most API gateway user authentication are OIDC. Most mistakes come from treating an access token as proof of login or skipping ID token validation.

## Core ideas
- **OIDC:** an identity layer on top of OAuth 2.0 (OpenID Connect Core 1.0). The client requests the scope `openid` and additionally receives an **ID token**.
- **OpenID Provider (OP):** the OAuth AS that also authenticates users and issues ID tokens. **Relying party (RP):** the client app.
- **ID token:** a signed JWT (JWS) for the RP, stating who authenticated, when and how. Audience (`aud`) is the client. It is not meant for calling APIs.
- **Access token:** for APIs (the RS). **UserInfo endpoint:** returns claims about the user when called with an access token.
- **Standard claims in the ID token:** `iss`, `sub` (stable user ID at that issuer), `aud`, `exp`, `iat`, `auth_time`, `nonce`, `acr`, `amr`, `at_hash`; profile claims such as `name`, `email`, `email_verified`, `preferred_username`.
- **Scopes:** `openid` (required), `profile`, `email`, `address`, `phone`, `offline_access` (asks for a refresh token).
- **Discovery:** `/.well-known/openid-configuration` returns issuer, endpoints (`authorization_endpoint`, `token_endpoint`, `userinfo_endpoint`, `jwks_uri`, `end_session_endpoint`) and supported algorithms. **JWKS:** `jwks_uri` publishes the signing public keys, selected by `kid`.
- **Subject types:** *public* (same `sub` for every RP) versus *pairwise* (different `sub` per RP, prevents cross-app correlation).
- **ACR / AMR:** `acr` is the authentication context class (for example MFA achieved); `amr` lists methods used (`pwd`, `otp`, `mfa`, `hwk`, ...).

## How it works

![OIDC end-to-end SSO with authorization code and PKCE](assets/oidc-sso-end-to-end.png)

The diagram shows the OIDC authorization code flow with PKCE across user, client, OP and RS in 12 numbered steps, with an authorization request and token request/response in side boxes, a sample decoded ID token, the OIDC endpoints and a "with SSO versus without SSO" picture.

### Login flow (authorization code + PKCE)
1. User opens the RP and clicks login.
2. RP builds the request: `GET /authorize?response_type=code&client_id=...&redirect_uri=...&scope=openid profile email&state=...&nonce=...&code_challenge=...&code_challenge_method=S256`.
3. OP authenticates the user (MFA if required) and asks for consent for the first time.
4. OP redirects to `redirect_uri?code=...&state=...`.
5. RP verifies `state`, then POSTs to `/token` with `grant_type=authorization_code`, `code`, `redirect_uri`, `code_verifier` and client authentication.
6. OP returns `id_token`, `access_token` and optionally `refresh_token`.
7. RP validates the ID token (below) and creates its own session for the user.
8. Optionally RP calls `/userinfo` with the access token for more claims.
9. RP calls APIs with the access token; the RS validates it ([06](06-token-lifecycle-refresh-and-extension-grants.md)).

```mermaid
sequenceDiagram
  participant U as User
  participant RP as Client (RP)
  participant OP as OpenID Provider
  participant API as API
  RP->>U: redirect /authorize (scope=openid, state, nonce, PKCE)
  U->>OP: login + consent
  OP->>RP: code + state
  RP->>OP: POST /token (code, code_verifier)
  OP->>RP: id_token, access_token, refresh_token
  RP->>RP: validate ID token, start session
  RP->>OP: GET /userinfo (access token)
  RP->>API: call with access token
```

### ID token validation checklist (RP)
1. Verify the JWT signature using the OP's key from `jwks_uri` (select by `kid`; reject `alg: none`; accept only expected algorithms).
2. `iss` equals the issuer you configured (exact match).
3. `aud` contains your `client_id`.
4. `exp` is in the future (allow small clock skew) and `iat` is sane.
5. `nonce` equals the value you sent (binds the token to your session, blocks replay).
6. If `max_age` was requested, check `auth_time`; if specific assurance was requested, check `acr`.
7. If `at_hash` is present, compare it with the hash of the access token.

### Advanced parameters and features

![OIDC advanced topics cheat sheet](assets/oidc-advanced-topics-cheatsheet.png)

The cheat sheet has 14 panels: discovery, dynamic client registration, pairwise versus public subject, `prompt` values, `max_age`, ACR and AMR, UserInfo versus ID token, JWS versus JWE, CIBA, PAR, JAR, DPoP, mTLS-bound tokens and FAPI, plus token-type recaps and common interview questions.

| Feature | What it does |
|---|---|
| `prompt=login` | Force re-authentication even if an SSO session exists |
| `prompt=consent` | Force the consent screen |
| `prompt=none` | No UI; return the response or an error such as `login_required` (silent session check) |
| `prompt=select_account` | Let the user choose among accounts |
| `max_age=300` | Require authentication no older than 300 seconds; else re-authenticate |
| Dynamic client registration (RFC 7591) | Client registers itself by POSTing metadata (redirect URIs, grant types, auth method) and receives a `client_id` |
| CIBA | Client-initiated backchannel authentication: auth request goes to the OP, the user approves on another device (push); for call centres, ATMs, TVs |
| RP-initiated logout | RP redirects to `end_session_endpoint` with `id_token_hint` |

Single logout is a weak spot in OIDC: front-channel and back-channel logout specs exist, but real deployments often only end the local session and the OP session. [added background]

## Example
Decoded ID token (illustrative; values are the placeholders used in the source diagrams):

```json
{
  "iss": "https://idp.example.com/",
  "sub": "248289761001",
  "aud": "my-client-app",
  "exp": 1715787220,
  "iat": 1715783620,
  "auth_time": 1715783600,
  "nonce": "n-0S6_WzA2Mj",
  "acr": "urn:mfa",
  "amr": ["pwd", "mfa"],
  "email": "john.doe@example.com",
  "email_verified": true
}
```

Minimal validation using the PyJWT library (`pip install "pyjwt[crypto]"`):

```python
import jwt
from jwt import PyJWKClient

jwks = PyJWKClient("https://idp.example.com/.well-known/jwks.json")  # use jwks_uri from discovery
signing_key = jwks.get_signing_key_from_jwt(id_token).key
claims = jwt.decode(
    id_token, signing_key,
    algorithms=["RS256"],            # pin expected algorithms
    audience="my-client-app",
    issuer="https://idp.example.com/",
)
assert claims["nonce"] == session_nonce
```

## Pitfalls and misconceptions
- **ID token is not an access token.** Do not send it to APIs and do not accept it at an RS; the threat model lists "ID token used as access token" as an attack.
- **Access token is not proof of login** at the client. Only a validated ID token proves the user authenticated to this client.
- **Skipping `nonce`, `aud` or `iss` checks** enables replay and token substitution. The `nonce` is generated and checked by the RP.
- **Always calling `/userinfo`** is unnecessary if the ID token has the claims; call it when data is missing or may have changed (source cheat sheet).
- **JWT is not encrypted by default.** Most ID tokens are JWS (signed, readable by anyone); JWE gives confidentiality. Do not put secrets in an ID token.
- **`email` is not a stable identifier.** Key accounts on `iss` + `sub`.
- **Implicit and hybrid OIDC flows** (`response_type=id_token`, `code id_token`) exist but are legacy; use authorization code + PKCE.
- **Logout.** Clearing the RP session does not end the OP session or other apps' sessions.

> **Note (source conflict):** the authorization request box in `SSO_OIDC.png` lists `client_id`, `redirect_uri`, `response_type`, `scope`, `state`, `code_challenge` and method, but no `nonce`, even though the sample ID token shows a `nonce` claim and the nonce must be sent in the request for it to appear. Add `nonce` to the request (as in step 2 above). Also the diagram's token request does not show client authentication, which confidential clients need.

## Interview questions
1. **Why was OIDC created on top of OAuth?** OAuth gives delegated API access but no standard way to learn who the user is; OIDC adds the ID token, `userinfo` and discovery.
2. **ID token versus access token?** ID token: for the client, proves authentication, JWT. Access token: for the RS, grants API access, may be opaque.
3. **What must you validate in an ID token?** Signature, `iss`, `aud`, `exp`, `nonce`, and optionally `auth_time`, `acr`, `at_hash`.
4. **Difference between `prompt=login` and `max_age`?** `prompt=login` always forces a fresh login; `max_age` forces one only if the existing authentication is older than the given seconds.
5. **Pairwise versus public subject identifiers?** Pairwise gives each client a different `sub` so apps cannot collude to track a user; public gives all clients the same `sub`.

## Recap
- OIDC = OAuth 2.0 + `openid` scope + ID token + UserInfo + discovery.
- Authorization code + PKCE with `state` and `nonce`.
- Validate the ID token completely; never use it as an access token.
- Identify users by `iss` + `sub`.
- Use `prompt`, `max_age`, `acr` and `amr` to control and verify authentication strength.
- Logout and single logout need explicit design.

## Sources
- `secImg/SSO_OIDC.png` (full)
- `secImg/OIDC.png` (all 14 panels; identical to the `ChatGPT Image Jul 27, 2026...png` file)
- `secImg/OIDC-SAML_SSO.png` (OIDC half; see [08](08-saml-and-sso.md))
