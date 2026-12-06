# Story Manuscript Style Guide — Book 1 (and the series)

This guide governs the FULL MANUSCRIPT chapters (book1/chNN.html). It sits on top of SERIES-SPEC.md
(NexaSphere names, cast, accuracy rules §8). Where they differ for manuscript chapters, this file wins.

## 1. The promise to the reader

A reader who has never heard the word "cipher" opens Chapter 1. A reader who closes Chapter 14 can review a
pull request full of crypto code, explain why it is wrong, and fix it. Every chapter moves the reader along that
road. Nobody is left behind, and experts are never bored, because every chapter climbs the same four levels:

| Level | Badge | What the reader gets |
|---|---|---|
| 1 Story & intuition | `<span class="level l1">Level 1 · Intuition</span>` | A scene, an everyday analogy, a picture. Zero jargon, or jargon defined the moment it appears. |
| 2 How it works | `<span class="level l2">Level 2 · Mechanics</span>` | The real mechanism with diagrams, small worked examples, first code. |
| 3 Building it right | `<span class="level l3">Level 3 · Engineering</span>` | Production code in Python / Go / Rust, library choices, parameters, pitfalls, tests. |
| 4 Expert corner | `<span class="level l4">Level 4 · Expert</span>` | Edge cases, attacks, standards detail, optional maths (`details.math`), "what reviewers look for". |

Put the badge on the h2/h3 that starts each level. The `.journey` bar at the top of the chapter shows all four:
`<div class="journey"><span class="on">Intuition</span><span class="on">Mechanics</span><span class="on">Engineering</span><span class="on">Expert</span></div>`

## 2. The story

Book 1 is a coming-of-age story set inside NexaSphere (fictional: say so once in Chapter 1).

- **Kabir Sethi** (new character, he/him, stated in text): a bright 23-year-old junior backend developer who joins NexaSphere in Chapter 1.
  He knows Python and a bit of Go, has shipped a college project, and knows nothing about cryptography beyond "HTTPS has a padlock".
  He is the reader's stand-in. He asks the questions a beginner would ask, makes honest mistakes, and grows. By Chapter 14 he leads a crypto code review.
- **Priya Raman**: Principal Security Architect, Kabir's mentor. Warm, dry humour, impatient with hand-waving, loves whiteboards and tea.
- Supporting cast from SERIES-SPEC §4 (Marcus, Lena, Diego, Aiko, Samir, Grace, Tomás, Nadia), use they/them unless the text states otherwise.
  Lena appears as the friendly in-house pentester who demonstrates breaks in the isolated **NexaSphere CryptoRange** lab.
- Each chapter: an incident or a business need opens it (a scene), the team investigates, the reader learns the concept through the problem,
  the team fixes it, and the chapter closes with a short scene that hooks the next chapter.
- Story never replaces substance. Rough ratio: ~20% story/dialogue, ~80% teaching, with story threads woven through the teaching.

### Chapter arcs (authoritative — keep continuity)
1. **Why Developers Get Cryptography Wrong** — Kabir's first week. At 1:40 a.m. a customer reports seeing another customer's order: NexaShop's "encrypted" order-link tokens use AES-ECB with a predictable layout, so swapping blocks works. Priya explains what cryptography is (locks, keys, history from Caesar to AES in a few pages), the security goals (confidentiality, integrity, authenticity, non-repudiation, availability caveat), and her taxonomy of crypto failures (wrong primitive, wrong mode, bad randomness, key mismanagement, missing authentication, hand-rolled protocols, broken validation). Hook: "So what should we have built?" → threat modeling.
2. **Threat Modeling for Cryptographic Decisions & the Data Lifecycle** — Priya and Kabir follow "the life of one parcel order" from checkout to deletion on a giant whiteboard: creation, transmission, processing, storage, sharing, backup, deletion, migration. Assets, trust boundaries, attacker personas (original ones), STRIDE-lite, turning threats into crypto requirements. Hook: the promo-code complaint.
3. **Randomness, Keys and Nonces** — a bargain-hunter student predicts NexaShop promo codes generated with a non-cryptographic PRNG. Dice and lottery analogies; entropy; CSPRNGs (`secrets`, `os.urandom`, Go `crypto/rand`, Rust `getrandom`/`rand::rngs::OsRng`), keys vs nonces vs IVs vs salts, UUIDv4 is not a secret, VM/container entropy notes. Hook: a partner says a webhook price was changed in transit.
4. **Hashing, MACs and Integrity** — a carrier's webhook payload price tampered; fingerprints & tamper-evident seals analogies; avalanche widget (`data-widget="avalanche"`); SHA-2/SHA-3/BLAKE2/BLAKE3, collision history (MD5 Flame 2012, SHAttered 2017), length-extension preview, HMAC, HKDF intro, constant-time comparison. Hook: "Integrity is solved. But the order tokens are still readable."
5. **Symmetric Encryption and AEAD** — rebuilding the order-link tokens from Chapter 1. The ECB penguin story (draw an original SVG of the idea, do not copy the famous image), block vs stream, modes, why CBC needs a MAC, AEAD: AES-GCM and ChaCha20-Poly1305/XChaCha20, nonces (`data-widget="nonce-reuse"`), AAD binding, key sizes. Hook: Tomás needs to talk securely to a new carrier with whom NexaSphere shares no secret.
6. **Key Exchange and Public-Key Encryption** — paint-mixing analogy for Diffie-Hellman (original illustration), X25519, HKDF, HPKE (RFC 9180), RSA-OAEP and why "encrypt the file with RSA" is wrong, hybrid encryption. Hook: a forged "refund approved" message.
7. **Digital Signatures** — wax seal & notary analogies; Ed25519, ECDSA P-256 (nonce danger preview, PS3 2010), RSA-PSS; signing webhooks, documents, release artifacts; signature ≠ encryption. Hook: Lena cracks a copy of the staging password table overnight.
8. **Password Storage and Identity Protection** — authorized CryptoRange demo: unsalted SHA-256 hashes fall to a GPU rig. Salt, pepper, slow memory-hard hashing, Argon2id parameters (RFC 9106, OWASP), bcrypt/scrypt, transparent rehash-on-login migration, MFA, passkeys/WebAuthn. Hook: code review finds `InsecureSkipVerify: true`.
9. **TLS 1.3 and HTTPS for Developers** — postcard vs sealed envelope; the TLS 1.3 handshake told as a story then shown as a sequence diagram; certificates' role; configuring servers/clients correctly in Python/Go/Rust (rustls); HSTS; common mistakes. Hook: Black Friday certificate expiry.
10. **Certificates and PKI Essentials** — NexaEdge outage from an expired certificate; passports & embassies analogy; X.509 fields, chains, path validation, hostname checks, revocation reality (OCSP/CRL, short-lived certs), CT, ACME automation. Hook: a hand-rolled JWT verifier.
11. **Tokens, JOSE/JWT and Secure API Authentication** — festival wristband analogy; JWS/JWE/JWK, `alg:none` and algorithm confusion found in Kabir's own code; pinning algorithms, audience/issuer/expiry checks, key rotation via JWKS, opaque vs self-contained tokens, PASETO mention, RFC 8725. Hook: support staff can see full dates of birth.
12. **Application-Layer and Field-Level Encryption** — protecting specific fields (DOB, phone, card tokens) end to end; envelope encryption introduction (DEK/KEK) with a light NexaKMS preview; blind indexes for search, deterministic encryption trade-offs, tokenization basics, crypto-shredding preview (points to Book 3). Hook: a copy-pasted AES helper from a forum.
13. **Choosing and Using Cryptographic Libraries** — Kabir audits helpers; misuse-resistant APIs; pyca/cryptography, Go crypto/* & x/crypto, RustCrypto / ring / aws-lc-rs, libsodium (C); FIPS 140-3 considerations; a thin provider interface (seed of Book 5 cryptoagility). Hook: Priya asks Kabir to lead the next review.
14. **Testing and Reviewing Cryptographic Code** — Kabir leads a review; known-answer tests, Wycheproof, property tests, fuzzing, negative tests, CI gates, a crypto code-review checklist. Closing scene: Kabir presents to Grace; then Lena walks in announcing an authorized red-team engagement, "Operation Glass Lantern" (hook into Book 2).
- **Appendix A — Algorithm Selection Quick Reference** (decision trees as colourful SVG; "use this / avoid this" tables).
- **Appendix B — The Friendly Mathematics** (clock arithmetic, groups, primes, discrete log, elliptic curves intuition with drawings, GF(2^128) & GHASH intuition) — still story-voiced, Kabir and Priya at a café.
- **Appendix C — Your Lab: Setting Up the NexaSphere Practice Environment** (Python venv, Go, Rust toolchain, Docker CryptoRange-lite, how to run every chapter's labs).

## 3. Writing like a human author (this is graded hard)

Do:
- Write like a seasoned practitioner who has been paged at 2 a.m. and still loves the subject. Opinions are allowed and labelled (`.tag.rec`).
- Vary sentence length a lot. Short punches. Then a longer sentence that carries a real idea to its end without padding.
- Use concrete, specific detail: real file names, a real-looking log line, a timestamp, the smell of cold chai at 2 a.m., an exact parameter.
- Let characters sound different. Priya is precise and wry; Kabir is eager and sometimes wrong; Marcus is blunt; Lena is playful about breaking things.
- Occasionally speak to the reader directly as the author ("I have seen this exact bug in three companies.") — sparingly, maybe 2–4 times per chapter.
- Admit nuance and uncertainty where it exists.
- Explain a term the first time it is used, in plain words, then use it consistently.

Never (reviewers reject on sight):
- Stock AI phrases: "delve", "dive into", "let's dive", "in today's fast-paced/digital world", "it's important to note", "it's worth noting", "in conclusion",
  "navigating the landscape", "realm", "tapestry", "unlock the power", "game-changer", "robust" (as filler), "seamless", "leverage" (as verb filler),
  "embark on a journey", "a testament to", "plays a crucial/pivotal role", "ever-evolving", "whether you're a … or a …", "buckle up", "fear not".
- Every paragraph ending with a neat moral. Every list having exactly three items. Symmetric "not X, but Y" constructions over and over.
- Em-dash overuse (max ~1 per 150 words). Excess bolding. Rhetorical-question openers on every section.
- Recaps that just repeat headings. Hedging every sentence.

## 4. Illustrations — colourful, purposeful, original

Each chapter needs **at least 6 original inline SVG illustrations**, mixing:
- 2+ **story/concept illustrations** (colourful, friendly, cartoon-like but clean: characters as simple shapes, locks, keys, envelopes, paint pots, wax seals, parcels, lockers).
  Use the illustration palette classes from book.css: `i-sun i-coral i-rose i-violet i-sky i-mint i-leaf i-sand i-paper i-ink`, outlines `i-line`, text `i-text` (`sm`, `lg`).
  Wrap in `<figure class="fig art">`.
- 3+ **technical diagrams** (architecture, data-flow, trust boundary, sequence, encryption process, attack path) using the `d-*` classes from SERIES-SPEC §3,
  colour-accented with the `i-*` fills where helpful. At least one per chapter uses `.layer-toggles` (e.g. "show the attacker", "show keys").
- Every figure: `id="fig-N-k"`, `<figcaption><span class="fig-num">Figure N.k</span> Title. Caption.</figcaption>` and a `<p class="fig-discussion">` that teaches from the picture.
- NEVER hardcode hex colours in SVG. Never reproduce famous images (e.g. the Linux penguin ECB photo); draw your own version of an idea.
- Keep text inside shapes (~7px per character at 12px). Use `viewBox`, no fixed width/height.
- Add `data-tip` hover text to key shapes in technical diagrams.
- Chapter opener: `<section class="chapter-opener">` (variants: default sunset, `.sky`, `.leaf` — rotate by chapter) with `ch-label` ("Chapter N"), h1, `.epigraph` (an original line, possibly attributed to a character), `.opener-meta` spans (reading time, levels, labs), and an `svg.opener-art` motif.

## 5. Chapter page anatomy (book1/chNN.html)

Use the page skeleton from SERIES-SPEC §1 with these changes:
- Asset paths are `../assets/book.css` and `../assets/book.js`; nav links are `../index.html`, `../book1.html` … ; add `<a href="index.html" class="active">Book 1 · Manuscript</a>` to the nav.
- `<title>Ch N — Short Title</title>` (keep it short).
- Footer: `© 2026 The Author · Cryptography in Practice · Book 1 manuscript draft v1`.

Order inside `<main>`:
1. `.chapter-opener` · 2. `.journey` · 3. opening `.scene` (with `data-place="NexaSphere HQ, Bengaluru · 01:40"` style label) + `.dialogue`
4. "What you'll be able to do" short list (5–7 outcomes)
5. Body sections as `<h2 id>` with level badges, climbing L1 → L4. Use `.plain` ("In plain words"), `.analogy`, `.mistake` ("Common mistake"), `.expert` ("Expert corner"),
   `.callout.edu` / `.callout.prod`, provenance tags, code tabs (`.tabs` Python / Go / Rust, C where useful), at least one interactive element (quiz, widget, stepper, layer toggle).
6. A **Lab** section `<h2 id="lab">` — LAB-B1-NN with goal, setup, steps (`ul.checklist[data-key="b1-chNN-lab"]`), expected output, stretch goals. Offensive steps only in CryptoRange.
7. A **CADR** (`.cadr`) where the chapter makes an architectural decision (most chapters do; ID `CADR-B1-NN`).
8. `.takeaways` box ("What to remember") — 6–9 bullets, not a heading recap.
9. `<h2 id="check">Check your understanding</h2>` — `.quiz-set` with 5–7 quizzes + `.flashcards` (6+).
10. Closing `.scene` that hooks the next chapter.
11. `<h2 id="sources">Sources and further reading</h2>` — `<ul class="sources">` with real standards/papers (SERIES-SPEC §8) AND the course-material files you drew on (§6), listed as "Author's course notes: <file name>".
12. `.chapter-nav` with prev/next links (`chNN.html`, Appendix files are `appendix-a.html`, `appendix-b.html`, `appendix-c.html`; Chapter 1 prev → `index.html`; Appendix C next → `../book2.html`).

Length: a real chapter. Target 5,500–8,000 words of prose for chapters (≈ 9–13 printed pages), 3,500–6,000 for appendices. HTML file typically 90–160 KB.
Code must be correct for current library versions and HTML-escaped. Mark educational snippets with `.callout.edu`.

## 6. The author's course material (use it)

The author has existing notes in `C:/Vivek/Personal/Serenya/Project/CMS/gocms/content/courseDoc/` and text extracts in
`C:/Vivek/Personal/Serenya/Project/CMS/gocms/content/BookSeries/Cryptography/_authoring/refs/`. Read the files mapped to your chapter (skim large ones with grep/offsets).
Use them for coverage, examples, the author's own emphasis and terminology. Do NOT paste their text — rewrite everything in this book's story voice.
Verify every fact against authoritative standards; if a note conflicts with a standard, the standard wins (mention the discrepancy in your final report).

Paths below are relative to `content/courseDoc/` unless they start with `refs/`.
- Ch1: Learning/06-Cryptography-Engineering/01-cryptography-foundations.md; Cryptography_Engineering_Handbook/01_foundations.md; refs/Cryptography_Unlocked.txt; refs/Developer-centric_cryptography_bible_request.txt
- Ch2: Cryptography_Engineering_Handbook/01_foundations.md; Cryptography_Engineering_Handbook/06_ops_compliance_cases.md; Learning/06-Cryptography-Engineering/15-crypto-operations-incident-response-and-agility.md
- Ch3: Cryptography_Engineering_Handbook/02_algorithms.md; Learning/06-Cryptography-Engineering/01-cryptography-foundations.md; refs/Cryptography_Unlocked.txt
- Ch4: Learning/06-Cryptography-Engineering/04-hashes-macs-and-kdfs.md; Cryptography_Engineering_Handbook/02_algorithms.md
- Ch5: Learning/06-Cryptography-Engineering/03-symmetric-encryption-and-aead.md; Cryptography_Engineering_Handbook/02_algorithms.md
- Ch6: Learning/06-Cryptography-Engineering/05-public-key-and-signatures.md; Learning/07-PKI-and-Certificates/02-cryptography-deep-dive.md
- Ch7: Learning/06-Cryptography-Engineering/05-public-key-and-signatures.md; Cryptography_Engineering_Handbook/02_algorithms.md
- Ch8: Learning/06-Cryptography-Engineering/12-secure-coding-for-crypto-apis.md; Cryptography_Engineering_Handbook/05_platform_and_secdev.md; Learning/08-Identity-OAuth-OIDC/ (skim)
- Ch9: Learning/06-Cryptography-Engineering/06-tls-13-handshake-and-records.md; Cryptography_Engineering_Handbook/04_tls.md; refs/TLS13_Deep_Technical_Guide.txt; Learning/07-PKI-and-Certificates/05-tls-deep-dive.md
- Ch10: Learning/06-Cryptography-Engineering/07-ssl-tls-certificates-and-validation.md; Cryptography_Engineering_Handbook/03_pki.md; Learning/07-PKI-and-Certificates/01-why-pki-exists.md, 03-pki-components.md, 04-certificate-lifecycle.md; Understanding SSL Certificates for Secure Web Connections.md
- Ch11: Learning/06-Cryptography-Engineering/10-web-jwt-and-oauth-crypto.md; Learning/08-Identity-OAuth-OIDC/ (skim)
- Ch12: Learning/06-Cryptography-Engineering/14-key-management-hsm-and-kms.md; Cryptography_Engineering_Handbook/05_platform_and_secdev.md
- Ch13: Learning/06-Cryptography-Engineering/12-secure-coding-for-crypto-apis.md; Learning/06-Cryptography-Engineering/16-fips-and-compliance-for-crypto.md; Cryptography_Engineering_Handbook/05_platform_and_secdev.md
- Ch14: Learning/06-Cryptography-Engineering/19-developer-crypto-checklist.md; Learning/06-Cryptography-Engineering/12-secure-coding-for-crypto-apis.md; Cryptography_Engineering_Handbook/06_ops_compliance_cases.md
- App A: Learning/06-Cryptography-Engineering/19-developer-crypto-checklist.md; Cryptography_Engineering_Handbook/02_algorithms.md
- App B: Learning/07-PKI-and-Certificates/02-cryptography-deep-dive.md; Learning/06-Cryptography-Engineering/01-cryptography-foundations.md
- App C: Learning/06-Cryptography-Engineering/19-developer-crypto-checklist.md (light); no special source needed
- All chapters may also consult the Book 1 blueprint page `BookSeries/Cryptography/book1.html` if it exists (chapter objectives, figures, labs, CADRs) — keep the lab IDs and CADR IDs consistent with it where present.
