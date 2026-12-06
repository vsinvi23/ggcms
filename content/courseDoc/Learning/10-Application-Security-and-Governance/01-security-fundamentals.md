# Security fundamentals

## Why it matters
Every security control, review comment and interview answer traces back to a small set of ideas: the CIA triad, threat/vulnerability/risk, AAA, Zero Trust and the basic cryptographic primitives. If you can map any control to the property it protects, you can reason about unfamiliar systems.

## Core ideas

**CIA triad**

| Property | Meaning | Typical controls |
|---|---|---|
| Confidentiality | Only authorised parties can read data | RBAC, TLS, encryption at rest, secrets vaults, MFA |
| Integrity | Data is accurate and untampered | Hashing, MACs, digital signatures, input validation, audit logs |
| Availability | Systems and data are reachable when needed | Redundancy, load balancing, backups, failover, DDoS protection, health monitoring |

Short form: confidentiality protects secrecy, integrity protects accuracy, availability protects accessibility.

**Threat, vulnerability, risk**
- Threat: a potential source of harm (attacker, malware, insider misuse).
- Vulnerability: a weakness a threat can exploit (unpatched software, weak credentials).
- Risk: likelihood of exploitation times impact. The source uses `Risk = Likelihood x Impact`. You reduce risk mainly by removing vulnerabilities and adding controls, not by eliminating threats.

**Risk treatment**: mitigate (add controls), transfer (insurance, vendor responsibility), accept (low impact), avoid (remove the vulnerable component).

**AAA**
- Authentication: verify who you are (SSO/IdP, MFA, OAuth/JWT, password policy).
- Authorization: decide what you may do (RBAC/ABAC, least privilege, API scopes, policy enforcement).
- Accounting: record what you did (logging, SIEM, audit trails, activity monitoring).

**Zero Trust**: "never trust, always verify". Do not grant trust from network location. Validate identity, device posture and context on every request; enforce least privilege; segment to limit lateral movement and blast radius. Implementation hooks: identity-centric access, continuous verification, device compliance checks, micro-segmentation, ZTNA/conditional access.

**Attack surface reduction (ASR)** - the source lists these control areas: close unused ports and services, least privilege and JIT access, application hardening (remove debug/test endpoints, security headers, patching), strong identity controls, network segmentation, endpoint hardening, minimising public exposure (VPN/ZTNA, IP allowlists), vulnerability management, removing unused or deprecated APIs and rate limiting the rest, monitoring/detection, data exposure reduction (masking, tokenisation), and configuration hardening (remove default credentials).

## How it works

A practical risk-management loop (from the source scenario):

```mermaid
flowchart LR
  A[Identify and classify assets] --> B[Analyse threats and exploits]
  B --> C[Find vulnerabilities: scans, patching, pen-test findings]
  C --> D[Evaluate risk: likelihood x impact]
  D --> E[Treat: mitigate / transfer / accept / avoid]
  E --> F[Monitor: SIEM, threat intel, audits, incident learnings]
  F --> A
```

**Choosing a cryptographic primitive** - the source's decision logic:

| Need | Use |
|---|---|
| Hide data | Encryption |
| Detect modification | Hash |
| Detect modification and verify the sender (shared secret exists) | MAC (e.g. HMAC-SHA256) |
| Integrity, identity and third-party/legal proof (non-repudiation) | Digital signature (RSA-PSS, ECDSA, Ed25519) |
| Fast bulk encryption | AES (symmetric) |
| Key distribution / trust | Asymmetric crypto, ECDH key exchange |
| Password storage | Argon2id / bcrypt / scrypt (slow, salted) |

Key points on the primitives:
- Symmetric (AES, ChaCha20): fast, used for bulk data and session encryption; challenge is key distribution. Encryption alone does not give integrity; use an AEAD mode such as AES-GCM or ChaCha20-Poly1305. Losing the key means losing the data (an availability concern).
- Asymmetric (RSA-2048+, ECC P-256/P-384): slow, used for key exchange, certificates and signatures; never for bulk encryption.
- Key exchange (ECDH with ephemeral keys) gives forward secrecy: a later compromise of a long-term key does not decrypt past sessions.
- Hashing is one-way and gives integrity, not confidentiality. A plain checksum catches accidental errors only.
- MAC vs signature: both give integrity and authentication, but a MAC uses a shared key so it cannot prove to a third party who sent the message; a signature can.
- Randomness: keys, IVs/nonces, salts and ephemeral keys all depend on good entropy. Never reuse an IV/nonce with the same key.
- Encoding (Base64) is not security.

See [`../06-Cryptography-Engineering/`](../06-Cryptography-Engineering/) for the full treatment of each primitive.

## Example

Interview-grade answer for "how did you enforce confidentiality?": "RBAC so users only see data for their role; TLS in transit and database/disk encryption at rest; MFA for privileged users; credentials in a secrets vault, never in source." Each clause names a control and the property it protects.

Password storage worked example (the source cheat sheet):

![Password security and storage cheat sheet](assets/password-storage-cheat-sheet.png)

The image is a one-page cheat sheet. It says: never store plain-text or reversibly encrypted passwords; store a slow, adaptive hash (Argon2id preferred, bcrypt acceptable, PBKDF2 where FIPS compliance requires it) with a unique random salt per user, optionally a secret pepper held in a vault/HSM (never in the database); compare hashes in constant time; make reset tokens random, single-use and time-limited; add rate limiting, lockout, MFA and secure logging. It also marks SHA-256, SHA-512, MD5 and SHA-1 as unsuitable for password storage because they are fast.

```python
# Correct, minimal password hashing with Argon2id (argon2-cffi)
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

ph = PasswordHasher()               # library defaults; tune cost to your hardware
stored = ph.hash("correct horse")   # salt and parameters are embedded in the string

try:
    ph.verify(stored, "correct horse")   # constant-time comparison inside
except VerifyMismatchError:
    ...  # reject login
```

The one-page handbook the source includes for interview revision:

![Security architect interview handbook overview](assets/security-architect-handbook-overview.png)

It is a 14-panel summary covering authentication, authorization, OAuth2/OIDC, JWT, PKI, TLS/mTLS, session management, input validation and output encoding, OWASP Top 10 (2021), Kubernetes, DevSecOps, secrets management, security design review (SDR) and cloud security, plus golden principles (least privilege, defence in depth, fail secure, assume breach, secure by design, continuous monitoring).

## Pitfalls and misconceptions
- "We hash passwords with SHA-256 and a salt, so it is fine." Salted fast hashes are still cheap to brute-force. Use a memory-hard or adaptive KDF.
  > **Note (source conflict):** the source's hashing table suggests "SHA-256 + Salt + Slow KDF" then lists bcrypt/scrypt/Argon2 as "better". Current guidance (OWASP) is to use Argon2id, scrypt or bcrypt directly, not raw SHA-256.
- "A digital signature is an encrypted hash." The source states "Signature = Encrypted Hash". This is a teaching simplification. RSA-PSS, ECDSA and Ed25519 are signature schemes with their own algorithms; do not "encrypt" a hash with RSA yourself.
- 3DES appears in the source as "legacy only". Treat it as deprecated; do not use it in new designs.
- Encryption without authentication allows undetected tampering; prefer AEAD.
- Zero Trust is not a product; it is a policy model applied across identity, device, network and data.
- IV/nonce are non-secret but must be unique (and for some modes unpredictable). Reusing a GCM nonce under one key is catastrophic.
- A VPN or "internal network" is not an authorization control.

## Interview questions
1. **Threat vs vulnerability vs risk?** Threat is the danger, vulnerability the weakness, risk the likelihood and impact of exploitation.
2. **MAC or signature for service-to-service API messages?** MAC (HMAC-SHA256) if both ends already share a secret and no third-party proof is needed; signature if you need non-repudiation or third-party verification.
3. **What does forward secrecy give you?** Ephemeral key exchange means recorded sessions cannot be decrypted later even if the server's long-term key leaks.
4. **How do you implement Zero Trust?** Identity-centric access with MFA, device posture checks, least privilege, segmentation of critical systems, continuous verification.
5. **How do you treat a risk?** Mitigate, transfer, accept or avoid, chosen by likelihood, impact and business context.

## Recap
- Map every control to C, I or A (or to authentication, authorization, accounting).
- Risk = likelihood x impact; reduce vulnerabilities and strengthen controls.
- Zero Trust removes implicit trust from network location.
- Encryption hides, hashes detect change, MACs add sender authenticity, signatures add non-repudiation.
- Passwords: Argon2id or bcrypt, unique salt, optional pepper in a vault, constant-time compare.
- Randomness quality underpins keys, nonces, salts.
- Attack surface reduction is the practical form of "least exposure".

## Sources
- `SecuirtyIntroduction.docx` (sections "Introduction", "CIA", "Threat, Vulnerability and Risk", "AAA", "Zero Trust", "Scenario1", "Scenario2", "Cryptography" subsections)
- `secImg/Sec_password.png` (password storage cheat sheet)
- `secImg/Sec_Concept.png` (security architect handbook)
- Cross-links: [Identity, OAuth and OIDC](../08-Identity-OAuth-OIDC/), [Cryptography engineering](../06-Cryptography-Engineering/), [Architecture and design patterns](../09-Architecture-and-Design-Patterns/)
