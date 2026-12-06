# Crypto operations: observability, incident runbooks, crypto-agility

## Why it matters
Keys leak, certificates expire, algorithms get deprecated. The difference between a nuisance and an outage is whether you can see it, contain it, and migrate without a rewrite. This doc covers metrics and tamper-evident audit logging, runbooks for the common crypto incidents, and the versioned-envelope pattern that makes algorithm migration routine.

## Core ideas
- **Crypto observability**: metrics and logs that show key age, algorithm and TLS-version mix, verification failures by reason, KMS/HSM latency and errors.
- **Hash-chained audit log**: each record includes the hash of the previous one; batches are signed by an HSM-held key and written to write-once storage (S3 Object Lock, GCS Bucket Lock).
- **Runbook**: a rehearsed procedure with severity, owner, contain, eradicate, recover, root cause.
- **Crypto-agility**: the ability to change algorithm, key size or provider without redesign. Mechanism: algorithm is data (a tag in the envelope), not code.
- **Multi-decrypt, single-encrypt**: the service can read every supported legacy format but writes only the current one.

## How it works
### Metrics that matter
- `tls_handshake_total{version,suite}` with an alert if TLS 1.0/1.1 appear.
- `crypto_key_age_seconds{kid}` to catch keys past rotation date (review suggestion, agreed).
- `signature_verify_fail_total{reason}` separating unknown-kid, alg-mismatch, bad-signature, expired.
- Sign/verify latency histograms, KMS error rates, certificate days-to-expiry, JWT `alg` distribution.

### Tamper-evident audit
Record `{seq, timestamp, actor, action, key id, prev_hash}`; `hash = H(canonical(record))`. Use a canonical encoding (JSON Canonicalization Scheme RFC 8785, or deterministic CBOR from RFC 8949 section 4.2). Ordinary struct-order JSON can fail cross-language verification. Hourly, sign the latest hash and publish to immutable storage. Distinguish retention periods from legal holds. Operational logs must never contain keys or tokens.

### Runbook skeletons (condensed from source A7)
| Incident | First actions | Watch for |
|---|---|---|
| Private key compromise (TLS/mTLS/signing) | revoke cert, refresh CRL/OCSP, rotate key and reissue, audit other uses | check CT logs for rogue issuance; use reason `keyCompromise` |
| Issuing CA compromise | stop issuance, revoke CA via root, stage rollover | devices that pin the old CA |
| Root CA compromise | engage browser/OS root programs, rebuild hierarchy | multi-week coordination |
| HSM lockout/partition loss | hot standby, restore from encrypted backup with quorum | custodian availability |
| Vault unseal loss | recover with quorum or KMS auto-unseal | auto-unseal changes the trust root |
| KMS key disabled/deleted | cancel scheduled deletion, restore | AWS 7-30 days; GCP version destruction scheduled (default 24h) |
| Mass certificate expiry | issue short-lived replacements, fix automation and ownership | ACME rate limits |
| JWT signing key leak | rotate key, shorten token TTL, revoke refresh tokens, force re-auth | JWKS overlap |
| Compromised CI/CD signing identity | revoke identity, re-sign, verify with certificate-identity constraints | previously signed artifacts |
| Rogue CT entry | revoke, tighten CAA (`issue`, `accounturi`, `iodef`) | domain validation weaknesses |
| Forced algorithm deprecation | follow the migration playbook below | long-tail ciphertexts |

### Algorithm migration playbook
1. Allocate a new algorithm id; ship Decrypter and Encrypter everywhere.
2. Wait until 100% of the fleet can decrypt the new format.
3. Feature-flag the active encrypt algorithm to the new one.
4. Background re-encrypt legacy ciphertexts (read, decrypt old, encrypt new, write).
5. Delete legacy key material when the pass completes.
6. Remove the legacy decrypter in a later release.

## Example
A versioned envelope header and algorithm registry (Go).

```go
// header: magic(2) | version(1) | algID(1) | kidLen(1) | kid
const (
    AlgAES256GCM        = 0x01
    AlgChaCha20Poly1305 = 0x02
    // 0x10.. reserved for hybrid / PQ constructions
)

type AEAD interface {
    Seal(key, pt, aad []byte) ([]byte, error)
    Open(key, ct, aad []byte) ([]byte, error)
}

var registry = map[byte]AEAD{}

func Register(id byte, a AEAD) { registry[id] = a } // id is a byte: no truncation from wider ints

func OpenEnvelope(keys KeyProvider, blob []byte) ([]byte, error) {
    if len(blob) < 5 || blob[0] != 0xC1 || blob[1] != 0xFE || blob[2] != 1 {
        return nil, errors.New("bad envelope")
    }
    a, ok := registry[blob[3]]
    if !ok { return nil, errors.New("unsupported algorithm") }
    kl := int(blob[4])
    if len(blob) < 5+kl { return nil, errors.New("truncated") }
    key, err := keys.Lookup(string(blob[5 : 5+kl]))
    if err != nil { return nil, err }
    return a.Open(key, blob[5+kl:], blob[:5+kl]) // header bound as AAD
}
```
`KeyProvider.Lookup` is your key store interface.

## Pitfalls and misconceptions
- Different magic constants across docs: the source uses `0x01 0x01`, `0xC1FE0001` and `0xACEEC0DE` in different places. Choose one and document it.
- Java `int` algorithm IDs silently truncating into a one-byte field; assert 0-255 at registration.
- Using FIPS-unapproved algorithms in a FIPS scope: AES-GCM-SIV (RFC 8452) is not on the FIPS list as far as the source states; use AES-GCM there.
- "Auto-unseal is always best practice": it is a trade-off.
- Runbooks never rehearsed. Source recommends tabletop exercise at least every 12 months; also consider chaos drills (KMS region loss, certificate expiry, partition loss).
- Forgetting that re-wrapping the DEK does not re-encrypt data, so a leaked DEK stays useful.
- Source claims "retain 7 years (PCI)". See doc 14 for the retention conflict.

## Interview questions
1. **What makes a system crypto-agile?** Versioned ciphertext, algorithm registry, multi-decrypt/single-encrypt, feature-flagged encrypt path, inventory.
2. **What do you do first on private-key compromise?** Contain: revoke and rotate; then determine scope and misuse, including CT log review.
3. **Why canonicalise audit records before hashing?** So independent verifiers in other languages compute identical hashes.
4. **Why bind the header as AAD?** Prevents altering the algorithm or kid without detection.
5. **When is it safe to delete the old algorithm's keys?** After all ciphertexts are re-encrypted and no backups need them.

## Recap
- Measure key age, verification failures and protocol mix.
- Audit logs: chained, canonical, signed, immutable.
- Rehearse runbooks; know who owns each.
- Algorithm is data. Decrypt many, encrypt one.
- Migrate in staged steps with a long tail plan.
- Pre-stage backups: certs, keys, staff roles.

## Sources
- `Cryptography_Engineering_Handbook/06_ops_compliance_cases.md` A6 (observability, audit), A7 (runbooks), A8 (agility)
- `Cryptography_Engineering_Handbook/REVIEW_part3.md` Section 6 issues A6.1, A6.4, A7.x, A8.3 and "Cross-section consistency"
- `Developer-centric cryptography bible request.docx` ("Operational Runbooks and Checklists")
