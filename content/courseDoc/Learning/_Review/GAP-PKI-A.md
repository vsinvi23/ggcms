# Review: GAP-PKI-A (gap pass on docs 01-08)

- Agent key: GAP-PKI-A
- Date: 2026-11-04
- Scope: sections of source chapters 01-08 not read by PKI-A, per `_Review\PKI-A.md`.
- Docs edited in place (new "Additional material" and "More interview questions" sections added before Recap; Sources lines updated; no existing content deleted):
  `01-why-pki-exists.md`, `02-cryptography-deep-dive.md`, `03-pki-components.md`, `04-certificate-lifecycle.md`, `05-tls-deep-dive.md`, `06-enterprise-pki-platforms.md`, `07-hybrid-pki.md`, `08-cloud-native-pki.md` (all under `Learning\07-PKI-and-Certificates\`).

## Coverage per chapter (rough share of source volume read)

| Chapter | Before | After | Sections now read (Full) | Still unread |
|---|---|---|---|---|
| 01 Why PKI exists | ~40% | ~95% | 1.2, 1.3, 1.4, 1.5, 1.8 (earlier), 1.9 Q1-Q5, 1.10, 1.11 | Per-industry prose of 1.8 beyond the condensed table (already read earlier; no new content) |
| 02 Cryptography | ~40% | ~97% | 2.1, 2.5, 2.9, 2.11, 2.12, Summary | None of substance |
| 03 PKI components | ~40% | ~92% | 3.3 RA, 3.4 LDAP, 3.9 HSM, 3.11 VA, Q1-Q6, architecture exercise, threat model | 3.1 diagrams and 3.2 sub-diagrams not re-read (already summarised by PKI-A) |
| 04 Lifecycle | ~40% | ~92% | 4.3, 4.8 Q1-Q8, 4.9, 4.10, Summary | 4.1-4.2 detail beyond tables was read earlier; not re-audited |
| 05 TLS | ~45% | ~95% | 5.7, 5.8, 5.9 Q1-Q8 | None of substance |
| 06 Enterprise platforms | ~35% | ~92% | 6.3.2 EJBCA, 6.3.3 (re-read), 6.3.4 step-ca, 6.3.5, 6.4.2 Azure, 6.4.3 GCP, 6.6 Venafi, 6.8 Q1-Q8, 6.9 lab | 6.2 comparison table cells beyond PKI-A's table; 6.4.1 and 6.5 as read earlier |
| 07 Hybrid PKI | ~40% | ~93% | 7.1, 7.3.2, 7.3.3, 7.4.2, 7.4.3, 7.4.4, 7.6 Q7-Q8, 7.8 | 7.2.1-7.2.6 individual options read earlier by PKI-A only in summary; 7.3.1, 7.5, 7.7 as before |
| 08 Cloud-native | ~45% | ~95% | 8.1.5, 8.2.5, 8.2.5b, 8.2.6, 8.6 Q1-Q8, 8.7 kind lab | None of substance |

Percentages are estimates by line volume, not measured. "Still unread" items are not hidden gaps: they were either duplicated by earlier-read sections or are diagrams re-stating the prose.

## Dispositions per section (add / duplicate)

| Section | Decision | Note |
|---|---|---|
| 1.2 | Added | Six-dimension table and O(N^2) argument |
| 1.3, 1.4 | Added (short) | Mostly duplicated 01 core ideas; kept the "internal mTLS accepts any public root" example and non-repudiation point |
| 1.5 | Added | Analogies with their limits |
| 1.9 Q1-Q5 | Duplicate | Doc 01 already has equivalent answers; 3 new short questions added instead |
| 1.10, 1.11 | Added | Migration exercise and intro threat table |
| 2.1, 2.5, 2.9, 2.11, 2.12 | Added | Source conflicts recorded (encrypt-the-hash wording; Bleichenbacher 1998 vs 2006) |
| 3.3, 3.4, 3.9, 3.11, exercise, threat table | Added | SCVP and revocation-in-snippets notes |
| 3.x Q1-Q6 | Duplicate | Already in doc 03; 4 new questions added |
| 4.3, 4.8 Q6-Q8, 4.9, 4.10 | Added | Lab outputs not invented (source has none) |
| 5.7, 5.8 | Added with conflict note | Source says downgrade sentinel "absent/zero" in a clean 1.3 handshake; that is incorrect |
| 5.9 Q4-Q8 | Added (extra detail) | |
| 6.3.2-6.3.5, 6.4.2, 6.4.3, 6.6 | Added | EJBCA REST snippet and step-ca Go API flagged unverified |
| 6.8 Q4-Q8, 6.9 | Added | "90-day minimum" for public CAs flagged |
| 6.3.3 Vault | Duplicate | Already covered in doc 06 |
| 7.1, 7.3.2, 7.3.3, 7.4.2-7.4.4, Q7, 7.8 | Added | Bridge path-direction wording clarified |
| 8.1.5, 8.2.5b, 8.2.6 | Added | Agent-vs-server minting and localhost:15001 clarified |
| 8.7 | Added with gaps flagged | Lab is not a tested transcript; no outputs invented |
| 8.6 Q1-Q5 | Duplicate | Already in doc 08; 4 extra questions added |

## New source conflicts found in this pass

1. Doc 02: "CA encrypts the hash with its private key" is a simplification; RSA signatures use PKCS#1 v1.5 or PSS structures, ECDSA/Ed25519 are not encryption.
2. Doc 02: source lumps signature-verification confusion under Bleichenbacher; the 1998 padding oracle (encryption) and 2006 signature forgery are different attacks.
3. Doc 03: central validation "via SCVP" - SCVP has little real deployment; Go `x509.Verify` does not check revocation, and Java needs a configured revocation source; the snippets do not enforce revocation on their own.
4. Doc 05: lab says `server_random` last 8 bytes should be "absent/zero" for clean TLS 1.3; they are ordinary random bytes, the sentinel appears only on downgrade (RFC 8446 4.1.3). Record version is "legacy 0x0301", not "always".
5. Doc 06: EJBCA `pkcs10enroll` sample omits mutual-TLS client auth and `username`/`password` fields (verify by version).
6. Doc 06: step-ca Go sample API names (`ca.Bootstrap`, `api.NewSignRequest`) could not be verified; treat as pseudocode.
7. Doc 06: "90-day minimum" lifetime for public CAs is wrong; 90 days is Let's Encrypt's period and the Forum sets a maximum.
8. Doc 06: Azure Managed HSM FIPS 140-2 Level 3 claim may now be 140-3; Google CAS tier key-protection details per source, verify.
9. Doc 07: bridge CA path description ("reverse direction used during path discovery") is imprecise; the path follows issuer-to-subject direction.
10. Doc 08: SPIRE ASCII diagram says the Agent mints SVIDs; the Server signs them.
11. Doc 08: diagram shows the app calling `localhost:15001`; Istio redirects traffic transparently with iptables.
12. Doc 08 lab: `kubelet_read_only_port = 10255` is disabled by default; configs omit required server-side plugins; `-write /tmp/svid` output path wrong; example image name unverified; output dates are placeholders.
13. Doc 01: chapter cross-references in 1.11 use the book's numbering.

## Hands-on labs and placeholders
- 5.7 packet walkthrough: source contains "Wireshark capture placeholder" labels; doc 05 states these are field layouts, not captures.
- 4.9 step-ca ACME lab, 5.8 keylog lab, 6.9 step-ca versus AWS Private CA, 8.7 SPIRE-on-kind lab: summarised as step lists; no outputs invented. The 8.7 sample output block is flagged as illustrative.
- 7.7 OpenSSL cross-certification lab was read by PKI-A earlier; unchanged.

## Not verified
Vendor and product claims (AWS Private CA ACME support, Google CAS tiers, Azure Managed HSM validation level, EJBCA clustering specifics, Venafi/CyberArk status) are carried "per source" or flagged "verify".
