# Editor fix list: Cryptography Unlocked, Volume 1 proof (427 pages)

## Summary

Eight editor reviews covered p001 to p427. Their findings are merged below into 12 global fixes (CSS, layout and content rules) and one per-page list sorted by page. Most visible problems come from a small number of print rules, so fix the globals first, re-render, then work through the per-page list.

Severity key:
- **High**: visible in print and wrong or blocking (placeholders, text the reader cannot see, frame collisions, boxes cut mid-way, answers given away, quiz widgets printed).
- **Medium**: noticeable layout break, orphaned heading or stranded block, or unreadable figure text.
- **Low**: polish (small whitespace gaps, contrast, minor wrapping).

Page references are proof file numbers (pNNN). Printed folio = pNNN minus 23 for body pages. Front matter is p004 (i) to p023 (xx).

Roughly 50 page-level items are High. Placeholder text ("QR link to be assigned") appears on 27 pages and must be cleared before any print run.

## Decisions where the reviews conflicted

- **D1, keep together or allow splitting.** One review proposed letting practical cards split with cloned borders. Others proposed keeping them together. Decision: short boxes (hook, practical, incident cards, figures, code, table rows) use `break-inside: avoid`. Only boxes taller than a page (summary, mathematical corner, security perspective) use `box-decoration-break: clone`, with their rows kept together.
- **D2, practical corner boxes.** The "Optional: try it in Python" block is split into its own keep-together box, so the activity text can fill the page without leaving a blank tail. Applies to pp034/035, 075/076, 098/099, 121/122, 145/146, 169/170, 191/192, 214/215, 261/262, 285/286, 309/310, 331/332, 353/354.
- **D3, right-hand running head missing (back matter and index).** Two causes were proposed: an empty chapter title from `chapter_title_for` for back-matter ids (export_vol1_book.py, about line 533), and the parity branch in `overlay_for()`. The empty-title cause fits the pattern better, because body pages work and only back-matter ids fail. Check the title lookup first, add a fallback title, and change the parity branch only if the head is still missing.
- **D4, chapter headings in back matter (pp391, 407, 409).** One review proposed `break-before: page` on every chapter h1. Chapter openers already start on new pages (pp024, 042, 062, 084, 107, 130, 154, 178, 200, 223, 247, 270, 295, 318). The three headings at pp391, 407 and 409 look like a chapter list or running title in back matter, not openers. Inspect the markup before adding page breaks, or blank pages will appear.
- **D5, code listings.** Do not use `overflow: hidden` or `overflow-x: auto` on listings for print, because content is clipped. Rewrap the source instead (see G8).
- **D6, interactive features.** Remove web UI from print; do not redesign it. Quiz answers are removed from the printed quiz pages and printed once in an answer key at the back. This is upgraded to High.
- **D7, tokens.** One gold text colour for text on white, cream or pale fills: #8a5a00 (about 5.9:1 on white). Bright gold stays for borders and fills. Secondary grey text: #4a4a4a, or #555 for source lines. SVG label floor: 7.5pt at print size (one review asked for 9pt; 7.5pt is the minimum acceptable).
- **D8, page references.** G1, G3, G9 and G10 change pagination. Re-check the contents page numbers and the index after these changes, because every page reference depends on them.
- **D9, corrected page labels.** Two entries in the source reviews carried the wrong page number. The "grey source line" entry labelled p258 refers to pp236, 237 and 259. The "Manuscript draft v1" entry labelled p336 refers to pp339, 360 and 377. Both are corrected below.
- **D10, duplicates.** Duplicate entries across reviews (for example p099, p152, p199, p221, p245, p268, p361) are merged.

---

## Global fixes (apply in this order)

### G1. Contents pages run outside the page frame (CSS and overlay). High
Pages: p004 to p011 (folios i to viii). Also check p109 for header inset (see G9).
- Move the frame, folio and running head into the page overlay or `@page` margin boxes, so the body has a bounded height.
- Give the contents a fixed content box. Tighten row line-height to about 1.3 and sub-item text to about 8.5pt.
- Keep each chapter block together (`break-inside: avoid`). Keep a chapter heading with its first entry.
- Remove the horizontal rule that cuts through TOC rows. Draw the header hairline as a fixed element.
- Re-check every contents page number after the change (D8).

### G2. Boxes, cards and tables split across pages (CSS). High
Root cause: BOOK_PRINT_CSS in `_authoring/export/export_vol1_book.py`, about lines 148 to 156. `.bp{break-inside:auto !important}` (line 156) lets a section wrapper split between its heading and its box (pp331, 340, 353). `.bp-hook` is missing from the keep-together list (pp062, 084).
- Short boxes (hook, practical, incident cards, figures, code, quiz items, glossary entries, table rows): `break-inside: avoid`. Add `.bp-hook` and `.callout`.
- Table rows: `tr { break-inside: avoid }` and `thead { display: table-header-group }`.
- Tall containers (summary, mathematical corner, security perspective): `box-decoration-break: clone; -webkit-box-decoration-break: clone`, with rows kept together.
- Practical corner: apply D2.
- Keep the wrapper from splitting between a heading and its box (see G4).
- Pages: 024, 031, 032, 034, 042, 055, 062, 072, 075, 077, 084, 098, 100, 118, 121, 123, 130, 138, 145, 154, 169, 171, 178, 185, 187, 191, 193, 200, 211, 214, 216, 217, 223, 240, 241, 247, 255, 261, 262, 263, 270, 271, 285, 287, 306, 309, 311, 318, 331, 340, 353.

### G3. Blank tails and whole-block pushes (pagination CSS). Medium
Pages: 017, 023, 029, 030, 031, 041, 048, 050, 052, 069, 083, 097, 106, 135, 138, 141, 143, 162, 184, 199, 203, 224, 225, 228, 244, 248, 255, 267, 279, 284, 305, 307, 323, 326, 337, 342, 349, 351, 352, 385, 412, 420, 427.
- Remove forced page breaks in the middle of chapters where the next block fits.
- Allow tall boxes to start where they fit once G2 is in place.
- Keep headings with their first element: `h2, h3 { break-after: avoid }` and `.section-intro { break-after: avoid }`.
- Shrink figures to about 85% where that lets the next block start on the same page.
- Tighten reference-list and copyright spacing so short tails do not stand alone.
- Set `orphans: 3; widows: 3` on body text (p305).

### G4. Headings and glossary terms stranded from their content (CSS and glossary template). Medium
Pages: 009, 017, 066, 135, 159, 182, 223, 247, 270, 340, 361, 363, 366, 367, 368, 370, 371, 376.
- `h1, h2, h3, .visual-intro { break-after: avoid }`.
- Wrap each glossary term, its definition and its "Introduced in" line in one `break-inside: avoid` block.
- Keep "4 Visual Breakdown" headings with their figures (wrap heading, intro and figure together).
- Chapter headings at pp391, 407 and 409: see D4 before changing anything.

### G5. Web-only interface printed in the book (print CSS), and quiz answers visible. High
Pages: 120, 121, 126, 127, 144, 150, 151, 219, 220, 239, 243, 244, 260, 261, 262, 266, 267, 285, 290, 292, 309, 314, 315, 330, 331, 334, 335, 336, 348, 351, 352, 354, 356, 357, 358, 359, 361.
- Add one `@media print` rule with `display: none !important` for: `.quiz-score`, `.quiz-reset`, `.hints-link`, `.progress`, `.progress-bar`, checkbox inputs, `details > summary`, `.reveal-toggle`, `.answer-toggle`, `.alpha-nav`, and the "▼ ..." accordion labels.
- Keep the answer and reasoning text visible as static blocks with a plain label.
- Quiz pages (pp334, 335, 356, 357): stop the printed correct-answer highlight and explanations. Answers already exist in `book1/answers.html`, so print the key once at the back. This is High because it gives the answers away.

### G6. Low-contrast text (colour tokens). Low
Pages: 027, 040, 124, 125, 126, 127, 142, 144, 148, 149, 150, 151, 152, 170, 175, 176, 184, 206, 221, 236, 237, 245, 259, 268, 276, 282, 293, 296, 299, 306, 307, 316, 318, 328, 343, 350, 362 to 376 (glossary metadata), 387.
- Gold text on white, cream or pale fills: #8a5a00 (see D7). Keep bright gold for borders and fills only.
- Secondary grey text: #4a4a4a. Source lines: #555, at 8.5pt minimum.
- Dark code comments on near-black or navy: about #9aa6b2 (pp146, 170).
- Chapter links in "In this section": use the same token (p387).

### G7. Figure labels too small or colliding with lines (SVG). Medium
Pages: 064, 067, 068, 087, 092, 109, 111, 112, 118, 134, 160, 161, 162, 182, 202, 204, 206, 207, 231, 253, 254, 257, 273, 277, 281, 302, 324, 343, 344, 346.
- Re-export each SVG so labels print at 7.5pt or larger at column width. Several labels currently measure about 5 to 6pt.
- Label fills: #333 or #374151 on tinted fills.
- For labels that cross arrows or lines, add a halo: `paint-order: stroke; stroke: #fff; stroke-width: 3px`, or move the label.
- Figure 8.3 (p183) is a separate High item; see the per-page list.

### G8. Code listings wrap to column 0 and are too small. Medium
Pages: 035, 054, 099, 146, 191, 239, 262, 286, 310, 332, 354, 358.
- Rewrap source lines to 70 to 72 characters. Shorten trailing comments or move them above the line.
- Use `white-space: pre-wrap` with a hanging indent, at 7.5 to 8pt, in a full-width box.
- Do not use `overflow: hidden` or `overflow-x: auto` (D5).
- SHA-256 digests (p191): one digest per line at a smaller size, or break at 32 characters on purpose.
- Inline code chips (p358): `code { white-space: nowrap }` for chips in puzzle text.

### G9. Running heads, folios and head alignment (overlay and export). Medium
Pages:
- Right-hand heads missing on odd printed folios, glossary and back matter: pp362, 364, 366, 368, 370, 372, 374, 376.
- Right-hand heads missing on even file pages, back matter: pp380, 382, 384, 386, 388, 390, 392, 394, 396, 398, 400, 402, 404, 406, 408, 410, 412, 414, 416, 418, 420, 422, 424, 426.
- Index pages without a head: pp413, 421, 423, 425, 427. (pp415 and 417 are correct.)
- Head and foot inset: p109 (the head runs about 16px wider than the body on both sides).
- Fix: draw the running head on every body, back-matter and index page that is not a chapter opener. Left: series title. Right: chapter title with the fallback from D3. Align the head and folio to the body gutter. Chapter openers (pp024, 042, 062, 084, 107, 130, 154, 178, 200, 223, 247, 270, 295, 318) keep no head by design.

### G10. Index pages overflow into the footer zone and leave a near-empty page. Medium
Pages: 421, 423, 424, 425, 426, 427.
- Give index pages a bottom clearance of at least 24mm (the footer rule sits at 19mm and the folio at 13mm). For example, `.index-page { padding: 20mm 16mm 26mm }`.
- Reduce rows per column to match. Keep each row together.
- Apply this last, after G3 and G9. The added clearance pushes more rows onto p427, so the index must be reflowed as a whole. Check the last index page is full.

### G11. Web-only wording and quiz labels in the body copy (content edits). Medium
- p172: typo, "The is sit under the places worth 8 and 2, so 1010 is 10." Change to "The digits sit under the places worth 8 and 2, so 1010 is 10."
- p229: "Try the diagram below" refers to a demo that does not exist in print. Print the URL as plain text, or reword.
- p234: "Try it. In the XOR demo below" (same fix).
- p264 and p265: quiz explanations refer to options "b" and "d", but the options are unlettered. Add A to D labels with a CSS counter (`.quiz-option::before { content: counter(opt, upper-alpha) '. ' }`), or quote the option text instead.
- p273: "Use the buttons on Figure 12.2 to watch both at work." Rewrite: "Figure 12.2 shows the same request with and without HTTPS, and with Eve listening in."
- p301: "Turn on the other layers" and "Switch the attack layers on one at a time". Rewrite as static description.
- p324: "Switch on the attacks: no red arrow points at the seal." Rewrite as static description.
- p298: Figure 13.2 ring labels do not match the legend ("key care" against "Key management", and so on). Use the same wording.
- p315: code chips have stray spaces before commas.
- p338 and p359: a grid of key-term cards appears with no heading. Add a heading such as "Key terms in this chapter".

### G12. Placeholders and production text (content, before print). High
- **QR placeholder "QR link to be assigned"** on 27 pages: 060, 067, 075, 093, 099, 122, 140, 146, 153, 162, 170, 192, 198, 210, 215, 230, 239, 251, 258, 280, 286, 301, 309, 327, 332, 349, 354. For each, assign the real link, or hide the QR cell in print until assigned. Print the URL as plain text, because print readers cannot scan a QR code.
- **Acknowledgements placeholder** "PLACEHOLDER FOR THE AUTHORS": p016.
- **Copyright placeholders** "[to be confirmed]" (edition, rights, publisher): p006.
- **Manuscript line** "Manuscript draft v1": pp294, 339, 360, 377.
- **Copyright repeated at chapter ends and in back matter**: pp083, 106, 199, 294, 339, 360, 377, 385, 412, 420. Keep one notice in front matter. Remove the rest.

---

## Per-page fixes (sorted by page)

- **p004 (i)**, High: contents run outside the top and bottom frame lines; "Practical Corner 31" and "Chapter Summary 32" fall below the frame; folio collides with a row; rule cuts through "Think Like a Cryptographer 30". (G1)
- **p005 (ii)**, High: rows above the top frame ("Quick revision 32", "Knowledge Check 33") and below the bottom frame ("Knowledge Check 78"); rule through "Logical thinking questions 35"; folio collides. (G1)
- **p006 (iii)**, High: contents rows outside frame; folio overlaps "Chapter summary 124". Copyright lines show "[to be confirmed]". (G1, G12)
- **p007 (iv)**, High: rows above and below the frame; rule through "Logical thinking questions 127". (G1)
- **p008 (v)**, High: rows above and below the frame; folio overlaps a row. (G1)
- **p009 (vi)**, High: rows outside the frame; Chapter 13 heading stranded at the foot with its first entry outside the frame. (G1, G4)
- **p010 (vii)**, High: rows outside the frame; folio overlaps "The cryptographer's loop 320". (G1)
- **p011 (viii)**, High: row above the top frame ("Stations 1 to 4"); rule through "Station 3". (G1)
- **p016 (xiii)**, High: "PLACEHOLDER FOR THE AUTHORS" acknowledgements box. (G12)
- **p017 (xiv)**, Medium: about 70% blank; heading "Every chapter follows the same twelve steps" separated from its table on p018. (G3, G4)
- **p018 (xv)**, Low: step number "10" wraps onto two lines. Use `td.num { white-space: nowrap; width: 2.2em }`.
- **p021 (xviii)**, Medium: "Three ways to read" cards break after two; "The professional" card alone on p022. Wrap the three cards in one keep-together container. (G2)
- **p021 (xviii)**, Low: "INTERVIEW AND INDUSTRY QUESTIONS" pill wraps. Widen it or reduce letter-spacing.
- **p023 (xx)**, Medium: near-empty; only the end of the preface and the copyright line. Reduce Figure H.1 height or trim spacing above "Meet the cast". (G3)
- **p024 (1)**, Medium: cream box "A Tuesday with no secrets" runs off the page with no bottom border and resumes on p025 with no top border. (G2)
- **p027 (4)**, Low: "UNLOCK MORE KNOWLEDGE" label and small gold text on pale yellow. (G6)
- **p029 (6)**, Low: about 45% blank after Figure 1.4; Section 5 moved whole to p030. (G3)
- **p030 (7)**, Low: about 45% blank; Section 6 moved whole to p031. (G3)
- **p031 (8)**, Low: about 45% blank after the Real-World box; the Security Perspective box starts on p032 and splits. (G2, G3)
- **p032 (9)**, High: "Attackers, defenders and the wrong hands" box runs off the page with no bottom border; resumes on p033. (G2)
- **p034 (11)**, High: green "Practical corner" box stretched to about two-thirds of the page; its "Optional: try it in Python" fold splits onto p035. Remove any fixed height or flex stretch (`align-self: start`); apply D2. (G2)
- **p035 (12)**, Medium: code listing wraps to column 0 ("of popular PINs,", "DataGenetics (2012)"); text very small. (G8)
- **p040 (17)**, Low: flashcard titles small gold on white. (G6)
- **p041 (18)**, Low: about 70% blank; six references and the copyright line only. (G3, G12)
- **p042 (19)**, Medium: cream "The Hook" box runs off the bottom and resumes on p043 with no top border. (G2)
- **p048 (25)**, Low: about 40% blank below the QR box; Figure 2.5 pushed to p049. Let the figure shrink, or move "Try the demo" after it. (G3)
- **p050 (27)**, Low: about 60% blank below the Mathematical Corner box; Real-World Connection moved whole to p051. (G3)
- **p052 (29)**, Low: about 50% blank below the Venona and clinic cases; "Think Like a Cryptographer" moved whole to p053. (G3)
- **p054 (31)**, Medium: code lines wrap to column 0 ("text.upper())", the continuation of "return"). (G8)
- **p055 (32)**, Medium: Chapter 3 Chapter Summary breaks; the Terminology table continues on p056 with no top border. Clone the border and keep rows together. (G2)
- **p060 (37)**, High: "QR link to be assigned" in the Enigma "Unlock more knowledge" box. (G12)
- **p062 (39)**, High: Chapter 3 "The Hook" card breaks at the foot; heading and two lines on p062, rest on p063. Add `.bp-hook` to the keep-together list. (G2)
- **p066 (43)**, Medium: "4 Visual Breakdown" heading and two-line intro at the foot; Figure 3.2 on p067. (G4)
- **p067 (44)**, High: "QR link to be assigned" in "The round trip, animated" box. (G12)
- **p067 (44)**, Medium: Figure 3.2 and 3.3 labels very small and light grey ("ALICE'S DEVICE", "key 3"). (G7)
- **p068 (45)**, Medium: Figure 3.4 and 3.5 captions and tags tiny and grey. (G7)
- **p069 (46)**, Medium: a four-line paragraph after Figure 3.5 alone at the top; about 85% blank; Mathematical Corner pushed to p070. Tighten spacing around Figures 3.4 and 3.5 by about four lines, or allow the box to break with clone. (G3)
- **p072 (49)**, Medium: Security Perspective box runs to the foot with an open border; its sub-cards continue on p073. Apply clone to `.secpersp`. (G2)
- **p075 (52)**, High: "QR link to be assigned" in "Printable cipher wheel and game cards". (G12)
- **p075 (52)**, Medium: Practical Corner card runs to the foot; the optional Python block is pushed to p076. Apply D2. (G2)
- **p077 (54)**, Medium: Chapter 3 summary; the last row "Workflow" stranded alone at the top of p078. (G2)
- **p083 (60)**, Medium: only two references and the copyright line on the page; about 75% blank. Tighten the list on p082. (G3, G12)
- **p084 (61)**, High: Chapter 4 "The Hook" card; heading and italic question on p084, body on p085. Add `.bp-hook` to the keep-together list. (G2)
- **p093 (70)**, High: "QR link to be assigned" in "Where does your key live?" box. (G12)
- **p097 (74)**, Medium: "Challenge 2" card alone at the top; about 65% blank; the Practical Corner card (kept whole) moves to p098. Apply D2, then re-check. (G3)
- **p098 (75)**, Medium: Practical Corner "Build a key space with coins" ends after two paragraphs with about 45% blank; the Python listing moves to p099. Apply D2. (G2)
- **p099 (76)**, High: "QR link to be assigned" in "Kerckhoffs's six principles" box. (G12)
- **p099 (76)**, Medium: Python listing comments wrap ("to know", "counting speed\")" start at column 0). (G8)
- **p100 (77)**, Medium: Chapter 4 Chapter Summary breaks; terminology rows continue on p101 and the box's bottom border is cut. (G2)
- **p106 (83)**, Low: references tail and copyright alone; rest of the page blank. (G3, G12)
- **p109 (86)**, Low: running head and footer rule wider than the text column (about x=44 to 535 against body x=60 to 518). (G9)
- **p109 (86)**, Low: Figure 5.1 labels small light grey. (G7)
- **p111 (88)**, Low: Figure 5.2 labels tiny and grey. (G7)
- **p112 (89)**, Low: Figure 5.3 curved arrow strikes through "yellow mixed in public". Add a halo or move the label. (G7)
- **p118 (95)**, Medium: pink Security Perspective container runs to the bottom and continues on p119; figure and cards split. (G2)
- **p118 (95)**, Medium: Figure 5.7 scaled so labels are well under body size; caption light grey. (G7, G6)
- **p120 (97)**, Low: "Reveal our reasoning" gold label printed. (G5, G6)
- **p121 (98)**, Medium: green Practical Corner runs to the bottom with about 45% of its interior empty; the Python block moves to p122. Apply D2. (G2)
- **p122 (99)**, High: "QR link to be assigned". (G12)
- **p123 (100)**, Medium: Chapter Summary Terminology table splits mid-table ("Symmetric encryption" to "Private key" on p123; the rest on p124) with no repeated header. Keep the box together; `thead` repeats. (G2)
- **p124 (101)**, Low: quiz rationale line small light grey on white (repeats pp125 to 127). (G6)
- **p126 (103)**, Low: "Hints and solutions" link printed. (G5, G6)
- **p127 (104)**, Low: "Show a model answer" gold label printed. (G5, G6)
- **p128 (105)**, Low: flashcard titles gold on white (about 2.5 to 3:1). (G6)
- **p130 (107)**, Low: chapter opener "The Hook" box cut after about a third of its text and resumes on p131 with no border. Apply clone to the hook box, or start section 1 on a new page. (G2)
- **p130 (107)**, Low: the opener's two-column grid is unbalanced; "New words" sits alone under the left column. Move it under the right column or make it full width. Same on p154. (layout)
- **p134 (111)**, Low: Figure 6.2 quadrant captions and vertical axis label small grey. (G7, G6)
- **p135 (112)**, Low: "Visual breakdown" heading and intro at the top with about 30% of the page empty below; Figure 6.3 moves to p136. Scale the figure to about 85% and keep the heading with it. (G3, G4)
- **p138 (115)**, Medium: about 65% blank after the "Pool" paragraph and the Volume 2 callout; the Mathematical Corner moves whole to p139. Let it break between paragraphs, keeping the formula with its worked example. (G2, G3)
- **p141 (118)**, Low: about 35% blank below the Netscape callout; "Debian's weak keys" card moves to p142. Reduce padding; keep the card title with its first line. (G3)
- **p142 (119)**, Low: source line small light grey. (G6)
- **p143 (120)**, Low: about 40% blank below the progress checklist; the next heading and card move to p144. (G3)
- **p144 (121)**, Low: "Reveal our reasoning" gold label printed. (G5, G6)
- **p145 (122)**, Medium: green Practical Corner runs to the bottom with about 45% blank; its Python block continues on p146 with no top border. Apply D2. (G2)
- **p146 (123)**, High: "QR link to be assigned". (G12)
- **p146 (123)**, Low: code comments run past the code width and wrap to unindented lines ("tune", "ago"); dim grey comments on navy. (G8, G6)
- **p150 (127)**, Low: "Hints and solutions" link printed; rationale text small grey. (G5, G6)
- **p151 (128)**, Low: "Show a model answer" gold label printed. (G5, G6)
- **p152 (129)**, Low: flashcard titles gold on white. (G6)
- **p153 (130)**, High: "QR link to be assigned". (G12)
- **p154 (131)**, Low: Chapter 7 opener "Hook" box cut mid-paragraph and resumes on p155 with no border. (G2)
- **p159 (136)**, Medium: "4 Visual Breakdown" heading and intro stranded at the foot; Figure 7.3 (about 280px) moves to p160; about 40% blank. (G3, G4)
- **p160 (137)**, Medium: Figure 7.4 inner-ring letters pale grey on cream; gold "27 - 26 = 1, which is B" on pale blue; caption tiny grey. (G7, G6)
- **p161 (138)**, Medium: Figure 7.6 "STEPS" side panel text very small; crossed-out grid cells use dashes that run through the digits. Move the step list to the caption and draw a single lighter diagonal. (G7)
- **p162 (139)**, Low: Figure 7.7 "no" labels grey on light-grey pills; note "16 tries for a 4-digit number" tiny. (G7, G6)
- **p162 (139)**, High: "QR link to be assigned" in the "Unlock more knowledge" box. (G12)
- **p162 (139)**, Low: about 40% blank below the box; the next section pushed to p163. (G3)
- **p169 (146)**, Medium: Practical Corner card runs to the bottom margin with about a third of its interior empty; "Optional: try it in Python" continues on p170. Apply D2. (G2)
- **p170 (147)**, High: "QR link to be assigned" in "UNLOCK MORE KNOWLEDGE" callout. (G12)
- **p170 (147)**, Low: Python listing comments dim grey on near-black. (G6)
- **p171 (148)**, Medium: Chapter 7 Chapter Summary breaks inside the Terminology table; the "Hard problem" row and the box edge land on p172. (G2)
- **p172 (149)**, Low: typo "The is sit under..." Correct to "The digits sit under...". (G11)
- **p175 (152)**, Low: "How we would answer" gold labels small on white. (G5, G6)
- **p176 (153)**, Low: terminology card headings gold on cream. (G6)
- **p178 (155)**, Medium: Chapter 8 "The Hook" box cut at the foot; continues on p179 with no top border. (G2)
- **p182 (159)**, Medium: Figure 8.2 labels collide with arrows ("decrypt with the key", the "key" box, "no key slot" on the red arrow). (G7)
- **p182 (159)**, Low: "4 Visual Breakdown" heading and one-line intro at the foot; Figure 8.3 on the next page. (G4)
- **p183 (160)**, High: Figure 8.3: the changed hex characters in "Chai at 6" sit on a hatched grey fill and are nearly illegible. These changes are the figure's point. Replace the hatch with a solid highlight (for example #fde68a with #111 text), or bold and underline the changed characters without a fill. Check at print resolution.
- **p184 (161)**, Low: about half the page empty; the next Mathematical Corner box does not fit and starts on p185. Gold "+ salt" labels also low contrast. (G3, G6)
- **p185 (162)**, Medium: Mathematical Corner box breaks inside the "k ≈ 1.18 × √N" definition list; the "√N" definition lands on p186. Keep the formula and its definitions together. (G2)
- **p187 (164)**, Medium: Security Perspective box runs past the bottom and continues over p188 and p189; about a fifth of p187 empty below the incident card. Apply clone and keep incident cards whole. (G2)
- **p191 (168)**, Medium: Practical Corner breaks; the Input A/B demo is cut at the bottom with no border; the optional block continues on p192. Apply D2. (G2)
- **p191 (168)**, Low: SHA-256 digests wrap mid-token ("a44", "d71" on their own lines). (G8)
- **p192 (169)**, High: "QR link to be assigned" in "UNLOCK MORE KNOWLEDGE". (G12)
- **p193 (170)**, Medium: Chapter 8 Chapter Summary runs to the foot with about 40% blank below "Quick revision"; Terminology pushed to p194. Put Terminology in its own box with `break-inside: avoid`. (G2, G3)
- **p196 (173)**, Medium: the two Chapter 8 end sections have no headings ("Logical thinking" list and "Chapter-end puzzles"). Add h3 headings matching Chapter 7. (content and markup)
- **p198 (175)**, High: "QR link to be assigned". (G12)
- **p199 (176)**, Medium: nearly empty page with the copyright and manuscript line only. Set `.copyright { break-before: avoid }`, tighten references, and remove the chapter-end copyright (G12). (G3, G12)
- **p200 (177)**, Medium: Chapter 9 "The Hook" box cut at the foot; continues on p201 with no top border. (G2)
- **p202 (179)**, Low: Figure 9.1 labels about 5pt ("the magic stamp (only Ms Okafor has it)"). (G7)
- **p203 (180)**, Low: about a third of the page empty; Figure 9.2 moves to p204. Reduce the figure height or move the intro paragraph. (G3)
- **p204 (181)**, Low: Figure 9.2 "message travels in the open" label sits on the top arrow; labels small. (G7)
- **p206 (183)**, Low: Figure 9.4 small gold text on pale blue; small red VALID and INVALID labels. (G6, G7)
- **p207 (184)**, Low: Figure 9.5 connector label overlaps the dashed line; caption labels very small. (G7)
- **p210 (187)**, High: "QR link to be assigned". (G12)
- **p211 (188)**, Low: Security Perspective box continues past the page bottom and resumes on p212. (G2)
- **p214 (191)**, Medium: Practical Corner runs to the bottom with about 45% of the card empty; the Optional block and its QR placeholder continue on p215. Apply D2. (G2)
- **p215 (192)**, High: "QR link to be assigned". (G12)
- **p216 (193)**, Low: Chapter 9 Chapter Summary breaks inside the Terminology list. (G2)
- **p217 (194)**, Medium: glossary "Certificate" callout continues from p216 with no top border. (G2)
- **p219 (196)**, Medium: quiz score "0 / 6 · 6 unanswered", "Reset quiz" and "Hints and solutions" printed. (G5)
- **p220 (197)**, Medium: "▼ Show a strong answer" toggles printed. (G5)
- **p221 (198)**, Low: glossary card headings gold on white (about 3:1). (G6)
- **p223 (200)**, Medium: "The Hook" story box starts at the foot of the page with the heading and first paragraph; resumes on p224. Keep the heading with its first paragraph. (G2, G4)
- **p224 (201)**, Low: about 45% blank below the hook; "Explain Like I'm 10" pushed to the next page. (G3)
- **p225 (202)**, Low: about 45% blank; Figure 10.1 (about 320px) moved. Cap the figure at about 260px. (G3)
- **p228 (205)**, Low: about 40% blank; tall Figure 10.2 moves to p229. (G3)
- **p229 (206)**, Low: "Try the diagram below" refers to a demo that is not in print. (G11)
- **p231 (208)**, Low: Figure 10.4 secondary labels and legend very small light grey. (G7, G6)
- **p234 (211)**, Low: "Try it. In the XOR demo below" refers to a demo that is not in print. (G11)
- **p236 (213)**, Low: source line grey italic small. (G6)
- **p237 (214)**, Low: source line grey italic small. (G6)
- **p239 (216)**, High: "QR link to be assigned" in "Printable pillar cards" box. (G12)
- **p239 (216)**, Low: code line wraps mid-comment ("shared by Alice and" / "Bob"). (G8)
- **p239 (216)**, Low: "Optional: try it in Python" toggle printed. (G5)
- **p240 (217)**, Medium: Chapter 10 Terminology box splits after "CIA triad"; rows continue on p241. (G2)
- **p241 (218)**, Medium: continuation of the p240 Terminology box with no top border. Covered by the p240 fix. (G2)
- **p243 (220)**, Medium: quiz score, "Reset quiz" and "Hints and solutions" printed. (G5)
- **p244 (221)**, Low: about 40% blank below the interview box; Flashcards section starts on p245. (G3, G5)
- **p245 (222)**, Low: gold flashcard headings on white. (G6)
- **p247 (224)**, Medium: Chapter 11 hook box starts at the foot of the page; heading and italic question stranded there; body continues on p248. (G2, G4)
- **p248 (225)**, Low: about 40% blank below the hook; "Six guardians at school" moved. (G3)
- **p251 (228)**, High: "QR link to be assigned" in "Check your security code". (G12)
- **p253 (230)**, Low: Figure 11.3 labels about 5 to 6pt; grey note and gold caption hard to read. (G7, G6)
- **p254 (231)**, Low: Figure 11.4 small gold "pay 1 / pay 2"; red "skimmed copy works" labels. (G7, G6)
- **p255 (232)**, Low: about 45% blank below Figure 11.6; "Why four digits can be enough" moves to p256 because its mathematical box is tall. (G2, G3)
- **p257 (234)**, Low: Figure 11.7 column headers and legend small light grey. (G7)
- **p258 (235)**, High: "QR link to be assigned" in "Payments around the world" box. (G12)
- **p259 (236)**, Low: source line grey italic small (see D9). (G6)
- **p261 (238)**, Medium: Practical Corner cut at the foot with about half its interior empty; continues on p262 with no top border. The "Progress 0/6" bar and checkboxes are printed. (G2, G5)
- **p262 (239)**, Low: code line breaks inside the f-string ("expected about {trials * 3 /" then "10**4:.0f})"). (G8)
- **p263 (240)**, Medium: Chapter 11 Terminology table splits between "Multi-factor authentication" and "Passkey". (G2)
- **p264 (241)**, Low: quiz refers to lettered options that are not printed ("Option b" in the explanation). (G11)
- **p265 (242)**, Low: Q3 explanation "Only d combines two categories" refers to unlettered options. (G11)
- **p266 (243)**, Medium: quiz score and "Reset quiz" printed. (G5)
- **p267 (244)**, Medium: interview box prints the "Hints and solutions" link and "▼ Our reasoning" toggles; about 40% blank. (G5, G3)
- **p268 (245)**, Low: gold flashcard headings. (G6)
- **p270 (247)**, Medium: Chapter 12 hook box: heading and italic question at the foot; body continues on p271. Keep the heading with its first paragraph. (G4, G2)
- **p271 (248)**, Medium: callout continues at the top with no top border and closes mid-page. (G2)
- **p273 (250)**, Medium: "Use the buttons on Figure 12.2 to watch both at work." (G11)
- **p273 (250)**, Low: "HTTPS does not reroute your traffic..." paragraph set in a sans-serif face. Apply the body paragraph class. (CSS)
- **p276 (253)**, Low: Figure 12.4 stage 4 label olive-gold, about 3:1. (G6, G7)
- **p277 (254)**, Low: Figure 12.6 panel labels and captions small light grey. (G7, G6)
- **p279 (256)**, Medium: about half the page blank; the Real-World Connection box and the "Unlock more knowledge" box pushed to p280. (G3)
- **p280 (257)**, High: "QR link to be assigned" in "UNLOCK MORE KNOWLEDGE". (G12)
- **p281 (258)**, Low: Figure labels about 5 to 6pt. (G7)
- **p282 (259)**, Low: source lines under the DigiNotar and "Stripping the s" boxes light grey and small. (G6)
- **p284 (261)**, Medium: second "Think like a cryptographer" box alone at the top; about 60% blank; forced break before section 8. (G3)
- **p285 (262)**, High: green "Practical corner" box runs to the bottom edge with no bottom border; continues on p286. Apply D2. (G2)
- **p285 (262)**, Medium: "Progress 0/5" bar and checkboxes printed. (G5)
- **p286 (263)**, High: "QR link to be assigned". (G12)
- **p286 (263)**, Medium: Python listing lines wrap mid-statement ("passed", "below))", "issuer.get(\"commonName\"))"). (G8)
- **p287 (264)**, High: Chapter 10 Chapter Summary breaks at the foot; Terminology table split; continues on p288. (G2)
- **p290 (267)**, High: quiz score and "Reset quiz" printed under the knowledge check. (G5)
- **p292 (269)**, Medium: "▼ How we would answer" toggles printed under each interview question. (G5)
- **p293 (270)**, Low: glossary card titles gold on cream or white. (G6)
- **p294 (271)**, Low: copyright and colophon line sits in the middle of the chapter references. (G12)
- **p296 (273)**, Low: gold subheading on cream box, about 3:1. (G6)
- **p298 (275)**, Low: Figure 13.2 ring labels do not match the legend. (G11)
- **p301 (278)**, Medium: "Turn on the other layers" and "Switch the attack layers on one at a time" are web instructions. (G11)
- **p301 (278)**, High: "QR link to be assigned". (G12)
- **p302 (279)**, Low: Figure 13.4 stage captions very small red and green. (G7)
- **p305 (282)**, High: page holds only three lines (the end of the phishing paragraph from p304); the rest is blank. Shrink Figure 13.6 by about three lines, or tighten the REAL-WORLD box. Set orphans and widows to 3. (G3)
- **p306 (283)**, High: orange Security Perspective outer frame breaks between the DigiNotar and Adobe cards; no bottom border on p306. (G2)
- **p306 (283)**, Low: source line grey and small. (G6)
- **p307 (284)**, Low: about 40% blank below the Security Perspective box; forced page break before section 8. Source line grey. (G3, G6)
- **p309 (286)**, High: "Practical corner: audit your own rings" box runs to the bottom edge and continues on p310. Apply D2. (G2)
- **p309 (286)**, High: "QR link to be assigned". (G12)
- **p309 (286)**, Medium: "Progress 0/4" tracker and checkboxes printed. (G5)
- **p310 (287)**, Medium: Python lines wrap ("or \"\"", the end of the print line). (G8)
- **p311 (288)**, High: Chapter Summary continues from p311 to p312; Terminology table split; no bottom border on p311. (G2)
- **p314 (291)**, High: quiz score and "Reset quiz" printed under the knowledge check. (G5)
- **p315 (292)**, Medium: "Hints and solutions" link and "▼ Our answer" toggles printed. (G5)
- **p315 (292)**, Low: code chips with stray spaces before commas. (G11)
- **p318 (295)**, High: Chapter 14 section 1 box ("Four sentences in one day") starts at the foot of the opener and continues on p319 with no bottom border. (G2)
- **p318 (295)**, Low: gold subheading on cream box, about 3:1. (G6)
- **p323 (300)**, Low: about 35% blank before Figure 14.3, which moves whole to p324. Shrink the figure slightly. (G3)
- **p324 (301)**, Medium: "Switch on the attacks: no red arrow points at the seal" is a web instruction. (G11)
- **p324 (301)**, Low: Figure 14.4 captions grey and olive, small, on pale blue. (G7, G6)
- **p326 (303)**, Medium: about 75% blank; Figure 14.5 is kept whole and pushed to the top of the page; "Myths in daily life" starts on p327. Reduce the figure height so it fits below the callout on p325. (G3)
- **p327 (304)**, High: "QR link to be assigned". (G12)
- **p328 (305)**, Low: citation line under the Pandurangan incident light grey small. (G6)
- **p330 (307)**, Medium: "▼ Reveal our reasoning" printed under each think-like item. (G5)
- **p331 (308)**, High: Practical Corner box ends open with about half its height empty; the optional Python block is on p332 with no top border. Root cause: `.bp{break-inside:auto !important}` (G2). Apply D2.
- **p331 (308)**, Medium: "Progress 0/4" or "0/6" tracker printed (per the global note). (G5)
- **p332 (309)**, High: "QR link to be assigned". (G12)
- **p332 (309)**, Medium: Python lines wrap ("# A \"protected\" record..." comment and the print line). (G8)
- **p334 (311)**, High: quiz Q1 to Q3 show the correct option highlighted in green and the explanation printed. This gives the answers away. (G5)
- **p335 (312)**, Medium: "Score: 0 / 6 · 6 unanswered" printed, with the answer highlights. (G5)
- **p336 (313)**, Medium: "Reset quiz" and "Hints and solutions" printed. (G5)
- **p338 (315)**, Low: six-card grid of key terms with no heading. Add a heading. (G11)
- **p339 (316)**, Low: copyright line reads "Manuscript draft v1". (G12)
- **p340 (317)**, High: heading "A note inside an old atlas" and its first line sit at the foot of the chapter opener; the story box continues on p341. Keep heading and box together. Root cause in G2. (G2, G4)
- **p340 (317)**, Low: "New words" box alone in its grid row with an empty cell beside it. Stretch the grid cells or move the box. (layout)
- **p341 (318)**, High: the coded note in Meera's story ("In her grandfather's careful capitals...") is invisible on a near-black panel. The panel inherits the forced `#111` body colour from BOOK_PRINT_CSS (about line 139). Set the panel to `background:#f5f1e6 !important; color:#111 !important; border:1px solid #c8901a`. Do not change the other dark code blocks (pp345, 353).
- **p342 (319)**, Low: about 35% blank. (G3)
- **p343 (320)**, Low: Figure 15.2 grey subtitles on yellow. (G7, G6)
- **p344 (321)**, Low: Figure 15.3 small labels in the outer and inner ring legend. (G7)
- **p346 (323)**, Low: Figure 15.4 small grey labels ("none of these? perhaps compressed or random data"). (G7)
- **p348 (325)**, Medium: "Compare with our answers" printed. (G5)
- **p349 (326)**, High: "QR link to be assigned". (G12)
- **p349 (326)**, Low: about 45% blank. (G3)
- **p350 (327)**, Low: "Source:" line grey and small. (G6)
- **p351 (328)**, Medium: "Reveal our reasoning" printed; about 30% blank. (G5, G3)
- **p352 (329)**, Medium: about 60% blank after the "Think like a cryptographer 2" box; the Practical Corner section is pushed to p353. Fixing G2 lets it start here. (G3, G5)
- **p353 (330)**, High: "Practical corner: the lab bench" box runs to the bottom and is left open; the "Optional" block continues on p354. Root cause in G2. Apply D2.
- **p354 (331)**, High: "QR link to be assigned". (G12)
- **p354 (331)**, Medium: Python line wraps ("ERRN\")" on its own line). (G8)
- **p354 (331)**, Medium: "Progress" tracker printed. (G5)
- **p356 (333)**, Medium: quiz answer highlights and explanations printed. (G5)
- **p357 (334)**, High: quiz answer highlights, explanations, score and "Reset quiz" printed. (G5)
- **p358 (335)**, Low: inline ciphertext ("N FRPERG VF BAYL...") breaks across two lines in a code chip. (G8)
- **p358 (335)**, Medium: "Hints and solutions" link printed. (G5)
- **p359 (336)**, Low: six-card grid of terms with no heading. (G11)
- **p359 (336)**, Medium: "How we would answer" toggles printed. (G5)
- **p360 (337)**, Low: copyright line reads "Manuscript draft v1". (G12)
- **p361 (338)**, Medium: glossary term "Algorithm break" stranded at the foot; its definition starts on p362. (G4)
- **p361 (338)**, Medium: alphabet strip printed on the glossary opener. (G5)
- **p362 (339)**, Medium: right-hand running head missing. (G9)
- **p363 (340)**, Low: "Introduced in Chapter 2" line for "Bletchley Park" separated from its entry. (G4)
- **p364 (341)**, Medium: right-hand running head missing. (G9)
- **p366 (343)**, Medium: right-hand head missing; "Introduced in" line orphaned from "Digital signature". (G9, G4)
- **p367 (344)**, Medium: "HTTP" term heading stranded at the foot. (G4)
- **p368 (345)**, Medium: right-hand head missing; "Kerckhoffs's principle" heading stranded. (G9, G4)
- **p370 (347)**, Medium: right-hand head missing; "Non-repudiation" heading stranded. (G9, G4)
- **p371 (348)**, Medium: "Password storage" heading stranded. (G4)
- **p372 (349)**, Medium: right-hand head missing. (G9)
- **p374 (351)**, Medium: right-hand head missing. (G9)
- **p376 (353)**, Medium: right-hand head missing; "Transposition cipher" metadata orphaned from its entry. (G9, G4)
- **p377 (354)**, Low: copyright line reads "Manuscript draft v1". (G12)
- **p380 to p426 (even file pages, 24 pages)**, Medium: running head missing; folios present. Fix in G9. Check after the fix that every non-opener page carries the head.
- **p385 (362)**, Medium: near-blank page with the copyright line alone at the top, after the references on p384. (G3, G12)
- **p387 (364)**, Low: chapter links in "In this section" light gold, about 3:1. (G6)
- **p391 (368)**, Medium: Chapter 4 heading stranded at the foot; its body starts on p392 and the title splits across the break. Check the markup first (D4). (G4)
- **p407 (384)**, Medium: Chapter 14 heading split across the page break. Check the markup first (D4). (G4)
- **p409 (386)**, Medium: Chapter 15 heading split across the page break. Check the markup first (D4). (G4)
- **p412 (389)**, Low: copyright repeated at the end of Chapter 15; about 40% blank below it. (G12, G3)
- **p413 (390)**, Medium: index opener has no running head. (G9)
- **p420 (397)**, Medium: author names and copyright alone on a near-blank page after the "Thank you" closing on p419. Keep the author line with the closing, or move the credit to the title page. (G3, G12)
- **p421 (398)**, Medium: index text runs into the footer zone; no running head. (G10, G9)
- **p423 (400)**, Medium: no running head on this index page. (G9)
- **p424 (401)**, Medium: last row ("Practical corner: be a coin, then beat one (Ch. 6) 122") sits on the footer rule; folio printed inline. (G10)
- **p425 (402)**, Medium: "The Hook: a party trick that fails (Ch. 7) 131" sits on the separator with the folio inline; no running head. (G10, G9)
- **p426 (403)**, Medium: index text runs into the footer zone. (G10)
- **p427 (404)**, Medium: two index rows ("XOR (exclusive or) 134" and "Your lab passport (Ch. 15) 330") alone on an otherwise blank page; no running head. Reflow the index (G10). (G10, G9)

---

## Items to verify before applying

1. **Right-hand heads (D3).** Confirm the cause in `chapter_title_for` (export_vol1_book.py, about line 533) before editing `overlay_for()`.
2. **Chapter headings in back matter (pp391, 407, 409, D4).** Confirm whether these are openers or a list. Do not add `break-before: page` until confirmed.
3. **Page numbers after reflow (D8).** Re-check the contents and the index after G1, G3, G9 and G10.
4. **Rows at p083 and p106.** Check the chapter-end copyright is removed everywhere (G12) before tightening the reference lists (G3), so the tails do not reappear.
5. **Figure text size.** Re-export at column width and measure the printed label size before signing off G7.
