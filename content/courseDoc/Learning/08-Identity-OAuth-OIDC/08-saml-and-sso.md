# SAML 2.0 and single sign-on

## Why it matters
Most enterprise software (Salesforce, SAP, Workday, internal portals) still logs in through SAML 2.0, while newer apps use OIDC. A security engineer must know both, how SSO actually works, how to choose between them, and where SAML implementations break (XML signatures, assertion validation).

## Core ideas
- **SAML 2.0 (Security Assertion Markup Language):** XML standard for exchanging authentication and attribute data between an IdP and a Service Provider (SP). Mainly browser-based web SSO.
- **IdP (Identity Provider):** authenticates the user and issues assertions, often backed by a directory (AD, LDAP). **SP (Service Provider):** the application that consumes assertions.
- **Assertion:** signed XML statement with *Issuer*, *Subject* (NameID), *Conditions* (validity window `NotBefore`/`NotOnOrAfter` and `AudienceRestriction`), *AuthnStatement* (how and when authenticated) and optional *AttributeStatement* (roles, email).
- **AuthnRequest:** SP's request asking the IdP to authenticate. **Response:** IdP's message containing the assertion, posted to the SP's Assertion Consumer Service (ACS) URL.
- **Bindings:** how messages are carried: HTTP Redirect (usually for requests), HTTP POST (usually for responses).
- **Metadata:** XML describing entity IDs, endpoints and signing certificates, exchanged between IdP and SP.
- **SSO:** the user authenticates once at the IdP and gets into many apps without logging in again, because the IdP holds the session.

![OAuth 2.0 vs OIDC vs SAML 2.0 complete guide](assets/oauth-vs-oidc-vs-saml.png)

The image has three columns, one per protocol, each with components, a typical sequence, "what it provides" and "what it does not provide" boxes, then a comparison table, a "when to use what" section and a picture of all three under one IdP (Okta, Azure AD, Ping, Keycloak).

## How it works
### SP-initiated SAML web SSO

![OIDC vs SAML 2.0 comparison](assets/oidc-vs-saml-comparison.png)

The diagram places the OIDC code flow (10 steps) next to the SAML browser SSO flow (7 steps), a feature comparison table, a sample SAML assertion and "use when" lists.

1. User requests a protected page at the SP.
2. SP creates an `AuthnRequest` (with ID, issuer, ACS URL) and redirects the browser to the IdP's SSO URL, usually via the HTTP-Redirect binding, with `RelayState` carrying the original URL.
3. IdP authenticates the user (or uses an existing IdP session).
4. IdP builds a signed assertion inside a `Response`.
5. IdP returns an auto-submitting HTML form and the browser POSTs the response to the SP's ACS URL (HTTP-POST binding).
6. SP validates the response (below).
7. SP creates a local session (cookie) and grants access.

```mermaid
sequenceDiagram
  participant U as User browser
  participant SP as Service provider
  participant IdP as Identity provider
  U->>SP: GET /protected
  SP->>U: 302 to IdP with AuthnRequest + RelayState
  U->>IdP: AuthnRequest
  IdP->>U: login page
  U->>IdP: credentials / MFA
  IdP->>U: HTML form with signed SAMLResponse
  U->>SP: POST /acs (SAMLResponse, RelayState)
  SP->>SP: validate signature, conditions, audience
  SP->>U: Set-Cookie session, redirect to /protected
```

### What the SP must validate
1. XML signature on the response or the assertion, against the IdP's certificate from metadata, and that the signed element is the one actually used (see wrapping attacks).
2. `Issuer` equals the expected IdP entity ID.
3. `Conditions`: current time inside `NotBefore`/`NotOnOrAfter` (allow small skew).
4. `AudienceRestriction` contains the SP's entity ID.
5. `SubjectConfirmationData`: `Recipient` equals the ACS URL; `NotOnOrAfter` not passed; `InResponseTo` matches the AuthnRequest ID (for SP-initiated flows).
6. One-time use: reject replayed assertion IDs within the validity window.
7. Check the status code of the response.

### SAML versus OIDC versus OAuth (from the source diagrams)

| | OAuth 2.0 | OIDC | SAML 2.0 |
|---|---|---|---|
| Purpose | Authorization (delegated API access) | Authentication + authorization | Authentication / SSO (plus attributes) |
| Authenticates the user? | No | Yes | Yes |
| Token | Access token (JWT or opaque) | ID token (JWT) + access token | XML assertion |
| Format | JSON/JWT | JSON/JWT | XML |
| Transport | HTTPS/REST | HTTPS/REST | HTTP redirect / POST (browser) |
| Mobile and API support | Excellent | Excellent | Poor / not suitable for APIs |
| Typical use | Mobile app calling APIs | Modern web, mobile, SPA login | Enterprise and legacy web SSO, B2B federation |
| Logout | n/a | RP-initiated logout | SP/IdP-initiated (single logout) |

Choice: SAML when the app only supports it, for legacy enterprise apps and partner federation; OIDC for new apps, SPAs, mobile and APIs; OAuth alone when no user identity is needed (machine-to-machine). All three can share one IdP.

### OIDC SSO
With OIDC, the OP session plays the role of the SAML IdP session. First app login redirects to the OP; later apps get a code immediately because the OP session cookie exists (or `prompt=none` for a silent check). Details in [07](07-openid-connect.md).

## Example
Abbreviated SAML assertion (placeholders based on the source sample):

```xml
<saml:Assertion xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion"
                ID="_abc123" IssueInstant="2024-05-15T10:20:30Z" Version="2.0">
  <saml:Issuer>https://idp.example.com/</saml:Issuer>
  <saml:Subject>
    <saml:NameID Format="urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress">john.doe@example.com</saml:NameID>
    <saml:SubjectConfirmation Method="urn:oasis:names:tc:SAML:2.0:cm:bearer">
      <saml:SubjectConfirmationData Recipient="https://sp.example.com/acs"
                                    NotOnOrAfter="2024-05-15T10:25:30Z"/>
    </saml:SubjectConfirmation>
  </saml:Subject>
  <saml:Conditions NotBefore="2024-05-15T10:20:30Z" NotOnOrAfter="2024-05-15T10:25:30Z">
    <saml:AudienceRestriction><saml:Audience>https://sp.example.com/</saml:Audience></saml:AudienceRestriction>
  </saml:Conditions>
  <saml:AuthnStatement AuthnInstant="2024-05-15T10:20:25Z"/>
</saml:Assertion>
```

A real assertion also carries an enveloped XML signature, omitted here.

## Pitfalls and misconceptions
- **"SAML is obsolete."** It is mature and dominant in enterprise SSO; it is merely a poor fit for mobile apps and APIs.
- **XML Signature Wrapping.** The attacker moves or adds elements so the signature validates over one element while the app reads another. Use a maintained SAML library, validate that the signed element is the one consumed, and disable DTDs and external entities (XXE). [added background]
- **Not checking Audience, Recipient or time conditions** lets an assertion for one SP be replayed at another.
- **Unsigned assertions or accepting any certificate** instead of pinning the metadata certificate.
- **IdP-initiated SSO** has no `InResponseTo`, so it is more exposed to replay and login CSRF; prefer SP-initiated. [added background]
- **Assertion is a bearer artifact.** Anyone holding it within its validity window can use it; keep lifetimes at minutes and use TLS.
- **Confusing SSO and SLO.** SSO is easy; reliable single logout is not, in either SAML or OIDC.
- **Cookie after login.** The SP still maintains a session cookie after SSO; session security is covered in [10](10-cookies-and-session-security.md).

> **Note (source conflict):** the SAML flow in the diagrams says the IdP sends the SAML Response "(POST/Redirect) to SP". In practice the response (with assertion) is delivered with the HTTP-POST binding (or Artifact); sending a full signed assertion by HTTP-Redirect is discouraged because of URL length. The `AuthnRequest` is the message that commonly travels via Redirect.

> **Note (source conflict):** the OAuth vs OIDC vs SAML guide says OAuth "cannot be used for login" and SAML is "not suitable for APIs". Both are broadly right as shorthand; SAML bearer assertions can still be exchanged for OAuth tokens (RFC 7522), see [06](06-token-lifecycle-refresh-and-extension-grants.md).

For certificate and signing-key lifecycle used by IdPs and SPs, see [../07-PKI-and-Certificates/](../07-PKI-and-Certificates/).

## Interview questions
1. **Explain SP-initiated SAML SSO.** SP redirects with an AuthnRequest; IdP authenticates; IdP returns a signed assertion in a Response that the browser POSTs to the ACS; SP validates and creates a session.
2. **What must an SP validate?** Signature, issuer, audience, time conditions, recipient/ACS, InResponseTo, replay.
3. **SAML or OIDC for a new mobile app?** OIDC: JSON/JWT, native-friendly, supports APIs. SAML is browser-oriented and heavier.
4. **What is XML signature wrapping?** Manipulating the XML structure so the signed part and the processed part differ, bypassing signature checks.
5. **How can OAuth, OIDC and SAML coexist?** One IdP exposes SAML for enterprise apps, OIDC for modern apps, and OAuth for API access.

## Recap
- SAML: XML assertions, SP/IdP, browser redirect and POST, strong in enterprise and B2B.
- OIDC: JSON/JWT, API-friendly, modern default.
- SSO works because the IdP/OP keeps a session; apps keep their own.
- Validate signature, issuer, audience, conditions, recipient and replay on every assertion.
- Use a vetted library; beware signature wrapping and XXE.
- Single logout is hard in both protocols.

## Sources
- `secImg/OIDC-SAML-OAUTH.png` (full)
- `secImg/OIDC-SAML_SSO.png` (full)
- `secImg/SSO_OIDC.png` (SSO versus session panel)
