# Identity OAuth OIDC: module guide

## Purpose and audience

Authentication and authorization on the web: OAuth 2.0 grants, PKCE, tokens, OpenID Connect, SAML, cookies and sessions, threat models and microservice authorization. Written for an engineer who designs or reviews login, API and service-to-service access.

## Suggested study path

Read in this order. The link text is each document's title.

1. [Identity and authentication foundations](01-identity-and-auth-foundations.md)
2. [OAuth 2.0 roles, endpoints and grant types](02-oauth2-roles-and-grants.md)
3. [Authorization code grant and PKCE](03-authorization-code-and-pkce.md)
4. [Client credentials and device authorization grants](04-client-credentials-and-device-flow.md)
5. [Implicit and resource owner password grants (deprecated)](05-implicit-and-deprecated-flows.md)
6. [Token lifecycle, refresh tokens and extension grants](06-token-lifecycle-refresh-and-extension-grants.md)
7. [OpenID Connect (OIDC)](07-openid-connect.md)
8. [SAML 2.0 and single sign-on](08-saml-and-sso.md)
9. [OAuth 2.0 threat model and security extensions](09-oauth-threat-model.md)
10. [Cookies and session security](10-cookies-and-session-security.md)
11. [Authentication and authorization patterns in microservices](11-microservice-authz-patterns.md)
12. [OAuth, OIDC and SAML interview cheat sheet](12-oauth-interview-cheatsheet.md)

## Prerequisites

HTTP basics. Module 06 doc 10 (JWT and OAuth crypto) and module 07 (mTLS and certificates) are helpful companions.

## Coverage and limits

Levels used in the review files: Full, Key sections, Headings only.

- Sources: Oauth Security Model.docx and Web Cookie.docx (Full), a microservice authentication and authorization survey PDF (Key sections: pages 1-10; related work and bibliography skimmed; figures not extractable), an Underprotected APIs links file (Full), and about a dozen OAuth/OIDC/SAML diagrams (viewed).
- A gap pass added three more diagrams. Several diagrams in the source are internally inconsistent; they were corrected or skipped with notes.
- No RFC text was re-read; RFC numbers come from memory and are flagged "verify" where unsure (for example the JWT introspection response RFC).

## Source conflicts

9 flagged conflicts (the source diagrams and notes versus RFC 9700 and related RFCs), listed in `_Review/IAM.md`, section "Source conflicts".

## Review files

Review files are in `_Review/`:

- [IAM.md](../_Review/IAM.md)
- [GAP-ARCH-IAM.md](../_Review/GAP-ARCH-IAM.md)
- [index-IAM.md](../_Review/index-IAM.md)
- [Start here: all modules](../00-START-HERE.md)
