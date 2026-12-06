# Enterprise PKI platforms

## Why it matters
"Which CA product do we use?" is usually the wrong first question. Platforms fall into different categories, and enterprises past a certain size end up running several. A design review needs you to separate issuers from tooling from orchestration, match a platform to regulatory and operational constraints, and plan for heterogeneity from the second CA onward.

## Core ideas
Three categories, which must not be compared on the same axes:
1. **Issuers (CAs).** Hold a CA private key and sign certificates: ADCS, EJBCA, HashiCorp Vault PKI, step-ca, AWS Private CA, Azure Key Vault (with partner CAs), Google CA Service, and public CAs (DigiCert, Sectigo, and so on).
2. **Tooling.** OpenSSL (no daemon, no database, no HA, no audit log) and CFSSL (an API-driven signing primitive that you wrap).
3. **Orchestration.** Venafi-style control planes discover, inventory, enforce policy on and automate renewal for certificates issued by other CAs. They are not CAs.

Also: **public vs private CA** (public CAs sell membership in browser and OS trust stores; private CAs sell control), and **self-hosted vs cloud-managed** (control and portability vs operational simplicity).

## How it works
Condensed platform comparison (per source; HA and protocol claims are product-version dependent, so verify before relying on them):

| Platform | Category | HA | Protocols | Fits when |
|---|---|---|---|---|
| Microsoft ADCS | Self-hosted | CA service is effectively single logical instance; failover clustering with shared storage; CRL/AIA web endpoints load-balanced | AD auto-enrollment, SCEP via NDES; no native ACME or EST | Windows and Active Directory shops issuing machine and user certificates |
| EJBCA | Self-hosted (open-source or Enterprise) | Active/active, database-backed | SCEP, EST, CMP, ACME | Regulated, multi-protocol, vendor-independent environments |
| Vault PKI | Self-hosted, cloud-native | Inherits Vault cluster HA (Raft) | API; ACME since Vault 1.14 | Short-lived, API-driven certificates; Kubernetes and CI/CD |
| step-ca | Self-hosted, cloud-native | OSS single node; clustering in Enterprise | ACME-native, SCEP, OIDC provisioners | Startups and DevOps teams wanting a simple private ACME CA |
| CFSSL / OpenSSL | Tooling | None built in | None native | Engineering-heavy teams; root key ceremonies; lab use |
| AWS Private CA | Cloud-managed | Multi-AZ, managed | API; integration with ACM; ACME per source | AWS-centric workloads without PKI staff |
| Azure Key Vault + Managed HSM | Cloud-managed / key protection | Managed, zone-redundant options | Issuance via integrated partner CAs | Azure-centric teams needing HSM-backed keys |
| Google CAS | Cloud-managed | Managed, regional pools | API (gRPC/REST) | GCP-native teams; tier choice matters |
| Public CAs | Public | Vendor-run | ACME and vendor APIs | Anything browsers must trust |
| Venafi and peers | Orchestration | Vendor control plane | Integrates with many CAs | Two or more production CAs, many teams |

Decision flow from the source:

```mermaid
flowchart TD
    A["Need a certificate capability"] --> B{"New issuer or visibility over existing CAs?"}
    B -->|visibility| C["Orchestration layer"]
    B -->|new CA| D{"Public-facing certificates?"}
    D -->|yes| E["Public CA"]
    D -->|no| F{"Simplicity or control?"}
    F -->|simplicity| G["Cloud-managed CA"]
    F -->|control or protocol breadth| H["Self-hosted: ADCS, EJBCA, Vault, step-ca"]
```

Self-hosted vs cloud-managed trade-offs:

| Factor | Self-hosted | Cloud-managed |
|---|---|---|
| Time to production | Weeks to months (HA, HSM, hierarchy, DR) | Hours to days |
| Operations | Patching, HA, HSM lifecycle, DR drills on you | Vendor |
| Protocol flexibility | Broad (EJBCA widest) | Narrow, usually API or ACME |
| Portability | High | Locked to the cloud; migration means a new root |
| HSM custody evidence | Direct | Vendor attestations |
| Cost | Fixed, staff-heavy | Usage-based |

Four-step reasoning: (1) new issuer or better visibility; (2) public or internal; (3) plan orchestration at CA number two, not number fifteen; (4) regulation often forces both: self-hosted for high-assurance CAs and cloud or Vault for high-volume low-assurance service certificates.

Notable specifics:
- **ADCS** is a hierarchy of offline root, online enterprise issuing CA(s), NDES for SCEP, and AD-published CRL/AIA. Keys should live in an HSM via a CNG key storage provider. The absence of ACME and active/active issuance pushes automation-heavy shops to EJBCA, Vault or an ACME front end.
- **Vault PKI** commonly keeps the root in a rarely online mount and issues from an intermediate mount in the serving cluster. Many deployments use software-protected intermediate keys and rely on very short TTLs.
- **Public CAs** sell a trust relationship, not infrastructure; the certificates themselves are all constrained by the CA/Browser Forum baseline requirements.

> **Note (source conflict):** the source says public CAs are interchangeable because browsers "treat all treaty members identically". Trust-store membership can be withdrawn: Chrome and Mozilla restricted trust in Entrust's public TLS issuance from late 2024, and Entrust's public certificate business was subsequently sold to Sectigo [added background; verify details]. Treat CA selection as a risk decision, keep issuance automated so you can switch CAs quickly, and keep a second CA ready. Also, the source's Venafi product name is dated: Venafi was acquired by CyberArk in 2024, and vendor ownership of HashiCorp and CyberArk has also changed recently [added background]. The category lessons stand.

> **Note (source conflict):** cloud-HSM FIPS levels cited as "140-2 Level 3" may now be FIPS 140-3 validations depending on provider and date. Check the provider's current validation certificate rather than a book.

## Example
Issue a short-lived certificate from a Vault PKI role (HTTP API; the token is supplied via environment, never hard-coded):

```bash
curl -s --header "X-Vault-Token: $VAULT_TOKEN" --request POST \
  --data '{"common_name":"svc-a.internal.example","ttl":"24h"}' \
  "$VAULT_ADDR/v1/pki_int/issue/internal-services" | jq -r '.data.certificate'
```

Request a certificate from any ACME-capable private CA (step-ca, Vault with ACME enabled) using certbot:

```bash
certbot certonly --standalone -d svc-a.internal.example \
  --server https://ca.internal.example/acme/acme/directory
```

## Pitfalls and misconceptions
- Calling Venafi "a CA". It orchestrates other CAs.
- Treating OpenSSL or CFSSL as a production CA platform. They lack HA, audit trail and policy engines unless you build them.
- Single-platform answers. Banks often run EJBCA for high assurance and Vault or a cloud CA for service certificates.
- Believing cloud-managed removes responsibility. You still own hierarchy design, templates, access control and monitoring; you lose direct HSM evidence and portability.
- Software-protected CA keys in production ADCS are an audit finding.
- Buying a new CA to fix a visibility problem.
- Confusing Entrust-the-HSM-vendor (nShield) with Entrust-the-CA. They are independent purchases.

## Interview questions
1. **Public vs private CA?** Public CAs give browser and OS trust and follow the CA/Browser Forum rules; use for internet-facing endpoints. Private CAs give control, custom profiles and cheaper high-volume issuance for internal use.
2. **EJBCA over ADCS for a regulated bank?** Active/active scale, native SCEP, EST, CMP and ACME, rich CP/CPS customisation, first-class HSM integration and vendor independence. ADCS is better when AD auto-enrollment dominates.
3. **How does Venafi fit with ADCS and AWS Private CA?** It sits above them for discovery, policy and renewal automation. It does not replace either issuer.
4. **Cloud-managed vs self-hosted operating cost?** Managed: low ops, usage cost, less control. Self-hosted: staff, HA, HSM and DR cost, full control. Volume and regulation decide.
5. **Inherit ADCS plus unmanaged public certificates and no inventory. Where to start?** Discovery first (network scans, CT logs, CA databases), then assign owners, then automate the highest-risk or most-expiring populations, and only then consider consolidating CAs.
6. **Post-acquisition: EJBCA vs ADCS.** Do not merge by decree. Inventory both, cross-certify narrowly for the immediate need, plan consolidation (see [07-hybrid-pki.md](07-hybrid-pki.md)).

## Additional material (EJBCA, step-ca, CFSSL, Azure, GCP, Venafi, Q5-Q8, lab; read in gap pass)
Product facts below are per source and age quickly; verify against current vendor documentation before relying on them.

### EJBCA (6.3.2)
Open-source core with a commercial Enterprise edition from Keyfactor; Java/JEE; designed to be protocol-agnostic, multi-tenant and configurable at CP/CPS granularity.
- **Scale model:** active/active nodes on a shared database (Galera for MySQL/MariaDB, or Oracle RAC per source) versus ADCS's one-instance-per-CA model. Several independent CA hierarchies can live in one installation (per business line or jurisdiction).
- **HSM:** vendor-neutral PKCS#11; commonly used with Thales Luna, Entrust nShield, Utimaco and AWS CloudHSM, which helps produce FIPS 140-2/3 Level 3 or Common Criteria evidence.
- **Protocols:** native SCEP, EST, CMP and ACME, set per CA and per end-entity profile. CMP matters in telecom and European government PKI, which is why EJBCA had it long before ACME.
- **Best fit:** regulated finance, telecom, government; needs for CP/CPS control, many protocols, real HA, and vendor independence. Weak spot compared with ADCS: no equivalent of AD auto-enrolment for domain-joined Windows machine and user certificates (smart-card logon, 802.1X).

```java
// Source sketch: REST enrolment (EJBCA 7.4+). Illustrative only; not run here.
String body = """
  {"certificate_request": "%s", "certificate_profile_name": "ENDUSER",
   "end_entity_profile_name": "EMPTY", "certificate_authority_name": "ManagementCA"}
  """.formatted(pemCsr.replace("\n", "\\n"));
// POST https://ejbca.example.com/ejbca/ejbca-rest-api/v1/certificate/pkcs10enroll
```
> **Note (source conflict, completeness):** the source snippet omits two things a real `pkcs10enroll` call needs [added background, verify against your EJBCA version]: the REST API normally requires client-certificate (mutual TLS) authentication, and the request body also carries `username` and `password` fields for the end entity. As written it will not enrol anything.

### step-ca (6.3.4)
ACME-native from the start. Open source runs as one process with a local database (BadgerDB or an SQL backend); Smallstep's commercial tier adds clustering, central policy and device management. HSM: PKCS#11 (YubiHSM2 is a common pairing), and cloud KMS can back the root. Protocols: ACME first, SCEP for devices/MDM, plus OIDC and JWK provisioners that issue from an existing identity token (Kubernetes service account, Google or Okta OIDC), moving toward workload identity (see [08](08-cloud-native-pki.md)). Fit: platform teams wanting ACME-native internal PKI without Vault's larger operational surface.

> **Note (unverified API):** the source's Go sample uses `ca.Bootstrap(...)` and `api.NewSignRequest(ott, csr)`. I could not confirm those names against the smallstep/certificates client package (which exposes `ca.NewClient` with options and an `api.SignRequest` struct) [added background]. Treat the snippet as pseudocode and use the CLI (`step ca token`, `step ca certificate`) or check the package docs.

### CFSSL and OpenSSL (6.3.5)
CFSSL can run as a JSON/REST signing service (`cfssl serve`) but ships no clustering, RBAC, audit UI or policy engine, so adopting it means building a platform. OpenSSL is a library and CLI under most of the platforms. Legitimate roles: offline root ceremonies (minimal, auditable, air-gapped), lab certificates, engine inside custom tooling. A shell script running `openssl ca` against a flat-file database as the organisation's issuance workflow is a recurring audit finding: no access control, no revocation automation, no tamper-evident log.

### Azure Key Vault and Managed HSM (6.4.2)
Key Vault is mainly key and secret management with certificate lifecycle features (issuance through integrated partner CAs such as DigiCert and GlobalSign, or self-signed; automated renewal and alerts). Managed HSM is a dedicated single-tenant HSM pool; standard HSM-backed Key Vault is the shared tier. Azure has no mature native private-CA-as-a-service in the source's account, so private CAs on Azure often pair Key Vault or Managed HSM key custody with a separately run EJBCA or ADCS. Choose Managed HSM only if dedicated, auditable custody is the driver. Source states FIPS 140-2 Level 3; validation status may now be 140-3 (verify).

### Google CAS (6.4.3)
Two tiers. **DevOps tier:** per the source, software-key-protected, cheaper, for high-volume short-lived issuance (mesh sidecars, pipeline certificates). **Enterprise tier:** HSM-backed, for higher assurance. Managed regionally with no customer HA work. API-first (gRPC/REST) rather than ACME, EST or SCEP native; integrations go through client libraries or cert-manager's Google CAS issuer. Key-protection details per tier and current protocol support should be verified against Google documentation.

### Venafi (6.6)
Not a CA: it normally holds no CA key and signs nothing. It provides (1) discovery and inventory, including forgotten certificates; (2) policy enforcement at request time (key type and size, validity, allowed CAs per use case) whichever CA issues; (3) orchestration of renewal and installation to F5, IIS, Kubernetes and cloud load balancers via their own APIs; (4) a single multi-CA request interface (an ACME-compatible endpoint in some configurations). It is rarely a day-one decision; it appears after organic growth leaves ADCS, a cloud CA and a public CA with no one able to say how many certificates exist. Adjacent: Sectigo Certificate Manager, cert-manager (Kubernetes only), discovery tools. Venafi is now part of CyberArk (see earlier note).

### Interview answers not yet in this doc
- **Why does ADCS not support ACME natively (Q5)?** It predates ACME by well over a decade and is built on Active Directory enrolment (templates, GPO auto-enrolment, domain-joined identity), whereas ACME assumes an unattended client proving control of a resource with no AD relationship. Retrofitting is a different enrolment philosophy; ecosystem answers are third-party ACME-to-ADCS bridges. Modernise by keeping ADCS for AD-integrated certificates and adding Vault PKI or step-ca for ACME-driven workloads; a Venafi-style layer unifies visibility and policy.
- **GCP team wants CAS DevOps tier for certificates anchoring high-value financial transactions (Q6).** Concern: software-protected CA key, a likely PCI DSS or SOX-adjacent audit finding, with severe consequence if the key leaks. Split the use case: DevOps tier for high-volume low-assurance; Enterprise tier (HSM) for the sensitive subset; if direct custody evidence is mandatory, self-hosted EJBCA with a customer-controlled HSM for that narrow set.
- **Inherited ADCS, three teams' unmanaged DigiCert certificates, no inventory (Q7).** Discovery first (network and cloud scans, ADCS database, DigiCert accounts, CT logs), then risk-rank (customer-facing, near expiry, policy violations), then decide on orchestration tooling sized to the real scale. Present "we cannot say how many certificates we have" as the finding; the tool is the fix.
- **Acquisition: EJBCA vs ADCS (Q8).** Do not force migration in phase one. Establish trust between the estates (cross-certification, bridge, or interim distribution of both roots, see [07](07-hybrid-pki.md)), run discovery across both, and make consolidation a scheduled architecture decision driven by the combined workload mix, not by which firm was the acquirer.
- **Cloud vs self-hosted cost (Q4), extra detail.** Three buckets: time to production (hours versus weeks or months), ongoing load (patching, HSM firmware, DR testing), and a volume cross-over (usage pricing can exceed a well-utilised self-hosted platform at very high volume). Direct HSM control and audit evidence can make self-hosted mandatory regardless of cost.

### Lab: step-ca versus AWS Private CA (6.9)
The source describes steps only, no outputs; none are invented here.
- **A, step-ca:** install `step` and `step-ca`; `step ca init` (software keys for the lab; PKCS#11 is the production HSM point); start with `step-ca $(step path)/config/ca.json`; add ACME with `step ca provisioner add acme --type ACME` if needed; issue with an ACME client such as certbot against the ACME directory URL; inspect with `step certificate inspect`. Expect a short default lifetime (24 hours per source).
- **B, AWS Private CA:** `aws acm-pca create-certificate-authority`; issue via ACM integration or `acm-pca` APIs; if ACME is enabled on your CA (per source; verify), point the same client at AWS's ACME directory.
- **C, document the deltas:** key custody (you hold it versus AWS HSMs hold it), cost model (compute time versus monthly CA fee plus per-certificate fee), protocol surface (step-ca adds SCEP and OIDC provisioners), portability (a step-ca root moves across clouds; an AWS Private CA hierarchy is tied to account and region), and which you would pick for a startup mesh, a bank's payment-signing certificates, and a multi-cloud estate.

> **Note (source conflict):** the lab says public CAs have "a 90-day minimum" lifetime. 90 days is Let's Encrypt's issuance period, not a minimum; the CA/Browser Forum sets a maximum (see the validity schedule in [04](04-certificate-lifecycle.md)).

### More interview questions
1. **Why must a Venafi design review state "it does not reduce the number of CAs"?** Because it reduces the risk of already having several (visibility, policy, renewal), not the count.
2. **When would you still choose ADCS in a regulated shop?** When the dominant need is domain-joined machine and user certificates via auto-enrolment (smart-card logon, 802.1X); many banks run ADCS and EJBCA together.
3. **What makes OpenSSL-as-a-workflow an audit finding?** No access control, revocation automation or tamper-evident audit trail.
4. **What does the Google CAS tiering teach?** Vendors price and architect around "HSM per issuance is expensive; short-lived automated certificates change the risk calculus": match assurance level to what the certificate protects.

## Recap
- Classify first: issuer, tooling, orchestration.
- ADCS wins on AD integration, loses on ACME and active/active.
- EJBCA offers breadth and scale; Vault and step-ca favour short-lived, API or ACME issuance.
- Cloud-managed CAs trade control and portability for operational simplicity.
- Public CAs sell trust-store membership; keep issuance automated and portable.
- Plan orchestration at the second CA; multi-CA is the normal end state.

Related: HSM and key custody in the HSM chapter of this module (second half); cryptographic primitives in [../06-Cryptography-Engineering/](../06-Cryptography-Engineering/).

## Sources
- `PKI/chapters/part04-enterprise-pki/06-enterprise-pki-platforms.md` sections 6.1 "How to Think About PKI Platform", 6.2 "Comparison Table", 6.3.1 ADCS, 6.3.3 Vault PKI, 6.4.1 AWS Private CA, 6.5 "Public CAs", 6.7 "Decision Matrix", 6.8 questions, 6.10 Summary. Sections 6.3.2, 6.3.4, 6.3.5, 6.4.2, 6.4.3, 6.6, 6.9 and Q4-Q8 read in the gap pass (GAP-PKI-A).
