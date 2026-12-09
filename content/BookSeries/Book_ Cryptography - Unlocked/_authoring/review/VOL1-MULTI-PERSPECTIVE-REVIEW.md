**Summary (about 200 words)**

Volume 1 has a sound structure, a consistent voice and a largely accurate core, but it is not ready to publish. Six lenses average 6.25 out of 10 (audience 7, publisher 4, cryptography expert 7.5, storyteller 6, UX 6, market 7). The curriculum is complete, the 12-step blueprint is in all 15 chapters, and most chapter-level science checks out.

The blockers are production problems. The print PDF is 377 pages against a 260 to 280 band. The printed text carries a draft footer, a placeholder acknowledgements section, 31 to 32 "link to be assigned" QR boxes and a link to an internal editorial review. The references list omits 17 cited sources while claiming to be complete. The cover, imprint and trim setup are not print-ready.

Content fixes before sign-off: ch11 has an unsourced UPI protocol passage, and ch04 has a sentence that contradicts its own log scale. The story layer repeats hooks (two Chennai 7:10 QR scenes, two bank-change scams, Debian and Adobe told several times) and has a name conflict (Tunde is in Lagos in one chapter and Manchester in another).

Chapter 2 remains revised but unverified.

Recommended first step: decide page length and the QR policy, then clear the references and placeholders.

---

**Note:** I did not write the requested file at `_authoring/review/VOL1-MULTI-PERSPECTIVE-REVIEW.md`, because this agent does not write report files. The full merged report follows so it can be saved at that path. The scores are as the reviewers reported them, read as out of 10. The expert lens wrote scratch extracts to `C:/tmp/vol1review`, outside the book folder.

# Cryptography: Unlocked, Volume 1: Multi-perspective review (merged)

## 1. Executive verdict

Volume 1 has a clear architecture, a warm and consistent voice, and an accurate core. It is not ready to publish. The print edition runs about 40% over its page plan and still carries draft and internal material. The references page is incomplete while claiming completeness. The web edition has real phone-width and accessibility faults. The story layer repeats too many hooks and has a continuity clash. None of this needs a rewrite. Most of it is removal, relabelling and one length decision. Chapter 2 should be treated as revised but unverified.

## 2. Scores by perspective

| Lens | Score | Headline |
|---|---|---|
| Audience (lay reader) | 7 | Clear and well scaffolded. Drop-off risk in ch07 maths and the ch02 Enigma passage. Placeholders break trust. |
| Publisher | 4 | Structure matches the spec. Length, placeholders, references and print file are not ready. |
| Cryptography expert | 7.5 | Placement and chronology sound. Ch04 and ch11 need revision. |
| Storyteller | 6 | Vivid hooks and good callbacks. No spine, repeated hooks, one continuity clash. |
| UX | 6 | Layout works at 375px. Header nav fails on phones, small labels, light-theme contrast, colour-only quiz feedback. |
| Market | 7 | Core curriculum complete. India-heavy. Gaps in enterprise, biometrics and telecom. |

**Overall average: 6.25** (37.5 / 6). The publisher score reflects a print product that cannot ship yet, not the quality of the content.

## 3. Critical issues (merged and de-duplicated)

**C1. Length: 377 pages against a 260 to 280 spec.**
- Location: print PDF (`export/Cryptography-Unlocked_Vol1_The-Foundations_print.pdf`); `book1/index.html` page plan ("about 270 pages"); `Specification and details/Vol. 1.html`.
- Breakdown: chapters 301 pages (plan 246), glossary 17 (plan 5), references 8 (plan 5), closing 7 (plan 5), answers 26 (no budget).
- Fix: make the length decision (D1), then re-typeset and correct the index page plan.

**C2. Internal material in the reader and print edition.**
- Location: `book1/index.html` line 115 links "Editorial review of the series plan" to `../Review/Series_Plan_Review.html`, which sits outside `book1/`, is dead in any export, and is printed in the PDF. Every page footer reads "Manuscript draft v1" (23 occurrences in the PDF). `how-to-use.html` line 142 says "In this draft the codes are placeholders".
- Fix: remove the link. Exclude `Review/` and `_authoring/` from every export. Replace the footer with an edition line. Reword the how-to-use note.

**C3. Unfinished placeholders.**
- Location: `<div class="qr-box">QR<br>link to be assigned</div>` appears 31 to 32 times across ch01 to ch15. Reviewers disagree on the count (the audience reviewer counted 19 in ch01 to ch15 plus one in how-to-use; the publisher and UX reviewers counted 32; the market reviewer counted 31). A grep will settle it. No QR images or URLs are printed. The preface acknowledgements read "Placeholder for the authors. To be completed before publication."
- Fix: see D2. Write the acknowledgements.

**C4. References incomplete, with a false completeness claim.**
- Location: `book1/references.html` introduction says the list "gathers... every source the fifteen chapters cite" and "We have checked every title, date and identifier against the original."
- Seventeen chapter sources have no entry (from a surname check; confirm each by hand):
  - Herodotus, *Histories* 5.35 and 7.239 (ch02)
  - Bellovin 2016 (ch07)
  - Lu 2026, Cognition blog (ch07)
  - Goldwasser and Micali 1984 (ch03)
  - Nohl et al. 2008 and Garcia et al. 2008, MIFARE (ch04)
  - Meta Engineering 2023 (ch05)
  - Solove 2021, "The Myth of the Privacy Paradox" (ch01)
  - Bonneau, Preibusch and Anderson, PIN analysis (ch01)
  - Berry 2012 (ch01)
  - Troy Hunt 2016 (ch01)
  - Medida Provisoria 2.200-2/2001 (ch09)
  - Khosrowshahi 2017, Uber statement (ch13)
  - NPCI circular of 29 July 2025 (ch14)
  - Sweeney 2000 and de Montjoye et al. 2013 (ch14)
  - Leutwyler 2000 (ch15)
- The NIST SP 800-63B entry is marked superseded by 800-63B-4, but ch08, ch11 and ch13 cite 800-63B-4 as current.
- The "checked every title" sentence conflicts with `VOL1-FINAL-REPORT.md` item D8, which says facts were not re-verified.
- Fix: add the seventeen entries. List 800-63B-4 as current. Remove the completeness and checking sentences until a title-by-title check is done. Also close the open items: Herodotus is covered above, the Smithsonian entry moves (see minors), and the Lu entry is added.

**C5. Invented internal protocol detail in the UPI passage (ch11).**
- Location: ch11 section 3 "Payments: UPI, Pix and the four digits", Figure 11.3 caption, and the chapter summary. The text says the PIN is "resealed by NPCI inside secure hardware for her bank", and the caption says it is "sealed inside NPCI's own software on the phone."
- No source supports these details. Guardrails section 8 says not to invent internal protocol details. The expert rated this major. I rate it critical because it states unverified mechanics of a live national system as fact.
- Fix: remove the mechanism. Keep the conceptual claim: the PIN is protected at entry, the app and the shop never see it, and only the customer's bank verifies it. Attribute any further detail to NPCI's published guidelines.

**C6. Print production not ready.**
- Front matter: no copyright or imprint page, ISBN placeholder, edition line, or author biographies (80 to 120 words each) in any `book1/*.html` file.
- PDF metadata: Author reads "The Author", Producer reads "pypdf", and Title omits the volume name.
- Cover: title is "Cryptography – Unlocked" with an en dash, but the guardrails require the colon form. The subtitle "From Secret Codes to Digital Trust" is missing and the series tagline appears instead. No author names are shown. No "Beginner · General readers" line appears.
- Trim: every page is A4 (595 x 842 pt) with no TrimBox or BleedBox. The spec sets no trim size.
- Fix: add an imprint page and author bios. Set PDF metadata. Re-typeset the cover to `Cover_Design.html` rules 7 to 9. Agree a trim size. Re-export with 3 mm bleed and crop marks, and add a PDF/X output intent if the printer requires one.

## 4. Major issues by perspective

**Audience**
- A1. Ch07 maths density. It is the most symbol-dense chapter (about 324 maths tokens against 55 to 88 elsewhere). It gives equations before a plain-English picture. Fix: open with the weekday example (45 days after Friday is Monday). Move the square-root primality shortcut and the 2^b table into a "Going further" box. Add one plain-English line above each equation.
- A2. Leo appears as a snooping cousin in ch02 and a trusted best friend in ch03, in the same note-passing scenario back to back. Fix: rename the ch03 Leo (see S2).

**Publisher**
- All six publisher majors are merged into C2, C3, C4 and C6 (footer and acknowledgements, QR boxes, references, imprint and bios, cover, trim).

**Cryptography expert**
- E1. Ch04, Figure 4.5 text. It says "the scale grows tenfold per tick, the 128-bit bar looks only a few times longer than the 56-bit bar." On this log axis the gap is about 22 ticks, since 2^72 is about 4.7 x 10^21. Fix: "On this log scale the 128-bit bar sits about 22 ticks to the right of the 56-bit bar: its time is about 2^72 (roughly 4.7 × 10^21) times longer." The expert's verdict for ch04 is REVISE.
- E2. Ch11 UPI passage. See C5.

**Storyteller**
- S1. Chennai 7:10 QR openings. Ch01 (Meera, 73, milkman), ch11 (Lakshmi, tomato-crate QR, four digits) and ch15 Station 5 (Kamala, 71, UPI to a vegetable seller) are near-identical scenes. Fix: change ch11's time, place and action. Change ch15's Kamala to a different payment setting, for example Nairobi M-Pesa or Osaka contactless.
- S2. Leo. Ch02 (snooping cousin) and ch03 (trusted friend) use the same device. The note-passing image also recurs in ch01, ch03's ELI10 and ch12's ELI10. Fix: rename the ch03 Leo (for example, Nadia). Give ch03 and ch12 non-note analogies (ch12: a courier parcel).
- S3. Bank-change scam twice in consecutive chapters. Ch09 hook (Rahel) and ch10 hook (Kwame, 18,400 cedis) both use a changed-bank-details email. Fix: give ch10 a different threat (a spoofed login page or a fake support call). Keep Rahel as a one-line callback.
- S4. Tunde is in Lagos in ch01 ("In Lagos, Tunde texts his sister") and ch11 ("In Lagos, Tunde's phone uploads..."), but in Manchester in ch03 ("her brother Tunde in Manchester"). Fix: one Tunde, one city.
- S5. Repeated anecdotes. Debian 2006 is told in ch04, ch06 (step 7) and the ch13 hook. Adobe 2013 is told in ch03 and ch08 from the same Sophos source, and again in ch13 and ch15. Fix: keep Debian in full in ch06, with callbacks elsewhere. Use ROCA (already in ch13's body) for the ch13 hook. Keep the full Adobe case in ch03 and reduce ch08 to a one-line callback.
- S6. Ch15 Think problem 2 ("The helpful website", forgot-password email, Monsoon2019) repeats ch08 Think problem 1 ("The helpful email", Goa#Holiday19), with the same answer. Fix: replace it with a new scenario, for example a QR payment that displays a merchant name, or a cloud-backup recovery code.
- S7. Open threads. Ch15's blue book has no outcome. Chidi (ch14) appears only in the hook. Claire's promotion (ch01) and Achieng's school fees (ch12) are never resolved. Fix: add one closing line each, or cut the detail.
- S8. No spine and no bridges. No chapter summary, check or reading section contains a bridge to the next chapter, and the closing's last word has no callback. Fix: plant Meera's grandfather's note in the ch01 hook and the preface. It is already solved in ch15, so close the thread on the blue book in ch15's last word. Add a one-line bridge in each chapter summary. The guardrails allow recurring characters; they do not require them.

**UX**
- U1. The header nav is unusable at phone width. At 375px, `.topbar nav` is 13px wide and shows only one of five links. Preface, Glossary, Answers and References cannot be reached. The scrollbar is hidden, so nothing signals the overflow. Location: `book.css` lines 63 to 69 (no phone rule at lines 88 to 98), `index.html` lines 16 to 27, every page. Fix: below 640px, wrap the header so the nav takes a full-width second row.
- U2. SVG labels below 9px on phones. 492 of 1,806 labels across 16 pages render this small. The worst are ch05 (viewBox 960, minimum 6.7px), ch03 `svg-3-2` (7.1px), ch09 `c09-sigflow` (7.6px) and ch14 `c14-where-svg` (7.8px). The rule at `book.css` lines 185 to 189 sets a 640px minimum width. Fix: set each figure's minimum width to its viewBox width so it scrolls, or redraw wide diagrams, or add a tap-to-enlarge view.
- U3. Light-theme contrast fails AA. Accent `#b07a10` gives 3.73:1 on white (3.57:1 on the page background). `--ink-3` `#7a8293` gives 3.86:1 (3.69:1 on the background) and is used for small text. Dark mode passes. Fix: set light `--accent` to `#8a5e08` (5.7:1 on white) and `--ink-3` to `#5f6778` (5.7:1 on white).
- U4. Quiz correctness is shown by colour alone. `book.css` lines 254 to 258 and `book.js` `quizzes()` lines 101 to 112 add no text or check mark, and the score has no `aria-live`. The sorter does print "Correct." or "Not quite:", so the quiz is the inconsistent one. Fix: add text labels and wrap feedback in `aria-live="polite"`.

**Market**
- M1. Country coverage is India-heavy. Mentions: UPI 51, India 30, Pix 20, Brazil 11, UK 14, US 14, Kenya 3 (all in ch11), Singapore 3. China, Japan, Indonesia, Nigeria and the Philippines are absent, and Mexico appears once. The spec asks for a global audience and multiple countries in ch11. The hook casts are diverse (Chennai, Lagos, Toronto, São Paulo, Lima, Manila, Nairobi, Addis Ababa, Accra, Kumasi, Tallinn, Seoul, Pune, Quezon City, Singapore), but the explanatory examples are not. Fix: add one short example each for East Asia, Africa beyond Kenya, Southeast Asia and Latin America beyond Brazil. Rotate the ch03 and ch04 examples away from UPI.

## 5. Minor issues (short list)

- **Density.** Cut the ch02 Enigma and Bletchley paragraph (about 130 words) to Turing, the bombe and the two weaknesses. Remove Keen, Welchman, the company and Letchworth.
- **Terminology.** ch01 says "authenticity (no fakes)"; the preface and ch10 use "authentication" (about 35 times). Use "authentication" everywhere and add one definition note.
- **ELI10 numbers.** ch03 uses "three" for both the shift and the number of classmates. Change the classmates to four.
- **Duplicates.** ch02 repeats "to a patient's phone app" in the lab-result example. One box carries two labels, "Hypothetical scenario" and "Illustrative scenario by the authors". Keep "Hypothetical scenario".
- **Puzzle layout.** Show the ch02 WETTER crib alignments as aligned six-letter rows, with clashing letters marked.
- **Shift count and cross-references.** ch02 says 25 shifts and ch03 says 26. State it once: 25 useful shifts plus the identity shift 0. Use one cross-reference for "bit" (ch02 points to both Chapter 4 and Chapter 7).
- **Glossary.** The glossary promises every chapter term but omits Plugboard, Bombe, Nomenclator and Steganography. EMV and HTTPS are not expanded in ch01.
- **Reading times.** Index times and chapter openers disagree in 13 of 15 chapters. The largest gap is ch04 (25 vs 35). Generate both from one value per chapter.
- **Recurring names for different people.** Daniel (ch04 cousin in Kuala Lumpur, ch08 nurse in Toronto), Ana (ch06 Manila, ch11 São Paulo), Meera (ch01 aged 73 in Chennai, ch15 aged 14 in Pune), Priya (ch06 Bengaluru, ch12 Toronto). Keep a cast register.
- **Hook craft.** Fourteen of 15 hooks open with a question. Seven are set on a Tuesday. Six close with "By the end you will...". The "nobody broke X" beat recurs in ch06, ch10 and ch13. About nine of 15 hooks turn on fraud, theft or a leak. Add two or three hooks of wonder or good news.
- **Overstatement.** The ch13 hook says "nobody spotted the danger." Replace with: "A reply on the OpenSSL developers' list was read as approval, and critics later disputed that reading."
- **ELI10 repetition.** ch13 and ch14 both use "the strongest lock is defeated another way." Change the ch14 object.
- **ch06 host counts.** The Heninger et al. figures are conflated. State about 64,000 TLS hosts (RSA shared primes) and about 105,000 SSH hosts (mostly DSA). RSA on SSH is 0.03%.
- **ch07 ROCA.** The "800,000" Estonian estimate is unsourced. The sourced range is about 740,000 to 760,000 (RIA).
- **ch15 Lock 3.** The chain ends in an undefined "final box" and the answer "FDGEF". Define the final box, or make the output a readable word.
- **Teasers.** AES is named in ch03, ch04, ch05, ch14 and the index. Keep one mention. Remove the ch04 teaser's "how their 128- and 256-bit keys are used inside". Limit quantum mentions to the closing teaser plus one signpost.
- **Scope.** ch07's RSA-240, RSA-250 and RSA-260 box goes beyond the guardrails' intuition-only limit on RSA. Trim to one hedged sentence and move the records to a Vol 2 teaser.
- **Real-world boxes.** WhatsApp 2016 appears in 12 chapters, UPI in about 11 and the Estonian ID card in 7. Replace repeats in ch02 to ch04 with examples such as Japan's My Number card, Nigeria's BVN, German online banking or a Canadian health portal.
- **References.** The Smithsonian article is press coverage under "Primary historical sources". Move it to online resources, or drop it, since the primary Cryptologia paper covers the claim. Add the Lu 2026 entry under online resources, keep its hedge, and complete the D5 recheck before print.
- **Page budgets.** Opener page budgets (ch01 "12 pages" against 16 actual; ch02 "14" against 19; preface, how-to-use, glossary and references) do not match the printed book. Update them after D1, or remove them from print.
- **Index.** The "Index of key terms" points to chapter numbers, not printed pages. Generate a page-numbered index, or rename it "Key-term guide by chapter".
- **Web nav and drawer.** `#toc-toggle` has no `aria-expanded` or `aria-controls`. The drawer has no scrim, and Escape does not close it. The "On this page" list in `answers.html` has no ids for the ch07 and ch15 headings, so it lists 14 of 16 chapters.
- **Flashcards.** Both faces stay in the accessible name, so screen readers hear the answer first. Set `aria-hidden` on the hidden face.
- **Dead CSS.** No page uses `.journey` or `.level`. Either add the journey bar or remove the dead CSS and JS.
- **Headings.** The "prereq" blocks skip from h1 to h4 in all 15 chapters. Use h2 with a small-heading class.
- **Labels.** Chapter-nav labels alternate between "Ch N" and "Chapter N". The "tap labels for details" hint appears on every figure, but tooltips exist only in ch03. The print stylesheet hides all widgets with no static fallback.
- **Production notes on the web.** The index footer shows "Target about 270 pages" and "Page plan: 9 pages of front matter", which are visible to readers.
- **Spec inconsistency.** `Why_This_Book_Is_Different.html` lists IoT as a Volume 1 example, but the preface and Volume 4 place connected devices in Volume 4. Correct the spec.

## 6. What is working (keep these)

- **Structure.** A consistent 12-step scaffold in all 15 chapters, explained in how-to-use and marked with numbered badges. All 15 titles and the five-part map match the spec.
- **Honest evidence.** Scenarios are labelled "Hypothetical", "Documented" or "Illustrative". Invented characters are declared in the preface and how-to-use.
- **Analogies.** Note-passing and the Caesar shift, lockers, the lottery drum against the music box, the magic stamp, and the sealed parcel for Nani all map cleanly onto the technical idea.
- **Threads that pay off.** The read, change and fake harms from ch01 return as the structure of ch08 to ch10. Alice, Bob and Eve are introduced in ch03 and reused. "Encryption hides content, not metadata" is set up in ch03 and paid off in ch11.
- **Accurate maths.** Spot checks are correct: P = t/N gives 0.03% for a 4-digit PIN (ch01); Deep Crack timings; 2^128 is about 3.4 x 10^38; 0.999^100 (ch12); the birthday bound of 23 people; the SHA-256 prefix 614f2a16 for "Meet at noon"; the avalanche count of 119 of 256 bits; and the coin-run odds of 90% and 62.5%. The chapter puzzles decrypt to their stated answers.
- **Chronology.** Kerckhoffs 1883, Shannon 1949, Diffie–Hellman 1976, RSA 1977–78, DES 1977, Deep Crack 1998, Debian 2006–08, DigiNotar 2011, Heartbleed 2014, ROCA 2017, Netscape 1995–96 all appear in order with matching dates.
- **Placement.** Each term is introduced where the concept map puts it, or glossed with a pointer when used earlier. Trent first appears in ch12 ("the CA plays Trent"). Mallory is introduced in ch10 (48 mentions).
- **Scope discipline.** AES, RSA and ECC internals are absent. The TLS handshake stays high-level. Post-quantum material is largely confined to the closing.
- **Misconception chapters.** ch04, ch06, ch08, ch10, ch13 and ch14 each correct a specific myth and state the conditions under which the claim holds.
- **Through-lines that work.** The Caesar cipher runs through ch02, ch03, ch06, ch07 and ch15. ch15's ciphertext decodes to "THE KEY IS IN THE BLUE BOOK" with the stated word lengths. The Mary, Queen of Scots thread escalates. Amara's arc is consistent.
- **Think-like-a-cryptographer problems with stakes.** ch03 "The morning shipment", ch09 "The payment that came back" (replayed signature), ch14 "The anonymous staff survey".
- **Web edition basics.** All 22 pages hold at 375px with no horizontal page scroll. The prev/next chain and anchors resolve. All 11 widgets work with no JavaScript errors. Dark mode meets AA for the main pairs. SVGs have roles and titles, form controls are labelled, and interactive elements are keyboard reachable.
- **ch11 Figure 11.7.** The property-by-property matrix states what cryptography does and does not contribute, which fits the spec's "pillars are not guaranteed" principle.

## 7. Coverage table (market lens)

| Topic | Planned (spec) | Delivered | Gap |
|---|---|---|---|
| Preface, how-to-use, five-part map | Yes | index, preface, how-to-use | None |
| History: Caesar, substitution, transposition, Enigma, codebreakers | ch02 | Caesar 87 mentions, Enigma 30, Bletchley 6, al-Kindi, Vigenère, one-time pad | None material |
| Plaintext, ciphertext, algorithm, key, Alice/Bob/Eve | ch03 | Complete | None |
| Key, key length, key space, key compromise | ch04 | Complete (Kerckhoffs, key space, "when a key escapes") | None |
| Symmetric vs public key, key distribution | ch05 | Complete; Diffie–Hellman as intuition only | None |
| Randomness, entropy, weak keys | ch06 | Complete | None |
| Maths intuition (binary, clock arithmetic, primes) | ch07 | Complete, no proofs | None (density issue, A1) |
| Hashing: avalanche, integrity, password storage | ch08 | Complete; SHA-3 named only | None |
| Digital vs electronic signatures | ch09 | Complete | None |
| Security goals (CIA, non-repudiation, "encryption is not enough") | ch10 | Complete | None |
| Everyday apps: messaging, UPI/Pix, ATM/banking, passwords/MFA/passkeys, cloud, digital ID | ch11 | Complete (passkeys 24 mentions) | Biometrics 0; device encryption 0 |
| Multi-country examples | ch11 | India, Brazil, Kenya, Estonia, Europe, UK, US, Singapore, Australia | China, Japan, Indonesia, Nigeria, Mexico, Middle East absent; India-heavy |
| Web: HTTP/HTTPS, TLS conceptual, certificates, PKI conceptual | ch12 | Complete | None |
| Failure modes: weak keys, key management, human error, implementation | ch13 | Complete (Heartbleed, WannaCry, Stuxnet) | None |
| Misconceptions | ch14 | All five spec beliefs | None |
| Practical learning: lab, puzzles, quizzes, answers | ch15 and every chapter | Labs, puzzles, answers for all 15 | None |
| Historical stories (mandatory) | Throughout | 15 of 15 chapters | None |
| Industry case studies: banking, enterprise IAM, PKI, cloud, payments, telecom | Why_This_Book_Is_Different.html | Banking and payments strong; enterprise 0; telecom incidental (3) | Enterprise IAM; telecom |
| IoT | Listed for Vol 1 in spec; Vol 4 in preface | 0 mentions | Spec inconsistency |
| Cryptocurrency and blockchain | Vol 4 | 0 mentions (one scam anecdote in ch13) | No signpost to Vol 4 |
| Quantum teaser | Closing teaser | Closing plus 5 body mentions (ch04, ch07, ch09, ch14) | Minor over-coverage |
| Mandatory "Unlock more knowledge" QR boxes | Throughout | 31 to 32 boxes, all "link to be assigned" | Not delivered |
| Length | 260 to 280 pages | 377 pages; about 85k words in chapters, about 23k in back matter | About 40% over |

## 8. Chronology and placement fixes (expert lens)

- **Ch04, Figure 4.5 sentence.** Fix as in E1. Verdict: REVISE.
- **Ch11, UPI passage.** Remove the internal mechanism (C5). Verdict: REVISE.
- **Ch06, host counts.** Split the TLS (RSA) and SSH (mostly DSA) figures as in the minors list.
- **Ch07, ROCA count and factoring box.** Use the sourced range of about 740,000 to 760,000 and trim the RSA records box (minors).
- **Ch07, maths corner order.** Put the worked weekday example before the symbol list (A1).
- **Ch15, Lock 3.** Define the final box or make the output readable.
- **Teasers.** Keep one AES mention in the volume. Remove key-size detail from the ch04 teaser. Keep quantum to the closing plus one signpost.
- **Placement passes.** Certificates are glossed where used before ch05 and ch07. Session-key pointers are present. Trent appears where the concept map places him.
- **Per-chapter verdicts.** Ch04 REVISE. Ch11 REVISE. Ch02, ch03, ch06, ch07 and ch15 pass with minor notes. The others pass.
- **Ch02 status.** Revised but unverified. Its last re-score of 80 predates the latest fixes, so it needs a re-score.
- **Not verified by the expert.** The glossary, index, preface, how-to-use and closing were checked by targeted search only. The answers were spot-checked for chapters 2, 3, 4, 7, 14 and 15. Not checked: the Chrome 2023 "one in ten" statistic, the Shamir quote attribution, and the Smithsonian placement (since confirmed by the publisher as press coverage).

## 9. Decisions the authors must make

1. **Page length.** Options: hold 260 to 280 (cut about 100 pages); renegotiate to 300 to 320; or keep 377. **Recommendation:** move the 26-page answers section online behind the existing answer links, tighten the glossary, references and closing by about 15 pages, trim chapter bodies by 10 to 15%, and get a written band of 300 to 320 pages. Do not ship at 377.
2. **QR boxes.** Options: one landing page with per-chapter anchors; hide the boxes from print until links exist; or relabel as "Coming soon". **Recommendation:** build one landing page with per-chapter anchors and print the short URL under each QR. Until it is live, remove the boxes from print. Do not invent domains.
3. **"Authenticity" or "authentication".** **Recommendation:** "authentication" everywhere, with one note defining "authenticity" at first use.
4. **Narrative spine.** Options: none (keep standalone vignettes); Meera's grandfather's note; a new courier or parcel frame. **Recommendation:** Meera's note. Plant it in the ch01 hook and the preface, close it on the blue book in ch15's last word, and add one-line bridges to each chapter summary. Keep other characters independent, with a cast register.
5. **Global scope.** Options: add regional examples; or retitle "global" to match the actual coverage. **Recommendation:** add examples from East Asia, Africa beyond Kenya, Southeast Asia and Latin America beyond Brazil, and rotate examples away from UPI.
6. **Biometrics, device encryption, enterprise IAM, telecom.** **Recommendation:** add a short device-unlock and encryption-at-rest paragraph to ch11 (it links to ch08). Add one SIM-swap case labelled documented, and one enterprise passkey case labelled hypothetical.
7. **IoT and cryptocurrency.** **Recommendation:** remove IoT from the Volume 1 examples in `Why_This_Book_Is_Different.html`. Add one sentence to the closing and ch11 saying cryptocurrency and blockchain are covered in Volume 4.
8. **Factoring-record detail in ch07.** **Recommendation:** cut to one hedged sentence. Move the RSA-260 records to a Vol 2 teaser.
9. **Cover.** **Recommendation:** use the colon form of the title, the subtitle, the three author names and "Beginner · General readers". Show the series tagline in smaller type.
10. **Production language on the web and in print.** **Recommendation:** remove "draft", "placeholder" and the editorial review link from reader-facing pages. Move production notes to a colophon or metadata.
11. **Reference completeness claim.** **Recommendation:** delete the claim now. Restore it only after a title-by-title check.
12. **Ch15 problem 2.** **Recommendation:** replace it with a new scenario, so the final chapter applies the book rather than repeating ch08.

## 10. Suggested order of work

1. **Decide the blockers:** D1 (length), D2 (QR policy), D4 (narrative spine) and D5 (global scope). Everything else depends on these.
2. **Accuracy and guardrail fixes:** C5 (ch11 UPI), the ch04 Figure 4.5 sentence, the ch06 host split, the ch07 ROCA count, and the ch15 Lock 3 definition. Then the references (C4): add the seventeen entries, Herodotus, 800-63B-4, the Smithsonian move and the Lu entry, followed by a title-by-title check. This also closes D5 and D8.
3. **Remove internal material and placeholders (C2, C3):** footer, review link, draft wording, acknowledgements, and the QR decision. Confirm by searching the PDF text for "link to be assigned", "Manuscript draft", "Editorial review" and "Placeholder".
4. **Story repairs:** the Tunde city conflict, the Leo rename, the Chennai openings, the bank-change scam, the Debian and Adobe retellings, ch15 problem 2, open threads, bridges and the Meera thread.
5. **Pedagogy:** reorder ch07's maths corner, shorten the ch02 Enigma paragraph, fix the WETTER layout, add glossary entries, state the shift count once, and unify "authentication".
6. **Web UX:** wrap the header below 640px, set SVG minimum widths to viewBox widths, update the light-theme tokens, add quiz text labels and `aria-live`, add a drawer scrim, fix flashcard and drawer ARIA, add the missing answer ids, remove dead journey CSS, give widgets a static print fallback, fix heading levels, unify chapter labels, and remove production notes.
7. **Print production:** agree a trim size, add bleed and crop marks, add the imprint page and author bios, set PDF metadata, re-typeset the cover, and generate a page-numbered index or rename the section. Re-export and recheck the page count.
8. **Re-review:** re-score chapter 2 (still open). Re-review ch04 and ch11. Re-run the storyteller and publisher checks. Finish with a read of the final PDF text for leftover placeholders.