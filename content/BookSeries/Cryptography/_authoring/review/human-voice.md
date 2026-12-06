# Book 1 review: does it read as written by a human?

Lens: AI tells in prose, rhythm, dialogue and structure. Scope: all 14 chapters (ch01..ch14.html), measured by script on tag-stripped text with code, SVG and script blocks removed. Chapters 1, 6, 10 and 14 were read closely, most of ch12 was read, and the opening and closing scene of every chapter was read. Dialogue boxes were extracted and measured for all 14. Another process is editing these files, so line numbers are deliberately not given. Quotes were taken from the files on 2026-12-05.

## Verdict

The sentence-level prose is better than most AI-assisted technical writing. Scenes are specific (a 01:40 email from "F." about a baby car seat in Pune, a 140 ms homepage, samosas in the war room), the jokes are sometimes funny ("a cat that has found a very interesting bird"), and the banned-word list is nearly clean. A reader will not be put off by any single page.

The AI fingerprint is in the architecture and the repetition across chapters, which a reader who goes through all 14 will feel by about Chapter 5:

1. Eight chapters close with the same beat: Kabir is leaving, a colleague drops a new problem on him, Priya says "Bring X on Monday".
2. Thirteen of 14 chapters open with a Priya aphorism in the same contrast shape.
3. "I have seen this in three companies" is used as a stock authority move in 9 of 14 chapters.
4. About half of all 115 figures are followed by a paragraph that opens "Look at / Read the / Follow the / Count the / Notice".
5. The prose cites the "author's course notes" as if the reader could open them, and every chapter's Sources list prints local file paths. That reads as assembled, not written.
6. Chapters are stamped from one mould (one takeaways box, one CADR, 6-7 quiz items, 8-10 flashcards, 1-3 "In plain words", 1 Expert corner, 2 scenes), so no chapter surprises the reader in form.

What is NOT a problem (checked, so you do not waste time): banned stock phrases, em-dash density in body prose, and "not X but Y" density are all low. Details below.

## 1. Metrics per chapter

Body prose only (code, SVG, script excluded). "Bold" counts bolded terms in prose, excluding dialogue speaker labels.

| Ch | Words | Em dash /1k | Semicolon /1k | Colon /1k | Bold /1k | "exactly" | "quietly" | "I have seen/reviewed" |
|----|-------|-------------|---------------|-----------|----------|-----------|-----------|------------------------|
| 1 | 10,913 | 0.3 | 5.3 | 10.9 | 5.8 | 14 | 2 | 3 |
| 2 | 11,125 | 0.2 | 7.0 | 13.6 | 6.0 | 3 | 0 | 0 |
| 3 | 10,648 | 0.5 | 8.4 | 12.0 | 3.4 | 11 | 1 | 1 |
| 4 | 9,614 | 0.2 | 4.7 | 9.0 | 5.0 | 10 | 0 | 1 |
| 5 | 8,639 | 0.3 | 8.2 | 8.9 | 3.6 | 14 | 2 | 1 |
| 6 | 10,317 | 0.4 | 5.8 | 12.9 | 7.1 | 7 | 1 | 2 |
| 7 | 11,170 | 0.4 | 6.3 | 9.9 | 4.7 | 19 | 0 | 2 |
| 8 | 10,257 | 0.3 | 9.2 | 10.8 | 5.5 | 7 | 1 | 1 |
| 9 | 10,733 | 0.3 | 7.9 | 9.4 | 3.8 | 8 | 3 | 2 |
| 10 | 11,119 | 1.8* | 7.2 | 14.9 | 6.4 | 11 | 5 | 1 |
| 11 | 10,553 | 0.3 | 5.5 | 11.9 | 7.2 | 10 | 1 | 2 |
| 12 | 11,012 | 0.2 | 9.5 | 9.3 | 2.7 | 7 | 1 | 2 |
| 13 | 10,187 | 0.2 | 7.5 | 10.9 | 4.0 | 7 | 1 | 1 |
| 14 | 9,717 | 0.3 | 5.8 | 10.9 | 3.5 | 11 | 0 | 2 |

*Ch10's spike is the Sources list ("RFC 5280 -- ..."), not prose.

Reading the numbers:

- Banned phrases (delve, dive into, it's worth noting, in today's, robust, seamless, leverage, tapestry, landscape, game-changer, a testament to, journey, realm, navigate, holistic): zero hits in all 14 chapters. Residual soft tells: "simply" about 18, "elegant" 4, "essential" about 6, "ultimately" 1, "importantly" 1. Not worth a pass.
- Em dashes are almost absent from body prose (about 0.3 per 1,000 words; a typical human essayist is 2-6). That is itself odd. It looks like a purge was applied, and the punctuation that replaced them is the next tell.
- Colons average about 11 and semicolons about 7 per 1,000 words. Ordinary expository prose runs roughly 3-5 colons and 1-3 semicolons. Where a human would use a dash or a full stop, the manuscript uses "X: Y; Z; W", which gives a rhythmic sameness (see section 8).
- Bold runs 3-7 per 1,000 words, mostly glossary terms on first use. Defensible for a textbook, but it is also used mid-sentence for emphasis in narrative ("**contain first, understand second, fix third**"). Mild.
- "Not X, but Y" density is moderate (about 2-5 per chapter), see section 7. Not the problem it usually is.

## 2. Every chapter ends the same way (highest severity)

The pattern: Kabir is finishing up; a colleague (Tomas, Lena, Marcus) arrives with a new problem; Priya answers with a one-line teaser ending "Bring [object]".

Evidence, quoted:

- ch03: "He was packing up when Tomas Reyes, the B2B integration architect, appeared at the end of the row with his laptop open and the expression of someone carrying bad news on behalf of somebody else." Priya: "Kabir, bring the good markers on Monday."
- ch04: Priya: "On Monday we rebuild them properly... Bring the penguin." Narration: "Kabir had no idea what the penguin meant. He found out on Monday."
- ch05: "He was packing up when Tomas Reyes leaned over the partition with a laptop and a worried look." Priya, "(from across the room, not looking up)": "Monday, Kaveri room. Bring paint."
- ch06: Lena: "I did not break your encryption." Priya: "Then we write it Monday. Bring the wax and a candle, Kabir. I am, again, serious."
- ch10: "He was packing his bag when Lena appeared at his desk, laptop open..." Lena: "Bring tea on Monday. Priya's going to want the big whiteboard."
- ch11: "He was clearing his review queue when a support ticket landed in the partner channel by mistake." Priya: "Bring Nadia on Monday; it's her database. And Kabir: well done this week."
- ch12: "Bring the list. And the tea."
- ch13: "Bring a checklist on Monday. Bring Lena, too."

That is 8 chapters ending with "Bring ..." (plus ch11 and ch12 both also open with "Bring tea"). Ch07, ch08 and ch09 end on a Priya variant ("Kabir, put the kettle on", "Put your coat on the chair, Kabir"), and ch02 ends on "I have a bad feeling it imports random." / "It did." Only ch01 (reflective) and ch14 (Lena's red-team reveal) break the template, and ch14 still uses its hand-off shape (Lena arrives uninvited with a new threat).

Why a reader hears an AI: a human serial author varies the exit. This is a template cliffhanger with a prop, and the prop jokes ("Bring the penguin", "Bring paint", "Bring the wax") stop being funny at the third repetition.

Linked pattern: "Lena finds a hole in what Kabir just shipped and says so cheerfully" closes ch06, ch10 and ch14 and opens ch07, ch08 and ch11.

Fix: keep the Monday teaser for at most 3 chapters. Vary the others: end mid-task with no hand-off; end on an artefact (a Slack message, a diff, a dashboard number); end with a failure Kabir does not understand yet and Priya does not explain; end on a cost (a bill, a postmortem line, a rejected PR). Never twice in a row.

Rewrite for ch05's closing (original quoted above). Suggested:

> The v2 tokens went live on Thursday night. By Friday evening the legacy route had served its last few hundred hits and the dashboard showed zero tag failures, apart from a burst at 11:20 that was Lena, checking. Kabir wrote back to the customer in Pune himself, two sentences, and left the CADR out of it.
>
> Tomas's calendar invite landed at 17:58: "Kestrel Freight, key exchange, Kaveri room, Monday 10:00. Nobody has met these people." Kabir accepted it, then opened a new tab and typed "how do two strangers agree a secret".

## 3. The Priya epigraph is a machine

Thirteen of 14 chapters open with a one-line aphorism by Priya (ch10 by Diego), almost always in the same contrast shape and with a "where she said it" tag.

- ch04: "A checksum tells you the parcel arrived in one piece. It says nothing about who packed it."
- ch07: "A lock tells you who can read it. A seal tells you who wrote it. Stop asking one to do the other's job."
- ch08: "The server's job is to recognise your password, not to remember it. Those are very different jobs, and most breaches live in the gap."
- ch10: "A certificate is a promise with a date on it. The date is the part everybody forgets."
- ch11: "A token is a promise someone else made about you. Your job is to check who made it, who it was made for, and whether it has gone stale."
- ch13: "Nobody gets fired for calling AESGCM. People get paged for the forty lines they wrote around it."
- ch14: "A crypto bug never throws an exception. It just smiles, returns bytes, and waits for someone cleverer than you."

Problems: they all sound like bumper stickers (symmetric, parallel, quotable); ch10 and ch11 both define a thing as "a promise"; the ch13 line is reused in ch14 dialogue ("Nobody writes AES, Marcus. People write the forty lines around it."), and "forty lines" is also a literal count in ch03 ("Under it was forty lines of Python") and ch13. Real people do not talk like a fortune cookie fourteen times.

Fix: replace most epigraphs with in-world artefacts that carry story information: a log line, a commit message, a Slack timestamp, the first line of a ticket, a sticky note that says something wrong. Example for ch07: `payments-svc  refund approved  amount=38400.00  sig=OK  03:47:02`. That is more interesting than "A lock tells you who can read it" and sets the scene. Keep Priya aphorisms for at most 3 chapters.

## 4. "I have seen this in three companies" (credibility and AI tell)

The formula appears, with the number three each time:

- ch01: "I have reviewed systems at three different companies that shipped tokens encrypted in ECB mode."
- ch04: "I have seen this exact pattern in three different companies, always with a reassuring header name and always with 'verified' in the logs."
- ch05: "I have seen both in production code at three different companies, and in two of them the comment above the code said 'secure'."
- ch06: "I have reviewed three internal 'secure channel' libraries over the years..."
- ch07: "I have watched teams ship signed webhooks without it at three different companies"
- ch08: "I have seen this exact function, nearly character for character, in three companies"
- ch09: "I have seen the first row of that table in three companies, and every time the flag had arrived with a comment promising to remove it before production"
- ch12: "I have seen this exact meeting go wrong in three companies, always the same way"
- ch13: author box: "I have reviewed the 'helper copied from a forum answer' in three different companies, in three languages"

Nine uses of "three" is the signature of generated authority. Related: ch03 ("the same pattern in a referral-code helper and three internal tools") and ch11 ("I have seen ... twice"; "more token verifiers than I can count, in banks, logistics firms and two startups that no longer exist"). Whether or not the author did see these, the repeated formula reads as invented. If any are untrue, they are also a trust problem for a technical book. Rule for the author: keep only claims you can defend, and give each one a different shape.

Rewrite for ch04 (original above):

> The version I remember best had a header called `X-Verified: true`. Nothing in our code set it. The proxy in front forwarded whatever the client sent, and the logs dutifully recorded "verified".

(Use only if true. Otherwise cut the sentence; the point stands without it.)

## 5. Source scaffolding leaks into the reader's text

- ch10: "The author's course notes have a tidy summary of certificate 'kinds', and Kabir had read a version of it before." (A fictional character reading the real author's notes: breaks the frame and tells the reader a document exists that they cannot see.)
- ch11 has a callout titled "A note on the author's course notes": "Two details in the course material behind this chapter differ from the standards and libraries, and the standards win..." This is an editor's reconciliation memo, not reader content.
- ch12: "The author's course notes flag exactly this in a reference implementation, and I have seen it in production code twice."
- ch14: "The fix was the rule from the author's course notes that I would tattoo on every parser author" and "The author's course notes carry a 46-item checklist; the version below is the condensed one Kabir kept at his desk."
- ch14: "A small warning from the author's own notes, because I tripped over it while writing this chapter: older checklists often say 'use RFC 2202 for HMAC vectors'..."
- Every chapter's Sources list ends with 4-6 lines like "Author's course notes: Learning/06-Cryptography-Engineering/01-cryptography-foundations.md" and "Author's course notes: Cryptography_Unlocked.docx (chapters 1-4)" (about 70 lines across the book). Local file paths in a published reference list read like an AI's provenance log.

Fix: delete the callout in ch11, rewrite the prose mentions as the author's own voice ("A checklist I keep has 46 items; here is the condensed one"), and remove all course-notes lines from Sources (or replace with one line in the front matter).

## 6. Dialogue: mostly a lecture with a straight man

What works: Marcus is blunt and short ("Is it exploitable at scale or is it one curious customer?"), Lena is teasing ("Good weekend? Mine was productive."), Diego is flat ("Not guessing. I'm looking at the mailbox. Four reminders. Unopened."). ch12's opening is the best dialogue in the book: "Encrypted against whom?" / "Against... people who steal the database?" / "It's guarding one door very well. Today we lock the drawers inside the building too."

What does not: the formal dialogue boxes are 2-6 per chapter, and the real teaching happens in narration with Kabir as the question-setter. Measured from the dialogue boxes: Kabir's lines average 10-22 words, Priya's 17-47, with Priya turns of 60-73 words in ch03, ch10, ch11 and ch12. Kabir's turns are usually a cue ("So X?", "Why?", "What's ECB?") that Priya answers with a mini-lecture.

Worst example, ch03, Priya in dialogue:

> "Your college notes are about fifteen years behind the kernel. On any modern Linux, both read from the same CSPRNG. Since kernel 5.6, /dev/random only blocks until the generator has been seeded once at boot, and after that it behaves like /dev/urandom. The old idea that entropy gets 'used up' by reading was a misreading of how a CSPRNG works. Use getrandom(), or better, your language's wrapper, and stop worrying about which file."

Five sentences of reference manual delivered in one breath. Real people interrupt. Suggested:

> "Your college notes are fifteen years behind the kernel."
> Kabir's face fell. "The blocking thing?"
> "Since 5.6, `/dev/random` blocks once, at boot, until it's seeded. After that it's `/dev/urandom` with a different name. Entropy doesn't get used up by reading it."
> "So which one do I open?"
> "Neither. Call getrandom(), or whatever your language wraps it in."

Another pattern, ch10, the "Socratic stooge" chain:

> "Then who signs the daily certificates?"
> "An intermediate CA. The root signs a certificate for the intermediate once, saying 'this key may issue certificates on my behalf'. The intermediate signs the thousands of certificates issued every day..."

Kabir asks the exact next question every time, which no real newcomer does. Let him get it wrong once:

> "So the root signs everything. Fine. Where does it live, the build server?"
> Priya laughed. "If that server is ever compromised, anyone can mint a certificate for any website on earth, and every phone in the country believes it. Try again."

Also: ch10 "Priya smiled the smile of someone who has been waiting for a question." and ch06 "Priya shook her head slowly, the way she did when a junior was one step from a bug she had seen before." are the narrator explaining Priya's mood instead of showing it.

Simile tic ("the expression of someone who..."): five times.

- ch01: "the calm of someone who had been woken up for worse"
- ch03: "the expression of someone carrying bad news on behalf of somebody else"
- ch06: "the expression of someone who had been in a contract meeting since eight"
- ch10: "the expression of a cat that has found a very interesting bird"
- ch14: "the expression of someone about to be asked for more CI minutes"

Each is individually fine; five is a habit. Keep the cat, cut the other four to a concrete detail (a coffee ring on the laptop, a lanyard worn backwards).

## 7. Rhythm and rhetorical tics

Post-figure imperatives. Of 115 captioned figures, about 50 are followed by a paragraph that begins with an imperative: "Look at" (15), "Read the" (12), "Follow the" (5), "Count the" (4), "Turn on" (4), "Notice where/that" (5), "Trace the" (2), "Start with" (2). Examples:

- ch10: "Look at the officer's checklist, because it is the same checklist your TLS library runs, in roughly the same order."
- ch14: "Look at the right-hand lock and ask what test would have failed." and "Look at the cracked pane, upper right."
- ch03: "Look at the right-hand panel and ask the only question that matters in security..."
- ch05: "Count the colours." / "Read the red text on the right of each row."

Fix: tell the reader what the figure shows in the sentence that introduces it, and write the paragraph after it as ordinary prose. Or put the walk-through into the caption. Cut half of these.

"Not X. It is Y" pairs. Not heavy (2-5 per chapter) but visible in teachable-moment sentences:

- ch01: "Writing these limits into the design document is not pessimism. It is how you make sure the other controls get built."
- ch02: "STRIDE is not a list of six cryptographic problems. It is a list of six kinds of problem, of which cryptography fixes some parts."
- ch03: "It is not that the seed is hidden better. It is that, from your application's point of view, there is no seed to find." and "The lesson for engineers is not about one algorithm. It is that a random generator is a trust anchor..."
- ch09: "HTTPS is not a different protocol from HTTP. It is ordinary HTTP..." and "Kabir's actual deliverable from the review was not a comment on the pull request. It was a CI rule..."
- ch13: "It is not a formula. It is a list of questions..."
- ch14: "The bug was not stupid. It was the kind of bug that every team writes..."

Trim to the ones that correct a real misconception (the ch09 HTTPS/HTTP one does). Fold the rest into direct statements.

Announced enumerations ("Three details in that code deserve a sentence each", "Two things happen at creation that cannot be fixed later", "Two small details are doing real work there", "Two things in this drawing trip people up"): about 66 hits for "two/three/four/five ... things/reasons/details/habits/questions" across the book. Just say the things.

Neat-moral endings. Many sections end on a one-line maxim:

- ch02: "A model that protects the data and forgets the key has protected nothing; Book 3 is largely about this second lifecycle."
- ch05: "Derive separate keys, and verify before you decrypt." / "The green bar is the whole lesson: ..." / "Sometimes the best encryption is none."
- ch08: "The slow hash cannot make a terrible password good, but it turns a mediocre password into one that is not worth the electricity."
- ch01: "Cryptography never replaces authorisation. Check who is asking, even when the token is perfect."

Individually good. In bulk they give every section the same shape (point, evidence, aphorism). For about a third of sections, stop one sentence earlier.

Sentimental summary lines (worst offenders):

- ch01 final scene: "Kabir watched the CI pipeline run the repeated-block detector over ten thousand fresh tokens and report zero hits, and felt something he had not felt about his college project: that he understood not just what the code did, but what it promised." (Also "not just X, but Y".) Rewrite: "Kabir watched the CI pipeline run the repeated-block detector over ten thousand fresh tokens and report zero hits. He refreshed the page anyway."
- ch01 closing dialogue: Priya: "Good. That's the honest answer, and it's where every good design starts. Clear the big whiteboard on the fourth floor." Rewrite: "Clear the big whiteboard on the fourth floor. Tomorrow we follow one order from the Buy button to the day we delete it, and I want every person who might want to read it written down."
- ch14 final paragraph: "Book 1 has been about building each pane well: AEAD instead of ECB, Argon2id instead of SHA-256, strict verification instead of hopeful parsing... You now have everything you need to read those findings the way a defender should: as review comments with a failing test attached." This is a brochure sentence. Cut it, keep the Figure 14.7 caption, and end on Kabir. Suggested:
  > Kabir looked at the date on the rules-of-engagement PDF. Six weeks. Since Sunday he had written about forty negative tests, and an hour ago he could not have said which of them he trusted.
  > "Which service goes first?" he asked.
  > "The one with the nicest dashboard," Lena said.

Repeated gags and images (each good once):

- "said a word that does not belong in a book" (ch10) and "replied with a single word that I will not print, followed by 'good catch'" (ch14).
- "the highest form of praise" (ch12: "Nobody had complained, which in support is the highest form of praise") and "the highest praise available" (ch14: "Kabir decided later that this was the highest praise available"). Rewrite for ch14: "Priya was in the doorway with her tea. She read the last slide over his shoulder, took one sip, and went back to her desk."
- "boring" as compliment: ch08 "boring. well done.", ch14 "They are boring to read, which is a compliment.", ch05 "one boring error", ch14 "one boring, identical error", ch07 "The lessons are boring and essential".
- Setting-by-smell: ch02 "smelled of floor polish and the masala chai", ch08 "smelled of marker ink and the cardamom from Priya's thermos", ch09 "smelled of samosas and the specific anxiety of a change freeze", ch14 "smelled of the filter coffee Diego brewed too strong".
- "read it twice": ch01 ("He read the message twice", "Kabir read it twice"), ch05, ch08 ("read it again"), ch12 ("a comment he read twice").
- "quietly": about 17 uses (ch01 "it had quietly declined", ch03 "quietly used random", ch10 five times). Thematically justified, but trim.
- "exactly": 14 in ch01, 19 in ch07 (mostly "exactly one party", which is technical). Elsewhere it is a conversational tic in Priya's lines.

## 8. Punctuation compensation (colon/semicolon stacks)

With dashes gone, long sentences are chained with colons and semicolons. Examples:

- ch08: "What the server must check, on every authentication: the challenge matches one it issued and has not been used; the origin in clientDataJSON is one of your exact origins; the rpIdHash equals SHA-256 of your RP ID; the user-present and (for passwordless) user-verified flags are set; the signature verifies under the stored public key with the stored algorithm; and the signature counter behaves." This is a list wearing a sentence; make it six bullets.
- ch02: "So processing-stage controls are about shrinking the plaintext's footprint: decrypt as late as possible and only the fields needed; never log Restricted values; keep keys in a key service and ask it to perform operations, rather than loading raw key bytes into every pod where possible; disable core dumps or treat them as Restricted data; strip secrets from error messages and stack traces."
- ch03: "The point here is the shape: the key comes from the CSPRNG once and lives somewhere safe; a fresh nonce comes from the CSPRNG for every single message and travels in the clear, glued to the front of the ciphertext; the salt is random and stored next to whatever it salts."

Fix: split into short sentences or a list; allow a real dash or parenthetical now and then. A human editor would not hold the book to zero dashes; reinstate a few where a dash is the natural punctuation.

## 9. Over-uniform chapter template

Counting callout classes per chapter:

- takeaways: exactly 1 in every chapter. CADR: exactly 1. Quiz items: 6-7 in every chapter. Flashcards: 8-10. "In plain words": 1-3. "Analogy": 1-3 (10 chapters have exactly 1). "Expert corner": 1-2. Scene blocks: 2-3. Dialogue boxes: 2-6.
- Every chapter has a "What you'll be able to do" list (six verb-first bullets) and a "What to remember" list (8-9 bullets).
- The "Common mistake" callout often begins with a fake colleague quotation and a "I have reviewed..." sentence (ch01: "Go doesn't even have an ECB mode, so we can't make this mistake."; ch06: "We use ECDH, so we are protected against man-in-the-middle.").
- Each chapter has one household analogy and a new one each time (postcard/box, penguin/tile, padlock/paint, wax seal, passport, drawer/safe). That variety is good, but "envelope" is also a technical term (nexacrypt envelope in ch12-14), so the analogy vocabulary collides with code: "envelope" appears 23, 17 and 39 times in ch12, ch13 and ch14.

Fix: let some chapters skip the CADR, run a shorter quiz, put the lab first, or end on the lab. A chapter that breaks the template now and then is the strongest signal of a human hand. Rewrite two chapters' "What to remember" as two short paragraphs ("If you only keep three things...") to break the look.

## 10. Smaller notes

- "Hold that thought" appears in ch01, ch06 and ch07. Fine once.
- The author-voice "I" sits beside a fictional company with fictional staff. "I have tidied them only a little" (ch02, about Kabir's notes) and "a single word that I will not print" (ch14) blur narrator and author in a way that is charming once and confusing three times.
- The objectives block is a heading ("What you'll be able to do") in most chapters but an inline sentence ("By the end of the chapter you will be able to:") in ch06, which looks like a different generation run. Pick one.
- Continuity (outside this lens but visible from the voice pass): ch11 ends with a support ticket pasted into the partner channel exposing a birth date; ch12 opens with a different trigger (a customer phoned the DPO, and "Grace Liu had forwarded it to Priya with one line: 'Please tell me this is a UI bug.'"). The ch11 closing and the ch12 opening do not connect.

## 11. Priorities for the author (in order of reader impact)

1. Break the "packing up / Bring X on Monday" ending (section 2). Rewrite at least 5 of the 8 endings.
2. Remove "author's course notes" from prose, the ch11 callout and every Sources list (section 5).
3. Replace the "three companies" formula with one true, concrete anecdote per chapter or none (section 4).
4. Replace 9-10 of the 13 Priya epigraphs with in-world artefacts (section 3).
5. Cut about half of the post-figure imperatives and the announced "Two things..." enumerations (section 7).
6. Make Kabir get things wrong in dialogue; shorten Priya's turns; let people interrupt (section 6).
7. Restore a handful of dashes; break up colon/semicolon chains into lists (section 8).
8. Vary the chapter template (section 9).

## 12. What is working (keep it)

- Ch01's opening ("polite in the way that only very alarming messages are polite"), the customer "F." who reported and stopped, and Kabir flipping OLINK_LEGACY_ENABLED at 02:19 are specific, human and credible.
- Ch10's war room: "Not a slope. A cliff." and the "Never again" corkboard.
- Ch12's "Encrypted against whom?" scene and "Lena did not."
- Honest hedging: "The issuer here is invented, because I do not want to put words in a real CA's mouth" (ch10); "which matters for some compliance reviews and to nobody else" (ch05).
- Banned-word hygiene is excellent. Do not over-edit the sentence level; the work is structural.
