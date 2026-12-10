# Cryptography: Unlocked, Volume 2 Guardrails (binding for writers and reviewers)

Status: framework draft v0. Derived from the series specification and from `_authoring/VOL1-GUARDRAILS.md`. Where this file conflicts with the specification, the specification wins, and the writer must say so in the hand-back report.

Primary sources (in `../../Specification and details/`): `Vol. 2.html` (the Volume 2 row of the spreadsheet), `Chapter_Structure_and_Review_Scorecard.html`, `Why_This_Book_Is_Different.html`, `Vol.1 - What NOT to include.html` (exclusion table), `Vol. 1.html`, `Vol. 3.html`, `Vol. 4.html`, `Vol. 5.html` (boundaries), `Series_Name_Tagline.html`, `Cover_Design.html`.

Open decisions are listed in section 15 and in `../README.md`. Do not resolve them silently.

---

## 1. Identity

- Series: **Cryptography: Unlocked** (colon form in running text). Tagline: *From First Principles to the Future of Digital Security*.
- Volume 2: **The Engineering**. Subtitle: *Mathematics, Algorithms and Implementation*.
- Level tag (spec, cell G5): **Developer**. Volume 1 is "General readers"; Volume 3 "Security specialist"; Volume 4 "Architect"; Volume 5 "Advanced / Research".
- Audience (spec, cell C6): *Software developers, computer science students, engineers and technical professionals.*
- Length: **350 to 400 pages** (spec). Chapters: **18** (spec, cell F5). Parts: **6 (proposed, not in the spec)**.
- Positioning: the series positioning (beginner-friendly, mathematically sound, implementation-oriented, research-driven) with the implementation emphasis at its strongest. The spec's principle "the complexity of implementation should increase with each volume" applies: Volume 2 is the first volume where code is the main way to learn.
- Authors: the series authors are Vivek Kumar Singh, Mayank Raj Jaiswal and Chanchal Goyal (series specification). **The Volume 2 author list is not in the spec. Do not print one until confirmed.**
- Voice: "we" for the three authors, speaking to "you". Never name an AI as author or contributor.
- Market: global English-language. Use examples from several countries, not one.

## 2. Interpretation rules (how the spec was read)

| Spec fact | How this framework reads it | Status |
|---|---|---|
| "18 chapters" (cell F5) but only 13 topic rows (D7:D19) | Each row is a **theme**. Five themes are split into two chapters each: T5 (AES, DES, ChaCha20), T6 (RSA, DH, ECC), T7 (SHA-2, SHA-3, BLAKE), T8 (HMAC, HKDF), T13 (key storage, rotation). Total 13 + 5 = 18. Volumes 3 to 5 follow the same pattern (themes fewer than chapters). | Decision. Confirm with the authors. |
| No parts given | Six parts proposed (section 5). | Proposal |
| No per-chapter page targets | Pages split from the 350 to 400 total (section 5). | Framework estimate |
| BLAKE with no variant | Teach **BLAKE2** (RFC 7693) as the main BLAKE; mention BLAKE3 as a separate design. | Default |
| AES row does not list modes or padding | Modes of operation and padding **mechanics** are in scope (ch5, ch6). Padding **attacks** are Volume 3. | Decision |
| Level tag "Developer" sits in G5, outside the header row | Read as the level tag. | Interpretation |
| Two images embedded in the sheet (`image_1236175998_0.jpg`, `_1.jpg`) | Not present in `Specification and details/resources/`. Only Volume 1 images are there. Their content is unknown. | Gap |
| No Volume 2 cover | No cover is copied. `assets/COVER-NOTE.txt` holds the placeholder. | Gap |

## 3. The twelve editorial principles (every chapter, every volume)

Unchanged from Volume 1 section 2. Volume 2 emphasis in brackets.

1. **Explain simply, think deeply (mandatory).** Start at a ten-year-old's level, then climb to developer depth. [The climb is steeper than Volume 1: the reader is building software.]
2. **Visual-first.** [Algorithm chapters need structure figures: the AES round, the Merkle–Damgård chain, the sponge, the nested HMAC, the key lifecycle.]
3. **Mathematics without fear.** Intuition, notation, equation, variables, worked example. [Every math chapter has at least one worked example with real numbers, computed with Python and recomputed before publication.]
4. **Real-world connections.** [TLS, UPI, WhatsApp, banking, cloud, IoT, payment tokens; several countries.]
5. **Learn by doing.** [Code is central. Python 3.10+ standard library; Java on the JDK where the chapter calls for it; every listing has a known-answer check.]
6. **Think like an attacker and defender.** [Failure modes are in every chapter. The deep attack material belongs to Volume 3 (section 4).]
7. **Industry-grade case studies.** Documented incidents and hypothetical scenarios are always labelled.
8. **Research corner** where it fits. [Algorithm chapters often do: SHA-3 competition, Keccak design, EdDSA.]
9. **Standards and references.** FIPS, NIST SP, RFC, primary papers, library documentation. Cited only after checking the primary text.
10. **Misconceptions and limits.** At least one per chapter. [Examples: a hash is not a MAC; ECB is a mode, not security; `random` is not for keys; a correct algorithm can still be misused.]
11. **Progressive knowledge building.** Prerequisite chains are in `VOL2-SPEC-MAP.md`.
12. **Chapter-end learning system.** Takeaways, quick revision, knowledge check, logical thinking, practical exercises or labs, further reading.

Authors' note (spec): not every chapter needs a code listing or a research paper. Do not add artificial content to tick a box. Volume 2 is code-heavy by design, so code is the default where it is natural. `VOL2-SPEC-MAP.md` marks where code is expected, optional or not expected.

## 4. Scope

### 4.1 In scope (spec rows 7 to 19)

Mathematical foundations (number theory, modular arithmetic, primes, GCD, Euler's theorem, XOR, bitwise operations, finite fields); randomness, entropy and secure random number generation; AES, DES and ChaCha20 at implementation depth; RSA, Diffie-Hellman and ECC; SHA-2, SHA-3 and BLAKE; HMAC, HKDF and key derivation; digital signatures (RSA-PSS, ECDSA, EdDSA); cryptographic APIs and libraries; OpenSSL and the Java Cryptography Architecture; Python and Java implementation exercises; secure key storage, rotation and lifecycle.

### 4.2 Recap rule: what Volume 2 may assume from Volume 1

- Volume 2 may **recall** Volume 1 ideas in one short paragraph per chapter, or in the "Before you start" strip. Name the source as plain text: "Volume 1, Chapter 7". Do not link into `book1/` (the books may be published separately).
- Volume 2 must **not** re-teach a Volume 1 chapter. If a recap grows beyond one paragraph, the chapter fails the hard gate in section 14.
- Volume 1 deferred these to Volume 2 (Vol 1 "What NOT to include"): AES, DES and ChaCha20; RSA, ECC and Diffie-Hellman; SHA-256, SHA-3 and BLAKE; modular arithmetic proofs; HMAC and HKDF. Volume 2 owns them fully.

### 4.3 Out of scope: belongs to Volumes 3, 4 and 5

Volume 2 may touch these only at a **boundary**: one or two sentences, or a teaser box (section 12). It does not teach them.

| Topic | Belongs to | Treatment in Volume 2 |
|---|---|---|
| Cryptanalysis: differential and linear cryptanalysis; brute-force search methods beyond key-length arithmetic | Vol 3 | Exclude. Key-length arithmetic (2^n) is fine. |
| Side channels: timing and cache attacks | Vol 3 | Boundary. Constant-time comparison is an implementation note, not side-channel theory. |
| Padding oracle attacks | Vol 3 | Explain padding **mechanics** only. Teaser for the attack. |
| Length-extension and other MAC attacks in depth | Vol 3 | Name the reason HMAC is nested. No attack walkthrough. |
| Weak randomness and key-management failures as attacks | Vol 3 | Secure design in Vol 2; failures as a teaser. |
| Implementation vulnerabilities, testing, auditing, verification | Vol 3 | Boundary. Test vectors are in Vol 2; auditing is not. |
| TLS 1.2 and 1.3 handshakes and key schedule | Vol 4 | High level only. No message names, no key schedule. |
| PKI, X.509, certificate lifecycle, ACME | Vol 4 | Certificates conceptually. Signatures in Vol 2 sign bytes, not certificates. |
| HSM architecture, PKCS #11, cloud KMS | Vol 4 | Teaser. Local key storage is Vol 2. |
| OAuth, OIDC, secure microservice architecture | Vol 4 | Exclude. |
| Zero-knowledge proofs, zk-SNARKs, zk-STARKs, MPC, FHE | Vol 5 | Exclude. |
| Pairing-based cryptography; advanced elliptic-curve theory | Vol 5 | Exclude. ECC in Vol 2 is practical: points, ECDH, ECDSA, Ed25519. |
| Post-quantum algorithms (ML-KEM, ML-DSA, SLH-DSA), quantum algorithms | Vol 5 | At most one sentence per chapter, and a teaser box where the boundary matters. |
| Crypto-agility and migration planning | Vol 5 | Teaser (ch18). |

Rule: a teaser box looks like this. The text is the author's, and it states what the reader will learn in the other volume.

```html
<div class="teaser"><span class="vol-chip v3">Volume 3</span><div>…what the reader will learn there…</div></div>
```

Goal (authors' words): a reader who finishes Volume 2 should feel they can build and test cryptographic code. They should not feel they have read a diluted Volume 3, 4 or 5.

## 5. Chapter plan and word budgets

### 5.1 Page budget to word budget

Volume 1 density: about **285 words of prose per allocated page** (figures and boxes take the rest). Count prose words with `<pre>`, `<svg>` and `<script>` removed. Code listings are not counted. Quiz, flashcard, puzzle and interview text **is** counted. Tolerance: **±12%** of the target.

The spec gives only the total (350 to 400 pages). The per-chapter pages below are a framework estimate, weighted toward the heavier mathematical chapters. Total chapter pages: 350; with front and back matter (section 5.3): about 374.

| Ch | Working title | Part | Spec row (col D) | Pages | Target prose words | Min figures | Reading time (est.) |
|---|---|---|---|---|---|---|---|
| 1 | Number Theory and Modular Arithmetic | I | 7 | 18 | 5,130 | 5 | about 29 min |
| 2 | Primes, GCD and Euler's Theorem | I | 8 | 22 | 6,270 | 6 | about 35 min |
| 3 | Randomness, Entropy and Secure Random Numbers | I | 9 | 20 | 5,700 | 5 | about 32 min |
| 4 | XOR, Bitwise Operations and Finite Fields | I | 10 | 20 | 5,700 | 5 | about 32 min |
| 5 | Block Ciphers: DES and AES | II | 11 | 22 | 6,270 | 6 | about 35 min |
| 6 | ChaCha20 and Stream Ciphers | II | 11 | 16 | 4,560 | 4 | about 26 min |
| 7 | RSA and Diffie-Hellman | III | 12 | 24 | 6,840 | 6 | about 38 min |
| 8 | Elliptic-Curve Cryptography | III | 12 | 20 | 5,700 | 5 | about 32 min |
| 9 | SHA-2 in Depth | IV | 13 | 18 | 5,130 | 5 | about 29 min |
| 10 | SHA-3, BLAKE and the Sponge | IV | 13 | 18 | 5,130 | 5 | about 29 min |
| 11 | HMAC: Keyed Hashing for Message Authentication | IV | 14 | 18 | 5,130 | 5 | about 29 min |
| 12 | HKDF and Key Derivation | IV | 14 | 16 | 4,560 | 4 | about 26 min |
| 13 | Digital Signatures: RSA, ECDSA and EdDSA | V | 15 | 24 | 6,840 | 6 | about 38 min |
| 14 | Cryptographic APIs and Libraries | V | 16 | 18 | 5,130 | 5 | about 29 min |
| 15 | OpenSSL and the Java Cryptography Architecture | V | 17 | 20 | 5,700 | 5 | about 32 min |
| 16 | Implementation Exercises in Python and Java | V | 18 | 22 | 6,270 | 6 | about 35 min |
| 17 | Secure Key Storage | VI | 19 | 18 | 5,130 | 5 | about 29 min |
| 18 | Key Rotation and the Key Lifecycle | VI | 19 | 16 | 4,560 | 4 | about 26 min |
| | **Total** | | | **350** | **99,750** | | |

Figures minimum: 4 for chapters of 16 pages, 5 for 18 to 20 pages, 6 for 22 to 24 pages. Each figure follows the Volume 1 markup (section 10).

### 5.2 Parts (proposed)

- **Part I, Mathematical Foundations** (ch1 to 4): wrap-around arithmetic, primes, randomness, bit-level operations.
- **Part II, Symmetric Encryption** (ch5 to 6): block ciphers and stream ciphers.
- **Part III, Public-Key Cryptography** (ch7 to 8): RSA, Diffie-Hellman, elliptic curves.
- **Part IV, Hashing and Key Derivation** (ch9 to 12): SHA-2, SHA-3 and BLAKE, HMAC, HKDF.
- **Part V, Signatures, Libraries and Implementation** (ch13 to 16): signatures, APIs, OpenSSL and JCA, exercises.
- **Part VI, Keys in Practice** (ch17 to 18): storage, rotation, lifecycle.

### 5.3 Front and back matter

| Item | Pages | Target words | Notes |
|---|---|---|---|
| Preface and introduction | 6 | 1,710 | Audience, promise, what is left to Vols 3 to 5, volume map |
| How to use this book | 3 | 855 | Twelve steps, boxes, code and labs, reading paths, cast |
| Glossary and key terminology | 5 | not budgeted | Terms from all chapters |
| References and further reading | 5 | not budgeted | Verified sources only |
| Answers, hints and solutions | compact | not budgeted | Not in the spec's page target; see open decision 9 |
| Index and closing section | 5 | not budgeted | Index; "what comes next" |

Front matter 9 pages; back matter 15 pages (with answers compact). The total is about 374 pages, inside the spec's 350 to 400 range.

### 5.4 Section budgets within a chapter

Share of the chapter's prose target. Round to the nearest 10 words.

| Step | Section | Share | Ch1 example (5,130 words) |
|---|---|---|---|
| 1 | The Hook (300 to 450 words; minimum 300) | 6% | 310 |
| 2 | Explain Like I'm 10 | 4% | 210 |
| 3 | Understanding the Concept (longest) | 23% | 1,180 |
| 4 | Visual Breakdown (prose around figures) | 10% | 510 |
| 5 | Mathematical Corner | 14% | 720 |
| 6 | Real-World Connection | 7% | 360 |
| 7 | Security Perspective | 10% | 510 |
| 8 | Think Like a Cryptographer | 5% | 260 |
| 9 | Practical Corner (text; code not counted) | 8% | 410 |
| 10 | Chapter Summary | 5% | 260 |
| 11 | Knowledge Check (quiz, logical, puzzles, interview, flashcards) | 6% | 310 |
| 12 | Research and Further Reading | 2% | 100 |

Each placeholder in `book2/chNN.html` carries its own section budget in the TODO comment.

## 6. The twelve-step blueprint (exact order, exact markup)

Each step is `<section class="bp bp-NAME" id="NAME">` containing `<div class="bp-head"><span class="bp-step">N</span><h2 id="…">Title</h2></div>`. Keep h2 ids unique on the page. Steps may hold several h3 sub-sections. The markup matches Volume 1 section 3.

| # | Step | Class | Rule |
|---|---|---|---|
| 1 | The Hook | `bp-hook` | A question, story or real situation. Opening question in `<p class="big-q">`. 300 to 450 words. |
| 2 | Explain Like I'm 10 | `bp-eli10` with `div.eli10` | One relatable analogy, no jargon, one concept illustration. |
| 3 | Understanding the Concept | `bp-concept` | Formal explanation. Define each term at first use (`<dfn>`). Longest step. |
| 4 | Visual Breakdown | `bp-visual` | Diagrams, flows, worked examples. Min figures per chapter. Includes one QR box. |
| 5 | Mathematical Corner | `bp-math` with `div.mathcorner` | Intuition, then `div.eq`, then `dl.vars` (every symbol), then a worked example with real numbers. If no maths is needed, an honest short paragraph says so. |
| 6 | Real-World Connection | `bp-real` with `div.realworld` | Several countries and sectors. Name the security property cryptography contributes. |
| 7 | Security Perspective | `bp-security` with `div.secpersp` | Failure modes, attacker and defender views, cases (`.case.documented` or `.case.hypothetical`), boundary teasers. |
| 8 | Think Like a Cryptographer | `bp-think` with `div.think` | Problem first. Reasoning inside `<details class="reveal">`. |
| 9 | Practical Corner | `bp-practical` with `div.practical` | Paper and pencil first. Optional Python in `<details class="optional-code">` (Python 3.10+, standard library, **up to 40 lines**). Optional Java in a second `details` where the chapter calls for it. One QR box. |
| 10 | Chapter Summary | `bp-summary` with `div.summary` | 5 to 8 takeaways, 5 to 8 quick-revision Q and A, `dl.terms`. |
| 11 | Knowledge Check | `bp-check` | (a) `.quiz-set`, at least 6 MCQs with `span.tier` (at least 2 per tier); (b) two or three logical-thinking questions; (c) `.puzzles` at easy, medium and challenging (`span.diff`), solutions linked with `a.answer-link` to `answers.html#chNN`, not inline; (d) `.interview` with 3 or 4 items, reasoning in `details`; (e) `.flashcards` with 6 to 8 cards. |
| 12 | Research and Further Reading | `bp-reading` | `div.research` when it fits, then `ul.sources` of verified references. |

Before step 1, every chapter has `header.chapter-opener.unl` (label, h1, `span.part-tag`, epigraph, `.opener-meta` with reading time and pages) and a `div.prereq` strip (Before you start, with Volume 2 chapter links and plain-text Volume 1 references; In this chapter you will learn, 4 to 6 outcomes; New words, 4 to 8 terms). The chapter ends with `nav.chapter-nav` and the footer (section 11).

Volume 2 code rules (Volume 1 allowed 25 lines; Volume 2 raises it):
- Python 3.10+ with the standard library. A third-party package (for example `cryptography`) is allowed only when the chapter names it, shows how to install it, and reports the version tested.
- Java on the JDK standard library. No external Java dependencies unless named.
- Every listing runs. Python listings are run with `python -I`. Java listings are compiled and run. Outputs are compared with published known-answer vectors (RFC, NIST), never only with the listing's own output.
- Listings that show an insecure pattern (ECB, a static nonce, `random` for keys, MD5 for passwords) are labelled as the failure example, with the corrected version next to them.
- No working exploit code against any real system. Attack demos work on toy parameters and say so.

## 7. Concept map

### 7.1 Volume 1 ideas that Volume 2 may assume (recap only)

Secret, key, plaintext and ciphertext, encryption and decryption, Alice, Bob, Eve and Mallory, Kerckhoffs's principle, key length as bits, brute force as a concept, entropy in bits, clock-based modular arithmetic, one-way intuition, hash fixed output and avalanche, signatures as authenticity and integrity, the CIA triad and why encryption alone is not enough, certificates named once.

### 7.2 Where Volume 2 introduces each concept

| Chapter | Introduces (define at first use) |
|---|---|
| 1 | congruence, modulus, residue, modular inverse, integers modulo n |
| 2 | prime, coprime, GCD, Euclidean algorithm, totient φ(n), Euler's theorem |
| 3 | PRNG, CSPRNG, seed, min-entropy, nonce (formal), DRBG |
| 4 | bit, byte, bitwise operators, XOR as addition mod 2, finite field, GF(2^8), irreducible polynomial |
| 5 | block cipher, block size, round, S-box, key schedule, mode of operation, ECB, CBC, CTR, GCM (named), padding, IV |
| 6 | stream cipher, keystream, ARX, quarter round, Poly1305, AEAD |
| 7 | public and private exponent, modulus n, OAEP, PSS (named), discrete logarithm, shared secret, forward secrecy |
| 8 | elliptic curve, point, group law, scalar multiplication, ECDLP, ECDH, Curve25519 |
| 9 | Merkle–Damgård construction, compression function, digest, collision, preimage, birthday bound |
| 10 | sponge, absorb, squeeze, capacity, rate, XOF, BLAKE2 |
| 11 | MAC, HMAC, tag, ipad, opad, constant-time comparison, length extension (named) |
| 12 | HKDF, extract, expand, info label, salt (for KDFs), PBKDF2, Argon2 |
| 13 | signature scheme, hash-then-sign, nonce (for signing), deterministic signature, Ed25519 |
| 14 | API misuse, provider, transformation string, misuse-resistant API, libsodium |
| 15 | engine class, JCE, KeyStore, OpenSSL (as a tool) |
| 16 | known-answer test, test vector, round trip |
| 17 | key store, PKCS #12, envelope encryption, DEK, KEK, zeroisation |
| 18 | cryptoperiod, key version, key ID, re-encryption, retirement, destruction |

Use before introduction: a one-line gloss is required. Check every chapter against this table.

## 8. Accuracy (non-negotiable)

Apply Volume 1 section 8 and the editorial checklist (section 15) unchanged. In addition:

- Every standard identifier, RFC number, FIPS and SP number, year and status is checked against the publisher's site before use. Mark status changes (withdrawn, obsoleted) explicitly. Example: FIPS 46-3 (DES) and RFC 7539 (obsoleted by RFC 8439) must be checked.
- Every code listing has a recorded run (interpreter version, command, output, known-answer source). A listing without that record fails the hard gate.
- Every equation has its assumptions stated. Every worked example is recomputed by Python, not by hand.
- Security levels and key sizes are checked against NIST SP 800-57 Part 1 Rev. 5 before publication. Figures carried over from earlier notes are unverified until checked.

Facts carried from the Volume 1 guardrails and the authoring skill. **All unverified in this framework. Check the primary source before using any of them:**
- SHA-2 is a family (224, 256, 384, 512 and truncated variants), not two functions. Collision resistance is a cost, not a guarantee. Collision, second-preimage and preimage resistance are distinct. The birthday bound gives about 50% collision probability near 1.18 times the square root of N.
- RSA: 2048-bit is about 112 bits of security and 3072-bit about 128 bits (NIST SP 800-57 Part 1). Textbook RSA needs OAEP (encryption) or PSS (signatures).
- Diffie-Hellman: plain DH produces no signatures and must be followed by a KDF. Unauthenticated DH is open to man-in-the-middle attack. Ephemeral DH gives forward secrecy.
- Elliptic curves: secp256k1 is a Koblitz curve, not a NIST curve. Name curves by their standard, and do not present one curve as universally best.
- Hybrid encryption: name the padding (RSA-OAEP or RSA-KEM). A Diffie-Hellman output is a shared secret that must go through a KDF before use as an AES key.
- ECDSA nonce reuse reveals the private key. The 2010 PlayStation 3 signing-key case is documented as an example of a repeated value in signatures. Cite the talk or write-up, not a summary.
- SHA-3 is a sponge construction (Keccak). Its NIST standard is FIPS 202. BLAKE2 is RFC 7693. Do not call BLAKE2 a SHA-2 replacement.
- Post-quantum: Volume 2 says at most one sentence, and never states a migration date. Classical schemes (RSA, ECDSA, EdDSA, DH) are named as the schemes that a large quantum computer would break. Do not write "quantum-proof".
- Python: `secrets` for keys and tokens; `hmac.compare_digest` for tag comparison; `hashlib.sha3_256`, `hashlib.blake2b` for these hashes. `random` is not for keys. Check each against the Python 3.10+ documentation.
- Java: `SecureRandom`, `MessageDigest`, `Mac`, `Cipher` with transformation strings, `KeyStore` with PKCS12. Check each against the JCA reference for the Java version named in the chapter.

## 9. Voice

Apply Volume 1 section 9 unchanged: warm, precise, concrete, admits nuance, varied sentence length, "we" for the authors and "you" for the reader. Banned phrases include: "delve", "dive into", "in today's digital world", "it's important to note", "it's worth noting", "in conclusion", "navigate the landscape", "realm", "tapestry", "unlock the power", "game-changer", "robust" as filler, "seamless", "leverage" as filler, "embark", "a testament to", "plays a crucial role", "ever-evolving", "whether you're a … or a …", "buckle up", "fear not", "imagine a world". At most one em dash per 150 words. No moral at the end of every paragraph. No three-item lists everywhere.

## 10. Visuals and widgets

Apply Volume 1 sections 10 and 11. Volume 2 additions:
- Structure figures for algorithms: the round structure (AES, ChaCha20 quarter round), the Merkle–Damgård chain, the sponge, the nested HMAC, the key lifecycle with its stages, the envelope (DEK inside KEK). Each uses `d-box`, `d-flow` and the arrowhead classes. No hard-coded colours. `viewBox` only.
- At least one `.layer-toggles` per algorithm chapter where it helps (for example "show the padding", "show the key schedule").
- Test vectors appear as small tables. A table of known answers is not a widget and does not need a script.

## 11. Page skeleton and footer

Use `book2/chNN.html` with the same head and layout as Volume 1. Two differences:
- Asset links go up one level: `../assets/book.css`, `../assets/unlocked.css`, `../assets/book.js`, `../assets/widgets.js`. The folder `volume2/assets/` holds the copies.
- Checklist keys use `v2-`, so Volume 1 and Volume 2 ticks never mix in the browser (for example `data-key="v2-reading"`).

Footer on every page, exactly:
`<div class="footer">Cryptography: Unlocked · Volume 2: The Engineering · Manuscript draft v0 (framework)</div>`

No copyright year and no dates are invented. The Volume 1 footer's "© 2026" line is not copied. The authors set any date later.

## 12. Side outputs for every chapter

- `book2/_parts/answers-chNN.html`: a fragment that starts with `<section id="chNN"><h2>Chapter N · Title</h2>`, with hints and full solutions to every puzzle, answers to the logical-thinking questions and the reasoning for each Think Like a Cryptographer problem. Closes with `</section>`. Then the same content is included in `answers.html`.
- Glossary terms (term and one plain-English sentence) and references cited, returned to the glossary and references pages.
- Teaser boxes for each boundary in section 4.3 that the chapter touches.
- QR boxes: at least two per chapter, in the markup below. **Do not invent URLs or domains. The link stays "link to be assigned" until the authors supply it.**

```html
<div class="qr"><div class="qr-box">QR<br>link to be assigned</div><div><div class="qr-title">Unlock more knowledge</div><p><b>Resource title.</b> What the reader will find.</p></div></div>
```

- Code listings and their run records (interpreter or JDK version, command, output, known-answer source).

## 13. Review scorecard

The weights are the authors' own (Chapter_Structure_and_Review_Scorecard.html). Do not change them for Volume 2.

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

Bands: 90 to 100 Excellent, ready for final editorial review (PASS). 80 to 89 Good, minor improvements. 70 to 79 Significant revisions. Below 70 Rewrite.

Marking notes for Volume 2:
- "Practical exercises" expects a code listing or a lab in every chapter where the spec's code note applies (section 6 and SPEC-MAP "code expected"). Chapters marked "code optional" are not penalised for lacking code.
- "Technical and mathematical correctness" includes every listing's run and every known-answer check.
- Do not penalise a chapter for lacking a research paper when the topic has none that is authoritative.

## 14. Hard gates (any failure means REVISE, whatever the score)

- A factual error: a claim, date, name, number, standard identifier, status or incident.
- A breach of the boundary in section 4.3 (for example full RSA-OAEP padding-oracle attack walkthrough in Vol 2, TLS key schedule, PQC algorithm internals beyond one sentence).
- Re-teaching a Volume 1 chapter beyond a recap paragraph.
- Documented and hypothetical case studies not labelled.
- A blueprint step missing or out of order.
- A word count outside ±12% of the chapter target.
- A voice violation (section 9).
- Broken markup: duplicate ids, a missing asset, a broken internal link, a quiz answer value that does not match, a layer-toggle target that does not exist.
- A code listing that does not run, or that fails its known-answer check, or whose run is not recorded.
- Insecure code presented as the recommended way without a failure-example label.
- Offensive content beyond an authorised-lab framing, or any working exploit against a real system.
- Restricted or confidential material used or cited (the Thales-marked decks, `Security/PentestRec/`, commercial book text, course notes or local paths in published text).
- An invented URL, date, QR link, author name or statistic.
- A reference cited as verified that has not been checked against the primary text.

## 15. Editorial revision checklist (apply to every chapter and the whole book)

1. **Verify every claim, or recompute it.** Dates, names, attributions, figures. Recompute every worked example, test vector, puzzle and number with Python (`python -I`). Never trust a solution by eye.
2. **History: attribute precisely.** Separate who invented an idea from who popularised it. Hedge where evidence is partial ("believed", "historians debate").
3. **Definitions exact and consistent.** The chapter text, summary, terms list, flashcards, quiz, glossary and answers use one definition. Keep distinct: confidentiality, integrity, authentication, non-repudiation; hash, MAC and signature; block cipher and stream cipher; KDF and password hash; PRNG and CSPRNG.
4. **Every formula states its assumptions.** Uniform random keys, distinct nonces, known block size, and what happens when the assumption breaks.
5. **Qualify real-world policy and numbers.** Key lifetimes, key sizes in practice and incident figures carry "commonly", "varies" or a stated source.
6. **State the limits of every protection.** A MAC does not encrypt. A hash does not authenticate. ECB leaks structure. Nonce reuse breaks stream ciphers. A correct algorithm can be misused.
7. **Demos and code are simplified: say so.** Toy parameters are labelled. Every listing runs and passes its known-answer check.
8. **Define a term before use, or gloss it inline.** Check against section 7.2.
9. **Cross-references point to the chapter that teaches the idea.** Check every "Chapter N" link.
10. **Case studies: hedge to what sources support.** Name the source. Keep documented and hypothetical badges.
11. **Interactive demos and QR boxes.** Check each demo statically (data attributes, answers, decoded text). QR boxes stay "link to be assigned" unless the authors supply real URLs.
12. **Do not move volume boundaries.** No Volume 3, 4 or 5 internals added while fixing. Teaser boxes only.
13. **Sync the satellites.** After editing a chapter, update its summary, quick revision, flashcards, quiz, `_parts/answers-chNN.html`, `answers.html`, glossary, references and the "New words" strip. Re-check the page count against the budget in section 5.
14. **Second review is mandatory.** After revisions, an independent technical review (facts, maths, code, test vectors) and an independent editorial review (flow, jargon, budget, quiz alignment) by reviewers other than the author. Apply fixes and re-score. Pass needs 90 or more and no hard-gate failure.
15. **Originality.** Re-run the similarity check after substantial rewriting. Paraphrase, never copy reference text.

## 16. Review perspectives and the multi-agent process

A whole-volume review runs six lenses separately (audience, publisher, cryptography expert, storyteller, user experience, market researcher), each scoring 1 to 10 with severity-tagged findings. Reviewers never edit during review. The process for building the book, chapter by chapter, is in `../README.md`.

## 17. Open decisions (also in README)

Confirmed or changed by the authors before the first real chapter is written: the 18-chapter split of the 13 themes; the six parts; the per-chapter page budgets; BLAKE2 versus BLAKE3 as the main BLAKE; inclusion of modes of operation; the Python third-party package policy; the code length limit (40 lines proposed, Volume 1 was 25); the Volume 2 author list; the cover; the answers page budget; the two missing spec images.
