# Book 1 fix pass: report

Date: 2026-12-06. Scope: the 14 chapters, 3 appendices, `book1/index.html` and the blueprint `book1.html`.

## Result in one paragraph

All 17 manuscript pages were verified as `fixed` by their reviewers. The surrounding pages were then synced to the manuscript, and the markup checks below pass on all 19 pages (17 manuscript pages, the index and the blueprint). One thing could not be met: the 145 to 155 page target. The manuscript is roughly five times longer than planned (about 800 print-page equivalents against 152). That needs an author decision, not an edit.

## Per-file status

| File | Verifier verdict | Still open (author or another file's owner) |
|---|---|---|
| ch01 | fixed | Fixture date `exp=20261210` is a real date in code; ch05 uses the same value, so the chapters agree. Make it relative only if you want fixtures free of dates too. |
| ch02 | fixed | The opening still calls the opaque handles "a stopgap" (and a listing is headed "the Friday stopgap"), against decision 3. Rust `tmlint` listing not compiled (no cargo). Appendix C's lab folder layout differs slightly from ch02's flat `b1-ch02/`. Course-note lines were re-added once by another process; none are present now. |
| ch03 | fixed | None. |
| ch04 | fixed | FIPS 198-1 and SP 800-224 status could not be confirmed final or withdrawn (hedged in the text); re-check before print. Rust snippets not compiled. |
| ch05 | fixed | Rust, Go XChaCha and PyNaCl snippets not run (no cargo, libraries not installed); read against current APIs only. |
| ch06 | fixed | Opening scene is labelled "Week 7, Monday", but ch05 ends in Week 4 and ch06's own text says "four days"; it should read Week 5. Re-check the "Week 8 Friday" closing scene and ch07's timing against that. |
| ch07 | fixed | None. |
| ch08 | fixed | Says "Month 2", which fits only if ch03 to ch07 are weeks 3 to 7; ch10 says month 3. Calendar needs one pass. The lab's `assert` tripwire disappears under `python -O` (accepted, lab only). |
| ch09 | fixed | Appendix C's compose entry builds `./services/b1-09-edge`; confirm its source is printed in Appendix C, otherwise ch09's own Go or Rust server is the fallback. |
| ch10 | fixed | Opening says the carrier client is "from last month"; ch09 says three weeks. Change to "three weeks ago" or similar. |
| ch11 | fixed | Lab pins `pyjwt[crypto]>=2.14.0`; Appendix C pins `>=2.15.1`. Raise ch11 to match. Appendix C's compose description does not mention ports 8112 and 8113. Course-note lines were re-added once by another process; none are present now. |
| ch12 | fixed | None. |
| ch13 | fixed | CADR-B1-17 is Proposed and is an extra beyond decision 11 (which asked only for -15). It is registered in the blueprint; keep or merge it into -15. |
| ch14 | fixed | None. A key-compromise runbook is now present (decision 11). |
| appendix-a | fixed | Tag legend defines "Proposed", but no row uses it (cosmetic). Lab runnability rests on Appendix C. |
| appendix-b | fixed | None. |
| appendix-c | fixed | Third-party image tags (caddy 2.8, vault 1.18, step-ca 0.27.5, mitmproxy 11.1.2) are older release lines by Dec 2026; an instruction to bump them before pinning digests was added, versions not changed. |

Items from the verifier outcomes that are now resolved: the CADR-B1-15 clash (Appendix C now cites -15 as secret custody, -16 is the range, -17 is ch13); the missing key-compromise runbook in ch14; the blueprint's old lab and CADR tables; the "repository is forthcoming" wording in ch04, ch05 and ch07; real calendar dates in ch03 and ch04.

## What was synced in this step

**Blueprint (`book1.html`)** regenerated from the manuscript:
- Lab catalogue: 17 rows (LAB-B1-00 to -14, Practice exercise A, LAB-B1-B), IDs and titles as printed in the chapters. Danger callout rewritten for the labs that have attack steps.
- CADR table: 17 records (-01 to -17) with manuscript titles, status, owner and review trigger. The two stale full CADR cards were retired in favour of pointers to ch05 and ch08.
- Figure plan: 138 figures with manuscript numbers and titles (plus blueprint-only Figure 0.1). Chapter blocks list their own labs, CADRs and figures. The on-page preview diagrams were renumbered P1 to P5 so they no longer clash with chapter figure numbers.
- Page allocation now shows planned and estimated pages side by side; pills, appendix cards, chapter links and cross-book table (HKDF now under ch04, key custody under ch03) updated; `nexacrypto` changed to `nexacrypt`; the "course notes" reference list and local paths removed; the approval gate replaced by the twelve resolved decisions, marked as defaults awaiting confirmation.

**Index (`book1/index.html`)**: computed reading times (230 words a minute for prose plus a skim of the code, labs excluded, rounded to 5 minutes; about 21 hours in all), chapter hooks rewritten from each chapter's actual opening, a first-read route box (beginner, developer, expert), a cast and systems glossary (people, systems, CADR and lab terms, with the chapters where each appears), full titles in the progress checklist, and the stale epigraph replaced with chapter 1's.

**Chapters touched in this step (small, mechanical):**
- `≈ N min read` in each opener now matches the index (previously 45 to 75 minutes; real figures are 65 to 90).
- Prev/next labels in ch01 and ch03 now use chapter 2's full title.
- "Author's course notes" Sources lines removed from ch08, ch09, ch10, ch12, ch13 and appendix-a (21 lines). They were still present after the fix pass.

## Checks (Python `-I`, over all 19 pages)

Passed on all 19: `html.parser` tag balance; local links and nav links resolve to existing files; `../assets` references exist; in-page `#` anchors and cross-page fragments exist; unique ids per page; `ul.checklist` `data-key` unique and present; every layer-toggle target exists and has each of its layers; no "course notes", `C:/`, `C:\` or `courseDoc`; no hex colours inside any `svg`. Prev/next chain from the index through Appendix C to Book 2 is consistent. The checker was self-tested against a deliberately broken file.

Not checked: that code listings run (Rust never compiled; see the table), and external URLs.

## Needs the author

1. **Length.** The 145 to 155 page target cannot be met. Estimated 796 pages (chapters about 675, appendices about 113, plus planned front and back matter), against 152 planned. Decision 9 accepted "longer" without a limit. Choices: accept about 800 pages, split the book, move long lab listings online, or trim. The blueprint page states this plainly; reword once you decide.
2. **Story calendar** (decision 4). ch06 label (Week 7 should be 5), ch08 "Month 2" against ch10 "month 3", and ch10's "from last month" against ch09's "three weeks". Needs one pass over ch06 to ch10.
3. **ch02 "stopgap" wording** against decision 3 (no stopgap token ever shipped).
4. **ch11 PyJWT floor** (2.14.0 against Appendix C's 2.15.1).
5. **Region labels**: ch02 says primary ap-south-1 with eu-central-1 as replica; ch04, ch09, ch11 and ch12 use eu-central-1 in places. Pick one.
6. **CADR-B1-17**: keep as a ch13 application of -15, or merge it into -15.
7. **Appendix C**: confirm the b1-09-edge source is printed; refresh third-party image versions; mention ports 8112 and 8113.
8. **Standards to re-check before print**: FIPS 198-1 and SP 800-224 status; Rust listings across ch02, ch04, ch05 (none compiled).
9. **Decisions 1 to 12** are applied as defaults. None is marked confirmed; the checklist on the blueprint is blank for you.
10. **Blueprint outlines**: learning objectives, section outlines and scenarios in the chapter blocks of `book1.html` are the original plan, not regenerated. They are marked as such; the chapters win.
11. **Course-note lines still exist in Books 2 to 5** (`book2.html` 8, `book3.html` 9, `book4.html` 9, `book5.html` 6). Out of scope here.
12. **Regression risk**: another process re-added course-note lines to ch02 and ch11 once during the pass. Re-run `grep -c "course notes"` across `book1/` after any further automated edit.
