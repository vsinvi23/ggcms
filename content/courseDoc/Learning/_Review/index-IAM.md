# Module 08: Identity, OAuth and OIDC

Concept docs in recommended reading order:

1. [01-identity-and-auth-foundations.md](08-Identity-OAuth-OIDC/01-identity-and-auth-foundations.md) - authn vs authz, sessions vs tokens, password hashing, salt and pepper.
2. [02-oauth2-roles-and-grants.md](08-Identity-OAuth-OIDC/02-oauth2-roles-and-grants.md) - roles, channels, endpoints, grant comparison and RFC 9700 status.
3. [03-authorization-code-and-pkce.md](08-Identity-OAuth-OIDC/03-authorization-code-and-pkce.md) - step-by-step code flow, PKCE verifier and challenge, code injection.
4. [04-client-credentials-and-device-flow.md](08-Identity-OAuth-OIDC/04-client-credentials-and-device-flow.md) - machine-to-machine and input-constrained device grants.
5. [05-implicit-and-deprecated-flows.md](08-Identity-OAuth-OIDC/05-implicit-and-deprecated-flows.md) - implicit and password grants, why they are deprecated.
6. [06-token-lifecycle-refresh-and-extension-grants.md](08-Identity-OAuth-OIDC/06-token-lifecycle-refresh-and-extension-grants.md) - refresh rotation, RS validation, DPoP and mTLS binding, JWT/SAML bearer, token exchange.
7. [07-openid-connect.md](08-Identity-OAuth-OIDC/07-openid-connect.md) - ID token, discovery, nonce, UserInfo, prompt, max_age, ACR/AMR.
8. [08-saml-and-sso.md](08-Identity-OAuth-OIDC/08-saml-and-sso.md) - SAML SSO flow, assertion validation, SAML vs OIDC vs OAuth.
9. [09-oauth-threat-model.md](08-Identity-OAuth-OIDC/09-oauth-threat-model.md) - attacker model, PAR, JAR, JARM, iss, client authentication, FAPI.
10. [10-cookies-and-session-security.md](08-Identity-OAuth-OIDC/10-cookies-and-session-security.md) - cookie flags, CSRF, CSP, session management.
11. [11-microservice-authz-patterns.md](08-Identity-OAuth-OIDC/11-microservice-authz-patterns.md) - edge vs service authz, PDP patterns, identity propagation, service-to-service auth.
12. [12-oauth-interview-cheatsheet.md](08-Identity-OAuth-OIDC/12-oauth-interview-cheatsheet.md) - grant selection table, errors, quick Q&A.

## Suggested study path
- Start with 01 and 02 to fix the vocabulary, then 03 until you can recite the code + PKCE flow with parameters from memory.
- Read 04 and 06 for non-interactive and long-lived access, then 05 to be able to explain why implicit and ROPC are out.
- Read 07 and 08 together to separate OAuth, OIDC and SAML; practise the ID token validation checklist.
- Use 09 as a security-review checklist (attacker, step, control), and 10 for the browser-session side.
- Finish with 11 for architecture questions and 12 as a final revision sheet.
- Cross-reference certificates and mTLS in `../07-PKI-and-Certificates/`.
