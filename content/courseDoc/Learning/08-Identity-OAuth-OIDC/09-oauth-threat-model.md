# OAuth 2.0 threat model and security extensions

## Why it matters
Plain OAuth 2.0 leaves the front channel open to tampering, codes can be injected, bearer tokens can be replayed, and shared secrets leak. The security BCP (RFC 9700) and a set of extensions (PKCE, PAR, JAR, JARM, `iss`, private key JWT, DPoP, mTLS) close those gaps step by step. For a security engineer this doc is the checklist: which attacker, which step, which control.

## Core ideas
- **Attacker model (source):** TLS, the JWKS endpoint and honest browsers are trusted; attackers cannot break cryptography. In scope: web attacker, network attacker, token endpoint attacker (client tricked into using a rogue endpoint), malicious resource server, authorization request observer (malware, custom URI handlers, XSS), resource request eavesdropper, and repudiating parties.
- **Trust boundaries:** browser to client; client to AS; client to RS; AS to RS; external IdP to AS; mobile device to AS; API to API (microservices).
- **PAR (RFC 9126), JAR (RFC 9101), JARM (OpenID FAPI spec), PKCE (RFC 7636), `iss` response parameter (RFC 9207), private key JWT (RFC 7523 for client authentication), mTLS (RFC 8705), DPoP (RFC 9449), FAPI (OpenID Foundation profile family).**

![OAuth 2.0 threat model: trust boundaries, threats and controls](assets/oauth-threat-model-trust-boundaries.png)

The diagram draws four parties (user/browser, client, AS/IdP, RS/API) with numbered trust boundaries, then one panel per boundary listing threats and controls. Additional boundaries cover external IdP, mobile device and microservice-to-microservice calls. A strip at the bottom shows the code flow with PKCE and a box of key assets (credentials, code, tokens, signing keys, consent, cookies).

## How it works
### Extensions mapped to the flow

![OAuth flow with security extensions labelled at each step](assets/oauth-security-extensions-sequence.png)

The sequence diagram (from the source document) shows user, user agent, app, OAuth server and API. Labels attached to messages: JAR and PAR on the pushed authorization request, PKCE and JARM on the code response, private key authentication on the token request, sender-constrained on the API request, non-repudiation on token validation, signed response on the API reply.

**Figure: second labelling of the same flow.**

![Sequence of User, App, OAuth Server and Resource Server with PAR+JAR, PKCE+JARM, private key, sender-constrained token and signed response labels](assets/oauth-secure-profile-sequence.png)

This is a cleaner redraw of the diagram above with four lifelines (User, App, OAuth Server, Resource Server) and one named message per step: Pushed Auth Request (PAR + JAR), Login + Consent, Auth Code (PKCE + JARM), Token Request (PKCE + Private Key), Access Token, API Request (Sender-Constrained Token), Token Validation, Signed API Response. It helps to memorise the order. Two labels are loose and should not be repeated in an interview: PKCE is not a property of the code itself (the client sends `code_challenge` in the authorization request and `code_verifier` in the token request), and "Token Validation (Non-Repudiation)" conflates token introspection with non-repudiation, which comes from signed artefacts (signed introspection response, HTTP message signatures).

| Step | Risk | Control |
|---|---|---|
| 1. Authorization request | Anyone can craft or modify front-channel URLs; parameters visible in logs and history; URL length limits | **PAR**: POST the request to `/par`, receive an opaque `request_uri`, redirect the browser with only `client_id` and `request_uri`. **JAR**: put parameters into a signed (optionally encrypted) JWT (`request` or `request_uri`) |
| 2. Code response | Code injection or theft, response tampering, AS mix-up | **PKCE**, exact `redirect_uri` match, `state`/`nonce`, **`iss` parameter** validation, **JARM** (signed response JWT with `iss`, `aud`, `exp`) |
| 3. Token request | Rogue client, leaked or reused shared secret | **Private key JWT** or **mTLS** client authentication; rotate keys; short-lived assertions with `jti` |
| 4. Token and API use | Bearer token theft or replay, malicious RS logging tokens | **Sender-constrained tokens** (DPoP or mTLS), short lifetimes, audience restriction, header-only transport |
| 5. Validation | RS cannot prove validation; AS may deny issuing | Signed introspection responses (JWT introspection response) and audit logs |
| 6. API response | Client cannot prove origin or integrity of response | HTTP message signatures on responses (FAPI 2.0 message signing) |

### Front-channel attacks and fixes
1. **Authorization code injection (two variants).** Attacker puts their own code into the victim's browser (victim ends up logged into the attacker's account) or puts a stolen victim code into their own browser session (attacker gets the victim's access). The client cannot verify the code was issued for this session. **Fix: PKCE for every client.**
2. **AS mix-up.** The attacker runs a rogue AS that the client is tricked into using; the user is bounced to a real AS, and the code ends up with the attacker. **Fix:** the AS adds `iss` to the authorization response (RFC 9207) and the client compares it with the issuer it started with, aborting on mismatch. Also keep a separate redirect URI per AS. [added background]
3. **Front-channel tampering and exposure.** Scopes, amounts or account numbers can be altered or leaked via URL, proxies and Referer. **Fix: PAR** (plus JAR for signed, non-repudiable requests).
4. **PKCE inconsistently applied.** Fix by making it universal (see [03](03-authorization-code-and-pkce.md)).

### Back-channel client authentication
Back-channel endpoints are `/token`, `/par`, introspection and revocation. All should authenticate the client.

| Method | Key material | Strength | Notes |
|---|---|---|---|
| `client_secret` (basic or post) | Shared secret | Low-medium | Easy; secret leaks allow impersonation; never in public clients; rotate |
| `private_key_jwt` (RFC 7523) | Client private key, public key via JWKS | High | JWT with `iss` = `sub` = client_id, `aud` = token endpoint, short `exp` (1-5 min per source), unique `jti`, `kid` for rotation; watch clock skew |
| mTLS (RFC 8705) | X.509 client certificate | Very high | Also binds tokens (`cnf` `x5t#S256`); hard behind TLS-terminating proxies (forward the certificate in a trusted header only); poor browser UX; use for back-end to back-end; see [../07-PKI-and-Certificates/](../07-PKI-and-Certificates/) |

**Figure: mTLS behind a reverse proxy.**

![Client does a mutual TLS handshake with a reverse proxy, which forwards the request to the authorization server with an x-ssl-client-cert header](assets/oauth-mtls-reverse-proxy-sequence.png)

The client presents its X.509 certificate in the TLS handshake with the reverse proxy, which terminates TLS. The proxy forwards the request to the authorization server with the certificate in a header (`x-ssl-client-cert` in the figure), and the client sends `POST /token` without a `client_secret` because the certificate is its credential. The security point: the AS now trusts a header, so the proxy must strip any client-supplied copy of that header, the proxy-to-AS hop must be authenticated or private, and the AS must validate the forwarded certificate chain and match it to the registered client (per RFC 8705). Per RFC 8705 the request still carries `client_id`. [added background]

Source-conflict note for the figure set: `image3.png` of the same source (a `POST /token` with `client_secret` in the body) is shown in [03](03-authorization-code-and-pkce.md#token-request-with-client_secret_post).

Best practice per source: public clients use PKCE and hold no client secret; confidential clients use private key JWT or mTLS.

### Non-repudiation chain
Source summary: sign the request (JAR/PAR), sign the AS response (JARM), signed introspection response, HTTP message signatures on API request and response. Each artefact lets one party prove "I really sent this" in disputes (banking, healthcare).

### FAPI
The Financial-grade API profiles (OpenID Foundation) harden OAuth and OIDC for banking and similar high-risk sectors. FAPI 1.0 Baseline suits read-only access; FAPI 1.0 Advanced suits write and payment APIs and requires signed requests, sender-constrained tokens and strong client authentication. FAPI 2.0 is the newer, simpler profile built around PAR, PKCE, sender-constrained tokens and `iss`, with optional message signing. [added background]

| FAPI element | Defends against |
|---|---|
| PAR + JAR | Authorization request tampering and client impersonation |
| JARM | Response injection, mix-up |
| PKCE | Code interception and injection |
| DPoP or mTLS | Token replay |
| `private_key_jwt` or mTLS | Client impersonation |

## Example
Pushed Authorization Request, then the short redirect:

```http
POST /par HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded
Authorization: Basic base64(client_id:client_secret)

response_type=code&client_id=abc123client&redirect_uri=https%3A%2F%2Fapp.example.com%2Fcallback
&scope=openid%20payments&state=af3s8kd93&code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
&code_challenge_method=S256
```
```json
{ "request_uri": "urn:ietf:params:oauth:request_uri:6esc29fk", "expires_in": 60 }
```
```text
GET /authorize?client_id=abc123client&request_uri=urn:ietf:params:oauth:request_uri:6esc29fk
```

Private key JWT payload (from source, values are placeholders):

```json
{
  "iss": "my-client-id", "sub": "my-client-id",
  "aud": "https://auth.example.com/token",
  "iat": 1722637000, "exp": 1722637300,
  "jti": "b1f94d3e-93f3-41e6-b55b-0d19a24bc9c1"
}
```
Sent as `client_assertion` with `client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer`.

## Pitfalls and misconceptions
- "JAR protects the transport and PAR protects integrity." Reversed: **PAR is transport protection (back channel), JAR is integrity and authenticity** (source cheat sheet).
- Signed JWT request without PAR still travels through the front channel; combine both for high assurance.
- Wildcard or partial redirect URIs, open redirectors on the client, and custom URI schemes in mobile apps enable code theft; use exact match, claimed HTTPS (App Links, Universal Links) and the system browser, not embedded web views.
- Algorithm confusion: accept only expected `alg`, never `none`; JWKS pinned to the issuer with key rotation.
- Introspection abuse and "token introspection as an oracle": authenticate RS callers and restrict what introspection returns.
- ID token used as access token; broken object-level authorization (BOLA/IDOR) at the API; excessive scopes; DoS on token endpoint. All listed in the threat-model image; tokens do not replace API authorization.
- Logging tokens and `Authorization` headers in proxies or APM tools.
- Over-trusting a shared secret in a mobile app: it can be extracted.

> **Note (source conflict):** the client authentication comparison table marks private key JWT as "Suitable for Public App: Yes (with care)". A public client cannot protect a long-term private key, so its JWT authenticates nothing beyond what a secret would. Use PKCE for public clients and per-instance keys with DPoP; reserve private key JWT for confidential clients.

> **Note (source conflict):** the source says the draft "JWT Response for OAuth Token Introspection" is a draft. It has since been published as an RFC (I believe RFC 9701; verify before citing). HTTP Message Signatures are RFC 9421. [added background]

> **Note (source conflict):** the FAPI text in the source is muddled ("FAPI1 (Read-Only and Read-Write APIs)", "FAPI2 (Security Profile - Advanced)" in one place; "FAPI 1.0 Baseline / Advanced" in another). Use: FAPI 1.0 Baseline and Advanced (read versus write), and FAPI 2.0 as a separate newer profile. The source also says RFC 7523 + RFC 7521 for private key JWT, which is right (JWT profile and the generic assertion framework).

## Interview questions
1. **What do PKCE, PAR, JAR and JARM each fix?** PKCE: code injection/theft. PAR: front-channel exposure and tampering. JAR: signed, non-repudiable request. JARM: signed, authenticated response.
2. **What is an AS mix-up attack and the fix?** Client tricked into using a rogue AS and sending a real AS's code to it; fix with the `iss` response parameter and per-AS redirect URIs.
3. **How do you stop token replay?** Sender-constrain with DPoP or mTLS, short lifetimes, audience restriction, TLS.
4. **How do you authenticate a confidential client without a shared secret?** `private_key_jwt` (RFC 7523) or mTLS (RFC 8705).
5. **Name trust boundaries and one control for each.** Browser-client: Secure/HttpOnly/SameSite cookies and CSP; client-AS: exact redirect match and client auth; client-RS: scope, audience and sender-constrained tokens; AS-RS: JWKS key rotation and introspection; API-API: mTLS and token exchange with narrow audience.

## Recap
- Attacker model: no broken TLS; web, network, rogue endpoint and malicious RS attackers.
- Control per step: PAR/JAR, PKCE/JARM/`iss`, private key JWT or mTLS, DPoP or mTLS binding.
- PKCE for all clients; validate `iss`; exact redirect URIs.
- Prefer asymmetric client authentication for confidential clients.
- Sender-constrained tokens neutralise stolen bearer tokens.
- FAPI bundles these for regulated sectors; RFC 9700 is the baseline for everyone.

## Sources
- `secImg/Oauth/Oauth Security Model.docx` (all sections: attacker model, flow extensions, FAPI, front channel, back channel, securing tokens, non-repudiation)
- `secImg/OauthThreatModel.png` (full)
- `secImg/OIDC.png` (panels 10-14)
