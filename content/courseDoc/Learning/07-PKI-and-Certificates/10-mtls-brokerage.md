# mTLS brokerage across trust boundaries

## Why it matters
Two independently governed roots of trust rarely merge cleanly (partners, M&A, separate meshes). A broker at the boundary lets them interoperate without sharing a root. The broker is also the most dangerous component in the design, because it is trusted to mint or translate identity for others.

## Core ideas
"Brokerage" is three different things that usually live in one gateway.

| | Identity brokerage | Certificate brokerage | Trust brokerage |
|---|---|---|---|
| What crosses the boundary | A claim in a new format | A new credential | A policy decision |
| New key pair? | Usually no | Yes | No |
| Analogy | Translator | Notary re-issuing under local law | Bouncer with a guest list |
| Failure mode | Claim accepted with weaker proof | Broker acts as rogue sub-CA | Over-broad or stale trust persists |
| Typical home | API gateway (cert to JWT) | SPIFFE federation, mesh bridges | Partner gateway, M&A DMZ broker |

- **Proof of possession (PoP) vs bearer**: a certificate proves live key possession on every handshake. A JWT or SAML assertion is a bearer credential.
- **Trust bundle**: the set of CA certificates a party trusts for a given boundary.
- **SPIFFE federation**: SPIRE servers in different trust domains exchange trust bundles so workloads can validate each other without a common root.

## How it works
Generic short-lived broker flow:
1. Caller authenticates with its native credential (own-org client cert, SAML assertion, OIDC token).
2. Broker validates it fully against the caller's home trust anchor (nothing skipped).
3. Broker applies trust-brokerage policy: may this identity do this action now?
4. Broker mints a short-lived cert, a short-lived JWT, or both (cert for transport mTLS, JWT for application authorisation).
5. The minted credential expires in minutes and embeds the original identity (claim or Subject) so audit can trace to the real origin.

```mermaid
flowchart LR
    P[Partner service<br/>cert from partner PKI] -- mTLS --> G[Broker / gateway]
    G -->|validate vs partner-only trust store| V[(Partner trust bundle)]
    G -->|policy: allow-listed identity + scope| T{Trust decision}
    T -->|mint| J[Short-lived JWT<br/>sub, aud, amr, cnf]
    J --> S[Internal service]
    G -->|audit: cert serial, issuer, request id| L[(SIEM)]
```

**Where it physically happens**: API gateway (external partners), SPIFFE federation boundary (internal cross-mesh), any boundary between two roots.

**What each translation loses**
- **Certificate to JWT** (most common): keeps the identity claim; loses proof of possession. A stolen JWT works until expiry. Mitigation: certificate-bound tokens, RFC 8705 (`cnf` claim with `x5t#S256` thumbprint), but every verifier must check the binding.
- **JWT to SAML, SAML to JWT**: loses fine-grained assertion conditions and signed-XML non-repudiation one way; drops `InResponseTo` and one-time-use replay protection the other way (a replay-risk downgrade).
- **SAML to certificate** (most dangerous): a browser-session, time-decaying human authentication becomes a machine certificate whose private key lives in the gateway. Downstream sees a strong-looking mTLS client with no hint of the soft authentication behind it. Re-validate the live session at mint time and keep the derived cert shorter-lived than the session.

**Exchanging trust with no shared root** (four patterns):
1. Out-of-band trust-bundle exchange, loaded into a store scoped only to the brokerage boundary, never the org-wide store.
2. Pinned leaf or intermediate (small stable partner set; brittle on rotation).
3. SPIFFE federation bundle exchange (automated refresh).
4. Broker re-issuance under a root the receiver already trusts (zero receiver-side change; broker becomes single point of failure and compromise).

**Implementation categories** (per source; know the pattern, not the feature list):
- Envoy: filter chain makes each stage explicit; mTLS termination, cert fields to headers or metadata, `ext_authz`, Lua or Wasm for minting. Data plane under Istio and SPIRE SDS.
- NGINX: `ssl_verify_client`, `$ssl_client_s_dn`, `auth_request` to an external translation service (logic kept outside the proxy).
- IdP-centric (Ping, ForgeRock, Okta per source): governed, central SAML/OIDC/JWT translation as a product.
- Clouds: API gateways with client-cert mTLS; AWS IAM Roles Anywhere is certificate brokerage productised (X.509 from your PKI in, temporary AWS credentials out); Azure and GCP workload identity federation do the equivalent for OIDC tokens.
- Thales-class HSM/PKI protects the broker's own signing key (see [11-hsm.md](11-hsm.md)).

## Example
Envoy terminating partner mTLS, restricting to one partner SPIFFE-style URI SAN, and forwarding sanitised client-cert details upstream. Fragments of an Envoy v3 config (verify against the Envoy version you run):

```yaml
# Listener transport socket
transport_socket:
  name: envoy.transport_sockets.tls
  typed_config:
    "@type": type.googleapis.com/envoy.extensions.transport_sockets.tls.v3.DownstreamTlsContext
    require_client_certificate: true
    common_tls_context:
      tls_certificates:
      - certificate_chain: { filename: /etc/envoy/certs/gw.crt }
        private_key:       { filename: /etc/envoy/certs/gw.key }
      validation_context:
        trusted_ca: { filename: /etc/envoy/certs/partner-root.pem }  # partner-only store
        match_typed_subject_alt_names:
        - san_type: URI
          matcher: { exact: "spiffe://partner.example/billing" }

# HTTP connection manager
forward_client_cert_details: SANITIZE_SET   # strip inbound XFCC, set our own
set_current_client_cert_details:
  subject: true
  uri: true
```
The upstream auth service (via `ext_authz`) reads `x-forwarded-client-cert`, applies the allow-list, and mints a JWT with `sub`, `aud` (specific backend), `amr` (`x509`), short `exp`, and original cert serial and issuer logged with a request id.

> **Note (source conflict):** the source says Envoy extracts cert fields via `envoy.filters.http.header_to_metadata`. That filter maps headers to metadata; the usual mechanism for peer-cert fields is `forward_client_cert_details` / `set_current_client_cert_details` (the `x-forwarded-client-cert` header) or the `%DOWNSTREAM_PEER_*%` access-log and header formatters.

## Worked architectures (source 10.5)

**A. Partner integration via gateway-mediated mTLS.** AcmeCorp (insurer) must accept calls from PartnerHealth (hospital billing vendor). Neither will add the other's root to internal trust stores. AcmeCorp's claims microservices only understand internally issued JWTs and have no concept of external PKI, by design. The gateway sits in the DMZ and does five things per request:
1. Terminate mTLS from the partner billing service (cert chains to the PartnerHealth CA).
2. Validate against a PartnerHealth trust bundle scoped to this listener only, not the org-wide store.
3. Trust brokerage: partner allow-list plus scope policy.
4. Identity brokerage: mint a JWT (`sub=billing-svc`, `iss=acme-gateway`, `amr=x509`, `exp` about +120 s in the source example).
5. Re-originate mTLS to the claims service using an AcmeCorp internal-CA gateway identity (certificate brokerage). The claims service never sees the partner cert.

Every minted JWT is logged with the originating cert serial and Subject, so non-repudiation survives the translation. The `amr` claim records how the caller authenticated, which partly offsets the proof-of-possession loss. The three brokerage types appear together in one request path, as in production.

**B. SPIFFE federation between two mesh trust domains.** `payments.acme.internal` and `logistics.acme.internal` each run their own cluster, SPIRE Server and CA, kept separate for blast-radius containment. The SPIRE Servers exchange trust bundles (public roots only) through federation endpoints, refreshed periodically. Each SPIRE Agent hands its sidecar both the local SVID and the peer domain's bundle via Envoy SDS, so `billing-worker` can validate `inventory-service` without `payments` adopting the logistics root. Authorisation is by SPIFFE ID match at the receiving sidecar (allow-list such as `spiffe://payments.acme.internal/billing-worker`), which is the local trust-brokerage decision. Blast radius is bounded by the allow-list; revoking trust means removing the federation relationship or narrowing the list, without touching either CA.

| | A. Gateway | B. SPIFFE federation |
|---|---|---|
| Per-request work | Validate, mint JWT, re-originate | None extra; cost paid at bundle refresh |
| Policy point | Central gateway | Local sidecar, SPIFFE ID match |
| Fits | External partners, non-mesh consumers | High-volume east-west between meshes |
| Main risk | Gateway is a Tier-0 broker | Stale or over-trusted bundle |

## Hands-on: Envoy as a brokering gateway (source 10.7)
Goal: replicate architecture A at lab scale.
1. Make a partner CA and a client cert for `CN=billing-svc,O=PartnerHealth` (`openssl req -x509 ...`, then `openssl x509 -req -CA ... -days 30`). In reality the partner root arrives out of band.
2. Make the gateway's own server cert from AcmeCorp's PKI (source uses a self-signed cert for the lab).
3. Downstream TLS context: `require_client_certificate: true`, `validation_context.trusted_ca` set to the partner CA only.
4. In the HTTP filter chain a Lua filter (source) checks `peerCertificatePresented()`, compares the subject to an allow-list (403 on mismatch), then calls a stand-in `mint_short_lived_jwt` and adds `x-acme-internal-jwt` and `x-acme-orig-cert-sha256` headers. Then `jwt_authn` and `router`.
5. Upstream cluster uses an `UpstreamTlsContext` with the internal-CA gateway identity, so the claims service sees only AcmeCorp-native certs.
6. Verify with `curl --cert ... --key ... --cacert gateway.crt https://gateway.acme.internal:8443/claims/submit`. Expect: non-allow-listed cert gets 403 before reaching upstream; upstream gets the JWT and never the partner cert; gateway logs the cert SHA-256 next to the JWT; `exp` is short and a replayed expired JWT is rejected where `jwt_authn` is enforced.

Stretch (source): refresh the partner bundle on a schedule and watch in-flight validation when the partner rotates its root, which shows the trust-bundle staleness risk.

> **Note (source conflict / caution):** the source says not to sign JWTs inline in Lua with an embedded key; use an `ext_authz` or signing service backed by HSM or KMS (see [11-hsm.md](11-hsm.md)). Also, the source's `header_to_metadata` rule on `:path` is irrelevant to brokerage and can be dropped. A lab gateway cert with only a CN will fail modern curl hostname checks; add a `subjectAltName` for `gateway.acme.internal` `[added background]`. The source's exact-string subject match is brittle (DN ordering and format); matching a URI or DNS SAN is safer `[added background]`. Config not executed here.

## Pitfalls and misconceptions
- Calling any gateway that does mTLS termination a "broker". Termination alone does not mint or translate.
- Long-lived broker-issued certs: a standing backdoor if the broker later distrusts the caller.
- Collapsing audit to "request came from the gateway". Carry original identity (serial, issuer, `amr`) end to end and ship broker logs off-box to the SIEM.
- Trusting a partner root in the org-wide trust store. It implicitly trusts every cert from that root.
- "Trust anything from Partner X's root": scope to named identities and actions, with expiry.
- Shared allow-lists across partners cause cross-domain privilege confusion.
- Stale cached trust bundles: set a maximum staleness that fails closed.
- Building a broker when one trust domain, or a small stable partner set with pinning, would do.

Compromised broker: blast radius is large by design. Limit it with short TTLs, an HSM-backed signing key, narrow issuance namespace, full issuance logging with correlation, and detection on issuance anomalies. Already-issued credentials stay live until their TTL ends.

## Interview questions
1. **Gateway terminating mTLS vs brokering?** Terminating just ends TLS. Brokering also translates identity (cert to JWT), mints credentials, and applies a scoped trust decision.
2. **Design brokerage between two companies refusing to share a root.** Scoped trust bundles per boundary (or SPIFFE federation), allow-list of identities and scopes with expiry, short-lived minted credentials, HSM-backed broker key, audit correlation.
3. **What is lost converting cert identity to a JWT?** Proof of possession. Mitigate with short TTL, audience restriction, and RFC 8705 certificate-bound tokens where verifiers enforce them.
4. **Why is SAML to certificate risky?** It launders a soft, revocable human session into a strong-looking machine credential held by the gateway.
5. **When would you not build a broker?** Single trust domain, or few stable partners where direct pinned trust is simpler and has no central minting component to compromise.

## Recap
- Three distinct brokerage types: identity, certificate, trust. Name them separately.
- Dominant pattern: short-lived, audience- and scope-limited credentials minted at the boundary.
- Every format translation is lossy; know what is lost (PoP, replay protection, assertion conditions).
- Scope imported trust to the boundary, never the org-wide store.
- Preserve the audit identity thread through translation.
- The broker is Tier-0: HSM key, narrow scope, short TTLs, off-box logs.

For the OAuth/JWT side (RFC 8705, token exchange, `cnf`) see [../08-Identity-OAuth-OIDC/](../08-Identity-OAuth-OIDC/). For hashing and signature primitives see [../06-Cryptography-Engineering/](../06-Cryptography-Engineering/).

## Sources
- `PKI/chapters/part08-mtls-brokerage/10-mtls-brokerage.md` sections 10.1-10.4, 10.6 (Q6-Q8), 10.8, Summary. 10.5 and 10.7 added in the gap pass (summarised, not copied). The Envoy example above is rewritten, not copied.
