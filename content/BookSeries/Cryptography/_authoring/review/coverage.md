# Book 1 gap audit against the author's master prompt

Scope: `book1/ch01.html` to `ch14.html`, `appendix-a/b/c.html`, `book1/index.html`, blueprint `book1.html`, briefs `SERIES-SPEC.md` and `STORY-STYLE.md`. Manuscript files were read-only. Another process was editing them while I worked; the appendices appeared mid-review and were re-checked after they landed.

## Verdict

The manuscript is broad and, in prose, well covered. All 14 chapters have a CADR with the eight required fields, a lab, a quiz set and 8 to 12 SVGs. Python, Go and Rust code appears in every chapter that needs it. All 62 Python listings parse. The eight lifecycle stages are all named in Chapter 2, with a stage-by-stage table.

The gaps are mostly about whether a reader can actually do the work. The labs are not runnable from what exists on disk. Lab names and ports disagree with the appendix. The blueprint's IDs no longer match the manuscript. The threat model built in Chapter 2 is never used again. There is no teaching of how a service holds its own secrets. Details follow, ranked.

---

## MAJOR

### M1. The labs are not runnable: the repository they depend on does not exist

Appendix C says: "Every chapter lab lives in labs/b1-chNN/, with one subfolder per language and a README.md" and gives `cd labs/range && docker compose --profile ch05 up -d --build`. Its compose file builds `./services/b1-01-olink`, `b1-03-promo`, `b1-04-webhook`, `b1-05-token`, `b1-07-refunds`, `b1-08-signin` and `b1-11-reports`. None of this exists. `find` over the repo shows no `labs/` directory and no `.py`, `.go`, `.rs`, `Dockerfile` or compose file under `BookSeries`. The only candidates were Appendix C's own snippets in `_authoring/tmp`, which had been removed by the time of my second listing.

Chapters rely on artefacts that are not shown anywhere in the book:
- Ch 4: "use the lab's lenext.py helper", "run the lab's timing_probe.py", `vectors/ch04-webhook.json`.
- Ch 8: "python gen_users.py --n 2000 --scheme sha256", "the lab's mock KMS".
- Ch 5: `splice.py`, plus a `telemetry-faulty` service for the nonce-reuse step.
- Ch 3: `seed_search.py`, a lab-only `/codes/verify` endpoint.

Effect: a reader gets the expected-output blocks but cannot reproduce them. The vulnerable services are the heart of "attack, then fix", and they are not authored.

Fix, either of these:
- Write the seven vulnerable services and the helper scripts, and ship them as a companion repo.
- State in the Preface and in Appendix C that the repo is forthcoming, and inline each vulnerable service's source (about 40 lines each) in the lab box.

### M2. Lab names, ports and folder paths contradict Appendix C

| Chapter says | Appendix C compose says |
|---|---|
| ch03: `docker compose up promo-svc-replica` | service `b1-03-promo`, profile `ch03`, port 8103 |
| ch04: "running the legacy-rates and rates-v1 containers", `localhost:8404` | `b1-04-webhook`, port 8104 |
| ch05: `docker compose up orders-legacy orders-v2 telemetry-faulty`; expected output uses `http://localhost:8081/o/2/` | `b1-05-token`, port 8105; no telemetry service |
| ch09: "start the mitm-proxy service" | service is called `mitm` |
| ch07 stretch: `legacy-label-signer` | not in compose |
| ch10: `partner-client-lite`, `edge-lite` | compose has `step-ca` and `b1-09-edge` only |

Folder paths in the chapters: `labs/b1-ch02`, `labs/ch07`, `labs/b1-ch08`, `labs/b1-ch11`, `labs/b1-ch12/compose.yaml`, `book1/lab13`. Appendix C uses `labs/range/compose.yaml` and `labs/b1-chNN/`. Appendix C itself admits it: "A few chapter drafts refer to the same folders by older names (book1/lab13, labs/ch07)".

Fix: one naming pass over all fourteen labs. The compose file is the authority.

### M3. The blueprint page is stale: lab and CADR IDs now mean different things

`book1.html` lists 16 labs (LAB-B1-01..16) and 13 CADRs. The manuscript has 14 labs plus LAB-B1-00 in Appendix C, and 14 CADRs. STORY-STYLE section 6 says to keep IDs consistent with the blueprint. Eleven of thirteen CADR IDs now point to different decisions:

| ID | Blueprint | Manuscript |
|---|---|---|
| CADR-B1-02 | Password storage | "Threat model first: a register gate" |
| CADR-B1-05 | Partner webhook HMAC | Order-link token v2 (the webhook is -04) |
| CADR-B1-08 | TLS baseline | Customer credential storage |
| CADR-B1-09 | Internal certs via ACME | Transport security policy |
| CADR-B1-10 | API token format | Certificate lifecycle |
| CADR-B1-11 | Field-level encryption | API token format |
| CADR-B1-12 | Approved libraries | Field-level encryption |
| CADR-B1-13 | CI test gates | Libraries behind nexacrypt |

Labs drift the same way. Blueprint LAB-B1-05 is "Breaking ECB and static-IV tokens". Manuscript LAB-B1-05 is "Rebuild the order-link token". Blueprint LAB-B1-10 is "Passkey sign-in prototype". Manuscript LAB-B1-10 is the mini-PKI. Books 2 to 5 do not currently cite B1 IDs (grep found none), so nothing is broken yet, but any future cross-reference will be wrong.

Fix: regenerate the blueprint's lab and CADR tables from the manuscript, or freeze the manuscript numbering and mark the blueprint superseded.

### M4. Secret handling for services is not taught: where a key lives, how a service gets it, what happens when it leaks

The book says "load keys from a secret store" about ten times and never shows how.
- ch05 CADR: "Key per purpose derived with HKDF-SHA-256 from a master in Vault". Nothing explains how the pod authenticates to Vault, which is the secret-zero problem.
- ch12: "Keys from the key service via workload identity, never from source, config files or environment variables". This is asserted, not taught. Kabir's own objection in ch12 ("If I load a 32-byte key from an environment variable, haven't I just moved the birthday problem to whoever can read the pod spec?") gets only a short answer.
- ch13's forum helper has `SECRET = os.environ.get("NOTIF_SECRET", "nexa-notif-2023")`. The default-secret smell is flagged, but the right pattern is not.

Searched across all chapters, zero hits for: gitleaks, trufflehog, secret scanning, GitHub Actions, secret zero. One hit for CI/CD, in passing. Not covered at all:
- Kubernetes Secrets are base64, not encryption.
- CI/CD variables and what leaks into build logs.
- Keys baked into container image layers.
- `.env` files.
- Private-key files on disk: PKCS#8 encryption, file mode, never in the repo (one passing mention in ch09).
- "A key reached Git history: rotate first, rewrite history second".
- API keys: issue with a prefix, store only a hash, show once.

This is the most common real-world cause of crypto failure, and it is the gap a practising developer will notice first. Book 3 Ch 6 covers Vault at scale. Book 1 needs the 1,000-word basics.

Fix: add a short section in Ch 3 (keys) or Ch 13, plus a CADR such as "CADR-B1-15 Service key custody and secret hygiene". Add a Semgrep or gitleaks gate to Ch 14's CI ladder.

### M5. The Chapter 2 threat model is built once and never used again

Ch 2 builds five trust boundaries (TB1 to TB5), the adversary deck A1 to A7 (Café Listener, Link Swapper, Bucket Browser, Trusted Insider, Middlebox, ...) and STRIDE-lite. Afterwards:
- STRIDE appears in ch02 only (33 hits, 0 in every other chapter).
- "TB1".."TB5" appear in ch02 only.
- Persona IDs or names appear 0 times in ch03 to ch07, ch09, ch10, ch12, ch13, ch14. Ch 8 and ch11 have one or two ID hits.
- "trust boundary" appears 0 times in ch01, ch04, ch05, ch06, ch09 to ch14.
- "root cause" appears in ch01, ch11 and ch14 only. "Secure design" never appears.

Most chapters do carry a stated attacker and a diagram with a `d-boundary`, and the story supplies investigation and exploit. What is missing is the explicit THREAT step the master prompt asks for in every scenario: no per-chapter "which boundary, which persona, which asset" line. For most chapters the threat model is one sentence in the CADR "Threat model" field. The master prompt's teaching model and SERIES-SPEC section 5 ("potential vulnerabilities, safe exploitation, root cause, secure architecture...") are only partly signposted.

Fix: a 3-line "Threat card" box near the start of each chapter, such as "Boundary TB3 · Persona A2 Link Swapper · Asset: order PII · STRIDE: Tampering". Add a "Root cause" h3 in each incident chapter.

---

## MINOR

### m1. Encoding pitfalls: base64 leniency and aliasing are never mentioned

Chapters 5, 7 and 11 use `base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))`. Python's decoder silently discards characters outside the alphabet, so many distinct token strings decode to the same bytes. A replay cache, dedupe table, WAF rule or log search keyed on the string is bypassed. Go's `RawURLEncoding` accepts non-zero trailing bits unless you call `.Strict()`. Searches for `validate=True`, `Strict()`, "trailing bits" and "non-canonical base64" return nothing. Ch 7's malleability section covers signatures only. Ch 14's negative-test list has no "same bytes, different string" case. Also missing: hex case and Unicode normalisation of HMAC inputs (ch08 covers normalisation for passwords only).

### m2. JSON canonicalisation and HTTP message signing

Ch 7 correctly says "Never sign 'the JSON' and verify 'an equivalent JSON'". Ch 2 says messages cross "queues and retries and re-serialisation". Neither gives a practical answer for that case. RFC 8785 (JCS) and RFC 9421 (HTTP Message Signatures) appear 0 times. The Ch 4 webhook signs raw body bytes, which is good, but a reader whose body passes through Kafka or a gateway needs the carry-the-bytes or canonicalise options spelled out.

### m3. Ch 2 promises signed URLs that no chapter builds

Ch 2's lifecycle table for Sharing says "short-lived signed URLs" and credits Ch 4, 7 and 11. Searching those chapters for signed or expiring URLs and download links finds nothing. The Ch 5 token is the nearest thing. Either build a 20-line expiring HMAC URL in Ch 4, or change the table.

### m4. No developer key-compromise runbook

"What do I do in the first hour after a key leaks" is spread over ch07 (remove from the pinned set), ch11 (rotate immediately) and ch12 (re-wrap versus re-encrypt). There is no single list. The master prompt's own table of contents includes "Operational Runbooks and Checklists". Book 3 Ch 13 covers it at enterprise level. A one-page developer runbook in Ch 14 would help. Related: SP 800-57 key states (pre-activation, active, deactivated, compromised, destroyed) are named nowhere. A short "a key has a life" box in Ch 3 or Ch 5 would seed Book 3 Ch 2.

### m5. Backup has concepts and a threat but no implementation

Ch 2: "A backup is a copy of every secret", with rules for key separation and restore drills. Ch 12 handles shredding and the `customer_keys` backup. No chapter shows how to produce an encrypted backup (for example `pg_dump | age`, or SSE-KMS plus a key the storage role cannot use), and no lab includes a restore drill. The blueprint defers full coverage to Book 3 Ch 8, so this is acknowledged. Deletion has a lab step and a CADR line but no shred function in code.

### m6. Memory hygiene and zeroisation are one comment

One comment in a Rust listing (`// Consider the zeroize crate...`, ch12). Ch 2 has one line on core dumps. There is nothing on what is and is not possible in Python or Go (GC copies, immutable `bytes`), nothing on swap or mlock, and nothing on logging secrets beyond ch14's "plaintext in debug logs" item. A short Level 4 note would be enough.

### m7. Provenance tags are thin and uneven

Counts of `tag est/prop/exp/rec/hist` in the whole book: Established about 6, Proposed 0, Experimental 0, Recommendation about 16, Historical about 14. Chapters 1, 2, 13 and 14 have none. Obvious candidates for "Proposed architecture": the `nexacrypt` provider interface (ch13) and `nexa-tls` (CADR-09). For "Experimental": hybrid X25519MLKEM768 on the edge (ch09), PASETO (ch11), ECH. SERIES-SPEC section 3 says "use them throughout".

### m8. Educational versus production labelling is per chapter, not per listing

The edu/prod callouts are one or two per chapter (ch04 has an edu count of 0, ch10 a prod count of 0), yet each chapter has 5 to 14 listings. Ch 4 contains insecure code (secret-prefix verifier) with no "educational" callout. A reader who copies the third listing cannot tell what it is. Add a label line above each fenced block, such as "Production reference" or "Educational: do not ship".

### m9. CADRs are all "Accepted"; no owner, date or review-by on most

Every CADR is Accepted. Owner or contributors appear in ch10 and ch14 only. A "Supersedes" link appears only for the early chapters. No CADR is Proposed, Deferred or Superseded, so the reader never sees the lifecycle of a decision. Two decisions with no CADR at all: secret custody (see M4), and the three different envelope headers (ch05 `ver‖kid‖nonce`, ch12 `version‖kid`, ch13 `NX‖ver‖alg‖kidlen‖kid`) with no stated migration of the first two to nexacrypt.

### m10. Language breadth

Only Python, Go, Rust and one C listing. JavaScript or WebCrypto, Java and mobile (Swift, Kotlin) appear only in comparison tables. The brief asked for Python, Go, Rust (+C), so this meets it. NexaShop and NexaGo are browser and mobile products, so a half-page "same rules in the browser (SubtleCrypto)" box would cover what readers actually ship. Book 4 Ch 7 covers mobile in depth.

### m11. Time and clock trust

Clock skew is handled for JWTs (ch11, 30 to 60 s leeway) and webhooks (ch04, 300 s). Missing: where the verifier's clock comes from, and what a wrong device clock does to certificate validity (ch10 notBefore and notAfter). One paragraph.

### m12. Chapter 14 and Appendix C links

The appendices now exist at `book1/appendix-a/b/c.html`, so the Ch 14 next-link resolves. Verify that Appendix C's closing link goes to `../book2.html` as STORY-STYLE requires.

---

## Items checked and found adequate

- **Lifecycle:** all eight stages are present in Ch 2 with a decision table. Creation, transmission, storage, sharing and migration are well covered across chapters.
- **CADRs:** all 14 have Problem, Requirements, Threat model, Options, Trade-offs, Chosen architecture, Implementation and Validation. Ch 9 uses the shorter headings "Implementation" and "Validation" but contains the content.
- **Cryptoagility seeds:** version byte plus key ID (ch05, ch12), algorithm allowlist (ch11, ch13), `nexacrypt` suite interface (ch13), "decrypt many, encrypt one" (ch02), rehash-on-login (ch08), explicit Book 5 hooks (ch02, ch03, ch04, ch13).
- **Hooks to Books 2 to 5:** present and consistent with the dependency tables in each later blueprint.
- **Constant-time comparison:** ch04 and ch14, with `compare_digest`, `ConstantTimeCompare`, `subtle`.
- **Key rotation:** ch04, ch05, ch07, ch11, ch12.
- **Entropy in containers and VMs:** ch03 section "Clones, snapshots and containers".
- **Error messages that leak:** uniform errors in ch05, ch13, ch14.
- **Pinning:** ch10 "Pinning: a sharp tool for apps you control".
- **Illustrations:** at least 8 SVGs per chapter, at least 2 story figures, at least one layer-toggle each.
- **Authorised-lab callouts:** present on every attack lab.
- **Widgets:** `crack-cost` and `jwt-inspector` are not in `assets/book.js`, but both chapters carry inline scripts that implement them.

## Suggested order of work

1. M1 and M2 together: decide the lab repository, then one naming pass.
2. M4: add the secret-custody section and CADR.
3. M5: add threat cards and root-cause headings.
4. M3: regenerate or freeze the blueprint tables.
5. Minor items in the order m1, m3, m7, m8.
