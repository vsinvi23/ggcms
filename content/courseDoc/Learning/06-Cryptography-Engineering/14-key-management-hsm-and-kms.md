# Key management: HSMs, cloud KMS, envelope encryption, ceremonies

## Why it matters
Algorithms are rarely the weak point; key custody is. A key's value is set by who can use it, how it is audited, how fast it can be rotated and what happens when it leaks. This doc covers the tiered trust model, HSM operations, PKCS#11, cloud KMS and envelope encryption, Kubernetes and Vault patterns, and cross-region recovery.

## Core ideas
- **Key lifecycle** (NIST SP 800-57 style): generate, distribute, activate, use, rotate, suspend, revoke/compromise, destroy, archive.
- **HSM**: tamper-resistant hardware that generates keys and performs operations without exporting private keys. Validated under FIPS 140-2/140-3 and often Common Criteria.
- **PKCS#11**: the C API to HSMs (Go `miekg/pkcs11`, Java SunPKCS11). Payment HSMs use vendor-specific command sets instead.
- **KMS**: managed service for key custody and cryptographic operations by key ID, with IAM and audit logs (AWS KMS, GCP Cloud KMS, Azure Key Vault/Managed HSM).
- **Envelope encryption**: data encrypted with a per-object **DEK**; the DEK is wrapped by a **KEK** held in KMS/HSM.
- **BYOK / HYOK**: customer supplies, or retains, the key. HYOK means the provider never holds the KEK; every decrypt calls back to the customer.
- **Key ceremony**: witnessed, scripted generation or loading of a high-value key with split knowledge and dual control.

## How it works
### Layered trust model
```mermaid
flowchart TB
    T0[Tier 0: offline root key<br/>M-of-N ceremony, 1-2 touches a year]
    T1[Tier 1: online HSMs<br/>issuing CA keys, KMS roots, payment keys]
    T2[Tier 2: KMS / Vault<br/>everyday KEKs, high availability, audited]
    T3[Tier 3: application<br/>DEKs, JWT keys, ephemeral keys, rotate fast]
    T0 -->|authorises| T1
    T1 -->|wraps| T2
    T2 -->|envelope: wraps DEK| T3
```
Rule from the source: a lower tier never needs a higher tier's secret; each tier's authority flows downward, workloads authenticate with platform identity (IRSA, Workload Identity, SPIFFE) rather than environment-variable secrets.

### Envelope encryption flow
1. App calls `GenerateDataKey(KEK_id)` (AWS) or generates a DEK locally and calls `Encrypt` on the KEK (GCP has no GenerateDataKey).
2. App encrypts the object with the plaintext DEK using AEAD, then zeroises the DEK.
3. Store `{ciphertext, wrapped DEK, kek id and version, alg id, nonce}` together.
4. To read: `Decrypt(wrapped DEK)`, then AEAD-open.
Rotating a KEK means re-wrapping small DEKs, not re-encrypting bulk data. Rotating a DEK means re-encrypting data, so do it on overwrite.

### HSM operations
| FIPS 140 level | Physical protection | Typical use |
|---|---|---|
| 1 | production-grade, software allowed | dev, TLS termination |
| 2 | tamper-evidence, role-based auth | token signing |
| 3 | tamper-resistant, zeroization, identity-based auth | issuing CAs, payment HSMs |
| 4 | tamper-active, environmental protection | rare; root/defence |

Operational practices: staged firmware upgrades with N-1 kept for rollback; capacity alarms on object count and sign rate; encrypted HSM-to-HSM backup with restore drills; NTP discipline; stream HSM audit logs to a SIEM and sign log batches.

### Key ceremony
Custodians (commonly 3-of-5 or 4-of-7 quorums; the source lists 3-of-7 and 5-of-9 too), an independent witness, a scribe, an air-gapped HSM, a signed ceremony log and sealed shares in separate safes. Sequence: generate root key inside HSM, split via HSM-native scheme or Shamir, issue intermediates to online HSMs, power the root down, hash and publish the signed log.

### Kubernetes and secret platforms
- etcd encryption with a KMS plugin v2 provider (Kubernetes 1.29+ per source). The first provider in `EncryptionConfiguration` encrypts; later ones only decrypt. Do not bake a static fallback key into the file.
- cert-manager issues short-lived certs; `rotationPolicy: Always` regenerates the private key on renewal. Ensure the issuer role's max TTL covers the requested duration.
- Sealed Secrets (secrets in Git, encrypted to a controller key) versus External Secrets Operator (references to Vault/cloud secret managers): prefer references for rotation.
- CI uses OIDC federation to obtain short-lived cloud credentials.

### Multi-region and deletion
Multi-Region keys (AWS) share key material across regions; otherwise re-wrap DEKs with a regional KEK. Deletion is protected by waiting periods: AWS KMS 7-30 days; GCP schedules key version destruction (24h default, configurable). Use a two-person rule via IAM conditions for delete/disable.

## Example
Envelope decrypt in Go against AWS KMS, treating the envelope as untrusted input.

```go
// Envelope layout (illustrative): magic(4) | ver(1) | kekIDLen(2) | kekID | edkLen(2) | edk | nonce(12) | ct
func decryptEnvelope(ctx context.Context, cli *kms.Client, env []byte, allowedKEKs map[string]bool, aad []byte) ([]byte, error) {
    r := newReader(env)                    // reader returns an error on any short read
    if err := r.expectMagicAndVersion(); err != nil { return nil, err }
    kekID, err := r.lenPrefixed16(); if err != nil { return nil, err }
    if !allowedKEKs[string(kekID)] { return nil, errors.New("unexpected KEK") } // do not trust the envelope
    edk, err := r.lenPrefixed16(); if err != nil { return nil, err }
    out, err := cli.Decrypt(ctx, &kms.DecryptInput{
        CiphertextBlob:    edk,
        KeyId:             aws.String(string(kekID)),
        EncryptionContext: map[string]string{"purpose": "orders-v1"},
    })
    if err != nil { return nil, err }
    defer clear(out.Plaintext)
    return gcmOpen(out.Plaintext, r.rest(), aad)   // helper from doc 12
}
```
`newReader`, `lenPrefixed16`, `gcmOpen` are placeholders for your own bounds-checked parsing and AEAD helpers.

## Pitfalls and misconceptions
- The source's decrypt path reads the KEK resource from the envelope and calls KMS with it, which lets a crafted envelope redirect decryption to another key the caller may access. Validate against an allowlist (review finding, agreed).
- Encryption context must come from the request context, not from the envelope.
- KMS auto-unseal for Vault moves the root of trust from M-of-N humans to the cloud KMS key. It is a deliberate trade-off, not strictly "best practice".
- "HSM equals FIPS compliant": the module's validated mode and firmware version matter.
- Backups of HSM keys or Tier-0 shares kept in the same place as the primary.
- DEK caching in memory without limits on uses and age.
- Retention: the source says "7y (PCI 10y for fin)" for HSM audit logs. PCI DSS v4.0 requires 12 months of audit log history with at least the last 3 months immediately available (Requirement 10.5.1 as I recall it); longer periods come from other regulations. The reviewer cites 10.7.1, which I believe is a different requirement. Verify before relying on either number.

> **Note (source conflict):** Source says FIPS 140-3 is "replacing 140-2 by Sept 2026". As I understand it, FIPS 140-2 certificates move to the historical list on 21 September 2026; that date has now passed. Check the CMVP site for the current status of the certificates you rely on.

## Interview questions
1. **Why envelope encryption?** Bulk data stays in the app; KMS handles only small DEK operations; KEK rotation is re-wrap, not re-encrypt; per-object audit.
2. **GenerateDataKey versus local DEK plus Encrypt?** AWS offers the former; GCP requires generating locally and wrapping.
3. **What is split knowledge and dual control?** No single person knows the whole key or can use it alone; M-of-N custodians are needed.
4. **Why wait periods on key deletion?** Deleting a KEK orphans all data under it; delay allows recovery from error or abuse.
5. **BYOK versus HYOK?** BYOK imports your key material into the provider; HYOK keeps it in your own HSM and the provider calls out per operation.

## Recap
- Tier your keys; offline root, online HSM, KMS, app DEKs.
- Envelope encrypt; rotate KEKs by re-wrap.
- Authenticate workloads by platform identity, not stored secrets.
- Ceremonies need quorum, witness, signed log, separate custody.
- Parse envelopes as hostile input; allowlist the KEK.
- Plan multi-region recovery and guard deletion with waiting periods and dual control.

## Sources
- `Cryptography_Engineering_Handbook/06_ops_compliance_cases.md` sections A1 (trust model), A2 (HSM operations), A3 (envelope, BYOK, cross-region), A4 (Kubernetes), A5 (DR)
- `Cryptography_Engineering_Handbook/05_platform_and_secdev.md` B2 (secrets), B3 (rotation), B4.5
- `Cryptography_Engineering_Handbook/REVIEW_part3.md` Section 6 issues A2.3, A2.4, A3.2, A3.3, A4.1, A4.2, A7.5, A7.6
