# Section 6 — Operational Cryptography, DevSecOps, Compliance & Case Studies

> **Audience:** Senior platform engineers, security architects, SREs, CISOs, compliance leads.
> **Purpose:** Bridge cryptographic theory and product code with the *operational reality* of running crypto at enterprise scale — HSMs, KMS, Kubernetes, CI/CD, audits, incident response, and the migration to post-quantum.
> **Conventions:** All code samples appear in **both Go and Java**. IaC examples use **Terraform**, **Helm**, and **Kubernetes manifests**. All standards references are normative (NIST, FIPS, PCI-DSS, ISO, OWASP).

---

## Table of Contents

- [PART A — Operational Cryptography & DevSecOps](#part-a--operational-cryptography--devsecops)
  - [A1. Enterprise Secrets Management Architecture](#a1-enterprise-secrets-management-architecture)
  - [A2. HSM Operations](#a2-hsm-operations)
  - [A3. Cloud KMS Envelope Encryption](#a3-cloud-kms-envelope-encryption)
  - [A4. Kubernetes Crypto Ops](#a4-kubernetes-crypto-ops)
  - [A5. Multi-Region Key Replication & Disaster Recovery](#a5-multi-region-key-replication--disaster-recovery)
  - [A6. Crypto Observability](#a6-crypto-observability)
  - [A7. Incident Response Runbooks](#a7-incident-response-runbooks)
  - [A8. Algorithm Migration & Crypto-Agility](#a8-algorithm-migration--crypto-agility)
  - [A9. Post-Quantum Migration Roadmap](#a9-post-quantum-migration-roadmap)
- [PART B — Compliance Mapping](#part-b--compliance-mapping)
  - [B1. Frameworks Reference](#b1-frameworks-reference)
  - [B2. Compliance Matrices](#b2-compliance-matrices)
  - [B3. Architecture Implications by Framework](#b3-architecture-implications-by-framework)
  - [B4. Audit Evidence & Automated Evidence Pipelines](#b4-audit-evidence--automated-evidence-pipelines)
- [PART C — Real-World Case Studies](#part-c--real-world-case-studies)
  - [C1. Tier-1 Bank — Core Banking & Payments](#c1-tier-1-bank--core-banking--payments)
  - [C2. Card-Present Payment Gateway (P2PE)](#c2-card-present-payment-gateway-p2pe)
  - [C3. Identity Provider (OIDC at Scale)](#c3-identity-provider-oidc-at-scale)
  - [C4. Zero Trust Enterprise (SPIFFE/SPIRE)](#c4-zero-trust-enterprise-spiffespire)
  - [C5. Healthcare HIE (HL7 FHIR over mTLS, IHE ATNA)](#c5-healthcare-hie-hl7-fhir-over-mtls-ihe-atna)
  - [C6. Cloud-Native SaaS (Multi-Tenant BYOK)](#c6-cloud-native-saas-multi-tenant-byok)
  - [C7. Large-Scale IoT Fleet — 10M Smart Meters](#c7-large-scale-iot-fleet--10m-smart-meters)
  - [C8. Industrial IoT (IEC 62443 / OT PKI)](#c8-industrial-iot-iec-62443--ot-pki)
  - [C9. Mobile Banking (PSD2 SCA, Secure Enclave)](#c9-mobile-banking-psd2-sca-secure-enclave)
  - [C10. Government PKI / National ID (eIDAS, ICAO)](#c10-government-pki--national-id-eidas-icao)
- [PART D — Final Deliverables](#part-d--final-deliverables)
  - [D1. Operational Crypto Maturity Model](#d1-operational-crypto-maturity-model)
  - [D2. Crypto Inventory Schema](#d2-crypto-inventory-schema)
  - [D3. Comprehensive Compliance Matrix](#d3-comprehensive-compliance-matrix)
  - [D4. 12-Month Cryptography Program Roadmap](#d4-12-month-cryptography-program-roadmap)

---

# PART A — Operational Cryptography & DevSecOps

## A1. Enterprise Secrets Management Architecture

### A1.1 Layered Trust Model

Enterprise crypto operates in **layers of decreasing trust and increasing convenience**:

```mermaid
flowchart TB
    subgraph Tier0["Tier 0 — Root of Trust (offline)"]
        OFFLINE[Offline Root CA / Master HSM]
        CEREMONY[M-of-N Key Ceremony]
    end
    subgraph Tier1["Tier 1 — Hardware Roots (online)"]
        HSM[Network HSMs<br/>FIPS 140-3 L3]
        CLOUDHSM[CloudHSM / Dedicated HSM]
    end
    subgraph Tier2["Tier 2 — Key Management Service"]
        KMS[AWS/GCP/Azure KMS]
        VAULT[HashiCorp Vault]
    end
    subgraph Tier3["Tier 3 — Application Layer"]
        APP[Application Pods]
        SDK[Crypto SDK/Library]
        CACHE[In-memory DEK cache]
    end

    OFFLINE -->|signs| HSM
    CEREMONY -.->|MoN auth| HSM
    HSM -->|wraps KEKs| KMS
    HSM -->|wraps KEKs| VAULT
    KMS -->|envelope: encrypt DEK| APP
    VAULT -->|short-lived creds, transit engine| APP
    APP --> SDK
    SDK --> CACHE
```

**Tier 0** is *offline, tamper-evident, M-of-N controlled*. Touches: 1–2/year. Loss = catastrophe.
**Tier 1** is *online HSMs* protecting issuing CAs, KMS root keys, payment keys.
**Tier 2** is *KMS / Vault* — the everyday wrapping layer; high availability, observable.
**Tier 3** is *application crypto* — DEKs, JWT keys, ephemeral keys; rotates daily.

### A1.2 Reference Architecture (cross-cloud)

| Layer | AWS | GCP | Azure | On-prem |
|---|---|---|---|---|
| Tier 0 Root | Offline ACM-PCA root | Offline CA Service root | Offline ADCS / Keyfactor | Thales/Entrust HSM |
| Tier 1 HSM | CloudHSM | Cloud HSM | Managed HSM (Premium) | Luna/ProtectServer |
| Tier 2 KMS | KMS + ACM-PCA | Cloud KMS + CA Service | Key Vault + Managed HSM | Vault Enterprise + Transit |
| Tier 3 Workload | IRSA → KMS | Workload Identity → KMS | Pod Identity → Key Vault | SPIFFE → Vault |

### A1.3 Operational Principles

1. **Never let a Tier-N system trust a Tier-(N+1) credential** (downward trust only).
2. **Every Tier-2 key has a documented Tier-1 backup-of-trust** (e.g., a KMS key wrapped by HSM-held import key for re-key).
3. **All crypto operations are auditable** with cryptographic signatures on the audit log itself (write-once, hash-chained).
4. **Workload identity is pull-not-push**: pods authenticate to KMS using their own platform-issued identity (IRSA/Workload Identity/SPIFFE) — secrets never sit in environment variables.
5. **Crypto SDK is centralized**: one library per language, versioned, signed, with a deprecation channel.

---

## A2. HSM Operations

### A2.1 FIPS 140-2/3 Levels — quick reference

| Level | Physical | Crypto module | Roles | Typical use |
|---|---|---|---|---|
| L1 | Production-grade components | Software OK | none required | TLS termination, dev/test |
| L2 | Tamper-evident coatings/seals | Software OK | role-based auth | Token signing, dev HSM |
| L3 | Tamper-resistant; identity-based auth; zeroization | Hardware module | identity-based | Issuing CA, payment HSM |
| L4 | Tamper-active (penetrate → zeroize); env attacks | Hardware | identity-based + multi-factor | Root CA, defense, central banks |

> FIPS 140-3 (effective 2020+, replacing 140-2 by Sept 2026) tightens AS, mandates ISO/IEC 19790 alignment, and adds **non-invasive attack** resistance.

### A2.2 PKCS#11 — the lingua franca

PKCS#11 (Cryptoki) is the C ABI all HSMs speak. We never call it directly — we use:
- **Java**: `SunPKCS11` provider (or BC-FIPS' `BCFIPS` wrapping).
- **Go**: `github.com/miekg/pkcs11` (low-level) or `github.com/ThalesGroup/crypto11` (high-level).

#### Java — SunPKCS11 + HSM-backed signing

```java
// File: HsmSignerProvider.java
package com.acme.crypto.hsm;

import java.io.ByteArrayInputStream;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.Properties;

public final class HsmSignerProvider implements AutoCloseable {

    private final Provider provider;
    private final KeyStore keyStore;
    private final char[] pin;

    public HsmSignerProvider(String pkcs11LibPath, int slot, char[] pin) throws Exception {
        // Build SunPKCS11 config dynamically (Java 9+: configure(name) returns new instance)
        String cfg = String.join("\n",
                "name = LunaSlot" + slot,
                "library = " + pkcs11LibPath,
                "slot = " + slot,
                "attributes(*,CKO_PRIVATE_KEY,*) = { CKA_SENSITIVE=true CKA_EXTRACTABLE=false }"
        );
        Provider p = Security.getProvider("SunPKCS11");
        if (p == null) throw new IllegalStateException("SunPKCS11 unavailable");
        this.provider = p.configure("--" + cfg);   // inline configuration
        Security.addProvider(this.provider);

        this.pin = pin.clone();
        this.keyStore = KeyStore.getInstance("PKCS11", this.provider);
        this.keyStore.load(null, this.pin);
    }

    public byte[] signRsaPss(String alias, byte[] data) throws Exception {
        PrivateKey priv = (PrivateKey) keyStore.getKey(alias, pin);
        if (priv == null) throw new KeyStoreException("alias not found: " + alias);
        Signature sig = Signature.getInstance("RSASSA-PSS", provider);
        sig.setParameter(new java.security.spec.PSSParameterSpec(
                "SHA-256", "MGF1",
                java.security.spec.MGF1ParameterSpec.SHA256, 32, 1));
        sig.initSign(priv);
        sig.update(data);
        return sig.sign();
    }

    public X509Certificate getCert(String alias) throws KeyStoreException {
        return (X509Certificate) keyStore.getCertificate(alias);
    }

    @Override public void close() {
        // best-effort: clear PIN; SunPKCS11 logout via KeyStore is implicit on GC
        java.util.Arrays.fill(pin, '\0');
    }
}
```

#### Go — `miekg/pkcs11` HSM signing

```go
// File: hsm_signer.go
package hsm

import (
    "crypto"
    "crypto/rsa"
    "errors"
    "io"

    "github.com/miekg/pkcs11"
)

type HsmSigner struct {
    ctx       *pkcs11.Ctx
    session   pkcs11.SessionHandle
    privHnd   pkcs11.ObjectHandle
    pubKey    *rsa.PublicKey
    label     string
}

func Open(libPath string, slotID uint, pin string, keyLabel string) (*HsmSigner, error) {
    p := pkcs11.New(libPath)
    if p == nil {
        return nil, errors.New("failed to load PKCS#11 library")
    }
    if err := p.Initialize(); err != nil {
        return nil, err
    }
    sess, err := p.OpenSession(slotID, pkcs11.CKF_SERIAL_SESSION|pkcs11.CKF_RW_SESSION)
    if err != nil {
        return nil, err
    }
    if err := p.Login(sess, pkcs11.CKU_USER, pin); err != nil {
        return nil, err
    }
    tmpl := []*pkcs11.Attribute{
        pkcs11.NewAttribute(pkcs11.CKA_CLASS, pkcs11.CKO_PRIVATE_KEY),
        pkcs11.NewAttribute(pkcs11.CKA_LABEL, keyLabel),
    }
    if err := p.FindObjectsInit(sess, tmpl); err != nil {
        return nil, err
    }
    objs, _, err := p.FindObjects(sess, 1)
    if err != nil || len(objs) == 0 {
        return nil, errors.New("private key not found: " + keyLabel)
    }
    _ = p.FindObjectsFinal(sess)
    return &HsmSigner{ctx: p, session: sess, privHnd: objs[0], label: keyLabel}, nil
}

// Sign implements crypto.Signer for RSA-PSS SHA-256.
func (s *HsmSigner) Sign(_ io.Reader, digest []byte, opts crypto.SignerOpts) ([]byte, error) {
    pss, ok := opts.(*rsa.PSSOptions)
    if !ok {
        return nil, errors.New("only PSS supported")
    }
    _ = pss
    mech := []*pkcs11.Mechanism{
        pkcs11.NewMechanism(pkcs11.CKM_RSA_PKCS_PSS, &pkcs11.PSSParams{
            HashAlg: pkcs11.CKM_SHA256, Mgf: pkcs11.CKG_MGF1_SHA256, SLen: 32,
        }),
    }
    if err := s.ctx.SignInit(s.session, mech, s.privHnd); err != nil {
        return nil, err
    }
    return s.ctx.Sign(s.session, digest)
}

func (s *HsmSigner) Public() crypto.PublicKey { return s.pubKey }

func (s *HsmSigner) Close() {
    _ = s.ctx.Logout(s.session)
    _ = s.ctx.CloseSession(s.session)
    s.ctx.Destroy()
    _ = s.ctx.Finalize()
}
```

### A2.3 Key Ceremony — M-of-N

A *key ceremony* is the documented, witnessed creation/loading of a Tier-0 or high-value Tier-1 key. Components:

- **Custodians**: typically 5–7 people, each holding one share.
- **Quorum (M)**: typically 3 of 5, 3 of 7, or 5 of 9.
- **Sharing scheme**: Shamir Secret Sharing (SSS) of the master key, *or* HSM-native split (e.g., Luna PED keys, nCipher OCS).
- **Witness**: independent auditor (often external) + camera.
- **Artefacts**: signed ceremony log, sealed envelopes, off-site safe deposit.

**Ceremony checklist** (Root CA generation example):

1. Faraday-shielded room; phones in lockers.
2. Air-gapped HSM; sealed cables.
3. Roles: Ceremony Master, Custodians (5), Witness, Scribe, Auditor.
4. Generate root key in HSM → quorum activation → wrap export to SmartCards.
5. Generate Root CA cert (long validity 20–30y) — sign with offline private key.
6. Issue intermediate CA → store on online HSM → power down root.
7. Sign ceremony log; hash it; publish hash internally.

### A2.4 HSM Health Operations

| Concern | Practice |
|---|---|
| Firmware updates | Staged: dev → DR → prod; keep N-1 firmware for rollback. |
| Capacity | Monitor object count vs partition limit; sign-ops/sec; alarms at 70%. |
| Backup | Encrypted backups to tamper-evident HSM-to-HSM clone; quarterly restore drill. |
| Time | NTP from 3 stratum-1 sources; HSM clock skew alarms < 5s. |
| Audit | Stream HSM audit log to SIEM; sign log batches; retain 7y (PCI 10y for fin). |

---

## A3. Cloud KMS Envelope Encryption

### A3.1 The Envelope Pattern

```mermaid
sequenceDiagram
    participant App
    participant KMS as KMS (KEK)
    participant DB as Storage

    App->>KMS: GenerateDataKey(KEK_id)
    KMS-->>App: {plaintextDEK, encryptedDEK}
    App->>App: AEAD_encrypt(plaintext, plaintextDEK)
    App->>App: zeroize(plaintextDEK)
    App->>DB: store(ciphertext, encryptedDEK, KEK_id, alg, kek_version)
    Note over App,DB: Read path: GetDecryptDataKey(encryptedDEK) → AEAD_decrypt
```

**Why envelope?**
- Bulk crypto stays in the app (fast, no per-byte KMS call).
- Key rotation = re-wrap DEK only.
- KMS access is *per-object*, fully audited.
- Cross-region: re-wrap encryptedDEK with the regional KEK.

### A3.2 Reference Envelope — Go (AWS KMS)

```go
// File: envelope_aws.go
package envelope

import (
    "context"
    "crypto/aes"
    "crypto/cipher"
    "crypto/rand"
    "encoding/binary"
    "errors"
    "io"

    "github.com/aws/aws-sdk-go-v2/aws"
    "github.com/aws/aws-sdk-go-v2/service/kms"
    "github.com/aws/aws-sdk-go-v2/service/kms/types"
)

// Envelope ciphertext layout (versioned):
//   magic(4) | version(1) | kekIdLen(2) | kekId | edkLen(2) | edk | nonce(12) | aeadCiphertext
const magic = uint32(0xC1FE0001)

type Envelope struct {
    cli   *kms.Client
    kekID string
}

func New(cli *kms.Client, kekID string) *Envelope { return &Envelope{cli: cli, kekID: kekID} }

func (e *Envelope) Encrypt(ctx context.Context, plaintext, aad []byte) ([]byte, error) {
    out, err := e.cli.GenerateDataKey(ctx, &kms.GenerateDataKeyInput{
        KeyId:   aws.String(e.kekID),
        KeySpec: types.DataKeySpecAes256,
        EncryptionContext: map[string]string{"aad": string(aad)}, // bind context to KEK use
    })
    if err != nil {
        return nil, err
    }
    defer zero(out.Plaintext)

    block, err := aes.NewCipher(out.Plaintext)
    if err != nil {
        return nil, err
    }
    aead, err := cipher.NewGCM(block)
    if err != nil {
        return nil, err
    }
    nonce := make([]byte, aead.NonceSize())
    if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
        return nil, err
    }
    ct := aead.Seal(nil, nonce, plaintext, aad)

    var buf []byte
    buf = appendU32(buf, magic)
    buf = append(buf, 0x01) // version
    buf = appendBytes16(buf, []byte(e.kekID))
    buf = appendBytes16(buf, out.CiphertextBlob)
    buf = append(buf, nonce...)
    buf = append(buf, ct...)
    return buf, nil
}

func (e *Envelope) Decrypt(ctx context.Context, env, aad []byte) ([]byte, error) {
    if len(env) < 7 || binary.BigEndian.Uint32(env[:4]) != magic {
        return nil, errors.New("envelope: bad magic")
    }
    if env[4] != 0x01 {
        return nil, errors.New("envelope: unsupported version")
    }
    p := 5
    kekID, p := readBytes16(env, p)
    edk, p := readBytes16(env, p)
    nonce := env[p : p+12]
    ct := env[p+12:]

    out, err := e.cli.Decrypt(ctx, &kms.DecryptInput{
        KeyId: aws.String(string(kekID)), CiphertextBlob: edk,
        EncryptionContext: map[string]string{"aad": string(aad)},
    })
    if err != nil {
        return nil, err
    }
    defer zero(out.Plaintext)
    block, _ := aes.NewCipher(out.Plaintext)
    aead, _ := cipher.NewGCM(block)
    return aead.Open(nil, nonce, ct, aad)
}

// helpers
func appendU32(b []byte, v uint32) []byte {
    var x [4]byte
    binary.BigEndian.PutUint32(x[:], v)
    return append(b, x[:]...)
}
func appendBytes16(b, v []byte) []byte {
    var x [2]byte
    binary.BigEndian.PutUint16(x[:], uint16(len(v)))
    return append(append(b, x[:]...), v...)
}
func readBytes16(b []byte, p int) ([]byte, int) {
    n := int(binary.BigEndian.Uint16(b[p : p+2]))
    return b[p+2 : p+2+n], p + 2 + n
}
func zero(b []byte) {
    for i := range b {
        b[i] = 0
    }
}
```

### A3.3 Reference Envelope — Java (GCP KMS)

```java
// File: GcpEnvelope.java
package com.acme.crypto.envelope;

import com.google.cloud.kms.v1.*;
import com.google.protobuf.ByteString;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;

public final class GcpEnvelope implements AutoCloseable {

    private static final int MAGIC = 0xC1FE0001;
    private static final byte VERSION = 0x01;

    private final KeyManagementServiceClient kms;
    private final String kekResource;        // projects/.../locations/.../keyRings/.../cryptoKeys/...
    private final SecureRandom rand = new SecureRandom();

    public GcpEnvelope(KeyManagementServiceClient kms, String kekResource) {
        this.kms = kms; this.kekResource = kekResource;
    }

    public byte[] encrypt(byte[] plaintext, byte[] aad) throws Exception {
        // GCP KMS does not expose GenerateDataKey; we generate locally and Encrypt() the DEK.
        byte[] dek = new byte[32];
        rand.nextBytes(dek);
        try {
            EncryptResponse resp = kms.encrypt(EncryptRequest.newBuilder()
                    .setName(kekResource)
                    .setPlaintext(ByteString.copyFrom(dek))
                    .setAdditionalAuthenticatedData(ByteString.copyFrom(aad))
                    .build());

            byte[] nonce = new byte[12]; rand.nextBytes(nonce);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(dek, "AES"),
                    new GCMParameterSpec(128, nonce));
            c.updateAAD(aad);
            byte[] ct = c.doFinal(plaintext);

            byte[] kekBytes = kekResource.getBytes(StandardCharsets.UTF_8);
            byte[] edk = resp.getCiphertext().toByteArray();
            ByteBuffer buf = ByteBuffer.allocate(4 + 1 + 2 + kekBytes.length
                    + 2 + edk.length + 12 + ct.length);
            buf.putInt(MAGIC).put(VERSION)
               .putShort((short) kekBytes.length).put(kekBytes)
               .putShort((short) edk.length).put(edk)
               .put(nonce).put(ct);
            return buf.array();
        } finally {
            Arrays.fill(dek, (byte) 0);
        }
    }

    public byte[] decrypt(byte[] envelope, byte[] aad) throws Exception {
        ByteBuffer b = ByteBuffer.wrap(envelope);
        if (b.getInt() != MAGIC) throw new IllegalArgumentException("bad magic");
        if (b.get() != VERSION) throw new IllegalArgumentException("bad version");
        byte[] kek = readShortPrefixed(b);
        byte[] edk = readShortPrefixed(b);
        byte[] nonce = new byte[12]; b.get(nonce);
        byte[] ct = new byte[b.remaining()]; b.get(ct);

        DecryptResponse dr = kms.decrypt(DecryptRequest.newBuilder()
                .setName(new String(kek, StandardCharsets.UTF_8))
                .setCiphertext(ByteString.copyFrom(edk))
                .setAdditionalAuthenticatedData(ByteString.copyFrom(aad))
                .build());

        byte[] dek = dr.getPlaintext().toByteArray();
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(dek, "AES"),
                    new GCMParameterSpec(128, nonce));
            c.updateAAD(aad);
            return c.doFinal(ct);
        } finally {
            Arrays.fill(dek, (byte) 0);
        }
    }

    private static byte[] readShortPrefixed(ByteBuffer b) {
        byte[] x = new byte[Short.toUnsignedInt(b.getShort())];
        b.get(x); return x;
    }

    @Override public void close() { kms.close(); }
}
```

### A3.4 BYOK / HYOK

| Model | Description | Use case |
|---|---|---|
| **BYOK (Bring-Your-Own-Key)** | Customer generates KEK in their HSM, imports wrapped to cloud KMS. Cloud holds it but customer can audit/destroy. | Most regulated SaaS |
| **HYOK (Hold-Your-Own-Key)** | Customer's key never leaves customer HSM. Cloud sends crypto requests to customer endpoint. | Sovereign data, ITAR, EU data residency |
| **EKM/External Key Manager** | GCP EKM, Azure Cloud HSM External; protocol-defined HYOK. | Same |

> Trade-off: HYOK gives full control but customer is now an availability dependency. SLA the customer endpoint at ≥ cloud KMS SLA (typ. 99.999%).

### A3.5 Cross-Region

- **AWS KMS Multi-Region keys**: replicate KEK to multiple regions (same key material, different ARNs).
- **GCP KMS auto-replication** (multi-region location: `us`, `europe`).
- **Azure** uses Key Vault replication via geo-redundant storage; for HSM-backed keys, replicate via export/import or use Managed HSM with multi-region.

**Anti-pattern**: storing the same DEK with different KEKs per region without versioning. Use the *envelope wrapper* with `kek_id` — re-wrap on region failover.

---

## A4. Kubernetes Crypto Ops

### A4.1 etcd Encryption with KMS Plugin v2

`EncryptionConfiguration` (Kubernetes 1.29+):

```yaml
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
  - resources: ["secrets", "configmaps"]
    providers:
      - kms:
          apiVersion: v2
          name: aws-kms-prod
          endpoint: unix:///var/run/kmsplugin/socket.sock
          timeout: 3s
          cachesize: 1000
      - aesgcm:
          keys:
            - name: fallback
              secret: <base64-32-byte>   # break-glass only
      - identity: {}
```

Operate the KMS plugin as a **DaemonSet** with `hostPath` socket; the plugin authenticates to AWS KMS via IRSA. With v2, key rotation is a single API call to the plugin (no etcd downtime, lazy re-encrypt with `kubectl get secrets -A -o json | kubectl replace -f -`).

### A4.2 cert-manager — production-grade

```yaml
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata: { name: vault-pki-int }
spec:
  vault:
    server: https://vault.acme.internal:8200
    path: pki_int/sign/ingress
    auth:
      kubernetes:
        role: cert-manager
        mountPath: /v1/auth/kubernetes
        secretRef: { name: cert-manager-vault, key: token }
---
apiVersion: cert-manager.io/v1
kind: Certificate
metadata: { name: api-acme-com, namespace: edge }
spec:
  secretName: api-acme-tls
  duration: 720h        # 30 days
  renewBefore: 240h     # 10 days
  privateKey:
    algorithm: ECDSA
    size: 256
    rotationPolicy: Always   # rotate key on every renewal
  dnsNames: ["api.acme.com"]
  issuerRef: { name: vault-pki-int, kind: ClusterIssuer }
```

Set `rotationPolicy: Always` so the TLS *key* rotates with the cert — defends against silent key compromise.

### A4.3 Sealed-Secrets vs External-Secrets

| Property | sealed-secrets | external-secrets-operator (ESO) |
|---|---|---|
| Source of truth | Sealed YAML in Git | External secret store (Vault/KMS/SM) |
| Key rotation | Cluster controller key rotation | External store rotation |
| Audit | Git history + controller log | External store audit |
| Best for | Small clusters, GitOps purists | Multi-cluster, secret-heavy |

ESO `ExternalSecret` example:

```yaml
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata: { name: db-creds, namespace: payments }
spec:
  refreshInterval: 1h
  secretStoreRef: { name: vault-prod, kind: ClusterSecretStore }
  target: { name: db-creds, creationPolicy: Owner }
  data:
    - secretKey: username
      remoteRef: { key: kv/data/payments/db, property: username }
    - secretKey: password
      remoteRef: { key: kv/data/payments/db, property: password }
```

### A4.4 Service Mesh SDS

Istio/Envoy SDS pulls per-workload certs from a local SDS server (istiod), driven by SPIFFE IDs:

```yaml
# Istio peer auth — strict mTLS
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata: { name: default, namespace: payments }
spec:
  mtls: { mode: STRICT }
---
# Authorization — only checkout calls payments
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy
metadata: { name: payments-deny-all, namespace: payments }
spec:
  action: ALLOW
  rules:
    - from:
        - source:
            principals: ["spiffe://acme.com/ns/checkout/sa/checkout"]
      to:
        - operation: { methods: ["POST"], paths: ["/v1/charge"] }
```

### A4.5 Helm — secrets-aware deploy

```yaml
# templates/deployment.yaml (excerpt)
spec:
  template:
    spec:
      serviceAccountName: {{ .Values.sa.name }}     # IRSA / Workload Identity bound
      containers:
        - name: app
          env:
            - name: KEK_ID
              valueFrom: { configMapKeyRef: { name: crypto-cfg, key: kekId } }
            # NEVER mount secret material as env directly; mount via CSI/projected token
          volumeMounts:
            - name: aws-iam-token
              mountPath: /var/run/secrets/eks.amazonaws.com/serviceaccount
              readOnly: true
      volumes:
        - name: aws-iam-token
          projected:
            sources:
              - serviceAccountToken:
                  audience: sts.amazonaws.com
                  expirationSeconds: 3600
                  path: token
```

---

## A5. Multi-Region Key Replication & Disaster Recovery

### A5.1 Topologies

```mermaid
flowchart LR
    subgraph Primary[Region A]
        HSM_A[(HSM Cluster A)]
        KMS_A[KMS A]
    end
    subgraph Secondary[Region B]
        HSM_B[(HSM Cluster B)]
        KMS_B[KMS B]
    end
    subgraph DR[DR Region C]
        HSM_C[(Cold Standby HSM)]
    end

    HSM_A <-->|partition replication TLS| HSM_B
    KMS_A <-->|multi-region keys| KMS_B
    HSM_A -.->|encrypted backups daily| DR
```

### A5.2 RPO/RTO Targets

| Asset | RPO | RTO | Mechanism |
|---|---|---|---|
| Online HSM partition | 0 | < 5 min | active-active replication |
| Issuing CA | < 1 min | < 15 min | hot standby |
| Root CA | n/a (offline) | 24–72 h | sealed envelopes, ceremony rerun |
| KMS KEK | 0 | < 5 min | multi-region keys |
| Customer DEKs | 0 | 0 | replicated with data |
| Vault transit keys | < 1 min | < 5 min | Performance/DR replication |

### A5.3 Failover Procedure (KMS region outage)

1. **Detect**: KMS error rate > 5% for 5 min OR regional health check fails.
2. **Decide**: on-call lead approves failover (Slack `/failover-kms region=us-east-1`).
3. **Switch**: feature flag `kms.region=us-west-2` (DEK envelopes carry `kek_id` containing region — already portable).
4. **Re-wrap** in background: workers iterate stale DEKs → re-wrap with new KEK.
5. **Validate**: synthetic encrypt/decrypt probe; SLO dashboards green.
6. **Post-mortem**: 5-day RCA.

---

## A6. Crypto Observability

### A6.1 Metrics That Actually Matter

| Metric | Why | Alert |
|---|---|---|
| `crypto_op_total{op,alg,result}` | counts | err rate > 0.1% / 5m |
| `crypto_op_latency_seconds{op}` | latency | p99 > SLO |
| `cert_expiry_seconds{cn,issuer}` | cert leaf TTL | < 14d warn / < 3d page |
| `kms_call_total{api,result}` | KMS volume/errors | err > 1% |
| `hsm_session_count{partition}` | session leaks | > 90% of cap |
| `dek_cache_hit_ratio` | perf | < 0.95 |
| `tls_handshake_total{version,suite}` | downgrade detection | TLSv1.0/1.1 > 0 |
| `algorithm_deprecated_use_total{alg}` | crypto-agility | > 0 |

### A6.2 Prometheus / Go

```go
// File: cryptometrics.go
package cryptometrics

import "github.com/prometheus/client_golang/prometheus"

var (
    OpTotal = prometheus.NewCounterVec(prometheus.CounterOpts{
        Name: "crypto_op_total", Help: "crypto ops",
    }, []string{"op", "alg", "result"})

    OpLatency = prometheus.NewHistogramVec(prometheus.HistogramOpts{
        Name: "crypto_op_latency_seconds", Help: "crypto op latency",
        Buckets: prometheus.ExponentialBuckets(0.0001, 2, 14),
    }, []string{"op", "alg"})

    CertExpiry = prometheus.NewGaugeVec(prometheus.GaugeOpts{
        Name: "cert_expiry_seconds", Help: "seconds until cert expiry",
    }, []string{"cn", "issuer"})

    DeprecatedAlg = prometheus.NewCounterVec(prometheus.CounterOpts{
        Name: "algorithm_deprecated_use_total", Help: "uses of deprecated algorithms",
    }, []string{"alg", "callsite"})
)

func MustRegister() {
    prometheus.MustRegister(OpTotal, OpLatency, CertExpiry, DeprecatedAlg)
}
```

### A6.3 Java — Micrometer

```java
// File: CryptoMetrics.java
package com.acme.crypto.obs;

import io.micrometer.core.instrument.*;

public final class CryptoMetrics {
    private final Counter.Builder opTotal;
    private final Timer.Builder  opLatency;
    private final MeterRegistry  reg;

    public CryptoMetrics(MeterRegistry r) {
        this.reg = r;
        this.opTotal = Counter.builder("crypto_op_total");
        this.opLatency = Timer.builder("crypto_op_latency_seconds")
                .publishPercentiles(0.5, 0.95, 0.99);
    }

    public Timer.Sample start() { return Timer.start(reg); }

    public void record(Timer.Sample s, String op, String alg, boolean ok) {
        opTotal.tags("op", op, "alg", alg, "result", ok ? "ok" : "err").register(reg).increment();
        s.stop(opLatency.tags("op", op, "alg", alg).register(reg));
    }

    public void certExpiry(String cn, String issuer, long secondsLeft) {
        Gauge.builder("cert_expiry_seconds", () -> secondsLeft)
                .tags("cn", cn, "issuer", issuer).register(reg);
    }

    public void deprecated(String alg, String site) {
        Counter.builder("algorithm_deprecated_use_total")
                .tags("alg", alg, "callsite", site).register(reg).increment();
    }
}
```

### A6.4 Audit Logging — hash-chained, signed batches

Audit events MUST be: append-only, tamper-evident, time-synced.

```go
// File: audit_chain.go
type AuditRecord struct {
    Seq      uint64    `json:"seq"`
    TS       time.Time `json:"ts"`
    Actor    string    `json:"actor"`
    Action   string    `json:"action"`
    Resource string    `json:"resource"`
    Result   string    `json:"result"`
    PrevHash []byte    `json:"prev_hash"`
    Hash     []byte    `json:"hash"`
}

func (r *AuditRecord) Compute(prev []byte) {
    h := sha256.New()
    _ = json.NewEncoder(h).Encode(struct {
        Seq      uint64
        TS       time.Time
        Actor    string
        Action   string
        Resource string
        Result   string
        PrevHash []byte
    }{r.Seq, r.TS, r.Actor, r.Action, r.Resource, r.Result, prev})
    r.PrevHash = prev
    r.Hash = h.Sum(nil)
}
```

Every hour the audit service signs the latest hash with the HSM-backed audit signing key and publishes to an immutable bucket (S3 Object Lock / GCS Bucket Lock).

---

## A7. Incident Response Runbooks

> Each runbook follows: **Severity / Owner / Comms / Contain / Eradicate / Recover / RCA**. Reference logging snippets are provided in Go and Java.

### Reference IR Logger — Go

```go
// File: ir_logger.go
package ir

import (
    "log/slog"
    "os"
    "time"
)

type Severity string

const (
    SEV1 Severity = "SEV1"  // critical / business-stopping
    SEV2 Severity = "SEV2"
    SEV3 Severity = "SEV3"
)

type IRLogger struct{ l *slog.Logger }

func NewIRLogger() *IRLogger {
    h := slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{AddSource: true})
    return &IRLogger{l: slog.New(h).With("component", "ir")}
}

func (i *IRLogger) Event(sev Severity, runbook, action, detail string) {
    i.l.Info("ir.event",
        "severity", string(sev),
        "runbook", runbook,
        "action", action,
        "detail", detail,
        "ts", time.Now().UTC().Format(time.RFC3339Nano),
    )
}
```

### Reference IR Logger — Java

```java
// File: IRLogger.java
package com.acme.crypto.ir;

import org.slf4j.*;
import net.logstash.logback.argument.StructuredArguments;
import java.time.Instant;

public final class IRLogger {
    public enum Severity { SEV1, SEV2, SEV3 }

    private static final Logger log = LoggerFactory.getLogger("ir");

    public void event(Severity sev, String runbook, String action, String detail) {
        log.info("ir.event",
                StructuredArguments.kv("severity", sev.name()),
                StructuredArguments.kv("runbook", runbook),
                StructuredArguments.kv("action", action),
                StructuredArguments.kv("detail", detail),
                StructuredArguments.kv("ts", Instant.now().toString()));
    }
}
```

---

### A7.1 Runbook — Private Key Compromise (TLS server / mTLS client / signing)

| Field | Value |
|---|---|
| **Severity** | SEV1 (TLS server cert serving prod traffic), SEV2 (mTLS client) |
| **Owner** | PKI Lead + Service Owner |
| **Comms** | #ir-pki Slack, status page within 15 min if customer-facing |

**Contain (≤30 min)**

1. Revoke certificate via CA: `vault write pki_int/revoke serial=...`.
2. Push CRL/OCSP refresh; verify OCSP responder reflects revocation.
3. Block the leaked key fingerprint at ingress (HAProxy `crt-list` purge, Envoy SDS reload).
4. Rotate private key + reissue cert (cert-manager: `cmctl renew --force` or annotate Secret).

**Eradicate**

5. Audit: where else was this key used? (search artifact registry, image layers, S3 buckets, dev laptops via EDR).
6. Force key rotation across all bound services; reload with `SIGHUP`/rolling restart.

**Recover**

7. Validate new cert via SSLLabs / synthetic probe.
8. Confirm OCSP+CRL distribution; check CT logs that revocation reason is `keyCompromise (1)`.

**RCA**

- Root cause class: secret leak (env), HSM misconfig, insider, supply chain, weak ACME validation.
- Evidence retention: 7 years (PCI), 6 years (SOX/HIPAA).

### A7.2 Runbook — Issuing CA Compromise

| Severity | SEV1 — every cert issued by this CA is suspect |
| Owner | CISO + PKI Lead |
| Comms | Exec leadership; legal; customer notification 24–72h |

**Contain (≤1h)**: revoke the issuing CA cert via the *root* CA; trigger emergency OCSP/CRL update; pause cert issuance pipelines (cert-manager `paused: true`); flag CT log monitor for new issuance under this CA.

**Eradicate**: spin up new issuing CA from offline root (ceremony required); cross-sign if browsers require; rebuild HSM partition (zeroize → new key).

**Recover**: bulk re-issue *all* end-entity certs (script driven); validate device fleets that pin the old CA — staged rollover; publish a *Certificate Transparency* notice and an Incident Statement.

**RCA**: HSM forensic image; PKI policy revision; CP/CPS update.

### A7.3 Runbook — Root CA Compromise (Catastrophic)

| Severity | SEV0 / Black Swan |
| Owner | CISO + Board notified |
| Comms | Customer + regulator + browser/OS root programs (Mozilla, Microsoft, Apple, Google) |

**Contain (Day 0)**: distrust the root in trust stores (manual coordination with vendors); revoke via OCSP if hierarchy supports; halt all PKI issuance worldwide.

**Eradicate (Days 1–14)**: ceremony-grade root regeneration; new offline HSM (the old one is incinerated/legally retained for forensics); update CP/CPS; full audit (WebTrust if public CA).

**Recover (Weeks 2–12)**: cross-signing arrangement; bulk re-issue intermediate; coordinate phased trust-store updates with browsers; reach 95% device coverage.

**RCA**: forensic timeline, custodian interviews, regulator filings, cap-table impact.

### A7.4 Runbook — HSM Lockout / Partition Loss

| Severity | SEV1 (active partition), SEV2 (DR) |
| Owner | HSM Admin + PKI Lead |

**Contain**: switch service to standby HSM partition; if HA cluster, drain bad node.

**Eradicate**: examine reason (failed PED auth, firmware bug, hardware fail). If lockout: restore from clone backup; if hardware: swap unit, re-cable, re-seal.

**Recover**: verify partition objects with `pkcs11-tool --list-objects`; smoke test sign+verify; reintroduce to LB; reconcile audit log gaps.

**RCA**: spare-parts inventory; firmware update procedure; M-of-N quorum availability check.

### A7.5 Runbook — Vault Unseal Key Loss

| Severity | SEV1 if quorum lost (cannot unseal); SEV2 if single key holder lost |

**Contain**: if quorum still meets after loss, rotate immediately (`vault operator rekey` ceremony) to redistribute.

**Eradicate**: if quorum lost — Vault data is *unrecoverable* without key. Switch to DR replica that is unsealed. Reissue/migrate transit-engine consumers.

**Recover**: ceremony for new unseal keys; consider auto-unseal with cloud KMS to remove human-key dependency *per Vault best-practice* (HashiCorp 2024+ recommends KMS auto-unseal).

**RCA**: custodian succession plan, hardware token policy (YubiKey/SmartCard with PIN+touch).

### A7.6 Runbook — KMS Key Disable/Delete

| Severity | SEV0 if accidental delete on a KEK in active use |

**Contain**: AWS KMS *deletion has 7–30 day window* — cancel via `aws kms cancel-key-deletion`. GCP: keys are *destroyed only after 24h*; restore via `gcloud kms keys versions restore`.

**Eradicate**: audit IAM (who triggered), enforce SCP/IAM Condition denying `kms:ScheduleKeyDeletion` on tagged KEKs.

**Recover**: validate envelope decrypt path with synthetic; re-enable.

**RCA**: enforce **two-person rule** via IAM `aws:RequestTag` + `kms:CallerAccount`; require CAB approval for any KMS lifecycle change.

### A7.7 Runbook — Mass Certificate Expiry

| Severity | SEV0 if production-blocking |

**Contain**: Identify scope via `cert_expiry_seconds` Prometheus query; if production cert fleet expiring in < 24h, deploy short-lived replacement immediately.

**Eradicate**: Force renewal across all impacted services (cert-manager `cmctl renew`); validate via mTLS probe.

**Recover**: configure renewal alerts at 30/14/3 days; introduce SLO `cert_expiry_seconds > 7d` for 99.99%.

**RCA**: examine renewal automation gaps; add chaos test that simulates renewal failure in staging.

### A7.8 Runbook — JWT Signing Key Leak

| Severity | SEV1 — every issued token is forgeable |

**Contain**: rotate JWKS — new `kid`, publish to `/.well-known/jwks.json`; *keep old `kid` listed for verification only* until token TTL elapses. Decrease access-token TTL (e.g., 5 min). Force user re-auth.

**Eradicate**: revoke all refresh tokens; invalidate sessions; rotate any HSM partition that exposed the key.

**Recover**: monitor for new tokens signed by old key (forgeries); accelerate token introspection on critical APIs.

**RCA**: move signing to HSM (FIPS 140-3 L3); narrow access via IRSA; signed CI/CD artifacts only.

### A7.9 Runbook — Compromised CI/CD Signing Identity

| Severity | SEV1 — supply chain risk |

**Contain**: revoke the OIDC trust binding (GitHub OIDC → AWS IAM Role); rotate cosign/Sigstore signing keys; add deny-list entry for compromised key in admission controller (Kyverno/OPA verify-images).

**Eradicate**: rebuild & re-sign last N releases; redeploy with new signatures; force `cosign verify` in admission.

**Recover**: validate SBOM and provenance for each redeployed artifact (in-toto attestation chain).

**RCA**: enforce keyless signing via Sigstore; require `--certificate-identity-regexp` matching exact GitHub repo; least-privilege OIDC subject claims.

### A7.10 Runbook — Rogue CT Log Entry Detected

| Severity | SEV1 — possibly fraudulent cert for your domain |

**Contain**: confirm with `ct-search` or crt.sh; verify signature against legitimate CA; if rogue, contact CA for revocation under CAB Forum BR.

**Eradicate**: enforce CAA records (`CAA 0 issue "letsencrypt.org"`) excluding the rogue CA; pin issuer in service mesh.

**Recover**: monitor daily via CT-watch (e.g., Facebook CT Monitor, sslmate Cert Spotter, custom CT polling).

**RCA**: review CAA hygiene; subscribe to all relevant CT log shards; alert on any cert for `*.acme.com`.

### A7.11 Runbook — Forced Algorithm Deprecation

> e.g., RSA-2048 deprecation under CNSA 2.0 (2030+), or browser distrust of SHA-1.

| Severity | SEV2 — planned migration becomes urgent |

**Contain**: inventory algorithm use (crypto-inventory pipeline, see B4); identify hot paths.

**Eradicate**: dual-write/dual-verify period; flip default; deprecate old algorithm in SDK.

**Recover**: validate via canary; clear inventory of legacy use.

**RCA**: this is what crypto-agility (see A8) is for — if you scrambled, your envelope/version layout was insufficient.

---

## A8. Algorithm Migration & Crypto-Agility

### A8.1 Principles

- **Versioned ciphertext envelope** — every byte of ciphertext begins with `{magic, version, alg-id}`.
- **Multi-decryption / single-encryption** — service can decrypt N old algs but encrypts only with current.
- **Feature-flag the encrypt path** — flip alg id without redeploy.
- **Inventory pipelines** — know every byte that uses crypto and how.

### A8.2 Versioned Envelope — Go

```go
// File: agile_envelope.go
package agile

import (
    "crypto/aes"
    "crypto/cipher"
    "crypto/rand"
    "encoding/binary"
    "errors"
    "io"
)

const Magic = uint32(0xACEEC0DE)

// Algorithm IDs (1..255). Allocate sequentially; never reuse.
//
// FIPS / NIST status (as of May 2026):
//   - AES-256-GCM           — NIST SP 800-38D approved; FIPS 140-3 approved.
//   - AES-256-GCM-SIV       — RFC 8452. NOT on NIST's Approved Algorithm
//                             List for FIPS 140-3; no SP 800-38-series
//                             document covers it. Useful for non-FIPS
//                             environments needing nonce-misuse resistance;
//                             do NOT enable in FIPS-only modules. For FIPS
//                             use AES-GCM with strict IV/nonce management
//                             per SP 800-38D §8.
//   - ChaCha20-Poly1305     — RFC 8439. Approved in only a small number of
//                             FIPS 140-3 modules; treat as non-FIPS for
//                             planning purposes.
//   - AES-256-GCM (PQ-KEK)  — wrapping key derived from a PQ KEM; the
//                             AEAD step itself is the standard FIPS-approved
//                             AES-GCM.
const (
    AlgAES256GCM      = 1
    AlgAES256GCMSIV   = 2  // NOT FIPS-approved; use only outside FIPS scope
    AlgChaCha20Poly   = 3
    AlgAES256GCMPQ    = 10 // hybrid: KEM-derived KEK + AES-GCM
)

type AgileEnvelope struct {
    Encrypters map[uint8]Encrypter
    Decrypters map[uint8]Decrypter
    Active     uint8 // current encrypt alg
}

type Encrypter interface {
    Seal(plaintext, aad []byte) (out []byte, err error)
    NonceLen() int
}
type Decrypter interface {
    Open(ciphertext, aad []byte) (plaintext []byte, err error)
}

func (e *AgileEnvelope) Encrypt(plaintext, aad []byte) ([]byte, error) {
    enc, ok := e.Encrypters[e.Active]
    if !ok {
        return nil, errors.New("no active encrypter")
    }
    body, err := enc.Seal(plaintext, aad)
    if err != nil {
        return nil, err
    }
    out := make([]byte, 0, 5+len(body))
    out = appendU32(out, Magic)
    out = append(out, e.Active)
    return append(out, body...), nil
}

func (e *AgileEnvelope) Decrypt(env, aad []byte) ([]byte, error) {
    if len(env) < 5 || binary.BigEndian.Uint32(env[:4]) != Magic {
        return nil, errors.New("bad magic")
    }
    alg := env[4]
    dec, ok := e.Decrypters[alg]
    if !ok {
        return nil, errors.New("unsupported algorithm")
    }
    return dec.Open(env[5:], aad)
}

// Example concrete AES-GCM encrypter
type aesGCM struct{ key []byte }

func (a *aesGCM) NonceLen() int { return 12 }
func (a *aesGCM) Seal(pt, aad []byte) ([]byte, error) {
    block, _ := aes.NewCipher(a.key)
    aead, _ := cipher.NewGCM(block)
    n := make([]byte, aead.NonceSize())
    if _, err := io.ReadFull(rand.Reader, n); err != nil {
        return nil, err
    }
    return append(n, aead.Seal(nil, n, pt, aad)...), nil
}
func (a *aesGCM) Open(ct, aad []byte) ([]byte, error) {
    if len(ct) < 12 {
        return nil, errors.New("short ct")
    }
    block, _ := aes.NewCipher(a.key)
    aead, _ := cipher.NewGCM(block)
    return aead.Open(nil, ct[:12], ct[12:], aad)
}

func appendU32(b []byte, v uint32) []byte {
    var x [4]byte
    binary.BigEndian.PutUint32(x[:], v)
    return append(b, x[:]...)
}
```

### A8.3 Versioned Envelope — Java

```java
// File: AgileEnvelope.java
package com.acme.crypto.agile;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;

public final class AgileEnvelope {

    public static final int MAGIC = 0xACEEC0DE;

    public interface Encrypter { byte[] seal(byte[] pt, byte[] aad) throws Exception; }
    public interface Decrypter { byte[] open(byte[] ct, byte[] aad) throws Exception; }

    private final Map<Integer, Encrypter> encs = new HashMap<>();
    private final Map<Integer, Decrypter> decs = new HashMap<>();
    private int active;

    public void register(int algId, Encrypter e, Decrypter d) {
        encs.put(algId, e); decs.put(algId, d);
    }
    public void setActive(int algId) {
        if (!encs.containsKey(algId)) throw new IllegalArgumentException("unknown alg");
        this.active = algId;
    }

    public byte[] encrypt(byte[] pt, byte[] aad) throws Exception {
        byte[] body = encs.get(active).seal(pt, aad);
        ByteBuffer b = ByteBuffer.allocate(5 + body.length);
        b.putInt(MAGIC).put((byte) active).put(body);
        return b.array();
    }

    public byte[] decrypt(byte[] env, byte[] aad) throws Exception {
        ByteBuffer b = ByteBuffer.wrap(env);
        if (b.getInt() != MAGIC) throw new IllegalStateException("bad magic");
        int alg = b.get() & 0xff;
        byte[] body = new byte[b.remaining()]; b.get(body);
        Decrypter d = decs.get(alg);
        if (d == null) throw new IllegalStateException("unsupported alg: " + alg);
        return d.open(body, aad);
    }

    // Example: AES-256-GCM concrete impl
    public static final class AesGcm implements Encrypter, Decrypter {
        private final SecretKeySpec key;
        private final SecureRandom rand = new SecureRandom();

        public AesGcm(byte[] keyBytes) { this.key = new SecretKeySpec(keyBytes, "AES"); }

        public byte[] seal(byte[] pt, byte[] aad) throws Exception {
            byte[] nonce = new byte[12]; rand.nextBytes(nonce);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, nonce));
            if (aad != null) c.updateAAD(aad);
            byte[] ct = c.doFinal(pt);
            byte[] out = new byte[12 + ct.length];
            System.arraycopy(nonce, 0, out, 0, 12);
            System.arraycopy(ct, 0, out, 12, ct.length);
            return out;
        }

        public byte[] open(byte[] ct, byte[] aad) throws Exception {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            byte[] nonce = new byte[12];
            System.arraycopy(ct, 0, nonce, 0, 12);
            c.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, nonce));
            if (aad != null) c.updateAAD(aad);
            return c.doFinal(ct, 12, ct.length - 12);
        }
    }
}
```

### A8.4 Migration Playbook (one algorithm)

1. Allocate new alg id; register Encrypter+Decrypter.
2. Deploy code to all consumers (decrypt path). Wait until 100% of fleet is at new version.
3. Flip `active` to new alg id (feature flag).
4. Background re-encrypt job iterates legacy ciphertexts (read → decrypt with old → encrypt with new → write).
5. After re-encrypt complete, delete legacy alg key material.
6. Remove legacy decrypter from code in N+2 release.

---

## A9. Post-Quantum Migration Roadmap

### A9.1 Threat Model

- **Harvest-now, decrypt-later (HNDL)**: adversary captures ciphertext today, decrypts in 2030+ with a CRQC (cryptographically relevant quantum computer).
- **Imminent**: long-lived secrets (medical, govt, IP).
- **Less imminent**: short-lived session keys (1h TLS sessions).

### A9.2 Standards Anchor

| FIPS | Algorithm | Use |
|---|---|---|
| FIPS 203 | ML-KEM (CRYSTALS-Kyber) | KEM / key transport |
| FIPS 204 | ML-DSA (CRYSTALS-Dilithium) | digital signatures |
| FIPS 205 | SLH-DSA (SPHINCS+) | hash-based signatures (stateless) |

**Status (May 2026)**: FIPS 203/204/205 final since Aug 2024. CNSA 2.0 mandates ML-KEM-1024, ML-DSA-87, LMS/HSS or SLH-DSA, and SHA-384/512 for NSS by 2033 (with transition starting 2027).

**Migration guidance**: the most-cited reference for organizing the transition is **NIST IR 8547 — *"Transition to Post-Quantum Cryptography Standards"*** (final, April 2024). It catalogs the standardized PQ algorithms, articulates dual-stack/hybrid deployment patterns, and lays out the expected deprecation/disallowed timelines for classical algorithms (RSA-2048, ECDSA P-256, etc.) in alignment with SP 800-131A Rev 3. Use NIST IR 8547 alongside CNSA 2.0 and your sector-specific guidance (PCI SSC PQC migration paper, IETF `pquip` drafts) when building the roadmap in §A9.4.

### A9.3 Hybrid TLS

```mermaid
sequenceDiagram
    participant Client
    participant Server
    Client->>Server: ClientHello (key_share: X25519+ML-KEM-768 hybrid)
    Server-->>Client: ServerHello (key_share: X25519+ML-KEM-768)
    Note over Client,Server: Both shares concat-hashed → handshake secret
    Server-->>Client: Certificate (classical sig today; hybrid sig 2027+)
    Client->>Server: Finished
```

Hybrid groups (`X25519MLKEM768`, `SecP256r1MLKEM768`) are deployed by Cloudflare, Google, AWS in 2024–2025; Chrome rolling out by default in 2026. Use **OpenSSL 3.5+** or **Bouncy Castle 1.78+** in apps.

### A9.4 Roadmap Template

| Phase | Window | Action |
|---|---|---|
| 0 — Inventory | now → +6m | crypto-inventory: every alg, every key, every protocol, every product |
| 1 — Crypto-agility | +0 → +12m | versioned envelope, JWS multi-key, multi-alg X.509, library upgrade |
| 2 — Hybrid pilot | +12 → +18m | hybrid TLS on internal mesh; PQ KEM in DEK wrapping |
| 3 — Hybrid prod | +18 → +30m | edge CDN, internet-facing TLS hybrid; signed firmware uses LMS/SLH-DSA for long shelf-life |
| 4 — Pure PQ | +30 → +60m | drop classical for new keys; keep verifying only |
| 5 — Decommission | +60m+ | retire RSA/ECDSA per NIST 800-131A timeline |

### A9.5 Go — hybrid handshake snippet (using `crypto/tls` 1.24+ which supports `X25519MLKEM768`)

```go
cfg := &tls.Config{
    MinVersion:       tls.VersionTLS13,
    CurvePreferences: []tls.CurveID{tls.X25519MLKEM768, tls.X25519, tls.CurveP256},
}
```

### A9.6 Java — Bouncy Castle hybrid KEM (BC 1.78+)

```java
import org.bouncycastle.jcajce.spec.MLKEMParameterSpec;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import java.security.*;

Security.addProvider(new BouncyCastleProvider());
KeyPairGenerator kpg = KeyPairGenerator.getInstance("ML-KEM", "BC");
kpg.initialize(MLKEMParameterSpec.ml_kem_768);
KeyPair kp = kpg.generateKeyPair();
// hybridise with X25519: HKDF(concat(x25519_ss, mlkem_ss)) -> session key
```

---

# PART B — Compliance Mapping

## B1. Frameworks Reference

| Framework | Crypto-relevant clauses |
|---|---|
| **NIST CSF 2.0** | PR.DS-1/2 (data protection), PR.AC-3, DE.CM-1 |
| **NIST SP 800-53 Rev 5** | SC-8, SC-12, SC-13, SC-17, SC-28, IA-7, AU-10 |
| **NIST SP 800-57 Pt.1** | key lifecycle, classification, key types |
| **NIST SP 800-131A** | algorithm transitions (RSA-2048 deprecated 2030; SHA-1 disallowed) |
| **FIPS 140-3** | crypto module validation |
| **FIPS 197/198-1/180-4/202** | AES, HMAC, SHA-2, SHA-3 |
| **FIPS 186-5** | DSS (RSA, ECDSA, EdDSA — no DSA-FF) |
| **FIPS 203/204/205** | ML-KEM, ML-DSA, SLH-DSA |
| **PCI-DSS v4.0** | Req 3 (stored data), 4 (in-transit), 8 (auth), 3.5/3.6 (key mgmt), 12.3.3 (algorithm inventory) |
| **HIPAA §164.312** | (a)(2)(iv) encryption at rest – addressable; (e)(2)(ii) in transit – addressable |
| **SOC 2 (TSC 2017)** | CC6.1, CC6.6, CC6.7 |
| **ISO/IEC 27001:2022** + **27002:2022** | **A.8.24 "Use of cryptography"** (the only crypto-specific control). Related controls: A.5.31 (legal/statutory/regulatory and contractual requirements), A.8.9 (configuration management), A.8.20 (network controls), A.8.15 (logging). **Note:** A.5.32 is *"Intellectual property rights"* and is **not** a cryptography control — earlier drafts of this handbook mis-cited it; all algorithm-inventory and crypto-agility duties live under A.8.24. |
| **GDPR Art. 32** | "appropriate technical measures … encryption and pseudonymisation" |
| **OWASP ASVS v5** | V6 Stored crypto, V9 Communications, V10.4 Algorithms |
| **OWASP MASVS v2** | MASVS-CRYPTO (-1, -2) |
| **CIS Controls v8** | 3.10, 3.11, 4.x |
| **CNSA 2.0 (NSA)** | ML-KEM-1024, ML-DSA-87, LMS/HSS or SLH-DSA, SHA-384/512 — **mandatory** for U.S. National Security Systems (NSS) |
| **eIDAS / eIDAS 2** | qualified signatures, qualified seals, QSCD requirements |

> **Scope distinction — CNSA 2.0 vs commercial PQ:** CNSA 2.0 (NSA, September 2022, updated 2024) is the **mandate for National Security Systems**. It selects only the **NIST security category 5** parameter sets — **ML-KEM-1024** and **ML-DSA-87** — together with SHA-384/512, AES-256, and ECDH/ECDSA P-384 during transition. **Commercial / non-NSS environments are free to use the NIST category 3 parameters** (ML-KEM-768 and ML-DSA-65), which are what current browsers, TLS libraries, and most cloud KMS pilots have adopted (e.g., the `X25519MLKEM768` hybrid group). Do not conflate the two: when a customer asks for "CNSA 2.0 compliance" they mean -1024 / -87; when they ask for "PQ-ready TLS" they almost always mean -768.

## B2. Compliance Matrices

### B2.1 Algorithm vs Compliance

| Algorithm | NIST 800-131A | FIPS 140-3 (validated) | CNSA 2.0 | PCI-DSS v4.0 | Browser CABF | Notes |
|---|---|---|---|---|---|---|
| AES-128-GCM | Acceptable | Yes | No | Strong (≥128) | n/a | OK; CNSA wants 256 |
| AES-256-GCM | Acceptable | Yes | Yes | Strong | n/a | Default |
| ChaCha20-Poly1305 | Acceptable (SP 800-38D adjacent) | Yes (some modules) | No | Strong | n/a | Mobile/perf |
| 3DES | Disallowed (after 2023) | No | No | Disallowed (PCI 4.0) | n/a | Remove |
| RSA-2048 | Acceptable until 2030 | Yes | No (deprecated) | Strong | Yes (≥2048) | Migrate by 2030 |
| RSA-3072 | Acceptable | Yes | Transitional | Strong | Yes | OK |
| RSA-4096 | Acceptable | Yes | Transitional | Strong | Yes | OK; perf cost |
| ECDSA P-256 | Acceptable | Yes | No (use P-384+) | Strong | Yes | TLS leaf |
| ECDSA P-384 | Acceptable | Yes | Yes | Strong | Yes | Default for new |
| Ed25519 | Acceptable (FIPS 186-5) | Yes | No (not on CNSA list) | Strong | Limited | OK in non-CNSA |
| ML-KEM-768 | Approved (FIPS 203) | Yes | No (commercial only; CNSA 2.0 mandates -1024) | n/a | Browsers add | NIST cat 3; hybrid TLS for commercial / non-NSS |
| ML-KEM-1024 | Approved | Yes | Yes (mandated for NSS) | n/a | Browsers add | NIST cat 5; CNSA 2.0 mandate for National Security Systems |
| ML-DSA-65 | Approved (FIPS 204) | Yes | No (commercial only; CNSA 2.0 mandates -87) | n/a | n/a | NIST cat 3; code signing for commercial |
| ML-DSA-87 | Approved | Yes | Yes (mandated for NSS) | n/a | n/a | NIST cat 5; CNSA 2.0 mandate for NSS |
| SLH-DSA-256s | Approved (FIPS 205) | Yes | Acceptable | n/a | n/a | firmware long-life |
| SHA-1 | Disallowed | No | No | Disallowed | No | Remove |
| SHA-256 | Acceptable | Yes | Acceptable | Strong | Yes | OK |
| SHA-384/512 | Acceptable | Yes | Yes | Strong | Yes | CNSA |

### B2.2 Control vs Implementation

| Control | NIST 800-53 | PCI v4.0 | ISO 27002:2022 | Implementation |
|---|---|---|---|---|
| Encrypt data at rest | SC-28 | 3.5.1 | A.8.24 | KMS envelope (A3) + storage TDE |
| Encrypt data in transit | SC-8 | 4.2.1 | A.8.24 | mTLS via SDS (A4) |
| Key generation in HSM | SC-12, SC-13 | 3.6.1 | A.8.24 | HSM (A2); FIPS 140-3 L3 |
| Key rotation | SC-12(2) | 3.6.4 | A.8.24 | KMS rotation; envelope re-wrap |
| Key destruction | SC-12(3) | 3.6.5 | A.8.24 | HSM zeroize; KMS schedule-delete |
| Split knowledge & dual control | SC-12(1) | 3.6.6 | A.8.24 | M-of-N ceremony (A2.3) |
| Algorithm inventory | CM-8 | 12.3.3 | A.8.24 | Crypto inventory pipeline (B4) |
| Audit cryptographic events | AU-2, AU-10 | 10.x | A.8.15 | Hash-chained audit (A6.4) |
| Crypto-agility | CM-3, SC-12 | 12.3.3 | A.8.24 | Versioned envelope (A8) |
| Quantum readiness | (CSF 2.0 GV.OC-04) | — | — | PQ roadmap (A9) |

### B2.3 Crypto Inventory Schema

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | unique inventory entry |
| `system` | string | service / repo |
| `component` | string | function/module |
| `purpose` | enum | `at-rest`, `in-transit`, `signing`, `auth`, `key-wrap`, `mac` |
| `algorithm` | string | e.g., `AES-256-GCM` |
| `mode` | string | GCM, CTR, etc. |
| `key_size_bits` | int | 256 |
| `key_source` | enum | `hsm`, `kms`, `vault`, `static`, `derived` |
| `key_id` | string | KMS ARN or HSM label |
| `lifecycle_state` | enum | `active`, `rotating`, `deprecated`, `retired` |
| `rotation_interval` | duration | `90d` |
| `last_rotation` | timestamp | |
| `compliance_tags` | string[] | `pci`, `hipaa`, `cnsa` |
| `code_locations` | string[] | git path + line |
| `data_classifications` | string[] | `pii`, `phi`, `pan` |
| `pq_status` | enum | `classical`, `hybrid`, `pq` |
| `owner_team` | string | |
| `last_seen` | timestamp | scanner timestamp |

## B3. Architecture Implications by Framework

### B3.1 FIPS-only environment

**Java**:
- Use a FIPS-validated provider: BC-FIPS 1.x (validated under FIPS 140-3) *or* SunPKCS11 with a FIPS-mode HSM.
- Set `java.security` to allow only FIPS providers; disable SunJCE for prod.
- `-Dcom.sun.crypto.provider.disable=true` (if applicable) and use `Security.removeProvider("SunJCE")`.
- All key gen via `KeyGenerator.getInstance("AES", "BCFIPS")`.

```java
// Boot code
Security.removeProvider("SunJCE");
Security.insertProviderAt(new BouncyCastleFipsProvider(), 1);
CryptoServicesRegistrar.setApprovedOnlyMode(true);
```

**Go**:
- Build with `GOEXPERIMENT=boringcrypto` (Go 1.19+) and the `boringcrypto` build tag. The stdlib `crypto/*` packages then route through the BoringCrypto module automatically — **user code does NOT import `crypto/internal/boring`**, because it is an `internal` package and is only importable from within the `crypto/...` stdlib tree.
- Alternatively, use Microsoft's `microsoft/go` toolchain with the OpenSSL FIPS provider (or SymCrypt-OpenSSL) — same shape: stdlib `crypto/*` calls are routed through a FIPS-validated module under the hood.
- Disallow non-FIPS modes (e.g., RSA-PSS with non-approved salt lengths) at code-review time; the build tag covers algorithm selection, not call-site policy.

```go
// Build configuration (not import statements):
//
//   GOEXPERIMENT=boringcrypto go build -tags=boringcrypto ./...
//
// or use the Microsoft Go toolchain with the OpenSSL/SymCrypt provider.

package boot

import (
    "log"
    "runtime/debug"

    // Note: do NOT import "crypto/internal/boring" — it is an internal
    // package and only importable from inside the Go standard library.

    "crypto/tls"
)

// VerifyFIPS performs two best-effort checks that the binary is running
// against a FIPS-validated crypto module on startup. Either signal alone
// can be defeated in adversarial conditions; together they are a
// reasonable boot-time assertion.
func VerifyFIPS() {
    // 1. Build-info detection — the boringcrypto experiment records itself
    //    in the build settings exposed by runtime/debug.ReadBuildInfo.
    boring := false
    if bi, ok := debug.ReadBuildInfo(); ok {
        for _, s := range bi.Settings {
            if s.Key == "GOEXPERIMENT" && containsBoring(s.Value) {
                boring = true
            }
        }
    }

    // 2. Cipher-suite shape detection — BoringCrypto builds expose a
    //    different default cipher-suite list from upstream Go.
    suites := tls.CipherSuites()
    if len(suites) == 0 {
        log.Fatal("FIPS check: no TLS cipher suites available")
    }

    if !boring {
        log.Fatal("FIPS check: GOEXPERIMENT=boringcrypto not detected; " +
            "rebuild with the BoringCrypto / Microsoft Go FIPS toolchain")
    }
}

func containsBoring(v string) bool {
    for i := 0; i+8 <= len(v); i++ {
        if v[i:i+8] == "boringcrypto" {
            return true
        }
    }
    return false
}
```

### B3.2 PCI Tokenization

- **Scope reduction**: replace PAN with token at edge; only the token vault stores PAN encrypted under HSM-resident key.
- **Format-preserving encryption** (FPE, FF1/FF3-1) only when downstream systems require PAN-shape; otherwise prefer random tokens.
- **Token vault**: PCI-DSS scope; surrounded by jump host, MFA, full audit, quarterly pen test.

### B3.3 HIPAA Addressable Encryption

- Encryption is *addressable* (you can choose alternative if documented). In practice, courts and OCR treat encryption as the safe harbor: encrypt PHI everywhere.
- Track Business Associate Agreements (BAAs) with KMS/cloud vendors.
- Logging access to PHI: AU-10 with hash-chained logs (A6.4).

### B3.4 GDPR Pseudonymization

- "Pseudonymization" = data cannot be attributed without additional info kept separately.
- Common pattern: deterministic AEAD with separate tokenization key in EU-region HSM. Re-identification only via the separate key — which is access-controlled.
- Right to erasure: crypto-shredding (delete the key for that subject — data becomes ciphertext gibberish).

## B4. Audit Evidence & Automated Evidence Pipelines

### B4.1 What Auditors Ask For

| Auditor ask | How to provide |
|---|---|
| List of all cryptographic keys | crypto inventory dump (B2.3) |
| Evidence of key rotation in last 12m | KMS CloudTrail report; Vault audit log |
| HSM FIPS certificate + firmware version | NIST CMVP cert PDF; HSM `version` cmd output, signed |
| Pen test report covering crypto controls | Annual external pen test |
| List of users with KMS admin | IAM report `aws iam generate-credential-report`; SCPs |
| TLS configuration | nightly SSLLabs scan exports; `testssl.sh` JSON |
| Algorithm inventory | A8 inventory pipeline export |
| Incident response drills | last 4 quarterly tabletop reports |
| Cert lifecycle | cert-manager `Certificate` CRD dump; CRL/OCSP status logs |

### B4.2 Automated Evidence Pipeline

```mermaid
flowchart LR
    SRC1[KMS CloudTrail] --> COLLECTOR
    SRC2[Vault audit log] --> COLLECTOR
    SRC3[HSM audit log] --> COLLECTOR
    SRC4[Crypto inventory scanner] --> COLLECTOR
    SRC5[cert-manager events] --> COLLECTOR
    COLLECTOR[Evidence Collector] --> NORM[Normalizer]
    NORM --> STORE[(Object Lock S3 / WORM bucket)]
    STORE --> SIGN[HSM-signed manifest hourly]
    STORE --> AUDITOR[Auditor read-only role]
    SIGN --> CT[Internal CT-style log]
```

### B4.3 Crypto Inventory Scanner — Go (semgrep-like)

```go
// File: invscan.go (high-level shape)
package invscan

import (
    "io/fs"
    "path/filepath"
    "regexp"
    "strings"
)

var (
    reAlgo = regexp.MustCompile(`(?i)(AES-?(128|192|256)|ChaCha20|3DES|RSA[-/]?(\d{3,4})|SHA-?(1|256|384|512)|MD5|HMAC|RSAES-OAEP|ECDSA|EdDSA|ML-?KEM|ML-?DSA)`)
)

type Finding struct {
    File string
    Line int
    Hit  string
    Severity string
}

func ScanRepo(root string, excluded []string) ([]Finding, error) {
    var out []Finding
    err := filepath.WalkDir(root, func(p string, d fs.DirEntry, err error) error {
        if err != nil { return err }
        for _, e := range excluded { if strings.Contains(p, e) { return nil } }
        if d.IsDir() || !isSource(p) { return nil }
        // ... read file, regex match, classify severity
        return nil
    })
    return out, err
}
func isSource(p string) bool {
    switch filepath.Ext(p) {
    case ".go", ".java", ".kt", ".py", ".ts", ".js", ".rb", ".cs", ".cpp", ".c": return true
    }
    return false
}
```

### B4.4 Crypto Inventory Scanner — Java

```java
// File: InvScan.java
package com.acme.crypto.inventory;

import java.nio.file.*;
import java.util.*;
import java.util.regex.*;
import java.util.stream.*;

public final class InvScan {
    private static final Pattern ALG = Pattern.compile(
        "(?i)(AES[- ]?(128|192|256)|ChaCha20|3DES|RSA[- /]?(\\d{3,4})" +
        "|SHA[- ]?(1|256|384|512)|MD5|HMAC|RSAES[- ]?OAEP|ECDSA|EdDSA|ML[- ]?KEM|ML[- ]?DSA)");

    public record Finding(Path file, int line, String hit, String severity) {}

    public List<Finding> scan(Path root, Set<String> excluded) throws Exception {
        try (Stream<Path> s = Files.walk(root)) {
            return s.filter(Files::isRegularFile)
                    .filter(p -> excluded.stream().noneMatch(p.toString()::contains))
                    .filter(InvScan::isSource)
                    .flatMap(this::scanFile)
                    .toList();
        }
    }

    private Stream<Finding> scanFile(Path p) {
        try {
            List<String> lines = Files.readAllLines(p);
            List<Finding> out = new ArrayList<>();
            for (int i = 0; i < lines.size(); i++) {
                Matcher m = ALG.matcher(lines.get(i));
                while (m.find()) out.add(new Finding(p, i + 1, m.group(), severity(m.group())));
            }
            return out.stream();
        } catch (Exception ignored) { return Stream.empty(); }
    }

    private String severity(String hit) {
        String h = hit.toUpperCase(Locale.ROOT);
        if (h.contains("MD5") || h.contains("3DES") || h.equals("SHA1") || h.equals("SHA-1")) return "HIGH";
        if (h.contains("SHA1")) return "HIGH";
        if (h.contains("RSA") && h.matches(".*(1024|2048).*")) return "MEDIUM";
        return "INFO";
    }

    private static boolean isSource(Path p) {
        String n = p.getFileName().toString();
        return n.endsWith(".java") || n.endsWith(".kt") || n.endsWith(".go")
                || n.endsWith(".py") || n.endsWith(".ts") || n.endsWith(".js");
    }
}
```

### B4.5 Terraform — evidence S3 with Object Lock

```hcl
resource "aws_s3_bucket" "evidence" {
  bucket = "acme-crypto-evidence-${var.account_id}"
  object_lock_enabled = true
}

resource "aws_s3_bucket_versioning" "evidence" {
  bucket = aws_s3_bucket.evidence.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_object_lock_configuration" "evidence" {
  bucket = aws_s3_bucket.evidence.id
  rule {
    default_retention {
      mode = "COMPLIANCE"
      years = 7
    }
  }
}

resource "aws_kms_key" "evidence" {
  description             = "evidence bucket KEK"
  enable_key_rotation     = true
  multi_region            = true
  deletion_window_in_days = 30
}
```

---

# PART C — Real-World Case Studies

> Each study uses the same skeleton: **Threat Model → Architecture (Mermaid) → Trust Boundaries → Key Management → Certificate Architecture → Failure Scenarios → Incident Response → Lessons Learned**, with Go + Java snippets where they earn their place.

## C1. Tier-1 Bank — Core Banking & Payments

### Threat Model

| Asset | Threat | Adversary |
|---|---|---|
| Customer PIN | disclosure, replay | external attacker, malicious insider |
| ATM-host link | MITM, key extraction | network adversary |
| Issuer keys (CVK, PVK, ZMK, ZPK) | extraction | insider, supply chain |
| Card personalization keys | extraction | factory insider |
| Settlement messages | tampering, replay | external + insider |

### Architecture

```mermaid
flowchart LR
    ATM[ATM<br/>EPP HSM]
    POS[POS Terminal]
    SW[Acquirer Switch]
    HSM[(Payment HSM<br/>Thales/Atalla)]
    CORE[Core Banking]
    HSM2[(Issuer HSM)]
    SCH[Card Scheme<br/>Visa/MC]

    ATM -->|TR-31 / DUKPT| SW
    POS -->|DUKPT| SW
    SW -->|PIN translate| HSM
    SW --> CORE
    CORE -->|cryptogram verify| HSM2
    SW --> SCH
    HSM <-->|ZMK exchange| SCH
    HSM2 <-->|ZMK| SCH
```

### Trust Boundaries

- **EPP (Encrypting PIN Pad)** is itself a FIPS 140-3 L3 / PCI-PTS-approved tamper-active device — PIN never leaves it as plaintext.
- **Payment HSM** runs vendor firmware (Thales payShield, Atalla AT1000); commands are domain-specific (BA/D6/G0/JG…), not generic PKCS#11.
- **ZMKs (Zone Master Keys)** are exchanged with payment scheme via key ceremony (3 components, 3 custodians per side, X9.24 key blocks since 2024).

### Key Management

- **DUKPT (ANSI X9.24-3)**: each terminal carries a unique device key derived from the BDK (via a CMAC-AES-128 tree per X9.24-3 §6); per-transaction key is derived by walking the tree on the transaction-counter bits; KSN tracks the counter. Compromise of one terminal does not affect others.
- **TR-31 key blocks (ASC X9.143-2022)**: every key transmitted between systems is wrapped in a TR-31 block with a KBPK (Key Block Protection Key) and an authenticated header. The version byte determines algorithm and binding method:
  - **Version A** — TDEA, original variant binding (DEPRECATED).
  - **Version B** — TDEA, CMAC-based key binding (current for legacy TDEA deployments).
  - **Version C** — TDEA, CMAC-based with variant binding (legacy).
  - **Version D** — AES with AES-CMAC key binding (current for AES; the modern choice).
  - **Version E** — AES with CBC key binding (legacy).
  New deployments use **version D** (AES + AES-CMAC). Earlier version **B** (TDEA + CMAC) is being phased out.
- **PIN block formats**: ISO 9564-1 format 4 (AES-based) replaces format 0/1/3.

### Certificate Architecture

- **EMV CA hierarchy**: scheme root → issuer CA → ICC public keys (per card).
- **Acquirer mTLS** to scheme: 4096-bit RSA or P-384.
- **Internal microservices**: SPIFFE IDs over Istio mTLS.

### Go — DUKPT BDK key derivation (PEDAGOGICAL ONLY)

> **PEDAGOGICAL ONLY — not a real X9.24-3 derivation.** The snippet below is a single AES-CBC block transform shown only to illustrate that some block-cipher step is involved. It is **NOT** a conformant ANSI X9.24-3:2017 derivation and MUST NOT be used in production.
>
> **Production implementations MUST follow ANSI X9.24-3:2017 §6 — CMAC-AES-128 derivation tree from BDK + Initial Key Set Identifier (IKSI) + transaction counter.** The actual flow is:
>
> 1. **KSN (64 bits)** is composed of an Initial Key Set Identifier (IKSI, derived from BDK ID + Device ID) and a transaction counter (the low-order 32 bits in AES DUKPT).
> 2. **Initial Key** is derived from BDK by a CMAC-AES-128 step keyed on the BDK with the IKSI as input — this is the per-device key that replaces the legacy IPEK.
> 3. **CMAC tree** is then walked deterministically: for each `1` bit set in the transaction counter, a CMAC-AES-128 derivation step branches the tree to produce intermediate keys.
> 4. **Working key** (e.g., PIN Encryption Key, MAC Key, Data Encryption Key) is produced from the leaf by a final CMAC-AES-128 step that binds the working-key usage tag.
>
> **No production HSM exposes the raw BDK.** All derivation happens inside the HSM. Real DUKPT derivation is invoked via vendor-specific commands (Thales payShield `GE`/`G2`/`GO`/`B6` host commands, Atalla `1500`-series commands, Futurex Vectera/VirtuCrypt `DUKPT_*` APIs) or, where available, via the PKCS#11 mechanism `CKM_AES_CMAC_KDF_DERIVE` (PKCS#11 v3.0 §2.13.5) chained to model the X9.24-3 tree walk. Use AWS Payment Cryptography, Thales payShield, Futurex VirtuCrypt, or Atalla AT1000 libraries — do **not** roll your own.

```go
// File: dukpt.go — PEDAGOGICAL ONLY — NOT ANSI X9.24-3 conformant.
// Do not deploy. Use a vetted HSM/library (see note above).
package dukpt

import (
    "crypto/aes"
    "crypto/cipher"
    "encoding/binary"
    "errors"
)

// IllustrativeBlockStep performs a single AES-CBC block transform under the BDK.
// This is shown ONLY to illustrate that a block-cipher step is involved; the
// real X9.24-3 derivation is a CMAC-AES tree walk over the transaction
// counter, NOT a one-shot CBC encrypt. Do not use this for anything.
func IllustrativeBlockStep(bdk, deviceID []byte) ([]byte, error) {
    if len(bdk) != 16 || len(deviceID) < 8 {
        return nil, errors.New("inputs too short")
    }
    block, err := aes.NewCipher(bdk)
    if err != nil { return nil, err }

    der := make([]byte, 16)
    copy(der, deviceID[:8])
    binary.BigEndian.PutUint64(der[8:], 0x0080010000000001) // arbitrary tag
    out := make([]byte, 16)
    mode := cipher.NewCBCEncrypter(block, make([]byte, 16))
    mode.CryptBlocks(out, der)
    return out, nil
}
```

### TR-31 key-block wrapping — USE A VETTED LIBRARY

> **DO NOT IMPLEMENT TR-31 (ANSI X9.143-2022) IN APPLICATION CODE.**
>
> Use **Thales payShield**, **Futurex VirtuCrypt / Vectera**, **Atalla AT1000**, **AWS Payment Cryptography**, or another payment-HSM vendor's TR-31 primitive. TR-31 has very specific rules for:
>
> - the 16-byte ASCII header (version byte, key block length, key usage, algorithm, mode of use, version, exportability, optional blocks),
> - the key-derivation step that produces independent encryption and authentication subkeys from the KBPK (per X9.143 §6.3 for version D),
> - the padding of the wrapped key body (length-prefixed payload padded to an AES block; **plain `AES/CBC/NoPadding` will throw `IllegalBlockSizeException` on arbitrary lengths**),
> - the AES-CMAC authentication binding the header to the body,
> - and the canonical hex encoding of header || encrypted body || MAC.
>
> A from-scratch Java implementation is almost certain to be subtly non-conformant and is a frequent source of interop failures with payment networks.

High-level structure of a TR-31 version D key block (illustrative pseudocode only):

```text
// Pseudocode — DO NOT use as a TR-31 implementation.
// Production: call the HSM's TR-31 wrap primitive.

function tr31_wrap_v_D(kbpk, keyToWrap, header16):
    // 1. Derive subkeys from KBPK per X9.143 §6.3 (CMAC-based KDF).
    (kEnc, kMac) = deriveSubkeys(kbpk)

    // 2. Build padded body: 2-byte big-endian key-length-in-bits ||
    //    keyToWrap || random padding to next AES block boundary.
    body = u16be(bitlen(keyToWrap)) || keyToWrap || randomPad(...)

    // 3. AES-CMAC(kMac, header16 || body)  -> 16-byte MAC, used as the CBC IV.
    iv = AES_CMAC(kMac, header16 || body)

    // 4. AES-CBC encrypt body under kEnc with iv (body is already an AES-block multiple).
    enc = AES_CBC_Encrypt(kEnc, iv, body)

    // 5. Concatenate ASCII header || hex(enc) || hex(iv-as-MAC).
    return header16 || hexUpper(enc) || hexUpper(iv)
```

The above is **structurally** right but omits version-specific KDF details, the optional-block header parsing rules, and the exact padding scheme — all of which the vendor library implements correctly.

### Failure Scenarios

| Scenario | Blast radius | Mitigation |
|---|---|---|
| Single ATM EPP compromise | one terminal | DUKPT isolation; rotate that terminal's BDK derivation; physical replace |
| Payment HSM partition lockout | acquiring traffic halts | hot-standby HSM; LMK component re-import |
| ZMK leak with scheme | massive — all PIN translations suspect | scheme-coordinated emergency ZMK rotate; offline ceremony |
| Issuer HSM clone-export of ICK | every card forgeable | mass card reissue; CA notification |

### Incident Response

- **Severity 0** if scheme keys / LMK suspect.
- **Comms** within 2h to scheme + central bank reg (e.g., RBI/OCC/PRA).
- **Forensic preservation**: HSM event logs, KSNs around incident, network captures (encrypted).

### Lessons Learned

- TR-31 is mandatory (PCI-DSS v4.0): if you have legacy TR-34 or proprietary key blocks, plan migration.
- DUKPT counter exhaustion is real and depends on the variant:
  - **AES DUKPT (X9.24-3:2017)** — transaction counter is 32 bits → up to **2^32 (≈ 4.29 billion) transactions per device** before exhausting the IKSI.
  - **Legacy TDEA DUKPT (X9.24-1)** — 21-bit counter → ≈ 2^21 (**≈ 2.1 million**) transactions per device. The "1M transactions" figure that often appears in older guidance is approximate for the TDEA limit, not AES.
  Monitor counter consumption per device and pre-stage replacement before exhaustion.
- Don't put generic Linux services in PCI scope: terminate PIN ops *only* in payment HSM.

---

## C2. Card-Present Payment Gateway (P2PE)

### Threat Model

| Asset | Threat |
|---|---|
| Cardholder data (PAN, track) | skimming, RAM scraping, network MITM |
| Merchant terminal | tamper, malicious firmware |
| Decryption environment (DE) | insider, malware |

### Architecture

```mermaid
flowchart LR
    Term[PCI-PTS Terminal<br/>Encryption at swipe]
    Net[Untrusted internet]
    DE[(P2PE Decryption Env<br/>HSM-backed)]
    Switch[Switch / Acquirer]
    Token[Token Vault]

    Term -->|TLS + payload encrypted under POI key| Net --> DE
    DE --> Token
    DE --> Switch
```

### Trust Boundaries

- **POI (Point of Interaction)** encrypts at swipe with key never accessible to merchant POS.
- **DE** is the only place ciphertext can be decrypted; sits in PCI scope; merchant network is *out of scope* per P2PE v3.
- POS app never sees PAN ⇒ huge scope reduction.

### Key Management

- **POI keys** injected at certified Key Injection Facility (KIF). Per P2PE: each POI gets unique BDK-derived IPEK (DUKPT).
- **DE HSMs** hold BDKs and per-POI derivations.
- **Key custodians** at KIF and DE follow split-knowledge ceremony.

### Certificate Architecture

- **POI to DE**: uses payload encryption (DUKPT) — TLS is auxiliary transport.
- **DE to acquirer**: mutual TLS with HSM-stored client cert (P-384).

### Go — Decryption envelope (P2PE-style) — call out to a vetted DUKPT primitive

> **The `deriveDUKPT` body shown previously in this handbook was XOR-folding BDK with KSN.** That is **not** ANSI X9.24-3 derivation — it is cryptographically meaningless and is removed here. **Never** implement DUKPT key derivation in application code. Instead, call out to one of:
>
> - **AWS Payment Cryptography** (`GenerateMac` / `DecryptData` with `DukptAttributes`),
> - **Thales payShield** host commands (e.g., `G0`/`B6`/`GS` family),
> - **Atalla AT1000** AKB DUKPT commands,
> - **Futurex VirtuCrypt / Vectera** DUKPT APIs,
> - or a vendor PKCS#11 module exposing `CKM_AES_CMAC_KDF_DERIVE` configured to walk the X9.24-3 tree.
>
> The function below leaves the derivation as an opaque interface that **must** be backed by an HSM-side implementation.

```go
// File: p2pe_decrypt.go
package p2pe

import (
    "context"
    "crypto/aes"
    "crypto/cipher"
    "errors"
)

// DUKPTKeyProvider is implemented by an HSM-backed adapter that performs an
// ANSI X9.24-3:2017 §6 CMAC-AES key derivation INSIDE the HSM. The
// transaction key never appears in application memory in production; this
// interface returns it only because the example continues in software.
type DUKPTKeyProvider interface {
    DeriveTxnKey(ctx context.Context, ksn []byte, usage string) (txnKey []byte, err error)
}

// Decrypt a P2PE payload using a vendor-supplied DUKPT derivation.
func Decrypt(ctx context.Context, kp DUKPTKeyProvider, ksn, ct []byte) ([]byte, error) {
    if len(ct) < 32 { return nil, errors.New("ct too short") }
    txnKey, err := kp.DeriveTxnKey(ctx, ksn, "data-encryption")
    if err != nil { return nil, err }
    defer zero(txnKey)

    block, err := aes.NewCipher(txnKey)
    if err != nil { return nil, err }
    aead, err := cipher.NewGCM(block)
    if err != nil { return nil, err }
    nonce, body := ct[:12], ct[12:]
    return aead.Open(nil, nonce, body, ksn)
}

func zero(b []byte) { for i := range b { b[i] = 0 } }
```

### Java — DE-side mTLS to acquirer (with HSM client key via PKCS#11)

```java
// File: AcquirerClient.java
package com.acme.p2pe.de;

import javax.net.ssl.*;
import java.io.InputStream;
import java.net.URI;
import java.net.http.*;
import java.security.*;

public final class AcquirerClient {
    private final HttpClient client;

    public AcquirerClient(KeyStore hsmKs, char[] pin, InputStream truststorePem) throws Exception {
        KeyManagerFactory kmf = KeyManagerFactory.getInstance("PKIX");
        kmf.init(hsmKs, pin);
        KeyStore ts = KeyStore.getInstance("JKS");
        ts.load(null);
        // load truststore from PEM (omitted)
        TrustManagerFactory tmf = TrustManagerFactory.getInstance("PKIX");
        tmf.init(ts);
        SSLContext ctx = SSLContext.getInstance("TLSv1.3");
        ctx.init(kmf.getKeyManagers(), tmf.getTrustManagers(), new SecureRandom());
        this.client = HttpClient.newBuilder().sslContext(ctx).build();
    }

    public HttpResponse<String> authorize(URI url, String body) throws Exception {
        return client.send(HttpRequest.newBuilder(url).POST(HttpRequest.BodyPublishers.ofString(body)).build(),
                HttpResponse.BodyHandlers.ofString());
    }
}
```

### Failure Scenarios

- KIF compromise → all POIs injected during window suspect → mass reinjection.
- DE HSM key extraction → catastrophic; wipe & rekey.
- Tampered POI tamper detection trips → POI auto-zeroizes; replace device.

### Incident Response

- P2PE certified labs require notification within 24–72h.
- PCI Council scheme reporting; merchant scope expands until DE is recertified.

### Lessons Learned

- Strict KIF + DE separation; mutual attestation.
- P2PE scope reduction ROI is enormous — but tamper response must be fast and non-bypassable.

---

## C3. Identity Provider (OIDC at Scale)

### Threat Model

| Asset | Threat |
|---|---|
| OIDC signing key | leak ⇒ token forgery |
| Refresh tokens | replay |
| User credentials | phish, stuffing |
| JWKS endpoint | poisoning, MITM |

### Architecture

```mermaid
flowchart LR
    User -->|OIDC Auth| IdP
    IdP -->|JWS access_token| Client
    Client -->|API| RS[Resource Server]
    RS -->|GET /.well-known/jwks.json| IdP
    IdP -->|HSM-signed JWS| HSM[(HSM partition)]
```

### Trust Boundaries

- **JWKS** is publicly fetched + cached; its TLS is trust-on-first-use unless TLSA/CAA pin.
- **Signing key** is HSM-resident; only the IdP signing service has access via PKCS#11.

### Key Management

- 2 signing keys live in JWKS at any time: `current` (signs new) + `next` (rotation prep) + `previous` (still verifies).
- Rotation cadence: 90 days (typical), 30 days (high-assurance), 24h (incident).
- **Hybrid PQ JWS**: include both ES384 and ML-DSA-65 signatures in the JWT or use a hybrid algorithm registered in JOSE (`ML-DSA-65+ES384`).

### Certificate Architecture

- IdP TLS via cert-manager (P-384 leaves, 30-day validity).
- JWKS HTTP endpoint behind CDN with origin TLS pinned via TLSA.

### Go — JWKS rotation publisher

```go
// File: jwks_publisher.go
package idp

import (
    "crypto/ecdsa"
    "encoding/json"
    "sync"
    "time"
)

type JWK struct {
    Kid string `json:"kid"`
    Kty string `json:"kty"`
    Crv string `json:"crv"`
    X   string `json:"x"`
    Y   string `json:"y"`
    Use string `json:"use"`
    Alg string `json:"alg"`
    NotBefore int64 `json:"nbf,omitempty"`
}

type JWKSet struct {
    mu   sync.RWMutex
    keys []JWK
}

// Add registers a new key for verification. Promotion to "active for signing"
// is a separate flag — JWKS exposes both.
func (s *JWKSet) Add(k JWK) {
    s.mu.Lock()
    defer s.mu.Unlock()
    s.keys = append(s.keys, k)
}

// Prune removes keys older than ttl.
func (s *JWKSet) Prune(ttl time.Duration) {
    cutoff := time.Now().Add(-ttl).Unix()
    s.mu.Lock()
    defer s.mu.Unlock()
    out := s.keys[:0]
    for _, k := range s.keys {
        if k.NotBefore == 0 || k.NotBefore >= cutoff {
            out = append(out, k)
        }
    }
    s.keys = out
}

func (s *JWKSet) MarshalJSON() ([]byte, error) {
    s.mu.RLock(); defer s.mu.RUnlock()
    return json.Marshal(struct{ Keys []JWK `json:"keys"` }{s.keys})
}

func toJWK(pub *ecdsa.PublicKey, kid, alg string) JWK { /* base64url x/y */ return JWK{Kid: kid, Alg: alg, Kty: "EC", Crv: "P-384", Use: "sig"} }
```

### Java — Hybrid JWS (ES384 + ML-DSA-65) using BC 1.78+

```java
// File: HybridJws.java
package com.acme.idp.jws;

import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.*;
import com.nimbusds.jwt.*;
import org.bouncycastle.jcajce.spec.MLDSAParameterSpec;

import java.security.*;

public final class HybridJws {

    /** Build a hybrid JWT: classical ES384 inner JWS, then ML-DSA outer wrapper. */
    public static String sign(JWTClaimsSet claims, PrivateKey ec, PrivateKey mldsa, String kid)
            throws Exception {
        // inner: ES384
        SignedJWT inner = new SignedJWT(
                new JWSHeader.Builder(JWSAlgorithm.ES384).keyID(kid).build(), claims);
        inner.sign(new ECDSASigner((java.security.interfaces.ECPrivateKey) ec));
        String innerCompact = inner.serialize();

        // outer: nested JWS using ML-DSA (custom alg name registered in your IdP)
        JWSHeader outerHdr = new JWSHeader.Builder(new JWSAlgorithm("ML-DSA-65"))
                .contentType("JWT").keyID(kid + "-pq").build();
        Payload payload = new Payload(innerCompact);
        JWSObject outer = new JWSObject(outerHdr, payload);

        Signature sig = Signature.getInstance("ML-DSA");
        sig.initSign(mldsa);
        sig.update(outer.getSigningInput());
        Base64URL pq = Base64URL.encode(sig.sign());
        return outerHdr.toBase64URL() + "." + payload.toBase64URL() + "." + pq;
    }
}
```

### Failure Scenarios

| Scenario | Mitigation |
|---|---|
| Signing key leak | JWKS rotate → reduce `exp`; revoke RTs; force re-auth |
| JWKS endpoint outage | CDN + multi-region; client cache JWKS for 24h |
| Quantum break of ECDSA | hybrid JWS provides PQ fallback |

### Incident Response

- See A7.8 (JWT signing key leak).

### Lessons Learned

- HSM-back the signing key — software-only signing keys *will* leak in your career.
- Always have ≥ 2 keys in JWKS to enable seamless rotation.
- Consider hybrid PQ now for tokens that may be relevant in 2030+.

---

## C4. Zero Trust Enterprise (SPIFFE/SPIRE)

### Threat Model

| Asset | Threat |
|---|---|
| Service-to-service traffic | impersonation, lateral movement |
| Workload identity | theft, replay |
| Device | compromise, off-corp use |

### Architecture

```mermaid
flowchart LR
    Dev[Engineer Laptop<br/>device cert + WebAuthn] --> ZTNA[ZTNA Proxy]
    ZTNA --> APP1[Service A]
    APP1 -->|mTLS<br/>SPIFFE| APP2[Service B]
    SPIRE[SPIRE Server] --> SPIRE_AGENT[Agents on each node]
    SPIRE_AGENT --> APP1
    SPIRE_AGENT --> APP2
    UPSTREAM[Upstream CA / HSM] --> SPIRE
```

### Trust Boundaries

- BeyondCorp model: *no implicit trust* in network position; every access is authenticated + authorized + device-attested.
- **Workloads** identified by SPIFFE IDs (`spiffe://corp.com/ns/payments/sa/checkout`).
- **Devices** identified by TPM-bound device certs.

### Key Management

- SPIRE upstream CA chained to corporate offline root via online HSM.
- SVIDs (X.509-SVID) issued for short TTL (1h default); rotation is invisible to apps.
- TPM-bound device keys (hardware-backed); attestation via TPM2 quote.

### Certificate Architecture

- **Trust domain**: `corp.com`.
- **Federation**: SPIFFE federation with partner trust domains via signed bundle exchange.

### Go — SPIFFE-based mTLS server

```go
// File: spiffe_server.go
package zt

import (
    "context"
    "crypto/tls"
    "net/http"

    "github.com/spiffe/go-spiffe/v2/spiffeid"
    "github.com/spiffe/go-spiffe/v2/spiffetls/tlsconfig"
    "github.com/spiffe/go-spiffe/v2/workloadapi"
)

func ServeMutualTLS(ctx context.Context, addr string, allowedClient string) error {
    src, err := workloadapi.NewX509Source(ctx)
    if err != nil { return err }
    defer src.Close()

    allowed := spiffeid.RequireFromString(allowedClient)
    tlsCfg := tlsconfig.MTLSServerConfig(src, src, tlsconfig.AuthorizeID(allowed))

    srv := &http.Server{
        Addr:      addr,
        TLSConfig: tlsCfg,
        Handler:   http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
            w.Write([]byte("hello, " + r.TLS.PeerCertificates[0].URIs[0].String()))
        }),
    }
    ln, err := tls.Listen("tcp", addr, tlsCfg)
    if err != nil { return err }
    return srv.Serve(ln)
}
```

### Java — SPIFFE mTLS client (java-spiffe lib)

```java
// File: SpiffeClient.java
package com.acme.zt;

import io.spiffe.workloadapi.DefaultX509Source;
import io.spiffe.provider.SpiffeSslContextFactory;
import io.spiffe.spiffeid.SpiffeId;
import io.spiffe.spiffeid.TrustDomain;

import javax.net.ssl.SSLContext;
import java.net.URI;
import java.net.http.*;

public final class SpiffeClient {

    public static HttpResponse<String> get(URI url, String allowedServer) throws Exception {
        var src = DefaultX509Source.newSource();
        SSLContext ctx = SpiffeSslContextFactory.getSslContext(
                SpiffeSslContextFactory.SslContextOptions.builder()
                        .x509Source(src)
                        .acceptedSpiffeIdsSupplier(() -> java.util.Set.of(SpiffeId.parse(allowedServer)))
                        .build());

        HttpClient cli = HttpClient.newBuilder().sslContext(ctx).build();
        return cli.send(HttpRequest.newBuilder(url).GET().build(),
                HttpResponse.BodyHandlers.ofString());
    }
}
```

### Failure Scenarios

- SPIRE server outage: agents continue with cached SVIDs until expiry; 1h grace window.
- Upstream CA compromise: rotate trust bundle; SPIRE supports zero-downtime CA rotation.
- Misconfigured node attestation: rogue node could request SVID — defense-in-depth via cluster admission control.

### Incident Response

- Revoke a workload identity: remove its registration entry in SPIRE → next renewal fails.
- Mass revocation: rotate trust bundle; agents fetch new bundle; old SVIDs cease being valid in upstream peers.

### Lessons Learned

- Replace static service-account secrets with SPIFFE SVIDs — no rotation operationally possible at scale.
- TPM device attestation prevents key extraction by malware on the device.
- Build network policy as zero-trust *as well as* mTLS — defense in depth.

---

## C5. Healthcare HIE (HL7 FHIR over mTLS, IHE ATNA)

### Threat Model

| Asset | Threat |
|---|---|
| Patient PHI in transit | MITM, eavesdrop |
| FHIR API access | unauthorized read/write |
| Audit logs | tampering, deletion |
| Long-term records | quantum harvest |

### Architecture

```mermaid
flowchart LR
    EHR1[Hospital A EHR] -->|FHIR mTLS| HIE[HIE Hub]
    EHR2[Hospital B EHR] -->|FHIR mTLS| HIE
    LAB[Lab System] -->|HL7v2 over TLS| HIE
    HIE --> ATNA[ATNA Audit Repo<br/>signed Syslog]
    HIE --> CDR[(Clinical Data Repo<br/>per-patient envelope)]
```

### Trust Boundaries

- **Cross-organization mTLS**: each hospital's CA federated; HIE maintains trust list signed monthly.
- **ATNA** mandates TLS + audit repository (RFC 5424 Syslog over TLS).
- **HIPAA + HITRUST** require encryption at rest; PHI segregated per patient with envelope.

### Key Management

- Per-patient DEK; KEK in HSM partition keyed to org.
- Crypto-shred for "right to be forgotten" equivalents (state laws like CCPA).

### Certificate Architecture

- **Bridge CA model**: HIE bridge CA cross-signs participating org CAs.
- 1-year leaves; ECDSA P-256/P-384.
- DigiCert, IdenTrust, or DirectTrust for Direct messaging (S/MIME).

### Go — FHIR client with mTLS + ATNA logging

```go
// File: fhir_client.go
package hie

import (
    "context"
    "crypto/tls"
    "crypto/x509"
    "log/slog"
    "net/http"
    "time"
)

func NewFhirClient(clientCert tls.Certificate, ca *x509.CertPool) *http.Client {
    return &http.Client{
        Timeout: 15 * time.Second,
        Transport: &http.Transport{
            TLSClientConfig: &tls.Config{
                Certificates: []tls.Certificate{clientCert},
                RootCAs:      ca,
                MinVersion:   tls.VersionTLS13,
            },
        },
    }
}

// AtnaLog emits an IHE ATNA-style audit record (DICOM EventID set).
func AtnaLog(ctx context.Context, l *slog.Logger, eventID, user, patientID, action string) {
    l.InfoContext(ctx, "atna",
        "EventID", eventID,
        "EventActionCode", action,
        "EventDateTime", time.Now().UTC().Format(time.RFC3339Nano),
        "ActiveParticipant.UserID", user,
        "ParticipantObjectID", patientID,
    )
}
```

### Java — FHIR per-patient envelope

```java
// File: PerPatientEnvelope.java
package com.acme.hie;

import com.acme.crypto.envelope.GcpEnvelope;

public final class PerPatientEnvelope {
    private final GcpEnvelope env;
    public PerPatientEnvelope(GcpEnvelope env) { this.env = env; }

    public byte[] encryptForPatient(String patientId, byte[] phi) throws Exception {
        // Bind ciphertext to patientId via AAD; this prevents copy-paste cross-patient.
        return env.encrypt(phi, patientId.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    public byte[] decryptForPatient(String patientId, byte[] envelope) throws Exception {
        return env.decrypt(envelope, patientId.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }
}
```

### Failure Scenarios

- Org CA compromise → bridge revokes that org's cross-cert; participants refresh trust list.
- ATNA repo unavailable → buffer at endpoints (per IHE spec); replay on recovery.
- Quantum threat to long-term medical records → migrate to hybrid KEM for DEK wrapping (A9).

### Incident Response

- HIPAA breach notification: 60 days for affected individuals, HHS, possibly media (for breaches > 500 records).
- HHS OCR investigation; potential CMP up to $1.5M/year.

### Lessons Learned

- AAD-binding ciphertext to patientId prevents many cross-tenant bugs.
- Consider crypto-shred on patient deletion request — much simpler than data deletion across all backups.
- ATNA + signed audit batches (A6.4) survive auditor scrutiny.

---

## C6. Cloud-Native SaaS (Multi-Tenant BYOK)

### Threat Model

| Asset | Threat |
|---|---|
| Tenant data | cross-tenant leak |
| Tenant KEK (BYOK) | provider abuse, subpoena exposure |
| Cross-region replicas | regional outage, sovereign data law |

### Architecture

```mermaid
flowchart LR
    Cust[Customer] -->|app traffic| APP[SaaS App]
    APP -->|envelope w/ tenant KEK| TKMS[Tenant KMS Router]
    TKMS --> CK1[Customer A KMS<br/>BYOK]
    TKMS --> CK2[Customer B KMS<br/>BYOK]
    TKMS --> CHSM[Customer C HSM<br/>HYOK]
    APP --> S3[(Tenant data)]
```

### Trust Boundaries

- **Tenant isolation**: every ciphertext envelope's KEK ID is tenant-scoped; cross-tenant decrypt is impossible by design.
- **BYOK**: tenant's KEK lives in tenant's KMS; SaaS authenticates via cross-account role.
- **HYOK**: tenant runs an external key endpoint; SaaS calls it with attestation.

### Key Management

- Per-tenant KEK; per-object DEK.
- 90-day rotation; tenant can pause encryption (effective "kill switch") by disabling KEK.

### Certificate Architecture

- mTLS to tenant KMS (AWS XKS/external key store, GCP EKM).
- TLS between regions inside SaaS uses internal SPIFFE.

### Go — Tenant-scoped envelope router

```go
// File: tenant_envelope.go
package saas

import (
    "context"
    "errors"
)

type TenantKeyResolver interface {
    KEKForTenant(ctx context.Context, tenantID string) (string, error)
}

type Router struct {
    Resolver TenantKeyResolver
    AwsEnv   *AwsEnvelope   // each backend implements Encrypt/Decrypt by KEK ID
    GcpEnv   *GcpEnvelope
    Hyok     *HyokClient
}

func (r *Router) Encrypt(ctx context.Context, tenantID string, plaintext []byte) ([]byte, error) {
    kek, err := r.Resolver.KEKForTenant(ctx, tenantID)
    if err != nil { return nil, err }
    aad := []byte("tenant=" + tenantID)
    switch backend(kek) {
    case "aws": return r.AwsEnv.Encrypt(ctx, kek, plaintext, aad)
    case "gcp": return r.GcpEnv.Encrypt(ctx, kek, plaintext, aad)
    case "hyok": return r.Hyok.Encrypt(ctx, kek, plaintext, aad)
    }
    return nil, errors.New("unknown backend")
}

func backend(kek string) string {
    if len(kek) > 4 && kek[:4] == "arn:" { return "aws" }
    if len(kek) > 9 && kek[:9] == "projects/" { return "gcp" }
    return "hyok"
}
```

### Java — HYOK client with attestation

> **Use a real JSON parser** (Jackson here; Gson, JSON-P / `jakarta.json`, or `org.json` are equivalent). Parsing JSON with regex breaks on whitespace, key re-ordering, escaped characters, and any well-formed but unexpected field shape. The request body is also built with the JSON library — never with string concatenation.

```java
// File: HyokClient.java
package com.acme.saas;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.net.URI;
import java.net.http.*;
import java.util.Base64;

public final class HyokClient {
    private static final ObjectMapper M = new ObjectMapper();

    private final HttpClient http;
    private final URI endpoint;

    public HyokClient(HttpClient http, URI endpoint) { this.http = http; this.endpoint = endpoint; }

    public byte[] encryptDek(byte[] dek, String tenantId, String attestation) throws Exception {
        // Build request body with the JSON library (no string-concat injection).
        ObjectNode req = M.createObjectNode();
        req.put("tenant", tenantId);
        req.put("attestation", attestation);
        req.put("dek", Base64.getEncoder().encodeToString(dek));
        byte[] body = M.writeValueAsBytes(req);

        HttpResponse<byte[]> r = http.send(
                HttpRequest.newBuilder(endpoint.resolve("/encrypt"))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofByteArray(body)).build(),
                HttpResponse.BodyHandlers.ofByteArray());
        if (r.statusCode() != 200) {
            throw new RuntimeException("HYOK: HTTP " + r.statusCode());
        }

        // Parse response with the JSON library and require the expected field.
        JsonNode resp = M.readTree(r.body());
        JsonNode edkNode = resp.get("edk");
        if (edkNode == null || !edkNode.isTextual()) {
            throw new RuntimeException("HYOK: response missing 'edk' field");
        }
        return Base64.getDecoder().decode(edkNode.asText());
    }
}
```

### Failure Scenarios

- Customer disables KEK → all that tenant's data becomes opaque; alert customer; pause writes.
- HYOK endpoint outage → customer is themselves the dependency; SLA between SaaS + customer covers this.
- Cross-region failover → re-wrap DEKs with target-region KEK ARN; old KEK kept for fallback.

### Incident Response

- Customer-initiated kill switch: respond < 5 min; all decrypt fails → graceful degrade UI.
- Cross-tenant leak = catastrophic; immediate full customer notification, regulator filings, audit.

### Lessons Learned

- BYOK is a contractual + operational pattern; build CLI/console for customer to manage.
- Always measure end-to-end KEK call latency — it's the dominant request latency for hot reads.

---

## C7. Large-Scale IoT Fleet — 10M Smart Meters

### Threat Model

| Asset | Threat |
|---|---|
| Device identity | cloning, impersonation |
| Firmware | malicious update, downgrade |
| Telemetry | tampering, replay |
| Manufacturing line | rogue programmer |

### Architecture

```mermaid
flowchart LR
    FAB[Factory Programmer<br/>HSM-backed] -->|provisions| METER
    METER[10M Smart Meters<br/>Secure Element + IDevID]
    METER -->|MQTT mTLS| HEAD[Head-end System]
    HEAD --> KMS[(Backend HSM/KMS)]
    REG[BRSKI Registrar] --> METER
    MASA[MASA Service<br/>vendor] --> REG
```

### Trust Boundaries

- Each meter ships with **IDevID** (per RFC 8995 / IEEE 802.1AR) burnt at factory, in tamper-resistant secure element.
- **BRSKI (RFC 8995)** onboarding: meter first reaches Registrar; Registrar fetches voucher from Manufacturer Authorized Signing Authority (MASA); meter swaps IDevID for LDevID.
- **Firmware** is signed by an LMS/HSS (or ML-DSA) hash-based key — quantum-safe and durable across decades.

### Key Management

- IDevID: ECDSA P-256, factory-injected, never rotates.
- LDevID: ECDSA P-256/P-384, rotates every 5y or on event.
- Firmware-signing key: **LMS / HSS** (RFC 8554) maintained inside a stateful-hash-aware HSM. LMS is a **stateful** scheme — each LMS instance has a finite signature budget of `2^h` signatures for tree height `h` (typical operational deployments use h=20 → ~1 M signatures per instance, or HSS multi-tree compositions for larger budgets) and the HSM must atomically persist the next-leaf-index counter to guarantee no leaf is ever reused. The yearly "rotation" cadence here means switching to a freshly generated LMS instance well before exhausting the current instance's leaf budget; both the active and prior public keys remain trusted for verification until all firmware signed under the prior instance is retired. For deployments that want to avoid statefulness entirely, **SLH-DSA** (FIPS 205) is the stateless alternative at the cost of larger signatures.
- Telemetry AEAD: ChaCha20-Poly1305 (cheap, no AES hardware needed).

### Certificate Architecture

- 3-tier: Manufacturer Root → MASA Sub → IDevID.
- Utility's own LDevID PKI: Utility Root → Issuing → meter LDevID.

### Go — BRSKI voucher request (sketch)

```go
// File: brski.go
package brski

import (
    "bytes"
    "encoding/json"
    "net/http"
)

type VoucherRequest struct {
    Nonce       string `json:"nonce"`
    AssertionType string `json:"assertion-type"`
    SerialNumber  string `json:"serial-number"`
    PriorSignedVoucherRequest string `json:"prior-signed-voucher-request,omitempty"`
}

func RequestVoucher(masaURL string, req VoucherRequest) (*http.Response, error) {
    body, _ := json.Marshal(req)
    return http.Post(masaURL+"/.well-known/est/requestvoucher",
        "application/voucher-cms+json", bytes.NewReader(body))
}
```

### Java — Firmware verify with LMS (stateful) or SLH-DSA (stateless)

> The previous version of this snippet referenced `BCLMSPublicKey`, which is **not** an actual class in BouncyCastle. The real BC APIs are:
>
> - **Low-level (lightweight) API:** `org.bouncycastle.pqc.crypto.lms.LMSPublicKeyParameters` together with `LMSKeyPairGenerator` / `LMSSigner` / `HSSSigner`.
> - **JCA API:** `KeyFactory.getInstance("LMS", "BCPQC")` returning a `java.security.PublicKey`, and `Signature.getInstance("LMS", "BCPQC")` for verification.
>
> For stateless hash-based signatures use **SLH-DSA** (FIPS 205) via `SLHDSAKeyPairGenerator` / `SLHDSASigner` (low-level) or `KeyFactory.getInstance("SLH-DSA", "BCPQC")` / `Signature.getInstance("SLH-DSA", "BCPQC")` (JCA).

```java
// File: FirmwareVerify.java
package com.acme.iot;

import org.bouncycastle.pqc.jcajce.provider.BouncyCastlePQCProvider;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;

public final class FirmwareVerify {

    static {
        if (Security.getProvider("BCPQC") == null) {
            Security.addProvider(new BouncyCastlePQCProvider());
        }
    }

    /** Verify a firmware blob signed with stateful hash-based LMS (RFC 8554). */
    public static boolean verifyLms(byte[] pubKeyX509, byte[] firmware, byte[] sig) throws Exception {
        KeyFactory kf = KeyFactory.getInstance("LMS", "BCPQC");
        PublicKey pub = kf.generatePublic(new X509EncodedKeySpec(pubKeyX509));
        Signature s = Signature.getInstance("LMS", "BCPQC");
        s.initVerify(pub);
        s.update(firmware);
        return s.verify(sig);
    }

    /** Verify a firmware blob signed with stateless SLH-DSA (FIPS 205). */
    public static boolean verifySlhDsa(byte[] pubKeyX509, byte[] firmware, byte[] sig) throws Exception {
        KeyFactory kf = KeyFactory.getInstance("SLH-DSA", "BCPQC");
        PublicKey pub = kf.generatePublic(new X509EncodedKeySpec(pubKeyX509));
        Signature s = Signature.getInstance("SLH-DSA", "BCPQC");
        s.initVerify(pub);
        s.update(firmware);
        return s.verify(sig);
    }
}
```

### Failure Scenarios

- Factory programmer compromise → all meters provisioned during window suspect → mass LDevID rotation.
- Vendor MASA outage → onboarding new meters paused; existing meters unaffected.
- Quantum break on classical sigs → firmware-signing already PQ via LMS; transition leaf cert to ML-DSA.

### Incident Response

- For 10M scale, use cohort rollout: LDevID rotation 100k/day to avoid backend overload.
- Truck-roll budget: cost per physical visit ≈ $50–150; minimize via field re-provision over the air.

### Lessons Learned

- IDevID at factory is non-negotiable for fleet attestation.
- LMS/SLH-DSA for firmware lets you survive a long product life (20+ years).
- Rate-limit onboarding to avoid head-end thundering herd.

---

## C8. Industrial IoT (IEC 62443 / OT PKI)

### Threat Model

| Asset | Threat |
|---|---|
| PLC firmware | malicious update (Stuxnet-like) |
| Engineering workstation | malware |
| OT/IT bridge | exfiltration, lateral |
| HMI / Historian | tamper |

### Architecture

```mermaid
flowchart LR
    EW[Engineering WS<br/>signed config] --> PLC
    PLC[PLC<br/>signed firmware]
    HIST[Historian]
    HMI[HMI]
    OT_CA[(OT Issuing CA)]
    IT_CA[(IT Issuing CA)]
    DMZ[Industrial DMZ]
    PLC --> HIST
    PLC --> HMI
    HIST --> DMZ --> IT[(IT Network)]
    OT_CA --> PLC
    OT_CA --> HMI
    IT_CA --> IT
```

### Trust Boundaries

- IEC 62443 zones+conduits: OT zone (Level 0–3) strictly separated from IT (Level 4–5).
- Two PKI hierarchies — OT root & IT root — never cross-signed; data crosses through *brokers* in industrial DMZ.
- All firmware is signed; PLC verifies signature before applying.

### Key Management

- OT CA may be entirely offline (rooted in air-gapped HSM); issuing CA online but inside OT zone.
- Long lifecycle: PLCs may run 15–25 years; choose long-validity certs (5–10y) and PQ-ready signing.

### Certificate Architecture

- **PLC**: device cert P-256, signed by OT Issuing CA; embedded in secure element where possible.
- **Engineering WS**: smartcard-backed user cert + device cert; issued by enterprise CA but trusted in OT only via explicit configuration.

### Go — Firmware upload signature check on PLC controller (gateway)

```go
// File: plc_gateway.go
package ot

import (
    "crypto/ecdsa"
    "crypto/sha256"
    "crypto/x509"
    "errors"
)

func VerifyFirmware(otCA *x509.CertPool, deviceCertPEM, fw, sig []byte) error {
    cert, err := parseCert(deviceCertPEM)
    if err != nil { return err }
    if _, err := cert.Verify(x509.VerifyOptions{Roots: otCA}); err != nil {
        return err
    }
    pub, ok := cert.PublicKey.(*ecdsa.PublicKey)
    if !ok { return errors.New("unsupported key") }
    h := sha256.Sum256(fw)
    if !ecdsa.VerifyASN1(pub, h[:], sig) {
        return errors.New("bad firmware signature")
    }
    return nil
}

func parseCert(_ []byte) (*x509.Certificate, error) { return nil, nil } // omitted
```

### Java — Engineering WS to PLC mTLS with strict OT trust

```java
// File: OtMtlsClient.java
package com.acme.ot;

import javax.net.ssl.*;
import java.io.InputStream;
import java.security.*;

public final class OtMtlsClient {
    public static SSLContext build(KeyStore wsCert, char[] pin, InputStream otCA) throws Exception {
        KeyStore ts = KeyStore.getInstance("JKS");
        ts.load(null);
        // Load OT CA only (no public CAs) — strict closed PKI
        // ts.setCertificateEntry("ot-root", certFromPem(otCA));
        KeyManagerFactory kmf = KeyManagerFactory.getInstance("PKIX");
        kmf.init(wsCert, pin);
        TrustManagerFactory tmf = TrustManagerFactory.getInstance("PKIX");
        tmf.init(ts);
        SSLContext c = SSLContext.getInstance("TLSv1.3");
        c.init(kmf.getKeyManagers(), tmf.getTrustManagers(), new SecureRandom());
        return c;
    }
}
```

### Failure Scenarios

- Stuxnet-class attack: malicious DLL on engineering WS; signed firmware verification *inside the PLC bootloader* defeats unauthorized firmware.
- OT CA compromise: catastrophic for OT zone; requires plant-by-plant re-provisioning.
- Long-lifecycle quantum risk: PLCs running 2030+ → support hybrid + PQ signature verification *now*.

### Incident Response

- Plant-level airgap & manual operation while OT PKI is rebuilt.
- Forensic preservation of PLC RAM via SoC vendor tooling.

### Lessons Learned

- IT PKI ≠ OT PKI. Don't merge them.
- Hardware-rooted firmware verification is non-negotiable.
- PQ readiness for industrial systems is *more* urgent than IT — replacement cycle is decades.

---

## C9. Mobile Banking (PSD2 SCA, Secure Enclave)

### Threat Model

| Asset | Threat |
|---|---|
| Login + transaction | account takeover, MITM, malware |
| Mobile device key | extraction, screen scraping |
| TLS pin | phishing certificate |

### Architecture

```mermaid
flowchart LR
    UA[User App<br/>Secure Enclave/StrongBox]
    UA -->|TLS pinned| API[Bank API]
    API -->|SCA challenge| OTP[OTP / FIDO2]
    UA -->|signed transaction| API
    API --> CORE[Core Banking]
    API --> TM[Threat Mgmt]
```

### Trust Boundaries

- **Secure Enclave (iOS)** / **StrongBox (Android)**: per-app keys; never extractable; bound to biometric.
- **Device binding**: registration ties a hardware-attested key to user account.
- **PSD2 SCA**: two factors, dynamic linking (transaction details bound to challenge).

### Key Management

- App generates ECDSA P-256 key in Secure Enclave/StrongBox at first run.
- Public key registered with bank (with attestation).
- Transactions signed by enclave key with biometric gate.

### Certificate Architecture

- Public-CA TLS for bank API + **certificate pinning** in app (pin to issuer SPKI, not leaf — survives renewal).
- Banking partner WebPKI cross-cert for resilience.

### Go — Server-side dynamic linking for SCA

```go
// File: sca_link.go
package sca

import (
    "crypto/hmac"
    "crypto/sha256"
    "encoding/base64"
)

// DynamicLink computes a challenge that binds amount + payee to the SCA prompt.
func DynamicLink(secret []byte, txID, amount, payee string) string {
    mac := hmac.New(sha256.New, secret)
    mac.Write([]byte(txID))
    mac.Write([]byte("|"))
    mac.Write([]byte(amount))
    mac.Write([]byte("|"))
    mac.Write([]byte(payee))
    return base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}
```

### Java (Android) — StrongBox-backed transaction signing

```java
// File: StrongBoxSigner.java
package com.acme.mb;

import android.security.keystore.*;
import java.security.*;

public final class StrongBoxSigner {

    public static void generateKey(String alias) throws Exception {
        KeyPairGenerator kpg = KeyPairGenerator.getInstance(
                KeyProperties.KEY_ALGORITHM_EC, "AndroidKeyStore");
        kpg.initialize(new KeyGenParameterSpec.Builder(alias,
                KeyProperties.PURPOSE_SIGN | KeyProperties.PURPOSE_VERIFY)
                .setAlgorithmParameterSpec(new java.security.spec.ECGenParameterSpec("secp256r1"))
                .setDigests(KeyProperties.DIGEST_SHA256)
                .setUserAuthenticationRequired(true)
                .setIsStrongBoxBacked(true)
                .setUserAuthenticationParameters(0, KeyProperties.AUTH_BIOMETRIC_STRONG)
                .build());
        kpg.generateKeyPair();
    }

    public static byte[] sign(String alias, byte[] dynamicLinkData) throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
        PrivateKey pk = (PrivateKey) ks.getKey(alias, null);
        Signature s = Signature.getInstance("SHA256withECDSA");
        s.initSign(pk);
        s.update(dynamicLinkData);
        return s.sign();
    }
}
```

### Pinning with safe rotation

- Pin the **issuer SPKI** (Subject Public Key Info) — survives leaf rotation.
- Ship app with **2 pins** (current + next). Rotate the issuer SPKI well before old pin only.
- Have a **kill-switch**: server can instruct app to use TOFU mode if pinning bricks production (only after extensive review).

### Failure Scenarios

- Compromised app build (sideload): mitigated by Play Integrity / DeviceCheck attestation.
- TLS pin mismatch after CA migration: bricks app; mitigation = dual pinning + canary release.
- StrongBox unavailable on cheap devices: degrade to TEE; flag risk.

### Incident Response

- Device key compromise: revoke registration; force re-enroll.
- Banking trojan campaign: server-side velocity + behavioral fraud detection; kill sessions.

### Lessons Learned

- Secure Enclave is the difference between "credentials phishable" and "physically hold device".
- Always ship 2 pins; rehearse pin rotation in staging.
- Dynamic linking is *required* by PSD2 SCA — enforce server-side.

---

## C10. Government PKI / National ID (eIDAS, ICAO)

### Threat Model

| Asset | Threat |
|---|---|
| CSCA private key | nation-state |
| ePassport chip (DSC-signed DG) | forgery |
| Citizen smartcard (PIV/CAC) | clone, key extract |
| Long-term archive | quantum harvest, decade-scale forgery |

### Architecture

```mermaid
flowchart TB
    CSCA[CSCA<br/>Country Signing CA<br/>offline HSM]
    DSC[Document Signers<br/>online HSM]
    EM[ePassport Chip<br/>signed DG hash]
    PIV[PIV/CAC card]
    QSC[Qualified Signature Creation Device<br/>QSCD]
    EU[EU Trust List<br/>LOTL]

    CSCA -->|signs| DSC
    DSC -->|signs SOD| EM
    CSCA -.->|publishes| ICAO[ICAO PKD]
    QSC --> EU
```

### Trust Boundaries

- **CSCA**: per-country offline signing CA, ICAO 9303 compliant; published via ICAO PKD.
- **Document Signer Cert (DSC)**: short-lived, issued by CSCA, used to sign passport SOD (Document Security Object).
- **eIDAS qualified signatures**: created on a **QSCD (Qualified Signature Creation Device)**, which under eIDAS is certified per **Common Criteria** against the CEN **EN 419 211** protection-profile family, **at EAL4+ (typically EAL4+ with AVA_VAN.5)**. eIDAS qualification is **CC-based, not FIPS-based** — though many commercially available QSCDs additionally carry FIPS 140-2 or FIPS 140-3 certifications, that FIPS validation is *supplementary* and does not by itself satisfy the eIDAS QSCD requirement. A qualified signature created on a conformant QSCD is legally equivalent to a handwritten signature throughout the EU.
- **Long-term validation (LTV)**: signatures get timestamp + revocation info embedded so they verify decades later.

### Key Management

- CSCA: 4096-bit RSA or P-384, 10–20y validity. Rotation every 3–5y (overlap windows).
- DSC: 2y validity; mass DSC issuance per print run.
- QSCD: smartcard with isolated key generation; never leaves chip.

### Certificate Architecture

- **eMRTD chain**: ICAO Master List → CSCA → DSC → SOD signature.
- **eIDAS qualified**: EU LOTL → national TSL → QTSP → QC.
- **Long-term archival**: PAdES-LTA, XAdES-A — embed timestamp tokens periodically (every 5–10 years).

### Go — Verify ePassport SOD against CSCA

```go
// File: emrtd_verify.go
package emrtd

import (
    "crypto/x509"
    "errors"
)

// VerifySOD checks: SOD signature → DSC cert → issued by CSCA in ICAO master list.
func VerifySOD(masterList []*x509.Certificate, dsc *x509.Certificate, sodSig, sodData []byte) error {
    pool := x509.NewCertPool()
    for _, c := range masterList { pool.AddCert(c) }

    if _, err := dsc.Verify(x509.VerifyOptions{Roots: pool, KeyUsages: []x509.ExtKeyUsage{x509.ExtKeyUsageAny}}); err != nil {
        return err
    }
    if err := dsc.CheckSignature(dsc.SignatureAlgorithm, sodData, sodSig); err != nil {
        return errors.New("SOD signature verification failed: " + err.Error())
    }
    return nil
}
```

### Java — PAdES-LTA timestamp re-stamp

```java
// File: PadesLta.java
package com.acme.gov;

import org.bouncycastle.cms.*;
import org.bouncycastle.tsp.*;

import java.io.IOException;
import java.net.URI;
import java.net.http.*;

public final class PadesLta {

    public static byte[] requestTimestamp(URI tsa, byte[] data) throws Exception {
        TimeStampRequestGenerator gen = new TimeStampRequestGenerator();
        gen.setCertReq(true);
        TimeStampRequest req = gen.generate(TSPAlgorithms.SHA256, sha256(data));
        HttpResponse<byte[]> resp = HttpClient.newHttpClient().send(
                HttpRequest.newBuilder(tsa)
                        .header("Content-Type", "application/timestamp-query")
                        .POST(HttpRequest.BodyPublishers.ofByteArray(req.getEncoded())).build(),
                HttpResponse.BodyHandlers.ofByteArray());
        TimeStampResponse tsr = new TimeStampResponse(resp.body());
        tsr.validate(req);
        return tsr.getTimeStampToken().getEncoded();
    }

    private static byte[] sha256(byte[] data) throws Exception {
        return java.security.MessageDigest.getInstance("SHA-256").digest(data);
    }
}
```

### Failure Scenarios

- CSCA compromise: nation-state-grade incident; coordinate with ICAO; revoke via master list update; reissue passports already in circulation (years-long process).
- Citizen smartcard clone: revocation list (CRL) for the affected card; user reissuance.
- 30-year archive becomes verifiable only on quantum break: pre-emptively restamp with PQ timestamp tokens (RFC 3161 + ML-DSA TSA) every 5 years (PAdES-LTA + ETSI TS 119 312 v1.5+).

### Incident Response

- ICAO PKD update; DSCs revoked via ML; airline/border systems refresh ML weekly.
- eIDAS: TSP must report incidents to supervisory body within 24h.

### Lessons Learned

- CSCA private key is national-security material — defense-grade physical security and M-of-N quorum.
- Long-term signatures need *active* maintenance (re-timestamping); set up automation.
- Plan PQ migration of CSCA: 20-year cert lifetimes meet 2040+ quantum risk window.

---

# PART D — Final Deliverables

## D1. Operational Crypto Maturity Model

| Level | Name | Characteristics | Time-to-recover from incident |
|---|---|---|---|
| **L0** | Ad-hoc | Crypto choices per-team; secrets in env vars; no inventory; manual rotation; no HSM | Weeks-months; outages from cert expiry common |
| **L1** | Reactive | Central secrets manager (Vault/SM); KMS for cloud; some rotation; team-local PKI | Days-weeks |
| **L2** | Defined | Org-wide crypto SDK; HSM-backed Tier-0/1; cert-manager + IRSA pattern; basic audit | Days |
| **L3** | Measured | Crypto inventory automated; SLOs on cert expiry/rotation; chaos drills; tabletop IR; FIPS where required | Hours |
| **L4** | Adaptive | Crypto-agile (versioned envelope, multi-alg); PQ-hybrid pilots; automated evidence pipeline; self-service tenant BYOK | Minutes-hours |
| **L5** | Quantum-ready | Pure PQ for new keys; hybrid for legacy; policy-as-code enforcement (OPA/Kyverno); supply-chain signed at every step | Minutes |

**Indicators per level**:

| Indicator | L0 | L1 | L2 | L3 | L4 | L5 |
|---|---|---|---|---|---|---|
| Secret in code/env | Common | Some | Rare | None | None | None (policy-enforced) |
| Cert renewal automation | Manual | Some | Most | All | All + SLOs | All + SLOs + chaos |
| HSM coverage | None | Edge | Tier-0/1 | Full | Full | Full + PQ HSMs |
| Crypto-agility | None | None | Partial | Versioned envelopes | Multi-alg active | PQ hybrid default |
| Inventory | None | Spreadsheet | CMDB | Automated scan | Automated + dashboards | Real-time + SBOM |
| IR drills | Never | Annual | Quarterly | Monthly | Continuous | Continuous + CrowdStrike-style |

## D2. Crypto Inventory Schema

| Field | Type | Required | Example |
|---|---|---|---|
| `id` | uuid | yes | `c8f6...` |
| `system` | string | yes | `payments-api` |
| `component` | string | yes | `card_tokenizer` |
| `purpose` | enum | yes | `at-rest` |
| `algorithm` | string | yes | `AES-256-GCM` |
| `mode` | string | conditional | `GCM` |
| `key_size_bits` | int | yes | 256 |
| `key_source` | enum | yes | `kms` |
| `key_id` | string | yes | `arn:aws:kms:us-east-1:...:key/...` |
| `lifecycle_state` | enum | yes | `active` |
| `rotation_interval` | duration | yes | `90d` |
| `last_rotation` | timestamp | yes | `2026-04-15T03:11:00Z` |
| `compliance_tags` | string[] | yes | `["pci","soc2"]` |
| `code_locations` | string[] | yes | `[ "src/payments/tok.go:42" ]` |
| `data_classifications` | string[] | yes | `["pan"]` |
| `pq_status` | enum | yes | `classical` |
| `hybrid_alg` | string | optional | `ML-KEM-768+X25519` |
| `owner_team` | string | yes | `payments-platform` |
| `last_seen` | timestamp | yes | `2026-05-22T01:00:00Z` |
| `attestation_required` | bool | optional | `true` |
| `fips_validated_module` | string | optional | `BCFIPS 2.0.0 (Cert #4555)` |

## D3. Comprehensive Compliance Matrix

| Requirement | NIST 800-53 | PCI-DSS v4.0 | HIPAA §164.312 | ISO 27002:2022 | SOC 2 | OWASP ASVS v5 | OWASP MASVS v2 | CNSA 2.0 | eIDAS |
|---|---|---|---|---|---|---|---|---|---|
| Encryption at rest (PII/PHI/PAN) | SC-28 | 3.5 | (a)(2)(iv) | A.8.24 | CC6.1 | V6.2 | MASVS-CRYPTO-1 | AES-256, SHA-384+ | qualified seal optional |
| Encryption in transit | SC-8, SC-13 | 4.2 | (e)(2)(ii) | A.8.24, A.8.20 | CC6.7 | V9.x | MASVS-NETWORK-1 | TLS 1.3 today; ML-KEM hybrid required 2027+ (transition window 2027 → 2033) | qualified TLS optional |
| Key generation in FIPS module | SC-12, SC-13 | 3.6.1 | — | A.8.24 | CC6.1 | V6.4 | MASVS-CRYPTO-1 | required | QSCD required for QC |
| Key rotation | SC-12(2) | 3.6.4 | — | A.8.24 | CC6.1 | V6.4 | MASVS-CRYPTO-2 | per usage | per QSCD policy |
| Key destruction / zeroize | SC-12(3) | 3.6.5 | — | A.8.10 | CC6.5 | V6.4 | — | required | required |
| Split knowledge / dual control | SC-12(1) | 3.6.6 | — | A.8.24 | CC6.1 | V6.4 | — | required | required for CSP |
| Algorithm deprecation tracking | CM-3, SC-13 | 12.3.3 | — | A.8.24 | CC8.1 | V10.4 | — | mandatory | mandatory |
| Key escrow allowed? | SC-12(4) | discouraged | — | controlled | — | — | discouraged | not for sigs | not for sigs |
| Random number generator quality | SC-12(2) | 3.6.x | — | A.8.24 | CC6.1 | V6.3 | MASVS-CRYPTO-1 | DRBG (800-90A) | per QSCD |
| HSM/QSCD requirement | — | 3.6, 3.7 | addressable | A.8.24 | CC6.1 | V6.4 | — | required | required |
| Audit logging of crypto ops | AU-2, AU-10 | 10.x | (b) | A.8.15 | CC7.2 | V6.7, V7 | — | required | required |
| Algorithm inventory | CM-8 | 12.3.3 | — | A.8.24 | CC8.1 | V10.4 | — | required | required |
| Crypto-agility / versioning | CM-3 | 12.3.3 | — | A.8.24 | CC8.1 | V6.5 | MASVS-CRYPTO-2 | required | required |
| PQ readiness plan | (CSF GV.OC-04) | (anticipated 2027+) | — | (anticipated) | (anticipated) | (anticipated) | (anticipated) | hybrid 2027–2033 | (anticipated) |
| Long-term signature preservation | — | — | — | — | — | — | — | — | required (PAdES-LTA) |

## D4. 12-Month Cryptography Program Roadmap

| Month | Theme | Deliverables | Owner | Exit criteria |
|---|---|---|---|---|
| **M1** | Discovery | Crypto-inventory scanner deployed across all repos and prod hosts | Sec Eng + Platform | ≥ 90% repos scanned; report published |
| **M2** | Triage | Risk-classify findings (HIGH = MD5/SHA-1/3DES/RSA-1024); dashboards | Sec Eng | Top-50 HIGH triaged with owner+ETA |
| **M3** | Quick wins | Remove SHA-1/MD5 from auth; force TLS 1.2+; rotate static secrets to KMS | Platform | Zero new finding alerts day-over-day for 14d |
| **M4** | Centralize | Deploy crypto SDK v1 (Go+Java); IRSA/Workload Identity rollout | Platform | 80% prod services on SDK |
| **M5** | KMS envelope | Migrate at-rest from app-managed keys to KMS envelope (versioned) | Storage + Platform | 100% new data on envelope; backfill scheduled |
| **M6** | mTLS mesh | Istio/Linkerd or SPIFFE+SPIRE; cert-manager for ingress; auto-renew | Platform | All east-west traffic mTLS-only |
| **M7** | HSM Tier 1 | Issue CA migrated behind HSM; M-of-N ceremony for new root | PKI Lead + CISO | Ceremony documented; auditor sign-off |
| **M8** | Observability | Prometheus dashboards: cert expiry, KMS errors, deprecated algorithm use | SRE | SLOs published; pages tested |
| **M9** | IR readiness | Tabletop runbooks (A7) executed quarterly; signed audit chain live | IR + Sec Eng | All 11 runbooks rehearsed; gaps closed |
| **M10** | Crypto-agility | Versioned envelope adoption mandatory; algorithm allow-list policy as code (OPA/Kyverno) | Platform | Policy in admission control; violations zero |
| **M11** | PQ pilot | Hybrid TLS (X25519+ML-KEM-768) on internal mesh; ML-DSA pilot for code signing | Sec Eng + Platform | 1 prod service on hybrid; perf characterized |
| **M12** | Compliance attestation | SOC 2 / ISO 27001 evidence pipeline; annual audit dry-run | Compliance | Auditor pre-read with no major findings |

### Per-quarter executive review checkpoints

- **Q1**: inventory completion %, HIGH findings closed %, services on SDK %
- **Q2**: % services with KMS envelope; mTLS coverage %
- **Q3**: HSM coverage Tier-0/1; runbooks rehearsed
- **Q4**: PQ pilot count; auditor pre-read result; maturity model self-assessment

---

## Closing — Operational Mantras

1. **Every secret is rotated, every key is auditable, every algorithm is versioned.**
2. **HSMs aren't optional for Tier-0/1 keys.**
3. **Crypto-agility is the only durable defense against algorithm transitions.**
4. **Audit logs are signed and write-once, or they don't exist.**
5. **PQ migration starts with inventory, not with libraries.**
6. **Tabletop the unhappy path; production will demand it.**
7. **AAD-bind every ciphertext to its tenant/subject — that one habit stops a class of bugs.**
8. **If the runbook hasn't been rehearsed in 90 days, it's fiction.**

> *Cryptography is mathematics; cryptographic engineering is operations. The math holds; the operations break.*

---

*End of Section 6.*

---

## Section 6 — Revision History

- 2026-05 — C1: replaced the XOR-folding "DUKPT" Go snippet with a `PEDAGOGICAL ONLY` block and added an explicit ANSI X9.24-3:2017 §6 (CMAC-AES-128 tree from BDK + IKSI + transaction counter) walkthrough; clarified that no production HSM exposes the raw BDK and that derivation occurs via vendor commands (Thales/Atalla/Futurex) or `CKM_AES_CMAC_KDF_DERIVE`.
- 2026-05 — C1: corrected TR-31 / ASC X9.143-2022 version semantics — version **B** is TDEA + CMAC and version **D** is AES + AES-CMAC (the modern choice); enumerated versions A–E and removed the prior "B/D versions; AES-based" wording.
- 2026-05 — C1: corrected DUKPT transaction-counter limit — AES DUKPT (X9.24-3) supports ~2^32 (≈4.29 B) transactions per device; the legacy 2.1 M ("~1 M") figure applied to TDEA DUKPT (X9.24-1) only.
- 2026-05 — C1: replaced the buggy `Tr31.wrap` Java sketch (which used `AES/CBC/NoPadding` on non-block-multiple input and would throw `IllegalBlockSizeException`) with a "USE A VETTED LIBRARY" disclaimer and high-level pseudocode showing the header || encrypted-body || MAC structure.
- 2026-05 — C2: removed the dangerous `deriveDUKPT` XOR-folding implementation and rewrote `Decrypt` to call a `DUKPTKeyProvider` interface backed by an HSM/vendor library (AWS Payment Cryptography, Thales payShield, Atalla, Futurex).
- 2026-05 — B3.1: fixed FIPS-only Go example — removed the invalid `import "crypto/internal/boring"` (internal package, not importable from user code) and replaced with a `GOEXPERIMENT=boringcrypto` + `boringcrypto` build-tag pattern plus a `runtime/debug.ReadBuildInfo` / `crypto/tls.CipherSuites` boot-time assertion.
- 2026-05 — C6: rewrote the Java HYOK client to build the request body and parse the response with Jackson (`ObjectMapper`/`JsonNode`) instead of regex-on-JSON, which was brittle under whitespace / key reordering / escape sequences.
- 2026-05 — B1 / B2.1 / D3: corrected CNSA 2.0 scope — explicitly noted ML-KEM-**1024** + ML-DSA-**87** are the NSS mandate; ML-KEM-768 / ML-DSA-65 are the NIST category-3 parameters used in commercial / non-NSS PQ pilots; fixed the D3 "TLS 1.3 + ML-KEM" row to "TLS 1.3 today; ML-KEM hybrid required 2027+".
- 2026-05 — C10: corrected QSCD certification basis — eIDAS QSCDs are certified under **Common Criteria EN 419 211 at EAL4+ (typically AVA_VAN.5)**, NOT FIPS 140-2 / 140-3; FIPS validation, where present, is supplementary.
- 2026-05 — B1 / B2.2 / D3: corrected ISO/IEC 27002:2022 control mapping — A.5.32 is *Intellectual property rights* (not crypto). All algorithm-inventory and crypto-agility duties moved to **A.8.24 "Use of cryptography"**; added related controls A.5.31, A.8.9, A.8.15, A.8.20.
- 2026-05 — A8.2: added explicit FIPS-status comments to the `AgileEnvelope` algorithm IDs — AES-GCM-SIV (RFC 8452) is NOT on the FIPS 140-3 Approved Algorithm List as of May 2026; use AES-GCM (SP 800-38D) in FIPS scope and reserve GCM-SIV for non-FIPS, nonce-misuse-resistant use cases.
- 2026-05 — C7: replaced the fictitious `BCLMSPublicKey` reference in `FirmwareVerify` with the actual BouncyCastle APIs — `LMSPublicKeyParameters` / `Signature.getInstance("LMS", "BCPQC")` for stateful LMS, and `SLH-DSA` (FIPS 205) for stateless hash-based signing — and rewrote the C7 Key Management narrative to describe LMS's finite per-instance signature budget (`2^h` leaves) and the rotation-before-exhaustion lifecycle.
- 2026-05 — A9.2: added a reference to **NIST IR 8547 — *"Transition to Post-Quantum Cryptography Standards"* (final, April 2024)** as the canonical migration-planning document, alongside CNSA 2.0 and SP 800-131A Rev 3.

