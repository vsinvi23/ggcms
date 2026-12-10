# Cryptography: Unlocked, Volume 2: The Engineering (framework v0)

This folder holds the framework for Volume 2: structure, rules, placeholders and checks. It contains no finished chapter. Volume 1 (`../book1/`), its authoring folder (`../_authoring/`), its exports (`../export/`) and the specification (`../Specification and details/`) were not changed.

## What exists

```
volume2/
  README.md                         this file
  _authoring/
    VOL2-GUARDRAILS.md              rules: identity, scope, budgets, 12 steps, scorecard, hard gates, checklist
    VOL2-SPEC-MAP.md                spec row -> chapters, parts, page targets, concepts, boundaries
    tools/check_book2.py            validator: parse, tag balance, duplicate ids, links and fragments, blueprint order, footer
  assets/
    book.css, book.js, unlocked.css, widgets.js    copied unchanged from book1/assets
    COVER-NOTE.txt                  placeholder note: no Volume 2 cover yet (cover-vol1.jpg deliberately not copied)
  book2/
    index.html                      contents: 6 parts, 18 chapter cards, back matter, reading checklist (key v2-reading)
    preface.html                    placeholder prose; audience and volume map from the spec
    how-to-use.html                 the twelve steps, boxes, code and lab rules, reading paths, cast
    ch01.html ... ch18.html         one page per chapter, same skeleton as Volume 1
    glossary.html                   planned terms by chapter (checklist, not definitions)
    references.html                 candidate sources, all marked "to verify"
    answers.html                    assembled from the 18 fragments
    closing.html                    index placeholder; what comes next (Volumes 3 to 5)
    _parts/answers-chNN.html        one answers fragment per chapter (placeholders)
```

Checks run on the current files: 43 HTML files, 0 problems (parse, tag balance, duplicate ids, every internal link and fragment, blueprint order, footer, QR count), 100 external links not fetched, 347 TODO markers. Re-run:

```
python -I volume2/_authoring/tools/check_book2.py
```

The validator's root path is hard-coded to this machine. The generator that produced the framework was a one-off and is not kept in the folder; the chapter structure is fixed in the HTML and in `VOL2-SPEC-MAP.md`.

## What is real and what is placeholder

Real (taken from the spec, or a framework decision that is flagged as one):
- Volume title, subtitle, level, audience, page target (350 to 400), 18 chapters, the 13 topic rows and their split into 18 chapters.
- Part structure, chapter working titles, chapter order, page and word budgets, figure minimums.
- Learning outcomes and "new words" in each chapter's prereq strip. These are planned goals, not facts; the author confirms them.
- Navigation, footers, checklists, and cross-references between chapters, answers and glossary.

Placeholder (author must write, verify or record):
- Every section body in all 18 chapters: each has a `<!-- TODO: author content (Vol 2 Chx, section n, word budget X) -->` comment, a learning-goal line from the spec, and a small placeholder paragraph.
- Epigraphs, opening questions, analogies, figures, equations, worked examples, real-world cases, quizzes, puzzles, interview questions, flashcards, summaries and reveals.
- Code listings. Each is a commented stub, not runnable code yet.
- QR boxes: two per chapter, each reading "link to be assigned". No URLs are invented.
- Glossary definitions, answer solutions, index entries.
- References: every entry is a candidate with a "to verify" mark. None is cited as verified.
- The preface and closing prose marked [TODO], and the "authors to be confirmed" line on the index.
- Footers say "Manuscript draft v0 (framework)". No dates or copyright years are set.

## How to build the manuscript

The book is built chapter by chapter. Each chapter passes through four roles, and no role edits another role's output. Use separate agents for each role where the work is large. A single author can run the whole cycle for one chapter.

Order of work: Part I first (ch1 to 4). It sets the voice, the figure style and the code conventions for the rest. After Part I passes, the other parts can run in parallel, one chapter per author, because each chapter file is separate. The glossary, references, answers and index are assembled last by one integrator.

1. **Research (one brief per chapter).** Read the chapter's row in `VOL2-SPEC-MAP.md`, the rules in `VOL2-GUARDRAILS.md`, and the primary sources listed in the chapter's "reading" placeholder. Output a source-backed brief: questions to answer, primary sources (FIPS, NIST SP, RFC, peer-reviewed papers, library documentation), each fact marked verified or unverified, disagreements between sources, and what to avoid. The brief is not publishable prose.

2. **Author (one chapter file).** Write into a temporary copy of `book2/chNN.html`, keeping the 12 blueprint sections in order. Stay within ±12% of the section budgets in the TODO comments. Record every code run: interpreter or JDK version, command, output, and the known-answer source. Write the chapter's `_parts/answers-chNN.html` and the glossary terms. Do not touch other chapters or the shared pages.

3. **Cross-verify (technical, read-only).** A reviewer who did not write the chapter recomputes every number, worked example and test vector with `python -I` or the JDK, checks each standard number, RFC, status and date against the primary text, and checks the boundary rules (section 4.3 of the guardrails). The reviewer returns a list of findings with exact locations. Reviewers do not edit.

4. **Editorial review (read-only).** A second reviewer, not the author, reads the chapter for flow, jargon, the "explain like I'm 10" climb, the word budget, quiz and puzzle alignment, teaser placement and voice (guardrails section 9). Same rule: findings only.

5. **Revise and score.** The author applies the findings and re-scores on the 100-point scorecard. The chapter passes at 90 or more with no hard-gate failure (guardrails section 14). Then run the validator, sync the satellites (summary, quick revision, flashcards, quiz, answers fragment, glossary, references, "new words" strip), and run the validator again.

6. **Integrate.** One integrator updates `answers.html`, `glossary.html`, `references.html` and the index checklist from the fragments. Then the whole book gets the six-lens review (audience, publisher, cryptography expert, storyteller, user experience, market researcher) as read-only agents. The merged report goes to the authors.

7. **Export (later).** Only after every chapter passes and the validator reports zero problems. Export is outside this framework.

Practical rules for the agents:
- Never edit `book1/`, `_authoring/`, `export/` or `Specification and details/` from a Volume 2 task.
- Never invent a URL, a date, a statistic, an incident or a quotation. Use the candidate lists, verify, then cite.
- Never cite material marked for internal distribution, client-confidential reports, commercial book text or course notes.
- Use the `v2-` checklist keys and `../assets/` paths in every new page.

## Open decisions

These are not resolved in the spec. Each has a default that the framework uses until the authors decide.

1. **18 chapters from 13 topic rows.** Default: five themes split in two (T5, T6, T7, T8, T13), as in `VOL2-SPEC-MAP.md` section B. The same pattern (more chapters than rows) appears in Volumes 3 to 5, so the rows look like themes. Confirm.
2. **Six parts.** Not in the spec. Default: as proposed in section C.
3. **Chapter page budgets.** The spec gives only the 350 to 400 total. Default: the split in `VOL2-SPEC-MAP.md` section D, which totals 350 chapter pages plus about 24 front and back matter.
4. **Words per page.** Default: 285, Volume 1's density. Volume 2 has more code and more figures, so the real density may be lower. Decide after the first pilot chapter.
5. **BLAKE variant.** Default: BLAKE2 (RFC 7693) as the main design, BLAKE3 mentioned as separate. The spec says only "BLAKE".
6. **Modes of operation and padding mechanics.** Default: in scope (ch5, ch6), because the AES row cannot be taught without them. Padding attacks stay in Volume 3.
7. **Third-party Python packages.** Default: standard library first; the `cryptography` package only where a chapter names it and records the version tested.
8. **Listing length.** Default: 40 lines (Volume 1 allowed 25). Confirm, since it affects every practical section.
9. **Answers page budget.** The spec gives none. Default: compact, unbudgeted, as in Volume 1.
10. **Volume 2 authors.** The series authors are listed in the series spec. Default: "to be confirmed" on the index, no author line in the book.
11. **Cover.** None in the spec. Default: no image; `assets/COVER-NOTE.txt` holds the placeholder. Cover principles are in `Cover_Design.html`.
12. **Two missing spec images.** `Vol. 2.html` embeds two images (`image_1236175998_0.jpg`, `_1.jpg`) that are not in `resources/`. Their content is unknown. Ask the authors for the originals, because they may show the intended Volume 2 design.
13. **Cross-volume references.** Default: plain-text references ("Volume 1, Chapter 7"), with no links into `book1/`, because the volumes may ship separately.
14. **Java version floor.** Not in the spec. Default: the JDK standard library, with the version named in each chapter. Pick one floor for the whole volume.
15. **Working chapter titles.** Derived from the spec's topic rows. The authors may prefer other titles.
16. **Scope edges.** Confirm the boundary table (guardrails section 4.3), in particular: constant-time comparison as an implementation note (Volume 2) versus side-channel theory (Volume 3); password hashing (KDF mention in ch12, storage in ch17); and whether ch14 should include a short libsodium section at all.
