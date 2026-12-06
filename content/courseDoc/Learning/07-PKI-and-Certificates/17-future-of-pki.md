# The future of PKI: post-quantum, short lifetimes, ACME, passkeys, decentralised identity

## Why it matters
Several shifts are landing at once: post-quantum migration, certificate lifetimes falling toward 47 days, ACME spreading to internal PKI, workload identity federation, and new identity models (passkeys, verifiable credentials). A Principal-level answer sequences these into a defensible roadmap rather than naming buzzwords.

## Core ideas
- **Q-Day**: the point a large fault-tolerant quantum computer can run Shor's algorithm against RSA, DSA, ECDSA and ECDH. None can today.
- **Harvest now, decrypt later (HNDL)**: record traffic now, decrypt after Q-Day. It hits confidentiality (key exchange) first and hardest. Signatures matter most at the moment of forgery, with exceptions for long-lived code-signing and firmware keys and certificates valid past Q-Day.
- **Migration inequality**: act when (data confidentiality lifetime + migration lead time) could exceed time to Q-Day.
- **Crypto-agility**: ability to change algorithms without redesign or hardware replacement.
- **Hybrid**: combine classical and PQC so breaking one alone is insufficient.

## How it works
### NIST PQC standards (finalised August 2024 per source)
| FIPS | Name | Was | Role | Basis |
|---|---|---|---|---|
| 203 | ML-KEM | Kyber | Key establishment | Module lattices |
| 204 | ML-DSA | Dilithium | Signatures | Module lattices |
| 205 | SLH-DSA | SPHINCS+ | Signatures, conservative backup | Hash functions only |

FN-DSA (Falcon-based, FIPS 206) was expected later per source; confirm its current status before relying on it. Three algorithms for two jobs is deliberate diversity: SLH-DSA hedges against a structural break in lattices at the cost of larger signatures and slower operations.

Sizes matter: ECDSA P-256 signature about 64 bytes; ML-DSA-65 signature about 3.3 KB. Chains, OCSP responses, CT proofs, handshake buffers, smart cards and constrained devices all need reassessment. This is a main reason migration is phased.

> **Note (source conflict, precision):** source says SLH-DSA signatures are "tens of KB". The standard parameter sets range from about 7.9 KB (smallest) to about 49 KB (largest), so "roughly 8 to 50 KB" is more exact [added background].

### Hybrid migration
- **Hybrid key exchange (mature)**: TLS 1.3 `key_share` carries a classical and an ML-KEM share (for example `X25519MLKEM768`). The secret derives from both. This defeats HNDL today with low risk, and is the first action a Staff or Principal should name.
- **Hybrid or composite signatures (immature)**: competing IETF drafts (composite signatures versus a "catalyst" style with the PQC signature in a non-critical extension). A non-critical extension is safely ignored by clients that do not understand it, so legacy clients validate the classical signature unchanged while PQC-aware clients can also check the ML-DSA signature. Composite formats were still drafts per source, which is why signature migration lags key exchange.

Sequencing (source framework): inventory by confidentiality lifetime; hybrid key exchange first; crypto-agility as prerequisite; pilot hybrid-signature certs on controlled internal populations; explicitly segment non-upgradable legacy; defer full signature replacement until formats stabilise; re-architect for payload size.

### Short-lived certificates
CA/Browser Forum adopted a schedule for publicly trusted TLS maximum validity: 200 days, then 100 days, then 47 days, with domain-validation reuse falling to 10 days. Dates per the ballot (SC-081v3) as I recall: 200 days from 15 March 2026, 100 days from 15 March 2027, 47 days from 15 March 2029 [added background; verify]. Reasons: smaller compromise window, less dependence on weak revocation, and forced automation. Workload identity already runs on hours (SPIFFE SVIDs). Consequences: CLM and ACME pipelines become load-bearing; monitor pipeline health, not just expiry; manual exceptions become painful; **pinning leaf certificates becomes a guaranteed outage**, so pin a CA or stable intermediate instead.

### ACME beyond the public web
ACME is RFC 8555. It standardised how you prove you should get a certificate, separate from which CA issues it. Internal CAs now speak ACME (step-ca, Vault PKI, EJBCA per source); cert-manager treats ACME as one issuer type; device-attestation work (IETF drafts) lets hardware-backed keys be the challenge.

### Passkeys, DIDs and verifiable credentials
- **Passkeys (FIDO2/WebAuthn)**: asymmetric proof of possession for human login to one relying party. No CA, no chain; trust is a first-party registration. They do not cover server mTLS, code signing, document signing or cross-organisation trust. Complement, not replacement.
- **DIDs and VCs (W3C)**: subject-controlled identifiers and issuer-signed claims, verifiable without contacting the issuer, with selective disclosure. Weak spots: revocation at scale and fragmented governance. EU eIDAS 2.0 wallet is the most concrete deployment vector. Layered alongside X.509, not replacing it.

| Dimension | X.509 PKI | DID / VC |
|---|---|---|
| Identifier controlled by | CA | Subject |
| Trust anchors | Few CAs in trust stores | Many issuers, per relying-party choice |
| Presentation | Whole certificate | Selective disclosure |
| Revocation | CRL / OCSP | Status lists, registries; unsettled at scale |

> **Note (source conflict):** source states a passkey private key "never leaves the device". That holds for device-bound credentials and hardware keys, but synced passkeys (cloud keychains) are replicated across a user's devices under the provider's protection. Say "never exposed to the relying party and not exportable in clear by the user" for synced ones [added background].

### Convergence, AI and regulation
- SPIFFE is a CNCF graduated project; the direction is trust-domain federation and cloud workload identity federation (AWS IAM Roles Anywhere, GCP and Azure workload identity): short-lived, verifiable, auto-rotated identity checked at point of use. See [09-zero-trust-identity.md](09-zero-trust-identity.md) and [10-mtls-brokerage.md](10-mtls-brokerage.md).
- AI/ML is a detection and triage aid (issuance anomalies, risk scoring, configuration review). It must never be the trust decision, which stays deterministic and auditable.
- Regulation: lifetime reductions (a governance decision that could shift, though the direction is settled), wider CT-style transparency discussions for code signing, S/MIME and device certs, and eIDAS 2.0.

### Forward-looking threat model (source 17.13)
| Emerging decision | Attack surface | Mitigation direction |
|---|---|---|
| Hybrid PQ key exchange, signatures still classical | Long-lived classical signatures (for example decade-long code-signing keys) stay exposed past Q-Day | Treat long-lived signing keys as a separate, faster migration track than general TLS |
| Non-critical PQC extension (catalyst model) | An on-path attacker strips the extension, forcing reliance on the classical signature and silently negating the PQC defence | PQC-aware clients and policy flag an unexpectedly missing PQC extension where it was previously seen, rather than accepting it |
| 47-day or shorter lifetimes industry-wide | The automation pipeline is a single point of failure; a compromised ACME or CLM account equals live issuance capability | Protect automation credentials with CA-adjacent rigour, not routine app-config handling |
| SPIFFE federation across organisations | A poorly governed external trust domain extends your trust boundary to its issuance practices | Same due diligence as accepting a cross-signed external root |
| AI/ML anomaly detection on issuance | Poisoning or adversarial manipulation suppresses genuine alerts | Keep the deterministic validation path independent; ML informs triage, never gates issuance |
| DID/VC accepted alongside X.509 for one decision | Two trust models evaluated inconsistently; the attacker picks the weaker path | Define which credential type is authoritative for which decision |

> **Note (source conflict, precision):** the first row says harvest-now-decrypt-later affects classical signatures. HNDL is a confidentiality attack on key exchange. For signatures the risk is forgery after Q-Day, which matters for keys and certificates whose trust period extends past it. The mitigation direction is still right `[added background]`.

### Five-year view and positioning today (source 17.14 Q3, Q5)
Source expectations: lifetimes shrinking across all certificate types toward what automation sustains; hybrid ML-KEM the unremarkable default; composite PQ signatures stabilised for long-trust-horizon uses; SPIFFE-style federation the normal cross-cloud and cross-company trust mechanism; passkeys and VCs growing for human login and selective disclosure alongside PKI, since they do not solve server or workload authentication. Positioning actions in the model answer: hybrid key exchange wherever the stack supports it; crypto-agility as a hard requirement in every CA or HSM purchase; ACME as the default internal issuance path so shorter lifetimes are a non-event; SPIFFE early for Kubernetes (both ends controlled, cleanest on-ramp to PQ signature piloting); inventory and segment what cannot move. Philosophy: the clock to manage is your own migration lead time, not the quantum computer's. ACME device-attestation extensions let a hardware-backed key be the challenge, extending automated issuance to IoT. In the Q4 answer, a passkey login normally runs over a connection secured by a separate PKI-issued TLS certificate.

## Example
Three-year PQ roadmap for a mid-size financial firm (about 15,000 certificates, ATMs with 8-10 year lives, Kubernetes without workload identity), following the source exercise's shape:
1. Reframe the board's question: HNDL exposure and migration lead time, not "do quantum computers exist".
2. Year 1: cryptographic inventory (certificates, keys, HSMs, libraries, devices) tagged by algorithm and data lifetime; enable hybrid key exchange on TLS endpoints that support it; enforce crypto-agility in procurement; push lifetimes to 90 days or below with ACME and cert-manager; stand up SPIFFE/SPIRE for Kubernetes.
3. Year 2: pilot hybrid signatures internally; engage HSM vendors on PQC support and sizing; test chain and handshake size effects.
4. Year 3: widen to partner-facing systems as IETF formats mature; segment the ATM fleet with compensating controls and plan hardware refresh aligned to firmware update paths.

Checking hybrid key exchange locally (requires OpenSSL 3.5 or later with ML-KEM groups; confirm with `openssl list -kem-algorithms`):
```bash
openssl s_client -connect example.com:443 -groups X25519MLKEM768 </dev/null 2>&1 | grep -i "Negotiated TLS1.3 group"
```

## Pitfalls and misconceptions
- "Quantum is decades away, so wait." HNDL plus migration lead time makes it a present deadline for long-secrecy data.
- Treating signatures and key exchange as equally urgent.
- Replacing signatures before formats stabilise; being an early isolated adopter is its own risk.
- Ignoring size (chains, OCSP, CT proofs, smart cards).
- Pinning leaf certificates under short lifetimes.
- "Passkeys are killing PKI."
- Assuming DIDs and VCs have solved revocation.
- Letting an ML model make the trust decision.
- Believing symmetric crypto is broken by quantum. Grover's algorithm gives only a quadratic speedup, so AES-256 and SHA-384 remain acceptable [added background]; see [../06-Cryptography-Engineering/](../06-Cryptography-Engineering/).

## Interview questions
1. **Why does HNDL matter today?** Captured ciphertext is decrypted after Q-Day. If confidentiality lifetime plus migration time exceeds time to Q-Day the data is already exposed in effect.
2. **Phased hybrid PQ rollout with legacy clients?** Hybrid key exchange first (negotiated per handshake, falls back), crypto-agility, pilot hybrid signatures internally, catalyst-style non-critical extension for legacy tolerance, segment non-upgradable clients, plan for size growth.
3. **PKI in five years, and how do you position now?** Shorter lifetimes everywhere, ACME-style automation inside and out, SPIFFE federation, PQ hybrids, wider transparency. Position now with inventory, agility, automation and workload identity.
4. **Passkey vs certificate?** Same primitive; passkeys are pairwise first-party login credentials without a CA or chain, so they cannot replace server, code-signing or cross-org trust.
5. **Why use ACME for internal PKI?** The short-lifetime and automation pressures apply inside the perimeter; ACME is proven at Let's Encrypt scale and decouples proof of control from the issuing CA.

## Recap
- HNDL turns an uncertain future into a present deadline for confidential data.
- ML-KEM, ML-DSA and SLH-DSA are the first standards (FIPS 203, 204, 205).
- Hybrid key exchange now; hybrid signatures when formats settle.
- Lifetimes are heading to 47 days; automation and no leaf pinning are prerequisites.
- ACME is becoming the common automated-issuance interface.
- Passkeys and VCs complement X.509.
- AI assists detection; trust decisions stay deterministic.

## Sources
- `PKI/chapters/part15-future-of-pki/17-future-of-pki.md` sections 17.1-17.12 (read), 17.13 threat modelling and 17.14 interview answers Q1-Q5 (read in the gap pass; composed answers in this doc were consistent with them), Summary and Closing skimmed. Added-background items are marked.
