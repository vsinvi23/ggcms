# Chapter 10 — mTLS Brokerage

> Status: ✅ Full content.
>
> Every earlier chapter in this book assumes something that quietly stops being true the moment
> two independent organizations, or two independently-administered trust domains inside the same
> organization, need to talk to each other over mTLS: it assumes both sides already agree on who
> the root of trust is. Chapter 1 built PKI's entire justification on collapsing O(N²) pairwise
> trust into O(N) trust in a shared CA. Brokerage is what you build the moment that collapse
> doesn't happen — because two banks merging, a SaaS vendor and a thousand customers, or two
> Kubernetes clusters run by different teams will never agree to share a root, and shouldn't. This
> is the chapter where PKI theory meets the messiest part of enterprise reality, which is why the
> author considers it, alongside Chapter 1, one of the two hardest topics in the book to get
> precisely right.

---

## 10.1 Three Kinds of Brokerage — Precisely Distinguished

The word "brokerage" gets used loosely in vendor literature to mean "something in the middle
handles certificates." That looseness is exactly what an interviewer will probe, because the three
things people lump together as "mTLS brokerage" have different trust models, different failure
modes, and different blast radii when compromised. Get this distinction right first — it's the
spine the rest of the chapter hangs off.

### 10.1.1 Identity Brokerage

**Definition**: translating an identity asserted in one format or protocol into an equivalent
identity assertion in a different format or protocol, so that a party on one side of the broker
never has to understand the other side's native identity mechanism.

Identity brokerage doesn't necessarily involve certificates at all — its defining trait is
**format translation of a claim**, not trust extension. The broker takes "here is who you are, in
language A" and produces "here is who you are, in language B," and the two languages may have
completely different semantics for what "proof" even means.

**Concrete example**: A partner authenticates to your API gateway using a client certificate
(`CN=partner-billing-service, O=AcmeCorp`). Your internal microservices don't speak X.509 at all —
they expect a JWT with an `sub` and `iss` claim, validated against your internal identity
provider's JWKS. The gateway terminates the mTLS connection, extracts the certificate's Subject and
SAN, and mints a short-lived internal JWT asserting `sub=partner-billing-service`. That's identity
brokerage: the *claim* survived the hop, but the *mechanism* backing the claim changed entirely
(from proof-of-possession of a private key, to a bearer token signed by the gateway).

### 10.1.2 Certificate Brokerage

**Definition**: issuing a *new*, typically short-lived, certificate at a boundary, on behalf of a
party that authenticated some other way — the broker is acting as an intermediate CA (or a
CA-adjacent issuer) rather than merely translating a claim's format.

The defining trait here is that a **new keypair and a new X.509 certificate come into existence**
at the boundary. This is fundamentally different from identity brokerage: you're not repackaging
an assertion, you're minting a fresh cryptographic credential that a downstream system will
independently validate against a chain it trusts.

**Concrete example**: A workload in trust domain A (its own SPIFFE trust domain, its own root)
needs to call a workload in trust domain B over mTLS, and B's mesh will only accept certificates
chaining to B's root. A federation broker at the boundary validates the caller's SPIFFE ID from
trust domain A, and — rather than trying to get B's services to trust A's root — issues the caller
a **short-lived certificate signed by (or federated with) B's trust bundle**, scoped to a single
call or a very short TTL. The downstream service in B validates a normal mTLS chain, entirely
unaware that the client's "real" identity lives in a different root of trust. This is the
mechanism underpinning SPIFFE Federation (Section 10.2, and revisited from Chapter 8).

### 10.1.3 Trust Brokerage

**Definition**: making a *policy decision* about whether an identity — already authenticated,
possibly already translated — should be extended trust for a given action, at a boundary where no
existing trust relationship covers that decision natively.

This is the least cryptographic of the three and the most frequently confused with the other two,
because trust brokerage often sits in the same physical component (a gateway) as identity and
certificate brokerage. But it answers a different question entirely: not "who is this" or "here is
a new credential for you" but **"given who this now provably is, should I let this specific action
happen."** This is Chapter 1's Section 1.3 distinction (identity vs. authentication vs. trust)
resurfacing exactly at a trust-domain boundary, which is precisely why it needs its own name here
rather than being folded into the other two.

**Concrete example**: Two companies complete an M&A and, per Chapter 7's hybrid PKI material,
haven't yet cross-certified their root CAs (and may never fully do so). A broker in the DMZ
authenticates a certificate from Company B's PKI, confirms via an out-of-band trust list ("we've
agreed to trust these specific 40 service identities from Company B for these specific 3 API
scopes, for the next 90 days while integration work is ongoing") that this *particular* identity
is trusted for *this particular* action, and denies everything else — even other, equally
validly-signed certificates from the same Company B root. The cryptographic authentication
succeeded; the trust decision is a separate, narrower, policy-driven gate on top of it.

### The three, side by side

| | Identity Brokerage | Certificate Brokerage | Trust Brokerage |
|---|---|---|---|
| **What crosses the boundary** | A claim, reformatted | A new cryptographic credential | A policy decision |
| **New keypair minted?** | No (usually) | Yes | No |
| **Analogous to** | A translator | A notary re-issuing a document under local law | A bouncer with a guest list |
| **Failure mode if broken** | Claims accepted with weaker proof than the original | Broker becomes a rogue sub-CA, mints for anyone | Over-broad or stale trust decisions persist past their validity |
| **Where it lives (this chapter)** | API gateways translating cert → JWT | SPIFFE Federation, cross-domain mesh bridges | Partner gateways, hybrid-PKI DMZ brokers |

Interviewers who ask "design an mTLS brokerage layer" are almost always implicitly asking you to
combine all three — a real gateway does certificate brokerage (terminate mTLS, mint something new)
*and* identity brokerage (translate cert → JWT) *and* trust brokerage (decide if this identity, now
translated, is allowed to call this backend) in a single request path. Naming the three separately
out loud is a strong signal you're not just pattern-matching to "put Envoy in front of it."

---

## 10.2 Where Brokerage Physically Happens

Brokerage isn't an abstract capability — it lives at specific network and architectural chokepoints,
and which chokepoint you pick shapes the whole design.

### 10.2.1 API Gateway

The most common home for brokerage in enterprise architectures. The gateway sits at the edge of a
trust domain (often literally in a DMZ), terminates inbound mTLS from external partners or other
business units, and re-originates traffic internally using whatever the internal standard is (mTLS
with internal-CA certs, JWT-secured HTTP, or both). This is where identity brokerage (cert → JWT)
and trust brokerage (partner allow-lists, scope restriction) most commonly co-locate. Gateways are
attractive for this because they're already the place where TLS termination, routing, and policy
enforcement naturally converge — brokerage is a natural extension of a role the gateway already
plays, not a bolted-on concern.

### 10.2.2 SPIFFE Federation Boundary

Inside a service mesh world (Chapter 8), brokerage happens at the point where two independently
operated trust domains (each with its own SPIRE Server, its own trust bundle, its own root) agree
to federate. This is architecturally different from a gateway: there's no single chokepoint box
doing HTTP-level policy — instead, each SPIRE Server exchanges and periodically refreshes the
*other* domain's trust bundle, and individual workloads (via their SPIRE Agents / Envoy sidecars)
validate peer certificates against a bundle that now includes the federated domain's roots. The
"broker" here is a protocol relationship between control planes, not a proxy in the data path,
though a mesh gateway often still sits in the data path for policy enforcement.

### 10.2.3 Cross-Trust-Domain Boundaries (General Case)

More broadly, any point where two independently governed roots of trust meet is a brokerage
boundary, whether or not it's called a "gateway" or "SPIFFE federation." Examples: a bridge CA
sitting between two government agency PKIs (Chapter 5's bridge model, revisited here from the
brokerage angle), a B2B VPN concentrator that also happens to enforce mTLS, or an internal
zone-to-zone firewall that terminates and re-establishes mTLS between a legacy on-prem PKI domain
and a newer cloud-native SPIFFE domain during a migration. The common thread: **wherever "chains to
a trusted root" stops being a single yes/no answer because there are now two legitimate, unrelated
roots in play, you need a brokerage function**, whether it's implemented as a proxy, a federation
protocol, or a manual cross-certification process.

---

## 10.3 Mechanics

### 10.3.1 Short-Lived Certificates Issued at the Broker Boundary

The dominant modern pattern (as opposed to older "issue a long-lived partner certificate once and
forget about it" approaches) is that the broker mints a **short-lived certificate scoped to the
current session, call, or a small time window** (seconds to a few minutes, sometimes up to an hour
for coarser-grained federation). This mirrors the same logic that drove SPIFFE/SPIRE's design in
Chapter 8: a credential that expires in minutes has a dramatically smaller blast radius if
exfiltrated, needs no CRL/OCSP-style revocation infrastructure (it dies of natural causes before
revocation would matter), and — critically for brokerage specifically — means the broker never has
to hand out a credential that outlives its own visibility into whether the original authentication
is still valid. A long-lived certificate minted by a broker is a standing liability: if the broker
later learns the caller should no longer be trusted, a long-lived downstream cert it already issued
is now a live, unrevoked backdoor.

The mechanical flow, generalized:

1. Caller authenticates to the broker using its *native* credential (its own org's client cert,
   a SAML assertion, an OIDC token — whatever its home domain issues).
2. Broker validates that credential against the caller's home trust anchor (the partner's root, the
   external IdP's signing key, etc.) — this step is still full PKI/IdP validation, nothing skipped.
3. Broker applies trust-brokerage policy: is this specific identity permitted this specific action,
   right now.
4. If yes, broker either (a) mints a new short-lived certificate signed by a key the *downstream*
   trusts, or (b) mints a short-lived JWT, or (c) both — one for transport-layer mTLS to the next
   hop, one for application-layer authorization.
5. The minted credential carries an expiry measured in minutes, and typically embeds enough of the
   original identity (as a claim or a Subject field) that downstream audit logs can still trace the
   call back to the real originating identity, not just "the broker."

That last point matters enormously for audit and incident response: a naive brokerage
implementation collapses every partner call into "came from the gateway," which destroys
non-repudiation exactly where Chapter 1 said certificates were supposed to provide it. A well-built
broker preserves an unbroken identity thread even while translating format and issuing new
credentials.

### 10.3.2 Identity Translation: Certificate ↔ JWT ↔ SAML — and What's Lost at Each Hop

This is the part of the chapter that most directly builds on Chapter 1, Section 1.7's distinction
between proof-of-possession credentials (certificates) and bearer credentials (JWT, SAML
assertions). Every translation between these formats is lossy in a specific, nameable way — and a
Staff/Principal interviewer wants you to name the loss, not just the mechanism.

**Certificate → JWT (the most common gateway pattern)**

- What's preserved: the identity claim (Subject/SAN can be copied into `sub`/custom claims), the
  fact that authentication *happened* at the gateway.
- **What's lost**: proof-of-possession. A certificate proves the presenter currently holds the
  private key, checked fresh on every single TLS handshake. A JWT, once minted, is a **bearer
  token** — whoever holds the token can present it, and nothing about the JWT itself proves the
  bearer is the same entity that originally authenticated with the certificate. If that JWT is
  intercepted, replayed, or accidentally logged in plaintext (a routine failure mode for JWTs
  passed as headers or query parameters), any holder can use it for its entire remaining lifetime.
  Short expiry mitigates but does not eliminate this — it shrinks the window, it doesn't restore
  proof-of-possession. Some deployments partially claw this back with **JWT-bound mTLS** (RFC 8705,
  "OAuth 2.0 Mutual-TLS Client Certificate-Bound Access Tokens" / `cnf` claim with a certificate
  thumbprint), which cryptographically binds the token to a specific certificate so a stolen token
  is useless without also stealing the key — but this requires every downstream verifier to check
  the binding, and plenty of internal JWT consumers never do.

**JWT → SAML (identity federation gateways, legacy enterprise SSO bridges)**

- What's preserved: subject identity, some attribute claims.
- **What's lost**: JWTs are compact and application-layer-native; SAML assertions carry richer,
  more heavyweight assertion semantics (conditions, audience restrictions, `NotBefore`/`NotOnOrAfter`
  windows, and often XML-signature-based non-repudiation over the *entire assertion document*, not
  just a compact token). Translating JWT → SAML frequently **loses fine-grained assertion
  conditions** that the JWT's issuer never modeled in the first place (the broker has to
  synthesize plausible SAML conditions from a thinner JWT claim set), and translating SAML → JWT
  loses SAML's signed-XML non-repudiation properties in favor of a much simpler bearer signature
  over a compact claim set. Assertion replay protection also differs: SAML's `InResponseTo` /
  one-time-use assertion patterns are commonly dropped entirely when synthesizing a JWT, because
  JWTs don't have a native equivalent — this is a **replay-risk downgrade**, not a neutral format
  change.

**SAML → Certificate-based identity (a gateway that authenticates a SAML-asserted user and then
represents them to a downstream mTLS-only service)**

- What's lost: this is the most severe translation in the chapter, and it's explicitly called out
  in the required interview question below. A SAML assertion is typically the product of a
  **browser-mediated, human, session-based** authentication flow — it asserts "this human, verified
  by this IdP, at this point in time, via this authentication context (password, MFA, etc.)." A
  certificate, by contrast, asserts machine/workload identity backed by live possession of a
  private key. When a gateway "translates" a SAML assertion into a certificate-based identity for a
  downstream mTLS call, what it's actually doing is **minting a brand-new proof-of-possession
  credential that the original human never possessed and never proved they could use** — the
  private key backing that certificate lives entirely inside the gateway (or an ephemeral broker
  identity), not with the human. The downstream service, seeing a valid mTLS handshake, has no way
  to know the "identity" behind it was never actually authenticated via possession of anything —
  it's authenticated via the *gateway's* trust in a SAML assertion that could be an hour old, tied
  to a browser session that may have already been abandoned, hijacked, or logged out. The risk:
  session-based, revocable, short-window human authentication gets **laundered into a
  cryptographically strong-looking but semantically weaker machine credential**, and every audit
  log downstream of the gateway will show a "successfully authenticated mTLS client" with no
  visibility into the much softer authentication that actually backed it.

### 10.3.3 Certificate Exchange Patterns Between Organizations With No Shared Root

When two organizations refuse (correctly or not) to cross-certify roots, brokerage still has to
happen without a shared chain of trust. The realistic patterns:

1. **Out-of-band trust bundle exchange** — each org exports its root/intermediate CA certificate
   (public, non-sensitive) and hands it to the other via a controlled, verified channel (signed
   email, a shared secrets-management system, or a partner portal with its own out-of-band identity
   verification). The receiving org loads the partner's root into a **dedicated trust store scoped
   only to that brokerage boundary** — never into the org-wide trust store, which would implicitly
   extend that trust to every internal system. This is the most common real-world pattern for
   B2B partner integrations and is exactly what Chapter 7's hybrid PKI material calls "trust list"
   federation as opposed to cross-certification.
2. **Pinned leaf/intermediate certificates** — for a small, stable set of partner identities, skip
   chain validation almost entirely and pin the specific expected certificate (or its public key)
   at the broker. Operationally brittle (every partner cert rotation requires a coordinated update)
   but eliminates an entire class of chain-validation attack surface, and is common where the
   partner count is small and stable (a handful of payment processors, say) rather than dynamic.
3. **SPIFFE Federation trust bundle exchange** — the cloud-native equivalent of pattern 1, but
   automated: SPIRE Servers in each trust domain periodically fetch and refresh each other's trust
   bundles (via a federation endpoint, often itself secured by a separate, narrowly-scoped TLS
   relationship), so bundle rotation doesn't require the manual out-of-band re-exchange that
   pattern 1 needs. Covered in depth in Section 10.5.2's worked architecture.
4. **Broker-mediated re-issuance (certificate brokerage proper, Section 10.1.2)** — instead of
   either side trusting the other's root at all, the broker validates the incoming party against
   its home root, then issues a *new* certificate under a root the receiving side already trusts.
   This is the only pattern of the four that requires zero trust-store changes on the receiving
   side — the tradeoff is that the broker becomes a single point of both availability and
   compromise risk for every cross-org call (revisited fully in Section 10.7's threat model).

---

## 10.4 Where It's Implemented in Practice

Brokerage concepts are vendor-neutral; the products below represent distinct architectural
patterns, not a checklist to memorize feature-by-feature. Know the *category* each one represents.

### 10.4.1 Envoy

Envoy is the closest thing to a reference implementation for brokerage mechanics in this chapter,
because its filter-chain architecture makes every stage of the brokerage pipeline an explicit,
inspectable configuration object rather than a black box. Envoy terminates mTLS (`downstream_tls_context`
with `require_client_certificate: true`), can extract Subject/SAN fields from the validated peer
certificate via its `envoy.filters.http.header_to_metadata` / dynamic metadata pipeline, and — via
Lua filters, WASM filters, or an external `ext_authz` service — can mint a new JWT or trigger
re-issuance of a downstream certificate before proxying upstream. Envoy is also the data-plane
proxy underneath both Istio and SPIRE's SDS (Secret Discovery Service) integration, which is why it
shows up in both the "API gateway" and "SPIFFE federation" architectural roles in Section 10.5.

### 10.4.2 NGINX

NGINX (particularly NGINX Plus) represents the more traditional, config-driven reverse-proxy
pattern for brokerage: `ssl_verify_client on` plus `ssl_client_certificate` for mTLS termination,
with the validated certificate's fields exposed as variables (`$ssl_client_s_dn`, `$ssl_client_verify`)
that can be injected as headers to an upstream, or fed to an `auth_request` subrequest that performs
the actual identity/trust brokerage logic (often a small custom service or an off-the-shelf IdP
callout). NGINX represents the pattern where brokerage logic is intentionally kept *outside* the
proxy itself — the proxy's job is TLS termination and header injection; a separate service owns the
translation and policy decision. This separation-of-concerns pattern is common in shops that want
to swap out identity-translation logic without touching the TLS-terminating tier.

### 10.4.3 Thales

Thales's relevant portfolio (spanning CipherTrust and its identity/access lineage, including its
IDCloud and PKI offerings referenced elsewhere in this book) represents the **enterprise-grade
trust-anchor and HSM-backed issuance** end of brokerage: where a broker needs to mint short-lived
certificates at real volume with hardware-backed key protection for the issuing key itself, a
Thales-class HSM/PKI stack is the pattern being reached for, particularly in regulated industries
(banking, government) where the *issuing key used by the broker* is itself subject to the same
key-ceremony and FIPS-validation discipline covered in Chapter 11. Thales represents the
"who guards the broker's own signing key" layer underneath any of the software-level patterns above.

### 10.4.4 Ping Identity / ForgeRock / Okta

These represent the **identity-provider-centric brokerage pattern**: rather than a proxy doing ad
hoc translation, a full IdP/federation platform owns SAML↔OIDC↔JWT translation as a first-class,
policy-managed capability (Ping Federate's classic role; ForgeRock's Access Management doing the
same; Okta's newer OIDC/SAML bridging and increasingly its identity-for-workloads offerings). The
architectural pattern these represent: **identity brokerage and trust brokerage as a governed,
auditable, centrally policy-managed product**, as opposed to bespoke logic embedded in a proxy
config. This is the pattern large enterprises reach for when the number of protocols, partners, and
compliance requirements (SOC2, audit trails, step-up authentication policies) outgrows what's
reasonable to hand-roll in Envoy Lua filters. The tradeoff is centralization: these platforms
become high-value, high-blast-radius targets in exactly the way Section 10.7 describes for any
broker, but at organization-wide scale rather than per-boundary scale.

### 10.4.5 Azure / AWS

The public clouds represent the **managed-infrastructure brokerage pattern**, split across two
concerns:
- **API Gateway layer** — Azure API Management and AWS API Gateway both support client-certificate
  mTLS termination at the edge with pass-through of certificate fields to backend Lambda/Functions
  for custom identity-translation logic, plus native integration to their respective identity
  platforms (Azure AD / Entra ID, AWS IAM / Cognito) for the identity-brokerage step.
- **Cross-account / cross-tenant trust** — AWS IAM Roles Anywhere is a directly relevant pattern:
  it explicitly implements certificate brokerage as a managed service, letting an on-prem or
  external workload authenticate with an X.509 certificate from its own PKI and receive short-lived
  AWS temporary credentials in return — a textbook instance of Section 10.1.2's certificate
  brokerage definition, productized. Azure's equivalent patterns (workload identity federation)
  achieve the same shape for OIDC-based external identities exchanging into Azure AD tokens. The
  architectural lesson from both clouds: **major cloud providers have converged on "short-lived
  credential exchange at a well-defined boundary" as the default brokerage pattern**, validating
  the mechanics in Section 10.3 as industry consensus rather than a niche design choice.

---

## 10.5 Worked Enterprise Architectures

### 10.5.1 Partner Integration via Gateway-Mediated mTLS

**Scenario**: AcmeCorp (an insurer) needs its claims-processing service to accept inbound calls
from PartnerHealth (a hospital billing vendor). Both run their own internal PKI; neither will add
the other's root to their internal trust stores. PartnerHealth authenticates with an mTLS client
certificate issued by its own internal CA. AcmeCorp's downstream claims-processing microservices
only understand internally-issued JWTs validated against AcmeCorp's own identity provider — they
have no concept of external PKI at all, by design, to keep their trust surface minimal.

```
   PartnerHealth Network                    AcmeCorp DMZ                            AcmeCorp Internal Network
  +--------------------+        mTLS       +----------------------------+   internal mTLS +      +--------------------------+
  |  Billing Service    | -----------------> |      API Gateway           |   short-lived JWT       |  Claims Processing Svc   |
  |  cert:              |  client cert      |  (Envoy / NGINX Plus)      | ----------------------> |                          |
  |  CN=billing-svc     |  chains to        |                            |                          |  validates JWT against  |
  |  O=PartnerHealth     |  PartnerHealth    |  1. Terminate mTLS          |                          |  AcmeCorp IdP JWKS       |
  |  (PartnerHealth CA)  |  root             |  2. Validate against        |                          |  (never sees the         |
  +--------------------+                    |     PartnerHealth trust    |                          |  original cert at all)  |
                                             |     bundle (scoped store,  |                          +--------------------------+
                                             |     NOT org-wide store)    |
                                             |  3. Trust brokerage:        |
                                             |     check partner allow-   |
                                             |     list + scope policy    |
                                             |  4. Identity brokerage:     |
                                             |     mint JWT with          |
                                             |     sub=billing-svc,        |
                                             |     iss=acme-gateway,       |
                                             |     amr=x509,               |
                                             |     exp=+120s                |
                                             |  5. Re-originate mTLS       |
                                             |     internally using        |
                                             |     AcmeCorp-internal-CA    |
                                             |     gateway identity        |
                                             +----------------------------+
                                                        |
                                                        |  audit log: correlates
                                                        v  every internal JWT back
                                              +------------------+  to original partner cert
                                              |  Audit / SIEM     |  serial + subject, so
                                              |  (identity        |  non-repudiation survives
                                              |   thread          |  the translation
                                              |   preserved)      |
                                              +------------------+
```

Key design decisions worth narrating in an interview:

- The gateway's trust store for PartnerHealth's root is **scoped to this boundary only** — it is
  not merged into AcmeCorp's org-wide trust store, precisely so a compromise of PartnerHealth's CA
  can't be leveraged anywhere else in AcmeCorp's estate.
- The JWT's `amr` (authentication method reference) claim carries `x509`, preserving *how* the
  original party authenticated, even though downstream services never see the certificate itself —
  this is the mitigation for the proof-of-possession loss described in Section 10.3.2.
- The JWT TTL (120 seconds in this example) is short enough that a leaked token has a narrow
  exploitation window, following the same short-lived-credential philosophy as SPIFFE/SPIRE.
- Every minted JWT is logged with a correlation back to the originating certificate's serial number
  and Subject, so an auditor tracing a downstream action back to "who really did this" doesn't hit
  a dead end at "the gateway did it."
- The gateway re-originates the internal hop using AcmeCorp's own internal-CA-issued identity for
  mTLS to the claims service, layering certificate brokerage (new internal cert/identity) *and*
  identity brokerage (the JWT) on the same request — a realistic reflection of how these three
  categories from Section 10.1 usually appear together in production, not in isolation.

### 10.5.2 SPIFFE Federation Between Two Mesh Trust Domains

**Scenario**: Two business units, `spiffe://payments.acme.internal` and
`spiffe://logistics.acme.internal`, each run their own Kubernetes cluster with their own SPIRE
Server, their own CA, and their own SPIFFE trust domain — deliberately kept separate for blast-
radius containment after a security review (Chapter 8's model). A new cross-team workflow requires
a workload in `payments` to call a workload in `logistics` over mTLS, without merging the two
trust domains into one.

```
   Trust Domain: payments.acme.internal                Trust Domain: logistics.acme.internal
  +----------------------------------------+          +----------------------------------------+
  |                                          |          |                                          |
  |   +----------------+                     |          |                     +----------------+   |
  |   | SPIRE Server A  |                     |          |                     | SPIRE Server B  |   |
  |   | (own CA/root)   |<--- federation -----|----------|--- bundle exchange->| (own CA/root)   |   |
  |   +--------+--------+    endpoint         |          |         endpoint    +--------+--------+   |
  |            | issues SVIDs                 |          |                              | issues SVIDs |
  |            v                              |          |                              v              |
  |   +----------------+                     |          |                     +----------------+      |
  |   | SPIRE Agent     |                     |          |                     | SPIRE Agent     |      |
  |   +--------+--------+                     |          |                     +--------+--------+      |
  |            | delivers SVID via            |          |                              |                |
  |            | Workload API                 |          |                              |                |
  |            v                              |          |                              v                |
  |  +------------------------+               |          |               +------------------------+      |
  |  | billing-worker          |               |          |               | inventory-service       |      |
  |  | (Envoy sidecar)         |  mTLS ---------|----------|-------------> | (Envoy sidecar)         |      |
  |  | SPIFFE ID:               |  using federated         |               | SPIFFE ID:               |      |
  |  | spiffe://payments.../    |  trust bundle from        |               | spiffe://logistics...   |      |
  |  | billing-worker           |  logistics domain,        |               | /inventory-service      |      |
  |  |                          |  presented via SDS         |               |                          |      |
  |  +------------------------+               |          |               +------------------------+      |
  |                                          |          |                                          |
  +----------------------------------------+          +----------------------------------------+
```

Key mechanics distinguishing this from the gateway pattern in 10.5.1:

- **No data-path proxy performs certificate re-issuance at request time.** Instead, the two SPIRE
  Servers exchange trust *bundles* (public root/intermediate material) via a federation endpoint,
  periodically refreshed — this is Section 10.3.3's pattern 3.
- Each SPIRE Agent delivers to its local sidecar not just its own domain's SVID (short-lived X.509
  certificate identity, refreshed continuously per Chapter 8's model) but also the *federated peer
  domain's trust bundle*, via the Envoy SDS (Secret Discovery Service) API, so `billing-worker`'s
  Envoy sidecar can validate `inventory-service`'s certificate chain against `logistics`'s root
  without `payments` ever adopting that root organization-wide.
- Authorization is enforced by SPIFFE ID matching, not by a central policy engine inspecting
  headers — `inventory-service`'s Envoy checks that the peer's validated SPIFFE ID matches an
  allow-listed pattern (e.g., `spiffe://payments.acme.internal/billing-worker`), which is the
  trust-brokerage decision in this architecture, made locally at the mesh edge rather than
  centrally at a gateway.
- If the `payments` team is later compromised, the blast radius is bounded by which specific
  SPIFFE IDs `logistics` chose to allow-list — revoking trust is as simple as removing the
  federation relationship or narrowing the allow-list, without touching either domain's internal
  CA.
- This pattern scales far better than the gateway pattern for high-volume, low-latency east-west
  service calls, because there's no per-call proxy re-issuance step — the cost of federation is
  paid once, at bundle-refresh time, not on every request.

---

## 10.6 Interview Questions

### Q1 (Junior/Senior boundary): "What's the difference between a gateway that does mTLS termination and one that does mTLS brokerage?"

**What the interviewer is testing**: whether you understand that termination alone is not
brokerage — brokerage implies something crosses a trust boundary and changes shape or trust
authority.

**Model answer**: "mTLS termination just means the gateway ends the TLS connection there instead of
passing it straight through — it decrypts, inspects, maybe re-encrypts for the next hop. That by
itself doesn't require anything to change about identity or trust. Brokerage is specifically about
what happens *because* two sides don't natively trust or understand each other: the gateway is
translating an identity from one format to another, or issuing a new certificate under a different
authority, or making a policy decision about whether to extend trust across a boundary that
wouldn't otherwise exist. You can terminate mTLS without doing any of that — for example, just to
inspect payloads before re-establishing the exact same identity downstream. Brokerage specifically
means the trust or identity representation is different on the two sides of the gateway."

### Q2 (Senior): "Design an mTLS brokerage layer between two companies that each run their own PKI and refuse to share a root."

**What the interviewer is testing**: whether you reach for certificate brokerage / trust-list
federation rather than proposing something unrealistic like "just get them to cross-certify" —
and whether you scope the blast radius correctly.

**Model answer**: "First, I'd rule out cross-certification as the starting point, because the
premise says they refuse to share a root — that's often the right call anyway, since
cross-certifying means each company is implicitly vouching for the other's entire issuance
practices, which is a much bigger trust decision than either side usually wants to make for a
single integration. Instead, I'd put a broker — realistically an API gateway — at the boundary on
at least one side, ideally both. Each side's gateway holds the *other* company's root or
intermediate certificate in a trust store scoped only to this integration, never merged into the
org-wide trust store, so a compromise on their side doesn't automatically extend anywhere else in
mine. Inbound calls authenticate with the caller's native certificate; the gateway validates the
chain against that scoped store, applies an explicit allow-list of which specific identities are
permitted which specific actions — that's the trust-brokerage decision — and then either forwards
with a locally-minted short-lived credential (a new internal cert or JWT) so my downstream services
never need to understand the partner's PKI at all. I'd keep the credentials the broker issues
short-lived, on the order of seconds to a couple of minutes, so there's no meaningful revocation
gap if the relationship needs to be cut off quickly, and I'd make sure every issued credential
still carries a correlation back to the original partner identity so audit trails survive the
translation. If call volume or latency requirements make gateway-mediated brokerage too costly,
the fallback is a narrower trust-bundle exchange — load just their root, pin it, and validate mTLS
directly without a translation hop — but that only works if the number of partner identities is
small and stable enough to manage without full automation."

### Q3 (Senior/Staff): "How do you translate a client certificate identity into a JWT for a downstream service that only understands OIDC?"

**What the interviewer is testing**: whether you understand the mechanics *and* are honest about
what's lost in the translation, rather than presenting it as a clean, lossless conversion.

**Model answer**: "Mechanically: the gateway terminates the mTLS connection, which means it's
already validated the certificate chain and confirmed the peer proved possession of the private
key during the handshake. I extract the identity-bearing fields I need — typically the Subject CN
or a SAN — and mint a JWT signed by a key the downstream OIDC-aware service trusts, usually the
gateway's own signing key registered with an internal JWKS endpoint. I map the certificate's
identity into standard claims: `sub` for the identity, `iss` for the gateway itself, and I always
add an `amr` claim indicating the original authentication was `x509`-based, plus a short `exp` —
seconds to low minutes. But I'd be upfront in the design review about what's lost: a certificate is
a proof-of-possession credential, checked live on every handshake; a JWT is a bearer token. Once
I've minted it, anyone who gets hold of that JWT before it expires can use it — there's no
re-verification of key possession baked into a plain JWT. If the downstream risk profile needs to
preserve that property, I'd use certificate-bound access tokens — RFC 8705 style, embedding a
certificate thumbprint in a `cnf` claim — but that only helps if every consumer of the token
actually checks the binding, which in practice a lot of internal services don't bother to
implement. So the honest answer is: the identity claim survives the translation, but the strength
of proof behind that claim measurably weakens, and I'd document that as an accepted risk rather
than pretend the JWT is equivalent to the certificate."

### Q4 (Staff/Principal): "What's lost, and what's the risk, when you translate SAML assertions into certificate-based identity at a gateway?"

**What the interviewer is testing**: this is the sharpest translation-direction in the chapter —
whether you recognize that this direction launders a weaker, session-based, human authentication
into a stronger-looking machine credential, which is a meaningfully different risk than the more
commonly discussed cert→JWT direction.

**Model answer**: "This is the direction I'd flag as the highest risk of the three translation
pairs, because it inverts the usual assurance gradient. A SAML assertion is normally the output of
a browser-mediated human login — it asserts that a specific person authenticated to an IdP, at a
point in time, possibly with MFA, within a session that has its own expiry and can be revoked by
logging the user out or by the IdP's own session-management logic. If a gateway takes that
assertion and mints a certificate-based identity to represent that user to a downstream mTLS-only
service, the private key behind that new certificate was never possessed by the human at all — it
lives with the gateway or some ephemeral broker process. So what downstream sees is a
cryptographically strong-looking mTLS handshake with full proof-of-possession semantics, but that
strength is manufactured; the actual authentication event backing it was a much softer,
time-decayed, revocable session token that the downstream service has zero visibility into. The
risk concretely: if the SAML session was already stale, hijacked, or the user had already logged
out at the IdP but the assertion or session cookie the gateway relied on hadn't yet been
invalidated everywhere, the gateway can keep minting valid-looking certificate identities on behalf
of a session that should be dead — and the downstream audit trail will show a clean, successfully
authenticated mTLS client with no indication the real backing authentication was this thin. My
mitigation would be to keep the certificate's validity window extremely short — shorter than a
typical SAML assertion's own validity window, not just short in absolute terms — and to have the
gateway actively re-validate the SAML session's live status (via the IdP's session-check or
introspection endpoint) rather than trusting a cached assertion, before minting each new
certificate. I'd also insist the resulting certificate's Subject or an extension field explicitly
marks it as `human-session-derived`, so anyone downstream auditing an incident can immediately tell
this identity's assurance level is different from a workload identity that was actually
provisioned via its own key material."

### Q5 (Staff): "Where would you physically place a brokerage function — at an API gateway, or at the SPIFFE federation layer — for a given integration, and how do you decide?"

**What the interviewer is testing**: whether you understand the tradeoffs between per-request
proxy-mediated brokerage and control-plane-mediated federation, rather than defaulting to
whichever one you're more familiar with.

**Model answer**: "It comes down to call pattern and who owns the endpoints. If this is an external
partner integration — a different company, a different PKI I have no control over, HTTP/REST-style
traffic, moderate volume — a gateway is the right place, because I need centralized policy
enforcement, audit logging, and format translation at a single well-understood chokepoint, and the
partner's traffic profile doesn't usually justify the operational cost of standing up cross-domain
SPIRE federation. If instead this is two trust domains I control internally — two business units
each running their own mesh, high call volume, low-latency east-west service calls — SPIFFE
federation is the better fit, because it avoids putting a proxy in the data path for every single
call; the cost of establishing trust is paid once at bundle-exchange time, and after that,
authorization happens locally at each sidecar via SPIFFE ID matching, which scales much better than
routing every call through a central gateway. The deciding questions I'd actually ask in a design
review are: do I control both trust domains' issuance infrastructure (favors federation), is the
traffic volume and latency sensitivity high enough that a per-call proxy hop is a real cost (favors
federation), and do I need centralized, human-auditable policy decisions with an existing gateway
already doing the work anyway (favors a gateway). In practice, large enterprises end up with both:
gateways at the external partner edge, SPIFFE federation for internal cross-domain mesh traffic."

### Q6 (Principal): "A brokerage gateway you designed is compromised. Walk me through the blast radius and how your design limits it."

**What the interviewer is testing**: whether the design anticipated broker compromise as the
central threat, not an edge case — this is the single biggest risk this whole chapter introduces.

**Model answer**: "A compromised broker is close to the worst case in this architecture, because by
design it's the one component trusted to mint new credentials or translate identities on behalf of
others — so the honest first answer is: the blast radius is large, and the design has to be
evaluated on how much it *limits* that radius, not on pretending it eliminates it. Concretely, an
attacker with control of the gateway's signing key or minting logic could issue valid-looking
short-lived JWTs or certificates for any identity it's capable of asserting, which downstream
services would accept as legitimate. My mitigations, layered: first, the credentials the broker
issues are short-lived, so even total compromise only grants forgery capability for as long as it
takes to detect and revoke — not a standing backdoor. Second, the broker's own signing key is
HSM-backed, following the Chapter 11 key-ceremony discipline, so compromising the gateway's host
doesn't automatically hand over the ability to sign arbitrary new credentials indefinitely;
extraction of an HSM-protected key is a materially harder bar than reading a file off disk. Third,
I scope what the broker is *capable* of issuing — it should only be able to mint identities within
a narrow, pre-declared namespace or scope, never an arbitrary identity, so even a fully compromised
broker can't impersonate, say, an internal admin identity it was never provisioned to represent.
Fourth, every issued credential is logged with full correlation back to the originating request, so
detection — via anomaly monitoring on issuance volume, unusual identity patterns, or downstream
audit correlation — is fast, and revocation of the compromised signing key immediately invalidates
everything freshly issued from it going forward (though anything already issued and not yet
expired remains a live risk until its short TTL runs out, which is exactly why the TTL is kept
short in the first place). None of this makes broker compromise cheap to recover from — it's still
a major incident — but the combination of narrow scope, short TTL, and HSM-backed signing keys is
what keeps it from being an unbounded, silent, indefinite compromise."

### Q7 (Senior): "How do you preserve non-repudiation and audit trails when a broker is translating identities between formats?"

**What the interviewer is testing**: whether you recognize that naive brokerage silently destroys
the audit trail Chapter 1 argued was one of PKI's core value propositions.

**Model answer**: "The failure mode I actively design against is every downstream log entry
collapsing to 'request came from the gateway' — that's a real loss, because it erases exactly the
non-repudiation certificates were supposed to give us. My approach is to make sure the broker
never discards the original identity when it mints a new credential: whatever it issues — a JWT, a
new certificate — carries an explicit claim or extension referencing the original authenticated
identity, for example an `amr` claim noting the method was `x509`, plus the original certificate's
serial number and issuing CA logged at the point of translation, correlated by a request ID that
follows the call end-to-end. I also make sure the broker's own audit log is treated as a
first-class security log, shipped to the SIEM in near-real-time, not just written locally where a
compromised broker could tamper with its own history. The goal is that an auditor tracing an
incident backward from a downstream action can walk: downstream JWT claim → gateway audit log entry
→ original partner certificate serial and Subject → the partner's own issuance record if needed —
without ever hitting a dead end at 'the gateway did something, we don't know what on whose behalf.'"

### Q8 (Principal): "When would you argue against building a brokerage layer at all, and push for a different architecture instead?"

**What the interviewer is testing**: architectural judgment and willingness to push back — whether
you'll reflexively reach for brokerage because it's the sophisticated-sounding answer, or actually
weigh it against simpler alternatives.

**Model answer**: "Brokerage adds a component that's trusted to mint or translate identity, which
is real operational and security overhead, so I'd push back on it whenever a simpler option covers
the actual requirement. If the number of external partners is small and stable — a handful of
long-term payment processors, say — a direct, pinned trust relationship without a translating
broker in the middle is often lower risk: fewer moving parts, no central credential-minting
component to compromise, and validation happens end to end without an intermediate authority. I'd
also push back if the ask is really about internal service-to-service auth within a single trust
domain — there, the answer is usually just 'issue everyone certificates from the same internal CA
or SPIFFE trust domain,' full stop, because introducing brokerage there is solving a cross-trust-
domain problem that doesn't actually exist yet, and it's needless complexity and a needless single
point of failure. Brokerage earns its complexity specifically when there are genuinely two
independently governed roots of trust that need to interoperate without merging — M&A integration,
external partners, independently-run business units — and the traffic pattern or protocol mismatch
(cert-only partner talking to a JWT-only internal estate) can't be solved by just aligning on one
shared standard instead. If I can solve the problem by getting both sides to agree on a single
protocol and a single, appropriately-scoped trust relationship, that's almost always preferable to
standing up and then having to secure an entire brokerage tier."

---

## 10.7 Hands-on Exercise: Envoy as an mTLS-Terminating Brokerage Gateway

**Goal**: Configure Envoy to terminate inbound mTLS from a partner, validate the client certificate
against a partner-scoped trust bundle, and mint a short-lived JWT per request for the upstream
service — replicating the mechanics of Section 10.5.1 at hands-on scale.

**Step 1 — Generate a partner CA and client certificate (simulating the partner's own PKI)**

```bash
# Partner's own root (in reality this arrives out-of-band, not generated by you)
openssl req -x509 -newkey rsa:4096 -days 3650 -nodes \
  -keyout partner-ca.key -out partner-ca.crt \
  -subj "/CN=PartnerHealth Root CA/O=PartnerHealth"

# Partner's client certificate for the billing service
openssl req -newkey rsa:2048 -nodes -keyout billing-svc.key -out billing-svc.csr \
  -subj "/CN=billing-svc/O=PartnerHealth"
openssl x509 -req -in billing-svc.csr -CA partner-ca.crt -CAkey partner-ca.key \
  -CAcreateserial -out billing-svc.crt -days 30
```

**Step 2 — Generate AcmeCorp's own gateway server certificate** (what the partner validates on the
TLS handshake — this is a completely separate chain from the partner's, since AcmeCorp runs its own
internal PKI per Chapter 6):

```bash
openssl req -x509 -newkey rsa:4096 -days 365 -nodes \
  -keyout gateway.key -out gateway.crt \
  -subj "/CN=gateway.acme.internal/O=AcmeCorp"
```

**Step 3 — Configure Envoy's downstream (partner-facing) TLS context to require and validate the
client certificate against a trust bundle scoped only to this listener** — not merged into any
org-wide store:

```yaml
static_resources:
  listeners:
  - name: partner_listener
    address:
      socket_address: { address: 0.0.0.0, port_value: 8443 }
    filter_chains:
    - transport_socket:
        name: envoy.transport_sockets.tls
        typed_config:
          "@type": type.googleapis.com/envoy.extensions.transport_sockets.tls.v3.DownstreamTlsContext
          require_client_certificate: true
          common_tls_context:
            tls_certificates:
            - certificate_chain: { filename: "/etc/envoy/gateway.crt" }
              private_key: { filename: "/etc/envoy/gateway.key" }
            validation_context:
              trusted_ca: { filename: "/etc/envoy/partner-ca.crt" }   # scoped trust bundle
      filters:
      - name: envoy.filters.network.http_connection_manager
        typed_config:
          "@type": type.googleapis.com/envoy.extensions.filters.network.http_connection_manager.v3.HttpConnectionManager
          stat_prefix: partner_ingress
          route_config:
            name: local_route
            virtual_hosts:
            - name: backend
              domains: ["*"]
              routes:
              - match: { prefix: "/" }
                route: { cluster: internal_claims_service }
          http_filters:
          - name: envoy.filters.http.header_to_metadata
            typed_config:
              "@type": type.googleapis.com/envoy.extensions.filters.http.header_to_metadata.v3.Config
              request_rules:
              - header: ":path"
                on_header_present: { metadata_namespace: envoy.lb, key: path, type: STRING }
          - name: envoy.filters.http.lua
            typed_config:
              "@type": type.googleapis.com/envoy.extensions.filters.http.lua.v3.Lua
              inline_code: |
                function envoy_on_request(request_handle)
                  local ssl = request_handle:streamInfo():downstreamSslConnection()
                  if ssl == nil or not ssl:peerCertificatePresented() then
                    request_handle:respond({[":status"] = "401"}, "client certificate required")
                    return
                  end
                  local subject = ssl:subjectPeerCertificate()
                  -- Trust brokerage step: explicit allow-list check
                  if subject ~= "CN=billing-svc,O=PartnerHealth" then
                    request_handle:respond({[":status"] = "403"}, "identity not permitted")
                    return
                  end
                  -- Identity brokerage step: mint a short-lived JWT asserting
                  -- the original cert identity, with amr=x509 preserved,
                  -- and the cert's fingerprint logged for audit correlation.
                  local jwt = mint_short_lived_jwt(subject, ssl:sha256PeerCertificateDigest())
                  request_handle:headers():add("x-acme-internal-jwt", jwt)
                  request_handle:headers():add("x-acme-orig-cert-sha256", ssl:sha256PeerCertificateDigest())
                end
          - name: envoy.filters.http.jwt_authn
          - name: envoy.filters.http.router
```

(`mint_short_lived_jwt` is a stand-in for a call to a local signing sidecar or an `ext_authz`
service — in a real deployment, don't sign JWTs inline in a Lua filter with an embedded key; call
out to a dedicated signing service backed by an HSM or KMS, per Chapter 11.)

**Step 4 — Configure the upstream cluster to re-originate mTLS internally** using AcmeCorp's own
internal-CA-issued gateway identity, so the internal claims service only ever sees AcmeCorp-native
certificates:

```yaml
  clusters:
  - name: internal_claims_service
    connect_timeout: 2s
    type: STRICT_DNS
    load_assignment:
      cluster_name: internal_claims_service
      endpoints:
      - lb_endpoints:
        - endpoint: { address: { socket_address: { address: claims.acme.internal, port_value: 8443 } } }
    transport_socket:
      name: envoy.transport_sockets.tls
      typed_config:
        "@type": type.googleapis.com/envoy.extensions.transport_sockets.tls.v3.UpstreamTlsContext
        common_tls_context:
          tls_certificates:
          - certificate_chain: { filename: "/etc/envoy/internal-gateway.crt" }  # AcmeCorp-internal-CA-issued
            private_key: { filename: "/etc/envoy/internal-gateway.key" }
          validation_context:
            trusted_ca: { filename: "/etc/envoy/acme-internal-ca.crt" }
```

**Step 5 — Verify end to end**:

```bash
curl --cert billing-svc.crt --key billing-svc.key --cacert gateway.crt \
  https://gateway.acme.internal:8443/claims/submit
```

Confirm: (a) a request presenting a certificate *not* on the allow-list gets a 403 from the Lua
filter before ever reaching the upstream cluster; (b) the internal claims service receives an
`x-acme-internal-jwt` header, never sees `billing-svc.crt` directly; (c) the gateway's own logs
record the original certificate's SHA-256 fingerprint alongside the minted JWT, so the identity
thread survives the translation, per Section 10.3.1's audit requirement; (d) the JWT's `exp` is a
short window (verify by decoding it and checking the timestamp), and a replayed JWT past that
window is rejected by `envoy.filters.http.jwt_authn` on any subsequent hop that enforces it.

**Stretch goal**: replace the static partner trust bundle with a periodically-refreshed one (e.g.,
polling a partner-published bundle endpoint on a schedule) to simulate the SPIFFE Federation bundle-
refresh pattern from Section 10.5.2, and observe what happens to in-flight validation when the
partner rotates their root — this surfaces the same trust-bundle staleness risk discussed in the
threat model below.

---

## 10.8 Threat Modeling

| Threat | Description | Mitigation |
|---|---|---|
| **Broker compromise = universal impersonation** | An attacker controlling the broker's signing/minting capability can issue valid-looking credentials for any identity within the broker's scope. | Scope what identities/claims the broker is capable of issuing to the narrowest possible set; HSM-back the broker's signing key (Chapter 11); short credential TTLs to bound the exploitation window; real-time anomaly monitoring on issuance volume and patterns. |
| **Identity translation downgrade** | Translating a strong proof-of-possession credential (certificate) into a weaker bearer credential (JWT/SAML) silently reduces the security guarantee without downstream systems being aware of the change. | Preserve an `amr`/authentication-method claim through every translation; use certificate-bound tokens (RFC 8705) where downstream systems can enforce the binding; document the assurance-level change explicitly in the architecture rather than treating translation as lossless. |
| **Trust-direction inversion (SAML/session → certificate)** | A weak, revocable, time-decaying human session gets laundered into a strong-looking machine credential that downstream services trust at face value. | Re-validate the live session/assertion status at mint time rather than trusting a cached assertion; keep the derived certificate's validity shorter than the source session's own validity; mark derived credentials distinctly (e.g., a Subject field or extension) so downstream audit can identify reduced assurance. |
| **Replay across trust domains** | A short-lived credential minted for one trust-domain hop is captured and replayed against a different downstream consumer that doesn't correlate the original request context. | Bind minted credentials to a specific audience (`aud` claim) and, where possible, a specific downstream endpoint; keep TTLs short; log and alert on the same credential being presented from multiple source contexts. |
| **Stale trust bundle / delayed revocation propagation** | A partner or federated trust domain rotates or revokes its root, but the broker's cached trust bundle isn't refreshed in time, continuing to accept certificates that should now be rejected. | Automate trust-bundle refresh (SPIFFE Federation's periodic bundle exchange is the reference pattern); set a maximum staleness threshold that fails closed rather than open; alert on bundle-refresh failures rather than silently continuing on the last-known-good bundle indefinitely. |
| **Over-broad trust-list allow rules** | A trust-brokerage policy written broadly ("trust anything from Partner X's root") rather than narrowly ("trust only these specific identities for these specific scopes") extends far more trust than the integration actually requires. | Default-deny allow-lists scoped to specific identities and specific actions/scopes, not entire organizations; periodic access review of what's actually still needed versus what's still allowed; time-bound trust grants tied to the business relationship's actual duration. |
| **Audit trail collapse at the broker** | Downstream logs show only "request came from the gateway," destroying the non-repudiation chain back to the real originating identity. | Correlate every minted credential back to the original authenticated identity (certificate serial, Subject) in the broker's own audit log; ship broker audit logs to a separate, tamper-evident store in near-real-time so a compromised broker can't erase its own history. |
| **Cross-domain privilege confusion** | A trust-brokerage policy written for one integration is accidentally reused or inherited by another, extending trust further than the original decision intended (especially likely when a broker serves multiple partners/domains). | Isolate policy configuration per trust boundary; avoid shared "default" allow-lists across unrelated integrations; treat each brokerage relationship as its own scoped configuration artifact subject to its own review. |

---

## Summary

- Brokerage is not one thing — **identity brokerage** (format translation of a claim), **certificate
  brokerage** (issuing a new credential at a boundary), and **trust brokerage** (a policy decision
  about extending trust) are distinct, commonly co-located, and have different failure modes.
- Brokerage physically happens at API gateways (external partner integrations), the SPIFFE
  federation layer (internal cross-mesh trust domains), and more generally at any boundary where two
  independently governed roots of trust meet.
- The dominant modern mechanic is short-lived, narrowly-scoped credentials minted at the boundary —
  this bounds blast radius and avoids relying on revocation infrastructure that a long-lived
  broker-issued credential would otherwise need.
- Every identity-format translation (certificate ↔ JWT ↔ SAML) is lossy in a specific, nameable way:
  cert→JWT loses live proof-of-possession; JWT↔SAML loses fine-grained assertion conditions and
  replay protection; SAML→certificate is the most dangerous direction because it launders a weak,
  session-based human authentication into a cryptographically strong-looking machine credential.
- Organizations that refuse to share a root still exchange trust via scoped trust-bundle imports,
  pinned certificates, SPIFFE Federation bundle exchange, or broker-mediated re-issuance — never by
  merging into each other's org-wide trust store.
- Envoy and NGINX represent two implementation philosophies (logic embedded in the proxy vs. logic
  externalized to a dedicated service); Thales represents the HSM-backed issuing-key layer
  underneath any of them; Ping/ForgeRock/Okta represent brokerage as a governed IdP-centric product;
  AWS IAM Roles Anywhere and Azure workload identity federation show the clouds converging on
  short-lived credential exchange as the default pattern.
- A compromised broker is close to a worst-case scenario precisely because it's trusted to mint or
  translate identity on behalf of others — every mitigation in this chapter (short TTLs, HSM-backed
  keys, narrow issuance scope, preserved audit correlation) exists specifically to bound that blast
  radius, not eliminate it.

**Next**: [Chapter 11 — HSM Architecture, FIPS, PKCS#11, Key Ceremonies, Cloud HSM](../part09-hsm/11-hsm.md)
picks up exactly where this chapter's broker-compromise threat model left off — the signing key a
broker (or any CA) uses is only as trustworthy as the hardware and ceremony protecting it, which is
the subject of the next chapter in full.
