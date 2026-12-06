# Cryptography in Practice — Series Authoring Spec (canonical)

This file is the single source of truth for every book page. All five book blueprint pages
MUST follow it so the series reads as one system.

Folder: `content/BookSeries/Cryptography/`
- `index.html` — series home (already written)
- `book1.html` … `book5.html` — one interactive blueprint page per book
- `assets/book.css`, `assets/book.js` — shared design system + behaviours (do NOT edit; read them to learn class names)

## 0. What a book page is (phase 1 = BLUEPRINT)

The author's master prompt says: *"Begin with the complete five-book blueprint. Do not generate full
manuscripts immediately... Obtain approval before proceeding to manuscript development."*

So each `bookN.html` is a **publishable-quality interactive blueprint**, NOT a full manuscript. It must contain
chapter-level detail rich enough that the author can approve it, plus ONE fully drafted sample scenario
walkthrough that demonstrates the manuscript voice and the 9-stage teaching model.

Voice: authoritative senior practitioner; plain, precise English; engineering-first; no hype; no filler.
Mathematics only where needed, with optional `details.math` extensions.

## 1. Required page skeleton (copy exactly, fill content)

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Book N — Short Title</title>   <!-- 2–5 words after "Book N —" -->
<meta name="description" content="one sentence">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">
<link rel="stylesheet" href="assets/book.css">
</head>
<body>
<div class="progress"></div>
<header class="topbar">
  <button class="icon-btn toc-toggle" id="toc-toggle" aria-label="Contents">☰</button>
  <a class="brand" href="index.html">Cryptography <span>in Practice</span></a>
  <nav>
    <a href="index.html">Series</a>
    <a href="book1.html">1 · Modern Developers</a>
    <a href="book2.html">2 · Exploits &amp; Defense</a>
    <a href="book3.html">3 · Enterprise &amp; KMS</a>
    <a href="book4.html">4 · Distributed Systems</a>
    <a href="book5.html">5 · Cryptoagility &amp; PQC</a>
  </nav>
  <button class="icon-btn" id="theme-btn" type="button">☾ Dark</button>
</header>
<div class="layout">
  <aside class="toc"><div class="toc-title">On this page</div><ol id="toc-list"></ol></aside>
  <main>
    ... content ...
    <div class="footer">© 2026 The Author · Cryptography in Practice series · Blueprint v1.0 — pending author approval</div>
  </main>
</div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
<script src="assets/book.js"></script>
</body>
</html>
```
Add `class="active"` to the nav link of the current book.

Every `<h2>` MUST have an `id` (the TOC is auto-built from `main h2[id]` and `main h3[id].toc`).

## 2. Required sections (in this order, each an `<h2 id=...>`)

1. **Hero** (`<section class="hero">`): kicker "Book N of 5", `<h1>` full title, `.subtitle` one-paragraph promise, `.meta` pills (≈150 pages, level, languages, prerequisite books).
2. `id="positioning"` **Unique positioning** — what this book is / is not, who it is for (subset of audience), what the reader can DO after it (6–8 measurable outcomes), how it differs from the other four books.
3. `id="nexasphere"` **NexaSphere at this stage** — evolution narrative for this book (see §4), one large original SVG architecture figure with `.layer-toggles` (layers e.g. components / trust-boundaries / data-flows / keys / attacks), with figure number, caption, and `.fig-discussion`. Introduce the cast members who drive this book.
4. `id="lifecycle"` **Data-lifecycle coverage** — table `.lc-matrix` with the 8 stages (Creation, Transmission, Processing, Storage, Sharing, Backup, Deletion, Migration) × "Depth" (`td.dot.full|part|none`) × "Where covered (chapters)" × "Engineering focus".
5. `id="allocation"` **Page allocation** — `<table class="alloc">` with `<thead><tr><th>Ch</th><th>Title</th><th>Pages</th></tr></thead>` and each row `<td class="pp">N</td>` (JS adds bars + total). Include front matter and back matter/appendices rows. Total must be 145–155.
6. `id="chapters"` **Chapter-by-chapter blueprint** — `.lc-filter` bar (buttons data-lc: all, creation, transmission, processing, storage, sharing, backup, deletion, migration) + an "Expand all" `<button class="icon-btn" data-expand-all="#chapter-list">Expand all</button>`; then `<div id="chapter-list">` with `.part-label` dividers and one `details.chapter` per chapter:
   ```html
   <details class="chapter" data-lc="storage transmission">
     <summary><span class="ch-num">3</span><span class="ch-title">Title<small>one-line hook</small></span><span class="ch-pp">12 pp</span></summary>
     <div class="ch-body">
       <p>Chapter purpose paragraph.</p>
       <h4>Learning objectives</h4><ul>...</ul>
       <h4>Section outline</h4><ol> 3.1 … 3.6 with one-line description each </ol>
       <h4>NexaSphere scenario</h4><p>Named scenario, business requirement, what goes wrong / what must be built.</p>
       <h4>Laboratory</h4><p>Lab ID (e.g. LAB-B1-05), type (Build / Attack / Defend / Audit), languages, environment, success criteria.</p>
       <h4>Figures</h4><ul><li><b>Fig 3.1</b> — type (sequence / DFD / trust boundary / …): purpose</li>…</ul>
       <h4>Code &amp; engineering</h4><p>What code appears, which languages/libraries.</p>
       <h4>CADR</h4><p>CADR-BN-xx title (if any)</p>
       <h4>Standards &amp; references</h4><p>accurate list</p>
       <p><span class="lc storage">Storage</span> … lifecycle chips</p>
       (optional) <details class="math"><summary>Optional math extension</summary>…</details>
     </div>
   </details>
   ```
7. `id="labs"` **Laboratory catalogue** — table: Lab ID, Title, Type, Languages, Environment, Chapter. For Attack labs, state the isolated lab (NexaSphere CryptoRange, see §4) and add one `.callout.danger` "Authorized lab use only" box for the section.
8. `id="figures"` **Figure plan** — table of ALL planned figures: Fig no., Title, Type, Technical purpose. (≈ 3–5 per chapter.)
9. `id="diagrams"` **Signature diagrams (preview)** — 2–3 additional fully drawn original SVG figures from the book (e.g. a sequence diagram, attack-path, key hierarchy). Each with figure number, caption, discussion. At least one uses `.layer-toggles`.
10. `id="cadrs"` **Cryptographic Architecture Decision Records** — list of all CADRs in the book (table), and 2 fully written `.cadr` blocks (Problem, Requirements, Threat model, Options considered, Security trade-offs, Chosen architecture, Implementation approach, Validation criteria; plus Status and Lifecycle stages).
11. `id="sample"` **Sample walkthrough (draft manuscript excerpt)** — a `.tabs.stepper` with 9 tabs: Scenario, Architecture, Threat, Investigation, Exploit (or "Failure mode" for non-offensive books), Root cause, Secure design, Implementation, Validation. Real prose (~1,500–2,500 words total), at least one SVG, code tabs (`.tabs` with Python / Go / Rust, optional C), `.callout.edu` vs `.callout.prod` distinction, provenance tags. Code must be correct, use maintained libraries, and compile in principle.
12. `id="projects"` **Engineering projects & capstone** — 3–5 projects + capstone with deliverables, `ul.checklist[data-key="bN-capstone"]`.
13. `id="check"` **Knowledge check** — `<div class="quiz-set">` with 6–8 `.quiz` (data-answer="a|b|c|d", buttons `.opt` with data-opt, `.explain`) and 8 `.flashcard` (`.front` / `.back`) inside `.flashcards`. One interactive widget if relevant (`data-widget="avalanche" | "nonce-reuse" | "mosca"`).
14. `id="dependencies"` **Cross-book dependencies** — inbound (what this book assumes from earlier books, chapter-to-chapter) and outbound (what later books build on), table.
15. `id="references"` **Standards & references** — accurate, grouped (NIST, IETF RFC, ISO, OWASP, vendor docs, research papers). Only cite things that really exist with correct numbers/titles/years.
16. `id="approval"` **Author approval gate** — `.approval` box: decisions needed from the author (open questions), `ul.checklist[data-key="bN-approval"]`.

## 3. Components & conventions (class names live in assets/book.css)

- Provenance tags (use them throughout): `<span class="tag est">Established practice</span>`, `<span class="tag prop">Proposed architecture</span>`, `<span class="tag exp">Experimental</span>`, `<span class="tag rec">Author recommendation</span>`, `<span class="tag hist">Historical</span>`.
- Callouts: `<div class="callout note|warn|danger|ok|edu|prod|author"><span class="ct">Label</span><p>…</p></div>`.
  - `.edu` label "Educational code — not for production"; `.prod` label "Production guidance".
- Lifecycle chips: `<span class="lc creation|transmission|processing|storage|sharing|backup|deletion|migration">Name</span>`.
- Figures:
  ```html
  <div class="layer-toggles" data-target="svg-b3-arch"><button data-layer="keys">Keys</button><button data-layer="attacks" data-off>Attack paths</button></div>
  <figure class="fig" id="fig-3-1">
    <svg id="svg-b3-arch" viewBox="0 0 960 520" role="img" aria-labelledby="t31"><title id="t31">…</title>
      <defs><marker id="b3a-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="d-arrowhead"/></marker></defs>
      <rect class="d-zone" …/><text class="d-label" …>AWS eu-central-1</text>
      <rect class="d-box" rx="8" …/><text class="d-text" …>orders-svc</text>
      <g class="layer" data-layer="attacks"> <path class="d-attack" …/> </g>
    </svg>
    <figcaption><span class="fig-num">Figure 3.1</span> Title. Caption sentence.</figcaption>
  </figure>
  <p class="fig-discussion">Discussion…</p>
  ```
  SVG classes: `d-box` (+ `hl`, `store`, `key`, `bad`, `good`), `d-zone`, `d-boundary` (trust boundary, red dashed), `d-flow` (+`dash`), `d-attack`, `d-keyflow`, `d-okflow`, `d-text`, `d-small`, `d-label`, `d-attack-text`, `d-key-text`, `d-ok-text`, `d-arrowhead` (+`attack`,`key`,`ok`).
  NEVER hardcode colours in SVG — use the classes so dark mode works. Marker IDs must be unique per page (prefix with `bN`).
  Add `data-tip="…"` to SVG elements for hover explanations. Use `text-anchor="middle"` and keep text inside boxes (≈7px per char at 12px).
  Figure numbering: `Figure <chapter>.<n>` for chapter figures; for the hero NexaSphere figure use `Figure 0.1`.
- Code: `<pre><code class="language-python">…</code></pre>` (also `language-go`, `language-rust`, `language-c`, `language-bash`, `language-yaml`, `language-json`). HTML-escape `<`, `>`, `&` inside code!
- Code tabs: `<div class="tabs"><div class="tab-buttons"><button>Python</button><button>Go</button><button>Rust</button></div><div class="tab-panel"><pre>…</pre></div>…</div>`.
- Stepper: same markup with `class="tabs stepper"`.
- Quiz: `<div class="quiz" data-answer="b"><p class="q">…</p><div class="opts"><button class="opt" data-opt="a">…</button>…</div><p class="explain">…</p></div>`.
- Flashcard: `<div class="flashcard"><div class="front">Term</div><div class="back">Definition</div></div>`.
- Checklist: `<ul class="checklist" data-key="b3-capstone"><li><label><input type="checkbox"> item</label></li></ul>`.
- Tables wider than mobile: wrap in `<div class="table-wrap">`.

## 4. NexaSphere — canonical enterprise (use these names EXACTLY)

**NexaSphere** is a fictional global connected-commerce and smart-logistics enterprise (HQ fictional; operations EU, India, North America).

Products / channels
- **NexaShop** — B2C web storefront + customer wallet (payments, stored cards via tokenization).
- **NexaGo** — iOS/Android customer app (wallet, order tracking, locker pickup, device pairing).
- **NexaPartner Hub** — B2B portal + partner APIs for suppliers, carriers, banks (EDI-style order/shipment exchange, payouts).
- **NexaTrack** — cellular IoT logistics trackers on parcels/pallets (GPS, temperature, tamper).
- **NexaLocker** — smart parcel lockers (embedded Linux, secure element, BLE unlock from NexaGo).

Platform
- **NexaEdge** — API gateway / edge (TLS termination, WAF, OAuth token validation, rate limiting).
- **NexaID** — customer identity (CIAM, OIDC/OAuth 2.x, passkeys); workforce uses a separate corporate IdP federated via SAML/OIDC.
- Microservices (Kubernetes): `identity-svc`, `orders-svc`, `payments-svc`, `ledger-svc`, `catalog-svc`, `notification-svc`, `partner-integration-svc`, `telemetry-ingest`, `device-registry`, `analytics-svc`.
- **NexaStream** — Kafka event backbone.
- Data: PostgreSQL (orders, ledger), Cassandra (telemetry), MongoDB (catalog), S3-compatible object storage (documents, backups), data lake (analytics).
- Infrastructure: AWS (primary, eu-central-1 + ap-south-1), Azure (secondary / DR + some B2B workloads), on-prem **Frankfurt DC** (regulated ledger, HSM cluster, offline root CA).
- Keys & trust: **NexaKMS** (internal key service — abstraction over cloud KMS + on-prem HSM cluster), HashiCorp Vault for secrets, internal PKI rooted at **NexaSphere Root CA G1** (offline), issuing CAs, ACME for internal certs; later **Root CA G2 (PQC-hybrid)** in Book 5.
- Offensive lab: **NexaSphere CryptoRange** — isolated, authorized, containerized lab replicas of vulnerable NexaSphere services used for every attack demonstration.

Cast (use they/them unless stated; keep consistent)
- Priya Raman — Principal Security Architect (series protagonist; writes most CADRs)
- Marcus Ohene — Backend engineering lead (payments/orders)
- Lena Kowalski — AppSec engineer & lead pentester (runs CryptoRange, Book 2 red team)
- Diego Alvarez — Platform/SRE lead (Kubernetes, mesh, multi-cloud)
- Aiko Tanaka — Mobile lead (NexaGo)
- Samir Haddad — IoT firmware lead (NexaTrack, NexaLocker)
- Grace Liu — CISO (governance, risk decisions)
- Tomás Reyes — B2B integration architect (NexaPartner Hub)
- Nadia Petrova — Data platform lead (databases, backups, data lake)

Evolution across the series (NexaSphere timeline)
- **Book 1 — "Year 0 → 1: Building it right"**: fast-growing scale-up; monolith being split; developers make classic crypto mistakes (AES-ECB tokens, SHA-256 passwords, static IVs, hand-rolled JWT verification, disabled cert validation). The book fixes the foundations: AEAD, Argon2id, TLS 1.3, Ed25519 signatures, proper libraries, tests.
- **Book 2 — "Operation Glass Lantern"**: an authorized internal red-team engagement led by Lena against CryptoRange replicas of NexaSphere. Each chapter is one finding: exploit → root cause → defense engineering → detection.
- **Book 3 — "Scaling trust"**: PCI DSS scope, B2B growth, enterprise KMS/HSM, enterprise PKI, envelope encryption, tokenization, BYOK for B2B tenants, governance, key-compromise incident.
- **Book 4 — "The connected fabric"**: service mesh + SPIFFE, Kafka payload protection, multi-cloud workload identity, NexaGo device attestation, NexaTrack/NexaLocker device identity + secure OTA, software supply chain (Sigstore/SLSA).
- **Book 5 — "Project Meridian" (2027–2035)**: enterprise cryptoagility programme: CBOM inventory, crypto provider abstraction, hybrid PQC TLS, PQC PKI (Root CA G2), long-lived data re-encryption, governance as an ongoing capability.

## 5. Teaching model (every scenario)
SCENARIO → ARCHITECTURE → THREAT → INVESTIGATION → EXPLOIT → ROOT CAUSE → SECURE DESIGN → IMPLEMENTATION → VALIDATION.
Scenario analysis checklist: business requirement, system architecture, data flows, trust boundaries, threat model,
cryptographic controls, potential vulnerabilities, safe exploitation (where appropriate), root cause, secure architecture,
implementation, testing & validation, operational considerations.

## 6. Book chapter plans (authoritative titles; writers may refine sub-sections, keep chapter count & order)

### Book 1 — Cryptography for Modern Developers
Part I Foundations: 1 Why Developers Get Cryptography Wrong (NexaSphere intro, crypto failure taxonomy) · 2 Threat Modeling for Cryptographic Decisions & the Data Lifecycle · 3 Randomness, Keys and Nonces
Part II Primitives in Practice: 4 Hashing, MACs and Integrity · 5 Symmetric Encryption and AEAD · 6 Key Exchange and Public-Key Encryption · 7 Digital Signatures · 8 Password Storage and Identity Protection (Argon2id, scrypt, bcrypt, pepper, passkeys/WebAuthn)
Part III Protocols for Applications: 9 TLS 1.3 and HTTPS for Developers · 10 Certificates and PKI Essentials · 11 Tokens, JOSE/JWT and Secure API Authentication · 12 Application-Layer and Field-Level Encryption
Part IV Engineering Discipline: 13 Choosing and Using Cryptographic Libraries (pyca/cryptography, Go crypto/*, RustCrypto / ring / aws-lc-rs, libsodium) · 14 Testing and Reviewing Cryptographic Code (test vectors, Wycheproof, property tests, fuzzing, review checklists)
Appendices: A Algorithm selection quick reference · B Optional mathematics (modular arithmetic, groups, elliptic curves intuition, GHASH) · C Lab setup

### Book 2 — Cryptographic Exploits, Attacks and Defense Engineering
Part I The Offensive Mindset: 1 Attacking Cryptography Responsibly (ethics, rules of engagement, CryptoRange setup, Operation Glass Lantern brief) · 2 Nonce Reuse and Keystream Attacks (CTR/GCM, GCM forbidden attack/authentication key recovery)
Part II Symmetric & Integrity Attacks: 3 Padding Oracles and CBC Malleability (Vaudenay 2002, Lucky Thirteen) · 4 Length Extension and MAC Misuse · 5 Timing and Software Side Channels (non-constant-time comparison, cache timing, remote timing)
Part III Token, Public-Key and Protocol Attacks: 6 JOSE/JWT Attacks (alg:none, RS/HS confusion, kid/jku injection, JWKS spoofing) · 7 RSA Failures (Bleichenbacher 1998 & ROBOT 2017, Bleichenbacher 2006 signature forgery, shared primes / ROCA) · 8 ECDSA and EdDSA Failures (nonce reuse, biased nonces & lattice attacks, invalid-curve, CVE-2022-21449 "psychic signatures") · 9 TLS and PKI Attacks (downgrade, historical BEAST/POODLE/FREAK/Logjam, certificate validation bugs, mis-issuance, CT)
Part IV Systemic Failures: 10 Password and Credential Attacks (offline cracking economics, credential stuffing, hash shucking) · 11 Randomness Failures (Debian OpenSSL 2008, Android SecureRandom 2013, VM snapshot reuse) · 12 Supply-Chain and Implementation Compromise (xz-utils CVE-2024-3094, code-signing key theft, dependency confusion)
Part V Defense Engineering: 13 Detecting and Preventing Crypto Bugs (secure code review, Semgrep/CodeQL rules, CBOM scanning, fuzzing, runtime detection) · 14 Capstone: Operation Glass Lantern Debrief (purple-team report, remediation roadmap)

### Book 3 — Enterprise Cryptography Architecture and Key Management
Part I Architecture: 1 An Enterprise Cryptography Reference Architecture · 2 The Key Lifecycle (NIST SP 800-57) · 3 KMS Architecture and Envelope Encryption · 4 Hardware Security Modules (PKCS#11, FIPS 140-3, KMIP, HA & partitions)
Part II Trust Infrastructure: 5 Enterprise PKI Design (offline root, issuing CAs, policy, CRL/OCSP, ACME automation) · 6 Secrets Management at Scale (Vault, dynamic secrets, workload auth)
Part III Protecting Enterprise Data: 7 Data-at-Rest Architecture (TDE, column/field-level, object storage, tokenization, FPE caveats) · 8 End-to-End Data Lifecycle Protection (backup encryption, recovery keys, crypto-shredding, retention) · 9 B2C Identity and Customer-Data Protection (CIAM, privacy regulation GDPR/India DPDP Act 2023, PCI DSS v4.0) · 10 B2B Integration Security (mTLS partners, signed payloads, JWS/JWE, tenant isolation, BYOK/HYOK)
Part IV Operating at Scale: 11 Multi-Cloud and Hybrid Key Management (external key stores, sovereignty, key residency) · 12 Cryptographic Governance, Policy and Compliance · 13 Operations, Monitoring and Key-Compromise Response · 14 Capstone: NexaSphere Crypto Platform v2

### Book 4 — Cryptography for Distributed Systems and Connected Ecosystems
Part I Trust in Distributed Systems: 1 Trust, Identity and Failure in Distributed Systems · 2 Service-to-Service Authentication (mTLS, SPIFFE/SPIRE) · 3 Service Mesh and Zero-Trust Networking · 4 API Gateways, Token Exchange and Sender-Constrained Tokens (RFC 8693, DPoP RFC 9449, mTLS-bound tokens RFC 8705)
Part II Data in Motion and at Scale: 5 Securing Event-Driven Systems (Kafka TLS/SASL, message signing, payload encryption, schema) · 6 Distributed Datastores and Replication Security (Cassandra/Postgres/Mongo, client-side field-level encryption, searchable encryption trade-offs)
Part III Edge and Endpoint: 7 Mobile Application Cryptography (Keychain/Keystore, Secure Enclave/StrongBox, App Attest/Play Integrity, pinning trade-offs) · 8 End-to-End Encrypted Messaging (Signal protocol: X3DH/PQXDH & Double Ratchet; MLS RFC 9420) · 9 IoT Device Identity and Provisioning (secure element/TPM, EST RFC 7030, Matter, fleet PKI) · 10 Firmware Signing and Secure OTA (secure boot, TUF, Uptane, LMS/XMSS mention)
Part IV Ecosystem: 11 Multi-Cloud Workload Identity Federation · 12 Software Supply-Chain Cryptography (Sigstore, SLSA, in-toto, SBOM) · 13 Observability and Incident Response for Distributed Cryptography · 14 Capstone: The NexaSphere Connected Fabric

### Book 5 — Cryptoagility, Post-Quantum Readiness and Future-Proof Security
Part I Cryptoagility as a Discipline: 1 Lessons from Past Migrations (DES→AES, MD5/SHA-1, TLS 1.0/1.1, RSA-1024) · 2 Cryptographic Asset Inventory and CBOM (CycloneDX CBOM) · 3 Algorithm Dependency Discovery (source, binary, network, certificate, config) · 4 Cryptographic Provider Architecture and Abstraction · 5 Negotiation, Versioning and Ciphertext Format Design
Part II The Quantum Transition: 6 The Quantum Threat for Engineers (Shor, Grover, HNDL, Mosca) · 7 Post-Quantum Standards in Practice (FIPS 203 ML-KEM, FIPS 204 ML-DSA, FIPS 205 SLH-DSA, SP 800-208 LMS/XMSS, FN-DSA in development, HQC selected 2025) · 8 Hybrid Deployments (X25519MLKEM768 in TLS 1.3, hybrid/composite certificates & signatures)
Part III Migration Engineering: 9 Migrating PKI and Certificates · 10 Migration Planning and Roadmaps (NIST IR 8547 draft timelines, CNSA 2.0, EU coordinated roadmap) · 11 Migration Validation, Interoperability and Performance · 12 Long-Lived Data: Re-encryption, Archives and Signatures over Time
Part IV Future-Proof Organisation: 13 Cryptographic Governance as an Operating Capability · 14 Capstone: Project Meridian 2035 and Series Epilogue

## 7. Cross-book dependency spine (keep consistent)
- B1 ch5 AEAD → B2 ch2/3, B3 ch3/7, B4 ch5/6, B5 ch5
- B1 ch3 randomness → B2 ch11
- B1 ch7 signatures → B2 ch8, B4 ch10/12, B5 ch7/9
- B1 ch8 passwords → B2 ch10, B3 ch9
- B1 ch9/10 TLS & PKI → B2 ch9, B3 ch5, B4 ch2/3, B5 ch8/9
- B1 ch11 tokens → B2 ch6, B4 ch4
- B1 ch12 field-level encryption → B3 ch7, B4 ch6
- B1 ch13 library choice / provider → B5 ch4
- B2 ch13 detection → B3 ch13, B4 ch13, B5 ch3
- B3 ch2/3/4 KMS/HSM → B4 ch9/11, B5 ch4/12
- B3 ch5 PKI → B4 ch2/9, B5 ch9
- B3 ch8 lifecycle → B5 ch12
- B4 ch12 supply chain → B5 ch3
CADR numbering: `CADR-B<book>-<nn>` (e.g. CADR-B3-04). Labs: `LAB-B<book>-<nn>`.

## 8. Accuracy rules (non-negotiable)
- Only cite real standards with correct identifiers. Safe facts to use:
  NIST SP 800-38D (GCM), SP 800-90A Rev.1 / 800-90B / 800-90C, SP 800-57 Part 1 Rev.5, SP 800-63B (and -4 revision, final 2025), SP 800-132, SP 800-108, SP 800-56A Rev.3 / 56C, SP 800-131A Rev.2, SP 800-207 (Zero Trust), SP 800-208 (LMS/XMSS), SP 800-227 (KEM recommendations, 2025), FIPS 140-3, FIPS 180-4, FIPS 186-5, FIPS 197, FIPS 198-1, FIPS 202, FIPS 203/204/205 (Aug 2024), NIST IR 8547 (initial public draft Nov 2024: quantum-vulnerable algorithms deprecated after 2030, disallowed after 2035), CNSA 2.0 (NSA, 2022).
  RFC 2104 HMAC, 5869 HKDF, 5280 X.509, 6960 OCSP, 6962/9162 CT, 7030 EST, 7515–7519 JOSE/JWT, 7748 X25519, 8017 PKCS#1 v2.2, 8032 EdDSA, 8439 ChaCha20-Poly1305, 8446 TLS 1.3, 8555 ACME, 8693 Token Exchange, 8705 mTLS OAuth, 8725 JWT BCP, 9106 Argon2, 9180 HPKE, 9420 MLS, 9449 DPoP, 9700 OAuth 2.0 Security BCP (Jan 2025), 8996 deprecating TLS 1.0/1.1, 6238 TOTP, 8471 token binding (avoid recommending).
  OWASP ASVS 4.0.3 / 5.0 (2025), OWASP Cryptographic Storage & Password Storage Cheat Sheets, OWASP MASVS, PCI DSS v4.0 / v4.0.1, ISO/IEC 27001:2022, ETSI TS 103 744 (hybrid key exchange), CycloneDX 1.6 (CBOM), SLSA v1.0, W3C WebAuthn Level 2/3, FIDO2, Matter, TUF, Uptane, SPIFFE.
  Hybrid TLS group `X25519MLKEM768` (IETF draft-ietf-tls-ecdhe-mlkem; deployed by major browsers since 2024).
- Where status is uncertain, say "at time of writing" and hedge (e.g. FN-DSA / FIPS 206 "in development"; IETF drafts).
- Historical incidents: use correct years/CVEs (Heartbleed CVE-2014-0160; Debian OpenSSL CVE-2008-0166; ROBOT 2017; CVE-2022-21449 Java ECDSA; xz CVE-2024-3094; PS3 ECDSA nonce reuse 2010; ROCA CVE-2017-15361; Lucky Thirteen 2013; POODLE 2014; FREAK 2015; Logjam 2015; DROWN 2016; SHAttered 2017 SHA-1 collision; Flame MD5 collision 2012).
- Code: use maintained libs — Python `cryptography` (pyca), `argon2-cffi`; Go `crypto/*`, `golang.org/x/crypto`; Rust `aes-gcm`, `chacha20poly1305`, `ed25519-dalek`, `argon2`, `ring`, `aws-lc-rs`, `rustls`; C `libsodium`. Mark educational code with `.callout.edu`.
- Offensive content: always in CryptoRange / authorized lab framing; describe the mechanism and defensive lesson; no weaponized tooling against third parties.
- Never invent statistics. Never claim a fictional event is real; NexaSphere is fictional and the page should say so once.
