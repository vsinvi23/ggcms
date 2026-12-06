# Client credentials and device authorization grants

## Why it matters
Two grants cover cases where the normal browser redirect does not apply: machine-to-machine calls (no user) and devices without a usable browser or keyboard (TVs, CLIs, IoT). Both are current, supported grants, and both appear constantly in microservice and tooling designs.

## Core ideas
- **Client credentials grant (RFC 6749 section 4.4):** a confidential client authenticates as itself and receives an access token for its own resources. No user, no consent screen, normally no refresh token.
- **Client authentication methods:** `client_secret_basic` (HTTP Basic; recommended over body), `client_secret_post`, `private_key_jwt` (RFC 7523 assertion signed with the client's private key), mutual TLS (RFC 8705). Private key JWT and mTLS are stronger than shared secrets. Details in [09](09-oauth-threat-model.md).
- **Device authorization grant (RFC 8628):** the device gets a `device_code` and a short `user_code`, the user approves on a second device, and the first device polls the token endpoint.
- **device_code:** secret handle the device uses when polling. **user_code:** short human-typable code. **verification_uri:** where the user goes. **interval:** minimum polling interval in seconds.

## How it works
### Client credentials

![OAuth 2.0 client credentials grant](assets/oauth-client-credentials-flow.png)

The diagram shows five steps between a confidential client (job, service or backend), the AS and the RS, plus parameter tables, a decoded sample token, curl samples, the client authentication options and a security checklist. It notes that no refresh token is issued.

1. Client sends `POST /oauth/token` with `grant_type=client_credentials` and optional `scope`, authenticating itself (Basic header, or private-key JWT, or mTLS).
2. AS validates the client, the grant type and that the requested scopes are allowed for this client.
3. AS returns `access_token`, `token_type=Bearer`, `expires_in`, `scope` (RFC 6749 says a refresh token SHOULD NOT be included).
4. Client calls the API with `Authorization: Bearer <access_token>`.
5. RS validates signature or introspection, `iss`, `aud`, `exp` and scopes.

```mermaid
sequenceDiagram
  participant C as Client (service)
  participant AS as Authorization server
  participant RS as Resource server
  C->>AS: POST /token grant_type=client_credentials (client auth)
  AS->>AS: authenticate client, check scopes
  AS->>C: access_token, expires_in (no refresh token)
  C->>RS: GET /v1/orders, Authorization: Bearer
  RS->>C: 200 / 401 / 403
```

The access token's `sub` is the client itself (source example: `client-app-125`), so the RS must not treat it as a user token.

### Device authorization grant

![OAuth 2.0 device authorization grant](assets/oauth-device-authorization-flow.png)

The diagram shows four parties (device, AS, user on a phone or laptop, RS) and ten numbered steps: device code request, response with codes, display to the user, user visits the verification URI, user signs in and approves, device polls, `authorization_pending` while waiting, tokens on approval, API call, validation. A comparison table sets it against other grants.

1. Device posts to the device authorization endpoint: `POST /oauth/device_authorization` with `client_id` and `scope`.
2. AS responds with `device_code`, `user_code`, `verification_uri`, optional `verification_uri_complete`, `expires_in` (source: 1800 seconds) and `interval` (default 5 seconds).
3. Device shows `verification_uri` and `user_code` (or a QR code of the complete URI).
4. User opens the URI on another device, enters the code, signs in (with MFA) and approves.
5. Meanwhile the device polls the token endpoint every `interval` seconds:
   `POST /oauth/token` with `grant_type=urn:ietf:params:oauth:grant-type:device_code`, `device_code`, `client_id`.
6. While pending the AS returns `authorization_pending`; if polling too fast, `slow_down` (the device must increase the interval by 5 seconds, RFC 8628); on denial `access_denied`; after expiry `expired_token`.
7. On approval the AS returns the access token (and refresh token if allowed, and ID token for OIDC).
8. Device calls the API with the bearer token.

## Example
Client credentials with curl (placeholders only):

```bash
curl -X POST https://auth.example.com/oauth/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -u "client-app-123:${CLIENT_SECRET}" \
  -d "grant_type=client_credentials" \
  -d "scope=read:orders write:orders"
```

Device polling loop sketch (Python, `requests`):

```python
import time, requests

def poll(token_url, client_id, device_code, interval):
    while True:
        time.sleep(interval)
        r = requests.post(token_url, data={
            "grant_type": "urn:ietf:params:oauth:grant-type:device_code",
            "device_code": device_code,
            "client_id": client_id,
        })
        body = r.json()
        err = body.get("error")
        if err == "authorization_pending":
            continue
        if err == "slow_down":
            interval += 5
            continue
        r.raise_for_status()        # access_denied, expired_token and others end the loop
        return body
```

## Pitfalls and misconceptions
- **Client credentials is not for public clients.** A secret in a SPA or mobile app is no secret. Source: "Not suitable for browser-based or public clients."
- **Shared secrets leak.** Rotate them, keep them in a vault, prefer `private_key_jwt` or mTLS for high security, and give each service its own client and least-privilege scopes.
- **Machine tokens confused with user tokens.** The RS should check `aud` and scopes, and APIs that need user context must not accept a client-credentials token as a user.
- **Store the token in memory** and cache it until near expiry; do not request a new token per call (source: avoid persistent storage).
- **Device flow phishing.** An attacker can start a device flow, send the victim the `user_code` and trick them into approving. Show the client name and scopes clearly on the verification page, use short code lifetimes and rate-limit code entry. [added background]
- **Device flow does not use PKCE** (source table and RFC 8628). Protection is the high-entropy `device_code`, short expiry and polling limits.
- **Polling faster than `interval`** gets you `slow_down` or blocked.
- The device flow suits input-constrained devices only; for a normal browser app use authorization code + PKCE ([03](03-authorization-code-and-pkce.md)).

## Interview questions
1. **When do you use client credentials?** Service-to-service calls, scheduled jobs and microservice calls where the client acts on its own behalf with no user.
2. **How would you strengthen client authentication beyond a secret?** `private_key_jwt` (JWT with `iss` and `sub` = client_id, `aud` = token endpoint, short `exp`, unique `jti`) or mutual TLS with certificate-bound tokens.
3. **Explain the device flow.** Device obtains device_code and user_code, user approves on another device, device polls with the device_code until tokens or an error.
4. **What do `authorization_pending` and `slow_down` mean?** User has not finished yet, keep polling; you are polling too fast, add 5 seconds to the interval.
5. **Does the client credentials grant return a refresh token?** No; the client can simply authenticate again.

## Recap
- Client credentials: confidential client, no user, no refresh token, `sub` is the client.
- Prefer `private_key_jwt` or mTLS to shared secrets; rotate and scope tightly.
- Device flow: device_code + user_code + verification_uri, user approves elsewhere, device polls.
- Honour `interval`; handle `authorization_pending`, `slow_down`, `expired_token`, `access_denied`.
- Device flow has no PKCE and is vulnerable to social-engineering of the user code.
- Always TLS; cache tokens in memory; validate `aud` and scopes at the RS.

## Sources
- `secImg/Oauth/Client_grant_sec.png` (full diagram)
- `secImg/Oauth/Device_flow.png` (full diagram)
- `secImg/Oauth/Oauth Security Model.docx` (section "Client Authentication Methods", "Private Key JWT")
- `secImg/OauthIntervie.png` (grant table, flow pattern comparison)
