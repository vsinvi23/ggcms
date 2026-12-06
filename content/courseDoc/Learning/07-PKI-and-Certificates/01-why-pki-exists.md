# Why PKI exists

## Why it matters
Every secure connection starts with the same problem: two parties who have never met must talk over a network an attacker controls, and at least one must know who is on the other end. PKI is the machinery that answers "whose public key is this?" without trusting the network. If you cannot explain that problem from first principles, you cannot reason about why certificates, CAs, revocation and workload identity look the way they do.

## Core ideas
- **Trust problem.** Two parties with no prior relationship, over a hostile network, need authentication (who), integrity (unmodified) and confidentiality (unread). The network can lie, so identity checks must not depend on it.
- **Shared-secret bootstrap.** Symmetric keys and passwords need a prior secure exchange. That is a chicken-and-egg problem. Pairwise secrets between N parties also grow as N(N-1)/2.
- **Asymmetric cryptography** removes the bootstrap (a public key can be published) but creates a smaller problem: proving that a public key really belongs to the claimed identity. **PKI exists to solve that smaller problem.**
- **Certificate.** A signed statement by a trusted third party (a CA) binding a public key to an identity. The CA signs once per subject, so pairwise trust (O(N^2)) collapses to O(N) relationships with the CA.
- **Identity, authentication, trust** are three different layers. Identity is the claim ("I am payments-service"). Authentication is proof of that claim (possession of the private key). Trust is the decision that this identity may do something, and that the vouching authority is believed.
- **Relying party.** Whoever validates a certificate and acts on it (a browser, a service, a VPN gateway).
- **Proof of possession vs bearer.** A certificate-based handshake proves the peer holds the private key right now. A bearer token (JWT, API key) proves only that the holder has the token.

## How it works
PKI is not one mechanism but a chain of reactions to failures. The book frames the history as reactive; this is the useful mental model.

```mermaid
timeline
    title PKI evolution as reaction to pressure
    1976 : Diffie-Hellman - public-key concept
    1977-78 : RSA - practical asymmetric scheme
    1978 : Kohnfelder thesis - certificate idea
    1988 : X.509 standardised
    1990s : Commercial CAs and SSL for e-commerce
    1999 : RFC 2459 PKIX profile
    2011-2013 : DigiNotar breach leads to Certificate Transparency
    2015 : Let's Encrypt and ACME - automation
    2018 : TLS 1.3 and SPIFFE/SPIRE workload identity
    2024 : NIST PQC standards (FIPS 203/204/205)
```

> **Note (source conflict):** the source dates Kohnfelder's certificate idea to "early 1980s". His MIT bachelor's thesis is from 1978 [added background]. The source also cites RFC 2459 as the PKIX profile; that was obsoleted by RFC 3280 and then **RFC 5280**, which is the current X.509 v3 certificate and CRL profile.

How trust layers sit on each other:

```mermaid
flowchart TD
    OAuth["OAuth 2.0 / JWT: authorization decision"] -->|runs over| TLS["TLS / mTLS: transport authentication"]
    TLS -->|relies on| PKI["PKI / CA: public key to identity binding"]
    JWKS["JWKS endpoint: issuer public keys"] -->|fetched over| TLS
```

Why OAuth/JWT do not replace PKI:
1. A JWT signed with RS256/ES256 needs the issuer's public key. That key is normally fetched from a JWKS URL over HTTPS, so its authenticity rests on the TLS certificate chain.
2. OAuth flows (authorization endpoint, token endpoint, redirects) are only safe because TLS protects them.
3. OAuth/JWT answer "may this actor do X?" They do not answer "is this TLS server who it claims?" or "is this microservice the one I expect, with no user involved?" That is transport-level mutual authentication (mTLS), which is PKI.
4. JWTs are bearer credentials; mTLS is proof of possession. High-assurance service-to-service paths want the latter.

Industry pressure shapes the PKI flavour you design (source scenarios, condensed):

| Industry | Dominant constraint | Consequence |
|---|---|---|
| Banking | Regulation, audit, HSM custody | Offline roots, strict CP/CPS, direct key custody evidence |
| Government | Federation across agencies | Bridge CA, policy mapping |
| Healthcare | Long-lived devices, privacy | Device identity, long-lived roots with careful lifecycle |
| Manufacturing / IoT | Intermittent connectivity, long device life | Offline enrolment, constrained revocation |
| Cloud native | Ephemeral workloads, issuance velocity | Short-lived certs, attestation-based issuance |

## Example
A Go HTTP client fetching JWKS keys shows the layering. The keys are trustworthy only because the TLS handshake validated the server certificate chain against the client's trust store:

```go
resp, err := http.Get("https://auth.example.com/.well-known/jwks.json")
if err != nil {
    log.Fatal(err) // fails closed if the certificate chain does not validate
}
defer resp.Body.Close()
var jwks struct{ Keys []json.RawMessage }
json.NewDecoder(resp.Body).Decode(&jwks)
```

Remove PKI from this picture and an on-path attacker can substitute their own keys, then mint tokens the verifier accepts.

## Pitfalls and misconceptions
- "OAuth/JWT is for apps, PKI is for TLS." True but shallow; the strong answer is that JWT trust is bootstrapped on PKI.
- Treating identity, authentication and trust as one thing. A valid certificate proves authentication of a name; it does not mean the party is authorized.
- Thinking PKI solved the trust problem. It moved it: you now trust CAs. CT, short lifetimes and name constraints exist because that trust failed in practice.
- Proposing "replace PKI with shared secrets" for simplicity. It reintroduces distribution, rotation and N^2 scaling problems, and a single leak affects every peer.
- Assuming PKI is only for the public web. Internal mTLS, code signing, device identity and S/MIME all use the same trust substrate.

## Interview questions
1. **Why not use passwords for machine-to-machine authentication?** Passwords are shared secrets needing a prior secure exchange, they scale as N^2 pairwise, they are replayable bearer values, and compromise of one party exposes every peer that shares it. Certificates let each party hold a private key that never leaves it.
2. **If a JWT can be signed and verified without a CA, is it PKI without the overhead?** No. The verifier still needs the issuer's public key and a reason to trust it. In practice that key arrives via HTTPS/JWKS, which relies on PKI. A JWT is also a bearer token, not proof of possession.
3. **Explain identity vs authentication vs trust.** Identity: the claim, such as a SAN `payments.example.com`. Authentication: proof, a signature made with the matching private key in the handshake. Trust: the relying party's decision to accept that the CA vouches correctly and that the identity may perform an action.
4. **Why did PKI collapse O(N^2) to O(N)?** Each party establishes trust with one authority once; anyone who trusts the authority can verify any certificate it signed, so pairwise exchanges are unnecessary.
5. **Why does PKI evolve reactively?** Each layer answers a failure: DigiNotar produced CT; manual issuance cost produced ACME; ephemeral workloads produced SPIFFE.

## Additional material (sections 1.2-1.5, 1.9-1.11, read in gap pass)

### Why passwords do not scale (1.2)
A password is a shared secret, and every shared secret must travel over some channel once. That bootstrap step is the problem you wanted to avoid. Six dimensions break it:

| Dimension | Password model | Failure at scale |
|---|---|---|
| Relationships | One secret per relationship | Hundreds of accounts per person; thousands of callers per service |
| Secret holder | Server-side database | Each party you authenticate to becomes a breach target; reuse spreads damage |
| Machine to machine | Humans remember, machines must store | The secret is relocated into config or a vault, not removed |
| Mutual authentication | Client proves itself; server identity is assumed | A look-alike phishing site collects the password |
| Revocation | Change the password | Nothing propagates to third-party verifiers |
| No prior relationship | Cannot start | Cross-org or ephemeral workloads share nothing |

The book's central claim: PKI's innovation is organisational, not mathematical. It replaces O(N^2) pairwise trust with O(N) trust in a few third parties. For 4 parties that is 6 pairwise links against 4 CA links; the gap widens quickly (N(N-1)/2 against N).

### Identity, authentication, trust (1.3)
PKI solves authentication (this key belongs to this name). It does not solve trust, which is relying-party policy. Classic incident pattern: internal mTLS that accepts any certificate chaining to a public root, when the requirement was "only certificates from our own PKI for our own workloads". Zero Trust keeps authentication necessary but never sufficient: trust is re-evaluated against device posture and risk signals after identity is proven.

### Symmetric vs asymmetric trust (1.4)
- Symmetric: whoever can verify a MAC can also forge it, so there is no non-repudiation. Needs a secure channel first.
- Asymmetric: only the private-key holder can sign, so a signature is evidence. Key count is linear.
- Residual gap: `verify()` proves a signature matches *a* public key, not *whose* key it is. PKI closes that gap.

```java
// Signing with EC and verifying with the public key (JCA names are correct)
KeyPair pair = KeyPairGenerator.getInstance("EC").generateKeyPair();
Signature s = Signature.getInstance("SHA256withECDSA");
s.initSign(pair.getPrivate());
s.update(msg);
byte[] sig = s.sign();
```

### Analogies and where they break (1.5)
| Analogy | Maps to | Limit |
|---|---|---|
| Passport | Issuance, expiry, revocation; a valid passport does not mean entry is granted (authn is not trust). A border agent skipping the revocation list is soft-fail OCSP | Passports rarely have intermediates, cross-certification or bridges, so do not stretch it to those topics |
| Notary | CSR, vetting (DV/OV/EV), seal. The seal is trusted because the notary's credentials are publicly known, like roots in trust stores | Does not explain chains |
| Letter of introduction | The O(N^2) to O(N) argument; best for a non-technical audience | Does not explain revocation |

### Architecture exercise: 40 microservices on static API keys (1.10)
Customer demands mTLS and an audit of key management; one sprint. Strong answer order:
1. Name the gap: static keys are bearer credentials with no revocation, no proof of possession, wide blast radius. mTLS fixes those three.
2. Pick the trust model before the product: internal, high-churn, automatable, so short-lived certificates from an internal CA, not a slow web-PKI style.
3. No flag day: stand up an internal CA (Vault PKI or step-ca for speed), issue incrementally, run mTLS and API keys in parallel per service, enforce service by service, remove keys last.
4. Address the audit: key storage, issuance logging, rotation cadence are the artefacts the customer reviews.
5. State what does not fit the sprint (full automation with cert-manager or SPIFFE) and schedule it.

### Introductory threat model (1.11)
| Design decision | Attack surface | Covered in |
|---|---|---|
| Trust a CA instead of verifying directly | CA compromise or coercion mints trusted identities | [03](03-pki-components.md) |
| Public keys distributed freely | Key substitution (MITM) if the binding is not verified | [05](05-tls-deep-dive.md) |
| Validity period, not perpetual truth | Cert looks valid after trust should have ended unless revocation is enforced | [04](04-certificate-lifecycle.md) |
| Bearer tokens over PKI-secured channels | Theft/replay until expiry | identity module |
| Short-lived automated issuance | The automation or attestation path becomes the weak point | [08](08-cloud-native-pki.md) |

Habit worth building: say what breaks if the mechanism's central assumption is violated.

> **Note (source conflict):** the source's chapter cross-references in 1.11 ("Chapter 13", "Chapter 10") use the book's global numbering; this module's numbering differs, hence the links above.

### More interview questions
1. **Mutual authentication with passwords: what goes wrong?** The server is usually authenticated only by the URL the user typed; a convincing phishing site receives the password. Certificate-based mutual TLS verifies both ends cryptographically.
2. **Is a CA a trust anchor or a trust decision?** The root is a trust anchor the relying party chose to install. Whether a given authenticated identity may do something is a separate policy (authorization) decision.
3. **Why is "PKI is just overhead compared with a JWT" misleading?** The JWKS key is fetched over TLS whose authenticity is PKI; the overhead moved, it did not vanish.

## Recap
- The problem: authenticate strangers over a hostile network with no prior shared secret.
- Asymmetric crypto removes shared-secret bootstrap but needs public-key authenticity; PKI supplies it.
- A CA turns O(N^2) pairwise trust into O(N).
- Identity, authentication and trust are separate layers; do not conflate them.
- OAuth/JWT sit on TLS, which sits on PKI. JWKS retrieval is the concrete dependency.
- Certificates give proof of possession; bearer tokens do not.
- PKI history is a sequence of reactions to breaches and new deployment shapes.
- Name the dominant constraint (regulation, churn, connectivity) before designing.

Related: primitives (asymmetric crypto, signatures) are covered in [../06-Cryptography-Engineering/](../06-Cryptography-Engineering/). Identity protocols built on top are in [../08-Identity-OAuth-OIDC/](../08-Identity-OAuth-OIDC/).

## Sources
- `PKI/chapters/part01-foundations/01-why-pki-exists.md` sections 1.1 "The Trust Problem", 1.6 "Evolution of PKI", 1.7 "Why PKI Still Exists After OAuth/JWT", 1.8 "Enterprise Scenarios", Summary. Sections 1.2-1.5, 1.9-1.11 read in the gap pass (GAP-PKI-A).
- `PKI/00-Flow-Diagram.md` (book map).
