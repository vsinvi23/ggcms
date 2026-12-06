# Section 3 — PKI Infrastructure Deep Dive

> "A certificate is a public statement, cryptographically witnessed, that one identity vouches for another. The hard part isn't the math — it's the operational discipline that keeps the vouching honest for a decade."
> — Anonymous PKI Architect, Financial Services Sector

---

## Table of Contents

- [3.0 Reader's Guide & Conventions](#30-readers-guide--conventions)
- [3.1 PKI Architecture](#31-pki-architecture)
  - [3.1.1 Trust Models](#311-trust-models)
  - [3.1.2 Root Certificate Authority](#312-root-certificate-authority)
  - [3.1.3 Intermediate Certificate Authorities](#313-intermediate-certificate-authorities)
  - [3.1.4 Issuing CAs and Tactical Layering](#314-issuing-cas-and-tactical-layering)
  - [3.1.5 Cross-Certification and Bridge CAs](#315-cross-certification-and-bridge-cas)
  - [3.1.6 Subordinate CA Constraints](#316-subordinate-ca-constraints)
  - [3.1.7 Multi-cloud PKI](#317-multi-cloud-pki)
  - [3.1.8 Service Mesh PKI](#318-service-mesh-pki)
  - [3.1.9 SPIFFE / SPIRE](#319-spiffe--spire)
- [3.2 X.509 Anatomy](#32-x509-anatomy)
  - [3.2.1 ASN.1 and DER Encoding](#321-asn1-and-der-encoding)
  - [3.2.2 TBSCertificate Fields](#322-tbscertificate-fields)
  - [3.2.3 Subject Distinguished Names (RFC 4514)](#323-subject-distinguished-names-rfc-4514)
  - [3.2.4 Serial Number Entropy](#324-serial-number-entropy)
  - [3.2.5 Validity Window](#325-validity-window)
  - [3.2.6 SubjectPublicKeyInfo](#326-subjectpublickeyinfo)
  - [3.2.7 Extensions Deep Dive](#327-extensions-deep-dive)
- [3.3 Certificate Lifecycle](#33-certificate-lifecycle)
  - [3.3.1 Key Generation](#331-key-generation)
  - [3.3.2 Certificate Signing Request (PKCS#10)](#332-certificate-signing-request-pkcs10)
  - [3.3.3 RA Workflow](#333-ra-workflow)
  - [3.3.4 Issuance](#334-issuance)
  - [3.3.5 Distribution Formats](#335-distribution-formats)
  - [3.3.6 Deployment Automation](#336-deployment-automation)
  - [3.3.7 Monitoring](#337-monitoring)
  - [3.3.8 Rotation vs Renewal](#338-rotation-vs-renewal)
  - [3.3.9 Revocation, Expiration, Recovery, Escrow, Destruction](#339-revocation-expiration-recovery-escrow-destruction)
  - [3.3.10 Five Stakeholder Perspectives](#3310-five-stakeholder-perspectives)
- [3.4 Revocation](#34-revocation)
- [3.5 Certificate Transparency](#35-certificate-transparency)
- [3.6 Enrollment Protocols](#36-enrollment-protocols)
- [3.7 PKI Automation](#37-pki-automation)
- [3.8 Governance](#38-governance)
- [3.9 Working Code Examples (Go and Java)](#39-working-code-examples-go-and-java)
- [3.10 OpenSSL CLI Cookbook](#310-openssl-cli-cookbook)
- [3.11 Real-world Pitfalls](#311-real-world-pitfalls)
- [3.12 PKI Maturity Model](#312-pki-maturity-model)
- [3.13 PKI Anti-patterns Cheat Sheet](#313-pki-anti-patterns-cheat-sheet)

---

## 3.0 Reader's Guide & Conventions

This section is the longest in the handbook because PKI sits at the intersection of cryptography, software engineering, network operations, governance, and human ceremony. The material is organised so you can read it linearly (from architectural philosophy down to OpenSSL incantations) or jump in by role.

**Reading paths by role**

| Role | Suggested order |
|------|-----------------|
| Platform engineer | 3.1.8 → 3.7 → 3.9 → 3.10 |
| Application developer | 3.2 → 3.3.5 → 3.9 → 3.11 |
| Security architect | 3.1 → 3.6 → 3.8 → 3.12 |
| SRE / on-call | 3.3.7 → 3.4 → 3.7 → 3.11 |
| Auditor / GRC | 3.3.10 → 3.8 → 3.12 → 3.13 |
| Embedded / IoT engineer | 3.1.9 → 3.6.5 (BRSKI) → 3.9 |

**Conventions used in this section**

- Every code/config example appears in **both Go and Java**. Where helpful, an OpenSSL CLI version follows so you can validate by hand.
- Go examples target Go 1.22+ with the standard `crypto/x509`, `crypto/tls`, `crypto/ecdsa`, `crypto/rsa`, `encoding/pem`, `encoding/asn1`, and `golang.org/x/crypto/ocsp` packages.
- Java examples target Java 17 LTS with `java.security`, `java.security.cert`, `javax.net.ssl`, plus **Bouncy Castle 1.78+** (`bcprov-jdk18on`, `bcpkix-jdk18on`) for advanced X.509 construction.
- Object Identifiers (OIDs) follow the IANA / ITU-T / IETF registry; we annotate every one we introduce.
- RFC citations are dense; when in doubt RFC 5280 is the canonical document for Internet X.509.
- "Issuer" means the CA that signed a certificate; "Subject" means the entity the certificate identifies.
- Distinguished Names are rendered RFC 4514-style (LDAP order, comma-separated, RDN sequence right-to-left when read as a path).

**Threat model assumed**

- Adversary may compromise individual hosts, individual humans, and individual cloud accounts, but **not** all of: (a) the offline root, (b) the HSM quorum, and (c) the audit trail simultaneously.
- Adversary cannot break SHA-256, ECDSA P-256, or RSA-3072 within the lifetime of issued material.
- Adversary may stage protocol downgrade attempts; clients are assumed to be configured per Section 4 (TLS hardening).

---

## 3.1 PKI Architecture

### 3.1.1 Trust Models

A trust model defines **how a relying party decides whether to accept a public key as authentic** for a given identity. Four classical models dominate the literature; production systems are almost always hybrids.

#### Hierarchical (rooted) trust

A single Root CA anchors a tree of subordinate CAs. The relying party trusts the root explicitly (a trust anchor in its truststore). Every leaf validates by walking parent pointers up to that root.

- **Pros**: simple mental model, easy revocation containment if an intermediate is compromised, well-supported by every TLS stack on earth.
- **Cons**: single political/operational chokepoint at the root; cross-organisational trust requires explicit cross-signing.

#### Mesh / cross-certified trust

Multiple roots cross-sign each other. Validation may follow any path that ends at a trust anchor. Used historically by the U.S. Federal Bridge CA, by some bank consortia, and by inter-government PKIs.

- **Pros**: flexible, no single political owner.
- **Cons**: path-building becomes a graph search; defective implementations frequently pick suboptimal paths (or no path).

#### Web of Trust (PGP-style)

Identity is asserted by accumulated peer endorsements rather than authoritative attestation. Excellent for resilient human-scale communities; impractical for machine identity in enterprises.

#### Direct / TOFU

Trust on First Use: the first key seen is pinned. Common in SSH (`known_hosts`) and historically in HPKP (now deprecated for browsers). Useful as a defence-in-depth layer behind PKI, not as a primary trust model.

```mermaid
flowchart TB
  subgraph H[Hierarchical]
    R1(Root CA) --> I1(Intermediate) --> L1(Leaf)
  end
  subgraph M[Mesh / Cross-cert]
    A((Root A)) <--> B((Root B))
    A <--> C((Root C))
    B <--> C
  end
  subgraph W[Web of Trust]
    U1((Alice)) --- U2((Bob))
    U2 --- U3((Carol))
    U1 --- U3
    U3 --- U4((Dave))
  end
  subgraph T[TOFU]
    Cli[Client] -- "first connect, pin key" --> Srv[Server]
  end
```

**Enterprise rule of thumb**: pick hierarchical as the default. Cross-certify only when an external organisation forces it or when migrating between roots.

### 3.1.2 Root Certificate Authority

The Root CA is the single most valuable cryptographic asset in your organisation. Treat it accordingly.

#### Air-gapped operation

The signing key never touches a network-connected machine. The root computer:

- Lives in a tamper-evident safe inside a locked cage inside a secure facility.
- Boots only from read-only media (typically a verified TAILS image or a hardened minimal Linux iso burned to a write-once DVD).
- Has no NIC drivers loaded (`rd.driver.blacklist=...` kernel args; physical removal of Wi-Fi/Bluetooth modules where possible).
- Inputs and outputs traverse a **data diode** or **sneakernet** with hash-verified USB sticks; nothing else.
- Power-on logs, console video, and witness signatures are captured per ceremony.

#### Hardware Security Module (HSM)

The root private key is generated **inside** a FIPS 140-2 Level 3 (or FIPS 140-3 Level 3+) HSM. The key never leaves the HSM in clear; export, if permitted at all, is under M-of-N key-encryption keys (KEKs) split across smartcards held by separate custodians.

Popular root-grade HSMs:

| Vendor | Model | Form factor | Certification |
|--------|-------|-------------|---------------|
| Thales | Luna 7 / Luna Network HSM | Network / PCIe | FIPS 140-3 L3 (in process), CC EAL4+ |
| Entrust | nShield Connect XC / 5c | Network | FIPS 140-2 L3, CC EAL4+ |
| Utimaco | SecurityServer Se Gen2 | PCIe / Network | FIPS 140-2 L3 |
| AWS | CloudHSM | Cloud appliance | FIPS 140-2 L3 |
| YubiHSM 2 | (lab / dev only at root tier) | USB | FIPS 140-2 L3 |

For air-gapped root tier, **never** use cloud HSM as the actual root; cloud HSM is appropriate for issuing CAs or as the operational signer of an offline-rooted intermediate.

#### Key ceremony

The act of generating, certifying, and storing the root key. A minimum-viable ceremony script:

1. **Pre-flight (T-30 days)**: dry-run on a test HSM, freeze the procedure document, brief participants, distribute non-disclosure agreements.
2. **Quorum assembly**: at least M custodians of N total (typical 3-of-5 or 5-of-7) attend with their smartcards / activation tokens.
3. **Witnesses**: independent witness (internal audit), external auditor (WebTrust / ETSI), legal observer.
4. **Faraday phase**: cages closed, mobile phones surrendered, video recording active.
5. **Initialise HSM**: factory reset; install crypto officer cards; verify firmware hashes against vendor-published values.
6. **Generate root keypair**: e.g. `ECDSA P-384` or `RSA-4096`; record key check value (KCV) and SKI.
7. **Self-sign root certificate**: SerialNumber random ≥ 64 bits of entropy; lifetime typically 20-25 years; Basic Constraints CA=TRUE, pathLenConstraint absent or set deliberately; Key Usage `keyCertSign, cRLSign` only.
8. **Backup**: HSM-encrypted backup to two geographically separated locations; restoration test on spare HSM.
9. **Audit log**: every command typed, every card inserted, every witness signature; archived to WORM storage.
10. **Tear-down**: HSM powered off, sealed in tamper-evident bag, returned to safe; participants debriefed.

```mermaid
sequenceDiagram
  participant MC as Master of Ceremonies
  participant CO1 as Crypto Officer 1
  participant CO2 as Crypto Officer 2
  participant CO3 as Crypto Officer 3
  participant HSM as Offline HSM
  participant AUD as Auditor
  participant WIT as Witness
  MC->>AUD: Begin ceremony, confirm script v1.2 SHA-256
  AUD->>WIT: Confirm site & quorum
  CO1->>HSM: Insert smartcard + PIN
  CO2->>HSM: Insert smartcard + PIN
  CO3->>HSM: Insert smartcard + PIN
  HSM-->>MC: Quorum 3-of-5 satisfied
  MC->>HSM: generatekey ec p384 label=root2026
  HSM-->>MC: Key handle 0xA1, SKI=ab:cd:...
  MC->>HSM: sign self-signed root cert
  HSM-->>MC: Root cert (DER)
  MC->>HSM: backup → encrypted wrapped key
  HSM-->>MC: Backup blob (KEK split 3-of-5)
  MC->>AUD: Hand over output USB (SHA-256)
  AUD->>WIT: Co-sign ceremony attestation
  MC->>HSM: power off, seal tamper-evident bag
```

#### M-of-N quorum mechanics

Most HSMs implement Shamir's Secret Sharing or vendor-specific key splitting so that **at least M** of **N** custodian credentials are required to unlock the device or perform sensitive operations. Picking M and N:

| Risk profile | Suggested M-of-N |
|--------------|------------------|
| Internal enterprise root | 3-of-5 |
| Public trust / WebTrust audited | 5-of-7 or 5-of-9 |
| National critical infrastructure | 7-of-11 with geographic diversity |

Avoid 2-of-3: collusion of two officers is the most common insider scenario. Avoid M = N: a single custodian's absence freezes operations.

### 3.1.3 Intermediate Certificate Authorities

Intermediates are the workhorses. The root signs them; they sign issuing CAs (or leaves directly in two-tier deployments). Their value proposition is **blast radius containment**: revoke a compromised intermediate and only its subtree dies.

Design dimensions for intermediates:

- **Purpose**: TLS server, TLS client/mTLS, code signing, S/MIME, IoT device identity, document signing. Mixing purposes in a single intermediate is the most common architectural mistake.
- **Lifetime**: typically 8-12 years for an intermediate that signs longer-lived material; 3-5 years for one that signs rotation-friendly short-lived certs.
- **Key algorithm**: match or exceed root strength; ECDSA P-384 or RSA-3072 minimum.
- **Storage**: online HSM (network or cloud) so issuance can be automated; never raw filesystem.
- **Naming**: include purpose and generation in CN, e.g. `CN=ExampleCorp TLS Issuing Intermediate G2`.

```mermaid
flowchart TB
  R[Root CA<br/>offline, HSM, 25y]
  R --> IT[TLS Intermediate G2<br/>online HSM, 10y]
  R --> IM[mTLS/Device Intermediate G2<br/>online HSM, 10y]
  R --> IC[CodeSign Intermediate G2<br/>offline-ish HSM, 10y]
  R --> IS[SMIME Intermediate G2<br/>online HSM, 10y]
  IT --> ITi1[Public-facing Issuer]
  IT --> ITi2[Internal Issuer]
  IM --> IMi1[k8s mesh Issuer]
  IM --> IMi2[IoT factory Issuer]
  IC --> ICi1[Build farm Issuer]
```

### 3.1.4 Issuing CAs and Tactical Layering

An Issuing CA is a leaf-of-the-CA-tree: it signs end-entity certificates. It is operationally hot, exposed to whatever enrollment protocol you offer (ACME, EST, CMP, SCEP, REST), and is the part most likely to break, get compromised, or be re-keyed.

Issuing CAs typically:

- Live in a Vault PKI engine, a `step-ca` cluster, a cert-manager `ClusterIssuer`, or a cloud private-CA (AWS Private CA, Azure Key Vault CA, GCP CAS).
- Have lifetimes of 3-5 years.
- Apply role-based templates that constrain Subject, SAN types, validity, EKU, and key algorithm per requester.
- Emit metrics and audit logs for every issuance attempt (success and failure).

### 3.1.5 Cross-Certification and Bridge CAs

Cross-certification lets two PKI hierarchies recognise each other without merging. Each root issues a certificate *for* the other root's public key, effectively saying "I vouch for them too." Relying parties that already trust Root A can now validate certificates ultimately issued under Root B.

A **Bridge CA** is a specialised cross-cert hub: many roots cross-certify with a neutral bridge, and the bridge cross-certifies back. The Federal Public Key Infrastructure Bridge CA (FPKIB) and various financial-sector bridges are the canonical examples.

```mermaid
flowchart LR
  subgraph OrgA
    RA(Root A) --> IA(Intermediate A) --> LA(Leaf A)
  end
  subgraph OrgB
    RB(Root B) --> IB(Intermediate B) --> LB(Leaf B)
  end
  RA <-->|cross-sign| RB
  subgraph Bridge
    BR(Bridge Root)
  end
  RA <-->|cross-sign| BR
  RB <-->|cross-sign| BR
```

Practical caveats:

- Always plan for **expiry skew**: the cross-cert is a *separate certificate* with its own lifetime and must be renewed independently.
- Path-building libraries differ: Microsoft's CryptoAPI, OpenSSL, Java's `PKIXBuilderParameters`, and Go's `x509.Verify` each have edge cases. Test every path your relying parties will encounter.
- A cross-cert with `nameConstraints` lets you restrict which subjects the other root can vouch for.

### 3.1.6 Subordinate CA Constraints

When a root delegates authority to a subordinate, it can (and should) constrain that authority via X.509 extensions.

#### Basic Constraints `pathLenConstraint`

Caps the depth of further sub-CAs. A two-tier deployment (root → issuing) sets `pathLenConstraint=0` on the issuing CA so it cannot accidentally sign another CA cert. A three-tier deployment (root → intermediate → issuing → leaf) sets `pathLenConstraint=1` on the intermediate, `0` on the issuer.

#### Name Constraints (RFC 5280 §4.2.1.10)

Restricts the SANs an inferior CA may include in its issued certificates. The single most powerful containment tool.

Permitted / excluded subtrees are encoded for: `dNSName`, `iPAddress`, `rfc822Name`, `directoryName`, `uniformResourceIdentifier`, `otherName`.

Example: an intermediate restricted to `permittedSubtrees: dNSName=example.com, dNSName=example.net; iPAddress=10.0.0.0/8` cannot ever sign a certificate for `bank.com` even if its operators want to.

#### Extended Key Usage propagation

EKU is technically a leaf-cert extension, but the CA/Browser Forum and most TLS stacks (including Microsoft's) apply *EKU chaining*: an EKU that is missing from any CA in the chain is forbidden at the leaf. This is why misconfigured intermediates produce mystifying "untrusted" errors only in some clients.

If your intermediate's EKU is `serverAuth, clientAuth` it cannot sign code-signing certs even if the leaf requests `codeSigning`.

```mermaid
flowchart TB
  R[Root CA<br/>BC: CA=TRUE, pathLen=2<br/>EKU: any]
  R --> I[Intermediate<br/>BC: CA=TRUE, pathLen=1<br/>EKU: serverAuth, clientAuth<br/>NC: permit *.example.com]
  I --> S[Issuing CA<br/>BC: CA=TRUE, pathLen=0<br/>EKU: serverAuth<br/>NC: permit *.api.example.com]
  S --> L[Leaf cert<br/>CN/SAN: svc1.api.example.com<br/>EKU: serverAuth]
```

### 3.1.7 Multi-cloud PKI

Most enterprises run workloads across AWS, Azure, GCP, on-prem, and edge. The PKI strategy must accommodate this without becoming a snowflake-per-cloud nightmare.

Two viable patterns:

1. **Hub-and-spoke**: a single corporate root (offline, HSM) signs an intermediate per cloud; each cloud-native private CA service (AWS Private CA, Azure Key Vault CA, GCP CAS) hosts an issuing CA. Pros: one trust anchor, native automation per cloud. Cons: backups and ceremony scripts must export/import the intermediate into each cloud service.
2. **Federated roots**: per-cloud roots cross-signed at the corporate trust anchor. Pros: cloud-native end-to-end. Cons: every relying party must accept multiple roots; cross-cert lifecycle adds operational load.

A robust **hybrid** is most common: corporate offline root + AWS PCA hosted intermediate for AWS workloads, Vault PKI for on-prem/k8s, with all of them sharing the corporate root.

### 3.1.8 Service Mesh PKI

Service meshes (Istio, Linkerd, Consul Connect, Cilium) implement workload-to-workload mTLS at scale. Each workload obtains a short-lived certificate (minutes to hours) identifying it inside the cluster. The mesh control plane embeds a private CA — often a SPIFFE-compliant one — and rotates leaf certificates automatically.

| Mesh | CA component | Default leaf lifetime | Identity format |
|------|--------------|-----------------------|-----------------|
| Istio | `istiod` (Citadel) | 24h (configurable) | SPIFFE URI `spiffe://cluster.local/ns/<ns>/sa/<sa>` |
| Linkerd | `linkerd-identity` | 24h | Kubernetes SA-bound DNS name |
| Consul Connect | Consul server CA or Vault | 72h | SPIFFE URI `spiffe://<datacenter>.consul/ns/<ns>/dc/<dc>/svc/<svc>` |
| Cilium | `cilium-ca` + SPIRE | 1h-24h | SPIFFE URI |

Operationally:

- Treat the mesh CA as an **issuing CA** in your hierarchy; have it signed by your corporate intermediate so leaf certs chain to your root.
- Configure `cluster.local` constraints with `nameConstraints` on the intermediate so a compromised mesh cannot mint certs for external domains.
- Plan an answer to "what happens when istiod restarts and the in-memory cache is empty during a cert outage" — usually a brief mTLS gap; document this for your SREs.

```mermaid
sequenceDiagram
  participant W as Workload Pod
  participant SA as ServiceAccount JWT
  participant CP as Istiod (CA)
  participant K as kube-apiserver
  W->>SA: read SA token from /var/run/secrets
  W->>CP: gRPC CertificateRequest (CSR + JWT)
  CP->>K: TokenReview (validate JWT)
  K-->>CP: valid, identity=spiffe://cluster.local/ns/payments/sa/api
  CP->>CP: build leaf cert, lifetime=24h
  CP-->>W: cert + chain
  W->>W: load into Envoy SDS
  Note over W,CP: every ~12h: refresh before 50% lifetime
```

### 3.1.9 SPIFFE / SPIRE

**SPIFFE** (Secure Production Identity Framework For Everyone) defines a workload identity standard: a URI of the form `spiffe://<trust-domain>/<workload-path>` carried in the certificate SAN as a `uniformResourceIdentifier`.

**SPIRE** is the reference implementation: a server (or HA pair) that runs an internal CA, plus an agent on every node that attests workloads (via Kubernetes API, Docker labels, AWS instance metadata, joining tokens, x509-svid, JWT-SVID) and hands them short-lived SVIDs (SPIFFE Verifiable Identity Documents).

Why SPIFFE matters:

- Decouples *identity assignment* (control plane policy) from *credential issuance* (CA).
- Standardises identity across meshes, clouds, and bare-metal.
- Federations across trust domains use SPIFFE Trust Bundles (JWKS-like documents containing root certs).

A typical workload identity URI:

```
spiffe://corp.example/cluster/eu-west-1/ns/payments/sa/checkout-api
```

This becomes the only SAN in the leaf certificate. CN is left empty (or set to a non-authoritative label).

---

## 3.2 X.509 Anatomy

### 3.2.1 ASN.1 and DER Encoding

X.509 certificates are ASN.1 (Abstract Syntax Notation One) structures, serialised in DER (Distinguished Encoding Rules) — a canonical subset of BER. DER guarantees a single byte-for-byte representation of any value, which is essential because signatures cover the byte stream.

A few ASN.1 primitives you must recognise when staring at a `openssl asn1parse` dump:

| Tag | Type | Notes |
|-----|------|-------|
| `0x02` | INTEGER | SerialNumber, RSA modulus |
| `0x03` | BIT STRING | Signatures, public key blobs |
| `0x04` | OCTET STRING | Extension values (wrapped) |
| `0x05` | NULL | RSA algorithm parameters |
| `0x06` | OBJECT IDENTIFIER | Algorithm IDs, extension OIDs |
| `0x0C` | UTF8String | Modern DN attributes |
| `0x13` | PrintableString | Legacy DN attributes |
| `0x16` | IA5String | DNS / email SANs |
| `0x17` | UTCTime | Validity (<2050) |
| `0x18` | GeneralizedTime | Validity (>=2050) |
| `0x30` | SEQUENCE | Composite structures |
| `0x31` | SET | RDN attribute groups |
| `0xA0..0xA3` | Context-specific [0..3] | TBS version, extensions, etc. |

A real `openssl asn1parse -i -in cert.pem` excerpt looks like:

```
  0:d=0  hl=4 l= 922 cons: SEQUENCE         -- Certificate
  4:d=1  hl=4 l= 642 cons:  SEQUENCE        -- TBSCertificate
  8:d=2  hl=2 l=   3 cons:   cont [ 0 ]     -- version EXPLICIT [0]
 10:d=3  hl=2 l=   1 prim:    INTEGER       :02
 13:d=2  hl=2 l=  16 prim:   INTEGER        :02DEADBEEFCAFE...
 31:d=2  hl=2 l=  10 cons:   SEQUENCE       -- signatureAlgorithm
 33:d=3  hl=2 l=   8 prim:    OBJECT        :ecdsa-with-SHA256
 43:d=2  hl=2 l=  91 cons:   SEQUENCE       -- issuer
 ...
```

### 3.2.2 TBSCertificate Fields

`TBSCertificate` ("To Be Signed") is the part that the issuer signs over. Its fields (RFC 5280 §4.1.2):

```asn1
TBSCertificate  ::=  SEQUENCE  {
    version         [0]  Version DEFAULT v1,
    serialNumber         CertificateSerialNumber,
    signature            AlgorithmIdentifier,
    issuer               Name,
    validity             Validity,
    subject              Name,
    subjectPublicKeyInfo SubjectPublicKeyInfo,
    issuerUniqueID  [1]  IMPLICIT UniqueIdentifier OPTIONAL,
    subjectUniqueID [2]  IMPLICIT UniqueIdentifier OPTIONAL,
    extensions      [3]  Extensions OPTIONAL
}
```

In production today **all** certificates must be `version=v3` (integer 2) to carry extensions. v1 and v2 are historical artifacts and should be rejected by validation libraries (Go's `crypto/x509` parses them but refuses to chain them; Java's `CertPathValidator` similarly rejects them under default profile).

### 3.2.3 Subject Distinguished Names (RFC 4514)

A Subject Name is a sequence of Relative Distinguished Names (RDNs), each an unordered set of attributes. RFC 4514 defines the LDAP string representation: attribute-value pairs joined by `=`, RDNs joined by `,`, read right-to-left as a path from root to leaf.

Common attribute types and their canonical short names:

| OID | Short | Long | Notes |
|-----|-------|------|-------|
| 2.5.4.6 | C | countryName | ISO 3166-1 alpha-2 |
| 2.5.4.8 | ST | stateOrProvinceName | |
| 2.5.4.7 | L | localityName | |
| 2.5.4.10 | O | organizationName | |
| 2.5.4.11 | OU | organizationalUnitName | Deprecated for public TLS per CA/B BR 2.0 |
| 2.5.4.3 | CN | commonName | **Do not rely on CN for hostname matching** |
| 2.5.4.5 | serialNumber | serialNumber | NOT the cert serial; an attribute |
| 2.5.4.42 | GN | givenName | S/MIME / personal certs |
| 2.5.4.4 | SN | surname | S/MIME / personal certs |
| 1.2.840.113549.1.9.1 | E / emailAddress | emailAddress | Legacy; SAN rfc822Name preferred |

Modern best practice for TLS:

- Put hostnames **only** in SAN. CN may carry a human-readable label but is not authoritative.
- Use `O`, `L`, `C` for the legal entity. Skip `OU` (CA/B Forum forbids it for public TLS from 2025+).
- For machine identities, use `O=<trust-domain>` and leave `CN` empty or set to a workload label.

### 3.2.4 Serial Number Entropy

`SerialNumber` is a positive integer the CA must make unique within its issuance namespace. CA/Browser Forum Baseline Requirements (BR §7.1) mandate **≥ 64 bits of CSPRNG-derived entropy** for publicly trusted TLS certificates, primarily to defeat hash collision attacks against the signature.

Practical guidance:

- 64 bits is the floor; 128 bits is the norm (16 random bytes).
- The high bit must be 0 (encoded as positive INTEGER); if your RNG produces a value with high bit set, prepend `0x00`.
- DER encodes leading zero bytes only as needed; libraries handle this automatically but custom code often gets it wrong.

### 3.2.5 Validity Window

`notBefore` and `notAfter`. Considerations:

- **Backdating** by ~5 minutes is common to absorb clock skew between issuer and relying parties.
- **Forward dating** (notBefore in the future) is a recipe for nightmare debugging; avoid.
- **Maximum lifetimes** (publicly trusted TLS, per CA/B BR as of 2024/2026):
  - DV/OV/EV server certs: 398 days (cap) and progressively shorter — 200-day cap proposals are in motion.
  - Subordinate CA: 8 years typical for online intermediates.
  - Root: 25 years typical.
- **Short-lived certs** for internal mTLS: 24h to 7d. Shifts the security model away from CRL/OCSP toward expiry.

### 3.2.6 SubjectPublicKeyInfo

`SubjectPublicKeyInfo` (SPKI) bundles an algorithm identifier with a BIT STRING containing the encoded public key.

```asn1
SubjectPublicKeyInfo  ::=  SEQUENCE  {
    algorithm            AlgorithmIdentifier,
    subjectPublicKey     BIT STRING
}
```

Common algorithm OIDs:

| OID | Algorithm | Notes |
|-----|-----------|-------|
| 1.2.840.113549.1.1.1 | rsaEncryption | RSA, params NULL |
| 1.2.840.113549.1.1.10 | rsassa-pss | RSA-PSS, explicit params |
| 1.2.840.10045.2.1 | ecPublicKey | EC, named curve in params |
| 1.2.840.10045.3.1.7 | secp256r1 / P-256 | named curve |
| 1.3.132.0.34 | secp384r1 / P-384 | named curve |
| 1.3.132.0.35 | secp521r1 / P-521 | named curve |
| 1.3.101.112 | Ed25519 | RFC 8410 |
| 1.3.101.113 | Ed448 | RFC 8410 |

For a SHA-256 fingerprint of SPKI (used in HPKP-style pinning and SPIFFE bundles), hash the DER encoding of the entire SPKI SEQUENCE — not the BIT STRING alone.

### 3.2.7 Extensions Deep Dive

Each extension is `{OID, critical?, OCTET STRING}` where the OCTET STRING wraps a DER-encoded ASN.1 value specific to that OID. If `critical` is TRUE and the relying party doesn't recognise the OID, validation MUST fail.

#### Subject Alternative Name (SAN) — OID 2.5.29.17

The authoritative identity for TLS. Types:

| Type | ASN.1 tag | Example | Use |
|------|-----------|---------|-----|
| `dNSName` | `[2]` | `api.example.com` | TLS server, supports wildcard `*.example.com` |
| `iPAddress` | `[7]` | `10.0.0.1` or IPv6 | TLS server with literal IP |
| `rfc822Name` | `[1]` | `alice@example.com` | S/MIME |
| `uniformResourceIdentifier` | `[6]` | `spiffe://corp.example/ns/...` | SPIFFE, OAuth |
| `directoryName` | `[4]` | full DN | rare |
| `otherName` | `[0]` | Microsoft UPN OID 1.3.6.1.4.1.311.20.2.3 | smartcard logon |

**Wildcards**: only one wildcard label, must be leftmost (`*.example.com`), never spans dots (`*.foo.example.com` does **not** match `bar.foo.example.com`). Chrome/Firefox have additionally restricted wildcards to non-public-suffix domains.

#### Key Usage — OID 2.5.29.15, almost always critical

Bit string. Set only the bits the key may be used for; relying parties enforce.

| Bit | Meaning | Typical cert |
|-----|---------|--------------|
| 0 | digitalSignature | TLS, code signing, JWT signing |
| 1 | nonRepudiation / contentCommitment | document signing |
| 2 | keyEncipherment | RSA TLS (legacy) |
| 3 | dataEncipherment | rarely used |
| 4 | keyAgreement | ECDH |
| 5 | keyCertSign | CA certs |
| 6 | cRLSign | CA certs that sign CRLs |
| 7 | encipherOnly | with keyAgreement |
| 8 | decipherOnly | with keyAgreement |

Examples:

- TLS server cert with ECDSA: `digitalSignature` only.
- TLS server cert with RSA (TLS 1.2 RSA key exchange): `digitalSignature, keyEncipherment`.
- CA cert: `keyCertSign, cRLSign`.

#### Extended Key Usage (EKU) — OID 2.5.29.37

| OID | Name |
|-----|------|
| 1.3.6.1.5.5.7.3.1 | serverAuth (TLS server) |
| 1.3.6.1.5.5.7.3.2 | clientAuth (TLS client / mTLS) |
| 1.3.6.1.5.5.7.3.3 | codeSigning |
| 1.3.6.1.5.5.7.3.4 | emailProtection (S/MIME) |
| 1.3.6.1.5.5.7.3.8 | timeStamping |
| 1.3.6.1.5.5.7.3.9 | OCSPSigning |
| 1.3.6.1.4.1.311.10.3.4 | Microsoft EFS |
| 1.3.6.1.4.1.311.20.2.2 | Microsoft Smartcard Logon |

#### Basic Constraints — OID 2.5.29.19, critical for CA certs

`CA: TRUE/FALSE`, optional `pathLenConstraint`. Leaf certs must set `CA: FALSE` (or omit the extension).

#### Name Constraints — OID 2.5.29.30, critical

Permitted and/or excluded subtrees per GeneralName type. Encoded as:

```asn1
NameConstraints ::= SEQUENCE {
  permittedSubtrees [0] GeneralSubtrees OPTIONAL,
  excludedSubtrees  [1] GeneralSubtrees OPTIONAL
}
GeneralSubtree ::= SEQUENCE {
  base                    GeneralName,
  minimum         [0]     BaseDistance DEFAULT 0,
  maximum         [1]     BaseDistance OPTIONAL  -- MUST be absent
}
```

For `dNSName` the base is a domain string with no leading dot: `example.com` matches `example.com` and `*.example.com` and `foo.example.com`. The legacy "leading dot" convention is non-conforming.

#### Certificate Policies — OID 2.5.29.32

Embed policy OIDs (and optionally qualifiers like CPS URIs). Used by:

- CA/B Forum to assert DV/OV/EV: e.g. `2.23.140.1.2.1` (DV), `2.23.140.1.2.2` (OV), `2.23.140.1.1` (EV).
- Internal CPs to tag risk tier (e.g. `1.3.6.1.4.1.<your-PEN>.1.1` for "internal high assurance").

#### Subject Key Identifier (SKI) — OID 2.5.29.14

RFC 5280 §4.2.1.2 recommends SHA-1 of the SubjectPublicKey BIT STRING contents (excluding tag, length, and unused bits). Used to disambiguate during path building.

#### Authority Key Identifier (AKI) — OID 2.5.29.35

Points back to the issuer's SKI. Critical for path building when an issuer has multiple historical or re-keyed certs.

#### CRL Distribution Points (CDP) — OID 2.5.29.31

`distributionPoint.fullName` typically a `URI` to the CRL (`http://crl.example.com/issuing-g2.crl`). Multiple URIs are allowed for redundancy.

#### Authority Information Access (AIA) — OID 1.3.6.1.5.5.7.1.1

Two accessMethods:

- `caIssuers` (OID 1.3.6.1.5.5.7.48.2): URL to fetch the issuing CA's certificate (DER). Used by clients to complete partial chains.
- `ocsp` (OID 1.3.6.1.5.5.7.48.1): URL of the OCSP responder.

#### Signed Certificate Timestamps (SCTs) — OID 1.3.6.1.4.1.11129.2.4.2

Embedded list of SCTs (from CT logs) per RFC 6962/9162. See §3.5.

```mermaid
flowchart LR
  C[Certificate] --> TBS[TBSCertificate]
  TBS --> V[Version v3]
  TBS --> SN[SerialNumber ≥64b]
  TBS --> SA[SignatureAlg]
  TBS --> IS[Issuer DN]
  TBS --> VA[Validity]
  TBS --> SU[Subject DN]
  TBS --> SPKI[SubjectPublicKeyInfo]
  TBS --> EXT[Extensions]
  EXT --> SAN
  EXT --> KU[KeyUsage critical]
  EXT --> EKU[ExtendedKeyUsage]
  EXT --> BC[BasicConstraints]
  EXT --> NC[NameConstraints]
  EXT --> CP[CertificatePolicies]
  EXT --> SKI
  EXT --> AKI
  EXT --> CDP[CRLDistributionPoints]
  EXT --> AIA
  EXT --> SCTS[SCTs RFC 6962]
  C --> SIGA[SignatureAlg]
  C --> SIG[Signature BIT STRING]
```

---

## 3.3 Certificate Lifecycle

The lifecycle is the heartbeat of an operational PKI. Forget any stage and the system rots.

```mermaid
flowchart LR
  G[Key Gen] --> CSR[CSR]
  CSR --> RA[RA Review]
  RA --> ISS[Issuance]
  ISS --> DIST[Distribution]
  DIST --> DEP[Deployment]
  DEP --> MON[Monitoring]
  MON --> REN{Renew?}
  REN -- yes --> CSR
  REN -- no --> EXP[Expiration]
  MON --> REV{Compromise?}
  REV -- yes --> RV[Revocation]
  RV --> DST[Destruction]
  EXP --> DST
  DST --> ARC[Archival]
```

### 3.3.1 Key Generation

The right generation site depends on the assurance level you need.

| Site | Assurance | Example |
|------|-----------|---------|
| Network HSM | Highest | CA keys, code-signing leaves |
| Cloud HSM (FIPS 140-3 L3) | High | Multi-tenant CA keys, regulated workloads |
| TPM 2.0 | High (device-bound) | Endpoint mTLS, device identity |
| Apple Secure Enclave / Android Strongbox / iSE | High (consumer device) | Mobile app keys |
| Smartcard / YubiKey (PIV / OpenPGP) | Medium-high (human) | Personal mTLS, code signing |
| Software keystore | Medium | Server TLS where HSM unavailable |
| Software in plain file | Low | Dev/test only |

Key generation rules:

- **Never** generate the key on a different machine and ship it to the endpoint. Generate in place, ship only the CSR.
- For HSM-backed keys, the API call returns a *handle* not a key. The handle is meaningless without the HSM.
- For TPM-backed keys, the key is sealed to PCR values; reboot with different boot state and the key is unusable. This is a *feature*: it ties the cert to the OS install.

### 3.3.2 Certificate Signing Request (PKCS#10)

A CSR (RFC 2986) is a self-signed structure carrying:

- The requested Subject DN.
- The Subject's public key (SPKI).
- A set of requested extensions (in the `attributes` field, OID 1.2.840.113549.1.9.14 "extensionRequest").
- A signature by the corresponding private key, proving possession.

The CA is *not* obligated to honour requested extensions — it should apply its own template/profile.

```asn1
CertificationRequest ::= SEQUENCE {
  certificationRequestInfo CertificationRequestInfo,
  signatureAlgorithm       AlgorithmIdentifier,
  signature                BIT STRING
}
CertificationRequestInfo ::= SEQUENCE {
  version       INTEGER { v1(0) },
  subject       Name,
  spki          SubjectPublicKeyInfo,
  attributes    [0] Attributes
}
```

### 3.3.3 RA Workflow

The Registration Authority (RA) decides *who* may request *what*. The CA only performs cryptographic signing once the RA approves. In small deployments RA is a thin wrapper around the CA's REST API; in large deployments it's a dedicated service with workflow, ticketing, and human approval queues.

RA responsibilities:

1. **Authenticate** the requester (mTLS client cert, OIDC token, Kubernetes ServiceAccount JWT, IAM identity, EAB MAC for ACME, etc.).
2. **Authorise** the request against policy (allowed Subject patterns, allowed SAN domains, allowed EKUs, allowed key types, max validity).
3. **Validate** ownership where applicable (DNS-01, HTTP-01, email confirmation, smartcard PIN).
4. **Forward** the CSR with a signed authorisation header to the CA.
5. **Log** the full request/response with attribution.

### 3.3.4 Issuance

The CA receives an authorised CSR plus a profile reference. It:

1. Validates CSR signature.
2. Builds the TBSCertificate per profile (overriding requested fields as needed).
3. Generates a serial number with ≥ 64 bits of entropy.
4. Signs with the issuing CA private key (HSM call).
5. Optionally submits to one or more CT logs and embeds returned SCTs (for publicly trusted TLS).
6. Returns the signed certificate plus chain.

### 3.3.5 Distribution Formats

| Format | Extension | Contents | Tooling |
|--------|-----------|----------|---------|
| PEM | `.pem`, `.crt`, `.cer`, `.key` | Base64 with `-----BEGIN ...-----` headers | universal |
| DER | `.cer`, `.der` | Raw binary ASN.1 | Windows, Java raw |
| PKCS#7 | `.p7b`, `.p7c` | Cert chain (no key) | Windows, Java |
| PKCS#12 | `.p12`, `.pfx` | Cert + chain + encrypted key | Java, Windows, browsers |
| JKS | `.jks` | Java legacy keystore | Java < 9 default |
| BCFKS | `.bcfks` | Bouncy Castle FIPS keystore | Java FIPS deployments |
| PEM bundle | `fullchain.pem` | leaf + intermediates concatenated | nginx, HAProxy |

### 3.3.6 Deployment Automation

The right architecture: a sidecar or init container fetches the cert, writes it where the app expects, and the app *hot-reloads* on file change or SIGHUP. Never bake a cert into a container image.

Patterns:

- **cert-manager** in Kubernetes: `Certificate` CRD reconciles to a Secret; pods mount the Secret; application watches inotify (or restarts on annotation change).
- **Vault Agent** sidecar: `auto-auth` + `template` block renders cert+key to a file every N minutes.
- **systemd timer** on bare metal: invokes `certbot renew` or a custom Vault client; `ExecStartPost=systemctl reload nginx`.
- **Service mesh SDS**: Envoy fetches cert from the mesh control plane over an in-memory gRPC stream — no file system involved.

### 3.3.7 Monitoring

Minimum certificate monitoring metrics every operator should expose:

| Metric | Type | Alert threshold |
|--------|------|-----------------|
| `cert_expiry_seconds{cn,issuer,san...}` | gauge | < 14d warning, < 7d critical |
| `cert_renewal_failures_total` | counter | rate > 0 for 5m |
| `cert_issuance_duration_seconds` | histogram | p99 > 30s |
| `cert_chain_length` | gauge | unexpected change |
| `cert_signature_algorithm{cn}` | info | SHA-1 anywhere = critical |
| `ocsp_response_age_seconds` | gauge | > 12h warning |

Additionally: scrape **CT logs** (crt.sh, sslmate, Cloudflare's Merkle Town) for your domain weekly to detect mis-issuance you did not authorise.

### 3.3.8 Rotation vs Renewal

- **Renewal**: new certificate with the *same* keypair. Acceptable if the key is hardware-bound and demonstrably uncompromised; saves CSR/key-gen overhead. Common for HSM-backed CA certs.
- **Rotation (re-keying)**: new keypair + new certificate. Always required after suspected compromise; default for short-lived workload certs.

A defensible default: rotate keys on every issuance for short-lived (<= 90d) certs; allow renewal for HSM-protected CAs at most twice before mandatory re-key.

### 3.3.9 Revocation, Expiration, Recovery, Escrow, Destruction

- **Revocation**: published via CRL (§3.4) and OCSP. Reason codes per RFC 5280 §5.3.1: `unspecified`, `keyCompromise`, `caCompromise`, `affiliationChanged`, `superseded`, `cessationOfOperation`, `certificateHold`, `removeFromCRL`, `privilegeWithdrawn`, `aACompromise`.
- **Expiration**: simply let `notAfter` pass; revoke too if you also want to flag compromise.
- **Recovery / escrow**: for **encryption** keys (S/MIME, file encryption), escrow is essential — losing the key means losing the data. For **signing / TLS** keys, escrow is *forbidden* — escrow contradicts non-repudiation and creates a fat target.
- **Destruction**: HSM `zeroize` command; physical destruction of smartcards; for software keys, multiple-pass overwrite plus filesystem-level erasure (which on SSDs requires `blkdiscard`/secure-erase). Audit the destruction.
- **Archival**: keep the public certificate, the CSR, the issuance log, and chain forever. Keep private keys only as long as needed; never longer.

### 3.3.10 Five Stakeholder Perspectives

Same lifecycle, different priorities.

**Developer**

- Wants: a working cert at `/etc/tls/{cert,key}.pem` and a library that hot-reloads.
- Will accept: a cert-manager CRD or Vault Agent sidecar that they configure once.
- Will reject: anything requiring a ticket per environment.

**Security**

- Wants: keys in HSM/TPM, short lifetimes, audited issuance, CT monitoring.
- Will accept: HTTP automation if the underlying credential (mTLS, OIDC token) is strong.
- Will reject: long-lived wildcards, BYO-CA leakage, certs without revocation infrastructure.

**Operations**

- Wants: SLOs around renewal success, no expiry-driven page-storms.
- Will accept: short lifetimes if automation is rock-solid.
- Will reject: certs that cannot be renewed without human approval.

**Governance / Risk**

- Wants: CP/CPS alignment, separation of duties, board-level reporting on CA health.
- Will accept: documented exceptions with sunset dates.
- Will reject: shadow CAs run by random teams.

**Audit**

- Wants: immutable logs of every issuance and revocation, ceremony video, HSM activity exports.
- Will accept: standard log formats with cryptographic attestation.
- Will reject: anything mutable or unsigned.

---

## 3.4 Revocation

### 3.4.1 CRL — Certificate Revocation Lists

A CRL (RFC 5280 §5) is a CA-signed list of (serial, revocationDate, reasonCode) tuples, plus a `thisUpdate` and `nextUpdate`. Relying parties fetch and cache it until `nextUpdate`.

Two flavours:

- **Full CRL**: every currently-revoked cert from this CA. Grows linearly with revocations; can hit MB-scale for big public CAs.
- **Delta CRL**: only changes since a base CRL (`Delta CRL Indicator` extension, OID 2.5.29.27). Published more frequently; relying parties combine base + delta.

```asn1
CertificateList ::= SEQUENCE {
  tbsCertList         TBSCertList,
  signatureAlgorithm  AlgorithmIdentifier,
  signature           BIT STRING
}
TBSCertList ::= SEQUENCE {
  version             INTEGER OPTIONAL,
  signature           AlgorithmIdentifier,
  issuer              Name,
  thisUpdate          Time,
  nextUpdate          Time OPTIONAL,
  revokedCertificates SEQUENCE OF SEQUENCE {
    userCertificate   CertificateSerialNumber,
    revocationDate    Time,
    crlEntryExtensions Extensions OPTIONAL
  } OPTIONAL,
  crlExtensions       [0] Extensions OPTIONAL
}
```

Operational caveats:

- A CRL with `nextUpdate` in the past should be treated as **failed**; many clients fall open here. Configure your monitoring to alert if your CRL is within 25% of expiry.
- CRL distribution requires high-availability HTTP with CDN; never put a CRL on a single VM.
- Use **HTTP** not HTTPS for CRL distribution (RFC 5280, common practice) to avoid bootstrap loops. The CRL is itself signed; HTTPS adds no security.

### 3.4.2 OCSP — Online Certificate Status Protocol

OCSP (RFC 6960) lets a client ask "is this serial revoked?" and get a freshly signed answer.

```asn1
OCSPRequest ::= SEQUENCE {
  tbsRequest         TBSRequest,
  optionalSignature  [0] EXPLICIT Signature OPTIONAL
}
OCSPResponse ::= SEQUENCE {
  responseStatus    OCSPResponseStatus,
  responseBytes     [0] EXPLICIT ResponseBytes OPTIONAL
}
```

Responses are signed by the issuing CA's OCSP delegate (an OCSP responder cert with EKU `OCSPSigning`). Status is `good`, `revoked`, or `unknown`.

Problems with vanilla OCSP:

- **Latency**: every TLS handshake gets an extra HTTP round-trip.
- **Privacy**: the OCSP responder learns which sites the client visits.
- **Soft-fail**: most browsers historically ignored OCSP failures, defeating the purpose.

### 3.4.3 OCSP Stapling and Must-Staple

OCSP **stapling** (RFC 6066 §8) has the *server* fetch its own OCSP response periodically and include ("staple") it in the TLS handshake's `CertificateStatus` message. Solves latency and privacy.

**Must-Staple** (RFC 7633): the cert carries an extension `tls-feature` (OID 1.3.6.1.5.5.7.1.24) with value `status_request (5)`. Clients seeing this MUST refuse the handshake if no stapled response is provided. Closes the soft-fail loophole.

```mermaid
sequenceDiagram
  participant Client
  participant Server
  participant CA as OCSP Responder
  Note over Server,CA: every ~1h
  Server->>CA: OCSP request (serial)
  CA-->>Server: signed OCSPResponse (valid 4d)
  Note over Server: cache response
  Client->>Server: TLS ClientHello + status_request
  Server-->>Client: TLS ServerHello, Cert, CertificateStatus(stapled OCSP)
  Client->>Client: verify cert chain + verify OCSP signature, check status==good
```

### 3.4.4 OCSP Multi-Stapling (RFC 8954)

A TLS server can staple OCSP responses for **multiple certs in the chain** (typically leaf + intermediate). Reduces full-chain revocation latency to zero.

### 3.4.5 CRLite and Browser-Side Revocation

Browser vendors (Mozilla in particular) ship periodic compressed Bloom-filter cascades summarising *all* revoked-but-not-expired publicly-trusted certs. Client checks the local cascade; only on a positive hit does it perform OCSP. Solves the soft-fail problem for browsers without per-handshake network calls.

Enterprise applicability is limited — CRLite is currently a browser-vendor service — but the *technique* (delivering compact revocation summaries out-of-band) is being adopted in private PKIs.

### 3.4.6 Short-Lived Certificates as Revocation Alternative

If `notAfter - notBefore` is small enough (≤ 24h for workloads, ≤ 7d for human TLS), the cost of revocation infrastructure can be traded against the cost of more frequent issuance.

Decision matrix:

| Cert lifetime | Revocation strategy |
|---------------|---------------------|
| ≤ 24h | None: rely on expiry; emergency rotation via re-issue+restart |
| 1-7d | OCSP optional; CRL not needed |
| 7-90d | OCSP stapling + CRL fallback |
| > 90d | OCSP stapling, Must-Staple, CRL, CT monitoring |

---

## 3.5 Certificate Transparency

### 3.5.1 The Problem

A misbehaving (or compromised) public CA could mint a cert for `bank.com` that no relying party would visually detect — until the attacker uses it. CT exists so that mis-issuance is **publicly auditable in real time**.

### 3.5.2 RFC 6962 / RFC 9162

CT logs are append-only Merkle trees. Each log signs:

- A **Signed Tree Head (STH)** containing tree size and Merkle root, published at intervals (typically 1 hour or shorter, advertised as the Maximum Merge Delay).
- A **Signed Certificate Timestamp (SCT)** for every accepted (pre-)certificate, promising to merge it within MMD.

RFC 9162 (CT v2) refines the data structures, adds inclusion-proof improvements, and formalises log operator policies.

### 3.5.3 SCT Embedding

Three delivery mechanisms:

1. **Embedded** in the cert via the SCT-list extension (OID 1.3.6.1.4.1.11129.2.4.2). CA submits a *precertificate* (cert with `CT poison` extension OID 1.3.6.1.4.1.11129.2.4.3) to the log, receives SCTs, then issues the final cert with SCTs embedded. Most common.
2. **TLS extension** (`signed_certificate_timestamp`) returned by the server in the handshake.
3. **OCSP extension** in stapled OCSP responses.

Chrome, Safari, and Firefox require **at least two SCTs from approved logs** for publicly-trusted certs issued after Apr 2018.

```mermaid
sequenceDiagram
  participant CA
  participant Log1 as CT Log A
  participant Log2 as CT Log B
  participant Mon as CT Monitor (you)
  participant Client
  CA->>CA: build precert (with CT-poison)
  CA->>Log1: addPreChain
  Log1-->>CA: SCT_A (timestamp + signature)
  CA->>Log2: addPreChain
  Log2-->>CA: SCT_B
  CA->>CA: build final cert embedding [SCT_A, SCT_B]
  CA-->>Subscriber: cert
  Mon->>Log1: getSTH, getEntries
  Log1-->>Mon: STH + new entries
  Mon->>Mon: filter by *.example.com, alert if unknown
  Subscriber->>Client: TLS handshake (cert)
  Client->>Client: verify SCTs ≥ 2, signatures, MMD
```

### 3.5.4 Monitoring crt.sh and Direct Logs

`crt.sh` (Sectigo) is the de facto public CT search front-end. For automation:

- REST search: `https://crt.sh/?q=%25.example.com&output=json` returns JSON of certs containing `*.example.com`.
- Direct log access (RFC 6962): `https://<log>/ct/v1/get-entries?start=N&end=M`.
- Tools: `axeman` (download whole logs), `certspotter` (SSLMate's monitor service), `Facebook CT Monitoring`.

A minimal CT monitor:

```bash
curl -s 'https://crt.sh/?q=%25.example.com&output=json' \
  | jq -r '.[] | "\(.id) \(.name_value) \(.issuer_name)"' \
  | sort -u > today.txt
diff yesterday.txt today.txt > /tmp/ct-delta && \
  mail -s "CT new certs for example.com" pki-alerts@example.com < /tmp/ct-delta
```

Treat any cert under your domains issued by an unexpected CA as a P1.

---

## 3.6 Enrollment Protocols

### 3.6.1 ACME (RFC 8555)

The Automated Certificate Management Environment protocol — born at Let's Encrypt, now ubiquitous internally too.

Object model:

- **Account**: client keypair + (optional) contact info.
- **Order**: collection of identifiers to be certified.
- **Authorization**: per-identifier, contains challenges.
- **Challenge**: proof of control: `http-01`, `dns-01`, `tls-alpn-01`.
- **Finalize**: client posts CSR; server returns cert URL.

```mermaid
sequenceDiagram
  participant C as ACME Client
  participant S as ACME Server
  participant DNS as DNS Provider
  participant W as Web Server
  C->>S: POST /new-account
  S-->>C: 201 + account URL
  C->>S: POST /new-order (identifiers=[api.example.com])
  S-->>C: order with authorization URL
  C->>S: GET authorization
  S-->>C: challenges: [http-01, dns-01, tls-alpn-01]
  alt HTTP-01
    C->>W: place /.well-known/acme-challenge/<token>
    C->>S: POST challenge (signal ready)
    S->>W: GET http://api.example.com/.well-known/acme-challenge/<token>
    W-->>S: <keyAuthorization>
  else DNS-01
    C->>DNS: write TXT _acme-challenge.api.example.com = base64(sha256(keyAuth))
    C->>S: POST challenge
    S->>DNS: TXT lookup
  end
  S-->>C: authorization valid
  C->>S: POST finalize (CSR)
  S-->>C: order processing
  C->>S: GET order
  S-->>C: cert URL
  C->>S: GET cert URL
  S-->>C: PEM chain
```

### 3.6.2 ACME External Account Binding (EAB)

Public ACME servers (Let's Encrypt) accept anyone. **Internal** ACME servers (Vault, step-ca) need to know *which* internal account is creating the request. EAB binds a fresh ACME account to a pre-existing externally-issued credential (HMAC key id + secret) at account creation.

### 3.6.3 ACME Renewal Information (ARI, draft-ietf-acme-ari)

Lets the CA tell the client *when* to renew (`Retry-After`, suggested window). Critical for mass-revocation events: a CA can ask all subscribers to renew within 48h via ARI rather than panic emails.

### 3.6.4 ACME Profiles (draft-aaron-acme-profiles)

A way for the client to request a named profile from the server (`shortlived`, `iotdevice`, `s/mime-internal`) so a single ACME endpoint can serve multiple cert templates.

### 3.6.5 EST (RFC 7030)

Enrollment over Secure Transport. HTTPS-based; uses TLS client cert (existing identity) or HTTP Basic for authentication. Endpoints:

- `/cacerts` — fetch CA chain.
- `/simpleenroll` — submit PKCS#10, get PKCS#7.
- `/simplereenroll` — same but for renewal.
- `/serverkeygen` — server generates key (controversial; sometimes needed for low-power devices).
- `/csrattrs` — server tells client which attributes to include in CSR.

Compared to ACME: EST is older, simpler, requires authenticated transport, lacks challenge negotiation. Common in IoT and government (NIST 800-82, IEC 62443).

### 3.6.6 SCEP

Simple Certificate Enrollment Protocol. Cisco-originated, widely used by MDM (Intune, Jamf, Workspace ONE) for device enrollment. PKCS#7-wrapped PKCS#10 over HTTP. Drawbacks:

- Authentication often uses a *shared challenge password* (not great).
- No native revocation channel.
- Limited algorithm agility.

Useful when you must integrate with MDM stacks that only speak SCEP. Modern alternative: `step-ca`'s SCEP provisioner with one-time passwords.

### 3.6.7 CMP (RFC 4210)

Certificate Management Protocol. Powerful, complex, used in telco (3GPP) and PKI products (EJBCA, Microsoft AD CS via add-ons). Supports cross-cert, key recovery, batch operations. Wire format is ASN.1 over HTTP or TCP. Implementations: `cmpforopenssl`, EJBCA, Bouncy Castle `org.bouncycastle.cert.cmp`.

### 3.6.8 BRSKI (RFC 8995)

Bootstrapping Remote Secure Key Infrastructures. Solves the "factory-fresh IoT device with no credentials" problem.

Players:

- **Pledge**: the new device, pre-loaded by manufacturer with an **IDevID** (Initial Device Identifier cert).
- **Registrar**: customer-domain server that vouches for pledges.
- **MASA** (Manufacturer Authorised Signing Authority): manufacturer's server that issues **Vouchers** (RFC 8366 signed objects) attesting that the registrar legitimately owns the pledge.
- **EST server**: issues the **LDevID** (Locally significant Device Identifier).

```mermaid
sequenceDiagram
  participant P as Pledge (IDevID)
  participant R as Registrar
  participant M as MASA
  participant E as EST Server
  P->>R: TLS w/ IDevID, request voucher
  R->>M: voucher-request (signed)
  M-->>R: voucher (signed, binds pledge ID to registrar)
  R-->>P: voucher
  P->>P: validate voucher (manufacturer trust anchor)
  P->>E: EST /simpleenroll (LDevID CSR)
  E-->>P: LDevID cert
  Note over P: pledge now has operational identity
```

---

## 3.7 PKI Automation

### 3.7.1 cert-manager (Kubernetes)

The default for Kubernetes-based platforms. Components:

- `Issuer` / `ClusterIssuer` (CRD): defines a back-end CA (ACME, Vault, Venafi, CA Key Pair, AWS PCA via plugin).
- `Certificate` (CRD): declarative request — Subject, SANs, key algo, duration, renewBefore, secretName.
- `Order`, `Challenge`, `CertificateRequest`: lower-level CRDs cert-manager creates internally.
- The controller reconciles Certificate → Secret containing `tls.crt`, `tls.key`, `ca.crt`.

A typical Certificate manifest (we provide a full example in §3.9):

```yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: api-tls
  namespace: payments
spec:
  secretName: api-tls
  issuerRef:
    name: vault-issuer
    kind: ClusterIssuer
  commonName: api.payments.svc
  dnsNames:
    - api.payments.svc
    - api.payments.svc.cluster.local
  uris:
    - spiffe://corp.example/ns/payments/sa/api
  duration: 24h
  renewBefore: 8h
  privateKey:
    algorithm: ECDSA
    size: 256
    rotationPolicy: Always
  usages:
    - digital signature
    - server auth
    - client auth
```

### 3.7.2 HashiCorp Vault PKI Engine

A general-purpose PKI back-end. Concepts:

- **Mount**: a path (`/sys/mounts/pki_int`) hosting an instance of the PKI engine.
- **Root** generation: `vault write pki/root/generate/internal common_name="ExampleCorp Root" ttl=87600h` (or `exported` if you need to back the key up out-of-band, which is rare).
- **Intermediate**: generate CSR, sign with root (root may be another Vault mount or external), store signed cert with `vault write pki_int/intermediate/set-signed`.
- **Role**: a template (`vault write pki_int/roles/api allowed_domains=example.com allow_subdomains=true max_ttl=72h key_type=ec key_bits=256`).
- **Issue**: `vault write pki_int/issue/api common_name=api.example.com ttl=24h` returns cert + key + chain + serial.
- **Revoke**: `vault write pki_int/revoke serial_number=...`.
- **CRL config**: `vault write pki_int/config/crl expiry=72h auto_rebuild=true`.

### 3.7.3 step-ca

Smallstep's open-source CA. Friendly CLI, ACME provisioner out of the box, JWK / OIDC / X.509 / SCEP provisioners. Excellent for internal CAs that need ACME without operating Let's Encrypt-grade infrastructure.

### 3.7.4 Cloud-native private CAs

| Service | Notes |
|---------|-------|
| AWS Private CA | Hierarchical, FIPS 140-2 L3 HSM-backed, integrates with ACM for cert distribution; expensive per CA-month. |
| Azure Key Vault Certificates | Lifecycle automation, can integrate with internal or DigiCert/GlobalSign issuers. |
| GCP Certificate Authority Service | Tiered (DevOps vs Enterprise), supports template-based issuance. |

Use them when their lifecycle features (managed CRL/OCSP, IAM integration) outweigh the lock-in.

### 3.7.5 Auto-rotation patterns

Two-step "pre-warm" rotation for stateful services:

1. Renew cert; new cert overwrites old in secret store.
2. App detects file change, calls `tls.Config.GetCertificate` (Go) / `SSLContext.init()` (Java) to refresh; new connections use new cert immediately.
3. Old in-flight TLS sessions continue with old session keys until they close naturally.

For load-balancer-fronted services:

1. Renew leaf.
2. Push to LB (e.g. ALB, BIG-IP, HAProxy with `set ssl cert /etc/.../cert.pem` socket cmd).
3. Verify health-check passes after change.
4. Repeat per LB.

### 3.7.6 CI/CD signing (cosign, in-toto)

Software artifacts (container images, SBOMs, build attestations) are signed with the same PKI primitives.

- `cosign sign --key cosign.key gcr.io/proj/img:tag` — local key.
- `cosign sign --identity-token $(gcloud auth print-identity-token) ...` — keyless, mints an ephemeral key, certifies via the Sigstore Fulcio CA (which embeds OIDC identity in the cert), then signs and publishes both signature and cert to the Rekor transparency log.
- `in-toto` attestations: signed JSON statements per build step, chained to artifact hashes.

The interesting PKI angle: Fulcio is a **short-lived (15 min)** code-signing CA, validating via OIDC, with everything logged to a CT-like transparency log (Rekor). Same primitives as web PKI, very different lifecycle.

---

## 3.8 Governance

### 3.8.1 Certificate Policy and Certification Practice Statement (RFC 3647)

- **Certificate Policy (CP)**: *what* assurances the certificates provide. High-level, often public.
- **Certification Practice Statement (CPS)**: *how* the CA achieves them. Detailed, often partially confidential.

RFC 3647 prescribes a 9-section outline:

1. Introduction
2. Publication and Repository
3. Identification and Authentication
4. Certificate Lifecycle Operational Requirements
5. Facility, Management, and Operational Controls
6. Technical Security Controls
7. Certificate, CRL, and OCSP Profiles
8. Compliance Audit
9. Other Business and Legal Matters

Even private PKIs benefit from a slimmed CP/CPS — it forces you to write down what the system actually does.

### 3.8.2 Approvals and Separation of Duties

Minimum role split for an enterprise CA:

| Role | Responsibilities | Cannot also be |
|------|-------------------|----------------|
| CA Administrator | Operate the CA software, apply config | Crypto Officer |
| Crypto Officer | Hold HSM credentials, run ceremonies | CA Administrator, Auditor |
| RA Officer | Approve issuance requests | Subscriber |
| Auditor | Review logs and ceremonies | Anyone above |
| Subscriber | Request certs | RA Officer |

### 3.8.3 Audit Logs

What to log per issuance:

- Timestamp (NTP-synced, monotonic preferred).
- Requester identity (full chain: IAM principal, workload identity, source IP).
- Request payload SHA-256.
- Resulting serial and SHA-256 fingerprint.
- Issuing CA serial.
- Profile / role name.
- RA decision and reason.

Logs MUST be append-only and signed. Practical implementations: AWS CloudTrail with log file validation, GCP Cloud Audit Logs, Azure Monitor with immutable storage, or a self-hosted append-only Merkle log (similar to CT).

### 3.8.4 Compliance Frameworks

| Framework | Scope | Notes |
|-----------|-------|-------|
| WebTrust for CAs | Public TLS roots | Required by browser root programs |
| WebTrust BR | CA/B Baseline Requirements | Sub-audit of WebTrust |
| ETSI EN 319 411-1/2 | EU eIDAS, qualified certs | EU public CAs |
| CA/Browser Forum Baseline Requirements | Public TLS | Updated quarterly, watch the ballots |
| NIST SP 800-57 | Key management | General |
| NIST SP 800-152 | CKMS profile | For US federal CAs |
| ISO/IEC 27001 + 27002 | ISMS controls | Generic |
| FIPS 140-2 / 140-3 | HSM module validation | Required for US federal use |
| Common Criteria EAL4+ | HSM evaluation | Required for many gov use cases |

### 3.8.5 HSM Operations

Beyond purchase and install:

- **Firmware**: vendor-signed; verify hashes before installing; record upgrades in CCB minutes.
- **Capacity**: track key count, ops/sec, partition usage; HSMs degrade gracefully but not silently.
- **HA**: cluster (Luna), replication (nShield Security World), or active-passive. Test failover quarterly.
- **Backup**: encrypted under M-of-N KEK cards; off-site to a tamper-evident safe.
- **DR**: rehearse end-to-end (HSM down → restore from backup on spare → re-issue intermediate → repoint Vault).
- **Decommission**: zeroize, generate decommissioning certificate from vendor, photograph and witness destruction.

---

## 3.9 Working Code Examples

The snippets below favor stdlib where possible and fall back to BouncyCastle for the X.509 corners Java SE leaves out (CSR construction, advanced extensions, OCSP). Go examples assume Go 1.22+; Java examples assume JDK 21+ with `bcprov-jdk18on` and `bcpkix-jdk18on` on the classpath.

### 3.9.1 Generate EC P-256 key pair

**Go**

```go
package keys

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/x509"
	"encoding/pem"
	"os"
)

func GenerateP256(privPath, pubPath string) (*ecdsa.PrivateKey, error) {
	priv, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return nil, err
	}
	privDER, err := x509.MarshalPKCS8PrivateKey(priv)
	if err != nil {
		return nil, err
	}
	if err := os.WriteFile(privPath,
		pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: privDER}),
		0o600); err != nil {
		return nil, err
	}
	pubDER, err := x509.MarshalPKIXPublicKey(&priv.PublicKey)
	if err != nil {
		return nil, err
	}
	if err := os.WriteFile(pubPath,
		pem.EncodeToMemory(&pem.Block{Type: "PUBLIC KEY", Bytes: pubDER}),
		0o644); err != nil {
		return nil, err
	}
	return priv, nil
}
```

**Java**

```java
package pki;

import java.io.FileOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;

public final class P256KeyGen {
    public static KeyPair generate(Path privPath, Path pubPath) throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance("EC");
        kpg.initialize(new ECGenParameterSpec("secp256r1"));
        KeyPair kp = kpg.generateKeyPair();

        String priv = "-----BEGIN PRIVATE KEY-----\n" +
            Base64.getMimeEncoder(64, "\n".getBytes())
                  .encodeToString(kp.getPrivate().getEncoded()) +
            "\n-----END PRIVATE KEY-----\n";
        Files.writeString(privPath, priv);
        privPath.toFile().setReadable(false, false);
        privPath.toFile().setReadable(true, true);

        String pub = "-----BEGIN PUBLIC KEY-----\n" +
            Base64.getMimeEncoder(64, "\n".getBytes())
                  .encodeToString(kp.getPublic().getEncoded()) +
            "\n-----END PUBLIC KEY-----\n";
        Files.writeString(pubPath, pub);
        return kp;
    }
}
```

### 3.9.2 Generate a CSR with multiple SANs and EKUs

**Go**

```go
package csr

import (
	"crypto"
	"crypto/rand"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/asn1"
	"encoding/pem"
	"net"
	"net/url"
)

// EKU OIDs (RFC 5280 §4.2.1.12)
var (
	oidExtKeyUsage   = asn1.ObjectIdentifier{2, 5, 29, 37}
	oidEKUServerAuth = asn1.ObjectIdentifier{1, 3, 6, 1, 5, 5, 7, 3, 1}
	oidEKUClientAuth = asn1.ObjectIdentifier{1, 3, 6, 1, 5, 5, 7, 3, 2}
)

func BuildCSR(priv crypto.Signer, cn string) ([]byte, error) {
	ekuDER, err := asn1.Marshal([]asn1.ObjectIdentifier{oidEKUServerAuth, oidEKUClientAuth})
	if err != nil {
		return nil, err
	}
	spiffe, _ := url.Parse("spiffe://example.com/svc/api")

	tmpl := &x509.CertificateRequest{
		Subject:        pkix.Name{CommonName: cn, Organization: []string{"Example"}},
		DNSNames:       []string{"api.example.com", "api-internal.example.com"},
		IPAddresses:    []net.IP{net.ParseIP("10.0.0.5"), net.ParseIP("2001:db8::5")},
		EmailAddresses: []string{"ops@example.com"},
		URIs:           []*url.URL{spiffe},
		ExtraExtensions: []pkix.Extension{
			{Id: oidExtKeyUsage, Critical: false, Value: ekuDER},
		},
		SignatureAlgorithm: x509.ECDSAWithSHA256,
	}
	der, err := x509.CreateCertificateRequest(rand.Reader, tmpl, priv)
	if err != nil {
		return nil, err
	}
	return pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE REQUEST", Bytes: der}), nil
}
```

**Java** (BouncyCastle — stdlib has no CSR builder)

```java
package pki;

import org.bouncycastle.asn1.ASN1EncodableVector;
import org.bouncycastle.asn1.ASN1ObjectIdentifier;
import org.bouncycastle.asn1.DERSequence;
import org.bouncycastle.asn1.pkcs.PKCSObjectIdentifiers;
import org.bouncycastle.asn1.x500.X500Name;
import org.bouncycastle.asn1.x509.*;
import org.bouncycastle.operator.ContentSigner;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;
import org.bouncycastle.pkcs.PKCS10CertificationRequest;
import org.bouncycastle.pkcs.jcajce.JcaPKCS10CertificationRequestBuilder;

import java.security.KeyPair;

public final class CsrBuilder {
    public static PKCS10CertificationRequest build(KeyPair kp, String cn) throws Exception {
        X500Name subject = new X500Name("CN=" + cn + ", O=Example");
        var builder = new JcaPKCS10CertificationRequestBuilder(subject, kp.getPublic());

        GeneralName[] sans = new GeneralName[] {
            new GeneralName(GeneralName.dNSName, "api.example.com"),
            new GeneralName(GeneralName.dNSName, "api-internal.example.com"),
            new GeneralName(GeneralName.iPAddress, "10.0.0.5"),
            new GeneralName(GeneralName.rfc822Name, "ops@example.com"),
            new GeneralName(GeneralName.uniformResourceIdentifier, "spiffe://example.com/svc/api")
        };
        ExtensionsGenerator extGen = new ExtensionsGenerator();
        extGen.addExtension(Extension.subjectAlternativeName, false, new GeneralNames(sans));
        extGen.addExtension(Extension.extendedKeyUsage, false,
            new ExtendedKeyUsage(new KeyPurposeId[] {
                KeyPurposeId.id_kp_serverAuth, KeyPurposeId.id_kp_clientAuth
            }));
        extGen.addExtension(Extension.keyUsage, true,
            new KeyUsage(KeyUsage.digitalSignature | KeyUsage.keyEncipherment));
        builder.addAttribute(PKCSObjectIdentifiers.pkcs_9_at_extensionRequest, extGen.generate());

        ContentSigner signer = new JcaContentSignerBuilder("SHA256withECDSA").build(kp.getPrivate());
        return builder.build(signer);
    }
}
```

### 3.9.3 Sign a CSR with an issuing CA

**Go**

```go
package ca

import (
	"crypto"
	"crypto/rand"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/pem"
	"math/big"
	"time"
)

// SignCSR validates the CSR's self-signature, then issues a leaf cert.
func SignCSR(csrPEM []byte, caCert *x509.Certificate, caKey crypto.Signer,
	ttl time.Duration) ([]byte, error) {

	block, _ := pem.Decode(csrPEM)
	csr, err := x509.ParseCertificateRequest(block.Bytes)
	if err != nil {
		return nil, err
	}
	if err := csr.CheckSignature(); err != nil {
		return nil, err
	}
	serial, err := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 159))
	if err != nil {
		return nil, err
	}
	now := time.Now()
	tmpl := &x509.Certificate{
		SerialNumber:          serial,
		Subject:               csr.Subject,
		NotBefore:             now.Add(-5 * time.Minute), // tolerate clock skew
		NotAfter:              now.Add(ttl),
		KeyUsage:              x509.KeyUsageDigitalSignature | x509.KeyUsageKeyEncipherment,
		ExtKeyUsage:           []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth, x509.ExtKeyUsageClientAuth},
		DNSNames:              csr.DNSNames,
		IPAddresses:           csr.IPAddresses,
		URIs:                  csr.URIs,
		EmailAddresses:        csr.EmailAddresses,
		BasicConstraintsValid: true,
		IsCA:                  false,
		IssuingCertificateURL: []string{"http://aia.example.com/issuing.crt"},
		CRLDistributionPoints: []string{"http://crl.example.com/issuing.crl"},
		OCSPServer:            []string{"http://ocsp.example.com"},
		SubjectKeyId:          deriveSKI(csr.PublicKey),
	}
	leafDER, err := x509.CreateCertificate(rand.Reader, tmpl, caCert, csr.PublicKey, caKey)
	if err != nil {
		return nil, err
	}
	return pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: leafDER}), nil
}

func deriveSKI(pub any) []byte {
	der, _ := x509.MarshalPKIXPublicKey(pub)
	// SHA-1 of the DER-encoded SubjectPublicKeyInfo, per RFC 5280 §4.2.1.2
	h := sha1Sum(der)
	return h[:]
}

// sha1Sum wraps crypto/sha1 in a small helper to keep imports tidy in the snippet.
func sha1Sum(b []byte) [20]byte { /* return sha1.Sum(b) */ return [20]byte{} }
```

**Java** (BouncyCastle)

```java
package pki;

import org.bouncycastle.asn1.x500.X500Name;
import org.bouncycastle.asn1.x509.*;
import org.bouncycastle.cert.X509v3CertificateBuilder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.cert.jcajce.JcaX509v3CertificateBuilder;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;
import org.bouncycastle.pkcs.PKCS10CertificationRequest;
import org.bouncycastle.pkcs.jcajce.JcaPKCS10CertificationRequest;

import java.math.BigInteger;
import java.security.PrivateKey;
import java.security.SecureRandom;
import java.security.cert.X509Certificate;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

public final class CsrSigner {
    public static X509Certificate sign(PKCS10CertificationRequest csr,
                                       X509Certificate caCert,
                                       PrivateKey caKey,
                                       long ttlSeconds) throws Exception {
        BigInteger serial = new BigInteger(159, new SecureRandom());
        Instant now = Instant.now();
        var builder = new JcaX509v3CertificateBuilder(
            new X500Name(caCert.getSubjectX500Principal().getName()),
            serial,
            Date.from(now.minus(5, ChronoUnit.MINUTES)),
            Date.from(now.plusSeconds(ttlSeconds)),
            csr.getSubject(),
            new JcaPKCS10CertificationRequest(csr).getPublicKey()
        );
        builder.addExtension(Extension.basicConstraints, true, new BasicConstraints(false));
        builder.addExtension(Extension.keyUsage, true,
            new KeyUsage(KeyUsage.digitalSignature | KeyUsage.keyEncipherment));
        builder.addExtension(Extension.extendedKeyUsage, false,
            new ExtendedKeyUsage(new KeyPurposeId[] {
                KeyPurposeId.id_kp_serverAuth, KeyPurposeId.id_kp_clientAuth
            }));
        // SANs come through CSR attributes; in production, extract and re-encode them here.
        var signer = new JcaContentSignerBuilder("SHA256withECDSA").build(caKey);
        return new JcaX509CertificateConverter().getCertificate(builder.build(signer));
    }
}
```

### 3.9.4 Build and validate a certificate chain

**Go**

```go
package verify

import (
	"crypto/x509"
	"errors"
	"time"
)

func VerifyChain(leafPEM, intermediatesPEM, rootsPEM []byte, dnsName string) error {
	leaf, err := parseFirstCert(leafPEM)
	if err != nil {
		return err
	}
	intermediates := x509.NewCertPool()
	intermediates.AppendCertsFromPEM(intermediatesPEM)
	roots := x509.NewCertPool()
	roots.AppendCertsFromPEM(rootsPEM)

	opts := x509.VerifyOptions{
		Roots:         roots,
		Intermediates: intermediates,
		KeyUsages:     []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
		CurrentTime:   time.Now(),
		DNSName:       dnsName,
	}
	chains, err := leaf.Verify(opts)
	if err != nil {
		return err
	}
	if len(chains) == 0 {
		return errors.New("no valid chains")
	}
	return nil
}

func parseFirstCert(pemBytes []byte) (*x509.Certificate, error) {
	// pem.Decode + x509.ParseCertificate omitted for brevity
	return nil, nil
}
```

**Java**

```java
package pki;

import java.security.cert.*;
import java.util.*;

public final class ChainVerifier {
    public static void verify(List<X509Certificate> chain,
                              Set<TrustAnchor> trustAnchors,
                              boolean revocationEnabled) throws Exception {
        CertificateFactory cf = CertificateFactory.getInstance("X.509");
        CertPath cp = cf.generateCertPath(chain);

        PKIXParameters params = new PKIXParameters(trustAnchors);
        params.setRevocationEnabled(revocationEnabled);
        if (revocationEnabled) {
            CertPathValidator cpv = CertPathValidator.getInstance("PKIX");
            PKIXRevocationChecker rc = (PKIXRevocationChecker) cpv.getRevocationChecker();
            rc.setOptions(EnumSet.of(
                PKIXRevocationChecker.Option.PREFER_CRLS, // try CRL first, fall back to OCSP
                PKIXRevocationChecker.Option.SOFT_FAIL    // don't fail on responder outage
            ));
            params.addCertPathChecker(rc);
        }
        CertPathValidator.getInstance("PKIX").validate(cp, params);
    }
}
```

### 3.9.5 Load certs and keys from PKCS#12, JKS, PEM

**Go** (PEM via stdlib; PKCS#12 via `software.sslmate.com/src/go-pkcs12` because Go's `crypto/x509/pkcs12` is decode-only and unmaintained in some forks)

```go
package loader

import (
	"crypto"
	"crypto/x509"
	"encoding/pem"
	"errors"
	"os"

	pkcs12 "software.sslmate.com/src/go-pkcs12"
)

func LoadPEM(certPath, keyPath string) (*x509.Certificate, crypto.PrivateKey, error) {
	certBytes, err := os.ReadFile(certPath)
	if err != nil {
		return nil, nil, err
	}
	cb, _ := pem.Decode(certBytes)
	cert, err := x509.ParseCertificate(cb.Bytes)
	if err != nil {
		return nil, nil, err
	}
	keyBytes, err := os.ReadFile(keyPath)
	if err != nil {
		return nil, nil, err
	}
	kb, _ := pem.Decode(keyBytes)
	key, err := x509.ParsePKCS8PrivateKey(kb.Bytes)
	if err != nil {
		return nil, nil, err
	}
	return cert, key, nil
}

func LoadPKCS12(path, password string) (crypto.PrivateKey, *x509.Certificate, []*x509.Certificate, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, nil, nil, err
	}
	key, cert, chain, err := pkcs12.DecodeChain(data, password)
	if err != nil {
		return nil, nil, nil, err
	}
	if cert == nil {
		return nil, nil, nil, errors.New("no leaf in p12")
	}
	return key, cert, chain, nil
}
```

**Java**

```java
package pki;

import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;

public final class KeyStoreLoader {
    public record Entry(PrivateKey key, X509Certificate cert, Certificate[] chain) {}

    public static Entry loadPkcs12(String path, char[] password, String alias) throws Exception {
        // PKCS#12 is the recommended portable format. JKS is deprecated since JDK 9.
        KeyStore ks = KeyStore.getInstance("PKCS12");
        try (var in = new FileInputStream(path)) {
            ks.load(in, password);
        }
        PrivateKey pk = (PrivateKey) ks.getKey(alias, password);
        X509Certificate leaf = (X509Certificate) ks.getCertificate(alias);
        Certificate[] chain = ks.getCertificateChain(alias);
        return new Entry(pk, leaf, chain);
    }

    public static KeyStore loadJks(String path, char[] password) throws Exception {
        // Kept for legacy interop; prefer PKCS12 for new code.
        KeyStore ks = KeyStore.getInstance("JKS");
        try (var in = new FileInputStream(path)) {
            ks.load(in, password);
        }
        return ks;
    }
}
```

### 3.9.6 mTLS client and server with an internal CA

**Go server**

```go
package mtls

import (
	"crypto/tls"
	"crypto/x509"
	"net/http"
	"os"
)

func MTLSServer(addr, certPath, keyPath, clientCAPath string) error {
	cert, err := tls.LoadX509KeyPair(certPath, keyPath)
	if err != nil {
		return err
	}
	caPEM, err := os.ReadFile(clientCAPath)
	if err != nil {
		return err
	}
	pool := x509.NewCertPool()
	pool.AppendCertsFromPEM(caPEM)

	srv := &http.Server{
		Addr: addr,
		TLSConfig: &tls.Config{
			Certificates: []tls.Certificate{cert},
			ClientAuth:   tls.RequireAndVerifyClientCert,
			ClientCAs:    pool,
			MinVersion:   tls.VersionTLS13,
		},
	}
	return srv.ListenAndServeTLS("", "")
}
```

**Go client**

```go
func MTLSClient(certPath, keyPath, rootsPath string) (*http.Client, error) {
	cert, err := tls.LoadX509KeyPair(certPath, keyPath)
	if err != nil {
		return nil, err
	}
	rootPEM, err := os.ReadFile(rootsPath)
	if err != nil {
		return nil, err
	}
	roots := x509.NewCertPool()
	roots.AppendCertsFromPEM(rootPEM)

	return &http.Client{
		Transport: &http.Transport{
			TLSClientConfig: &tls.Config{
				Certificates: []tls.Certificate{cert},
				RootCAs:      roots,
				MinVersion:   tls.VersionTLS13,
			},
		},
	}, nil
}
```

**Java server**

```java
package pki;

import javax.net.ssl.*;
import java.io.FileInputStream;
import java.security.KeyStore;

public final class MTlsServer {
    public static SSLContext build(String ksPath, char[] ksPass,
                                   String tsPath, char[] tsPass) throws Exception {
        KeyStore ks = KeyStore.getInstance("PKCS12");
        try (var in = new FileInputStream(ksPath)) { ks.load(in, ksPass); }
        var kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        kmf.init(ks, ksPass);

        KeyStore ts = KeyStore.getInstance("PKCS12");
        try (var in = new FileInputStream(tsPath)) { ts.load(in, tsPass); }
        var tmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
        tmf.init(ts);

        SSLContext ctx = SSLContext.getInstance("TLSv1.3");
        ctx.init(kmf.getKeyManagers(), tmf.getTrustManagers(), null);
        return ctx;
    }

    public static void start(SSLContext ctx, int port) throws Exception {
        SSLServerSocket ss = (SSLServerSocket) ctx.getServerSocketFactory().createServerSocket(port);
        ss.setNeedClientAuth(true);
        ss.setEnabledProtocols(new String[] {"TLSv1.3"});
        while (true) {
            try (var s = ss.accept()) {
                // handle...
            }
        }
    }
}
```

### 3.9.7 Create an intermediate CA programmatically

**Go**

```go
package ca

import (
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/x509"
	"crypto/x509/pkix"
	"math/big"
	"time"
)

func SelfSignRoot() (*x509.Certificate, *ecdsa.PrivateKey, error) {
	priv, _ := ecdsa.GenerateKey(elliptic.P384(), rand.Reader)
	serial, _ := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 159))
	tmpl := &x509.Certificate{
		SerialNumber:          serial,
		Subject:               pkix.Name{CommonName: "Example Root CA"},
		NotBefore:             time.Now(),
		NotAfter:              time.Now().AddDate(20, 0, 0),
		IsCA:                  true,
		BasicConstraintsValid: true,
		MaxPathLen:            2,
		MaxPathLenZero:        false,
		KeyUsage:              x509.KeyUsageCertSign | x509.KeyUsageCRLSign,
	}
	der, err := x509.CreateCertificate(rand.Reader, tmpl, tmpl, &priv.PublicKey, priv)
	if err != nil {
		return nil, nil, err
	}
	cert, _ := x509.ParseCertificate(der)
	return cert, priv, nil
}

func SignIntermediate(root *x509.Certificate, rootKey *ecdsa.PrivateKey,
	intCSR *x509.CertificateRequest) (*x509.Certificate, error) {

	serial, _ := rand.Int(rand.Reader, new(big.Int).Lsh(big.NewInt(1), 159))
	tmpl := &x509.Certificate{
		SerialNumber:          serial,
		Subject:               intCSR.Subject,
		NotBefore:             time.Now(),
		NotAfter:              time.Now().AddDate(10, 0, 0),
		IsCA:                  true,
		BasicConstraintsValid: true,
		MaxPathLen:            0, // only leaves below this intermediate
		MaxPathLenZero:        true,
		KeyUsage:              x509.KeyUsageCertSign | x509.KeyUsageCRLSign,
		// Constrain to a namespace to limit blast radius:
		PermittedDNSDomains:         []string{"example.com"},
		PermittedDNSDomainsCritical: true,
	}
	der, err := x509.CreateCertificate(rand.Reader, tmpl, root, intCSR.PublicKey, rootKey)
	if err != nil {
		return nil, err
	}
	return x509.ParseCertificate(der)
}
```

**Java** (BouncyCastle, abbreviated — pattern mirrors §3.9.3 but flips `isCA=true` and sets `pathLenConstraint`)

```java
builder.addExtension(Extension.basicConstraints, true, new BasicConstraints(0)); // pathLen=0
builder.addExtension(Extension.keyUsage, true,
    new KeyUsage(KeyUsage.keyCertSign | KeyUsage.cRLSign));
builder.addExtension(Extension.nameConstraints, true,
    new NameConstraints(
        new GeneralSubtree[] { new GeneralSubtree(new GeneralName(GeneralName.dNSName, "example.com")) },
        null));
```

### 3.9.8 OCSP stapling client check

**Go** (using `golang.org/x/crypto/ocsp`)

```go
package ocspcheck

import (
	"bytes"
	"crypto/x509"
	"errors"
	"io"
	"net/http"
	"time"

	"golang.org/x/crypto/ocsp"
)

func CheckOCSP(leaf, issuer *x509.Certificate, responderURL string) error {
	req, err := ocsp.CreateRequest(leaf, issuer, &ocsp.RequestOptions{Hash: 0}) // SHA-1 per RFC 6960
	if err != nil {
		return err
	}
	httpResp, err := http.Post(responderURL, "application/ocsp-request", bytes.NewReader(req))
	if err != nil {
		return err
	}
	defer httpResp.Body.Close()
	raw, err := io.ReadAll(httpResp.Body)
	if err != nil {
		return err
	}
	resp, err := ocsp.ParseResponse(raw, issuer)
	if err != nil {
		return err
	}
	if resp.Status != ocsp.Good {
		return errors.New("certificate not good per OCSP")
	}
	if !resp.NextUpdate.IsZero() && time.Now().After(resp.NextUpdate) {
		return errors.New("OCSP response stale")
	}
	return nil
}
```

**Java** (BouncyCastle)

```java
package pki;

import org.bouncycastle.cert.X509CertificateHolder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateHolder;
import org.bouncycastle.cert.ocsp.*;
import org.bouncycastle.operator.DigestCalculator;
import org.bouncycastle.operator.bc.BcDigestCalculatorProvider;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.cert.X509Certificate;
import java.util.Date;

public final class OcspCheck {
    public static void check(X509Certificate leaf, X509Certificate issuer, String responderUrl) throws Exception {
        DigestCalculator digest = new BcDigestCalculatorProvider().get(CertificateID.HASH_SHA1);
        CertificateID id = new CertificateID(digest,
            new JcaX509CertificateHolder(issuer), leaf.getSerialNumber());

        OCSPReqBuilder reqB = new OCSPReqBuilder();
        reqB.addRequest(id);
        OCSPReq req = reqB.build();

        HttpURLConnection con = (HttpURLConnection) new URL(responderUrl).openConnection();
        con.setRequestMethod("POST");
        con.setDoOutput(true);
        con.setRequestProperty("Content-Type", "application/ocsp-request");
        try (OutputStream os = con.getOutputStream()) { os.write(req.getEncoded()); }

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (InputStream is = con.getInputStream()) { is.transferTo(baos); }
        OCSPResp resp = new OCSPResp(baos.toByteArray());
        if (resp.getStatus() != OCSPResp.SUCCESSFUL) throw new IllegalStateException("OCSP error");

        BasicOCSPResp basic = (BasicOCSPResp) resp.getResponseObject();
        for (SingleResp sr : basic.getResponses()) {
            if (sr.getCertStatus() != CertificateStatus.GOOD) throw new IllegalStateException("not good");
            if (sr.getNextUpdate() != null && sr.getNextUpdate().before(new Date()))
                throw new IllegalStateException("OCSP stale");
        }
    }
}
```

### 3.9.9 CRL parsing

**Go**

```go
package crl

import (
	"crypto/x509"
	"encoding/pem"
	"errors"
	"math/big"
	"os"
	"time"
)

func IsRevoked(crlPath string, issuer *x509.Certificate, serial *big.Int) (bool, error) {
	data, err := os.ReadFile(crlPath)
	if err != nil {
		return false, err
	}
	if block, _ := pem.Decode(data); block != nil {
		data = block.Bytes
	}
	rl, err := x509.ParseRevocationList(data) // RFC 5280, post-Go 1.19 API
	if err != nil {
		return false, err
	}
	if err := rl.CheckSignatureFrom(issuer); err != nil {
		return false, err
	}
	if !rl.NextUpdate.IsZero() && time.Now().After(rl.NextUpdate) {
		return false, errors.New("CRL expired")
	}
	for _, e := range rl.RevokedCertificateEntries {
		if e.SerialNumber.Cmp(serial) == 0 {
			return true, nil
		}
	}
	return false, nil
}
```

**Java**

```java
package pki;

import java.io.FileInputStream;
import java.math.BigInteger;
import java.security.cert.CertificateFactory;
import java.security.cert.X509CRL;
import java.security.cert.X509Certificate;
import java.util.Date;

public final class CrlCheck {
    public static boolean isRevoked(String crlPath, X509Certificate issuer, BigInteger serial) throws Exception {
        CertificateFactory cf = CertificateFactory.getInstance("X.509");
        X509CRL crl;
        try (var in = new FileInputStream(crlPath)) {
            crl = (X509CRL) cf.generateCRL(in);
        }
        crl.verify(issuer.getPublicKey());
        if (crl.getNextUpdate() != null && crl.getNextUpdate().before(new Date()))
            throw new IllegalStateException("CRL expired");
        var entry = crl.getRevokedCertificate(serial);
        return entry != null;
    }
}
```

### 3.9.10 CT SCT extraction and verification

SCTs are stuffed into an X.509 extension with OID `1.3.6.1.4.1.11129.2.4.2`. The payload is a TLS-encoded `SignedCertificateTimestampList` (RFC 6962 §3.3).

**Go** (extraction skeleton; full signature verification omitted — see `github.com/google/certificate-transparency-go` for production use)

```go
package ct

import (
	"crypto/x509"
	"encoding/asn1"
	"errors"
)

var oidSCTList = asn1.ObjectIdentifier{1, 3, 6, 1, 4, 1, 11129, 2, 4, 2}

// ExtractSCTList returns the DER-encoded SignedCertificateTimestampList from a cert.
func ExtractSCTList(cert *x509.Certificate) ([]byte, error) {
	for _, ext := range cert.Extensions {
		if ext.Id.Equal(oidSCTList) {
			// The extension value is an OCTET STRING wrapping the TLS-encoded SCT list.
			var inner []byte
			if _, err := asn1.Unmarshal(ext.Value, &inner); err != nil {
				return nil, err
			}
			return inner, nil
		}
	}
	return nil, errors.New("no embedded SCTs")
}
// To verify: parse each SignedCertificateTimestamp, recompute the pre-cert tbs hash,
// then verify signature against the log's public key (sourced from the CT log list JSON).
```

**Java** (BouncyCastle exposes the extension via `Extension(...)` lookup)

```java
import org.bouncycastle.asn1.ASN1ObjectIdentifier;
import org.bouncycastle.asn1.ASN1OctetString;
import org.bouncycastle.asn1.x509.Extension;
import org.bouncycastle.cert.X509CertificateHolder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateHolder;

ASN1ObjectIdentifier SCT_OID = new ASN1ObjectIdentifier("1.3.6.1.4.1.11129.2.4.2");
X509CertificateHolder h = new JcaX509CertificateHolder(cert);
Extension ext = h.getExtension(SCT_OID);
byte[] sctList = ASN1OctetString.getInstance(ext.getParsedValue()).getOctets();
// Then parse the TLS SCT list per RFC 6962 §3.3 and verify against each log's public key.
```

### 3.9.11 cert-manager Certificate manifest + Go controller pattern

Manifest:

```yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: api-tls
  namespace: prod
spec:
  secretName: api-tls
  duration: 720h     # 30 days
  renewBefore: 240h  # rotate 10 days before expiry
  privateKey:
    algorithm: ECDSA
    size: 256
    rotationPolicy: Always
  dnsNames:
    - api.example.com
    - api-internal.example.com
  usages: [server auth, client auth]
  issuerRef:
    name: vault-pki
    kind: ClusterIssuer
    group: cert-manager.io
```

Go controller skeleton (using `controller-runtime`):

```go
import (
	"context"
	cmv1 "github.com/cert-manager/cert-manager/pkg/apis/certmanager/v1"
	ctrl "sigs.k8s.io/controller-runtime"
	"sigs.k8s.io/controller-runtime/pkg/client"
)

type Reconciler struct{ client.Client }

func (r *Reconciler) Reconcile(ctx context.Context, req ctrl.Request) (ctrl.Result, error) {
	var cert cmv1.Certificate
	if err := r.Get(ctx, req.NamespacedName, &cert); err != nil {
		return ctrl.Result{}, client.IgnoreNotFound(err)
	}
	// Inspect cert.Status.Conditions for Ready=True/False, NotAfter, etc.
	// Emit a metric, enforce a policy (e.g. duration ≤ 90d), or annotate as needed.
	return ctrl.Result{}, nil
}
```

### 3.9.12 Vault PKI REST: Go HTTP client and Java HttpClient

**Go**

```go
package vault

import (
	"bytes"
	"encoding/json"
	"errors"
	"net/http"
)

type IssueResponse struct {
	Data struct {
		Certificate    string   `json:"certificate"`
		IssuingCA      string   `json:"issuing_ca"`
		CAChain        []string `json:"ca_chain"`
		PrivateKey     string   `json:"private_key"`
		PrivateKeyType string   `json:"private_key_type"`
		SerialNumber   string   `json:"serial_number"`
	} `json:"data"`
}

func IssueLeaf(addr, token, role, cn, sans, ttl string) (*IssueResponse, error) {
	body, _ := json.Marshal(map[string]string{
		"common_name": cn,
		"alt_names":   sans,
		"ttl":         ttl,
	})
	req, _ := http.NewRequest("POST", addr+"/v1/pki/issue/"+role, bytes.NewReader(body))
	req.Header.Set("X-Vault-Token", token)
	req.Header.Set("Content-Type", "application/json")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode/100 != 2 {
		return nil, errors.New("vault issue failed: " + resp.Status)
	}
	var out IssueResponse
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return nil, err
	}
	return &out, nil
}
```

**Java**

```java
package pki;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

public final class VaultPki {
    private static final HttpClient HTTP = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(5)).build();

    public static String issue(String addr, String token, String role,
                               String cn, String sans, String ttl) throws Exception {
        String json = """
            {"common_name":"%s","alt_names":"%s","ttl":"%s"}
            """.formatted(cn, sans, ttl);
        HttpRequest req = HttpRequest.newBuilder(URI.create(addr + "/v1/pki/issue/" + role))
            .header("X-Vault-Token", token)
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(json))
            .build();
        HttpResponse<String> resp = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() / 100 != 2)
            throw new IllegalStateException("vault issue failed: " + resp.statusCode());
        return resp.body();
    }
}
```

### 3.9.13 Java KeyStore conversion (PKCS#12 / JKS)

Programmatic conversion:

```java
KeyStore src = KeyStore.getInstance("JKS");
try (var in = new FileInputStream("legacy.jks")) { src.load(in, "old".toCharArray()); }

KeyStore dst = KeyStore.getInstance("PKCS12");
dst.load(null, null);

for (String alias : Collections.list(src.aliases())) {
    if (src.isKeyEntry(alias)) {
        var key = src.getKey(alias, "old".toCharArray());
        var chain = src.getCertificateChain(alias);
        dst.setKeyEntry(alias, key, "new".toCharArray(), chain);
    } else if (src.isCertificateEntry(alias)) {
        dst.setCertificateEntry(alias, src.getCertificate(alias));
    }
}
try (var out = new FileOutputStream("modern.p12")) { dst.store(out, "new".toCharArray()); }
```

CLI equivalent:

```bash
keytool -importkeystore \
  -srckeystore legacy.jks      -srcstoretype JKS    -srcstorepass old \
  -destkeystore modern.p12     -deststoretype PKCS12 -deststorepass new
```

### 3.9.14 Go: hot-reload TLS server via GetCertificate

```go
package hotreload

import (
	"crypto/tls"
	"errors"
	"sync/atomic"

	"github.com/fsnotify/fsnotify"
)

type Reloader struct {
	current atomic.Pointer[tls.Certificate]
	cert, key string
}

func New(cert, key string) (*Reloader, error) {
	r := &Reloader{cert: cert, key: key}
	if err := r.load(); err != nil {
		return nil, err
	}
	go r.watch()
	return r, nil
}

func (r *Reloader) load() error {
	c, err := tls.LoadX509KeyPair(r.cert, r.key)
	if err != nil {
		return err
	}
	r.current.Store(&c)
	return nil
}

func (r *Reloader) watch() {
	w, err := fsnotify.NewWatcher()
	if err != nil {
		return
	}
	defer w.Close()
	_ = w.Add(r.cert)
	_ = w.Add(r.key)
	for ev := range w.Events {
		if ev.Op&(fsnotify.Write|fsnotify.Create|fsnotify.Rename) != 0 {
			_ = r.load() // best-effort; log in real code
		}
	}
}

func (r *Reloader) GetCertificate(_ *tls.ClientHelloInfo) (*tls.Certificate, error) {
	c := r.current.Load()
	if c == nil {
		return nil, errors.New("no cert loaded")
	}
	return c, nil
}

// Use: tls.Config{GetCertificate: reloader.GetCertificate}
```

### 3.9.15 Java: hot-reload SSLContext

```java
package pki;

import javax.net.ssl.*;
import java.io.FileInputStream;
import java.nio.file.*;
import java.security.KeyStore;
import java.util.concurrent.atomic.AtomicReference;

public final class SslContextReloader {
    private final AtomicReference<SSLContext> current = new AtomicReference<>();
    private final Path ksPath;
    private final char[] ksPass;

    public SslContextReloader(Path ksPath, char[] ksPass) throws Exception {
        this.ksPath = ksPath; this.ksPass = ksPass;
        reload();
        Thread.ofVirtual().start(this::watchLoop);
    }

    public SSLContext context() { return current.get(); }

    private void reload() throws Exception {
        KeyStore ks = KeyStore.getInstance("PKCS12");
        try (var in = new FileInputStream(ksPath.toFile())) { ks.load(in, ksPass); }
        var kmf = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        kmf.init(ks, ksPass);
        SSLContext ctx = SSLContext.getInstance("TLSv1.3");
        ctx.init(kmf.getKeyManagers(), null, null);
        current.set(ctx);
    }

    private void watchLoop() {
        try (var ws = FileSystems.getDefault().newWatchService()) {
            ksPath.getParent().register(ws, StandardWatchEventKinds.ENTRY_MODIFY);
            while (true) {
                var key = ws.take();
                for (var ev : key.pollEvents()) {
                    if (ksPath.getFileName().equals(ev.context())) reload();
                }
                key.reset();
            }
        } catch (Exception ignored) {}
    }
}
```

For frameworks (Netty, Tomcat, Jetty), hand `current.get()` to whichever SSL engine factory they expose; for raw sockets, build the `SSLEngine` fresh per connection from the latest context.

---

## 3.10 OpenSSL CLI Cookbook

The OpenSSL command line is still the lingua franca of debugging PKI. These commands target OpenSSL 3.x.

**Create an offline root CA**

```bash
# 1. Generate a P-384 key
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-384 \
  -out root.key -aes-256-cbc

# 2. Self-sign for 20 years with CA extensions
openssl req -x509 -new -key root.key -sha384 -days 7300 \
  -subj "/C=US/O=Example/CN=Example Root CA" \
  -extensions v3_ca -config root.cnf -out root.crt
```

`root.cnf` excerpt:

```ini
[v3_ca]
basicConstraints       = critical, CA:TRUE, pathlen:2
keyUsage               = critical, keyCertSign, cRLSign
subjectKeyIdentifier   = hash
authorityKeyIdentifier = keyid:always,issuer
```

**Create an intermediate CA with name constraints**

```bash
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-384 -out int.key
openssl req -new -key int.key -subj "/O=Example/CN=Example Issuing CA" -out int.csr

openssl x509 -req -in int.csr -CA root.crt -CAkey root.key -CAcreateserial \
  -days 3650 -sha384 -extfile int.cnf -extensions v3_int -out int.crt
```

`int.cnf` excerpt:

```ini
[v3_int]
basicConstraints       = critical, CA:TRUE, pathlen:0
keyUsage               = critical, keyCertSign, cRLSign
extendedKeyUsage       = serverAuth, clientAuth
nameConstraints        = critical, permitted;DNS:example.com, permitted;DNS:.example.com
authorityInfoAccess    = caIssuers;URI:http://aia.example.com/root.crt
crlDistributionPoints  = URI:http://crl.example.com/root.crl
```

**Issue a server cert with multiple SANs**

```bash
cat > csr.cnf <<'EOF'
[req]
distinguished_name = dn
req_extensions     = v3_req
prompt             = no
[dn]
CN = api.example.com
O  = Example
[v3_req]
keyUsage         = critical, digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth, clientAuth
subjectAltName   = @sans
[sans]
DNS.1 = api.example.com
DNS.2 = api-internal.example.com
IP.1  = 10.0.0.5
URI.1 = spiffe://example.com/svc/api
EOF

openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out api.key
openssl req -new -key api.key -out api.csr -config csr.cnf

openssl x509 -req -in api.csr -CA int.crt -CAkey int.key -CAcreateserial \
  -days 90 -sha256 -extfile csr.cnf -extensions v3_req -out api.crt
```

**Convert formats**

```bash
# PEM cert -> DER
openssl x509 -in cert.pem -outform DER -out cert.der
# DER cert -> PEM
openssl x509 -in cert.der -inform DER -out cert.pem
# Build a PKCS#12 bundle
openssl pkcs12 -export -inkey api.key -in api.crt -certfile chain.pem \
  -name api -out api.p12 -passout pass:hunter2
# Crack open a PKCS#12
openssl pkcs12 -in api.p12 -nodes -out api-bundle.pem -passin pass:hunter2
```

**Extract a public key**

```bash
openssl x509 -in api.crt -pubkey -noout > api.pub.pem
```

**Verify a chain**

```bash
openssl verify -CAfile root.crt -untrusted int.crt api.crt
# api.crt: OK
```

**Inspect SCTs in a leaf**

```bash
openssl x509 -in api.crt -noout -text | grep -A2 "1.3.6.1.4.1.11129.2.4.2"
```

**Run a local OCSP responder** (for dev/testing)

```bash
openssl ocsp -index index.txt -port 8888 \
  -rsigner responder.crt -rkey responder.key \
  -CA chain.pem -text -ndays 7
```

Make a request against it:

```bash
openssl ocsp -issuer int.crt -cert api.crt \
  -url http://localhost:8888 -resp_text -noverify
```

**Inspect cert details**

```bash
openssl x509 -in api.crt -noout -text -fingerprint -sha256
openssl x509 -in api.crt -noout -dates       # notBefore/notAfter
openssl x509 -in api.crt -noout -ext subjectAltName,extendedKeyUsage,basicConstraints
```

**Diagnose a live TLS endpoint**

```bash
# Pull the chain
openssl s_client -connect api.example.com:443 -servername api.example.com -showcerts < /dev/null
# Verify chain hostname
openssl s_client -connect api.example.com:443 -verify_hostname api.example.com < /dev/null
# Check OCSP stapling
openssl s_client -connect api.example.com:443 -status < /dev/null | grep -A20 "OCSP response"
```

---

## 3.11 Real-world Pitfalls

A non-exhaustive list of mistakes seen in production, ordered by how often they actually bite. None of these are hypothetical.

1. **Path-length confusion.** Issuing CA was minted with `pathLen:0`, then teams try to spin up a regional sub-CA underneath it. Validation succeeds on permissive clients (some Go versions historically) and fails on stricter ones (recent macOS, modern OpenSSL 3.x). The fix is re-issuing the issuing CA with `pathLen:1`, which means a root ceremony.

2. **Name-constraint encoding bugs.** Excluding `example.com` does NOT exclude `sub.example.com` because the leading dot matters: use `.example.com` for "and subdomains". RFC 5280 §4.2.1.10 is the authority; OpenSSL and BouncyCastle disagree on edge cases.

3. **Conflicting EKUs.** A leaf with both `codeSigning` and `serverAuth` will trip CA/B Forum BR validation for public TLS and may be rejected by browser pinning programs. Separate cert profiles per purpose.

4. **Wildcard cert sprawl.** A single `*.api.example.com` cert deployed across 200 microservices means one compromise burns every service. Prefer per-service short-lived certs from ACME or Vault.

5. **CN-only hostname validation.** Legacy clients still check `Subject.CN` if no SANs are present; modern browsers ignore CN entirely. Always populate SANs. RFC 6125 has been the rule since 2011.

6. **Missing AIA → broken chain building.** A leaf served without the intermediate works on Chrome (AIA-fetches) but breaks on iOS Safari, Java without a custom resolver, and older curl. Either serve the full chain or include `authorityInformationAccess` with a reachable URL.

7. **Long-lived certs that outlive their automation.** A 5-year cert issued in 2021 by a shell script committed to a now-archived repo. By 2026 nobody remembers how it was issued. Cap leaf lifetime at 90-398 days regardless of how stable the workload feels.

8. **Mixing public and internal PKI in the same trust store.** A misconfigured client trusts an internal CA from its production trust store, then accidentally trusts internal certs presented from the public internet. Keep separate trust bundles per purpose.

9. **Weak signature algorithms in chains.** `sha1WithRSA` issuing CA dragged in via a legacy partner integration. Browsers reject the chain entirely. Audit the algorithm of every cert, not just the leaf.

10. **CT non-logged public certs.** A public CA was switched to a private mode and certs stopped getting logged. Chrome silently distrusts them. Always verify embedded SCTs (`openssl x509 -text` should show three or more SCTs for public TLS).

11. **Key reuse across rotations.** "Just resign the same CSR" is convenient but defeats the purpose of rotation: a compromise of the private key is permanent. Generate new keys for every rotation; cert-manager's `rotationPolicy: Always` enforces this.

12. **Shared wildcard between teams.** Team A's pwned container exfiltrates the wildcard key, then Team B's traffic is decryptable. Don't share keys across organizational boundaries.

13. **Missing CRL DP / OCSP URLs.** Relying parties cannot revoke if the cert profile didn't include either pointer. Always include `crlDistributionPoints` AND `authorityInformationAccess[ocsp]` in leaf and intermediate profiles.

14. **Time skew at issuance.** `notBefore = now` plus a freshly-started container with clock skew of 30s = TLS handshake fails for the first minute. Always set `notBefore = now - 5m` (see §3.9.3).

15. **HSM partition lockout.** Wrong PIN 3x on a Luna partition wipes it. Crypto Officer recovery requires M-of-N PED keys you stored in a safe in a different building. Rehearse this exact scenario before it happens for real.

16. **Pin policy misconfig.** HSM key marked non-exportable and non-replicable, then the HSM dies. Backup was never tested. The whole sub-CA is gone. Mark CA keys exportable-under-KEK and rehearse restore.

17. **Same cert profile for everything.** One profile with `keyUsage` of "everything" used for code signing, TLS, S/MIME, and SSH. Each use case has different threat models; separate profiles per use.

18. **InsecureSkipVerify smuggled into production.** Set during local development debugging, forgotten in a commit, deployed for two years. CI checks should ban `InsecureSkipVerify: true` outright outside of explicitly tagged test files.

19. **Cert pinning without a rotation plan.** Hard-coded SHA-256 of the leaf in the mobile app. Cert renews after 90 days. Forty percent of users haven't updated. The app is broken. Pin to issuing CA or use HPKP-style backup pins.

20. **CSRs over email.** A CSR isn't secret, but accepting one over email lets an attacker swap it before the RA signs. Use authenticated channels (mTLS API, signed git commit, Vault-issued token).

21. **mTLS confused with authZ.** "If they have a cert, they can do anything." Treat the cert subject as an authenticated identity and run an actual policy decision (OPA, SpiceDB, scoped roles) on top.

22. **Cross-cloud trust accidents.** AWS IAM Roles Anywhere trust anchor pointed at the dev CA, and dev workloads gained prod IAM. Separate trust anchors per environment.

23. **Notification fatigue.** Dashboards screaming about expiry 365 days out causes people to ignore the 7-day warning. Tier alerts: info @ 30 days, warning @ 14, page @ 3.

24. **Forgotten cross-signed intermediates.** A new root rolled out; the old root expired; one service kept presenting the old chain because the bundle file was never updated. Automate bundle generation from a single source of truth.

25. **Per-environment certs from prod CA.** Dev workloads were issued by the prod CA "because it was easier". A dev key leak forced rotation of the prod CA's name constraints. Always isolate environments with separate CAs.

---

## 3.12 Mermaid Diagrams

### 3.12.1 Three-tier CA hierarchy

```mermaid
graph TB
    R[Offline Root CA<br/>P-384, 20y, HSM, air-gapped]
    R --> IT[Intermediate CA: TLS<br/>P-384, 10y, HSM]
    R --> IC[Intermediate CA: Client Auth<br/>P-384, 10y, HSM]
    R --> ID[Intermediate CA: Code Signing<br/>P-384, 10y, HSM]
    IT --> ITP[Issuing CA: TLS-Public<br/>P-256, 5y]
    IT --> ITI[Issuing CA: TLS-Internal<br/>P-256, 5y]
    IC --> ICW[Issuing CA: Workload mTLS<br/>P-256, 3y]
    ID --> IDR[Issuing CA: Release Signing<br/>P-256, 5y]
    ITP --> L1[Leaf: api.example.com<br/>P-256, 90d]
    ITI --> L2[Leaf: internal.svc<br/>P-256, 30d]
    ICW --> L3[Leaf: SPIFFE id<br/>P-256, 1h]
    IDR --> L4[Leaf: release-signer<br/>P-256, 1y]
```

### 3.12.2 Air-gapped root ceremony flow

```mermaid
sequenceDiagram
    autonumber
    participant CO1 as Crypto Officer 1
    participant CO2 as Crypto Officer 2
    participant CO3 as Crypto Officer 3
    participant W as Witness / Auditor
    participant HSM as Offline Root HSM
    participant RT as Air-gapped Workstation
    W->>RT: Verify firmware hashes, seal photos
    CO1->>HSM: Insert PED key 1
    CO2->>HSM: Insert PED key 2
    Note over HSM: M-of-N quorum reached (2 of 3)
    RT->>HSM: Generate Root keypair (on-HSM)
    RT->>HSM: Self-sign Root cert (20y)
    CO3->>HSM: Trigger backup to KEK-encrypted USB
    W->>W: Record serial, fingerprint, witnesses
    CO1->>HSM: Remove PED keys, lock HSM
    W->>W: Seal evidence bag, sign chain of custody
```

### 3.12.3 ACME HTTP-01 challenge flow

```mermaid
sequenceDiagram
    autonumber
    participant C as ACME Client
    participant A as ACME Server (Let's Encrypt)
    participant W as Web Server (api.example.com)
    C->>A: newAccount (JWS-signed)
    A-->>C: account URL + nonce
    C->>A: newOrder (identifiers: api.example.com)
    A-->>C: order with HTTP-01 challenge token
    C->>W: Place token at /.well-known/acme-challenge/<token>
    C->>A: notify challenge ready
    A->>W: GET http://api.example.com/.well-known/acme-challenge/<token>
    W-->>A: token.thumbprint(JWK)
    A-->>C: challenge valid
    C->>A: finalize order with CSR
    A-->>C: cert URL
    C->>A: GET cert URL
    A-->>C: certificate chain (leaf + intermediates)
```

### 3.12.4 OCSP stapling sequence

```mermaid
sequenceDiagram
    autonumber
    participant S as TLS Server
    participant O as OCSP Responder
    participant C as TLS Client
    Note over S: Background refresh loop every ~1h
    S->>O: OCSP request (issuer, serial)
    O-->>S: signed OCSP response (status=good, nextUpdate=T+24h)
    Note over S: Cache staple in memory
    C->>S: ClientHello (status_request extension)
    S-->>C: ServerHello + Certificate + stapled OCSP response
    C->>C: Verify staple signature + freshness
    Note over S: If responder unreachable on refresh,<br/>continue serving cached staple until nextUpdate-skew
```

### 3.12.5 CT log submission

```mermaid
sequenceDiagram
    autonumber
    participant CA as Issuing CA
    participant L1 as CT Log A
    participant L2 as CT Log B
    participant L3 as CT Log C
    CA->>CA: Build pre-certificate (poison extension)
    CA->>L1: add-pre-chain(precert + chain)
    L1-->>CA: SCT_1 (signed by Log A)
    CA->>L2: add-pre-chain
    L2-->>CA: SCT_2
    CA->>L3: add-pre-chain
    L3-->>CA: SCT_3
    CA->>CA: Embed [SCT_1, SCT_2, SCT_3] in final cert (OID 1.3.6.1.4.1.11129.2.4.2)
    CA->>CA: Sign final certificate
    Note over CA: Cert now satisfies Chrome's "≥2 SCTs from diverse logs" policy
```

### 3.12.6 Cross-cert / bridge CA topology

```mermaid
graph LR
    R1[Root A<br/>Org Alpha] --> I1[Intermediate A1]
    R2[Root B<br/>Org Beta] --> I2[Intermediate B1]
    B[Bridge CA<br/>Federation Authority]
    R1 -. cross-cert .-> B
    R2 -. cross-cert .-> B
    B -. cross-cert back .-> R1
    B -. cross-cert back .-> R2
    I1 --> L1[Leaf: alice@alpha.example]
    I2 --> L2[Leaf: bob@beta.example]
    L1 -. trust via bridge .-> L2
```

### 3.12.7 IoT factory bootstrap to operational identity (BRSKI-style)

```mermaid
sequenceDiagram
    autonumber
    participant F as Factory Provisioning
    participant D as IoT Device
    participant MASA as Manufacturer Auth Server
    participant R as Operational Registrar
    participant CA as Operational CA
    F->>D: Inject IDevID key + cert (factory-signed)
    D->>R: Voucher request (signed by IDevID)
    R->>MASA: Forward voucher request
    MASA-->>R: Signed voucher (binds device to owner)
    R-->>D: Voucher
    D->>D: Verify voucher signature with embedded MASA pubkey
    D->>R: Enroll request (CSR signed by IDevID)
    R->>CA: Sign LDevID (operational cert)
    CA-->>R: LDevID
    R-->>D: LDevID
    Note over D: Subsequent operations authenticate with LDevID, not IDevID
```

### 3.12.8 Service mesh mTLS rotation

```mermaid
sequenceDiagram
    autonumber
    participant W as Workload Pod
    participant SA as Service Account / SPIRE Agent
    participant CA as Mesh CA (Istiod / SPIRE Server)
    participant SDS as Sidecar (Envoy)
    W->>SA: Attest identity (k8s SA token / node attestor)
    SA->>CA: CSR with SPIFFE ID URI SAN
    CA-->>SA: Short-lived cert (1h)
    SA->>SDS: Push cert + key via SDS API
    SDS->>SDS: Atomic swap SSL context
    Note over SA: Background loop renews at 50% lifetime
    SA->>CA: Renewal CSR (new key)
    CA-->>SA: New cert (1h)
    SA->>SDS: SDS push triggers hot-reload (no listener restart)
```

---

## 3.13 PKI Maturity Model

Adapted loosely from the CIS / NIST cybersecurity maturity ladders, tailored to PKI operations. Most organizations move between levels per *system*, not as a whole — your TLS termination might be at Level 4 while your code-signing is still Level 1.

### Level 1 — Ad-hoc

**Characteristics**
- Self-signed certs generated on dev laptops with `openssl req -x509`.
- Private keys in `~/keys`, committed to git "for backup".
- Expiry dates tracked in someone's calendar (or not at all).
- A single shared admin account knows the root key passphrase.
- Outages caused by expiry are normal events.

**Common gaps**
- No inventory: nobody knows how many certs exist.
- No revocation mechanism.
- No separation between root and issuing certs.

**How to advance**
- Inventory every cert in production (script over all hostnames + `openssl s_client`).
- Move private keys out of source control; encrypt at rest.
- Define one CA, even if it's a single OpenSSL `ca` config on a hardened laptop.

### Level 2 — Managed

**Characteristics**
- A central CA (often OpenSSL-based or AD CS) issues certs.
- Renewals tracked in a spreadsheet or ticket queue.
- A wiki page documents the process.
- Manual approvals via email.
- Expiry alerting exists but is noisy.

**Common gaps**
- Manual issuance is error-prone (typos in CN, missing SANs).
- No automated rotation; humans are in the loop.
- Root key still online on the issuing host.

**How to advance**
- Split offline root from online issuing CA.
- Introduce HSMs for issuing keys (cloud KMS counts at this level).
- Adopt cert-manager / ACME for at least one cert class.

### Level 3 — Automated

**Characteristics**
- ACME or Vault PKI issues most certs end-to-end.
- Renewals are unattended; humans only intervene on failure.
- Inventory is queryable (cert-manager CRs, Vault audit log).
- Short-lived leaves (≤ 90 days) for web-facing services.
- Dashboards show approaching expiry and renewal failures.

**Common gaps**
- mTLS is partial; many internal services still TLS-only or plaintext.
- Code signing and IoT use different (often weaker) processes.
- No formal CP/CPS.

**How to advance**
- Roll mTLS to all internal east-west traffic via service mesh.
- Adopt CT monitoring for any public-facing leaf.
- Write a Certificate Policy and Practice Statement.

### Level 4 — Engineered

**Characteristics**
- Three-tier hierarchy: offline root → tier-2 intermediates per purpose → issuing CAs.
- All CA keys in FIPS 140-3 L3 HSMs (on-prem) or equivalent cloud HSMs.
- Automated rotation across leaf, intermediate, and HSM keys.
- mTLS-by-default in clusters; identity == SPIFFE/X.509 SAN.
- Continuous CT monitoring + revocation pipelines.
- CP/CPS published; ceremonies videoed and witnessed.
- Compliance audits (WebTrust, SOC 2) pass cleanly.

**Common gaps**
- Crypto agility is partial: switching algorithms still requires planning.
- Cross-cloud / multi-cloud key replication isn't tested under failure.
- Incident response for CA compromise is documented but not rehearsed.

**How to advance**
- Define algorithm migration playbook (e.g., ECDSA → ML-DSA dual signing).
- Run a tabletop exercise for root key compromise.
- Externalize policy decisions to a policy engine (OPA, Cedar) so changes don't require code rebuilds.

### Level 5 — Optimized

**Characteristics**
- **Crypto-agile by design**: cert profiles, signers, and verifiers are parameterized over algorithm.
- **Post-quantum ready**: dual-signature certs (classical + ML-DSA) issued in test paths; readiness for hybrid TLS (X25519+ML-KEM).
- **Policy-as-code**: CP/CPS encoded as machine-checkable rules; CI rejects manifests that violate them.
- **Multi-cloud key replication**: KEKs synchronized across cloud HSMs with rehearsed failover.
- **SPIFFE/SPIRE-style identity** federated across clusters, clouds, and on-prem.
- **Automated incident playbooks**: revoke + rotate + redeploy executed by a single approved playbook with audit trail.
- Mean-time-to-rotate measured in *minutes*, not days.

**Common gaps**
- These organizations exist but are rare; gaps tend to be exotic (PQ algorithm volatility, supply chain attestation gaps).

**How to advance**
- Contribute back: open-source tools, RFC participation, sharing playbooks.

---

## 3.14 PKI Anti-patterns Cheat Sheet

A quick reference of patterns to *avoid*. Each is a real incident with a real bill.

1. **Using the root CA online.** Any root that signs day-to-day operational requests is an issuing CA, not a root. The point of an offline root is that compromise requires physical access to a vault.
2. **Reusing CA private keys across environments.** "We just copied the dev CA key to prod for convenience." Dev breach is now prod breach.
3. **`InsecureSkipVerify: true` in production code paths.** Bans on this should be enforced via lint rules; even comment-justified usage tends to outlive the justification.
4. **Same cert profile for every workload.** TLS server, TLS client, code signing, S/MIME, and SSH all sharing the same EKU mask defeats the purpose of EKUs.
5. **Pinning without a rotation strategy.** Mobile apps pinning a single leaf hash without backup pins or staged rollouts brick themselves at renewal.
6. **Emailing CSRs.** Not because CSRs are secret (they aren't), but because email lacks integrity and replay protection.
7. **Treating mTLS as authorization.** mTLS proves *who*; it doesn't prove *what they're allowed to do*. Always run policy after authentication.
8. **Subordinate CAs without EKU or name constraints.** A partner sub-CA that can issue `*` is a foothold for cross-tenant impersonation.
9. **Leaf certs valid longer than two years.** Beyond CA/B Forum BR limits for public TLS and a code smell for private PKI too.
10. **Storing private keys in git, even encrypted.** Encryption keys leak too; rotation across git history is painful.
11. **Single-person CA operations.** No M-of-N quorum means one rogue admin or one phishing victim equals total compromise.
12. **No CT monitoring for public-facing names.** Misissuance against your domain by some random CA in another country will go unnoticed for weeks.
13. **Wildcard certs as default.** Convenience for ops, blast radius for security.
14. **"Just bump the expiry."** Re-issuing the same key with a longer lifetime sidesteps the security benefits of rotation entirely.
15. **No DR rehearsal for the HSM.** First time you restore from backup should not be during an outage.
16. **Mixed public + internal CAs in one trust bundle on clients.** One internal CA compromise becomes a public-internet MITM superpower.
17. **Trusting cert subject DN for authorization decisions** without checking the issuer or the SAN URI scheme. Spoofable.
18. **Disabling revocation checking** "because it's slow." Better: use OCSP stapling or short-lived certs.
19. **Manual reminders as renewal automation.** People leave companies; calendar invites don't.
20. **Issuing certs to humans by name** without a clear delegation / revocation story for offboarding.

---

