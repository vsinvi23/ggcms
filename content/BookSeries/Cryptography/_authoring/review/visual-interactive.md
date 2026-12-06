# Book 1 review: illustrations and interactivity (as the reader experiences them)

Scope: `book1/ch01.html` to `ch14.html`, plus `appendix-a/b/c.html` (they appeared while I was reviewing) and `book1/index.html`.
Method: BeautifulSoup structural audit of all pages (`check.py`), then every page loaded in headless Chrome (Playwright) at 1280 px and 390 px to measure real text boxes, stroke/text collisions, JS errors and widget behaviour, and every figure screenshotted in light mode (dark mode sampled on ch02, ch11, ch12). No manuscript file was edited.
Caveat: another process was revising these files while I worked (several defects I first saw, for example ch11 Figures 11.2 and 11.5 clipped at the right edge, ch06 Figure 6.1, ch03 Figure 3.2, were already fixed when I re-ran). Everything below is from the last full re-run at about 20:20 IST on 5 Dec; re-run before acting on any single line.

## 1. Verdict

The structure and the art are better than the brief required, and the mechanical wiring is clean. The reader-facing problems are not in the SVGs. They are (a) every lab checklist renders as broken columns, (b) the book is unreadable on a phone, and (c) the quizzes are gameable. Details below.

What is solid (verified on all 17 pages):

- 115 figures in the 14 chapters (7 to 11 per chapter; brief asked for 6+). 42 are "art" (`figure.fig.art`) and 73 are technical diagrams. Every chapter has at least 2 art figures and at least 1 layer-toggle figure (26 toggle figures in total). All 73 technical figures carry `data-tip` hover text (468 tips in all).
- Every figure has an id, a `viewBox`, `role="img"` plus `<title>`, a `figcaption` with a correct `fig-num`, and a `.fig-discussion` (42 to 212 words). Numbering is sequential and matches ids.
- No hardcoded colours in any SVG (`fill`, `stroke`, `style`). Dark mode works; I looked at it and the `i-*` and `d-*` palettes hold up.
- Marker ids are unique within each page (6 to 15 per chapter, chapter-prefixed). No duplicate ids on any page. No `url(#...)` points at a missing id.
- All 36 `.layer-toggles` (26 in chapters, 10 in appendices): `data-target` matches an svg id, every `data-layer` has a matching `.layer` group, and no `.layer` group lacks a button. Clicking each button flips the layers as intended (tested).
- Tabs: button count equals direct-child panel count for every `.tabs` (counts below). Steppers walk to the last stage. Quiz markup: every `data-answer` exists among the `data-opt` values, every quiz has `.explain`, scoring and reset work. Flashcards: all have `.front`/`.back`, all flip, none clip text at 1280 or 390 px. Checklist `data-key`s are unique within the page and across all 30 keys in the series (chapters, appendices, blueprint and index pages) (ch14 has two, `b1-ch14-review` and `b1-ch14-lab`).
- TOC: every chapter `h2` has an id; none duplicated. Chapter `prev`/`next` links, topbar links, and `index.html` cards all resolve (appendix files now exist, so the ch14 "Next: Appendix A" link is no longer dead).
- No console or page errors on any page. All custom widgets work: ECB playground, WINTER40 seed cracker, birthday-bound calculator, toy Diffie-Hellman, crack-cost calculator, chain doctor, host matcher, JWT inspector, plus book.js's `avalanche`, `nonce-reuse`, `mosca`. Widget names are all valid or have their own inline script.

## 2. Findings that matter

### F1 (major, every chapter): lab checklists render as broken flex columns

`book.css` line 251: `ul.checklist label{display:flex;gap:.55rem;align-items:flex-start;...}`. The markup is `<label><input type="checkbox"> Start CryptoRange-lite with <code>docker compose ...</code> and confirm <code>b1-04-webhook</code> answers on ...</label>`. In a flex container every text run and every inline element becomes its own flex item, so the sentence is chopped into columns with the code chips floating between narrow wrapped fragments. I screenshotted ch04: "Start CryptoRange-lite with [docker compose --profile ch04 up] and [b1-04-webhook] answers on [localhost:8104]. It serves the legacy [/hooks/v0/rates] and [/hooks/v1/rates] the new" reads as five ragged columns. Affected: 109 of the 169 checklist labels across 17 pages (ch03, ch04, ch10, appendix-c: every item). It is also the cause of the horizontal page scroll on phones (F2), because the `<code>` items refuse to wrap.
The same flex pattern breaks 11 flashcard backs (`.flashcard .back` is flex; text plus `<code>` splits) in ch03, ch04, ch05, ch11 and the appendices.
Fix without touching book.css: wrap the label text in one `<span>` (`<label><input type="checkbox"><span>...</span></label>`) and wrap flashcard back content in a single `<span>` or `<p>`. One scripted pass over the 17 files does it.

### F2 (major): the book is not usable on a phone

At 390 px every one of the 17 pages scrolls horizontally (`scrollWidth` 433 to 1475 px; worst: appendix-c 1475, ch13 1381, ch10 1041, ch04 940). The offenders are the checklist `<code>` items from F1 (for example ch13 `math/rand` sits at x = 1302). Separately, figure SVGs are `width:100%` with no minimum width, so a 960-unit viewBox renders at scale 0.34 on a phone: 12 px labels become 4 px and 10 px labels 3.4 px (measured; minimum 3.0 px in appendix-c). 84 of the 115 chapter figures use a 900 to 960 viewBox. At 1024 px wide (small laptop with the TOC sidebar) the same labels are 6.8 to 7.8 px. Desktop at 1280 is fine (9.2 px smallest).
Fix: in the figure wrapper (CSS or a small wrapper div) give technical svgs `min-width:640px` inside an `overflow-x:auto` container below about 700 px, or provide a rotate/zoom affordance. Without that, the "technical diagram" half of the brief only works on a desktop.

### F3 (major): quizzes can be passed without reading

The correct-answer sequence is the same in nearly every chapter: `cbdacbd` (ch01, 02, 05, 08, 09, 14), `cbdacb` (ch03, 06, 10, 11, 12), `cbdacba` (ch07, 13). Only ch04 (`cbadcba`) differs. So the key for question n is a fixed cycle; a reader who has done one chapter has the answers to the next. On top of that the correct option is the longest option in 81 of 93 questions (87 %): 7/7 in ch02, ch05, ch07 and ch08, 6/6 in ch06 and ch11. "Pick the longest" scores near full marks. This undermines the "naive reader to expert" promise, and the pattern also reads as machine-made. Shuffle the keys, and rewrite distractors so they are as long and as specific as the right answer.

### F4 (minor to moderate): connector lines and boundary lines strike through labels

Found by sampling every stroke against every text box (3+ sample points inside a text box), then eyeballing. Current as of the last run:

| Figure | What the reader sees |
|---|---|
| 2.6 | the green "failing test" feedback arrow runs vertically through "EXAMPLE: ORDER-LINK TOKEN" and through "customer edits / token to reach / another order" |
| 2.3 | new small "NexaEdge ingress" box straddles the zone edge and the TB4 boundary; TB4 label touched by a flow line |
| 3.5 | "12 random bytes" and "24 random bytes" are typeset on top of the cell dividers of the bar (looks struck through) |
| 4.5 | the red trust-boundary lines pass through "TLS ✓", "TLS 1.3 ✓" and "body + X-Payload-SHA256" |
| 6.3 (toggles all on) | the attack and fix captions (317 to 374 px of text) sit in a 100 px "OPEN NETWORK" zone; red and green lines overprint and the green arrow strikes the line above it |
| 6.8 | "enc ‖ ciphertext over SFTP (over SSH)" and "organisation boundary" are cut by the red dashed boundary |
| 9.3 | the dashed flow runs through "partner-integration-svc"; "TLS 1.3" labels on the two boundary lines are crossed |
| 10.4 | the red boundary line passes through "sig ✓ CA:TRUE ✓ pathlen ✓", "SAN must match (RFC 9525)", "AIA "CA Issuers" URL" and "fetch missing parent" |
| 11.6 | key-flow arrow through "NexaEdge"; boundary through "Bearer AT"; with attacks on, "A1: alg:none / HS256-with-public-key token" is 45 px wider than its zone |
| 12.8 | "tier 3 · DEK per customer per purpose" is struck by a key-flow arrow |
| 13.2 | the tangle lines run over "padding" and "compare" (intentional tangle, but the two words are the point of the picture) |
| 14.4 | the green "feedback: grow the corpus" curve runs along its own label |
| 1.7 | "mismanagement" (89 px) sits low in a 112 px circle and runs over the ring |
| A.3 | "X25519MLKEM768" is 110 px in a 108 px box, and the neighbouring cells "HMAC-SHA-256 ok", "SHA-256, SHA3-256" touch their borders |
| C.2 | "dependency wall" is printed on top of "Toolchains" (74 % overlap, unreadable); "network wall" label straddles two dashed boxes |
| C.5 | "127.0.0.1 only" overflows its zone by 16 px |
| 3.7 (toggles both on) | "same key K, same prefix P" and "host key made at first boot" overprint (83 %). The two buttons look like independent toggles, so a reader can reach this state; make them a radio pair or move the captions |

None of these is a showstopper, and some are only visible when the reader switches several layers on. All of them are the kind of thing that makes a figure look unfinished next to the otherwise tidy ones. Sequence-diagram labels sitting on lifelines (4.8, 8.9, 12.5, 10.8) are conventional and I did not count them.

### F5 (minor): tooltips are hover-only

`book.js` attaches `mouseenter/mousemove/mouseleave` only; the tip is `pointer-events:none`, nothing is focusable, and there is no touch path. 25 to 44 `data-tip` strings per chapter carry real teaching content, and six captions explicitly say "Hover each rung / the boxes / the secrets" (1.7, 1.8, 3.3, 3.5, 9.5, 10.3). On touch devices and for keyboard users that content does not exist. For Figure 1.7 the family definitions live only in the tooltips. Either repeat the content in the discussion paragraph or add `tabindex="0"` plus focus/tap handling in book.js.

### F6 (minor): quiz and nav markup inconsistencies

- Chapter nav labels are inconsistent: ch02, 04, 05, 06, 08, 11 use "← Previous" / "Next →"; ch01, 03, 07, 09, 10, 12, 13, 14 use plain "Previous" / "Next".
- `.widget` and `.prev` classes are used but not styled in book.css (harmless). `ch06` and others rely on inline-only classes (`dh-*`, `cc-*`, `hm-*`, `cd-*`), fine.
- Code blocks tagged `language-text` (10) and `language-plaintext` (10): `text` is not an hljs language, so highlight.js logs a warning per block. Use `plaintext` or drop the class.
- Reused widgets: `nonce-reuse` appears in ch05, ch12 and ch14, `avalanche` in ch04 and ch07. The ch12/ch14 uses are the identical toy XOR demo with a short intro; fine pedagogically, but the third time it is furniture.

## 3. Are the pictures "colourful friendly concept art AND technical diagrams"?

Mostly yes, and better than expected.

- Concept art that works well: 1.1 postcard/box/key, 1.4 five wishes for a parcel, 1.5 ECB tile grids, 2.1 Priya at the whiteboard, 2.4 adversary deck, 2.8 crypto-shredding with a paper shredder, 3.1 lottery drum vs music box, 3.4 four ticket-style cards (key, nonce, IV, salt), 4.1 fingerprint machine, 4.2 three-panel preimage/second preimage/collision, 5.2 codebook leak (a real original take on the ECB idea), 6.1 paint-mixing, 8.1/8.3/8.4/8.8 lockers, salt jars, GPU grid, the key that will not turn in the fake-domain door, 9.1/9.2 postcard vs sealed envelope and the handshake story, 10.1/10.7 passport model and renewal wheel, 12.1 hotel with room safes, 13.1/13.2 workshop shelf and plugs, 14.1 hairpin lock, 14.7 Glass Lantern, and Appendix A.2 (goal shelf), B.1 (napkin clock), C.3 (sandpit).
- Technical diagrams carry the weight in the second half. Art share of the figure count falls from 50 % (ch01, ch02) to 22 % (ch09); ch03, ch07 and ch09 sit at the minimum of two art figures each. The technical diagrams are mostly neutral `d-box` shapes with coloured strokes. Only 12 of the 73 technical figures use any `i-*` fill. The pages are readable but visibly more "box and arrow" from ch06 on, which is where the content also gets hardest. If one chapter is to get more art, ch09 (TLS) and ch07 (signatures; Fig 7.1/7.3 are good, then five box diagrams) are the candidates.
- Characters: the cast is almost never drawn. Figures that show a person: ch02 (Priya, Kabir), ch05 (Priya, Kabir), ch06 (Kabir, Tomás, Marcus as dots), ch08 (Kabir, Asha, Ravi), ch11 (Lena as a black silhouette), ch14 (Kabir, Priya). ch01, 03, 04, 07, 10, 12 draw no person at all, and Meera, Grace, Nadia and Diego are never drawn. Kabir is green in ch02/05/06/14 and blue in Figure 8.8. A reader following "Kabir's year" gets no recurring faces. A small fixed character kit (one colour and one silhouette per cast member, reused) would do more for the "story" feel than another technical diagram.
- Chapter opener art is a single translucent glyph per chapter (300 to 760 bytes of SVG): unique per chapter, tasteful, but it is a motif, not an illustration.
- Figure scale: many technical SVGs have 10 to 10.5 px captions; even at 1280 px these render at about 9.6 px. See F2.

## 4. Per-chapter results

Figure counts are `figure` elements. "Tog" is `.layer-toggles`. "Tabs" counts `.tabs` (of which steppers). "Struct" means all automated checks passed (ids, viewBox, colours, markers, toggle targets, tab counts, quiz/flashcard markup, checklist keys, TOC ids, nav links, assets); there were zero structural issues on every page.

| Ch | Figs (art/tech) | Tog | Tabs (stepper) | Quiz | Flash | Interactive widgets | Struct | Visual / reader-experience defects (current) |
|---|---|---|---|---|---|---|---|---|
| 01 | 8 (4/4) | 1 | 4 (1) | 7 | 9 | ECB playground (inline JS, works) | pass | 1.7 "mismanagement" over ring; checklist F1 (5/8 items); phone scrollW 779 |
| 02 | 8 (4/4) | 2 | 2 (1) | 7 | 8 | `mosca` | pass | 2.6 arrow through labels; 2.3 new "NexaEdge ingress" box straddles TB4; 2.2 dashed loop touches "Deletion"/"Processing" labels (seen earlier, not re-measured); checklist 3/8; phone 658 |
| 03 | 7 (2/5) | 2 | 3 (0) | 6 | 8 | seed cracker + birthday calc (inline JS, work) | pass | 3.5 labels over cell dividers; 3.7 both layers on overprints; checklist 9/9; phone 549 |
| 04 | 11 (3/8) | 3 | 3 (0) | 7 | 9 | `avalanche` | pass | 4.5 boundary lines through labels; checklist 9/9 (worst items hold three `<code>` chips); phone 940; quiz key `cbadcba` is the only non-cycle |
| 05 | 9 (4/5) | 2 | 3 (0) | 7 | 9 | `nonce-reuse` | pass | cleanest chapter; 5.7 envelope art is busy (flap strokes cross the "Swap the label" copy); checklist 5/9 |
| 06 | 9 (3/6) | 2 | 3 (0) | 6 | 8 | toy DH (inline JS, works) | pass | 6.3 all-on spill; 6.8 SFTP label cut; checklist 3/9; phone 551 |
| 07 | 7 (2/5) | 2 | 3 (1) | 7 | 10 | `avalanche` (well placed, before "why collision resistance matters") | pass | no current overlap defects; only 2 art figures; checklist 7/9; phone 649 |
| 08 | 9 (3/6) | 1 | 5 (1) | 7 | 8 | crack-cost calc (inline JS, works) | pass | no current defects; checklist 6/10; phone 626 |
| 09 | 9 (2/7) | 4 | 3 (1) | 7 | 10 | none | pass | 9.3 dashed line through "partner-integration-svc", TLS labels crossed; 9.4 ClientHello extension lines packed tight under the arrow; only 2 art figures for the hardest protocol chapter; phone 599 |
| 10 | 8 (3/5) | 1 | 4 (1) | 6 | 9 | chain doctor + host matcher (inline JS, work) | pass | 10.4 boundary line through four labels; checklist 8/8; phone 1041 |
| 11 | 8 (3/5) | 1 | 2 (1) | 6 | 9 | JWT inspector (inline JS, works) | pass | 11.6 labels struck, A1 overflows zone with attacks on; (11.2 and 11.5 clipping fixed during review); phone 449 |
| 12 | 8 (3/5) | 2 | 5 (1) | 6 | 10 | `nonce-reuse` (reused) | pass | 12.8 "tier 3" label struck by key-flow; checklist 7/8; phone 864 |
| 13 | 7 (3/4) | 1 | 4 (1) | 7 | 10 | none | pass | 13.2 tangle lines over "padding"/"compare"; checklist 9/11; phone 1381 |
| 14 | 7 (3/4) | 2 | 6 (1) | 7 | 8 | `nonce-reuse` (reused) | pass | 14.4 curve through its label; two checklists (26 items, 7 broken); phone 670 |
| A | 7 (2/5) | 4 | 2 (1) | 7 | 8 | none | pass | A.3 cell text at or over box width |
| B | 9 (3/6) | 4 | 3 (0) | 7 | 10 | inline JS (`ab-*`), no errors | pass | 8/9 checklist items broken; figure ids are lowercase (`fig-b-1`) while the other pages use `fig-N-k`, consistent within the page |
| C | 7 (3/4) | 2 | 3 (1) | 6 | 10 | none | pass | C.2 "dependency wall"/"Toolchains" overprint; C.5 label overflow; checklist 9/9; phone 1475 |

Totals, ch01 to ch14: 115 figures (42 art, 73 technical), 26 layer-toggle figures (plus 10 toggle controls in the appendices), 50 `.tabs` (10 steppers), 0 broken; 93 quizzes (all structurally valid), 125 flashcards, 468 hover tips.

## 5. What I would do, in order

1. F1: wrap checklist label text and flashcard back content in a `<span>`. It is the single biggest visible defect and fixes most of F2's horizontal scroll.
2. F2: make technical SVGs scroll horizontally (or pan/zoom) below about 700 px; do not let them scale to 3 to 4 px text.
3. F3: shuffle quiz answer positions and equalise option length.
4. F4: nudge the listed labels (most need 10 to 20 px) and split Figure 6.3's three caption blocks so they stop overprinting; consider radio-style toggles for bad/good pairs (3.7, 6.3, 9.9).
5. F5: add the hover content to the discussions of the six hover-reliant figures, or add focus/tap to `book.js`.
6. If there is time for art: a reusable character kit and one extra concept illustration each for ch07 and ch09.
