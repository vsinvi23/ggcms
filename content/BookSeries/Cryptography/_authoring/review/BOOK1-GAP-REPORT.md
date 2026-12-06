# Book 1 Gap Report (merged editor-in-chief view)

Date: 2026-12-05. Sources: seven reviewer write-ups in this folder (coverage, human-voice, ramp, tech-a, tech-b, tech-c, visual-interactive). Manuscript files were not edited. Several chapters were being edited by another process during review; items marked VOLATILE should be re-checked before fixing.

## 1. Verdict and per-dimension health

**Verdict: strong draft, not ready to ship.** The cryptography is largely accurate and the art is good. It is held back by (a) labs the reader cannot run, (b) a handful of technically wrong or non-reproducing teaching claims, (c) a visible template and voice pattern that reads as generated, (d) an ineffective beginner-to-expert ramp, and (e) a broken checklist and mobile layout.

| Dimension | Health | One-line reason |
|---|---|---|
| Technical accuracy ch01-05 | Green | All code ran; one real design flaw (webhook replay store), small slips |
| Technical accuracy ch06-10 | Amber | KMS-held X25519 HPKE impossible as described; pepper-in-KMS design; stale standards statuses; monitor threshold |
| Technical accuracy ch11-14 | Amber | JWT verifier does not do what the text claims; FIPS path mis-specified; ch14 headline bug does not reproduce |
| Coverage vs master prompt | Amber | Breadth good, but labs cannot be run; blueprint IDs stale; threat model not reused; secret custody missing |
| Human voice | Amber/Red | Sentences are fine; structure and repetition give it away by ch05; scaffolding leaks into text |
| Ramp and story | Amber/Red | Ramp is flat (same mix x14); continuity breaks at chapter joins; calendar impossible |
| Visuals and interactivity | Amber | Art strong; checklists and flashcards render broken; phones scroll sideways; quiz keys guessable |

## 2. Critical issues (wrong or dangerous technical content, broken markup)

No wrong algorithm recommendation was found. The items below would mislead a reader who copies the code or design, or break the page.

1. **ch04 webhook verifier loses legitimate retries.** The replay record is written inside `verify()` before the handler does work, so a provider retry after a 5xx reuses the webhook id and is rejected. A payment-releasing event can be lost permanently, in code the chapter calls "close to what NexaSphere shipped". Retries and idempotency are never mentioned.
2. **ch06 KMS-held X25519 HPKE key is not buildable as described.** AWS KMS ECDH supports only NIST curves; Ed25519 is signing only. Libraries take the private key in-process. The CADR mitigation "KMS custody" is therefore unsupported.
3. **ch08 pepper design sends plaintext passwords to the KMS** (HMAC(pepper, password) done by NexaKMS) on every login. This contradicts the chapter's own "plaintext passwords never reach logs, traces, analytics" item and adds a login-path dependency.
4. **ch11 Python JWT verifier does not do what text, Fig 11.7 and CADR promise.** `PyJWKClient` refetches JWKS on every unknown kid with no throttle (amplification vector), and the claim that PyJWT binds the JWK `alg` to the token `alg` is false for the pinned 2.10.x.
5. **ch11 negative tests pass for the wrong reason.** The `alg:none` test has no kid, so it fails at key selection, not alg pinning. Fixtures and the monkeypatch are undefined.
6. **ch12/ch13 FIPS guidance is mis-specified.** FIPS 140-3 needs the module to generate the GCM IV; Go's `cipher.NewGCM` errors under `fips140=only`. ch12's own helper would break, AES-SIV is not an approved mode yet is recommended for a service that must be FIPS, and "one file change" is wrong.
7. **ch14 headline demonstration does not reproduce.** The planted bug triggers only when `len(ctx) < 16`, but the test contexts are 19 and 21 bytes, so `test_wrong_context_fails` passes against the buggy code. Two KATs (Python HKDF, Rust Ed25519) call the libraries directly, not the wrapper, so they cannot catch the regression the chapter describes.
8. **ch10 (and ch09) certificate expiry monitors fire on every healthy short-lived cert.** Fixed 21-day WARN against 7-day and 72-hour leaves and 47-day public certs. ch09 says 30/21/7, ch10 says 21/7.
9. **ch10 revocation overclaim.** "Desktop browsers would have learned within hours through pushed revocation sets" is true only for Firefox CRLite at best; Chrome CRLSets are a curated subset, Safari has none.
10. **Stale standards statuses (Dec 2026).** NIST IR 8547 is final (27 Oct 2026) and broader than the draft wording; WebAuthn L3 is a Recommendation (Aug 2026); ch06 cites a draft where RFC 10024 exists (ch09 already cites it correctly).
11. **ch05 Go vs Python token decoding disagree.** Go `Strict()` still accepts embedded CR/LF; Python and Rust reject. "One spelling per token" is false across languages.
12. **Broken markup: lab checklists and flashcards.** `ul.checklist label` and `.flashcard .back` are `display:flex` with mixed text and `<code>`, so 109 of 169 checklist items and 11 flashcard backs render as ragged columns. Every page scrolls horizontally on a 390 px phone (up to 1475 px).

## 3. Major gaps vs the master prompt

1. **Labs cannot be run.** Appendix C describes `labs/b1-chNN/` and `./services/b1-*`; none exist. Helper artefacts (`lenext.py`, `timing_probe.py`, `gen_users.py`, `splice.py`, mock KMS, `seed_search.py`) are never shown.
2. **Lab names, ports and paths contradict Appendix C** (e.g. `promo-svc-replica` vs `b1-03-promo:8103`; `legacy-rates:8404` vs `b1-04-webhook:8104`; `telemetry-faulty`, `legacy-label-signer`, `partner-client-lite`, `edge-lite` absent from compose; folder paths `labs/b1-ch02`, `labs/ch07`, `book1/lab13` vs `labs/range/compose.yaml`).
3. **Blueprint IDs stale.** Blueprint has 16 labs and 13 CADRs; manuscript has 14 labs plus LAB-B1-00 and 14 CADRs, with most IDs now pointing at different things (CADR-B1-02, -05, -08, -10, -11; LAB-B1-05, -10).
4. **Threat model not reused after ch02.** STRIDE appears in ch02 only; TB1..TB5 and persona IDs vanish; "root cause" and "secure design" steps are implicit.
5. **Service key custody is never taught** (secret zero, CI/CD and container secrets, key-file modes, Git leaks, rotate-then-rewrite). No CADR; no secret-scanning gate in ch14's CI. ch13 forum helper has a default secret in `os.environ.get`.
6. **Ramp collapses after ch01** (see section 5).
7. **Narrative/CADR integrity.** CADRs are uniformly "Accepted", mostly without owner, date, review-by or supersedes; three envelope header formats (ch05, ch12, ch13) have no migration story.
8. **Provenance tags sparse.** Proposed and Experimental never used; ch01, 02, 13, 14 have no tags. Edu/prod labelling is per chapter, not per listing.
9. **Smaller coverage holes:** expiring signed URLs promised in the ch02 Sharing row but never built; JSON canonicalisation (JCS RFC 8785, RFC 9421) absent; no key-compromise runbook or SP 800-57 key states; backup and restore only conceptual; memory hygiene/zeroisation nearly absent; browser/JVM/mobile crypto only in tables; clock trust for certificates not covered; non-canonical base64 pitfalls not tested in ch14.

Other technical slips (minor): ch05 sample `exp` is a year before story date; ch01 Python `unseal()` raises ValueError not InvalidTag on short input; ch02 Fig 2.6 puts IDs in AAD, contradicting R-07; ch02 `ParcelOrder` repr still leaks; ch03 lists `randomUUID()` as a secret source; ch01 "minutes" should be "seconds"; ch03 lab runtime claim optimistic; region inconsistency (eu-central-1 vs ap-south-1); ch06 key_id hash input undefined; ch06 Bouncy Castle version unverified; ch07 amount unit; ch08 Alwen-Blocki citation (2017), "ten billion an hour" should be per second; ch11 sample token expired and wrong aud, Ed25519 key published early, service-token key in the same JWKS, 24 h overlap rationale and figure scale, reason codes not in code, iat and typ handling differ across tabs; ch12 CADR/code/context mismatch, HKDF info ambiguity, hex-dump grep false positives, GCM-SIV remark, uncompilable Go snippet, deterministic encryption rotation limit; ch13 Aes256Gcm accepts non-32-byte keys, Go `active` not validated, ECDSA encoding row garbled, forum helper changes identity between sections; ch14 semgrep not installed in workflow, Wycheproof ivSize filter, ECB rule missing, KeyError review comment untied to code.

## 4. Human-voice problems

The sentences are good (no banned-word hits, near-zero body em dashes). The fingerprint is structural and cumulative.

Patterns: eight chapters end with "colleague arrives, Priya says Bring X on Monday"; 13 of 14 chapters open with a Priya aphorism in the same shape; "I have seen this in three companies" in 9 chapters; about 50 of 115 figures followed by a "Look at / Read the / Count the" paragraph; colon and semicolon chains replacing dashes; every chapter stamped from one box template; reused similes and gags; announced enumerations and "not X, it is Y" constructions; Priya lectures up to 73 words while Kabir cues her. Editorial scaffolding leaks: "the author's course notes" in prose, a ch11 callout, and about 70 Sources lines with local paths and .docx names.

### The 5 worst passages and rewrites

1. **Closing hook template (ch03, 04, 05, 06, 10, 11, 12, 13).**
   Quoted: "He was packing up when Tomás Reyes leaned over the partition with a laptop and a worried look." ... "Monday, Kaveri room. Bring paint." / "Bring the penguin." / "Bring tea on Monday."
   Rewrite (ch05): end on an artefact. *The calendar invite arrived at 18:52: "Order links, round two. Kaveri room." Kabir accepted it, then reopened the diff he had said was finished and added a test for the byte he had not flipped.*

2. **Stock authority formula (ch01, 04, 05, 06, 07, 08, 09, 12, 13).**
   Quoted: "I have seen this exact pattern in three different companies."
   Rewrite: keep one defensible, concrete anecdote; cut the rest. *The worst one I reviewed had the key in a comment above the line that read the key from the environment.* Never repeat the number.

3. **Course-notes leakage (ch10, ch11, ch14, all Sources).**
   Quoted: "The author's course notes have a tidy summary of certificate 'kinds'..." and "The author's course notes carry a 46-item checklist".
   Rewrite: *I keep a checklist of 46 items; this is the short version.* Delete the ch11 "A note on the author's course notes" callout and every "Author's course notes: ..." Sources line.

4. **Bumper-sticker epigraph (ch10 and ch11, ch13/ch14 echo).**
   Quoted: ch10 "A certificate is a promise with a date on it." / ch11 "A token is a promise someone else made about you." / ch13 "Nobody gets fired for calling AESGCM. People get paged for the forty lines they wrote around it." repeated in ch14 dialogue.
   Rewrite (ch07): replace with an in-world artefact, `payments-svc refund approved amount=38400.00 sig=OK 03:47:02`. Keep Priya aphorisms for at most three chapters.

5. **Moral-stating closers (ch01, ch14).**
   Quoted: "felt something he had not felt about his college project: that he understood not just what the code did, but what it promised." and "You now have everything you need to read those findings the way a defender should: as review comments with a failing test attached."
   Rewrite (ch14): stop one sentence earlier. *He opened the first finding, wrote the failing test, and watched it go red for the right reason.*

Dialogue example to fix: ch03 Priya's 73-word getrandom speech. Cut to 1-3 sentences, let Kabir guess wrong ("They're different files, aren't they?"), move the rest to narration or a figure. ch12 "Encrypted against whom?" is the model.

## 5. Ramp and story issues

- **Flat ramp.** Level 1 is 28% of ch01, 11% of ch02, 16% of ch03, 6% of ch04 and about 10-13% thereafter; every later chapter repeats roughly 12/35/25/25. ch14 is 62% Level 3.
- **Level jumps early.** ch02 has a three-language non-crypto threat-register linter (`tmlint`) mid-chapter and requirement R-19 (crypto-shredding) before envelope encryption exists. ch03 teaches SP 800-38D nonce strategy and the birthday bound before AES-GCM (ch05), which then re-teaches the same table.
- **ch05 assumes undefined terms.** XOR is never defined in the book; H and J0 undefined; GHASH polynomial in "Level 2". ~700 words re-teach ECB leakage already done in ch01.
- **Badges not monotonic.** ch09 key schedule under Level 2; ch12, ch08, ch14, ch07 out of order; one badge spans thousands of words.
- **Journey bar is decoration.** Identical markup in all 14 chapters, all four segments "on", no JS.
- **Continuity breaks.**
  - ch04 closing says tagged stopgap tokens "went out at 20:10"; ch05 says Priya waved the idea away and every /o/ link is a random handle; ch01 and ch02 chose opaque handles (VOLATILE).
  - ch08 ends on the InsecureSkipVerify discovery; ch09 replays it with Kabir back to "It's still HTTPS, so how bad can it be?".
  - Calendar: ch03 is 23-27 November, ch06 log says 14 December, ch09 is "three weeks later", yet ch09/ch10 stage Black Friday (27 Nov). "second week" (ch11) vs "second month" (ch10); `partner-reports` vs `partner-integration-svc`. "First year" promised, ch13 says three months.
  - ch01 "Tomorrow we follow one parcel" vs ch02 opening Saturday after Friday fix; ch03 promo-complaint dating.
- **Kabir relapses** on drilled rules (zero IV as GCM nonce in ch13, ch12 helper with no AAD).
- **ch04 order.** The webhook mystery is not resolved until about 230 lines in, behind hash internals.
- **Beginner friction in ch01.** No "how to read the code tabs" note; PKCS#7, IV, CSPRNG, TLS undefined; CVE-2022-21449 before signatures exist.
- **Story-free runs** of 1,400-2,200 words in Level 3/4 of ch02, 04, 05, 10, 12, 13.
- **Length.** About 8,000-10,000 prose words per chapter vs a 5,500-8,000 target; reading times and "~150 pages" understate it. No links from chapters to Appendix B or C.

## 6. De-duplicated fix checklist (priority order, with files)

**P0: correctness and broken rendering**
1. Wrap checklist label text and flashcard back content in a single `<span>` (all 17 pages: ch01-ch14, appendix-a/b/c); fixes flex columns and most mobile overflow.
2. ch04: make replay store two-state or handler idempotent; add retry paragraph and test.
3. ch11: wrap or replace `PyJWKClient` with throttled/stale-on-error refresh; correct the JWK `alg` claim; fix `alg:none` test and show fixtures; add unknown-kid fetch-count test.
4. ch14: make planted-bug threshold and contexts consistent so the named test fails; route HKDF and Ed25519 KATs through the wrapper.
5. ch06: resolve KMS custody (P-256 DHKEM with KMS adapter, or name the real protection); update CADR, production guidance, takeaways.
6. ch08: move pepper to wrap the Argon2id output (or state the KMS sees passwords); align Level 3 migration and CADR.
7. ch13 and ch12: rewrite FIPS paragraph (module-generated IV, `NewGCMWithRandomNonce`); add FIPS warnings to ch12 helper and deterministic section; reconcile AES-SIV; fix "one file".
8. ch10 and ch09: lifetime-relative expiry monitor (Python, Go, Rust) and one alert policy.
9. ch10: correct revocation claim (CRLite vs CRLSets vs Safari).
10. ch06, ch07, ch08: update NIST IR 8547, WebAuthn L3, RFC 10024 statements and sources.
11. ch05: reject CR/LF in Go decoder (or re-encode and compare); add cross-language test.

**P1: coverage and structure**
12. Appendix C and ch03, 04, 05, 07, 08, 09, 10, 11, 12, 13: ship the labs repo or declare it forthcoming and inline vulnerable services; one naming pass with compose as authority; add missing services.
13. book1.html blueprint: regenerate lab and CADR tables from manuscript.
14. ch03 (or ch13) plus new CADR-B1-15: service key custody and secret hygiene; secret-scanning step in ch14 CI.
15. ch03-ch14: add a 3-line Threat card and a Root-cause subheading per incident chapter.
16. Fix continuity: ch04 closing and ch05 opening (single token history); ch08 close vs ch09 open; calendar/dates across ch03, 06, 09, 10; ch10/ch11 "second week/month" and repo name; ch01/ch02/ch03 day joins.
17. Rebalance ramp: move ch03 nonce/birthday material to ch05; move `tmlint` out of ch02 body; add XOR primer and define H/J0 in ch05; trim ch05 ECB re-teach; re-badge ch09 key schedule, ch05 GHASH, ch04 internals; make badges monotonic.
18. ch04: resolve webhook mystery right after the three promises.

**P2: voice**
19. Vary or cut closing "Bring X on Monday" in at least 5 of 8 chapters (ch03-06, 10-13).
20. Replace 9-10 epigraphs with artefacts; limit Priya aphorisms to three chapters.
21. Delete ch11 "author's course notes" callout; rewrite prose mentions in ch10, ch11, ch14; strip all "Author's course notes" Sources lines.
22. Remove the "three companies" formula (ch01, 04-09, 12, 13) or make each a distinct concrete anecdote.
23. Halve the "Look at/Read the" figure openers; shorten Priya turns; cut moral-stating closers (ch01, ch14); retire recycled similes and gags.
24. Vary chapter form (skip CADR/quiz in some chapters); convert semicolon chains to bullets.

**P3: technical polish and visuals**
25. ch01 `unseal()` length check; ch01 "seconds"; ch02 Fig 2.6 text and `ParcelOrder.__repr__`; ch03 `randomUUID`, lab runtime; ch05 sample exp; region consistency (ch02-ch04).
26. ch06 define key_id/fingerprint input; verify Bouncy Castle version; ch07 amount label; ch08 Alwen-Blocki cite and per-second rate.
27. ch11 sample token, Ed25519 dates, separate service-token JWKS, 24 h rationale and figure, reason-code mapper, iat/typ alignment.
28. ch12 CADR/code/context alignment, HKDF info length-prefix, lab grep, GCM-SIV remark, Go snippet, deterministic rotation limit.
29. ch13 Aes256Gcm key length check, Go `active` validation, ECDSA encoding row, single forum-helper file; ch14 semgrep install step, Wycheproof ivSize, ECB rule, KeyError comment.
30. Add: ch05/ch14 non-canonical base64 box and test; key-compromise runbook (ch14); SP 800-57 key states; backup/restore example (ch12); memory hygiene note; JCS/RFC 9421 paragraph (ch07); expiring signed URL (ch04) or fix ch02 table; browser crypto box and clock note (ch10).
31. CADR headers (status, owner, date, supersedes); header-format migration note; per-listing edu/prod labels; add Proposed and Experimental tags.
32. Visual: nudge about 17 figures with line/label collisions; mutually exclusive toggles for bad/good pairs; tooltip content repeated in discussions or made focus/tap accessible; SVG min-width scroll wrapper on phones; normalise chapter-nav labels; replace `language-text` class; vary or replace third nonce-reuse widget.
33. Quizzes: randomise correct positions per chapter; equalise option length in 81 of 93 questions.
34. Ramp tooling: make the journey bar real (scroll-tracked plus book-level strip); real reading times and page count; first-read route on index; link Appendix B/C mentions; add cast/systems glossary; one story beat in each long Level 3/4 stretch; recurring cast figures.

## 7. Decisions only the author can make

1. Ship the labs repository, or publish the book with labs marked forthcoming and inline vulnerable services?
2. Is the blueprint or the manuscript the authority for lab and CADR numbering (freeze one)?
3. Which token history is canonical: did readable stopgap tokens ever ship (ch04/ch05)?
4. Story calendar: keep real dates and re-time the plot, or move to relative weeks? Is Kabir's span three months or a year?
5. Which "I have seen this" anecdotes are real and defensible?
6. Is the FIPS path in scope for Book 1 (and is deterministic encryption allowed there), or deferred to Book 3?
7. KMS-held X25519 HPKE: switch to P-256 DHKEM, or document the limitation?
8. Pepper design: KMS wraps the Argon2id output, or in-process pre-hash?
9. Accept a longer book (8-10k words per chapter) or cut to the 5,500-8,000 target; moving ch03 nonce material and ch02 `tmlint` out.
10. How many chapters keep the Priya epigraph and the "Monday" hook, and which is the final form of chapter template (is CADR/quiz mandatory in every chapter)?
11. Is a new CADR-B1-15 (secret custody) and a key-compromise runbook added to Book 1, or deferred to Book 3?
12. Remove all references to course notes and local paths from Sources, and which sources to keep as public citations.
