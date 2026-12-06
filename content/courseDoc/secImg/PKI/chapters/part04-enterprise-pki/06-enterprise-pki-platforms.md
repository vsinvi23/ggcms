# Chapter 6 — Enterprise PKI Platforms

> Status: ✅ Full content.
>
> Chapters 1–5 built the theory: why PKI exists, the cryptography underneath it, the components
> (CA/RA/CRL/OCSP), the certificate lifecycle, and the TLS handshake that consumes all of it. This
> chapter is where that theory becomes a procurement decision. **This is what Architects are
> actually asked about** — not "what is a certificate," but "which platform, deployed how, for
> which organization, and why." A candidate who can recite X.509 fields but has never had to choose
> between EJBCA and ADCS for a bank, or explain why Venafi sits on top of both instead of
> replacing either, has not done the job this chapter is training you for.
>
> The uncomfortable truth about this space: there is no universally "best" PKI platform. Every
> platform on this list is the right answer for someone and the wrong answer for someone else, and
> the entire skill being tested in a Staff/Principal interview is *matching constraints to
> platform*, not having a favorite.

---

## 6.1 How to Think About "PKI Platform" as a Category

> **In Plain English:** Think of "PKI platform" the way you'd think of "a place that makes ID
> cards." A government ID office *is* the authority that issues and signs the card (the issuer). A
> laminating machine or card printer is just a tool the office uses (tooling). And a company that
> tracks everyone's ID expiration dates across five different government offices and reminds people
> to renew — without issuing any IDs itself — is the orchestration layer. Vendors love to blur these
> three because "we do PKI" sounds the same whether you're the government office or the reminder
> service, but the job you need done is completely different depending on which one you're missing.

Before comparing products, separate what's actually being compared, because vendors blur these
categories on purpose:

1. **Issuers (CAs)** — the thing that actually holds a CA private key and signs certificates.
   ADCS, EJBCA, Vault PKI, step-ca, CFSSL, AWS Private CA, Azure Key Vault's CA capability, Google
   CAS, and every public CA (DigiCert, Entrust, Sectigo) are all issuers.
2. **Tooling** — libraries and CLIs that *help you operate* an issuer or consume certificates but
   are not themselves a running CA service. OpenSSL is the canonical example: you can build a CA
   out of OpenSSL commands and some shell scripts, but OpenSSL itself has no daemon, no database,
   no HA story, no audit log. CFSSL sits partway between tooling and a platform — it *can* run as
   an API-driven signing service, but most shops that use it treat it as an automatable primitive
   inside a larger system rather than a full enterprise CA with policy engines and RBAC built in.
3. **Orchestration / management layer** — Venafi is the primary example: it does not issue
   certificates itself in most deployments. It discovers, inventories, automates renewal for, and
   enforces policy across certificates issued by *other* CAs (ADCS, DigiCert, Let's Encrypt, AWS
   Private CA, all of them at once). Confusing Venafi for "a CA" is one of the most common mistakes
   candidates make in this material, and it's explicitly called out below and in the interview
   section because it gets asked often.

Keep these three buckets in mind through the rest of the chapter — the comparison table groups
platforms by which bucket they primarily occupy, because comparing an issuer against an
orchestration layer on the same axes (e.g., "protocol support") produces a category error.

---

## 6.2 The Comparison Table

> **In Plain English:** This table is the "compare cell phone plans" chart for PKI — HA model is
> roughly "what happens if a tower goes down," HSM integration is "can you get a locked SIM," and
> best-fit org profile is "which plan is actually right for a family of four vs. a solo traveler vs.
> a business with 500 phones." Nobody reads a phone-plan comparison chart for entertainment; they
> read it once, right before a decision, and that's exactly how this table is meant to be used.

This table is the fast-reference architects actually want. Read it left to right for any platform
you're evaluating, then go to the matching deep-dive subsection for the reasoning behind each cell.

| Platform | Category | HA Model | HSM Integration | Protocol Support | Best-Fit Org Profile |
|---|---|---|---|---|---|
| **Microsoft ADCS** | Internal issuer | Active/passive CA servers behind a load balancer for CRL/AIA endpoints only — the CA role itself is not natively active/active; clustering requires careful design (see 6.3.1) | PKCS#11/CNG providers to on-prem or cloud HSM (Thales Luna, Entrust nShield, AWS CloudHSM via CNG) | Native SCEP (via NDES), limited native EST, ACME only via third-party add-ons, CMP not native | Windows-heavy enterprises already running Active Directory, mid-size to large, low-to-moderate regulatory intensity, on-prem-first |
| **EJBCA** | Internal issuer (open-source or Enterprise) | True active/active clustering, database-backed (supports Galera/Oracle RAC), horizontally scalable | First-class PKCS#11 to virtually any HSM vendor; EJBCA Enterprise ships with certified HSM integration profiles | SCEP, EST, CMP, ACME all natively supported — broadest protocol coverage of any internal CA | Regulated industries (banking, telecom, government), multi-CA / multi-tenant requirements, organizations needing CP/CPS-level customization and long-term vendor independence |
| **HashiCorp Vault PKI** | Internal issuer / cloud-native | Vault cluster HA (Raft or Consul storage) — the PKI secrets engine inherits Vault's own HA, not a separate model | PKCS#11 for the Vault root of trust (Vault Enterprise HSM auto-unseal / KMS seal); intermediate CA keys are usually software-protected unless paired with an HSM-backed root | ACME (native since Vault 1.14+), no native EST/SCEP/CMP (achievable via third-party or custom integration) | Cloud-native, Kubernetes/microservices-heavy shops wanting API-driven, short-lived certs issued by automation rather than humans |
| **step-ca (Smallstep)** | Internal issuer / cloud-native | Multi-node clustering (Enterprise); OSS single-node with manual failover | Supports PKCS#11 (YubiHSM, Cloud HSM) for root/intermediate key protection | ACME-native (built to be the reference self-hosted ACME server), also supports SCEP, OIDC-based provisioners | Startups, platform teams, service-to-service mTLS, teams wanting ACME semantics without depending on Vault |
| **CFSSL** | Internal issuer / tooling | No built-in clustering — HA is whatever you build around it (stateless API behind LB, external DB) | Supports PKCS#11 but far less turnkey than EJBCA/Vault; typically hand-rolled | No native ACME/EST/SCEP/CMP out of the box; API is JSON/REST, meant to be wrapped | Engineering-heavy organizations (Cloudflare's own use case) that want a minimal, embeddable signing primitive and will build the rest themselves |
| **OpenSSL** | Tooling (not a platform) | None — no daemon, no database, no concurrency model | Supports PKCS#11 engine, but every integration is manual | None natively — it's a cryptographic toolkit, not a CA service | Root CA offline key ceremonies (Chapter 11), ad hoc cert generation, lab/test environments, or as the crypto library underneath other platforms — never recommended as a production issuance workflow on its own |
| **AWS Private CA** | Cloud-managed issuer | Fully managed by AWS, multi-AZ by default, no operational HA design needed by the customer | AWS-managed HSM backing (FIPS 140-2 Level 3) transparently; no direct HSM access/config exposed to customer | ACME support (since 2023), no native EST/SCEP/CMP, integrates tightly with ACM for auto-renewal of AWS-issued certs | AWS-centric organizations wanting to eliminate CA operational overhead, especially for internal/private certs used by AWS-native workloads |
| **Azure Key Vault + Managed HSM** | Cloud-managed issuer / key protection | Managed service, zone-redundant options; Managed HSM adds dedicated single-tenant HSM pools | Managed HSM = FIPS 140-2 Level 3, dedicated; standard Key Vault = shared multi-tenant HSM-backed | Cert issuance via integrated/partnered CAs (DigiCert, GlobalSign) or self-signed; ACME not native for private CA scenarios (evolving) | Azure-centric organizations, especially where key custody/FIPS boundary matters more than being a full-featured CA |
| **Google Certificate Authority Service (CAS)** | Cloud-managed issuer | Fully managed, regional/multi-regional pools, no customer-managed clustering | Google-managed HSM-backed (DevOps tier is software-only; Enterprise tier is HSM-backed) | No native ACME/EST/SCEP/CMP as of general availability posture; integrates via gRPC/REST API and client libraries | GCP-centric organizations; the DevOps tier is explicitly priced/positioned for high-volume short-lived cert issuance (service mesh, CI/CD) |
| **DigiCert** | Public CA (+ managed PKI platform) | Vendor-operated, globally distributed, contractual SLA | Vendor-managed HSM infrastructure; DigiCert also sells "PKI Platform" / ONE for private hierarchies with dedicated HSM options | ACME (DigiCert supports ACME for automation), EST/SCEP via their managed PKI offerings for enterprise clients | Enterprises needing public-trust certs (Web PKI), EV/OV, plus enterprises wanting a managed private PKI without running EJBCA/ADCS themselves |
| **Entrust** | Public CA (+ managed PKI, HSM vendor) | Vendor-operated for public CA; Entrust also sells nShield HSMs used *underneath* other platforms | Entrust is itself a major HSM vendor — often the HSM behind ADCS/EJBCA deployments, not just a CA | Public CA issuance protocols (ACME growing), managed PKI supports EST/SCEP for device certs | Enterprises with existing Entrust HSM investment, government/regulated clients wanting a long-established public CA plus device-identity programs |
| **Sectigo** | Public CA (+ certificate manager platform) | Vendor-operated, high-volume issuance infrastructure (one of the largest public CAs by volume) | Vendor-managed for public issuance; Sectigo Certificate Manager can front private CAs too | Strong ACME support, Sectigo Certificate Manager provides multi-CA visibility (competing at the edges with Venafi for SMB/mid-market) | Cost-sensitive enterprises and SMBs needing public certs at scale, or a lighter-weight certificate lifecycle management tool than Venafi |
| **Venafi (Control Plane for Machine Identity)** | Orchestration / management layer — **not an issuer** | Venafi's own control-plane HA is a vendor concern (SaaS or on-prem cluster); it does not add HA to the underlying CAs it manages | No HSM of its own — it may *orchestrate* HSM-backed keys held by the CAs/platforms it integrates with | Speaks to virtually every issuer's API (ADCS, EJBCA, AWS Private CA, DigiCert, Let's Encrypt, Google CAS) and exposes its own policy-driven issuance API; can front ACME to standardize how internal teams request certs regardless of backend CA | Large enterprises with **multiple existing CAs** (public + private + cloud) who need centralized visibility, policy enforcement, expiration alerting, and automated renewal across all of them — not a first PKI, a *second* layer over an already-fragmented one |

A pattern worth internalizing before you go further: **cloud-managed CAs remove the HA/HSM
operational question entirely** by making it the vendor's problem, at the cost of protocol
flexibility and multi-cloud portability. **Self-hosted internal CAs** trade that operational
burden for full control over protocol support, policy, and independence from any single cloud.
**Public CAs** solve a different problem altogether — you're not running infrastructure, you're
buying a trust relationship with browsers/OS trust stores that no private CA can replicate.
**Venafi (and its lighter-weight competitors)** solve none of the above — they solve the
*meta*-problem of having ended up with several of the above at once, which is the normal end
state for any organization more than a few years old.

The high-level decision flow that Step 1–3 of section 6.7 formalizes later can be sketched now, as
an orientation before the deep-dives:

```text
                        +-----------------------------+
                        | New issuer or better         |
                        | visibility over existing CAs?|
                        +---------------+---------------+
                                        |
              existing CAs             |             need a new CA
        +------------------------------+------------------------------+
        |                                                             |
        v                                                             v
+---------------------+                              +-----------------------------+
| Venafi / lighter     |                              | Public-facing certs?         |
| orchestration layer   |                              +---------------+---------------+
+---------------------+                                              |
                                              yes                     | no
                                    +--------------------------+      v
                                    | Public CA (DigiCert,     |  self-hosted vs cloud-managed
                                    | Entrust, Sectigo, etc.)   |  (see section 6.7 table)
                                    +--------------------------+
```

```mermaid
flowchart TD
    A[Need a certificate capability?] --> B{New issuer or better\nvisibility over existing CAs?}
    B -->|Already have CAs, need visibility| C[Venafi / lighter orchestration layer]
    B -->|Need a new CA| D{Public-facing certs?}
    D -->|Yes| E[Public CA: DigiCert / Entrust / Sectigo]
    D -->|No, internal only| F{Priority: simplicity or control?}
    F -->|Operational simplicity| G[Cloud-managed CA: AWS Private CA / Azure / Google CAS]
    F -->|Control, protocol breadth, independence| H[Self-hosted CA: ADCS / EJBCA / Vault / step-ca]
```

---

## 6.3 Internal / Self-Hosted CAs

> **In Plain English:** Self-hosted CAs are the "build an in-house print shop" option — you buy the
> press, hire the operator, and own every part of the process, which is more work but means nobody
> outside your walls controls your printing capacity or sees your job queue. The rest of this
> section is really just five different print-shop models, from "runs on the same floor as HR" (ADCS)
> to "distributed print collective built for regulators" (EJBCA) to "print-on-demand kiosk" (step-ca).

### 6.3.1 Microsoft Active Directory Certificate Services (ADCS)

> **In Plain English:** ADCS is the DMV branch office that's physically inside your company's own
> building and already has your employee ID on file — because it's bolted onto Active Directory,
> issuing a cert to a domain-joined laptop is as automatic as a badge printer recognizing your
> employee number. The catch is the same as a single physical DMV branch: it's built to run as one
> authoritative office, not fifty branches processing requests simultaneously, and it doesn't know
> how to talk to the newer "self-service kiosk" protocols (ACME) that didn't exist when it was designed.

**What it is**: a Windows Server role that turns a domain controller-adjacent server into a CA,
deeply integrated with Active Directory for identity, Group Policy for auto-enrollment, and
Certificate Templates for policy.

**Architecture model**: a typical enterprise ADCS deployment is a two- or three-tier hierarchy —
an offline root CA (often air-gapped, powered on only for signing intermediate certs and CRLs,
covered in depth in Chapter 11's key-ceremony material), one or more online issuing (subordinate)
CAs joined to the domain, and NDES (Network Device Enrollment Service) if SCEP is needed for
non-domain devices. The issuing CA is a **single logical instance** per CA name — you don't get
active/active issuance the way EJBCA offers. What you *can* cluster is the surrounding
infrastructure: CRL Distribution Points and AIA endpoints can be published to multiple web servers
behind a load balancer, and Failover Clustering can provide active/passive failover for the CA
service itself, but this requires deliberate design (shared storage for the CA database, careful
handling of the CA private key across nodes) — it is not turnkey the way a cloud-managed CA is.

```text
        [ Offline Root CA ]  (air-gapped, powered on rarely — Chapter 11)
                |
                | signs
                v
        [ Issuing (Subordinate) CA ]---joined to---[ Active Directory ]
           |         |        |                          |
           |         |        |                    Group Policy / Templates
    [CRL/AIA on   [NDES:     [Direct issuance
     web servers   SCEP for   to domain-joined
     behind LB]    devices]   machines/users]
```

```mermaid
flowchart TD
    Root[Offline Root CA<br/>air-gapped] -->|signs cert| Sub[Issuing / Subordinate CA]
    Sub <--> AD[Active Directory]
    AD -->|Group Policy auto-enrollment| Client[Domain-joined machine/user]
    Sub -->|publishes| CRL[CRL / AIA web endpoints behind LB]
    Sub --> NDES[NDES role]
    NDES -->|SCEP| Device[Non-domain / mobile device]
    Client -->|requests cert via template| Sub
```

**HSM integration**: ADCS uses Microsoft's CNG (Cryptography API: Next Generation) key storage
providers, and every major HSM vendor (Thales Luna, Entrust nShield, AWS CloudHSM, Azure Dedicated
HSM) ships a CNG provider so the CA private key never exists unencrypted outside the HSM boundary.
This is table stakes for any production ADCS deployment above lab scale — a software-protected CA
key in ADCS is an audit finding waiting to happen.

**Protocol support**: native SCEP through the separate NDES role (commonly used for network device
and mobile-device enrollment via Intune/MDM), limited native support for other enrollment
protocols, and **no native ACME or EST** — organizations wanting ACME in front of ADCS typically
bolt on a third-party ACME-to-ADCS bridge or route ACME-speaking clients through Vault/step-ca
configured to use ADCS as a backend, or increasingly, layer Venafi in front to normalize the
interface. This protocol gap is the single most common reason organizations outgrow ADCS as
automation requirements increase (Chapter 4's rotation/automation material and Chapter 8's
cloud-native issuance both assume protocol flexibility ADCS doesn't natively provide).

**Where it fits best**: organizations that are already deeply invested in Active Directory,
Group Policy, and Windows endpoint management, where the dominant issuance use case is
**domain-joined machine and user certificates** (smart card logon, 802.1X, IPsec, internal web
servers) via auto-enrollment — a workflow ADCS does better than almost anything else because it's
literally built into the domain join process. It is a weaker fit the moment an organization needs
heavy Linux/container workload issuance, ACME-native automation, or multi-tenant CA hierarchies
with strict segregation — those pressures push toward EJBCA or Vault.

### 6.3.2 EJBCA (Enterprise Java Beans Certificate Authority)

> **In Plain English:** If ADCS is one DMV branch, EJBCA is a nationwide chain of DMV offices built
> from day one to share a single database, run active/active, and speak every form format a
> customer might bring in — a driver's license request, a passport renewal, a commercial permit —
> because it was designed for a country's worth of regulators, not one company's IT department.
> That breadth is exactly why banks and telecoms gravitate to it: they need the "handles every
> government form" office, not the "fast for one specific form" office.

**What it is**: an open-source (with a commercial Enterprise edition from Keyfactor) CA platform
built on Java/JEE, designed from the ground up to be protocol-agnostic, multi-tenant, and highly
customizable at the CP/CPS (Certificate Policy / Certification Practice Statement) level — the
level of granularity regulated industries actually need.

**Architecture model**: EJBCA is built for true horizontal scaling and active/active clustering.
Multiple EJBCA nodes can share a backing database (commonly with Galera clustering for MySQL/MariaDB,
or Oracle RAC in larger deployments) and process issuance requests concurrently, which is a
structural advantage over ADCS's single-instance-per-CA model when issuance volume or availability
requirements are high. EJBCA also supports genuinely independent multi-CA hierarchies within a
single platform instance — useful for organizations running separate PKI hierarchies per business
line or per regulatory jurisdiction without standing up entirely separate infrastructure per
hierarchy.

**HSM integration**: EJBCA's PKCS#11 integration is first-class and vendor-neutral — it's
routinely deployed with Thales Luna, Entrust nShield, Utimaco, and AWS CloudHSM, and EJBCA
Enterprise ships certified integration guidance for the major vendors. This matters for regulated
issuers because auditors will ask for evidence the CA key ceremony and ongoing key protection meet
FIPS 140-2/3 Level 3 (or Common Criteria) requirements, and EJBCA's HSM story is built to produce
that evidence cleanly.

**Protocol support**: this is EJBCA's standout differentiator — **native SCEP, EST, CMP, and ACME
support**, all in the same platform, configurable per CA and per end entity profile. Very few
platforms on this list support all four; EJBCA's breadth here is a direct consequence of it having
been built for telecom and government use cases (CMP in particular is heavily used in telecom and
by European government PKI) long before ACME existed, and it kept adding protocols rather than
replacing them.

**Where it fits best**: regulated financial institutions, telecom operators, government PKI, and
any organization needing (a) demonstrable CP/CPS-level control for audits, (b) multiple protocol
support in one platform rather than bolt-ons, (c) true HA/scale beyond what ADCS offers, and (d)
long-term vendor independence — EJBCA's open-source core means an organization is never fully
locked into a single vendor's roadmap, which is itself a risk-management consideration boards ask
about for critical infrastructure. This is explored directly in the interview section below
("EJBCA vs ADCS for a regulated financial institution").

A minimal example of what "protocol-agnostic REST enrollment" looks like in practice — a Java
client submitting a CSR to EJBCA's REST API for an end-entity certificate:

```java
// Enroll a CSR against EJBCA's REST Certificate Management API (EJBCA 7.4+)
HttpClient client = HttpClient.newHttpClient();
String body = """
    {"certificate_request": "%s", "certificate_profile_name": "ENDUSER",
     "end_entity_profile_name": "EMPTY", "certificate_authority_name": "ManagementCA"}
    """.formatted(pemCsr.replace("\n", "\\n"));

HttpRequest req = HttpRequest.newBuilder()
    .uri(URI.create("https://ejbca.example.com/ejbca/ejbca-rest-api/v1/certificate/pkcs10enroll"))
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString(body))
    .build();

HttpResponse<String> resp = client.send(req, HttpResponse.BodyHandlers.ofString());
System.out.println(resp.body()); // contains the base64 DER certificate on success
```

### 6.3.3 HashiCorp Vault PKI Secrets Engine

> **In Plain English:** Vault PKI is less like a DMV and more like a subscription rideshare pass —
> instead of owning a car (a long-lived certificate as an asset you maintain), you request a ride
> whenever you need one and it expires the moment the trip is over. That works beautifully when
> every "trip" is short (a container living for hours), and it changes the entire risk conversation:
> you worry less about someone stealing your car and more about making sure the ride-request API
> itself is well-guarded.

**What it is**: not a standalone CA product — it's a *secrets engine* inside HashiCorp Vault, a
general-purpose secrets management platform. This framing matters: Vault PKI inherits Vault's
philosophy of **short-lived, dynamically generated credentials issued via API**, rather than the
"long-lived cert managed as an asset" mental model that ADCS/EJBCA/public CAs default to.

**Architecture model**: Vault PKI's HA story is Vault's HA story — a Vault cluster using Raft
integrated storage (or Consul in older deployments) with automatic leader election. The PKI engine
itself is stateless request-processing on top of that; the interesting design decision is usually
a **root CA mounted in one Vault (often air-gapped or rarely-online) that signs an intermediate CA
mounted in the Vault cluster actually serving traffic** — mirroring classic root/intermediate
separation but implemented as two Vault PKI mounts rather than two physical servers.

```text
  [Air-gapped/rarely-online Vault]          [Vault cluster serving traffic]
       (root CA mount)          --signs-->      (intermediate CA mount)
                                                        |
                                                        | API request (or ACME)
                                                        v
                                              [App / service / cert-manager]
```

```mermaid
sequenceDiagram
    participant Client as App / cert-manager
    participant Vault as Vault Cluster (intermediate CA mount)
    participant Root as Air-gapped Vault (root CA mount)

    Root->>Vault: (one-time) sign intermediate CSR
    Client->>Vault: POST /v1/pki/issue/my-role {common_name}
    Vault->>Vault: validate role policy, generate keypair
    Vault-->>Client: certificate + private_key + ca_chain (short TTL)
    Note over Client,Vault: Certificate expires in hours; client re-requests before TTL ends
```

Calling the PKI secrets engine directly is a single authenticated HTTP call — here's the shape of
it from Go:

```go
// Request a short-lived leaf cert from Vault's PKI secrets engine
req, _ := http.NewRequest("POST",
    "https://vault.example.com:8200/v1/pki/issue/service-role",
    strings.NewReader(`{"common_name":"svc.internal.example.com","ttl":"1h"}`))
req.Header.Set("X-Vault-Token", os.Getenv("VAULT_TOKEN"))

resp, err := http.DefaultClient.Do(req)
if err != nil {
    log.Fatalf("vault request failed: %v", err)
}
defer resp.Body.Close()

var result struct {
    Data struct {
        Certificate string `json:"certificate"`
        PrivateKey  string `json:"private_key"`
    } `json:"data"`
}
json.NewDecoder(resp.Body).Decode(&result)
```

**HSM integration**: for Vault Enterprise, HSM/KMS-backed auto-unseal protects the Vault storage
encryption key, and for the highest-assurance deployments the intermediate (or root) CA key itself
can be generated and held inside a PKCS#11 HSM via Vault's HSM support — but a large fraction of
real Vault PKI deployments run with software-protected intermediate keys because the primary
mitigation is **short certificate lifetime**, not hardware key protection: if a leaf cert only
lives for hours, the operational cost/benefit of HSM-backing every layer shifts compared to a
traditional CA issuing multi-year certs.

**Protocol support**: native ACME support landed in Vault 1.14+, which was a significant shift —
it lets any ACME-speaking client (certbot, cert-manager, browsers via short-lived cert plugins)
request certs from Vault without custom API integration. EST, SCEP, and CMP are not natively
supported; organizations needing those alongside Vault typically pair Vault with a
protocol-translating layer or use it purely for the API-driven / ACME-driven issuance paths and
keep a separate ADCS/EJBCA instance for legacy protocol needs.

**Where it fits best**: cloud-native, Kubernetes-heavy, CI/CD-driven organizations already using
Vault for secrets management, where certificates are treated as another dynamically-issued secret
with short TTL rather than a long-lived asset requiring a manual renewal calendar. This is the
default recommendation for the "Cloud Native" enterprise scenario introduced in Chapter 1.8 and
expanded in Chapter 8.

### 6.3.4 step-ca (Smallstep)

> **In Plain English:** step-ca is the vending machine version of a CA — you don't fill out a form
> or talk to a clerk, you insert the right token (a domain challenge, an OIDC identity, a device
> secret) and a certificate drops out within seconds, running from a single binary the way a vending
> machine runs from a single box. It's deliberately the opposite of EJBCA's "nationwide regulatory
> office" model: minimal ceremony, maximum speed, for teams that just need certs dispensed reliably.

**What it is**: a CA built specifically around ACME from day one (rather than having ACME bolted
on later), positioned by its maintainers explicitly as "the CA you can run yourself instead of
depending on Let's Encrypt or a cloud CA, with the same automation ergonomics."

**Architecture model**: the open-source version runs as a single binary/process with a local
database (BadgerDB or a supported SQL backend); Smallstep's commercial offering adds multi-node
clustering, centralized policy management, and device management features. It's meaningfully
lighter-weight to stand up than EJBCA or a full ADCS hierarchy — this is a deliberate design choice
aimed at teams that want a production-capable CA running in minutes, not days.

**HSM integration**: supports PKCS#11, with YubiHSM2 being a particularly common pairing given
Smallstep's own tooling ecosystem, and cloud KMS/HSM options (AWS KMS, Google Cloud KMS) can back
the root key as well.

**Protocol support**: ACME is the primary, best-supported protocol (step-ca is one of the
reference self-hosted ACME implementations used in testing and teaching ACME itself), with
additional support for SCEP (useful for device/MDM enrollment) and a distinctive feature — OIDC
and JWK-based provisioners that let step-ca issue certs based on an existing identity token (e.g.,
a Kubernetes service account token, a Google/Okta OIDC identity) rather than only a CSR, which
blurs the line toward workload-identity issuance covered fully in Chapter 8.

**Where it fits best**: startups and platform teams that want ACME-native internal PKI without
taking on Vault's broader operational surface area (Vault is a large product if all you need is a
CA), and any team building service-to-service mTLS where "curl a step-ca endpoint and get a cert
in one command" is the actual requirement, not a stretch goal. The hands-on exercise later in this
chapter uses step-ca specifically because it is the fastest platform on this list to get a working
ACME issuance flow running locally.

A Go service requesting a cert from step-ca via its native (non-ACME) API, using a one-time token —
the pattern used by the hands-on exercise in section 6.9:

```go
// Request a cert from step-ca using a bootstrap one-time token (OTT)
client, err := ca.Bootstrap(caURL, fingerprint, http.DefaultClient)
if err != nil {
    log.Fatalf("bootstrap failed: %v", err)
}

req := api.NewSignRequest(ott, csr) // ott from `step ca token` / a provisioner
signResp, err := client.Sign(req)
if err != nil {
    log.Fatalf("sign failed: %v", err)
}
fmt.Println(signResp.ServerCert.Certificate) // issued leaf certificate
```

### 6.3.5 CFSSL and OpenSSL — Tooling, Not Platforms

> **In Plain English:** CFSSL and OpenSSL are the DIY hardware store of PKI — you can absolutely
> build a functioning gate, fence, and lock system from raw lumber and hinges, but the store doesn't
> install anything, patrol the perimeter, or keep a log of who came through. Choosing them means
> choosing to be your own general contractor, which is a perfectly good decision for a team of
> skilled builders and a bad one for a team that just wants a working fence by Friday.

**CFSSL** (Cloudflare's PKI/TLS toolkit) occupies an unusual middle position: it *can* run as a
JSON/REST API-driven signing service (`cfssl serve`), which technically makes it a CA, but it
ships with none of the operational scaffolding (clustering, RBAC, audit UI, policy engine) that
ADCS/EJBCA/Vault provide out of the box. Organizations that adopt CFSSL are almost always
engineering-heavy shops (Cloudflare's own internal use is the canonical example) who want a
minimal, embeddable, scriptable signing primitive and are willing to build HA, storage, and policy
enforcement themselves around it. It's a legitimate architectural choice, but choosing it is
choosing to build a platform, not buy one — an important distinction to surface in an interview if
asked to justify it.

**OpenSSL** is not a platform at all and should never be presented as one in an architecture
review — it's the cryptographic library/CLI that most of the platforms above use *underneath* for
the actual key generation and signing math. Its legitimate production role is (a) offline root CA
key ceremonies where you deliberately want a minimal, auditable, air-gapped toolchain rather than
a full server product (Chapter 11), (b) generating test/lab certificates, and (c) as the engine
inside custom tooling. Using raw OpenSSL commands as your organization's actual certificate
issuance workflow — a shell script that runs `openssl ca` against a flat-file database — is a
pattern that shows up surprisingly often in real audits and is almost always flagged, because it
has no access control model, no revocation automation, and no tamper-evident audit trail by
default.

---

## 6.4 Cloud-Managed CAs

> **In Plain English:** A cloud-managed CA is the equivalent of using a photocopy/print-shop chain
> like FedEx Office instead of buying your own printer — you walk in, request a print, and never
> think about toner, maintenance, or replacing the machine, but you also can't take "your" printer
> with you to a different city; you'd be using that chain's machine in that chain's shop, tied to
> their footprint. That's exactly the AWS Private CA / Azure / Google CAS trade-off: zero operational
> burden, but the hierarchy you build lives inside that one vendor's walls.

The defining trade-off across all three cloud-managed CAs below is the same: **you give up direct
control of the CA's HSM, HA design, and (mostly) protocol flexibility, in exchange for eliminating
essentially all of the operational burden** that makes ADCS/EJBCA/Vault projects take months to
stand up properly. This is the fastest path to "we have a working private CA" for a cloud-native
team, and the corresponding weakness is portability: a CA hierarchy built inside AWS Private CA
doesn't move to Azure without re-issuing everything from a new root, which is a real
architectural lock-in cost worth naming explicitly in any recommendation.

The shape of a cloud CA issuance is the same across all three vendors even though the API details
differ — a client (or ACM/ACME) calls the managed service, the vendor's HSM signs behind the scenes,
and the caller never touches key material:

```text
[Client / ACM / cert-manager] --issue request--> [Cloud CA API]
                                                        |
                                                        v
                                              [Vendor-managed HSM signs]
                                                        |
                                                        v
[Client / ACM / cert-manager] <--certificate----- [Cloud CA API]
```

```mermaid
sequenceDiagram
    participant App as Client / ACM / cert-manager
    participant API as Cloud CA API (AWS/Azure/GCP)
    participant HSM as Vendor-managed HSM (opaque to caller)

    App->>API: IssueCertificate(CSR, templateArn/policy)
    API->>HSM: sign with CA private key
    HSM-->>API: signed certificate
    API-->>App: GetCertificate() -> PEM chain
    Note over App,API: No customer-visible key ceremony or HSM config step
```

### 6.4.1 AWS Private CA

> **In Plain English:** AWS Private CA is the "hotel concierge arranges your car service" model —
> you never see the driver's license, insurance paperwork, or vehicle maintenance logs; you just ask
> for a ride and one shows up. That's fine for most guests, but a guest with a strict corporate
> travel-security policy might specifically need to audit the driver's credentials themselves,
> which the concierge model structurally can't provide — the same tension regulated industries feel
> about "trusting AWS's HSM attestation" versus needing direct custody evidence.

A fully managed private CA service, deeply integrated with AWS Certificate Manager (ACM) for
automatic certificate deployment and renewal onto AWS resources (ALBs, CloudFront, API Gateway).
It runs multi-AZ by default with no customer-facing HA configuration — AWS operates the redundancy.
The CA private key is protected by AWS's own HSM infrastructure (FIPS 140-2 Level 3 validated),
and customers have no direct HSM access or configuration surface — you're trusting AWS's
attestations, not auditing the HSM yourself, which is itself a discussion point for organizations
under regulatory regimes requiring direct control evidence over cryptographic material. AWS Private
CA added ACME support, letting cert-manager and other ACME clients request certs from it directly,
which materially improved its fit for Kubernetes/EKS workloads that previously needed custom
integration. It has no native EST/SCEP/CMP. Best fit: AWS-centric organizations wanting to
eliminate CA operational overhead for internal certs used by AWS-native workloads, particularly
where the existing security program is comfortable with AWS's shared-responsibility model for key
protection.

Issuing a certificate from AWS Private CA via the Java SDK is a two-call flow — request, then
retrieve once signing completes:

```java
AcmPcaClient pca = AcmPcaClient.create();

IssueCertificateResponse issued = pca.issueCertificate(IssueCertificateRequest.builder()
    .certificateAuthorityArn(caArn)
    .csr(SdkBytes.fromByteArray(csrPemBytes))
    .signingAlgorithm(SigningAlgorithm.SHA256WITHRSA)
    .validity(Validity.builder().value(90L).type(ValidityPeriodType.DAYS).build())
    .build());

// Poll/wait, then fetch the signed certificate + chain
GetCertificateResponse cert = pca.getCertificate(GetCertificateRequest.builder()
    .certificateAuthorityArn(caArn)
    .certificateArn(issued.certificateArn())
    .build());
System.out.println(cert.certificate());
```

### 6.4.2 Azure Key Vault + Managed HSM

> **In Plain English:** Azure's split is like the difference between a shared bank safe-deposit box
> (standard Key Vault — secure, but you share the vault room with other tenants) and a private
> vault built just for you inside the same bank (Managed HSM — dedicated, single-tenant, and
> priced accordingly). Most customers are fine with the shared safe-deposit box; only the ones who
> need to point to a dedicated vault during an audit pay for the private one.

Azure's model is slightly different in emphasis: Key Vault is primarily a **key and secrets
management** service that happens to support certificate lifecycle features (issuance via
integrated partner CAs like DigiCert/GlobalSign, or self-signed certs, plus automated renewal and
alerting), while **Managed HSM** is a dedicated, single-tenant FIPS 140-2 Level 3 HSM pool for
organizations that need a stronger custody boundary than the standard (shared, multi-tenant)
HSM-backed Key Vault tier provides. This split matters architecturally: an organization choosing
Azure for PKI needs to be explicit about whether the driving requirement is "manage cert lifecycle
conveniently" (standard Key Vault is fine) or "demonstrate dedicated, auditable HSM custody"
(Managed HSM, at meaningfully higher cost, is the correct tier). Azure's private-CA-as-a-service
story is less mature/native than AWS Private CA or Google CAS as of this writing — most private CA
use cases on Azure pair Key Vault/Managed HSM for key custody with a separately-run CA (EJBCA or
ADCS, often) rather than a pure "Azure-native private CA" product. Best fit: Azure-centric
organizations, especially where the key-custody/FIPS boundary is the primary compliance driver.

### 6.4.3 Google Certificate Authority Service (CAS)

> **In Plain English:** Google CAS's two tiers are "economy vs. business class" on the same
> airline — DevOps tier is economy: cheap, high-volume, perfectly safe for the trip, software-key
> protected; Enterprise tier is business class: HSM-backed, costs more, and is what you book when
> the cargo (a high-value financial transaction cert) genuinely justifies the extra assurance. The
> mistake is booking economy for cargo that needed business class, not that economy is bad.

Google's offering is explicitly tiered around the operational trade-off this whole section is
about: the **DevOps tier** is software-key-protected (not HSM-backed), lower cost, and positioned
for high-volume, short-lived certificate issuance (service mesh sidecars, CI/CD pipeline certs,
anything where volume matters more than individual-cert assurance level); the **Enterprise tier**
is HSM-backed and positioned for certs requiring a higher assurance level (longer-lived internal
certs, certs anchoring more sensitive trust decisions). This tiering is a useful teaching example
in interviews: it shows a cloud vendor explicitly pricing and architecting around the
"HSM-per-issuance is expensive; short-lived automated certs change the risk calculus" insight
already introduced with Vault PKI in 6.3.3. Google CAS is managed regionally/multi-regionally with
no customer HA configuration burden. Protocol support is API/client-library-first (gRPC/REST)
rather than ACME/EST/SCEP-native, so most integrations go through Google's client libraries or
Kubernetes-native tooling (e.g., cert-manager's Google CAS issuer) rather than a generic ACME
client. Best fit: GCP-centric organizations, particularly those running GKE/service mesh
architectures wanting cheap, high-volume, short-lived issuance via the DevOps tier.

---

## 6.5 Public CAs: DigiCert, Entrust, Sectigo

> **In Plain English:** A public CA isn't selling you a printing press — it's selling you
> membership in a passport-recognition treaty. Anyone can print a document that looks like a
> passport, but only documents from countries inside the treaty get waved through border control
> without a manual check. DigiCert, Entrust, and Sectigo are three different treaty-member
> passport offices; which one you pick is mostly about service and price, not about which passport
> gets you through the border faster, because the border checkpoint (the browser) treats all
> treaty members' passports identically.

Public CAs solve a fundamentally different problem than everything above: **they are not selling
you a CA to run — they are selling you membership in the Web PKI trust-store ecosystem**, which no
private CA can replicate no matter how well-run it is, because browser/OS trust stores only
include CAs that have passed the CA/Browser Forum's audited baseline requirements (WebTrust/ETSI
audits, CT log participation, incident-response obligations). This is the answer to "why can't we
just run our own CA for our public website" — you can, but no browser will trust it without every
visitor manually installing your root, which defeats the purpose of a public-facing certificate.

**DigiCert**: one of the largest public CAs by enterprise market share, particularly strong in
EV/OV certificate issuance and enterprise support relationships. Increasingly positions itself
beyond "just a public CA" via **DigiCert ONE**, a managed platform offering private PKI hierarchies
run on DigiCert's infrastructure (with dedicated HSM options) for organizations that want a
managed private CA without operating EJBCA/ADCS themselves — effectively competing at the edge with
both the cloud-managed CA category and, for lifecycle automation features, with Venafi/Sectigo
Certificate Manager. Supports ACME for automation and EST/SCEP through its managed PKI offerings.

**Entrust**: notable for being both a long-established public CA *and* a major HSM manufacturer
(nShield) — it's common to find Entrust hardware underneath a completely different vendor's CA
software (an ADCS or EJBCA deployment protected by an Entrust nShield HSM has nothing to do with
Entrust's public CA business). This dual identity is worth knowing so you don't conflate "we use
Entrust HSMs" with "we use Entrust as our public CA" — they're independent purchasing decisions.
Entrust's managed PKI services support EST/SCEP for device-identity programs, historically strong
in government and regulated-industry client bases.

**Sectigo**: one of the highest-volume public CAs, historically positioned as more cost-competitive
than DigiCert/Entrust for SMB and mid-market issuance, with strong native ACME support. Sectigo
Certificate Manager is a certificate lifecycle management product that provides multi-CA discovery
and automation — a lighter-weight, lower-cost alternative to Venafi for organizations whose
multi-CA management needs don't require Venafi's full enterprise feature set (deep policy
enforcement, extensive integration ecosystem, machine identity risk analytics).

**The common thread**: choosing among public CAs is rarely a deep technical architecture decision
— the certificates issued are all constrained by the same CA/Browser Forum baseline requirements
and are functionally interchangeable from a pure "will browsers trust this" standpoint. The real
differentiators are commercial (support SLAs, pricing at volume, existing vendor relationships),
automation tooling maturity (ACME support, API quality), and — increasingly — whether the vendor
also offers a credible adjacent managed-private-PKI or certificate-lifecycle-management product
that reduces the number of separate vendors an enterprise has to manage.

---

## 6.6 Orchestration Layer: Venafi

> **In Plain English:** Imagine a household that's slowly accumulated a landline contract, three
> streaming subscriptions, a gym membership, and a storage unit rental over several years, each
> signed up by a different family member, with no one person able to say what's currently active or
> when anything renews. Venafi is the household's subscription-tracking app — it doesn't provide the
> gym or the streaming service, it just discovers everything you're already paying for, flags what's
> about to lapse, and enforces a household rule like "nothing auto-renews without someone approving
> it first." It only becomes worth installing once you have more than one subscription to track.

Venafi is the platform most likely to be misunderstood in an interview, which is exactly why the
brief for this chapter calls it out explicitly. **Venafi is not a CA.** In the large majority of
deployments it does not hold a CA private key or perform the cryptographic signing operation that
defines what a CA is. What it does instead:

- **Discovery**: crawls the network, cloud environments, and integrates with load balancers, cloud
  provider APIs, and CAs themselves to build an inventory of every certificate in the
  organization — including certificates nobody remembers issuing, which in most enterprises is a
  surprisingly large and risky percentage of the total (this directly feeds Chapter 14's operations
  material on discovery and expiration monitoring).
- **Policy enforcement**: defines organization-wide rules about what certificates are allowed to be
  issued (key length, algorithm, validity period, allowed CAs per use case) and enforces them at
  request time, regardless of which underlying CA ultimately issues the cert.
- **Orchestration/automation**: automates renewal and installation of certificates across
  heterogeneous endpoints (F5 load balancers, IIS servers, Kubernetes clusters, cloud
  load balancers) by talking to each target's own API/protocol, removing the manual
  "someone has to remember to renew this and manually install it" failure mode that causes a large
  fraction of real-world outages (Chapter 12 covers several of these incident patterns in depth).
- **Multi-CA abstraction**: exposes a single request interface (including an ACME-compatible
  endpoint in some configurations) that internal teams use regardless of which backend CA actually
  issues the certificate — ADCS for one use case, AWS Private CA for another, DigiCert for
  public-facing certs — so application teams don't need to know or care which CA is behind the
  policy.

**Why an organization ends up needing this**: it's essentially never a day-one architecture
decision. It's what happens after a few years of organic growth produce ADCS from the Windows
team, AWS Private CA from a cloud migration, DigiCert from the original public-website
requirement, and a pile of certificates nobody has full visibility into — at which point the
actual risk isn't "which CA is best," it's "we don't know how many certificates we have, when they
expire, or whether they meet policy," and that's a *management* problem, not an *issuance*
problem. This exact scenario — "how does Venafi fit into an architecture that already has ADCS and
AWS Private CA" — is one of the required interview questions below, precisely because it's asked
constantly in real Staff/Principal interviews.

**Competing/adjacent products**: Sectigo Certificate Manager and, in narrower scope, cloud-native
tools like cert-manager (Kubernetes-focused, covered fully in Chapter 8) and some CSPM/discovery
tools now offer lighter-weight slices of what Venafi does. The decision between Venafi and a
lighter competitor is usually about scale and depth of policy/compliance requirements — Venafi is
priced and built for large enterprises with genuinely complex, heterogeneous CA landscapes and
strict compliance reporting needs; smaller organizations with 2-3 CAs and less regulatory pressure
often get adequate value from a lighter tool or even well-maintained internal tooling.

---

## 6.7 Decision Matrix / Trade-offs

> **In Plain English:** This section is the "should I rent or buy" flowchart, applied to
> certificate authorities instead of houses or cars. Renting (cloud-managed) gets you in fast with
> no maintenance; buying (self-hosted) costs more upfront and takes longer to close, but you own the
> asset outright and nobody can raise your rent or change the terms out from under you. Most
> grown organizations, like most people over a long enough time horizon, end up doing some of both.

Use this section directly in design reviews — it's meant to be reused, not just read once.

**Step 1 — What are you actually deciding?** Separate these three questions, because they're
frequently conflated:
1. Do we need a *new issuer*, or do we need better *management/visibility* over issuers we already
   have? (If the latter → Venafi/Sectigo Certificate Manager territory, not a new CA.)
2. Is this issuer for *public-facing* certs (→ public CA, full stop, no alternative) or
   *internal/private* certs (→ everything else in this chapter is in play)?
3. Is the dominant pressure *operational simplicity* (→ lean cloud-managed) or *control/protocol
   breadth/independence* (→ lean self-hosted)?

**Step 2 — Self-hosted vs cloud-managed, the real trade-off table:**

| Factor | Self-hosted (ADCS/EJBCA/Vault/step-ca) | Cloud-managed (AWS Private CA/Azure/Google CAS) |
|---|---|---|
| Time to production | Weeks to months (HA design, HSM procurement/integration, hierarchy design, DR planning) | Hours to days |
| Ongoing operational burden | Patching, HA maintenance, HSM lifecycle, upgrade planning, DR testing — all on you | Effectively zero — vendor's problem |
| Protocol flexibility | Full range available (EJBCA especially); can support legacy protocols (CMP, SCEP for old devices) | Limited, usually ACME-only or API-first; legacy protocol support weak or absent |
| Multi-cloud / portability | Fully portable — same CA regardless of where workloads run | Locked to that cloud; migrating means re-issuing from a new root |
| Direct HSM control/audit evidence | Full — you choose the HSM, control the key ceremony, produce your own audit evidence | Indirect — you rely on the vendor's compliance attestations (SOC2, FedRAMP, etc.) |
| Cost model | High upfront/capital + ongoing staff time; cost is mostly fixed regardless of volume | Usage-based, typically cheaper at low-to-moderate volume, cost scales with issuance volume |
| Best for | Regulated, multi-cloud, or protocol-diverse environments; organizations with existing PKI operations expertise | Single-cloud-native teams prioritizing velocity over control; teams without dedicated PKI operations staff |

**Step 3 — When multiple CAs are unavoidable (which is most real enterprises eventually):**
accept that heterogeneity is the normal end state, and plan for a management/orchestration layer
(Venafi or a lighter equivalent) from the point you have your *second* production CA, not after
you've lost track of your fifteenth. The mistake most organizations make is treating certificate
inventory/lifecycle management as a problem to solve reactively after an outage, rather than a
capability to build proactively alongside the second CA (Chapter 14 covers this operational
discipline in full).

**Step 4 — Regulatory profile is often the deciding factor, not technology preference:**
organizations under strict data-residency, key-custody-evidence, or long-audit-retention
requirements (banking, government, some healthcare) frequently cannot accept "trust the cloud
vendor's attestation" as sufficient for their highest-assurance CAs, even if it's perfectly fine
for lower-assurance internal service-mesh certs. It's entirely normal and often correct for a
single organization to run **both** a self-hosted EJBCA for high-assurance/regulated use cases and
a cloud-managed CA (or Vault) for high-volume, low-assurance internal service certs — treating
"which platform" as an org-wide single answer is itself an architectural mistake worth naming in
an interview.

The four steps above collapse into a single repeatable decision flow:

```text
Step1: New issuer or visibility layer? --> Step2: public or internal? --> Step3: plan orchestration
   at CA #2, not CA #15               --> Step4: regulatory profile may force BOTH self-hosted
                                            (high-assurance) AND cloud-managed (high-volume) at once
```

```mermaid
flowchart LR
    S1[Step 1: New issuer\nor visibility layer?] --> S2[Step 2: Public or\ninternal certs?]
    S2 --> S3[Step 3: Plan orchestration\nfrom CA #2, not #15]
    S3 --> S4{Step 4: Regulatory profile\nforces direct HSM custody?}
    S4 -->|Yes, for some workloads| Both[Run BOTH: self-hosted EJBCA\nfor high-assurance + cloud/Vault\nfor high-volume low-assurance]
    S4 -->|No| Pick[Pick self-hosted OR cloud-managed\nper section 6.7 Step 2 table]
```

---

## 6.8 Interview Questions

### Q1 (Junior/Senior boundary): "What's the difference between a public CA and an internal/private CA, and when would you use each?"

**What the interviewer is testing**: basic categorization before diving into product specifics —
can you place the platforms in this chapter into the right buckets at all.

**Model answer**: "A public CA — DigiCert, Entrust, Sectigo, Let's Encrypt — issues certificates
that chain up to a root already trusted by default in browser and OS trust stores, because that CA
has passed the CA/Browser Forum's baseline audit requirements. You need a public CA any time an
untrusted, general third party — a customer's browser, an unknown API consumer — needs to validate
your certificate without you first distributing a custom root to them. An internal or private CA
— ADCS, EJBCA, Vault PKI, a cloud-managed private CA — issues certificates for use *within* an
organization's own trust boundary, where you control which parties trust the CA because you
control the devices/services doing the validating. You'd never use a private CA for a public
e-commerce website because visitors' browsers won't trust it, and you'd rarely use a public CA for
purely internal service-to-service mTLS because you're paying public-CA prices and accepting
public-CA validity-period constraints for a use case where you could issue short-lived certs for
free from your own CA with tighter control over the whole lifecycle."

### Q2 (Senior): "When would you choose EJBCA over ADCS for a regulated financial institution?"

**What the interviewer is testing**: whether you understand the specific pressures regulated
industries put on a CA platform, beyond "EJBCA is open source."

**Model answer**: "I'd lean toward EJBCA over ADCS in a regulated financial institution when
three pressures show up together, which they usually do. First, protocol breadth — financial
institutions frequently need to support legacy device and partner integrations that speak CMP or
EST alongside modern ACME for cloud-native workloads, and EJBCA supports all of SCEP, EST, CMP, and
ACME natively in one platform, where ADCS would need third-party bolt-ons for several of those.
Second, true high-availability — EJBCA supports genuine active/active clustering with a shared
database, which matters when the CA is issuing certificates supporting payment authorization flows
where downtime has direct revenue and regulatory-reporting impact, versus ADCS's more constrained
active/passive model. Third, and often the deciding factor with auditors and regulators: EJBCA
gives you fine-grained, auditable control over Certificate Policy and Certification Practice
Statement enforcement at the platform level, and its open-source core means the institution isn't
fully dependent on a single vendor's roadmap for a piece of infrastructure examiners will ask about
during audits — that vendor-independence question comes up more often in banking PKI reviews than
people expect. Where I'd still choose ADCS even in a regulated shop is if the dominant use case is
genuinely just domain-joined Windows machine and user certificates via auto-enrollment for internal
smart-card logon and 802.1X — ADCS does that specific job extremely well and EJBCA doesn't have an
equivalent AD-integration story. It's common in practice to see both: ADCS for AD-integrated
internal certs, EJBCA for everything requiring broader protocol support or higher-assurance
external-facing issuance."

### Q3 (Staff): "How does Venafi fit into an architecture that already has ADCS and AWS Private CA?"

**What the interviewer is testing**: the exact category confusion this chapter warns about — do
you understand Venafi is not a competing CA, but a layer on top.

**Model answer**: "Venafi wouldn't replace either ADCS or AWS Private CA — it would sit above both
of them. In that architecture, ADCS is probably issuing AD-integrated internal certs and AWS
Private CA is issuing certs for AWS-native workloads, and the real problem that's emerged by having
two CAs is visibility and consistency: nobody has a single view of every certificate across both
environments, renewal is handled differently in each, and policy — key length, algorithm,
allowed validity periods — isn't necessarily enforced the same way in both places. Venafi's job
would be to discover and inventory certificates issued by both ADCS and AWS Private CA, enforce a
single organization-wide policy regardless of which CA actually signs a given cert, and automate
renewal and redeployment across both — for example, automatically renewing a cert nearing
expiration and pushing it to the load balancer or server that needs it, without a human tracking
expiration dates in a spreadsheet, which is still how a surprising number of organizations manage
this before adopting a tool like Venafi. It can also expose a single, standardized request
interface — potentially even ACME-compatible — so application teams request certificates through
one consistent workflow, and Venafi routes the actual issuance to whichever backend CA policy
dictates for that use case, without the requesting team needing to know or care whether it lands on
ADCS or AWS Private CA. The key thing I'd make explicit in a design review: introducing Venafi
doesn't reduce the number of CAs, and it isn't meant to — it reduces the operational and compliance
risk of *already having* more than one, which is normal for an organization of any real size and
age."

### Q4 (Senior/Staff): "What's the operational cost difference between a cloud-managed CA and a self-hosted one?"

**What the interviewer is testing**: whether you can go beyond "cloud is cheaper" and reason about
where the cost actually shows up.

**Model answer**: "The sticker price comparison is misleading if you stop there, so I'd break it
into three buckets. First, time-to-production: a cloud-managed CA like AWS Private CA or Google CAS
can be issuing certificates within hours, because the vendor has already solved HA, HSM
integration, and redundancy — whereas a self-hosted EJBCA or ADCS deployment realistically takes
weeks to months once you account for hierarchy design, HSM procurement and integration, HA
architecture, and disaster-recovery planning, and that time has a real dollar cost in engineering
hours regardless of licensing. Second, ongoing operational load: a self-hosted CA needs patching,
HSM firmware/lifecycle management, capacity planning, and periodic DR testing indefinitely, which
means either dedicated PKI operations staff or a meaningful slice of an existing team's time —
cloud-managed CAs eliminate essentially all of that because it's the vendor's infrastructure.
Third, and this is the part people miss, the cost curves cross at different points depending on
volume and requirements: cloud-managed CAs are usage-priced, so they're very cheap at low-to-moderate
issuance volume, but at very high volume the usage-based pricing can exceed what a well-utilized
self-hosted platform would cost, and if you have a genuine regulatory requirement for direct HSM
control and audit evidence — not just an attestation from the cloud vendor — self-hosted isn't
optional at any price point, it's a compliance requirement. So the honest answer is: cloud-managed
is almost always operationally cheaper in staff time and time-to-value, self-hosted can be cheaper
at true scale or is simply mandatory under certain regulatory postures, and the deciding factor is
rarely a pure cost comparison — it's whether the organization can accept an indirect, vendor-attested
compliance story for its highest-assurance certificates."

### Q5 (Senior): "Why doesn't ADCS support ACME natively, and what does that mean architecturally for a team wanting to modernize?"

**What the interviewer is testing**: whether you understand the historical/design reason and can
propose a realistic migration path rather than just saying "switch to Vault."

**Model answer**: "ADCS predates ACME by roughly a decade and was designed around Active
Directory's own enrollment model — Certificate Templates, Group Policy auto-enrollment, and
manual/RA-mediated issuance — which assumes a domain-joined identity already exists and a human or
GPO drives the request. ACME assumes the opposite: an automated client proving control of a
resource (a domain, in the original Let's Encrypt use case) with no human in the loop and no prior
AD relationship required. Retrofitting that model onto ADCS isn't a small patch, it's a different
enrollment philosophy, which is why Microsoft never built it in natively and why the ecosystem
answer has been third-party ACME-to-ADCS bridges rather than a first-party feature. Architecturally,
for a team wanting to modernize, I wouldn't try to force ACME onto ADCS directly — I'd keep ADCS
for what it's still good at, AD-integrated domain machine/user certs, and stand up a
protocol-flexible platform like Vault PKI or step-ca specifically for the workloads that actually
need ACME-driven automation, typically Kubernetes/container workloads and CI/CD-issued short-lived
certs. If there's a hard requirement to unify visibility and policy across both, that's exactly the
scenario where a Venafi-style orchestration layer earns its cost, rather than trying to make ADCS
be something it fundamentally wasn't designed to be."

### Q6 (Staff): "A GCP-native team wants to use Google CAS's DevOps tier for all their certificates, including ones anchoring high-value internal financial transactions. What's your concern?"

**What the interviewer is testing**: understanding of the software-key vs HSM-backed tiering and
whether you'll blindly accept a convenient default without matching assurance level to risk.

**Model answer**: "My concern is that the DevOps tier is explicitly software-key-protected, not
HSM-backed — Google built and priced that tier specifically for high-volume, short-lived,
lower-assurance issuance like service mesh sidecar certs and CI/CD pipeline certs, where the
threat model accepts that the signing key isn't in dedicated hardware because the certs themselves
are short-lived and the blast radius of any single leaked cert is small. Certificates anchoring
high-value financial transactions are a different risk category — if that CA's signing key were
ever compromised, an attacker could mint certificates that get trusted for transaction
authorization, and 'the key was protected in software, not an HSM' is exactly the kind of finding
that fails a PCI DSS or SOX-adjacent audit and is genuinely a bigger operational risk. I'd recommend
splitting the use case: keep the DevOps tier for what it's designed for — high-volume, low-assurance
internal certs — and move anything anchoring financial transaction authorization to Google CAS's
Enterprise tier, which is HSM-backed, or if the compliance requirement demands direct key-custody
evidence beyond even what Google's Enterprise tier attests to, consider whether that specific,
narrow high-assurance use case actually needs a self-hosted EJBCA with a customer-controlled HSM
instead — it's fine for the bulk of the GCP-native team's workloads to stay on GCP-native tooling,
but the highest-assurance subset deserves a deliberate, separate decision rather than defaulting to
whatever the rest of the team is already using."

### Q7 (Principal): "You inherit an environment with ADCS, an unmanaged pile of DigiCert certs from three different teams, and no idea how many certificates exist in total. Where do you start?"

**What the interviewer is testing**: prioritization under ambiguity — will you jump to "buy
Venafi" without first establishing the actual scope of the problem, and can you sequence a
realistic remediation.

**Model answer**: "I wouldn't start by picking a new tool — I'd start by establishing ground truth,
because right now the actual risk is unknown, not necessarily unmanaged. Step one is discovery:
scan the network and cloud environments, pull every certificate ADCS has issued from its own
database, and inventory what's actually in use in DigiCert's account across all three teams — this
alone often surfaces the highest-risk finding, which is usually certificates nobody remembers
issuing that are close to or past expiration, or certs that don't meet current policy on key length
or algorithm. Step two is risk-ranking what's found: which certificates anchor customer-facing
services versus internal tooling, which are approaching expiration soon enough to cause an
imminent outage, and which violate whatever baseline policy the organization should have. Step
three, only after I understand the actual shape and scale of the problem, is deciding whether a
dedicated orchestration/discovery platform like Venafi (or a lighter tool if the scale doesn't
justify Venafi's cost) is justified — for a genuinely large, multi-team, multi-CA estate it usually
is, because manual spreadsheet tracking is exactly the failure mode that got us here. I'd frame the
whole thing to leadership as: 'we currently cannot answer how many certificates we have or which
ones will cause an outage next month, and that's the actual finding — the tool is the fix for that
finding, not a goal in itself.' Jumping straight to a procurement decision without the discovery
step risks buying the wrong tier of tool for the actual scale of the problem, or missing that the
real fix for one of the three teams is simply better internal process, not more tooling."

### Q8 (Principal): "Design the CA strategy for a company that's just completed an acquisition — the acquired company runs EJBCA, the parent runs ADCS, and both have active certificate estates serving production traffic."

**What the interviewer is testing**: whether you understand this is fundamentally a Chapter 7
(hybrid PKI) problem wearing a Chapter 6 (platform choice) costume, and whether you'll propose a
realistic, non-disruptive integration path rather than a rip-and-replace.

**Model answer**: "The instinct to standardize on one platform immediately is usually wrong here,
and I'd resist it in the first phase. Both EJBCA and ADCS have production traffic depending on
them right now — forcing an immediate migration to a single platform introduces outage risk for no
near-term security benefit, and the two platforms are actually a legitimate long-term coexistence:
EJBCA for the acquired company's likely more protocol-diverse or higher-assurance needs, ADCS for
whatever AD-integrated internal certs the parent company depends on. The real near-term work is
establishing **trust between the two environments** without breaking either — that's specifically a
hybrid PKI / cross-certification problem, which Chapter 7 covers in depth, but the shape of it here
is: do services in the parent company's environment need to validate certs issued by the acquired
company's EJBCA and vice versa, and if so, is that solved with cross-certification, a bridge CA
pattern, or simply distributing both root certs into both organizations' trust stores as an interim
measure. In parallel, I'd stand up exactly the kind of discovery/inventory work from the previous
answer across both estates, because post-acquisition is precisely when certificate visibility gaps
are worst — two independently-run PKI estates suddenly need to be understood as one risk surface.
Longer-term, whether to consolidate onto one platform is a real decision, but it's driven by
which platform's protocol support and operational model better fits the *combined* company's
actual workload mix, not by which company was the acquirer — and I'd make that a deliberate,
scheduled architecture decision months out, not something forced by the deal timeline."

---

## 6.9 Hands-on Exercise

**Goal**: stand up a self-hosted CA and issue a certificate via ACME, then reason through the
operational deltas against a cloud-managed CA flow, so the trade-offs in section 6.7 stop being
abstract.

**Part A — step-ca locally**

1. Install step CLI and step-ca (`step` and `step-ca` binaries — available via package manager or
   direct binary download on Linux/macOS/Windows).
2. Initialize a new CA: `step ca init` — this walks through naming the CA, choosing a DNS name for
   the CA server, and generating a root and intermediate key pair (software-protected by default
   for this exercise; note where a PKCS#11 HSM would slot in for a production deployment — this is
   the exact HSM-integration point discussed in section 6.3.4).
3. Start the CA: `step-ca $(step path)/config/ca.json` — this runs the CA as a local HTTPS service,
   with ACME enabled if you selected it during `init` (or enable it after the fact with
   `step ca provisioner add acme --type ACME`).
4. Issue a certificate via ACME using any standard ACME client (certbot, or step's own
   `step ca certificate` for a non-ACME comparison path) pointed at your local step-ca ACME
   directory URL, for a test domain/hostname you control locally (e.g., via `/etc/hosts` or a
   `.local` name).
5. Inspect the issued certificate (`step certificate inspect`) and note: validity period (step-ca
   defaults to short-lived, commonly 24 hours, versus a public CA's typical 90-day minimum under
   current CA/Browser Forum rules), the issuing chain, and the ACME challenge type actually used.

**Part B — AWS Private CA comparison**

1. In an AWS account, create a Private CA (root or subordinate) via the console or CLI
   (`aws acm-pca create-certificate-authority`), noting that key generation and HSM protection are
   entirely handled by AWS — there is no equivalent of step-ca's `init` key-ceremony step exposed
   to you.
2. Issue a certificate either through ACM's integration (if the cert is for an AWS-native resource)
   or directly via `acm-pca` APIs for a general-purpose certificate.
3. If your AWS Private CA has ACME enabled, request a cert the same way you did against step-ca,
   using the same ACME client, pointed at AWS's ACME directory endpoint instead.

**Part C — document the deltas** (this is the actual point of the exercise; write these down as
if presenting to a team):

- **Setup time and what you controlled vs. didn't**: with step-ca you generated and hold the root
  key material yourself (or would, in production, protect it with an HSM you choose); with AWS
  Private CA you never saw a private key at all — AWS's HSM infrastructure generated and holds it.
  Which is preferable depends entirely on whether your organization needs direct custody evidence
  (regulated) or is comfortable with a vendor attestation (most cloud-native teams).
- **Cost model observed**: step-ca cost you compute time to run the process, nothing per
  certificate; AWS Private CA billed you a monthly fee for the CA plus a per-certificate issuance
  fee — repeat this comparison mentally at your organization's actual expected issuance volume, not
  at lab-exercise volume, since the cost curves cross at different points (section 6.7, Step 2).
- **Protocol and automation flexibility**: both supported ACME in this exercise, but note that
  step-ca also supports SCEP and OIDC-based provisioners out of the box if you experiment further,
  while AWS Private CA's protocol surface is narrower by design.
- **Portability**: the step-ca root you created is yours — if you moved workloads to Azure or GCP
  tomorrow, the same CA keeps issuing certs unchanged. The AWS Private CA hierarchy is tied to that
  AWS account/region; moving clouds means standing up a new root and re-issuing everything, which
  is the lock-in cost named in section 6.7.
- **What you'd tell a Staff-level design review**: which of these two flows you'd actually pick for
  (a) a startup's internal service mesh, (b) a bank's payment-authorization signing certs, and (c)
  a multi-cloud enterprise wanting one consistent internal CA regardless of underlying cloud — and
  be ready to justify each answer using the decision matrix in section 6.7, not just preference.

---

## 6.10 Summary

- Separate three categories before comparing products: **issuers** (ADCS, EJBCA, Vault, step-ca,
  cloud CAs, public CAs), **tooling** (OpenSSL, and partially CFSSL), and the **orchestration
  layer** (Venafi, and lighter competitors) — comparing across categories is a category error.
- ADCS wins on AD-integrated, Windows-native issuance via auto-enrollment; it structurally lacks
  ACME/EST-native support and true active/active clustering, which is why protocol-diverse or
  high-automation shops outgrow it.
- EJBCA is the broadest-protocol, most horizontally scalable, most CP/CPS-customizable self-hosted
  CA — the default recommendation for regulated, multi-protocol, or vendor-independence-sensitive
  environments.
- Vault PKI and step-ca represent the cloud-native, short-lived-cert, API/ACME-first philosophy —
  they trade some HSM-per-cert assurance for automation velocity, a deliberate and often correct
  trade-off when certificate lifetimes are hours, not years.
- Cloud-managed CAs (AWS Private CA, Azure Key Vault/Managed HSM, Google CAS) eliminate almost all
  operational burden at the cost of protocol flexibility, portability, and direct HSM custody
  evidence — the right default for single-cloud teams prioritizing velocity.
- Public CAs (DigiCert, Entrust, Sectigo) sell trust-store membership, not infrastructure — the
  decision among them is mostly commercial, not technical, since baseline certificate properties
  are standardized by the CA/Browser Forum.
- Venafi is not a CA — it discovers, enforces policy on, and automates renewal across certificates
  issued by other CAs. It becomes necessary once an organization has more than one production CA,
  which is the normal state for any enterprise past a certain size and age, not an exceptional one.
- No platform in this chapter is universally correct — the actual skill being interviewed for is
  matching regulatory profile, cloud strategy, protocol requirements, and organizational scale to
  the right platform (or, realistically, the right *combination* of platforms).
- Heterogeneous, multi-CA reality is the norm, not a failure state — plan for discovery and
  orchestration proactively rather than reactively.

**Next**: [Chapter 7 — Hybrid PKI Architectures, Roots, Cross-Certification, M&A](../part05-hybrid-pki/07-hybrid-pki.md)
picks up exactly where the acquisition scenario in Q8 above leaves off — what happens when two or
more of the platforms in this chapter need to establish mutual trust across organizational
boundaries, root hierarchies collide, and no single platform choice can paper over the need for
bridge CAs, cross-certification, and careful root-of-trust design.
