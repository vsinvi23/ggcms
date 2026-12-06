# Identity and authentication foundations

## Why it matters
OAuth, OIDC and SAML all sit on top of a few basic ideas: who is the caller (authentication), what may they do (authorization), and how a server remembers them (session or token). Mixing these up is the root of most interview mistakes and many real design flaws. The password-storage rules here also apply to any identity provider you run yourself.

## Core ideas
- **Authentication (authn):** proving who you are. Output: an identity assertion (session, ID token, SAML assertion).
- **Authorization (authz):** deciding what an identity may do. Output: an allow or deny decision, often expressed as scopes, roles or policy results.
- **Identity provider (IdP):** the system that authenticates users and vouches for them to others. In OIDC it is the OpenID Provider; in SAML it is the IdP.
- **Credential:** something used to authenticate (password, key, certificate, token). Factors: knowledge, possession, inherence.
- **Session:** server-side state tied to a user after login, referenced by a cookie holding an opaque ID.
- **Token:** a portable credential, either *opaque* (random reference, looked up at the issuer) or *self-contained* (for example a signed JWT).
- **Bearer token:** whoever holds it can use it. Compare *sender-constrained* tokens (DPoP, mTLS) in [06](06-token-lifecycle-refresh-and-extension-grants.md).

| Protocol | Question it answers | Main artifact |
|---|---|---|
| OAuth 2.0 | May this app act on the user's behalf, with what scope? | Access token |
| OpenID Connect | Who is the user? | ID token (JWT) |
| SAML 2.0 | Who is the user? (enterprise browser SSO) | XML assertion |

## How it works
### Where the pieces sit

```mermaid
flowchart LR
  U[User] --> C[Client app]
  C -->|redirect for login| AS[IdP / Authorization server]
  AS -->|tokens or assertion| C
  C -->|access token| RS[Resource server / API]
```

The IdP authenticates; the client receives proof; the resource server checks the proof and authorizes the request.

### Password storage (the identity provider's own job)
The source cheat sheet (below) summarises the lifecycle:

![Password security and storage cheat sheet](assets/password-storage-cheatsheet.png)

The image is a one-page sheet: goals (confidentiality, integrity, availability, non-recoverability), a register/login lifecycle, a hashing-versus-encryption table, algorithm ratings (Argon2id, bcrypt, PBKDF2, scrypt recommended; SHA-256, SHA-512, MD5, SHA-1 to avoid), salt versus pepper, constant-time comparison, a reset flow and password-policy tips.

Registration or password change:
1. User submits a password over TLS.
2. Server generates a unique random salt (at least 16 bytes per source).
3. Server hashes with a slow, memory-hard function (Argon2id preferred; bcrypt, scrypt, PBKDF2 acceptable) and stores the hash with its parameters.
4. Optionally a *pepper* (a secret kept outside the database, for example in a vault or HSM) is mixed in.

Login:
1. Fetch the stored salt and parameters for the user.
2. Re-hash the submitted password with the same parameters.
3. Compare with a constant-time comparison.
4. Rate limit, lock out or step up (MFA) after repeated failures.

Salt versus pepper (per source): the salt is public, unique per user and stored with the hash; it defeats rainbow tables and hides equal passwords. The pepper is secret, usually shared, and not stored in the database; it adds protection if only the database leaks.

## Example
Python with the `argon2-cffi` library (parameters are the library defaults, which already follow current guidance; tune cost to your hardware):

```python
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

ph = PasswordHasher()                 # Argon2id by default
stored = ph.hash("correct horse battery staple")   # salt is generated and embedded

try:
    ph.verify(stored, "correct horse battery staple")   # constant-time compare inside
    if ph.check_needs_rehash(stored):
        stored = ph.hash("correct horse battery staple")  # upgrade parameters on login
except VerifyMismatchError:
    pass  # count the failure, apply rate limiting
```

Password reset: generate a random single-use token, store only its hash with an expiry, email the link, invalidate on use (per source).

## Pitfalls and misconceptions
- "OAuth is a login protocol." It is an authorization framework; logging in needs OIDC (or SAML). See [07](07-openid-connect.md).
- Encrypting passwords is not hashing. Encryption is reversible, so a key theft exposes everything.
- Fast hashes (SHA-256, SHA-512, MD5, SHA-1) are wrong for passwords because attackers test billions per second on GPUs.
- Using `==` to compare hashes can leak timing; use the constant-time function.
- A pepper stored next to the database or in source code adds nothing.
- bcrypt truncates input at 72 bytes (per source); pre-hashing is a known workaround but must be done carefully. [added background]
- Forcing 90-day password rotation is discouraged; prefer length, breached-password checks and MFA (per source, consistent with NIST SP 800-63B). [added background]

> **Note (source conflict):** the cheat sheet shows Argon2id example parameters of 64 MB, 3 iterations, parallelism 4. OWASP's current minimum guidance lists several equivalent combinations (for example 19 MiB with 2 iterations and parallelism 1). Treat the sheet's values as one acceptable example, not the minimum. Tune by measuring latency on your hardware. [added background]

## Interview questions
1. **What is the difference between authentication and authorization?** Authentication proves identity; authorization decides permitted actions for that identity. OAuth handles delegated authorization; OIDC adds authentication.
2. **Why Argon2id or bcrypt instead of SHA-256 for passwords?** They are deliberately slow and (Argon2id) memory-hard, which makes brute force expensive. SHA-256 is designed to be fast.
3. **Salt versus pepper?** Salt: unique, public, stored with the hash. Pepper: secret, kept outside the database.
4. **Opaque versus self-contained token?** Opaque needs introspection at the issuer but is revocable immediately; JWTs are verified locally but are hard to revoke before expiry.
5. **What is a bearer token and why is it risky?** Possession is enough to use it; theft means impersonation unless the token is sender-constrained.

## Recap
- Authentication says who; authorization says what.
- OAuth = access delegation, OIDC = login on top of OAuth, SAML = XML enterprise SSO.
- Hash passwords with Argon2id or bcrypt, per-user salt, optional secret pepper.
- Compare in constant time; rate limit and use MFA.
- Bearer tokens are cash: protect or sender-constrain them.
- Sessions use opaque cookies; tokens are portable. See [10](10-cookies-and-session-security.md).
- For certificates and TLS client auth background see [../07-PKI-and-Certificates/](../07-PKI-and-Certificates/).

## Sources
- `secImg/Sec_password.png` (Password Security & Storage Cheat Sheet, all sections)
- `secImg/Oauth/Oauth Security Model.docx` (bearer token discussion, "Securing OAuth Access Tokens")
- `secImg/OIDC-SAML-OAUTH.png` (protocol summary)
