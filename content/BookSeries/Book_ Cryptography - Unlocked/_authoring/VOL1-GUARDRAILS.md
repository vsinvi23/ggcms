# Cryptography: Unlocked — Volume 1 Guardrails (binding for writers and reviewers)

Source of truth: the authors' specification in `../Specification and details/` (Series_Name_Tagline, Why_This_Book_Is_Different,
Chapter_Structure_and_Review_Scorecard, Vol. 1, Vol.1 - What NOT to include, Cover_Design). This file restates it as rules.
If anything here seems to conflict with the specification, the specification wins and you must say so in your report.

## 1. Identity

- Series: **Cryptography: Unlocked** (always the colon form in running text). Tagline: *From First Principles to the Future of Digital Security*.
- Volume 1: **The Foundations** — subtitle *From Secret Codes to Digital Trust*.
- Authors: Vivek Kumar Singh, Mayank Raj Jaiswal, Chanchal Goyal. The book speaks as **"we"** (three authors). Never name an AI.
- Positioning: beginner-friendly, mathematically sound, implementation-oriented, research-driven.
- Primary audience: general readers (laypeople, non-technical professionals, beginners). Secondary: students, developers, professionals.
  Global English-language market: use examples from several countries, not only one.
- Writing approach: storytelling + conceptual + technical. Mathematics intuitive and progressive. Programming: optional Python demonstrations only (no-code-first).
- Target length 270 pages, 15 chapters in 5 parts (Discover, Understand, Explore, Experience, Question & Apply).

## 2. The twelve editorial principles (every chapter)

1. **Explain simply, think deeply (mandatory).** Start with what a 10-year-old can follow, then climb to the professional level appropriate to Volume 1.
2. **Visual-first.** Every complex concept gets a diagram, flow, illustration or visual explanation.
3. **Mathematics without fear.** Intuition → notation → equation → worked example. Never show an equation without explaining every variable and its purpose.
4. **Real-world connections.** UPI, ATM cards, banking, WhatsApp, HTTPS, cloud, IoT, digital identity, from multiple countries.
5. **Learn by doing.** Demonstrations, pseudocode, puzzles, interactive exercises, paper-and-pencil activities; optional Python.
6. **Think like an attacker and defender.** How it works, how it fails, how attackers exploit it, how defenders mitigate.
7. **Industry-grade case studies.** Banking, IAM, PKI, cloud, payments, telecom. **Always mark documented incidents vs hypothetical scenarios.**
8. **Research and innovation corner** where it fits (lighter in Vol. 1).
9. **Standards and references.** Accurate, traceable: RFCs, NIST, ISO, peer-reviewed papers, primary historical sources.
10. **Misconceptions, limitations and lessons.** At least one misconception challenged per chapter.
11. **Progressive knowledge building.** State prerequisites, introduce terminology, reinforce earlier concepts. Use the concept map in section 7.
12. **Chapter-end learning system.** Key takeaways, quick revision, knowledge-check questions, logical-thinking questions, practical exercises or labs, further reading.

The authors' note: not every chapter needs code or a research paper. Do not add artificial content to tick a box.

## 3. The chapter blueprint (exact order) and its markup

Each step is a `<section class="bp bp-NAME" id="NAME">` containing `<div class="bp-head"><span class="bp-step">N</span><h2 id="...">Title</h2></div>`
(the h2 inside carries the id used by the table of contents; keep h2 ids unique). Steps may contain several h3 sub-sections.

| # | Step | Class | Content rules |
|---|---|---|---|
| 1 | **The Hook** | `bp-hook` | A question, story or real situation. Put the opening question in `<p class="big-q">`. Short (300–600 words). |
| 2 | **Explain Like I'm 10** | `bp-eli10` with inner `<div class="eli10"><span class="bt">Explain like I'm 10</span>…</div>` | A relatable analogy (lockers, letters, playground, kitchen, festival). No jargon. Plus one concept illustration. |
| 3 | **Understanding the Concept** | `bp-concept` | Formal explanation, terminology, principles. Define each term at first use (`<dfn>`). The longest step. |
| 4 | **Visual Breakdown** | `bp-visual` | Diagrams, flows, illustrations, worked examples. Most figures live here (others may appear in steps 2–3). |
| 5 | **Mathematical Corner** | `bp-math` with `<div class="mathcorner">` | Only where relevant. Intuition first, then `<div class="eq">`, then `<dl class="vars">` explaining every symbol, then a worked example. If a chapter truly has no maths, include a short honest paragraph ("This chapter needs no equations; here is the one number worth remembering…"). |
| 6 | **Real-World Connection** | `bp-real` with `<div class="realworld">` | Banking, UPI, messaging, cloud, enterprise; several countries. Say which security property cryptography contributes. |
| 7 | **Security Perspective** | `bp-security` with `<div class="secpersp">` | Limitations, threats, mistakes, lessons; attacker and defender view; case studies (`.case.documented` / `.case.hypothetical`). |
| 8 | **Think Like a Cryptographer** | `bp-think` with one or more `<div class="think">` | Pose the problem first; reasoning hints; reveal inside `<details class="reveal"><summary>Reveal our reasoning</summary>…</details>`. |
| 9 | **Practical Corner** | `bp-practical` with `<div class="practical">` | Paper-and-pencil activity first; then an interactive widget if one fits; then optional Python in `<details class="optional-code"><summary>Optional: try it in Python</summary><pre><code class="language-python">…</code></pre></details>` (standard library only, ≤ 25 lines, runs on Python 3.10+). |
| 10 | **Chapter Summary** | `bp-summary` with `<div class="summary">` | Key takeaways (5–8 bullets, not a heading recap), **Quick revision** (5–8 one-line Q→A), terminology `<dl class="terms">`. |
| 11 | **Knowledge Check** | `bp-check` | (a) `.quiz-set` with ≥ 6 MCQs tagged `<span class="tier basic|intermediate|advanced">` (at least 2 per tier); (b) **Logical thinking questions** (2–3); (c) **Chapter-end puzzles and challenges** `<div class="puzzles">` with easy / medium / challenging items (`<span class="diff easy|medium|challenging">`), solutions NOT inline but linked: `<a class="answer-link" href="answers.html#chNN">Hints and solutions</a>`; (d) **Interview and industry questions** `<div class="interview">` with 3–4 `<dl>` items whose answers explain reasoning inside `<details>`; (e) `.flashcards` with 6–8 cards. |
| 12 | **Research and Further Reading** | `bp-reading` | `<div class="research">` (Research and Innovation Corner) when it fits, then `<ul class="sources">` of authoritative references. |

Mandatory features across the volume (from the spec), and where they go:
- **Think Like a Cryptographer** — every chapter (step 8, and you may sprinkle one earlier).
- **Chapter-end puzzles** with easy/medium/challenging and solutions in the separate answer section — every chapter.
- **Real-world case studies** — every relevant chapter, documented vs hypothetical clearly marked.
- **QR codes – Unlock More Knowledge** — at least 2 per chapter: `<div class="qr"><div class="qr-box">QR<br>link to be assigned</div><div><div class="qr-title">Unlock more knowledge</div><p><b>Resource title.</b> What the reader will find (demo, visualisation, extra exercises).</p></div></div>`. Do NOT invent URLs or domains; the authors will assign them.
- **Interview and industry questions** — every chapter (step 11d). Keep them fair for a beginner who has read the chapter.
- **Hands-on labs** — paper first, then optional Python, safe and guided (selected chapters; Ch 15 is all lab).
- **Historical stories and discoveries** — `<div class="history"><span class="bt">From the history books</span>…</div>`; throughout, true and sourced.
- **Research and innovation corner** — selected chapters.

Also on every chapter page, before step 1: `.chapter-opener.unl` (ch-label "Part X · Chapter N", h1, `.part-tag`, `.epigraph` (an original line or a properly attributed real quotation), `.opener-meta` with reading time and page budget), then a `.prereq` strip (Before you start: prerequisites with chapter links · In this chapter you will learn: 4–6 outcomes · New words: 4–8 terms).
End of page: `.chapter-nav` prev/next.

## 4. What NOT to include in Volume 1 (hard rule)

| Topic | Belongs to | Treatment allowed in Vol. 1 |
|---|---|---|
| AES, DES, ChaCha20 | Vol. 2 | Symmetric encryption conceptually. Names may appear once as examples ("modern ciphers such as AES"), no internals, rounds, modes. |
| RSA, ECC, Diffie-Hellman | Vol. 2 | Public/private key intuition only. Paint-mixing style intuition of key agreement is fine; no formulas of RSA/DH/ECC. |
| SHA-256, SHA-3, BLAKE | Vol. 2 | Hashing conceptually; a hash name may appear as an example; no compression functions or internals. |
| Modular arithmetic proofs | Vol. 2 | Clock-based introduction only. |
| HMAC, HKDF | Vol. 2 | Mention only if necessary (e.g. one sentence that keyed hashes exist). |
| Differential cryptanalysis | Vol. 3 | Exclude. |
| Padding oracle attacks | Vol. 3 | Brief foreshadow only (one or two sentences, Ch 13 or 14). |
| PKI architecture, HSM, ACME | Vol. 4 | Certificates conceptually. |
| TLS handshake details | Vol. 4 | High level only (no message names, cipher suites, key schedule). |
| ZKP, MPC, FHE | Vol. 5 | Exclude. |
| PQC and quantum algorithms | Vol. 5 | Small teaser in the closing section only (and at most one sentence elsewhere). |

When you touch a boundary, use a teaser box: `<div class="teaser"><span class="vol-chip v2">Volume 2</span><div>…what the reader will learn there…</div></div>`.
Goal (authors' words): readers must not finish Volume 1 feeling they read a diluted Volume 2. They should feel they understand cryptography and be excited to learn how it actually works.

## 5. Page budget → word budget (enforced)

Approximate trade-book density: about 285 words of prose per allocated page (figures and boxes use the rest).
Count prose words with `<pre>`, `<svg>`, `<script>` stripped. Stay within ±12% of the target.

| Ch | Title | Part | Pages | Target words | Min figures |
|---|---|---|---|---|---|
| 1 | The Secret Behind Every Secret | I Discover | 12 | 3,400 | 4 |
| 2 | From Caesar to Enigma: The History of Secret Codes | I Discover | 14 | 4,000 | 5 |
| 3 | The Language of Secrets: Encryption and Decryption | II Understand | 16 | 4,550 | 5 |
| 4 | The Power of the Key: What Makes a Secret Secure? | II Understand | 16 | 4,550 | 5 |
| 5 | One Key or Two? The Two Worlds of Encryption | II Understand | 18 | 5,100 | 6 |
| 6 | The Unpredictable Secret: Randomness and Entropy | II Understand | 18 | 5,100 | 5 |
| 7 | Numbers, Patterns and the Magic of Mathematics | III Explore | 18 | 5,100 | 6 |
| 8 | Digital Fingerprints: Understanding Hash Functions | III Explore | 16 | 4,550 | 5 |
| 9 | The Digital Signature: Proving Who You Are | III Explore | 18 | 5,100 | 6 |
| 10 | The Three Pillars of Digital Trust | III Explore | 18 | 5,100 | 5 |
| 11 | Invisible Guardians: Cryptography in Everyday Life | IV Experience | 18 | 5,100 | 6 |
| 12 | Behind the Padlock: How the Internet Keeps Secrets | IV Experience | 18 | 5,100 | 6 |
| 13 | When Secrets Are Exposed: How Cryptography Fails | V Question & Apply | 16 | 4,550 | 5 |
| 14 | Cryptography Under the Microscope: Myths, Mistakes and Misconceptions | V Question & Apply | 16 | 4,550 | 4 |
| 15 | Your First Cryptography Lab: Think, Solve and Unlock | V Question & Apply | 14 | 4,000 | 4 |

Front/back matter: Preface and introduction (6 pp ≈ 1,700 words), How to use this book (3 pp ≈ 850), Glossary (5), References (5), Index and closing section (5, includes the PQC teaser).
Answers and hints section is required by the spec but has no page budget in the plan; keep it compact.

## 6. Chapter scope (from the Vol. 1 plan — cover every bullet)

- **Ch 1** Why humans need secrets; what happens when information falls into the wrong hands; privacy, trust, confidentiality; why cryptography matters in modern society. Opening question: *What if everyone could read your private messages?*
- **Ch 2** Ancient secret communication; Caesar cipher; substitution and transposition; the Enigma machine and its significance; evolution from classical to modern cryptography. A journey through people, machines and ideas.
- **Ch 3** Plaintext/ciphertext; encryption/decryption; algorithms and keys; basic workflows; Alice, Bob and Eve. The journey of a message from readable to protected and back.
- **Ch 4** What a key is; why keys matter; key length and key space; keeping keys secret; what happens when keys are compromised. Distinguish algorithm vs key (Kerckhoffs's principle lives here).
- **Ch 5** Symmetric vs asymmetric; secret keys vs public/private keys; how they differ; where each is used; why real systems combine both (hybrid). No AES/RSA/ECC detail.
- **Ch 6** Why unpredictability matters; randomness vs apparent randomness; entropy explained simply; weak vs strong keys; why predictable secrets are dangerous. Conceptual; secure RNG detail is Vol. 2.
- **Ch 7** Why mathematics matters; numbers and patterns; binary; modular arithmetic with clocks; prime numbers; intuition behind mathematical security (easy one way, hard the other). No advanced proofs.
- **Ch 8** What hashing is; fixed-length output; one-way functions; avalanche effect; hashing vs encryption; file integrity and password storage concepts. No algorithm internals.
- **Ch 9** What a digital signature is; signing and verification; public/private key relationship; authenticity and integrity; digital vs electronic signatures. No algorithm mathematics.
- **Ch 10** Confidentiality, integrity, authentication, non-repudiation; how mechanisms support them; why encryption alone is not enough. Keep the CIA triad (whose A is Availability) distinct from authentication and non-repudiation; explain that cryptography supports these objectives in different ways and does not guarantee all of them by itself.
- **Ch 11** WhatsApp and encrypted messaging; UPI and digital payments; ATM and online banking; passwords and authentication; cloud storage; digital identity. Examples from several countries; say which properties cryptography contributes.
- **Ch 12** HTTP vs HTTPS; what happens when you visit a secure website; TLS conceptually; certificates and digital identity; secure client–server communication. PKI/TLS conceptual only.
- **Ch 13** Weak passwords and keys; poor key management; human mistakes; implementation weaknesses; breaking an algorithm vs exploiting its implementation. Carefully sourced; documented vs hypothetical marked.
- **Ch 14** Is encryption unbreakable? Is a longer key always better? Does hashing mean encryption? Is HTTPS enough? Can encrypted data still be compromised? Limitations of cryptography. Correct misconceptions precisely, with the conditions behind each answer.
- **Ch 15** Caesar challenge; substitution puzzles; identify encryption vs hashing; recognise public and private keys; real-world security scenarios; a final knowledge challenge. Guided activities applying the whole book.

## 7. Concept map (who introduces what — do not re-teach, do not use before introduction without a one-line gloss)

| Introduced in | Concepts |
|---|---|
| Ch 1 | secret, privacy, confidentiality (first look), trust, cryptography (definition), "cryptography is everywhere" |
| Ch 2 | code vs cipher, substitution, transposition, Caesar cipher, scytale, frequency analysis (al-Kindi), polyalphabetic cipher (Vigenère/Bellaso), one-time pad (story level), Enigma, rotor, Bletchley Park, cryptanalysis (word), classical vs modern |
| Ch 3 | plaintext, ciphertext, encryption, decryption, algorithm/cipher (formal), key (first look), Alice, Bob, Eve, eavesdropper, workflow |
| Ch 4 | key (in depth), bit (simple definition: a 0-or-1 choice; full binary in Ch 7), key length, key space, brute force, Kerckhoffs's principle, key compromise, key rotation (concept) |
| Ch 5 | symmetric encryption, asymmetric encryption, public key, private key, key distribution problem, key pair, hybrid encryption, session key (concept) |
| Ch 6 | randomness, pseudo-randomness, seed, entropy (in bits), predictable secret, weak key, strong key, random number generator (concept) |
| Ch 7 | binary, byte, XOR (optional light), modular arithmetic (clock), modulus, prime number, factoring, one-way (mathematical intuition), "hard problem" |
| Ch 8 | hash function, hash value/digest, fixed-length output, one-way function, avalanche effect, collision, integrity check, salt (concept), password storage concept |
| Ch 9 | digital signature, signing, verification, authenticity, non-repudiation (first look), electronic signature, certificate (first mention, one line → Ch 12) |
| Ch 10 | security objectives: confidentiality, integrity, availability (CIA triad), authentication, non-repudiation; Mallory (active attacker); "encryption alone is not enough"; message authentication (concept, keyed hash mention only) |
| Ch 11 | end-to-end encryption, PIN, OTP, multi-factor authentication, passkey (concept), tokenization (concept), encryption at rest, digital identity |
| Ch 12 | HTTP, HTTPS, TLS (concept), certificate, certificate authority (CA), chain of trust, padlock icon, Trent (trusted third party) |
| Ch 13 | key management, human error, phishing, implementation weakness, algorithm break vs implementation exploit, side channel (one-line foreshadow), padding oracle (foreshadow) |
| Ch 14 | myth-busting; security assumptions; threat model (simple) |
| Ch 15 | applies everything |

Canonical cast (cryptography's traditional characters): **Alice** and **Bob** (want to communicate), **Eve** (passive eavesdropper), **Mallory** (active attacker who can modify messages, introduced in Ch 10), **Trent** (trusted third party, Ch 12). Hooks may use fresh, diverse, realistic people from many countries (a grandmother in Chennai paying by UPI, a student in Lagos, a nurse in Toronto, a shopkeeper in São Paulo). No recurring corporate case study.

## 8. Accuracy (non-negotiable)

Use only facts you can stand behind. Hedge uncertain numbers ("about", "more than"). Mark every case study: documented (with a traceable source) or hypothetical.
Safe facts you may use (verify wording against sources if you cite more detail):
- Suetonius records Julius Caesar shifting letters by three. Spartan scytale is a **transposition** device (historians debate how it was used — hedge).
- Al-Kindi (9th century) wrote the earliest known description of frequency analysis.
- Polyalphabetic cipher: Alberti (1460s); the "Vigenère" cipher was described by Giovan Battista Bellaso (1553) and later misattributed to Blaise de Vigenère; Friedrich Kasiski published a general attack in 1863 (Charles Babbage had broken it earlier but did not publish).
- Mary, Queen of Scots: Babington plot ciphers broken by Thomas Phelippes (1586).
- Zimmermann telegram decrypted by British Room 40 (1917).
- Vernam (1917–1919) and Mauborgne: one-time pad; Venona project exploited Soviet pad reuse.
- Enigma: Arthur Scherbius patented it (1918). Polish Cipher Bureau mathematicians Marian Rejewski, Jerzy Różycki and Henryk Zygalski broke early Enigma (from 1932) and shared their work with Britain and France in July 1939. At Bletchley Park, Alan Turing and Gordon Welchman designed the bombe. Enigma never encrypted a letter to itself — an exploitable weakness. Operator habits ("cribs") helped.
- Navajo Code Talkers (WWII) used a code, not a cipher.
- Claude Shannon, "Communication Theory of Secrecy Systems" (1949). Kerckhoffs, "La cryptographie militaire" (1883).
- Diffie & Hellman, "New Directions in Cryptography" (1976). Rivest, Shamir, Adleman (1977). At GCHQ, Ellis, Cocks and Williamson had found related ideas earlier; this was declassified in 1997.
- DES standardised 1977; EFF's "Deep Crack" found a DES key in 56 hours (1998) — documented brute force.
- Netscape's early SSL random-number seeding was shown predictable by Ian Goldberg and David Wagner (1996).
- Debian OpenSSL weak keys, CVE-2008-0166 (2008). Heartbleed, CVE-2014-0160 (2014). DigiNotar CA compromise (2011). ROCA, CVE-2017-15361 (2017), affected many smart cards incl. Estonian ID cards. Sony PS3 signing-key recovery from a repeated random value (presented 2010).
- LinkedIn 2012: millions of unsalted SHA-1 password hashes leaked (scale later grew). Adobe 2013: passwords were encrypted (3DES, ECB mode) instead of hashed; password hints were stored in clear. Hedge exact counts.
- WhatsApp completed end-to-end encryption by default in 2016 using the Signal Protocol (WhatsApp Encryption Overview whitepaper).
- UPI launched in 2016, operated by NPCI (India). Be conceptual and careful: device binding, UPI PIN, encrypted and authenticated messages between app, bank and NPCI. Do not invent internal protocol details.
- EMV chip cards produce a one-time cryptogram per transaction (EMVCo). Card tokenization in mobile wallets (Apple Pay / Google Pay) replaces the card number with a token.
- Pix (Brazil, launched 2020 by Banco Central do Brasil). Estonia's national ID card with digital signatures (since 2002).
- Legal: EU eIDAS Regulation (EU) No 910/2014; US ESIGN Act (2000); India Information Technology Act, 2000 (digital signatures, Controller of Certifying Authorities).
- Let's Encrypt began issuing free certificates in 2015–2016. Most web page loads in major browsers now use HTTPS (Google Transparency Report) — do not state a precise percentage.
- TLS 1.3 is RFC 8446 (2018). NIST published the first post-quantum standards FIPS 203, 204, 205 in August 2024 (closing teaser only).
- Standards to cite where useful: NIST SP 800-63B (passwords/authenticators), NIST SP 800-90A/B (randomness, cite only), FIPS 180-4 (SHA family, cite only), RFC 4086 (randomness requirements), RFC 8446, NIST SP 800-57 Part 1 (key management, cite only), ISO/IEC 27001 (only if relevant), OWASP Password Storage Cheat Sheet.
Never invent statistics, quotes, people or incidents. Quotations must be real and attributed, or clearly the authors' own words.

## 9. Voice — must read as written by human authors

Do: warm, curious, precise; vary sentence length; concrete detail (a time, a place, an object); light humour; contractions are fine; speak to the reader ("you"); the authors speak as "we" occasionally; admit nuance.
Never: "delve", "dive into", "let's dive", "in today's digital world/age", "fast-paced", "it's important to note", "it's worth noting", "in conclusion", "navigate the landscape", "realm", "tapestry", "unlock the power", "game-changer", "robust" (filler), "seamless", "leverage", "embark", "journey" more than once per chapter, "a testament to", "plays a crucial/pivotal role", "ever-evolving", "whether you're a … or a …", "buckle up", "fear not", "imagine a world". No more than ~1 em dash per 150 words. Don't end every paragraph with a moral. Don't make every list exactly three items. No rhetorical question to open every section.
Note: "Unlock"/"Unlocked" is the series brand; using it in feature names (Unlock More Knowledge) is fine, but don't overuse it in prose.

## 10. Visuals

- At least the minimum figures in section 5, all original inline SVG. Mix friendly, colourful concept illustrations (classes `i-sun i-coral i-rose i-violet i-sky i-mint i-leaf i-sand i-paper i-ink`, `i-line`, `i-text sm|lg`; wrap in `<figure class="fig art">`) and clean technical diagrams (`d-box d-zone d-boundary d-flow d-attack d-keyflow d-okflow d-text d-small d-label` and arrowheads `d-arrowhead [attack|key|ok]`).
- Never hardcode hex colours in SVG. `viewBox` only. Text must fit inside shapes (~7 px per character at 12 px). Marker ids unique on the page (prefix `cNN-`).
- Every figure: `id="fig-N-k"`, `<figcaption><span class="fig-num">Figure N.k</span> Title. Caption.</figcaption>`, then `<p class="fig-discussion">` that teaches from the picture.
- At least one diagram per chapter uses `.layer-toggles` (e.g. "show Eve", "show the key") where it helps understanding.
- Alice, Bob, Eve icons: simple shapes; Alice `i-sky`, Bob `i-leaf`, Eve `i-rose`, Mallory `i-coral`, Trent `i-violet`. Keys `i-sun`. Locks `i-ink` outline.

## 11. Widgets available (assets/widgets.js and assets/book.js)

`<div data-widget="caesar" data-text="..." data-shift="3"></div>` · `frequency` · `keyspace` (data-bits) · `clock` · `binary` (data-text) · `entropy` ·
`sorter` (data-title, data-cats JSON array, data-items JSON array of [text, category, explanation]; escape quotes properly with &quot; or use single-quoted attributes) · `xor-bits` · `avalanche` (needs Web Crypto; fine) · `mosca` (closing teaser only).
Quizzes: `<div class="quiz" data-answer="b"><p class="q"><span class="tier basic">Basic</span>…</p><div class="opts"><button class="opt" data-opt="a">…</button>…</div><p class="explain">…</p></div>` inside `<div class="quiz-set">`. Vary the correct letter; keep options of similar length.
Flashcards: `<div class="flashcard"><div class="front"><span>Term</span></div><div class="back"><span>Definition</span></div></div>` inside `<div class="flashcards">`.
Checklists: `<ul class="checklist" data-key="v1-chNN-x"><li><label><input type="checkbox"> <span>Item</span></label></li></ul>`.
Tabs: `<div class="tabs"><div class="tab-buttons"><button>…</button></div><div class="tab-panel">…</div></div>`.

## 12. Page skeleton (book1/chNN.html)

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ch N — Short Title</title>
<meta name="description" content="one sentence">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">
<link rel="stylesheet" href="assets/book.css">
<link rel="stylesheet" href="assets/unlocked.css">
</head>
<body>
<div class="progress"></div>
<header class="topbar">
  <button class="icon-btn toc-toggle" id="toc-toggle" aria-label="Contents">☰</button>
  <a class="brand" href="index.html">Cryptography: <span>Unlocked</span></a>
  <nav>
    <a href="index.html">Contents</a>
    <a href="preface.html">Preface</a>
    <a href="glossary.html">Glossary</a>
    <a href="answers.html">Answers</a>
    <a href="references.html">References</a>
  </nav>
  <button class="icon-btn" id="theme-btn" type="button">☾ Dark</button>
</header>
<div class="layout">
  <aside class="toc"><div class="toc-title">In this chapter</div><ol id="toc-list"></ol></aside>
  <main>
    … chapter …
    <nav class="chapter-nav"><a class="prev" href="…"><small>Previous</small>…</a><a class="next" href="…"><small>Next</small>…</a></nav>
    <div class="footer">© 2026 Vivek Kumar Singh, Mayank Raj Jaiswal, Chanchal Goyal · Cryptography: Unlocked · Volume 1: The Foundations · Manuscript draft v1</div>
  </main>
</div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
<script src="assets/book.js"></script>
<script src="assets/widgets.js"></script>
</body>
</html>
```
Prev/next: Ch 1 prev → `how-to-use.html`; Ch 15 next → `glossary.html`; otherwise `chNN.html`.
HTML-escape `<`, `>`, `&` inside code. Every `h2` must have a unique id.

## 13. Side outputs every chapter writer must produce

- `book1/_parts/answers-chNN.html`: an HTML fragment (no `<html>`/`<body>`) starting with `<section id="chNN"><h2>Chapter N · Title</h2>` containing hints and full solutions for every chapter-end puzzle (easy/medium/challenging), short answers to the logical-thinking questions, and the reasoning for each Think Like a Cryptographer challenge if not already revealed in the chapter. Close with `</section>`.
- Structured return: glossary terms introduced in the chapter (term + one-sentence plain-English definition) and references cited.

## 14. Review scorecard (the authors' own; reviewers must use exactly these weights)

| Editorial parameter | Weight |
|---|---|
| Simplicity and conceptual clarity | 10 |
| Technical and mathematical correctness | 15 |
| Visual explanations | 10 |
| Real-world relevance | 10 |
| Progressive learning | 10 |
| Security perspective | 10 |
| Practical exercises | 10 |
| Industry case studies | 5 |
| Research and references | 5 |
| Misconceptions and limitations | 5 |
| Chapter-end learning system | 10 |
| **Total** | **100** |

Bands: 90–100 Excellent, ready for final editorial review (PASS) · 80–89 Good, minor improvements · 70–79 Significant revisions · below 70 Rewrite.
Hard gates in addition to the score (any failure forces "revise"): a factual error; Vol. 1 exclusion breached; documented/hypothetical not marked; blueprint step missing or out of order; word count outside ±12%; AI-voice violations from section 9; broken markup.
Mark criteria appropriately for the intended audience: do not penalise a chapter for lacking code or papers when they would be artificial.
