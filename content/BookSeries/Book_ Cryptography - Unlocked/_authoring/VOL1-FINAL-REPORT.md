# Cryptography: Unlocked — Volume 1: final continuity report

Scope: `book1/` (index, preface, how-to-use, ch01–ch15, glossary, references, answers, closing). Rules: `_authoring/VOL1-GUARDRAILS.md` (binding). Assets were not edited.
Date of pass: 8 December 2026. Word counts: prose only, with `<pre>`, `<svg>`, `<script>`, the chapter nav and the footer stripped. The tolerance is ±12% of the target.

## 1. Per-chapter status

The scores are from the chapter reviews, using the authors' scorecard. "Verdict now" means the verdict after this pass. All four hard-gate findings from the reviews have been confirmed fixed in the files.

| Ch | Score | Review verdict | Verdict now | Words / target | Δ | Remaining issues |
|---|---|---|---|---|---|---|
| 1 | 90 | pass | PASS | 3,740 / 3,400 | +10.0% | None blocking. The LinkedIn case was cut to a short version that points to Ch 8. |
| 2 | 88 | revise | REVISE (score) | 4,340 / 4,000 | +8.5% | The Mary trial-date gate is fixed (tried Oct 1586, executed Feb 1587). The score of 88 is still below the 90 pass band. The minor items from the chapter review need an author pass. The hook no longer repeats the forged postscript or the trial from Ch 1. |
| 3 | 92 | pass | PASS | 5,025 / 4,550 | +10.4% | None. |
| 4 | 95 | pass | PASS | 5,041 / 4,550 | +10.8% | One quantum sentence (see decision D3). |
| 5 | 90.5 | pass | PASS | 5,473 / 5,100 | +7.3% | None. |
| 6 | 90 | pass | PASS | 5,563 / 5,100 | +9.1% | None. It is now the single full telling of Debian and Netscape. |
| 7 | 92 | revise | PASS | 5,691 / 5,100 | +11.6% | The emoji-bytes gate is fixed ("most emoji four"). It is 34 words below the +12% ceiling, so any further addition needs a matching cut. The RSA-260 (Sep 2026) and 270-digit (Sep and Nov 2026) factoring records were verified on the web, but they are not peer-reviewed and need rechecking before print (D5). One quantum sentence (D3). |
| 8 | 97 | pass | PASS | 4,817 / 4,550 | +5.9% | None. SHA-256 is used throughout as the example hash with no internals, which is allowed. |
| 9 | 92 | pass | PASS | 5,455 / 5,100 | +7.0% | ROCA and Sony are now cross-referenced to Ch 7 and Ch 6 instead of retold. One quantum sentence (D3). |
| 10 | 93 | pass | PASS | 5,565 / 5,100 | +9.1% | None. |
| 11 | 95 | pass | PASS | 5,588 / 5,100 | +9.6% | None. |
| 12 | 95 | pass | PASS | 5,604 / 5,100 | +9.9% | None. |
| 13 | 93.5 | pass | PASS | 4,851 / 4,550 | +6.6% | The hook is the third appearance of the Debian story. The mechanism re-explanation was trimmed and the review-process angle kept (D6). |
| 14 | 94 | pass | PASS | 5,052 / 4,550 | +11.0% | Close to the ceiling. One quantum sentence (D3). |
| 15 | 92 | revise | PASS | 4,401 / 4,000 | +10.0% | Both gates are fixed: answer 4(c) now names the fake-public-key route (Trent, Ch 12), and the Poe citation title is corrected to "…Solved at Last". |

Front and back matter: preface 1,596 against about 1,700 (−6%); how-to-use 926 against about 850 (+9%); glossary 4,024; references 2,611; closing with index 2,354; answers 9,036 (no budget).
Total for the chapters: **76,206 words against 69,850 (+9.1%)**. That is about 267 prose pages against 249 planned (D1).

## 2. Checks run (whole book) and results

1. **Progressive knowledge.**
   - All 15 prerequisite strips point to the correct earlier chapters, in line with the concept map.
   - About 230 "Chapter N" cross-references were read in context. All of them point to the right topic, and every "you met X in Chapter N" was confirmed in the target chapter.
   - `<dfn>` terms defined in two chapters (key, cipher, confidentiality, certificate, non-repudiation) all follow the concept map's "first look, then in depth" pattern.
   - Early uses of later concepts all carry a gloss or a forward link. **Fixed:** ch07 used "certificates" and "digital signatures" without one, so glosses and links were added.
2. **Consistency.**
   - The series name is "Cryptography: Unlocked" everywhere (brand, footer, prose). There are no variant spellings.
   - Cast: Mallory appears before Ch 10 only as forward glosses (ch03) and in the how-to-use cast list. Trent first appears in Ch 12.
   - Terminology matches the glossary: certificate authority, end-to-end, one-time pad, Kerckhoffs's, pseudo-random, multi-factor, passkey.
   - Figures: numbering Figure N.k and ids `fig-N-k` are sequential in every chapter, and figure counts meet the minimums. Cross-chapter figure references (5.3 in ch12, 3.5 in ch14) are correct.
   - **Fixed:** the glossary entry for "Metadata" said it was introduced in Ch 14. It is now Ch 3 (#what-leaks), revisited in Ch 14.
3. **Retold anecdotes (fixed).** Each story is now told in full once and cross-referenced elsewhere:

   | Story | Full telling now in | Change in the other chapter(s) |
   |---|---|---|
   | Mary / Phelippes postscript | ch01 | ch02 hook trimmed; ch10 back-reference reworded |
   | LinkedIn 2012 | ch08 | ch01 cut to a short version pointing to Ch 8 |
   | ROCA | ch07 | ch09 cut to a short version pointing to Ch 7 |
   | Sony PS3 | ch06 | ch09 now cites Ch 6 |
   | Debian | ch06 | ch13 hook no longer re-explains the mechanism |

   - The closing index entry for "Salt" no longer lists Ch 1.
   - DigiNotar (ch05, ch10, ch12, ch13), Venona (ch02, ch13) and Netscape (ch06, ch12) already used distinct angles with explicit back-references, so they were kept.
4. **Exclusion list.**
   - No hits for HKDF, cipher suite, ACME, HSM, ML-KEM, differential cryptanalysis, or any RSA, DH or ECC formula.
   - AES, RSA, ECC and Diffie appear only as names, history (the 1976 and 1977 papers) or Volume 2 teasers.
   - "Handshake" in ch05 means the party-handshake count. In ch12 it appears only in the Volume 4 teaser.
   - HMAC appears only in the title of RFC 4226 in the references.
   - "Lattice" appears only in the FIPS 203/204 titles in the references.
   - ZKP, MPC and FHE appear only in the preface and closing series road-maps.
   - Padding oracle is limited to the ch13 foreshadow, the glossary and the road-maps.
   - **Fixed:** the ch07 research corner wording on the 270-digit factoring records.
5. **Banned AI phrases.**
   - No hits on any page. The single "harness" hit is the title of a real Cloudflare blog post.
   - "Journey" appears at most once per page.
   - Em dashes are within 1 per 150 words on every page.
   - "Unlock" in prose is literal (phones, locks, keys).
6. **Mechanical** (Python `-I`, html.parser), on all 22 pages:
   - Tags are balanced, ids are unique, checklist data-keys are unique, and every layer-toggle target and layer exists.
   - Every local href and #anchor resolves, and all four asset links are present.
   - There are no hex colours in any SVG (the `#cNN-…` matches are marker references), and no "course notes" or local paths.
   - The prev/next chain runs index → preface → how-to-use → ch01…ch15 → glossary → references → answers → closing → index.
   - Every chapter has the 12 blueprint steps in order, plus the opener, prereq, epigraph, at least 2 QR boxes and at least 1 layer-toggle.
   - Every chapter has at least 6 MCQs (2 per tier) with valid answer letters (spread a 25, b 22, c 22, d 24), 6–8 flashcards, easy, medium and challenging puzzles, and an answers link. Documented and hypothetical cases are labelled.
   - All 15 epigraphs are distinct.
   - No restricted or internal material is cited.

## 3. Files changed in this pass

ch01, ch02, ch07, ch09, ch10, ch13, glossary, closing (all within `book1/`). Every edit is word-neutral or a net cut, apart from the two short ch07 glosses.

## 4. Decisions needed from the authors

- **D1 Length.** Every chapter is 6–12% over target, which adds up to about 18 pages over plan. Options: (a) accept the length and treat the 270-page plan as including this; (b) commission a trim to about +5% per chapter, starting with ch07 (+11.6%), ch14 (+11.0%), ch04 (+10.8%), ch03 (+10.4%) and ch01 (+10.0%).
- **D2 Back matter.** The glossary (about 4,000 words, 139 terms) and references (about 2,600) are well over their 5-page allowances of about 1,400 words each. Answers (about 9,000) has no budget. Options: keep as is, shorten glossary definitions, or move answers online behind a QR.
- **D3 Quantum mentions outside the closing section.** There is one sentence each in ch04, ch07 (Shor teaser), ch09 and ch14, plus the preface road-map. The guardrail says "at most one sentence elsewhere". Read per chapter, this is compliant; read per book, three of these should go. Please rule on which reading applies.
- **D4 Ch 2 score.** Ch 2 is at 88, just under the 90 pass band. Approve a short author pass on the reviewer's minor items, or accept 88 as "Good".
- **D5 Very recent facts.** The ch07 factoring records (RSA-260, Sep 2026; 270-digit numbers, Sep and Nov 2026, not peer-reviewed) and NIST SP 800-63B-4 (ch11) should be rechecked at copy-edit time.
- **D6 Ch 13 hook.** It still opens with the Debian story, now told for a third time (from a new angle). Keep it, or choose a fresh hook (for example Heartbleed, which is currently told only in ch13).
- **D7 Answers source of truth.** `book1/_parts/answers-chNN.html` and `answers.html` differ in their heading wording (the assembly step normalised them). Content fixes were applied to both earlier. Decide whether `_parts/` is kept as the source or retired.
- **D8 Not re-verified in this pass.** The authors' original specification HTML was not re-read line by line; the binding guardrails were used instead. Facts in the chapters were not re-checked beyond the reviewer gates, the items listed above and the web check of the 2026 factoring records.
