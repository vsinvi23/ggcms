# Web security basics: XSS and CSRF

## Why it matters
Cross-site scripting (XSS) and cross-site request forgery (CSRF) are the two classic browser-side attacks. They look alike (a victim's browser does something the attacker wants) but need different defences: XSS abuses the user's trust in a site, CSRF abuses the site's trust in the user's browser.

## Core ideas
- **XSS**: an attacker gets a malicious script to run in a victim's browser in the context of a trusted site. The script can read data the page can read, act as the user, log keystrokes, steal non-HttpOnly cookies or redirect the user.
  - **Stored XSS**: the payload is saved on the server (for example a comment) and runs for every viewer. The source calls it the most dangerous.
  - **Reflected XSS**: the payload is in a link or request and is echoed back in the response; the victim must click the link (email, search result, advertisement).
  - **DOM-based XSS** [added background]: the flaw is in client-side JavaScript that writes untrusted data into the DOM; the payload may never reach the server. The source covers only stored and reflected.
- **CSRF**: the attacker causes a logged-in victim's browser to send a state-changing request to a site that identifies the user by an ambient credential (typically a cookie). The attacker cannot read the response, only trigger the action.

CSRF preconditions (source): cookie-based session handling, and no unpredictable request parameters the attacker would need to guess.

## How it works

### XSS

![Stored XSS flow: hacker injects script into website, browser loads it and runs it](assets/xss-attack-flow.png)

The diagram shows the attacker injecting a script into the website, a victim's browser accessing the website, and the website returning the page so the browser runs the script.

![Reflected XSS flow: hacker sends malicious link to user, user clicks, browser sends sensitive information to the hacker](assets/reflected-xss-flow.png)

The diagram shows the attacker sending a malicious link to the user, the user clicking it so the script executes in the browser, and the browser sending sensitive information to the attacker.

Defences, in order of importance:
1. **Contextual output encoding**: encode untrusted data for the context it is placed in (HTML body, attribute, JavaScript, URL, CSS). Use framework auto-escaping (React JSX, Jinja2 autoescape, Thymeleaf) and avoid raw-HTML sinks such as `innerHTML` and `dangerouslySetInnerHTML`.
2. **Input validation** (type, length, format, allowlist) as defence in depth, not as the main fix.
3. **Sanitisation with an allowlist** when users may submit HTML (a maintained library such as DOMPurify), never hand-written regexes.
4. **Content Security Policy (CSP)** to restrict script sources and block inline scripts.
5. **HttpOnly, Secure, SameSite cookies** so a successful script cannot trivially read the session cookie. This limits cookie theft but does not stop the script acting as the user.

> **Note (source conflict):** the source recommends "blacklisting HTML tags" as sanitisation. Current practice is the opposite: allowlist what is permitted, and rely primarily on output encoding. Blocklists are routinely bypassed.

### CSRF

GET example from the source (bank site, logged-in user):
```http
GET http://abcbank.com/transfer.do?acct=Bob&amount=$500
```
The attacker swaps the account and sends the victim a link:
```html
<a href="http://abcbank.com/transfer.do?acct=attacker&amount=$500">Get the offer!</a>
```
POST example: the attacker hosts a page with an auto-submitting hidden form pointing at the bank:
```html
<body onload="document.csrf.submit()">
  <form action="http://abcbank.com/transfer" method="POST" name="csrf">
    <input type="hidden" name="amount" value="500">
    <input type="hidden" name="account" value="attacker">
  </form>
</body>
```
The browser attaches the victim's session cookie automatically, so the bank sees an authenticated request.

Defences:
1. **Anti-CSRF (synchroniser) token**: the server generates a random per-session (or per-request) token, embeds it in forms, and rejects state-changing requests whose token does not match. An attacker's page cannot read it because of the same-origin policy.
2. **SameSite cookies**: `SameSite=Lax` or `Strict` stops the browser sending the cookie on cross-site requests. [added background] Modern browsers treat cookies without an explicit SameSite attribute as Lax by default, but set it explicitly.
3. **Never change state with GET.** Use POST/PUT/PATCH/DELETE for state changes.
4. [added background] Additional checks: verify `Origin`/`Referer`, require a custom header on API calls, re-authenticate for sensitive actions.

## Example

Minimal correct cookie and CSP settings (Express-style headers):
```js
res.cookie("sid", sessionId, {
  httpOnly: true,   // not readable by JavaScript
  secure: true,     // HTTPS only
  sameSite: "lax",  // not sent on cross-site POSTs
});
res.set("Content-Security-Policy", "default-src 'self'; script-src 'self'");
```
And output encoding instead of string concatenation:
```js
// Vulnerable
el.innerHTML = "Hello " + userName;
// Safe: treat the data as text
el.textContent = "Hello " + userName;
```

## Pitfalls and misconceptions
- "Input validation stops XSS." It helps, but the root fix is encoding at output for the correct context.
- "HttpOnly prevents XSS." It only protects the cookie value; scripts can still make authenticated requests.
- "POST is safe from CSRF." Hidden auto-submitting forms defeat that (see the POST example).
- "CSRF tokens protect against XSS." A script running in your origin can read the token; XSS defeats CSRF defences.
- "APIs with bearer tokens in the Authorization header need CSRF tokens." Browsers do not attach those headers automatically, so classic CSRF does not apply; it does apply when the API accepts cookies. [added background]
- Advice aimed only at users ("log out", "do not let browsers remember passwords") is a weak control; the site must defend itself.
- Rich-text fields and URL parameters echoed into error pages are common reflected/stored XSS sinks.

## Interview questions
1. **Stored vs reflected XSS?** Stored persists on the server and hits every viewer; reflected arrives via a crafted request or link and hits whoever clicks. DOM-based happens purely in client-side code.
2. **How do you prevent XSS?** Contextual output encoding, allowlist sanitisation where HTML is allowed, CSP, safe DOM APIs, and HttpOnly cookies as damage limitation.
3. **What conditions make CSRF possible?** Cookie-based (ambient) authentication and requests with no unguessable parameters.
4. **How do SameSite cookies help?** The cookie is not attached to cross-site requests, so a forged request arrives unauthenticated.
5. **Why can an XSS bug bypass CSRF protection?** The attacker's script runs in the site's origin, so it can read the token and send valid requests.

## Recap
- XSS = script runs in the victim's browser; types: stored, reflected, DOM-based.
- CSRF = forged state-changing request riding on the victim's cookies.
- Primary XSS fix: contextual output encoding plus CSP.
- Primary CSRF fixes: anti-CSRF tokens and SameSite cookies; no state change on GET.
- XSS defeats CSRF defences, so fix XSS first.
- Cookie flags: HttpOnly, Secure, SameSite.

## Sources
- `secImg/WebSecurity/WebSecurity.docx` (sections "Cross-site Scripting Attack (XSS)", "Cross-site Request Forgery (CSRF)"; images `image1.png`, `image2.png`)
- Cross-links: [Identity, OAuth and OIDC](../08-Identity-OAuth-OIDC/) for session and token handling; [OWASP API Top 10 part 2](04-owasp-api-top-10-part2.md) for CORS and headers
