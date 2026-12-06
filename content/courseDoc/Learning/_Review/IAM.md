# Review: IAM (module 08-Identity-OAuth-OIDC)

Agent key: IAM. Date: 2026-11-04.
Sources assigned: OAuth Security Model.docx, Web Cookie.docx, microservice authn/authz survey PDF, OAuth/OIDC/SAML/PKCE/token diagrams, Underprotected APIs links docx.

## Source table

| Source file | Type | Size | Coverage | Disposition | Notes |
|---|---|---|---|---|---|
| secImg/Oauth/Oauth Security Model.docx | docx (text 38 KB, 4 images) | 38 KB text | Full | Consolidated into 09, 06, 03, 04 | Several emoji-heavy sections; image3/image4 are small code-screenshots duplicating the text |
| Web Cookie.docx | docx (text 11 KB, 1 image) | 11 KB text | Full | Consolidated into 10 | Only image is a decorative cookie illustration |
| secImg/owasp/AUTHENTICATION+AND+AUTHORIZATION+IN+MICROSERVICE-BASED+SYSTEMS-+SURVEY+OF+ARCHITECTURE+PATTERNS.pdf | PDF (text 40 KB, 644 lines) | ~40 KB text | Key sections (sections 1-3, pages 1-10; related work and references skimmed) | Consolidated into 11 | Research survey; figures not extracted |
| secImg/owasp/Underprotected+APIs+-+links.docx | docx | tiny | Full | Consolidated into 11 (one link only) | Content: one OWASP REST Security Cheat Sheet link plus an old OWASP source-code-tools link (not used) |
| secImg/owasp/Underprotected+APIs+-+links (1).docx | docx | tiny | Full | Duplicate of Underprotected+APIs+-+links.docx | Same SHA-256 hash |
| secImg/OauthIntervie.png | PNG | - | Full (viewed) | Consolidated into 12, 02 | |
| secImg/Oauth_Cheat.png | PNG | - | Full | Duplicate of secImg/OauthIntervie.png | Same hash (76376D1887...) |
| Other diagrams | PNG | - | Full (viewed) | See image table | |

## Image table

| Image | What it shows (1 line) | Used in doc | Action |
|---|---|---|---|
| Oauth/Authorization_code.png | Auth code + PKCE flow, 10 steps, parameter tables | 03 | copied (oauth-authorization-code-flow.png) |
| Oauth/Client_grant_sec.png | Client credentials flow and parameters | 04 | copied |
| Oauth/comp_grant.png | Comparison of 4 classic grants | 02 | copied |
| Oauth/Device_flow.png | Device authorization grant flow | 04 | copied |
| Oauth/implicit_grant.png | Implicit grant flow | 05 | copied |
| Oauth/implicit_grant_sec.png | Implicit flow again, with implicit vs code table | 05 | copied (near-duplicate content; kept for comparison table) |
| OauthIntervie.png | OAuth interview cheat sheet poster | 12 | copied |
| Oauth_Cheat.png | Same as above | 12 (referenced) | skipped - byte-identical to OauthIntervie.png |
| OauthThreatModel.png | Trust boundaries, threats, controls | 09 | copied |
| OIDC.png | OIDC advanced topics poster (14 panels) | 07 | copied |
| ChatGPT Image Jul 27, 2026, 04_31_32 PM.png | - | - | skipped - byte-identical to OIDC.png (hash 17756ADE52...) |
| OIDC-SAML-OAUTH.png | OAuth vs OIDC vs SAML guide | 08 | copied |
| OIDC-SAML_SSO.png | OIDC vs SAML comparison with sample assertion | 08 | copied |
| SSO_OIDC.png | OIDC SSO end to end | 07 | copied |
| PKCE.png | PKCE flow and example values | 03 | copied |
| TokenGrant.png | JWT bearer, SAML bearer, token exchange | 06 | copied |
| RefreshTOken_grant.png | Refresh token flow | 06 | copied |
| RefreshTOken_grant_s.png | Refresh flow after auth code exchange | 06 (conflict note) | skipped - near-duplicate of RefreshTOken_grant.png, has inconsistencies (different hash, same topic) |
| resource_pwd_grant.png | ROPC grant flow | 05 | copied |
| Sec_password.png | Password storage cheat sheet (authentication-related) | 01 | copied |
| Oauth Security Model/image1.png | Sequence diagram with security extensions labelled | 09 | copied |
| Oauth Security Model/image2.png | Mermaid-style sequence of the same flow | - | skipped - duplicates image1 and the text sequence |
| Oauth Security Model/image3.png | Screenshot of token request text | - | skipped - duplicate of text content |
| Oauth Security Model/image4.png | Screenshot of mTLS via reverse proxy text | - | skipped - duplicate of text content |
| Web Cookie/image1.png | Decorative cookie illustration | - | skipped - decorative |

Total assets copied: 18.

## Duplicates
- OauthIntervie.png = Oauth_Cheat.png (same hash).
- OIDC.png = ChatGPT Image Jul 27, 2026, 04_31_32 PM.png (same hash).
- Underprotected+APIs+-+links.docx = Underprotected+APIs+-+links (1).docx (same hash).
- implicit_grant.png and implicit_grant_sec.png: different files, same flow (near-duplicate).
- RefreshTOken_grant.png and RefreshTOken_grant_s.png: different files, same flow (near-duplicate).

## Source conflicts (flagged in the docs)
1. Implicit grant presented as a possible legacy SPA option (comp_grant.png, implicit diagrams); RFC 9700 says SHOULD NOT. Also implicit_grant.png says localStorage "if avoidable" while the other diagram says never (05).
2. ROPC marked "discouraged" or acceptable for trusted first-party apps; RFC 9700 says MUST NOT (02, 05, 12).
3. RefreshTOken_grant_s.png: authorization request lacks code_challenge but token request has code_verifier; repeated step numbers; `revoked_token` is not a standard error (03, 06).
4. SSO_OIDC.png: authorization request omits `nonce` and client authentication, while ID token shows `nonce` (07).
5. SAML Response shown as "POST/Redirect"; response normally uses POST (or Artifact) binding (08).
6. Source says private key JWT suitable for public apps "with care"; public clients cannot protect a private key (09).
7. FAPI description is muddled between FAPI 1.0 Baseline/Advanced and FAPI 2.0 (09). JWT introspection response was a draft; believed to be RFC 9701 since (flagged "verify").
8. Web Cookie doc lists CORS as a CSRF control and implies SameSite=Strict reduces tracking; also presents Strict as default while browsers default to Lax (10).
9. Password cheat sheet Argon2id example parameters differ from OWASP current minimums (01).
10. Device flow, client credentials, auth code and PKCE diagrams were checked against RFC 8628, 6749, 7636 and found consistent. The "PKCE ... 43-128 chars" statement matches RFC 7636. Diagram step orders for these flows are correct.

## Open questions
- RFC 9701 number for JWT introspection response is from memory; verify.
- The microservice survey figures (Fig. 1-8) were not extractable from the text; only prose and tables were used.
- The survey's section 4 (related work) and bibliography were skimmed only.
- Cross-link to `../07-PKI-and-Certificates/` assumes that module exists; no files in it were checked.
