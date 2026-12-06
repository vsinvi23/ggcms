# Technical accuracy and code correctness: Book 1, chapters 1-5

Lens: standards, numbers, CVEs, parameters and every code block in ch01..ch05.

Snapshot reviewed: files as of about 20:15 IST, 5 Dec 2026. Another process was editing ch01, ch02, ch04 and ch05 while I worked, and it fixed several things I had flagged on the first pass (duplicate tokens in `ecb_suspects`, replay-store key collision, lenient `int()` parsing in `verify`, the Harbourline/Kestrel number mismatch, the 30-day vs 7-day expiry, the GHASH "one-time key" claim, a stale zero-pad count). Only items still true in the latest snapshot are listed. Re-check line references before quoting.

## How I checked

- Extracted every `<pre><code>` block from ch01-ch05 (53 blocks) and ran or compiled them.
- Python 3.13 with pyca/cryptography 50.0.1: ECB token code, `ecb_suspects`, AEAD preview, `tmlint.py`, `ParcelOrder`/`loggable`, promo codes plus the chapter's pytest file (2 passed), ordertoken plus the chapter's pytest file (10 passed), webhook `sign`/`verify` with my own negative cases (valid, body flip, stale, future, edge at exactly 300 s, replay, wrong kid, duplicate kid, long/short tag, upper-case hex, Unicode webhook id, junk headers: all behave as the text says), HKDF.
- Go 1.25.4: `go vet` clean on all ten complete Go listings; `go test` passes for the ch03 promo tests and the ch05 ordertoken tests. Python `sign()` and Go `Sign()` produce byte-identical headers for the same key/kid/id/body/timestamp. Python and Go ordertoken interoperate.
- Arithmetic re-done: a 32-byte secret plus 40-byte body gives 47 zero pad bytes and length field `02 40` (576 bits); `1794601800` is 2026-11-14 02:00 IST (a Saturday); SHA-256("hi") matches Figure 4.1; birthday numbers (2^-33, 2^-36.5, 2^27.5, 2^-65), promo-code hit rates, the 252 rejection threshold, modulo bias of 14.3%, 44 base64url characters for 33 bytes, XOR 0x09 in Figure 5.6.
- NOT verified: all Rust listings (no rustc/cargo on this machine). I read them against aes-gcm 0.10, chacha20poly1305 0.10, hmac 0.12, hkdf 0.12, sha2 0.10, getrandom 0.3 and base64 0.22 and found no compile problems, but that is reading, not compiling. The PyNaCl and `golang.org/x/crypto` snippets were not executed either.

## Findings (all still present in the latest snapshot)

### Major

**M1. ch04: the replay store is written inside `verify()`, before any business processing, so legitimate retries are rejected.**

Evidence: Python `verify()` ends with `if not replay.add_if_absent(f"{kid}:{webhook_id}", 2 * TOLERANCE_SECONDS): raise SignatureError()`. The Go comment says the caller "will record kid:webhookID in the replay store only after Verify returns nil". CADR-B1-04 says "Replay store keyed by kid and Nexa-Webhook-Id with 600-second TTL". The Production guidance box calls the snippets "close to what NexaSphere shipped".

Failure: the carrier delivers a "delivered" event, `verify()` passes and records the id, then the handler times out or the database is briefly down and returns 5xx. Every real webhook sender retries with the same event id. The retry is now answered with the generic 401 as a replay, and the payment-release event is lost for good. The chapter never mentions retries or idempotency (no occurrence of either word in ch04).

Fix: make the replay record two-state (reserve with a short TTL, mark done after the handler commits, release on failure), or make the handler idempotent on the event id and return 2xx for an already-processed duplicate while still refusing an expired timestamp. Add one sentence and one test for "retry after 5xx".

### Minor (each verified by running code or arithmetic)

**m1. ch05: Go `Open` uses `base64.RawURLEncoding.Strict()`, which still accepts embedded `\n` and trailing `\r\n`; the Python `_b64d` rejects them and its comment promises "each token has one spelling".**

I ran the chapter's Go code: a token with `\n` inserted mid-string, and one with `\r\n` appended, both open successfully. Python rejects both (`InvalidToken`) and Rust `URL_SAFE_NO_PAD` rejects them by default. If tokens are ever used as keys (deny-list, replay set, log correlation), the three implementations disagree about identity. Fix: in Go reject any token containing `\r` or `\n`, or re-encode and compare as the Python does.

**m2. ch05: test payload `"exp":1765324800` is 2025-12-10 00:00 UTC, one year before the story's 2026-12-10 (`1796860800`).**

Used in the Python `PAYLOAD` and the Go byte-flip test. The sample token is already expired in-story, and the text tells readers to "check exp before using anything else". Looks like a one-year slip.

**m3. ch01: the AEAD preview's Python `unseal` comment says "raises InvalidTag on ANY change", which is false for short tokens.**

`aead.decrypt(nonce, ct, purpose)` with a token under 8 bytes raises `ValueError` (nonce length), not `InvalidTag`. I ran 0- and 5-byte truncations (ValueError) and 11-, 12- and 20-byte truncations (InvalidTag). The Go and Rust versions length-check; the Python one does not. This is the "one uniform error" lesson that Chapters 2 and 5 hammer, taught wrongly in the first preview. Fix: add `if len(token) < 12 + 16: raise ...` or catch `(InvalidTag, ValueError)`.

**m4. ch02: Figure 2.6's worked example lists the mechanism as "AEAD, order and customer as AAD (chosen in Ch 5)", which contradicts R-07 and Chapter 5.**

AAD is authenticated but readable (Chapter 5 says so), so putting order and customer in AAD would reveal them, contradicting R-07 "MUST NOT reveal the order ID or customer ID to the holder". Chapter 5 puts the IDs inside the encrypted payload and uses only version, kid and purpose as AAD, and Chapters 1 and 2 ship opaque handles, not AEAD, for `/o/`. Change the figure text to "AEAD with purpose label as AAD" or "opaque handle (Ch 1); AEAD for the stateless status page (Ch 5)".

**m5. ch02: the "fail closed" `loggable()` pattern is defeated by the dataclass default `__repr__`.**

I ran it: `repr(order)` and `f"{order}"` print phone, delivery address and card token in full. The docstring's "forgetting a tag fails closed" is true only for callers who remember to call `loggable()`; the most common leak path (`logger.info("order %s", order)` or an exception message) bypasses it. Use `@dataclass(repr=False)` with a `__repr__` that delegates to `loggable()`, or say so in the "Educational code" box.

**m6. ch03: the "right call on every platform" table lists `crypto.randomUUID()` in the "use this, for secrets" column for Node, while the same chapter's rule is "UUIDs name things, they do not authorise things".**

Node's `randomUUID` is CSPRNG-backed, but the chapter's own RFC 9562 argument (122 bits, library-dependent, not a capability) says not to hand it out as a bearer secret. Remove it from that column or mark it "(identifier only)".

**m7. ch01: "one consumer GPU can hash every one of them in minutes" understates the point.**

There are about 4 x 10^9 Indian mobile numbers; a current consumer GPU does on the order of 10^10 SHA-256 per second, so it is seconds. "Minutes" is not wrong as an upper bound, but it weakens the argument the sentence exists to make.

**m8. ch03 lab: "prints ... match ... within a few seconds (the lab batch is small)" is optimistic.**

Measured here: Python generates a 20,000-code batch in about 19 ms, so a +/-10 minute window (1,200 seeds) is roughly 12 s on average and 23 s worst case. Say "under half a minute".

**m9. Region inconsistency across figures.**

ch03 Figure 3.2 says "NexaSphere AWS ap-south-1"; ch02 Figure 2.3 and ch04 Figure 4.5 say "AWS eu-central-1" for the same cluster; ch02 text says data is replicated "from ap-south-1 to eu-central-1". Pick one primary region or say which services live where.

## Claims checked and found correct (no action)

- History and dates: Al-Kindi 9th c.; Bellaso 1553; Kasiski 1863; Kerckhoffs 1883; Vernam 1919; Shannon 1949; EFF DES cracker 1998; AES selected 2000, FIPS 197 Nov 2001 (updated 2023); FIPS 203/204/205 Aug 2024; RFC 8446 (2018); Debian OpenSSL 2006-2008, CVE-2008-0166, 32,768 keys per type/size/arch; PS3 ECDSA constant k (2010); CVE-2022-21449; ROCA CVE-2017-15361; Sweet32 CVE-2016-2183 (2^32 blocks, 32 GiB); Flame 2012 MD5 chosen-prefix; SHAttered 2017; SHA-1 chosen-prefix 2019/2020; Flickr API signing 2009; Vaudenay 2002; Lucky Thirteen 2013; POODLE 2014; BEAST 2011; Joux 2006; Ferguson 2005; Boeck et al. 2016; invisible salamanders 2018; partitioning oracles 2021.
- Parameters: AES 10/12/14 rounds; GCM 96-bit nonce, 128-bit tag, 2^39-256 bit message cap, 2^32 random-IV cap and the 2^-33 arithmetic; ChaCha20-Poly1305 2^38-byte cap; XChaCha 24-byte nonce; HMAC key and tag sizes; HKDF extract/expand definitions; SHA-256 padding; SHA3-256 capacity 512; MT19937 624 x 32-bit state with invertible tempering; the LCG example `(5x+3) mod 16` is full period and the trace 6,1,8,11,10,5,12 is right; the Crockford alphabet has exactly 32 symbols; `b & 31` is unbiased; rejection threshold 252 for mod 36; UUIDv7 74 random bits; RFC 9562 section 6.9; Go 1.24 `rand.Text`, `crypto/sha3`, `crypto/hkdf`, `NewGCMWithRandomNonce`; Linux 3.17/4.8/5.6/5.17-5.18/6.11 randomness history; PCI DSS v4.0.1 10.5.1 (12 months, 3 immediately available) and 3.5.1; AWS KMS 7-30 day deletion window; NIST IR 8547 draft dates (2030/2035).
- Code behaviours confirmed by running: AES-GCM round trip, byte-flip rejection for every byte, truncation, wrong-purpose, rotation, randomisation; HMAC webhook negative cases; HKDF labels give distinct keys; cross-language HMAC vector equality; the ch01 ECB token layout really gives 3 blocks and 96 hex characters, and the block-2 splice works exactly as narrated.
- Code is HTML-escaped correctly in all 53 blocks (no stray tags after unescape). The page widgets (ch01 ECB playground, ch03 seed cracker and birthday calculator, shared `book.js` avalanche, nonce-reuse and Mosca widgets) write user text with `textContent`; no XSS path. One cosmetic quirk: the `book.js` nonce-reuse widget has a 32-entry keystream indexed by UTF-8 byte position while `maxlength=32` counts characters, so non-ASCII input past 32 bytes XORs with `undefined` (treated as zero).
- Insecure examples are labelled consistently ("Educational code - not for production", "Do not do this", "BROKEN: kept for the lab only"); production boxes exist where the code is meant to be reused.

## Things a reader could still trip over (not errors)

- Go listings need 1.24 for `crypto/sha3` and `crypto/hkdf` (ch04), while the ch01/ch02/ch05 lab tables say "Go 1.22+". Harmless but inconsistent.
- NIST SP 800-90C and the CFRG XChaCha draft are cited without status or date; NIST IR 8547 is correctly flagged as draft. Re-check all three before print.
- Lab "Expected output" blocks (for example `10 passed in 0.31s`) are hand-written; my actual run printed `10 passed in 0.09s`. Fine if labelled "something like", which ch02 does and ch04/ch05 do not.
