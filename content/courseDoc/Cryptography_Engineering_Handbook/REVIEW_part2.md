# Review — Sections 3 & 4

Reviewer brief: world-class PKI architect + TLS protocol engineer, evaluating
`03_pki.md` (1,280 lines) and `04_tls.md` (1,626 lines) against RFC 5280, 6960,
6962/9162, 8555, 8446, 5246, 9325, 9001, 9525, CA/B Baseline Requirements, and
the Go/Java stdlib TLS APIs as of the 2026 cutover.

---

## Section 3 — PKI Infrastructure Deep Dive

**Grade: D**

This grade is driven almost entirely by the fact that **the section is unfinished**.
The TOC promises §§ 3.0–3.13 (Working Code Examples, OpenSSL CLI Cookbook,
Real-world Pitfalls, PKI Maturity Model, Anti-patterns Cheat Sheet), but the
file terminates at §3.8.5 — **five entire sections are missing** (~40% of the
declared scope, including every line of Go and Java code that §3.0 promises
"every code/config example appears in both Go and Java", and the entire
OpenSSL CLI cookbook). Without those, the chapter is a theoretical primer, not a
"deep dive". The material that *is* present is largely accurate and well-organised,
but a handbook the reader cannot trust to be complete is operationally
dangerous: a junior reader will assume that "if it isn't here, it doesn't
matter".

### Strengths

- §3.1 Trust Models, Root/Intermediate/Issuing tier rationale, and the M-of-N
  guidance ("avoid 2-of-3" / "avoid M=N") is concrete and correct.
- §3.1.6 Subordinate CA Constraints is one of the cleanest treatments of
  `pathLenConstraint`, `NameConstraints`, and EKU chaining I've seen in
  practitioner literature. The `pathLen=0`/`pathLen=1` examples are correct
  per RFC 5280 §4.2.1.9.
- §3.2.7 SAN, KeyUsage, EKU, BC, NC, CDP, AIA, SKI/AKI, SCT extension catalogue
  is accurate and well-tabulated; the bit-by-bit KeyUsage table is correct and
  matches RFC 5280 §4.2.1.3.
- §3.4 (Revocation) correctly identifies the OCSP soft-fail problem,
  Must-Staple semantics (RFC 7633), and the short-lived-cert tradeoff.
- §3.5 Certificate Transparency: correct on RFC 6962 → 9162 evolution,
  precertificate poison extension (1.3.6.1.4.1.11129.2.4.3), and the
  ≥2-SCT-from-different-logs Chrome policy.
- §3.6 enrollment protocols (ACME / EST / SCEP / CMP / BRSKI) is broad and
  accurate; correctly flags SCEP's shared-secret weakness and BRSKI's
  IDevID/LDevID terminology per RFC 8995.
- The Mermaid diagrams are well-chosen and render correctly (key ceremony,
  CA hierarchy, service mesh issuance, BRSKI flow).

### Issues (severity / location / description / fix)

| # | Sev | Location | Issue | Fix |
|---|-----|----------|-------|-----|
| P1 | **Critical** | TOC promises §§3.9, 3.10, 3.11, 3.12, 3.13; file ends at §3.8.5 | The Working Code Examples, OpenSSL Cookbook, Real-world Pitfalls, Maturity Model, and Anti-patterns Cheat Sheet are **entirely absent**. §3.0 explicitly states "Every code/config example appears in **both Go and Java**" — yet PKI sees zero Go and zero Java code. | Either write the missing five subsections, or remove them from the TOC and from §3.0's promise. The handbook cannot ship like this. |
| P1 | **Critical** | §3.3.10 ("Five Stakeholder Perspectives") | Heading promised in TOC labels this §3.3.10, but the *content* immediately follows lifecycle prose with no §3.9 separation. The whole §3.9 "Working Code Examples (Go and Java)" referenced in §3.7.5 ("`tls.Config.GetCertificate` (Go) / `SSLContext.init()` (Java)") and §3.7.1 ("we provide a full example in §3.9") **does not exist** — these are dangling forward references. | Write §3.9 or remove the forward references. |
| P2 | High | §3.1.2 (Root key ceremony) line ~177: "SerialNumber random ≥ 64 bits of entropy" applied to the root self-signed cert | The 64-bit entropy floor (CA/B BR §7.1) applies to *all* certificates including roots, but the framing "lifetime typically 20-25 years; … Key Usage `keyCertSign, cRLSign` only" omits that a publicly-trusted Root **MUST** include `cRLSign` only if it actually signs CRLs; omitting it is common for offline roots that delegate CRL signing to a dedicated CRL signer. As written, readers will set both unconditionally. | Clarify: "if the root signs CRLs directly; otherwise `keyCertSign` only." |
| P2 | High | §3.1.7 ("Multi-cloud PKI") | The "Federated roots" pattern is described but the **cross-cert lifecycle hazard** is understated. The text says "every relying party must accept multiple roots; cross-cert lifecycle adds operational load" — but doesn't mention the actual hazard: **stale cross-certs cause silent path-building failure in some clients** (Microsoft CryptoAPI in particular). Even with all roots installed, Win clients may pick the expired cross. | Add a sentence: "When a cross-cert expires, Windows path-building may still select it and fail validation; always overlap renewals by ≥ 6 months and remove expired cross-certs from server-pushed chains." |
| P2 | High | §3.1.8 line ~340 (Istio cert lifetime) | Table says "Istio … `istiod` (Citadel) … Default leaf lifetime 24h". Modern Istio (≥1.20, current 2026) defaults to **24h** only when `MeshConfig.workloadCertTtl` is unset; default in many distros (Anthos, OpenShift Service Mesh) is **1h** with a 12-min refresh threshold. The table presents one default as canonical. | Footnote: "Distribution defaults vary; check `istioctl proxy-config secret <pod> -o json`." |
| P2 | High | §3.2.6 line 510 — Ed25519/Ed448 OIDs | OIDs `1.3.101.112` (Ed25519) and `1.3.101.113` (Ed448) are correct, but the table omits **`id-X25519 = 1.3.101.110`** and **`id-X448 = 1.3.101.111`**, the KEM-side OIDs that show up in TLS 1.3 hybrid certificates and CMS. Readers writing OID-aware parsers will trip on these. | Add the two OIDs. |
| P2 | High | §3.2.7 SKI extension at line 597 | The doc states: "RFC 5280 §4.2.1.2 recommends SHA-1 of the SubjectPublicKey BIT STRING contents (excluding tag, length, and unused bits)." This is method (1) in RFC 5280; the RFC also documents method (2) (the four-bit type field 0100 followed by the 60 least-significant bits of the SHA-1). It's also worth noting that **SHA-1 is still RFC-MUSTed here** for interop, even though SHA-1 is otherwise deprecated — a frequent source of audit findings. | Add: "Despite SHA-1's general deprecation, this remains the RFC 5280-defined construction; the SKI is not a security primitive but a path-building hint, so collision resistance is not required." |
| P2 | High | §3.2.3 line 462: "Skip `OU` (CA/B Forum forbids it for public TLS from 2025+)." | Slightly imprecise. CA/B Forum BR Ballot SC-62 prohibited `organizationalUnitName` in subscriber certs from **1 September 2022**, not 2025. The 2025+ deadline that's coming is the Subject `commonName` removal in DV/OV (ballot SC-079, effective March 2026). | Correct the date and add a forward-looking sentence about the CN-removal timeline. |
| P2 | High | §3.2.5 line 482 "DV/OV/EV server certs: 398 days (cap)" | As of the document's "May 2026" framing, the **200-day** cap has *not yet* taken effect (Apple proposal SC-081 phases caps 200→100→47 days from March 2026 through 2029). The doc says "200-day cap proposals are in motion" but a reader may not realise that **398 days is still the operational ceiling on the date this handbook claims**. | Sharpen: "398 days remains the binding cap as of May 2026; the SC-081 phased reduction begins March 2027 with the 200-day cap (proposed)." |
| P3 | Medium | §3.2.2 line 438 "Go's `crypto/x509` parses [v1/v2] but refuses to chain them" | Inaccurate. Go's `crypto/x509.Certificate.Verify` does **not** explicitly reject v1/v2; it will happily chain a v1 cert if it appears in the chain (subject to other extension checks). Java's `PKIXCertPathValidator` also does not categorically reject v1 — it depends on `PKIXParameters.setPolicyMappingInhibited` and friends. | Either drop the claim or qualify: "Most modern profiles reject v1/v2 via explicit profile checks rather than the verifier itself." |
| P3 | Medium | §3.3.2 line 700 (CSR ASN.1) | The pseudo-ASN.1 uses `spki` and `subject` field names; the RFC 2986 field names are `subject` and `subjectPKInfo`. Cosmetic but a copy-paster will trip up. | Use RFC 2986 field names verbatim. |
| P3 | Medium | §3.4.1 line 855 (CRL ASN.1) | The `revokedCertificates` field is shown as `SEQUENCE OF SEQUENCE` directly inside `TBSCertList`. RFC 5280 §5.1 has it as `SEQUENCE SIZE (1..MAX) OF SEQUENCE { ... }`. Minor but it loses the fact that an *empty* CRL is encoded by **omitting** the field, not by a zero-length SEQUENCE — a subtle but common parser bug. | Add a footnote about empty-CRL encoding. |
| P3 | Medium | §3.4.1 line 862 "Use HTTP not HTTPS for CRL distribution" | Correct guidance, but the rationale "to avoid bootstrap loops" is incomplete. The actual RFC 5280 / CA/B BR position is that HTTP is REQUIRED for CRL distribution; HTTPS is optional and additional. The bootstrap loop is one motivator; another is that CRL signatures already authenticate the data, so HTTPS adds no security but does add cost (and a circular CRL dependency for the cert authenticating the HTTPS endpoint). | Spell out both reasons. |
| P3 | Medium | §3.5.3 "Chrome, Safari, and Firefox require **at least two SCTs from approved logs**" | Slightly out of date. Chrome's policy (Chrome CT Policy v2.0) requires 2-3 SCTs based on cert lifetime *with* at least one from a Google-operated log and one from a non-Google log. Firefox now does not enforce CT for general WebPKI (Mozilla shipped CT enforcement only on a few CAs). Safari requires 2-3 like Chrome. | Replace with: "Chrome requires 2 to 5 SCTs depending on cert lifetime, with at least one Google-operated and one non-Google log. Safari has a similar policy. Firefox enforces selectively." |
| P3 | Medium | §3.6.6 SCEP | The doc says SCEP has "No native revocation channel". In fact SCEP's `GetCertInitial` and CRL-fetching (`PKCSReq` with `messageType=22 GetCRL`) provide a revocation polling channel. The honest critique is "no *active* revocation push and shared-password authentication is anaemic". | Refine. |
| P4 | Low | §3.7.2 Vault PKI defaults | `auto_rebuild=true` for CRLs has been on by default since Vault 1.12 (Oct 2022). The doc's command form is correct but doesn't mention that it's already the default in any supported Vault — minor. | Note default. |

### Coverage gaps

- **No code at all** for the PKI section (§3.9 missing). Cannot evaluate Go
  `crypto/x509` usage or Java `KeyStore`/`CertPathValidator` quality because
  there is nothing to review.
- **No OpenSSL cookbook** (§3.10 missing): no examples for
  `openssl req -new -x509 -extensions v3_ca -config root.cnf`,
  `openssl ca -gencrl`, `openssl x509 -in cert.pem -text -noout`,
  `openssl asn1parse -strparse`, `openssl ocsp -url`, `openssl verify -x509_strict`.
  These are the single most common day-to-day PKI commands; their absence is a
  big gap.
- **No Real-world Pitfalls** (§3.11), Maturity Model (§3.12), or Anti-patterns
  Cheat Sheet (§3.13) — exactly the deliverables that make the chapter useful
  for a working architect.
- **No CAA records section** (RFC 8659). CAA is mentioned only in passing in
  §4's checklist (#32). For a "deep dive", an enterprise PKI chapter must
  cover CAA syntax (`issue`, `issuewild`, `iodef`, `accounturi`, `validationmethods`).
- **No CRL-Reason-Code workflow** beyond the bare list. Which reason code do
  you use when the subscriber leaves the org vs when the key was stolen?
  Reading the bare list is unhelpful for an RA officer.
- **No discussion of CRL "scope" extension** (`issuingDistributionPoint`, RFC
  5280 §5.2.5) — required when partitioning CRLs by reason or by user/CA cert,
  which big public CAs do.
- **No discussion of CT log shard policies, log retirement, or "qualified" vs
  "usable" vs "ready" states** (Chrome CT Policy maintains a state machine).
- **No mention of ARI rollout status** (RFC 9773, finally published 2024); the
  doc says "draft-ietf-acme-ari" which was true in 2023 but the RFC is now out.
- **No discussion of `id-pe-acmeIdentifier`** (RFC 8737) and tls-alpn-01 details.
- **No "PKI as code" governance discussion** (cert-manager `Certificate` CRDs
  as the canonical declarative source vs imperative `vault write`).
- **No CCADB enrollment, root inclusion, and audit trail discussion** — this is
  what separates a private CA from a publicly-trusted CA, and even readers
  running internal PKIs should understand the bar.

### Go code review

Cannot review — no Go code in the section. The handbook's own promise in §3.0
is violated.

### Java code review

Cannot review — no Java code in the section.

### OpenSSL CLI review

Cannot review — §3.10 missing.

### Editorial

- TOC is comprehensive but **misleading** because half the entries don't exist.
- The "Reader's Guide by Role" table (§3.0) is excellent — keep this pattern.
- §3.1.2's HSM table (Thales / Entrust / Utimaco / AWS / YubiHSM) is
  marketing-list-ish; a sentence on selection criteria would be more useful
  than the table.
- The Mermaid diagrams in §3.1.6, §3.2.7, §3.4.3, §3.5.3, §3.6.8 are all
  correct and add value.
- The "Five Stakeholder Perspectives" framing (§3.3.10) is genuinely useful.
- "Quote from anonymous PKI architect" at the top is a nice touch.

---

## Section 4 — TLS 1.2 / 1.3 Deep Dive

**Grade: B**

This section is in dramatically better shape than §3. It covers what it claims
to cover, with working (mostly) Go and Java examples, a meaningful cookbook
for five server stacks, an excellent migration playbook, and a Mermaid gallery.
The grade is held down by:
(1) a wrong **0x11EC duplicate codepoint** in the supported_groups table,
(2) a **non-compilable Go STEK rotation snippet** (§N.10),
(3) a **non-compilable Java SPKI-pinning snippet** (§N.9) that **also**
silently disables hostname verification — a serious security regression for
a section labelled "pin to defend against MITM",
(4) a structural quirk where §4 uses letters A–Q and §3 uses 3.1–3.13, breaking
the handbook's own numbering convention.

### Strengths

- §A (record layer) is precise: outer ContentType freezing at 23 in 1.3,
  AEAD nonce = static_iv XOR seq, padding-of-zeros for length hiding, dummy
  CCS rationale. All correct.
- §A.3 key-schedule rendering is **literally** the RFC 8446 §7.1 diagram —
  correctly drawn including the `"tls13 "` label prefix and the
  cascade-monotone property. The `HKDF-Expand-Label` formula is correct.
- §B.1 handshake diagram correctly distinguishes handshake-encrypted `{...}`
  from app-encrypted `[...]` and identifies the CertificateVerify 64×0x20
  prefix purpose.
- §B.3 0-RTT replay treatment is operationally correct: idempotent-only,
  `425 Too Early`, anti-replay window, cap `max_early_data_size`. RFC 8470
  citations are accurate.
- §C.1 EMS requirement (RFC 7627) is correctly framed as mandatory in 2026.
- §C.2 RSA-KEX-is-dead summary is accurate; ROBOT (2017) and Marvin (2023)
  attributions are correct.
- §D.1 lists the five TLS 1.3 cipher-suite codepoints with correct values
  (0x1301–0x1305).
- §H.2 RFC 9525 framing (CN ignored; SAN.DNSName authoritative; wildcards
  leftmost single-label) is exactly correct.
- §I.2 downgrade sentinel: the byte values `44 4F 57 4E 47 52 44 01/00`
  (`"DOWNGRD\1"` / `"DOWNGRD\0"`) are correct per RFC 8446 §4.1.3.
- §J.5 QUIC framing (CRYPTO frames, no TLS records, ALPN identical) per
  RFC 9001 is correct.
- §L (server config cookbook) — NGINX, Envoy, HAProxy, Apache, Caddy, AWS
  ALB, GCP CLB, Azure, Cloudflare AOP — is the single most useful section in
  the chapter and is largely correct (see issue list for nits).
- §P (migration playbook) phases are realistic.
- §Q Mermaid gallery is comprehensive and correct.
- The hardening checklist (35 items) is comprehensive and prioritised.

### Issues (severity / location / description / fix)

| # | Sev | Location | Issue | Fix |
|---|-----|----------|-------|-----|
| T1 | **Critical** | §B.5 supported_groups table lines 228–232 | **Codepoint 0x11EC is assigned twice**: row 1 to `mlkem512`, row 5 to `X25519MLKEM768`. Both cannot be true. Per draft-kwiatkowski-tls-ecdhe-mlkem and IANA TLS registry (May 2026), `X25519MLKEM768 = 0x11EC` and `SecP256r1MLKEM768 = 0x11EB`. The standalone ML-KEM codepoints listed (0x11ED, 0x11EE) are also incorrect for IANA-assigned standalone ML-KEM (those are at 0x0768 / 0x0769 / 0x076A range in the working drafts). A reader copying these for a packet decoder or test will be permanently confused. | Replace standalone ML-KEM rows with the correct IANA codepoints once IANA permanent assignment is final, or remove standalone-ML-KEM rows (they're niche anyway). Keep only `X25519MLKEM768 = 0x11EC` and `SecP256r1MLKEM768 = 0x11EB`. |
| T1 | **Critical** | §N.10 Go STEK rotation snippet (lines 1244–1254) | **The Go code does not compile.** `tls.Config` has no exported `mu` field. There is no `SessionTicketKeys()` getter on `tls.Config` — the API is write-only via `SetSessionTicketKeys(keys [][32]byte)`. Stdlib comment is explicit: "Like SetSessionTicketKeys, this function does not have a getter." The pattern `m.cfg.mu.Lock()` is fiction. | Rewrite using a struct-level mutex *outside* `tls.Config`, persist the current key list in your own state, and call `Config.SetSessionTicketKeys(newList)`. Example skeleton: `type stekMgr struct{ mu sync.Mutex; cfg *tls.Config; keys [][32]byte }`. |
| T1 | **Critical** | §N.9 Java SPKI pinning snippet (lines 1218–1236) | (a) **Does not compile**: `TrustManagerFactory.getInstance("PKIX") {{ init((KeyStore) null); }}` is invalid Java — double-brace initialization can only follow a class instantiation, not a static factory call. (b) **Silent hostname-verification bypass**: the override implements `checkServerTrusted(X509Certificate[] chain, String authType, Socket s)` and inside it calls `defaultTm.checkServerTrusted(chain, authType)` — the **2-arg** version on a plain `X509TrustManager`. The 2-arg version performs *no* hostname verification. For `X509ExtendedTrustManager` you MUST delegate to the 3-arg `(chain, authType, socket)` variant *of an extended TM*, or you regress to the pre-Java-7 broken state. (c) The "...other overrides delegate to defaultTm or throw..." ellipsis omits 5 abstract methods — including `checkClientTrusted`. (d) `defaultTm` is typed `X509TrustManager`, not `X509ExtendedTrustManager`, so even the 3-arg call is unavailable. | Type `defaultTm` as `X509ExtendedTrustManager`, override all 4 `checkServerTrusted`/`checkClientTrusted` overloads, and delegate to the extended variants so endpoint identification runs. This is the canonical-and-painful pattern; show it in full or do not show it at all. The current snippet is worse than nothing because the reader will paste a hostname-skipping trust manager into production. |
| T2 | High | §N.2 OCSP staple verifier (lines 1063–1070) | (a) `issuer := s.PeerCertificates[1]` assumes a 2-cert chain. A single-cert chain (rare but legal for internal CAs) panics with index-out-of-range. A 3-cert chain (root pinned) makes index 1 wrong. (b) The code calls `ocsp.ParseResponse(s.OCSPResponse, issuer)` but does not validate `resp.NextUpdate`, `resp.ThisUpdate`, or `resp.ProducedAt`. A 30-day-stale "Good" response would still pass. (c) `ocsp.ParseResponse` verifies signature only if the issuer is the responder — for delegated OCSP signers (responder cert with `id-kp-OCSPSigning`), you must construct the responder cert. | Iterate `s.PeerCertificates` finding the issuer of `s.PeerCertificates[0]`; pass it; then after parse, check `resp.Status==Good && now.Before(resp.NextUpdate) && now.After(resp.ThisUpdate)`; document the delegated-responder case. |
| T2 | High | §G.4 Go mTLS server (lines 524–530) | The `VerifyConnection` callback checks `u.Scheme == "spiffe" && u.Host == "corp.example"` and returns `nil` on first match. But the host check only validates the **trust domain**, not the workload-identity path — an attacker with any SPIFFE cert under `spiffe://corp.example/anything` passes. For a real authz policy you must also check `u.Path`. The example is presented as "validates SPIFFE URI" which over-claims. | Either rename the example to "validates SPIFFE trust domain" or extend the check: `if u.Path == "/ns/payments/sa/api" { return nil }`. |
| T2 | High | §B.4 line 212 "ticket lifetime (≤ 7 days; RFC 9325 BCP says ≤ 24 h for ticket reuse)" | RFC 9325 (BCP 195, current as of Nov 2022) §7.4.2 says "**MUST NOT** be more than 7 days, **and SHOULD** be less than 24 hours". The doc inverts the emphasis; the RFC is stricter than "BCP says". | Tighten: "RFC 9325 §7.4.2 requires lifetime ≤ 7 days and recommends ≤ 24h." |
| T2 | High | §B.10 line 288 "AES-GCM 2^24 record limit per key (BCP RFC 9325; the GCM tag becomes distinguishable from random near that bound)" | The limit framing is off. The 2^24.5 records bound for AES-GCM comes from the IND-CPA / authenticity tightness of GCM in the multi-user setting, not the tag distinguishing from random. RFC 8446 §5.5 sets the limit at 2^24.5 full-size records; RFC 9325 §6.1 says rekey before 2^24. The mechanism is **forgery probability** growing with record count, not tag-PRF-distinguishability. | Reword: "After ~2^24.5 records under one key, the authenticity bound of GCM weakens (RFC 8446 §5.5); RFC 9325 recommends KeyUpdate well before that bound." |
| T2 | High | §C.3 "RFC 5746 adds the `renegotiation_info` extension carrying `client_verify_data || server_verify_data` from the previous handshake" | For the *first* handshake, the extension is empty (zero-length verify_data); the concatenation only applies on renegotiation. As written, a reader will think the initial ClientHello carries verify_data. | Add: "On the initial handshake the extension is empty; only renegotiation populates it." |
| T2 | High | §H.5 SPKI pin Java code (line 662) | The comment says `getPublicKey().getEncoded()` returns the "X.509 SubjectPublicKeyInfo DER" — this is correct **only** for keys produced by JCA providers that implement `Key.getFormat() == "X.509"`. For BC-FIPS and some HSM providers, `getFormat()` may return something else (e.g., `"RAW"`). | Add a defensive `if (!"X.509".equals(key.getFormat())) throw ...`. |
| T2 | High | §L.1 NGINX config (line 803-805) | Three concerns: (a) `ssl_prefer_server_ciphers off` is **fine for 1.3** but you've kept TLS 1.2 enabled — for 1.2 you want server-pref off too only if your client list (e.g. Mobile Safari first preferring ChaCha) is to be respected. Mozilla Intermediate now recommends off; the comment says so but the rationale is muddled. (b) `ssl_ecdh_curve X25519MLKEM768:X25519:secp256r1:secp384r1` — nginx ≥ 1.27.x accepts `X25519MLKEM768` only with OpenSSL ≥ 3.5; nginx < 1.25 with BoringSSL accepts a different syntax. The config will silently fail on common LTS distros. (c) Two `ssl_session_ticket_key` lines without explanation that **only the first encrypts** — though prose at line 824 does explain, the *order* matters and isn't obvious from nginx docs. | Add a comment: "# requires nginx 1.27+ with OpenSSL 3.5+ for hybrid PQ; on Ubuntu 24.04 default OpenSSL 3.0 this line is a no-op." |
| T3 | Medium | §A.1 record-header description: `length ≤ 2^14 + 256 for TLSCiphertext` shown inside a struct labelled `TLSPlaintext` | The 5-byte header struct shown is `TLSPlaintext`; `TLSPlaintext.length ≤ 2^14` per RFC 5246 §6.2.1. The +256 (TLS 1.3) is the *TLSCiphertext* expansion budget. The label is in the right spot in prose but the inline comment mixes the two. | Split: "TLSPlaintext: ≤ 2^14; TLSCiphertext (1.3): ≤ 2^14 + 256". |
| T3 | Medium | §A.4 alert table — alert 116 description | `certificate_required` is correctly RFC 8446 alert 116, but it is **only used in TLS 1.3 mTLS** where the client returns an empty Certificate message. The "(mTLS misconfig)" hint is right; nice to also note "(TLS 1.3 only — TLS 1.2 used handshake_failure)". | Minor improvement. |
| T3 | Medium | §D.1 line 379 "TLS_AES_128_GCM_SHA256 — default; AES-NI everywhere; 128-bit security adequate for almost all uses." | The "128-bit security" claim is true for *symmetric* keys against classical attackers, but in a Grover-quantum threat model 128-bit symmetric ≈ 64-bit security — relevant in a handbook that promotes hybrid PQ KEX. Worth a footnote since you're already doing PQ-hybrid for KEX. | Add: "Under Grover, AES-128 has 2^64 PQ-effective work; for store-now-decrypt-later resistance, AES-256 is preferable for *symmetric* protection of long-lived data. The KEX hybrid does *not* protect bulk-cipher choices." |
| T3 | Medium | §F.2 PSK-DHE-KE FS framing line 454 | Says "psk_dhe_ke mode (default) … each resumed session has its own forward secrecy". True up to a point. The **resumption PSK itself** is derived from the original session's master secret, so forward secrecy from *that initial session* is preserved only if the initial keying material was already deleted. If the long-term server key remains and the resumption PSK material is still in memory, an in-memory compromise still recovers the ticket's content. Worth mentioning. | Add a sentence on "PSK derivation cascades from original master secret; FS is preserved end-to-end only if all secrets along the cascade are deleted." |
| T3 | Medium | §J.1 RTT table | "TLS 1.2 abbreviated resume | 1 RTT" — this is wall-clock 1 RTT but **technically 1 RTT + Finished + CCS** which is half a round trip from client perspective. Pedantic but: the table is fine, just consider tightening "RTT to first byte" framing. | Clarify column header to "RTT to first byte". |
| T3 | Medium | §N.1 Go server hot-reload (line 1027–1032) | The `time.Sleep(1 * time.Hour); reload()` loop reloads unconditionally regardless of whether the on-disk cert changed. For very large fleets that is wasteful and noisy. The idiomatic pattern is `fsnotify` (`github.com/fsnotify/fsnotify`) or comparing file mtime. The example also doesn't handle the case where the new cert fails to parse (current behavior: keep the old cert, which is correct, but only because the `Set` is conditional on `err == nil` — worth a one-line comment). | Note: "On parse failure we deliberately keep the previous cert serving, so a bad rotation does not break TLS." |
| T3 | Medium | §N.5 Java client `SSLParameters p = s.getSSLParameters()` (line 1152) | `SSLSocket.getSSLParameters()` returns a *copy* of current parameters; mutations have no effect until `setSSLParameters(p)`. The example does call `setSSLParameters(p)` at line 1156 — good. However, on some JDK versions `setEndpointIdentificationAlgorithm` must be set **before** `startHandshake()`; the example calls `startHandshake()` immediately after. The prose at 1165 ("the single line you must not forget") is excellent — keep this. | None — verify works. |
| T3 | Medium | §N.7 Java HttpClient (lines 1184–1188) | The double-brace anonymous SSLParameters subclass works but is widely flagged as an anti-pattern (memory leak via the implicit reference to the enclosing scope; SpotBugs warns). | Replace with `new SSLParameters() { …}` is not actually different; use `SSLParameters sp = new SSLParameters(); sp.setProtocols(…); sp.setEndpointIdentificationAlgorithm("HTTPS"); HttpClient.newBuilder().sslContext(ctx).sslParameters(sp)…`. |
| T3 | Medium | §N.8 Go SPKI pinning loop (line 1202) | Loops over **all** PeerCertificates and accepts a match anywhere in the chain. For pinning to be meaningful you must pin to the **leaf** only (or to the *issuer* SPKI for the "pin to any cert in chain" model — and document which). Pinning to "any cert in chain" gives an attacker who compromises any CA in the trust path the ability to forge — defeating the point. | Restrict to `s.PeerCertificates[0]` unless backup-CA pinning is intentional and called out. |
| T3 | Medium | §G.5 Java mTLS server (line 561) | The `HttpsConfigurator.configure(HttpsParameters)` override builds `SSLParameters` from `ctx.getDefaultSSLParameters()` and sets `setNeedClientAuth(true)`. The `com.sun.net.httpserver` package is unsupported in some JDK distributions (Eclipse OpenJ9 historically); use of internal `com.sun.*` should be flagged as such. | One-line caveat: "`com.sun.net.httpserver` is a non-public JDK module; for production use Jetty/Undertow/Netty." |
| T3 | Medium | §L.5 Caddy: `protocols tls1.3 tls1.3` | This is shorthand for min=max=tls1.3, which is correct Caddy syntax, but a reader unfamiliar with Caddy will think it's a duplicate. | Comment: "# min=max forces TLS 1.3 only." |
| T3 | Medium | §L.4 Apache config | `SSLCertificateChainFile` was deprecated in Apache 2.4.8 (2014) — you should now concatenate the intermediates into `SSLCertificateFile`. Still works but generates warnings. | Update to modern Apache pattern. |
| T3 | Medium | §M.2 Java SSLKEYLOGFILE | Says `-Djavax.net.ssl.keyLogFile=/tmp/keylog.txt` and `-Djdk.tls.keyLogFile`. The **canonical** JDK property as of JDK 21+ is `jdk.tls.keyLogFile`; `javax.net.ssl.keyLogFile` is a Wireshark-convention env var, not a JDK property. The example sets both, which is fine for belt-and-braces but misleading about which is "the" official knob. | Clarify: "JDK 21+ honors `jdk.tls.keyLogFile`; the `javax.net.ssl.*` variant is a community convention some agents support." |
| T3 | Medium | §O.7 / §H.2 / §N.5 hostname verification consistency | §H.2 says "RFC 9525 obsoletes RFC 2818". §N.5 commentary says `setEndpointIdentificationAlgorithm("HTTPS")` turns on "RFC 9525 hostname verify". Java's `"HTTPS"` algorithm string actually maps to **RFC 2818** semantics in older JDKs; JDK 21 updated to mostly-RFC-9525 behavior, but the algorithm name is still `"HTTPS"`. Worth noting. | "`HTTPS` triggers Java's hostname verifier; semantics align with RFC 9525 in JDK 21+, RFC 2818 in older JDKs." |
| T4 | Low | §K.3 DTLS 1.3 lines 776–785 | "WebRTC's media plane uses still on DTLS 1.2 + SRTP but moving" — grammar is broken ("uses still on"). Also: WebRTC uses DTLS-SRTP for the **key exchange**; the media itself is SRTP, not DTLS. The framing slightly misrepresents the protocol stack. | Fix grammar; clarify DTLS handshake → SRTP keys → SRTP media. |
| T4 | Low | §J.6 hardware acceleration line 750 | "ARMv8 crypto extensions (mandatory since ARMv8.4, optional before)" — actually ARMv8 crypto is *optional* per ARM architecture; the *Cortex-A* profile makes it ubiquitous but server-class Neoverse cores have always had it. ARMv8.4 introduced **SHA-3 and SM3/SM4** mandatory, not AES. | Tighten the claim. |
| T4 | Low | §E.2 "If you see a `ECDH_` (no `E`) suite, it is TLS 1.2 static-DH and breaks FS" | True for cipher suite name `TLS_ECDH_*` (no `E`), but most modern stacks have **never offered these** — Mozilla profiles never included them, OpenSSL `s_client -cipher ECDH-` requires explicit enabling. Worth saying "you won't see these in any modern config; flag the audit if you do". | Add reassuring note. |

### Coverage gaps

- **No coverage of `tls-alpn-01` ACME challenge details** even though it
  intersects TLS deeply. §3.6.1 lists it but §4 does not.
- **No coverage of TLS 1.2 RSA-export ciphers / Logjam / FREAK retrospective**
  beyond a bare mention. Given the handbook tone, a paragraph would fit.
- **No coverage of HTTP/2 connection coalescing and how it interacts with
  cert chains** (RFC 7540 §9.1.1 / RFC 9113 §9.1.1) — a common production
  surprise where browsers reuse a cert for a different host.
- **No coverage of `signed_certificate_timestamp` extension delivery via the
  handshake** — §3.5.3 mentions it as one of three SCT delivery mechanisms but
  §4 should expand for the TLS reader.
- **No coverage of `ECDHE_PSK` (RFC 5489)** — niche but appears in some IoT
  profiles.
- **No coverage of post-handshake auth alternatives**: the doc says HTTP/2
  forbids it; but does not mention HTTP/2's `Extended CONNECT` for
  per-stream auth, nor RFC 9440 (HTTP Client-Cert header for sidecar-relayed
  auth).
- **No coverage of QUIC's 0-RTT replay considerations** beyond saying they
  match TLS 1.3 — but QUIC has additional address-validation tokens that
  shift the model.
- **No discussion of `signature_algorithms_cert` vs `signature_algorithms`
  ramifications for mixed RSA/ECDSA chains**.
- **The "PQ-hybrid certificate" rollout in §P.3 step 4** is a real topic in
  2026 (composite ML-DSA-65, hash-then-sign hybrids) but is reduced to one
  bullet. For a 2026-dated handbook, this is thin.
- **No discussion of GREASE values** for forward-compatibility (RFC 8701).
  GREASE is mentioned but not explained.

### Go code review (specific items)

- §N.1 hot-reload pattern with `atomic.Pointer[tls.Certificate]` is **idiomatic
  and correct** post-Go-1.19. Good demonstration of `GetCertificate` for
  rotation. Add fsnotify or a parse-failure comment (see issue T3).
- §N.2 OCSP staple verifier has **multiple defects** (issue T2). Rewrite.
- §N.3 quic-go example: `srv.ListenAndServe()` returns an error that's
  discarded via `go log.Fatal(...)` — this isn't quite right (`log.Fatal` is
  fine; `go log.Fatal(srv.ListenAndServe())` evaluates the call eagerly so
  doesn't actually run in a goroutine in the way the reader expects). Minor.
- §N.8 SPKI pinning iterates chain — see issue T3.
- §N.10 STEK rotation **does not compile** — issue T1.
- `tls.X25519MLKEM768` constant: in Go 1.24 (released Feb 2025), the constant
  is actually `tls.X25519MLKEM768` — correct.
- `tls.CurvePreferences` is documented in Go as `// Deprecated: Use Config.CurvePreferences only for backward compatibility…` — well, it's not deprecated in 1.24; my mistake — but a reader should know that Go does its own group ordering with `boringcrypto` builds.

### Java code review (specific items)

- §G.5 server: uses `com.sun.net.httpserver` (non-public API) — flag.
- §N.4 server: `SSLParameters sp = ctx.getDefaultSSLParameters();` then
  setters — **this is the correct order**. Good.
- §N.5 client: `setEndpointIdentificationAlgorithm("HTTPS")` is highlighted —
  excellent. This is the single most-missed Java TLS knob.
- §N.6: `setNeedClientAuth(true)` vs `setWantClientAuth(true)` distinction is
  correct.
- §N.7: HttpClient with `sslParameters` and `sslContext`. The double-brace
  init is an anti-pattern (see T3).
- §N.9 SPKI pinning: **broken and dangerous** — issue T1.
- §N.10 Java STEK story: honestly acknowledges JDK does not expose STEKs;
  good. Mention `jdk.tls.server.enableSessionTicketExtension` and the
  `SSLSessionContext` cache controls. Show the Netty-OpenSSL alternative more
  concretely.
- BouncyCastle is mentioned in §3 for CSR generation but never imported in
  §4 examples — fine because all §4 examples use stdlib.

### Server-config cookbook review

- **NGINX** (§L.1): mostly good; see issue T2 about PQ-curve availability.
  Missing: `ssl_buffer_size 4k` for low-RTT first-byte (default 16k blows
  past initcwnd).
- **Envoy** (§L.2): SDS pattern is the right one for service mesh. Could
  mention `match_typed_subject_alt_names` is more restrictive than
  `match_subject_alt_names` (deprecated); good usage in example.
- **HAProxy** (§L.3): `tune.ssl.default-dh-param 2048` is irrelevant if FFDHE
  is excluded; harmless but useless. The `program ocsp-update` block uses
  `/usr/sbin/halog -ocsp-update` which is not a real HAProxy command —
  HAProxy 2.8+ has built-in OCSP updater enabled by **`set ssl ocsp-response`**
  on the runtime API, not via `halog`. **This is a fabricated command.**
- **Apache** (§L.4): `SSLCertificateChainFile` deprecated; see T3.
- **Caddy** (§L.5): correct.
- **AWS / GCP / Azure** (§L.6): the policy IDs are realistic-looking but I
  cannot verify the exact name `ELBSecurityPolicy-TLS13-1-2-Res-FS-PQH-2025-09`
  exists — current public AWS docs list `ELBSecurityPolicy-TLS13-1-2-2021-06`
  and `ELBSecurityPolicy-TLS13-1-3-2021-06` as the modern ones. **Confirm with
  current AWS docs before publishing**, or hedge.
- **Cloudflare AOP** (§L.7): per-hostname AOP guidance is correct.

### Editorial

- **Numbering inconsistency**: §3 uses `3.1` … `3.13`; §4 uses `A` … `Q`. Pick
  one. The TOC of §4 mixes both styles ("A. TLS Protocol Anatomy" vs
  "Q. Mermaid Diagrams Gallery"). Hard to cross-reference.
- The **closing paragraph** of §4 ("End of Section 4. Section 5 covers …") is
  great pedagogy — keep.
- Hardening checklist is well-written; item 35 ("Build-time grep blocks for
  `TLSv1`, `TLSv1\.1`, `SSLv3`, `INSECURE`, `TrustAll`") is the kind of
  concrete, actionable item that distinguishes good security writing.
- The **TLS 1.2 vs 1.3 comparison table** at the end is one of the best I've
  seen in any single source. Minor: "Renegotiation: Supported (with RFC 5746)"
  could add "and dangerous in HTTPS contexts — see CVE-2009-3555".
- The Mermaid gallery (§Q) is comprehensive and renders cleanly. The 0-RTT
  diagram (Q.3) correctly shows `end_of_early_data` as a separate message.

---

## Cross-section consistency (3 ↔ 4)

| Topic | §3 says | §4 says | Consistent? |
|-------|---------|---------|-------------|
| OCSP soft-fail | §3.4.2: "most browsers historically ignored OCSP failures" | §H.4 / §O.9: "soft-fail is the default, which is almost-no-security" | **Consistent and reinforced**. |
| Must-Staple | §3.4.3: described with `tls-feature` extension OID 1.3.6.1.5.5.7.1.24 | §H.4: same OID semantics | **Consistent**. |
| SPKI pinning | §3.2.6: "For a SHA-256 fingerprint of SPKI … hash the DER encoding of the entire SPKI SEQUENCE — not the BIT STRING alone" | §H.5: same definition | **Consistent**. |
| Cert lifetime caps | §3.2.5: "DV/OV/EV: 398 days (cap)" | TLS hardening checklist #10: "≤ 90 days for public endpoints" | Mostly consistent — 90 days is operational practice (LE), 398 is the regulatory ceiling. Could be clearer that 90 is *practice*, 398 is *ceiling*. |
| Cipher suite naming | §3 does not list TLS 1.2 suite names (PKI scope) | §4 §D.2 lists them in `TLS_ECDHE_*_WITH_*_GCM_*` form | OK — no contradiction. |
| Pinning advice | §3 (missing §3.11) does not warn about HPKP | §H.5: "Standard HTTP Public Key Pinning (HPKP) has been deprecated; pin in application code" | §4 stands alone — fine. |
| FS guarantee from STEK rotation | §3 does not cover STEKs in lifecycle (no Working Code) | §F.3 covers in detail; §E.3 framing is strong | Coverage gap in §3 by virtue of §3.9–§3.13 not existing. |
| Cert chain handling | §3.3.5 lists distribution formats; §3.4 covers revocation | §H.1 covers chain building (RFC 5280 §6); §4 expects the reader to know what an intermediate is | **Consistent and complementary**, but §4 would benefit from a "see §3.2.7" cross-reference for AIA-based chain repair. |
| ACME ARI status | §3.6.3 calls it "draft-ietf-acme-ari" | §4 does not cite ARI status | ARI is now RFC 9773 (Mar 2024); §3 is outdated. |
| RFC 9525 (hostname) | §3.2.7 mentions wildcards but does not cite RFC 9525 | §H.2 explicitly cites RFC 9525 | §3 should add the citation. |
| Mermaid style | §3 uses both `flowchart` and `sequenceDiagram` | §4 same | Consistent. |
| Code language consistency | §3 promised Go + Java in every example; **delivered neither** | §4 delivers both | Massive inconsistency — §3 violates §3.0's own promise. |
| EKU chaining | §3.1.6 explains EKU propagation in CA chains (critical insight) | §H.3 reiterates it briefly | Consistent. |
| RFC 6962 vs 9162 | §3.5.2 contrasts them | §4 does not address CT in depth | Fine — different scope. |
| OpenSSL CLI cookbook | §3.10 **missing** | §M.1 has an `openssl s_client` cookbook | §4 makes the gap in §3 more visible. |
| BCP / RFC 9325 | §3 does not cite | §4 cites multiple times | §3 should add §3.x BCP references. |
| Hybrid PQ KEX | §3 does not mention PQ at all | §4 promotes hybrid X25519MLKEM768 throughout | §3 is the **right place** to discuss PQ-hybrid *certificate* signatures (ML-DSA, composite, RSA + ML-DSA); add to §3.2.6 or a new §3.2.8 "PQ Transition". |

---

## Summary

### Top 5 fixes (prioritised)

1. **Complete or remove §§3.9–3.13 in `03_pki.md`.** The PKI chapter is
   structurally unfinished. Either deliver the promised Go/Java code,
   OpenSSL cookbook, pitfalls, maturity model, and anti-patterns cheat sheet
   — or remove their TOC entries and §3.0's promise. As shipped, the
   chapter cannot be trusted to be complete.
2. **Fix the 0x11EC duplicate codepoint in §B.5 supported_groups table**
   (`04_tls.md` lines 228–232). One codepoint cannot encode two groups. Use
   `X25519MLKEM768 = 0x11EC` and `SecP256r1MLKEM768 = 0x11EB`; correct or
   remove the standalone ML-KEM rows.
3. **Rewrite §N.10 Go STEK rotation** (`04_tls.md` lines 1244–1254). The code
   uses non-existent APIs (`Config.mu`, `Config.SessionTicketKeys()`) and
   will not compile. Replace with a state-owning manager that calls
   `Config.SetSessionTicketKeys`.
4. **Rewrite §N.9 Java SPKI pinning** (`04_tls.md` lines 1218–1236). It does
   not compile (`TrustManagerFactory.getInstance("PKIX") {{ … }}`) and, when
   syntactically repaired, silently disables hostname verification by
   delegating to the 2-arg `checkServerTrusted`. As shipped, copy-pasters
   will introduce an MITM-vulnerable trust manager into production. Show the
   full extended-TM pattern or remove the snippet.
5. **Fix the Go OCSP staple verifier in §N.2** (`04_tls.md` lines 1063–1070).
   The hard-coded `s.PeerCertificates[1]` for the issuer panics on
   non-2-cert chains, and the response is accepted as Good without checking
   `ThisUpdate`/`NextUpdate` freshness — a stale "Good" response from
   months ago will pass.

### Honorable mentions

6. Fix the fabricated HAProxy command `halog -ocsp-update` in §L.3 (no such
   command exists).
7. Re-verify AWS / GCP / Azure security-policy names against current docs
   before publishing — at least one looks invented (`ELBSecurityPolicy-TLS13-1-2-Res-FS-PQH-2025-09`).
8. Correct CA/B Forum OU-prohibition date (effective Sep 2022, not 2025+).
9. Update ACME ARI reference to RFC 9773 (published 2024) rather than draft.
10. Add CAA records (RFC 8659), CT log state-machine, ARI rollout, and PQ-cert
    transition to §3's coverage.

### Overall verdict

- **§4 (TLS)**: solid technical content; well-organised; valuable cookbook
  and migration playbook; **fix the four high-impact code/protocol bugs**
  before shipping. With those fixes, this is a B+ to A- chapter.
- **§3 (PKI)**: the standing material is solid B+ work, but the chapter is
  **40% missing relative to its own TOC**. Until §§3.9–3.13 are written,
  this is a D. Once completed at the same quality as §§3.1–3.8 (and with
  Go/Java code that *actually exists*), it should rise to A-.

The handbook's overall pedagogical voice ("conventions", "reading paths by
role", "stakeholder perspectives", role-keyed reading orders, hardening
checklists, comparison tables, mermaid galleries) is genuinely good and rare
in security writing. Don't lose any of that structure when you finish §3.

---

## Appendix A — Additional specific defects

A1. **`03_pki.md` §3.1.2 — Root validity 20-25 years.** Browser root programs
    (Mozilla, Apple, Microsoft, Chrome) accept much longer root lifetimes
    (up to 25-30y commonly), but **online** intermediate caps tightened in
    2024-2026. The doc says "Subordinate CA: 8 years typical" in §3.2.5
    which is consistent with current Mozilla policy 2.9 (max 10y for CA
    certs with `keyCertSign`). Mozilla's 2024 policy update introduced
    additional issuance freshness requirements — worth a forward-pointer.

A2. **`03_pki.md` §3.2.7 SAN wildcards line 530.** Says "Chrome/Firefox have
    additionally restricted wildcards to non-public-suffix domains." This
    has been the case since 2012 (the Public Suffix List), so "additionally"
    is awkward — it predates RFC 6125 in practice. Tighten or drop.

A3. **`03_pki.md` §3.2.7 Certificate Policies — EV OID at line 593.** The
    table lists `2.23.140.1.1` as the EV OID; correct. But there is no
    mention that **EV is largely defunct in browser UX as of 2019+** (no
    more green address bar) — readers seeing "EV" in 2026 will not
    understand its current operational meaning. Add a note.

A4. **`03_pki.md` §3.3.4 line 736** (Issuance step 5): "Optionally submits
    to one or more CT logs and embeds returned SCTs (for publicly trusted
    TLS)." Mandatory-in-practice for publicly trusted certs since 2018
    (Chrome policy), not optional. "Optionally" misleads.

A5. **`03_pki.md` §3.3.7 monitoring table** — `cert_expiry_seconds` as a
    gauge with `{cn,issuer,san...}` labels: SANs as labels produce
    high-cardinality Prometheus metrics that often DoS the metrics
    pipeline. Note this and recommend `info`-style labels with the SAN
    in a separate metric (`cert_info{cn, san_dns_0, ...}`) or hash-bucket.

A6. **`04_tls.md` §B.6 line 246** — "ed25519 (0x0807) — increasing
    adoption; not yet WebPKI-CA-issuable everywhere but valid for internal
    mTLS." As of May 2026, *no* publicly-trusted CA issues Ed25519 leaf
    certs (CA/B BR §6.1.5 still mandates RSA-PSS/PKCS1.5 or ECDSA
    P-256/P-384). "Not yet WebPKI-CA-issuable everywhere" is too soft —
    "not WebPKI-CA-issuable at all" is accurate. Fine for internal/SPIFFE.

A7. **`04_tls.md` §B.4 STEK statement line 216** — "the single most
    overlooked TLS secret in operations". Strong claim and largely true;
    but consider noting that **Microsoft Schannel** does not expose
    STEKs at all (managed entirely by LSA), so IIS users have no STEK
    rotation knob. Worth one line for completeness.

A8. **`04_tls.md` §C.5 — POODLE attribution line 357.** "POODLE (2014)
    and variants — block-cipher-padding oracle. Killed SSLv3." Strictly
    speaking, POODLE was the CBC padding oracle attack against SSL 3.0
    (CVE-2014-3566); POODLE TLS (CVE-2014-8730) extended it to some
    TLS 1.0/1.1 implementations that accepted SSL 3.0-style padding. The
    doc collapses these — minor.

A9. **`04_tls.md` §E.3 STEK rotation cadence line 431** — "Cloudflare
    publishes every 1h; AWS ALB rotates every 6h". The Cloudflare 1h
    figure is public; the AWS 6h figure I cannot find a primary source
    for. Verify or hedge.

A10. **`04_tls.md` §F.3 STEK manager line 460** — "generates a new 80-byte
     STEK every hour". The size is implementation-defined; OpenSSL and
     BoringSSL use 48 bytes for AES-256-CBC + HMAC-SHA256 internal
     formats; nginx uses 80 or 48 depending on the legacy/modern format.
     "80-byte" is one valid size but not universal. Worth clarifying.

A11. **`04_tls.md` §I.1 line 675** — "Servers that see SCSV in a sub-max
     ClientHello respond with `inappropriate_fallback` alert and the
     client aborts." Strictly: the **client** aborts on receiving the
     alert; the server's response *is* the alert. Wording can be read
     as "the server aborts" — clarify.

A12. **`04_tls.md` §M.1 line 956** — `-keylogfile /tmp/keylog.txt` is an
     `openssl s_client` flag that was added in OpenSSL 3.0. On
     RHEL 8 / Ubuntu 20.04 (still common in 2026 enterprise) the
     stock OpenSSL is 1.1.1 and this flag is unavailable. Add a version
     note.

A13. **`04_tls.md` §M.3 alert table — alert 86** — `inappropriate_fallback`
     is correctly RFC 7507 alert 86; the doc puts it in the table at
     line 1005. Good. But the "fix: stop downgrading; fix middlebox" is
     vague — concrete fix is to ensure the client does not set the
     SCSV pseudo-suite (`0x5600`) when it actually intended to negotiate
     at a lower version, OR to fix the middlebox dropping TLS 1.3
     ClientHellos.

A14. **`04_tls.md` §O.3 InsecureSkipVerify list** — does not include
     `requests.get(url, verify=False)` (Python) — only listed
     `ssl._create_unverified_context()`. The most common Python pitfall
     is `verify=False` in `requests`. The doc has it as a sub-bullet but
     prominent treatment would help.

A15. **`04_tls.md` Hardening checklist item 8** — "Hybrid PQ key exchange
     X25519MLKEM768 offered as first preference (rollout-dependent)" —
     the "rollout-dependent" qualifier is good but checklist item should
     be testable: how does CI/runtime confirm? Add: "verify via
     `openssl s_client -groups X25519MLKEM768 -tls1_3` returns the
     hybrid in `Negotiated TLS1.3 group:`."

A16. **`04_tls.md` Hardening checklist item 7** — "EMS … required on TLS
     1.2. Stack aborts on absence." Modern stacks (OpenSSL 3.x, JDK 17+,
     Go 1.16+) do enforce EMS by default for TLS 1.2 handshakes (per
     RFC 7627 §5.4 negotiation behavior). Worth noting which versions
     actually do; older Java (pre-12) silently negotiated without EMS.

A17. **`04_tls.md` §Q.2 1-RTT diagram** — at the bottom you show
     `[Application Data]` from client *before* server's `[Application
     Data]`. In a TLS 1.3 1-RTT handshake the client can send application
     data immediately after sending its `Finished`, but server-side
     processing of that data must wait for the server to receive and
     validate the client `Finished` (so on the wire it can appear in
     either order). Diagram is clear enough; minor.

A18. **`03_pki.md` §3.6.1 ACME challenge list line 1011** — missing
     `email-reply-00` (RFC 8823 for S/MIME via ACME) and `tls-alpn-01`
     details. Both are operationally relevant.

A19. **`03_pki.md` §3.7.6 Sigstore Fulcio** — Fulcio leaf certs are
     valid for **10 minutes**, not 15. Minor but trivially verifiable
     and the kind of detail that distinguishes a careful handbook.

A20. **`04_tls.md` §J.5 QUIC ALPN** — "you just deploy `h3` in your
     ALPN list". For broader compatibility you also want `h3-29` (the
     final IETF draft codepoint that some old clients still negotiate)
     during a long transition; in 2026 mostly unnecessary, but flag for
     readers running long-tail clients.

---

## Appendix B — Style / consistency nits

- The em-dashes vs en-dashes are inconsistent across both files (`—` mostly
  used for em, but a few en-dashes `–` appear in tables). Pick one for the
  whole handbook.
- Inconsistent capitalisation: "WebPKI" in §H.4 vs "public PKI" elsewhere;
  "PKIX" sometimes, "X.509" othertimes, "X509" (no dot) in code comments —
  align.
- Section numbering: §3 uses dotted decimals, §4 uses letters. Pick one.
- Code-fence languages: §4 uses ```go``` and ```java``` consistently. Good.
  §3 uses ```asn1``` (not a standard pygments tag) and ```bash``` — fine but
  ```asn.1``` is sometimes used by pandoc/Prism — verify your renderer.
- "OCSP" written as `O.C.S.P` once and `OCSP` elsewhere — global search/replace.
- The Cloudflare AOP section (§L.7) capitalises "CF" — first use should be
  spelled out.
- §3 quotes an "Anonymous PKI Architect" at the top; §4 has no epigraph.
  Either give every section one or none; the asymmetry is jarring.
