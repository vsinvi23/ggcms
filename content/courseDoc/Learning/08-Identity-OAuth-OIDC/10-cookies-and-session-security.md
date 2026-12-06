# Cookies and session security

## Why it matters
Even in OAuth and OIDC setups, the browser session that follows login is usually a cookie. Cookie flags, CSRF defences, CSP and session handling decide whether an XSS or network attacker can take over accounts. These are the first controls reviewers check on any web app and a standard interview topic.

## Core ideas
- **Cookie:** small key-value pair the server stores in the browser with `Set-Cookie`; the browser sends it back automatically in the `Cookie` header to matching requests. HTTP is stateless, so cookies carry session identity.
- **Session ID cookie:** opaque random identifier; the data lives on the server.
- **Attributes:**

| Attribute | Effect |
|---|---|
| `HttpOnly` | JavaScript cannot read it through `document.cookie` (limits theft by XSS) |
| `Secure` | Sent only over HTTPS |
| `SameSite=Strict` | Never sent on cross-site requests |
| `SameSite=Lax` | Sent on cross-site top-level navigations using safe methods (GET), not on cross-site sub-requests or POSTs |
| `SameSite=None` | Sent cross-site; must also be `Secure` |
| `Max-Age` / `Expires` | Lifetime; absent means a session cookie |
| `Domain` / `Path` | Scope. Omitting `Domain` keeps the cookie host-only, which is safer |

- **Same-origin policy (SOP):** scripts from one origin (scheme + host + port) cannot read another origin's DOM or data. **Site** (used by SameSite) is coarser: the registrable domain, so `a.example.com` and `b.example.com` are same-site but different origins. [added background]
- **CSRF:** a malicious site causes the victim's browser to send an authenticated request, because cookies are attached automatically.
- **CSP (Content Security Policy):** response header listing allowed content sources, limiting what injected scripts can do.

The source document opens with a decorative cookie illustration (browser, cookie, server, and four threat icons: session hijacking, XSS, CSRF, cookie theft via insecure transport). It carries no additional detail and is not embedded.

## How it works
### Cookie life cycle
1. User logs in; server creates a session and responds:
   `Set-Cookie: session_id=xyz123; Secure; HttpOnly; SameSite=Strict; Path=/`
2. Browser stores it and sends `Cookie: session_id=xyz123` with each matching request.
3. Server looks up the session, authorizes the request.
4. On logout, idle timeout or absolute timeout the server deletes the session, and the cookie is expired.

### Threats and controls (from source, corrected)

| Threat | Mechanism | Primary controls |
|---|---|---|
| XSS cookie theft | Injected script reads `document.cookie` | `HttpOnly`; output encoding and input validation; CSP (`script-src` with nonces or hashes) |
| Network sniffing | Cookie sent over HTTP | `Secure`; HTTPS everywhere; HSTS |
| CSRF | Browser sends cookie on a forged cross-site request | `SameSite` (Lax or Strict); anti-CSRF token; origin and `Referer` checks on state-changing requests; custom header requirement |
| Cookie tampering | User edits cookie value | Opaque server-side session ID; or HMAC-signed (and if sensitive, encrypted) cookie; validate on the server |
| Clickjacking | Site framed by an attacker page | CSP `frame-ancestors 'none'` (or `X-Frame-Options`); cookies alone do not help |
| Tracking | Third-party cookies | Block third-party cookies; `SameSite`; privacy review |
| Session fixation | Attacker plants a known session ID before login | Issue a new session ID on login and on privilege change |
| Session hijack after theft | Stolen session cookie replayed | Short lifetimes, rotation, binding signals (device, IP changes as risk signals), re-authentication for sensitive actions |

### CSRF protection patterns
| Technique | How it works |
|---|---|
| Synchroniser token | Server generates a random token per session, embeds it in forms or sends it for AJAX, and verifies it on every state-changing request (the attacker's page cannot read it) |
| Double-submit cookie | Token set in a cookie and also sent in a request header or body; server checks equality. Safer if the token is signed or bound to the session |
| `SameSite` cookies | Browser withholds the session cookie on cross-site requests |
| Origin / Referer validation | Reject state-changing requests with a foreign `Origin` |
| Custom header (for example `X-CSRF-Token`) | Cross-site forms cannot add custom headers without a CORS preflight |

The token comes from the server (cookie such as `XSRF-TOKEN`, hidden form field, or response header), never from the browser. If the token cookie is not `HttpOnly`, an XSS attacker can read it; CSRF tokens do not defend against XSS. Combine `SameSite` with tokens, and validate `Origin` or `Referer` on sensitive POSTs (source).

### CSP basics
Example header from the source:

```http
Content-Security-Policy: default-src 'self'; script-src 'self' https://apis.example.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none';
```

- `default-src 'self'`: load resources only from the same origin.
- `script-src`: limits script sources; use nonces or hashes instead of `unsafe-inline`.
- `object-src 'none'`: no plugins. `base-uri 'self'`: stops `<base>` hijacking. `frame-ancestors 'none'`: blocks framing.
- Roll out with `Content-Security-Policy-Report-Only` and a report endpoint first.
- Trade-offs: breaks inline scripts and third-party widgets, needs maintenance for every new integration, a misconfigured policy gives false confidence.

### Session management rules
1. Random session IDs of at least 128 bits from a CSPRNG (OWASP guidance). [added background]
2. New session ID after login and privilege change.
3. Idle timeout and absolute timeout; destroy the server session on logout.
4. Do not put tokens or sessions in URLs.
5. Use the `__Host-` cookie name prefix (requires `Secure`, `Path=/`, no `Domain`) to prevent subdomain overwrites. [added background]
6. HTTPS plus HSTS; keep cookies host-only.

## Example
Hardened session cookie in a Node.js Express app using `express-session` (secret from environment, not from source):

```javascript
const session = require("express-session");

app.use(session({
  name: "__Host-sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: true,          // requires HTTPS (behind a proxy, set app.set("trust proxy", 1))
    sameSite: "lax",       // "strict" if no cross-site entry links are needed
    path: "/",
    maxAge: 30 * 60 * 1000 // 30 minutes idle window
  }
}));

// after successful login
req.session.regenerate(() => { req.session.userId = user.id; /* ... */ });
```

Client-side: send a CSRF token from a meta tag in a custom header, and never keep OAuth tokens in `localStorage`:

```javascript
fetch("/api/data", {
  method: "POST",
  credentials: "same-origin",
  headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
  body: JSON.stringify({ foo: "bar" })
});
```

## Pitfalls and misconceptions
- **`HttpOnly` stops theft, not abuse.** An XSS payload can still make authenticated requests from the victim's browser.
- **`SameSite=Strict` is not a complete CSRF fix** for every case (same-site subdomain attacks, older browsers) and breaks inbound links that need the session. Keep tokens for sensitive actions.
- **`SameSite` is about site, not origin.** A compromised sibling subdomain is same-site.
- **Encrypting a cookie is not the same as signing it.** Encryption gives confidentiality; use authenticated encryption or an HMAC to prevent tampering. Best: keep data server-side and store only an ID.
- **Storing PII, passwords or card data in cookies** is never acceptable (source).
- **CSP is defence in depth, not a replacement** for output encoding.
- **Third-party cookies** are increasingly blocked by browsers; cross-site login embeds need `SameSite=None; Secure` and may still break. [added background]
- **Token storage for SPAs.** The source suggests keeping tokens in memory or a secure cookie. In-memory tokens are lost on reload; a server-side session cookie (backend-for-frontend pattern) avoids exposing tokens to JavaScript at all. [added background]
- **A client-side security wrapper** (injecting CSRF tokens, blocking `eval`, applying nonces) helps hygiene but does not replace server-side checks.

> **Note (source conflict):** the source lists "CORS Control" as a CSRF technique and says `SameSite=Strict` "reduces tracking". CORS governs whether scripts may read cross-origin responses; it does not stop the browser from sending simple cross-site requests, so it is not a CSRF defence. `SameSite` limits which requests carry a cookie; it is not a privacy or anti-tracking control as such.

> **Note (source conflict):** the source says "Strict: best for CSRF prevention" and presents Strict as the general default. Modern browsers default unspecified cookies to `Lax`, which balances CSRF protection and usability; choose Strict only where the user experience allows it. [added background]

## Interview questions
1. **What do `HttpOnly`, `Secure` and `SameSite` do?** `HttpOnly` hides the cookie from JavaScript; `Secure` sends it only over HTTPS; `SameSite` controls sending on cross-site requests (CSRF).
2. **How does CSRF work and how do you stop it?** Browser auto-sends cookies on forged cross-site requests; stop with SameSite cookies plus anti-CSRF tokens and Origin checks.
3. **Does CSP replace HttpOnly?** No; they are layers. CSP reduces what injected script can do, `HttpOnly` stops script reading the cookie.
4. **Session fixation and the fix?** Attacker sets a known session ID before login; regenerate the ID on login.
5. **Same-origin versus same-site?** Origin = scheme, host, port; site = registrable domain (plus scheme in modern definitions).

## Recap
- Session cookie: `Secure; HttpOnly; SameSite=Lax/Strict`, opaque ID, short idle and absolute timeouts.
- Regenerate the session ID on login; invalidate on logout.
- CSRF: SameSite plus token plus Origin check; CORS is not a CSRF defence.
- XSS: output encoding, CSP with nonces, `HttpOnly`.
- Never store sensitive data or long-lived tokens in cookies or `localStorage`.
- Use HTTPS and HSTS; prefer host-only and `__Host-` cookies.

## Sources
- `Web Cookie.docx` (all sections: introduction, threat table, protection list, CSRF, CSP, SOP, browser role, client wrapper, checklist)
- `Web Cookie.docx` embedded image (decorative cookie illustration; skipped)
- `secImg/OauthThreatModel.png` (Browser to Client boundary controls)
