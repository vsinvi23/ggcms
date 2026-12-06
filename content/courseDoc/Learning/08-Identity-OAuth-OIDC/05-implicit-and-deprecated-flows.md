# Implicit and resource owner password grants (deprecated)

## Why it matters
Older tutorials, legacy systems and some of the source diagrams still show the implicit grant and the resource owner password credentials (ROPC) grant. You need to recognise them, explain precisely why they were dropped, and know the replacement. In interviews, "implicit is fine for SPAs" is a red flag answer.

## Core ideas
- **Implicit grant (RFC 6749 section 4.2):** the AS returns the access token directly in the redirect URI fragment. No back-channel token exchange. Designed in 2012 for JavaScript apps that could not make cross-origin token requests.
- **ROPC grant (RFC 6749 section 4.3):** the client collects the user's username and password and sends them to the token endpoint.
- **Status:** RFC 9700 (OAuth 2.0 Security Best Current Practice, 2025): clients SHOULD NOT use implicit or any response type that returns access tokens in the authorization response (unless the token is sender-constrained and injection is otherwise prevented); the ROPC grant MUST NOT be used. Both are removed in the OAuth 2.1 draft. [added background]
- **Replacements:** authorization code + PKCE ([03](03-authorization-code-and-pkce.md)) for browser, mobile and desktop apps; modern browsers support CORS so SPAs can call `/token` directly. For migration of legacy first-party password logins, use authorization code with a first-party login page or the device flow where applicable.

## How it works
### Implicit flow (for recognition only)

![OAuth 2.0 implicit grant flow](assets/oauth-implicit-flow.png)

The diagram shows a browser-based client with front-channel steps 1-5 and in-browser steps 6-9 (extract the token from the fragment, call the API, display data). A parameter table, a sample redirect URL and a "not suitable for" list are alongside.

1. User opens the SPA.
2. SPA redirects the browser to `GET /authorize?response_type=token&client_id=...&redirect_uri=...&scope=...&state=...` (OIDC variant: `response_type=id_token token` plus `nonce`).
3. AS authenticates the user and obtains consent.
4. AS redirects to `https://app.example.com/callback#access_token=...&token_type=Bearer&expires_in=3600&scope=...&state=...`. The fragment is not sent to the server by the browser but is readable by any script in the page.
5. SPA's JavaScript parses `window.location.hash`, validates `state`, uses the token, and should strip the fragment from history.
6. SPA calls the API with `Authorization: Bearer`.

There is no `/token` call, no client authentication, no PKCE and normally no refresh token.

![Implicit grant compared with authorization code](assets/oauth-implicit-vs-code-comparison.png)

This second diagram repeats the implicit flow and adds a side-by-side table (implicit versus authorization code: token in fragment versus code in query, no exchange step, higher exposure, PKCE not applicable) and a list of "preventive measures if you must keep it".

### ROPC flow (for recognition only)

![OAuth 2.0 resource owner password credentials grant](assets/oauth-ropc-password-grant.png)

The diagram shows six steps: the client collects the username and password, posts them with `grant_type=password` plus client authentication to `/token`, the AS validates and returns an access token (and optional refresh token), then the client calls the API.

```http
POST /oauth/token HTTP/1.1
Content-Type: application/x-www-form-urlencoded
Authorization: Basic base64(client_id:client_secret)

grant_type=password&username=user@example.com&password=[redacted]&scope=read:orders
```

## Example
Why the implicit token is exposed. A script on the callback page (or any injected script, extension or compromised third-party library) can do:

```javascript
// any script running in the page origin can read the token
const params = new URLSearchParams(window.location.hash.slice(1));
const token = params.get("access_token");
```

Equivalent migration to authorization code with PKCE: change `response_type=token` to `response_type=code`, add `code_challenge` and `code_challenge_method=S256`, and exchange the returned code at `/token` with the `code_verifier`.

## Pitfalls and misconceptions
- **Token in the URL.** Browser history, Referer headers, proxy and server logs, shoulder surfing and open redirects all can leak the fragment contents. Authorization code puts only a one-time code in the URL.
- **No sender authentication.** Anyone who obtains the redirect URL gets a usable token; there is no PKCE-style binding and no way for the client to prove it is the legitimate recipient.
- **Token injection and replay.** The client cannot verify the token was issued for this session; `nonce` helps for ID tokens only.
- **Third-party scripts and XSS.** Tokens in browser memory or `localStorage` are reachable by injected script. See [10](10-cookies-and-session-security.md).
- **ROPC defeats the point of OAuth.** The client sees the password, so a compromised client steals credentials; users are trained to type passwords into apps; MFA, SSO, consent and federated login do not work; password stuffing is easy for the client.
- **"Trusted first party" is a weak argument.** First-party apps can use authorization code with PKCE and the same login UI.
- If you must operate a legacy ROPC endpoint temporarily: HTTPS only, strict rate limiting and account lockout, never log passwords, short token lifetimes (all from source), and plan migration.

> **Note (source conflict):** `implicit_grant.png` step 6 says to store the token "in memory (not recommended in localStorage if avoidable)", while the best-practices panel of `implicit_grant_sec.png` says "Do NOT store tokens in localStorage. Prefer in-memory storage only." Use the stricter statement. Neither image presents implicit as recommended; both label it legacy and mention the OAuth 2.1 draft deprecation, which matches current guidance.

> **Note (source conflict):** the interview cheat sheet rates ROPC "Discouraged" and the password-grant diagram frames it as acceptable for "highly trusted first-party apps". Current guidance (RFC 9700) is MUST NOT. The grant comparison diagram's "Use only for highly trusted first-party applications" should be read as a legacy-migration note, not a recommendation.

## Interview questions
1. **Why is the implicit grant deprecated?** Access tokens appear in the URL and browser, there is no way to bind the token to the requesting client, no refresh handling, and authorization code with PKCE plus CORS removes the original reason for it.
2. **Why is ROPC bad?** The client handles the user's password, which breaks delegation, MFA and SSO and increases credential theft risk.
3. **What replaces implicit for SPAs?** Authorization code with PKCE (or a backend-for-frontend that holds tokens).
4. **Where does the access token travel in implicit?** In the URL fragment of the redirect, which stays in the browser.
5. **When would you still see these?** Legacy systems; migration tasks; very old SDKs.

## Recap
- Implicit returns tokens in the front channel; ROPC hands the password to the client.
- RFC 9700: implicit SHOULD NOT, ROPC MUST NOT be used.
- Replace both with authorization code + PKCE.
- Implicit tokens leak via history, logs, Referer and XSS; no PKCE binding.
- Do not store tokens in `localStorage`.
- If a legacy endpoint must stay: TLS, rate limits, lockout, short lifetimes, migration plan.

## Sources
- `secImg/Oauth/implicit_grant.png` and `secImg/Oauth/implicit_grant_sec.png` (near-duplicate diagrams, full)
- `secImg/resource_pwd_grant.png` (full diagram)
- `secImg/Oauth/comp_grant.png` (grant status labels)
- `secImg/OauthIntervie.png` (sections 2, 4, 9)
