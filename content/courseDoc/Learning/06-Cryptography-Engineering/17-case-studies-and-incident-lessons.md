# Case studies and incident lessons

## Why it matters
Architecture patterns make sense once you see which failure each one prevents. This doc has two parts: the handbook's ten reference architectures (what each protects and which key decisions matter), and a short list of well-known real incidents that map to the same lessons. Real-incident details are [added background] from general knowledge; verify specifics before citing them.

## Core ideas
- **Blast radius**: how much breaks if one key, device or CA is compromised. Good designs shrink it (per-device keys, per-tenant KEKs, short-lived certs).
- **Trust boundary**: where data crosses from one trust level to another; crypto belongs on those boundaries.
- **Root cause class**: most incidents are lifecycle and integration failures (leaked key, missing validation, bad randomness, expired cert), not broken ciphers.

## How it works
### Part A: Reference architectures from the handbook (condensed)
| Case | Core crypto decisions | Lesson |
|---|---|---|
| C1 Tier-1 bank (cards, ATM, PIN) | Payment HSMs with vendor commands (not generic PKCS#11), DUKPT per terminal, TR-31 key blocks, ISO 9564 format 4 PIN blocks, EPP tamper-active devices | Terminate PIN handling only inside the payment HSM; keep generic servers out of scope. |
| C2 P2PE gateway | Key injection facility vs decryption environment separation; DUKPT keys held by HSM or vendor service | Never reimplement DUKPT in app code; call the HSM or vetted library. |
| C3 OIDC identity provider at scale | HSM-backed signing key, JWKS with at least two keys, optional hybrid JWS | Software-only signing keys leak eventually; keep an overlap window for rotation. |
| C4 Zero trust with SPIFFE/SPIRE | Short-lived X.509 SVIDs, workload identity, TPM-bound node attestation | Identity (mTLS) is not authorisation; keep trust domain consistent in policies. |
| C5 Healthcare exchange (FHIR over mTLS, IHE ATNA) | Bridge CA, per-patient envelope encryption, audit trail | ATNA has a defined audit wire format; a structured log is not conformant. |
| C6 SaaS BYOK/HYOK | Tenant-scoped KEKs, router to customer KMS, cross-region failover | Parse KMS responses with a JSON library, not regex; failure of the customer's KMS is your outage. |
| C7 10M smart meters | IDevID in secure element, BRSKI onboarding, LMS/HSS firmware signing, ChaCha20-Poly1305 telemetry | LMS is stateful; each instance has a finite signature budget (2^h) and the HSM must persist the index atomically. |
| C8 Industrial IoT (IEC 62443) | OT/IT PKI separation, signed firmware verified in bootloader | Verify at the PLC bootloader, not only at a gateway; OT protocols have their own security profiles (IEC 62351, OPC UA). |
| C9 Mobile banking (PSD2 SCA) | Secure Enclave/StrongBox keys, transaction dynamic linking, attestation | Bind the authentication code to amount and payee using unambiguous encoding; `a|b` concatenation is forgeable. |
| C10 Government PKI (eMRTD, eIDAS) | CSCA/DSC chains, Document Security Object, qualified signatures | Verify the SOD with the algorithm named in the SOD, not the cert's own signature algorithm. |

### Part B: Real incidents and what they teach
| Incident | What happened | Lesson |
|---|---|---|
| Debian OpenSSL (2006-2008, CVE-2008-0166) | A packaging change removed entropy sources; keys came from a tiny space (process id) | Randomness is part of the attack surface; fleet-wide weak keys must be rotated and blocklisted. |
| Sony PS3 (2010) | ECDSA signing used a constant per-signature value; private key recovered from two signatures | Nonce reuse is fatal for ECDSA; use deterministic (RFC 6979) or hedged nonces. |
| DigiNotar (2011) | CA compromised; rogue certificates for major domains | Root programs can distrust a CA; CT logging, CAA and pinning reduce impact; CA compromise runbook matters. |
| Android SecureRandom (2013) | Poor RNG initialisation produced repeated ECDSA nonces in Bitcoin wallets | Test the platform RNG assumptions; layered defences. |
| Heartbleed (2014, CVE-2014-0160) | Memory over-read in OpenSSL heartbeat leaked memory including private keys | Memory-safety flaws defeat crypto; rotate keys after disclosure, short certificate lifetimes help. |
| ROBOT (2017) | Bleichenbacher-style padding oracle still present in TLS stacks using RSA key exchange | Remove RSA key exchange; uniform error handling. |
| ROCA (2017, CVE-2017-15361) | A vendor RSA key generation library produced factorable keys | Validate key generation; hardware crypto vendors can be a single point of failure. |
| Java "Psychic Signatures" (2022, CVE-2022-21449) | ECDSA verification in some Java versions accepted an all-zero signature | Verification code is security-critical; include negative-test vectors (Wycheproof). |
| Dual_EC_DRBG | A standardised RNG with a suspected backdoor constant | Algorithm provenance and agility matter. |

### Part C: Case-study detail for C2, C4, C5, C6, C8, C9, C10 (read in full)
These ten handbook cases are reference architectures, not reported incidents. "What happened" below means the design scenario and the failure scenarios the source lists. Facts are from `06_ops_compliance_cases.md`; figures I cannot verify are marked "per source". Source code defects are noted where I found them.

**C2 Card-present P2PE gateway**
- What happened (scenario): terminals encrypt card data at swipe with a per-terminal DUKPT key; only a hardware-backed Decryption Environment (DE) decrypts; the merchant POS never sees the PAN. Listed failures: key injection facility (KIF) compromise, DE HSM key extraction, POI tamper.
- Root cause: the original handbook `deriveDUKPT` XOR-folded the BDK with the KSN, which is not ANSI X9.24-3 derivation. The source has since removed it and replaced it with an HSM-backed `DUKPTKeyProvider` interface.
- Control that failed: using application code for key derivation instead of an HSM or vendor service (AWS Payment Cryptography, payShield, Atalla, Futurex, per source). In the incident view, a KIF compromise makes every POI injected in that window suspect and forces mass reinjection.
- Lesson: keep KIF and DE strictly separate, never derive DUKPT keys in app code, and make tamper response fast and non-bypassable (POI zeroizes on tamper).
- Notes: "merchant network is out of scope per P2PE v3" is per source; P2PE reduces PCI scope rather than removing every obligation [added background]. The "24-72h" lab notification window is per source. The Go `Decrypt` binds the KSN as AAD in AES-GCM, but a real DUKPT data path uses the algorithm the standard and scheme specify, so treat it as a shape, not a format.
- Checklist: [ ] DUKPT derivation runs in an HSM or vetted library. [ ] KIF and DE have separate custodians and split-knowledge ceremonies. [ ] A mass-reinjection runbook exists for a KIF compromise. [ ] Devices zeroize on tamper and are replaced, not repaired.

**C4 Zero trust with SPIFFE/SPIRE**
- What happened (scenario): services get short-lived X.509 SVIDs (1 h default, per source) from SPIRE, chained to an offline corporate root through an HSM-backed upstream CA; laptops use TPM-bound device certificates. Listed failures: SPIRE server outage, upstream CA compromise, misconfigured node attestation.
- Root cause (of the failures): identity issuance is only as strong as node attestation and the upstream CA; a rogue node that passes attestation can request an SVID.
- Control that failed or is limited: node attestation (defence in depth by cluster admission control, per source) and revocation. The source says removing a registration entry makes the next renewal fail; this does not kill an SVID already issued, which stays valid until expiry (up to the 1 h TTL) [added background]. Mass revocation means rotating the trust bundle.
- Lesson: replace static service-account secrets with SVIDs, but mTLS identity is not authorisation. Pin the allowed peer SPIFFE ID (the Go example uses `tlsconfig.AuthorizeID`) and keep network policy in addition to mTLS.
- Notes: the Go and Java snippets use the `go-spiffe/v2` and `java-spiffe` libraries; names match my recollection but I did not verify them. The source phrase "no rotation operationally possible at scale" means manual rotation does not scale.
- Checklist: [ ] Every server authorises a specific peer ID, not any peer in the trust domain. [ ] SVID TTL and outage grace window are known (agents run on cached SVIDs). [ ] Node attestors are reviewed and admission control backs them up. [ ] A trust-bundle rotation has been rehearsed.

**C5 Healthcare exchange (FHIR over mTLS, IHE ATNA)**
- What happened (scenario): hospitals connect to an HIE hub over mTLS using a bridge CA that cross-signs participating organisations; PHI is stored with a per-patient DEK under an HSM KEK; audit goes to an ATNA repository. Listed failures: an organisation CA compromise (bridge revokes the cross-cert), ATNA repository outage (endpoints buffer and replay), long-term records exposed to quantum harvest (move DEK wrapping to hybrid KEM).
- Root cause: cross-organisation trust and tenant separation depend on identifiers being bound into the ciphertext and on audit data being trustworthy.
- Control that failed or is at risk: the audit trail. The source's `AtnaLog` writes a structured `slog` record with ATNA-style field names; that is not the ATNA wire format (RFC 5424 syslog over TLS carrying the DICOM/RFC 3881-style audit message) [added background], so a structured log alone would not be conformant. Controls that work: per-patient AAD binding (`encryptForPatient` passes the patient id as AAD) prevents ciphertext being replayed under another patient.
- Lesson: bind ciphertext to the patient id with AAD; crypto-shred (delete the DEK) is simpler than deleting data across backups; sign audit batches.
- Notes: breach figures are per source: 60 days notification, HHS investigation, civil penalty "up to $1.5M/year". Verify against current HHS rules before quoting. Crypto-shred only counts as deletion if no copy of the DEK or KEK survives.
- Checklist: [ ] Per-record AAD includes the subject id. [ ] Audit events use the standard wire format and are signed in batches. [ ] A cross-cert revocation path exists for a member CA. [ ] Backups are covered by the crypto-shred design.

**C6 SaaS multi-tenant BYOK/HYOK**
- What happened (scenario): a router resolves a tenant-scoped KEK (customer KMS or HYOK endpoint) and wraps per-object DEKs, with AAD `tenant=<id>`. Listed failures: customer disables the KEK (data opaque), HYOK endpoint outage, cross-region failover needing DEKs re-wrapped.
- Root cause: the SaaS depends on the customer's key service for every hot read, and the earlier handbook HYOK client parsed the JSON response with a regex.
- Control that failed: response parsing and request building. Regex breaks on whitespace, key order, escapes and unexpected fields, and string-built bodies allow injection. The source now uses Jackson, checks `edk` is a textual node and fails on any non-200.
- Lesson: BYOK is a contractual and operational pattern; the customer's KMS failure is your outage; measure end-to-end KEK call latency, which dominates hot-read latency (per source).
- Notes: the Go `backend()` routes by KEK string prefix (`arn:`, `projects/`, else HYOK). The default-to-HYOK fallthrough is fail-open in routing; prefer an explicit backend field per tenant and reject unknown values [added background]. "Respond in under 5 minutes" to a kill switch is a per-source target.
- Checklist: [ ] JSON built and parsed by a library with required-field checks. [ ] AAD binds tenant id to every envelope. [ ] Disabled-KEK behaviour is a graceful degrade, tested. [ ] Cross-region failover re-wrap is tested. [ ] Tenant-to-backend routing is explicit.

**C8 Industrial IoT (IEC 62443 / OT PKI)**
- What happened (scenario): separate OT and IT PKIs, never cross-signed; data crosses via brokers in an industrial DMZ; PLC firmware is signed and verified. The threat is Stuxnet-like malicious firmware delivered through an engineering workstation.
- Root cause: a single verification point or a merged PKI lets malware on the workstation or an IT-side compromise reach controllers.
- Control that failed or is at risk: verification only at a gateway. The source says signed firmware verification must be inside the PLC bootloader. Its Go `VerifyFirmware` runs at a gateway, and `parseCert` is a stub that returns `nil, nil`, so the code would dereference nil as written. `cert.Verify` is also called without `KeyUsages`, which defaults to server-auth and would reject typical device or code-signing certificates [added background]. Treat the code as an outline.
- Lesson: IT PKI is not OT PKI; verify in hardware-rooted boot code; PLCs live 15-25 years (per source), so PQ readiness is more urgent than for IT.
- Notes: the Java client loads no CA (the `setCertificateEntry` line is commented), so as written it trusts nothing; the intent is OT CA only. The source suggests certificates valid 5-10 years for long-lived devices; shorter plus renewal is better where the device can reach the CA [added background].
- Checklist: [ ] Firmware signature is verified in the bootloader, not only at a gateway. [ ] OT and IT roots are not cross-signed. [ ] Signing certificates have a firmware-signing purpose, not a general device purpose. [ ] OT CA compromise plan (plant-by-plant re-provisioning, manual operation) exists. [ ] PQ-capable signature verification is planned for devices that run beyond 2030.

**C9 Mobile banking (PSD2 SCA)**
- What happened (scenario): the app generates a P-256 key in the Secure Enclave or StrongBox, registers the public key with attestation, signs transactions behind a biometric, pins the TLS issuer SPKI, and the server computes a dynamic-link challenge over transaction id, amount and payee.
- Root cause: the server-side `DynamicLink` MACs `txID | amount | payee` with a `|` delimiter. Fields can contain `|`, so different field tuples can produce the same byte string (delimiter forgery). Example: payee `x|y` with amount `5` versus amount `5|x` with payee `y`.
- Control that failed: dynamic linking, the PSD2 requirement that the authentication code is bound to amount and payee. Fix: length-prefix each field (the example above in this doc), or use a canonical encoding such as deterministic CBOR.
- Lesson: enforce dynamic linking server-side with unambiguous encoding; ship two pins (current and next) and rehearse pin rotation, because a pin mismatch after a CA migration bricks the app; StrongBox may be unavailable, so degrade to TEE and flag the risk.
- Notes: the Android snippet sets `setIsStrongBoxBacked(true)` which throws on devices without StrongBox (handle it) and `setUserAuthenticationParameters(0, AUTH_BIOMETRIC_STRONG)` (per-use authentication, API 30+). With per-use auth the `Signature` must be passed through `BiometricPrompt` with a `CryptoObject`, so the snippet's plain `sign()` would fail with a user-not-authenticated error [added background]. Pinning the issuer SPKI survives leaf renewal. The "kill switch to TOFU mode" is per source and weakens pinning; use only after review.
- Checklist: [ ] Signed or MACed fields are length-prefixed or canonically encoded. [ ] Server verifies the attested key before registration. [ ] Two pins shipped, rotation rehearsed in staging. [ ] StrongBox failure handled with a TEE fallback and a risk flag. [ ] Device-key compromise revokes registration and forces re-enrolment.

**C10 Government PKI / national ID (eIDAS, ICAO)**
- What happened (scenario): an offline CSCA signs short-lived Document Signer Certificates; DSCs sign the passport SOD (Document Security Object); verifiers use the ICAO master list. eIDAS qualified signatures come from a QSCD; long-term validity needs periodic re-timestamping (PAdES-LTA or XAdES-A; every 5-10 years per source).
- Root cause: the source's Go `VerifySOD` calls `dsc.CheckSignature(dsc.SignatureAlgorithm, sodData, sodSig)`. `dsc.SignatureAlgorithm` is the algorithm the CSCA used to sign the DSC certificate, not the algorithm that signed the SOD. The SOD names its own algorithm. Using the cert's field can reject valid passports or check with the wrong algorithm.
- Control that failed: verification of the SOD signature. Use the digest and signature algorithm named inside the SOD (a CMS SignedData), after validating the DSC chain; the code also validates the chain with `ExtKeyUsageAny`, which is loose [added background].
- Lesson: verify with the algorithm the object declares, restricted to an allowlist; CSCA key is national-security material with an M-of-N quorum; long-term signatures need active maintenance (automate re-timestamping); plan PQ migration since 20-year CSCA lifetimes overlap the quantum risk window (per source).
- Notes: QSCD certification is Common Criteria based (EN 419 211 family, EAL4+ typically, per source), not FIPS-based; FIPS on a QSCD is supplementary. The 24 h incident report for trust service providers is per source (eIDAS Art. 19 [added background]). "RFC 3161 + ML-DSA TSA" re-stamping and "ETSI TS 119 312 v1.5+" are per source and unverified.
- Checklist: [ ] SOD verified with the signature algorithm in the SOD, from an allowlist. [ ] DSC chain validated to a master-list CSCA with the right key usage. [ ] CSCA operations need M-of-N quorum and offline HSM. [ ] Re-timestamping of archived signatures is scheduled and automated. [ ] QSCD claims are based on Common Criteria evidence, not only FIPS.

## Example
How to turn a case study into an engineering action. Using the C9 dynamic-link finding, build an unambiguous message and MAC it (Go):

```go
import (
    "crypto/hmac"
    "crypto/sha256"
    "encoding/binary"
)

func dynamicLink(key []byte, txID, amount, payee string) []byte {
    m := hmac.New(sha256.New, key)
    for _, f := range []string{txID, amount, payee} {
        var l [4]byte
        binary.BigEndian.PutUint32(l[:], uint32(len(f)))
        m.Write(l[:]) // length prefix removes delimiter ambiguity
        m.Write([]byte(f))
    }
    return m.Sum(nil)
}
```

## Pitfalls and misconceptions
- Copying case-study code. The handbook's DUKPT, TR-31 and P2PE snippets were pedagogical or incorrect; the source has since replaced or fenced them. Real DUKPT is a CMAC-based tree (ANSI X9.24-3) available through HSM or vendor libraries.
- TR-31 versions: B is TDEA-based, D is AES-based (ASC X9.143). The source had a wrong "B/D AES" phrase that was later corrected.
- DUKPT counters: AES DUKPT allows about 2^32 transactions per device; the older TDEA DUKPT about 2^21 (about 2.1 million). The source's "1M" figure was imprecise.
- Assuming a case study from one sector generalises (PIN rules do not apply to an IdP).
- Hybrid JWS: nested signature JWTs are one option; fully-specified algorithm identifiers for ML-DSA are still draft work as far as I know (verify). The source's `ML-DSA-65` Nimbus alg name is IdP-internal and may not interoperate.

> **Note (source conflict):** Source C10 originally said QSCDs need "FIPS 140-2 L3+ or CC EAL4+". EU QSCDs are assessed under Common Criteria; the source text was corrected.

## Interview questions
1. **How does DUKPT limit blast radius?** Each device derives unique keys from a base derivation key via a counter-based tree, so one terminal's compromise does not expose others.
2. **Why is the LMS state critical?** Reusing a one-time signature index lets an attacker forge signatures; HSM must atomically persist state.
3. **What incident type does a repeated ECDSA nonce correspond to?** Sony PS3 and the Android wallet cases: private key recovery.
4. **How do you design for CA compromise?** Short-lived certs, CT monitoring, CAA, separated issuing CAs per purpose, tested rollover.
5. **Why are length prefixes better than delimiters when MACing fields?** Prevent ambiguous concatenation attacks.

## Recap
- Shrink blast radius by design (per-device, per-tenant, short-lived).
- Randomness and nonces are recurring root causes.
- Verification code deserves the same rigour as signing code.
- Sector standards (PCI, ICAO, IEC 62443) impose protocol-specific details; use vetted libraries.
- Stateful signatures need an operational plan.
- Rehearse CA, HSM and signing-key compromise.

## Sources
- `Cryptography_Engineering_Handbook/06_ops_compliance_cases.md` Part C (C1-C10) plus Revision History; C2, C4, C5, C6, C8, C9, C10 read in full (GAP-CRY)
- `Cryptography_Engineering_Handbook/REVIEW_part3.md` Section 6 case study review
- Historical incident summaries: [added background], verify before citing
