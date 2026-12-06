# Technical review C: chapters 11-14 (JOSE/JWT, field-level encryption, libraries/FIPS, testing)

Lens: technical accuracy and code correctness. Reviewed ch11..ch14 as of 2026-12-05 (files re-read before quoting). Manuscript not edited.

How verified: every code block read for API correctness; PyJWT 2.10.1 and 2.15.1 wheels downloaded and their source inspected; pyca `cryptography` 50.0.1 used to execute the ch12 `FieldCipher`, the ch13 Python `Envelope` and an exhaustive byte-flip run; RFC 4231 / 5869 / 8032 vectors and RFC 8725 section numbers checked by hand; Go 1.24 `crypto/cipher/gcm.go` and the Go FIPS page read; Wycheproof P-256 P1363 file spot-checked (tcId 121 `SignatureSize`, "r + 2**256" comments exist). Things I could not verify are marked.

## Verdict

The prose-level security content is largely sound and unusually well sourced: RFC 8725 section numbers 3.1-3.12 are all correct, claim tables are right, the CVE history is accurate, the KAT vectors (RFC 4231 cases 1-2, RFC 5869 A.1, RFC 8032 test 1) are byte-correct, the blind-index arithmetic checks out, and the Rust/Go/Python snippets mostly compile against current APIs. The defects are concentrated in four places: (1) the Python JWT verifier does not do what the text says it does (JWKS refetch, key/alg binding); (2) the FIPS story in ch12/13 is wrong or incomplete in ways that contradict the book's own code; (3) several tests in ch11 and ch14 would not demonstrate what the prose says they demonstrate; (4) a number of internal inconsistencies between code and CADRs.

---

## MAJOR

### M1. ch11: the Python verifier refetches the JWKS on every unknown `kid`, contradicting the text, the figure, the CADR and the incident story

Evidence (ch11, verifier tab): `_jwks = PyJWKClient(..., cache_jwk_set=True, lifespan=300, timeout=5)` then `_jwks.get_signing_key_from_jwt(token)   # kid must be in the JWKS`.
Text it contradicts: Fig 11.7 tooltip "Unknown kid: one rate-limited refresh, then reject"; rotation section "rate-limit those refreshes (one per thirty seconds per service is plenty) so a flood of junk tokens cannot turn every API into a JWKS-fetching cannon aimed at NexaID"; CADR "refresh on unknown kid at most once per 30 s"; and the anecdote that the `unknown kid` test "caught a regression that would have made the gateway fetch JWKS on every request".
Fact: in PyJWT 2.10.1 `PyJWKClient.get_signing_key()` does `signing_keys = self.get_signing_keys(refresh=True)` on any miss, with no throttle. An unauthenticated attacker sending random `kid` values forces one outbound HTTPS fetch per request (blocking, 5 s timeout) against NexaID. Also, once the 300 s lifespan expires and NexaID is unreachable, `PyJWKClient` raises `PyJWKClientConnectionError`; there is no "keep the last good copy for a bounded time", which the rotation section tells readers to do. The Go tab hides this behind an unexplained "background JWKS refresher" interface, so only the Python tab is exposed.
Fix: either wrap `PyJWKClient` in a small class that rate-limits `refresh=True`, keeps stale-on-error, and rejects unknown kid without a network call; or say plainly that the stock client does not implement the policy the chapter requires. A negative-cache test ("1000 random kids cause at most 1 fetch") belongs in the test file.

### M2. ch11: the claim that PyJWT binds the JWK's `alg` to the token's `alg` is false for the version the code pins

Evidence (ch11): code comment `key=signing_key,   # a PyJWK: the key's own alg must match too` and prose "Recent PyJWT versions then also check that the algorithm recorded on the JWK matches the token's `alg`, which binds key to algorithm from both sides." Pin: `PyJWT >= 2.10`.
Fact: in PyJWT 2.10.1 `PyJWS._verify_signature` checks only `alg in algorithms` and then verifies with `key.Algorithm` whatever the header said; there is no `alg != key.algorithm_name` comparison. That comparison appears in the 2.15.1 source I inspected. So with `>= 2.10` a reader gets the weaker behaviour. In this chapter's single-algorithm config the practical risk is nil (allowlist is `["RS256"]`), but the text sells a property the code does not have, in the chapter whose whole thesis is "key bound to one algorithm".
Fix: pin to the first release that has the check (I confirmed only that 2.15.1 has it; the introducing release should be checked against the changelog), or reword to "the `algorithms` allowlist does the pinning".

### M3. ch11: the "tests that say no" are weaker than presented; two of them pass for the wrong reason, and the suite cannot run as shown

Evidence (ch11, `test_rejects_alg_none`): `token = f'{b64({"alg": "none", "typ": "at+jwt"})}.{b64(valid_claims)}.'`. The header has no `kid`. The verifier first calls `get_signing_key_from_jwt`, which raises `PyJWKClientError` (no kid) before algorithm pinning is ever reached, so this test would still pass if the verifier accepted `alg:none` for tokens that carry a valid kid. Add `"kid": kid` to the header.
Also: the fixtures `valid_claims`, `public_key_pem`, `kid`, `mint` are never defined, and `mint(typ=..., drop=[...], kid=..., **override)` has a different signature from `mint_access_token` shown earlier in the chapter; `verify_access_token` uses a module-level `PyJWKClient` bound to the real issuer URL, so the tests cannot inject a "test JWKS" without monkeypatching `_jwks`, which the text never mentions. `test_rejects_unknown_kid` with `kid="../../../dev/null"` is the only test that would exercise M1, and it asserts nothing about fetch count.
Fix: add kid to the none token; show the fixture and the monkeypatch; add the fetch-count assertion.

### M4. ch12/ch13: the FIPS path is mis-specified and contradicts the book's own code

Evidence and facts:
- ch13 FIPS section: "a FIPS-bound service has to make different choices: AES-256-GCM with careful nonce management instead of XChaCha20". Under FIPS 140-3 the nonce is not the caller's to manage: SP 800-38D 8.2 plus the CMVP implementation guidance require the module to generate the GCM IV for encryption (random from the module's DRBG, or a deterministic construction). In Go 1.24, `cipher.NewGCM`, `NewGCMWithNonceSize` and `NewGCMWithTagSize` all return `errors.New("crypto/cipher: use of GCM with arbitrary IVs is not allowed in FIPS 140-only mode, use NewGCMWithRandomNonce")` when `fips140only.Enabled` (read from go1.24.0 `gcm.go`). Only `NewGCMWithRandomNonce` is exempt. The OpenSSL FIPS provider treats an externally supplied encryption IV as non-approved in the same way (check the security policy of the exact validated build; I did not retrieve it).
- ch12's Go `fieldcrypt` (`cipher.NewGCM`, caller-supplied `rand.Read` nonce, "standard library only, Go 1.22+") therefore fails under `GODEBUG=fips140=only`, which is exactly the check ch13 recommends as "a good way to find them in tests". ch12's Python helper and ch13's Python `Aes256Gcm.seal` (`nonce = os.urandom(12)`) have the same non-approved-IV property under an enforced FIPS provider. Only ch13's Go snippet (`NewGCMWithRandomNonce`) is on the approved path, and ch13's Python/Rust nexacrypt suites are not.
- ch13 narrative: "NexaPartner Hub's FIPS work became a change to one file: its Python `Envelope` was constructed with a suite backed by the system OpenSSL FIPS provider instead of the bundled wheel". A suite object cannot switch which OpenSSL pyca is linked to; that needs `pip install --no-binary cryptography` against a system OpenSSL (the chapter says as much in the table, then contradicts it here) plus provider configuration.
- Cross-chapter conflict: ch13 says NexaPartner Hub field-level encryption "will move to a validated module in Q3, tracked as CADR-B1-13". ch12's NexaPartner Hub design uses AES-SIV for the tax-id join column ("The right primitive is a mode built for it. AES-SIV"). AES-SIV and AES-GCM-SIV are not NIST-approved modes (the author's own sources list says "their unverified FIPS status"). Nothing in ch12 or ch13 tells the reader that a FIPS-scoped deterministic column has no approved mode, which is the one place the book needs to say so.
Fix: rewrite the ch13 FIPS paragraph to "the module generates the nonce (`NewGCMWithRandomNonce`, or the OpenSSL EVP IV-generation controls), and the 2^32-message limit is enforced by the module's contract, not by your care"; add a FIPS warning box to ch12's helper and deterministic section; reconcile the NexaPartner Hub statement.

### M5. ch14: the context-binding bug as specified would not be caught by the test the chapter says catches it

Evidence: review comment "Context is not authenticated when len(ctx) < 16 ... (both contexts are under 16 bytes today)". Test: `CTX = b"orders-svc|order-link"` (21 bytes) vs `b"payments-svc|refund"` (19 bytes) in `test_wrong_context_fails`. The "Common mistake" box then states: "`test_wrong_context_fails` fails on the first run against that code." With a 16-byte threshold both contexts are bound normally, the test passes, and the bug survives. Only the property test (c1 = [], c2 = [0x00]) finds it. The prose also says the bug affected "the order-link tokens", whose own context in this chapter is 21 bytes.
Fix: make the threshold and the contexts consistent (e.g. contexts "ord-link" / "refund" under 16 bytes, or a threshold of 32), and make the claim about which test finds it true.

### M6. ch14: two KATs do not test the code they claim to test

Evidence: the paragraph after the KAT tabs says "the tests call *our* wrapper (`webhook_tag`, `WebhookTag`) rather than the library directly ... What we need to pin down is the forty lines in between." But (a) the Python `test_hkdf_sha256_rfc5869_case1` builds `HKDF(algorithm=hashes.SHA256(), ...)` from pyca directly and never touches nexacrypt, so it tests pyca; and the callout "Why KATs survive upgrades" (someone moves a label from `info` to `salt`) describes exactly what this test cannot catch; (b) the Rust Ed25519 KAT calls `ed25519_dalek::SigningKey` directly, again not the wrapper. The intro sentence "The Python tab tests both against RFC 4231 and RFC 5869" is false for HKDF.
Fix: call the nexacrypt key-derivation function in the HKDF test (and a wrapper sign/verify in the Rust test).

---

## MINOR (accuracy and consistency; each is real but contained)

### m1. ch11: Go and Rust do not require `iat`; Python and CADR say they do; `typ` handling differs between tabs

"Each one ... requires the registered claims" and Priya's rule 4 / CADR require `exp, iat, iss, aud, sub`. Python: `options={"require": ["exp","iat","iss","aud","sub"]}`. Rust: `set_required_spec_claims(&["exp","iat","iss","aud","sub"])` (presence only). Go: `WithIssuedAt()` validates `iat` only if present (golang-jwt v5 passes `required=false`), and there is no `iat` presence check; `Subject` is checked manually. Add `if claims.IssuedAt == nil`. Separately, Python accepts `{"at+jwt","application/at+jwt"}` (correct per RFC 9068 section 4, which says a resource server MUST accept either) while Go and Rust accept only `"at+jwt"`, so the three "same job" verifiers disagree on a conformant token.

### m2. ch11: Ed25519 key shown in NexaID's JWKS before the CADR says it exists, and shares the access-token key set

The sample JWKS publishes `"kid": "svc-tokens-2026-11"` (OKP Ed25519) "for the new internal service-token issuer"; Fig 11.6 tooltip says NexaKMS holds Ed25519 keys "from 2027"; the CADR says the internal issuer "signs with EdDSA from 2027". Also, publishing service-token keys in the same JWKS that access-token verifiers trust cuts across the chapter's own RFC 8725 section 3.12 advice (separate verifiers, keys, audiences per token kind). The callout that follows says `EdDSA` is deprecated by the fully-specified-algorithms work while the table still recommends `EdDSA` as "Default for new internal issuers"; the name to emit is not given.

### m3. ch11: the opening sample token would not pass the chapter's own verifier

Header decodes to `{"alg":"RS256","kid":"nexaid-2026-11","typ":"at+jwt"}`; payload to `{"iss":"https://id.nexasphere.example","sub":"partner-0042","aud":"reports-api","exp":1764932400}`. `exp` is 2025-12-05T11:00:00Z, a year before the key id's date and before the book's present; `aud` is `reports-api` while every verifier uses `https://api.nexasphere.example/partner-reports`; `iat` and `client_id` are absent although the prose says RFC 9068 requires them. Pick exp in 2026 and the real audience.

### m4. ch11: algorithm-confusion walk-through glosses the exact-bytes requirement

"Lena had those exact bytes, because public keys are published." The HMAC key is the server's PEM file bytes (header line, 64-column wrapping, trailing newline, SPKI vs PKCS#1 form). `fetch_from_jwks_and_convert_to_pem()` produces a PEM that matches only if the serialisation happens to be identical, which is why real attacks try several variants. Worth one sentence; the current text makes it sound automatic.

### m5. ch11: rotation numbers disagree

Fig 11.8 tooltip: "NexaSphere uses 24 hours to cover refresh-token-held sessions safely", but refresh tokens are opaque and server-side in this design, so no old verification key is needed for them; the drawn "verify only" box is about 14 days wide on a 92-day bar; the CADR says 24 hours; quiz 4 says 24 hours. The rationale for 24 h should be "cache skew plus margin", not refresh tokens.

### m6. ch11: log reason codes do not exist in the code

Lab "Expected output" and CADR alerting use `ALG_NOT_ALLOWED`, `AUD_MISMATCH`, `WRONG_TYP`, `UNKNOWN_KID`. The Python verifier raises `TokenRejected(type(exc).__name__)` (`InvalidAlgorithmError`, `InvalidAudienceError`, ...), the Go verifier wraps free-text errors, the Rust one returns strings. A reason-code mapping function is implied but never shown, so "alert on ALG_NOT_ALLOWED" is not implementable from the chapter.

### m7. ch12: AAD/KMS-context descriptions do not match the code

CADR-B1-12: "AAD = length-prefixed (label, table, column, row id, header)" and "encryption context (service, purpose, customer id)". The code's context is `{"owner": "nexashop-customers", "purpose": ..., "customer": ...}`, and the prose explicitly says the context "names the data owner and purpose, not the calling service". The "What reviewers look for" list and the Expert corner say AAD binds "table, column, immutable row id and tenant", but `FieldContext` has no tenant field. Also `column_index_key` builds HKDF `info` as `f"nexa-bidx-v1|{table}|{column}"` with no length prefix, committing the ambiguity the chapter lectures about two sections earlier for AAD.

### m8. ch12: lab and CADR plaintext-scan check will produce false positives

Lab: "grep the database dump for any 10-digit Indian mobile number pattern. Expect zero hits." The ciphertext columns are `bytea`; `pg_dump` renders them as hex. A pattern like `[6-9][0-9]{9}` matches a hex run with probability about (4/16)(10/16)^9 = 0.36% per position; 1000 rows with roughly 190 hex characters each of `dob_ct`, `phone_ct` and `phone_bidx` is around 700 expected false hits. Anchor with word boundaries (hex columns are long alphanumeric runs) or scan decoded text; the CADR's quarterly dump check has the same flaw.

### m9. ch12: deterministic-encryption section: loose advice and non-compilable snippet

"AES-GCM-SIV ... if you feed it a fixed nonce, it behaves deterministically with similar guarantees" sits two paragraphs before "making AES-GCM deterministic by fixing the nonce ... the single most dangerous line in this chapter's subject area". RFC 8452 does permit this but has per-key/nonce usage limits that the text omits, so "similar guarantees" is too casual. The Go snippet puts `import` and `return err` at statement level (not a compilable file or function). No key id or version is stored with deterministic ciphertexts, so `det_key` cannot be rotated without rewriting every join column; ch12 does not say so.

### m10. ch13: the Python `nexacrypt` suite named `Aes256Gcm` accepts any AES key size; "the only error open() ever raises" is not true

Executed: `Envelope([Aes256Gcm()], 1, ring_with_16_byte_key)` seals and opens happily, so a 128-bit key silently gives AES-128. A misconfigured key length makes `open()` raise `ValueError` (from `AESGCM(key)`), which is not in the `except (IndexError, KeyError, UnicodeDecodeError, InvalidTag)` list, contradicting `"""The only error open() ever raises"""`. In Go, `New()` does not check that `active` is registered, so `e.suites[e.active].Seal` nil-derefs. (I confirmed the byte-flip behaviour of the Python version is otherwise correct for every byte position and three masks.)

### m11. ch13: interop table row on ECDSA signature encoding is garbled

"fixed-width `r || s` (JOSE, WebAuthn's COSE keys use their own formats, many HSMs)". WebAuthn ES256 assertion signatures are ASN.1 DER; COSE ES256 signatures are raw `r || s`. The parenthetical mixes keys and signatures and gets WebAuthn backwards.

### m12. ch13: continuity errors in the "forum helper" and its audit

The opening scene's helper is `crypto_helper.py` (SHA-256 of a source-embedded passphrase, 16 zero bytes IV, last touched 2021, Kafka plus `sms_outbox`); the audit walk-through dissects `crypto_utils.py` (MD5, env-var default `"nexa-notif-2023"`, IV `b"0123456789abcdef"`, imports `Crypto.Cipher` and says "PyCryptodome, ... well-maintained") and the opening scene says the library is PyCrypto (last release 2013). A file "untouched since 2021" cannot contain a `2023` default. The "Why not roll" prose also calls the author of `crypto_utils.py` for something described as `crypto_helper.py` earlier. Technically harmless, but a reader building the lab from the text will not know which defects belong to which file.

### m13. ch14: CI example will not run as written; Wycheproof harness mismatch with the 96-bit rule

`runs-on: ubuntu-latest` has no Semgrep; the workflow runs `semgrep scan` without installing it. The Wycheproof AES-GCM harness iterates every `ivSize` group while ch13 says "Use 96 bits, always" and nexacrypt fixes a 12-byte nonce; either filter `ivSize == 96` like it does `tagSize == 128`, or the valid non-96-bit vectors fail through the wrapper. Kabir's epilogue says "The ECB rule in our Semgrep file would have", but the shown `.semgrep/crypto.yml` has no ECB rule.

### m14. ch14: the "unknown kid raises KeyError" review comment applies to code the chapter never shows

Review comment `[SHOULD-FIX] envelope.py:41 Unknown kid raises KeyError` refers to a `kid` lookup; the v2 envelope code printed in this chapter has a fixed 8-byte kid and no lookup, so the comment is untraceable from the text (ch13's v1 code has the `KeyError` handling). One sentence tying the comment to the v1 reader fixes it.

---

## Checked and correct (do not re-open)

- RFC 8725 section numbering 3.1-3.12 and every rule/bug mapping; RFC 9068 mandatory claims and `typ` values; RFC 7519 seven registered claims; RFC 8037 key example; JWK private-member list (`d`, `p,q,dp,dq,qi`, `k`); JWE five-segment form, `dir`/`A256KW`/`ECDH-ES+A256KW`/`RSA-OAEP-256`; Nimbus `toJSONObject(true)` note; CVE-2015-9235, CVE-2022-21449, CVE-2022-29217 (PyJWT 2.4.0), CVE-2022-39227; PASETO v4 primitives; DPoP/mTLS/token-exchange RFC numbers; RS256 signature = 342 base64url chars.
- ch11 Go (`WithValidMethods`, `WithExpirationRequired`, `WithIssuedAt`, key func) and Rust (`Validation::new`, family check, `validate_nbf`, jsonwebtoken 10 backend note) compile and behave as described apart from m1.
- ch12 field cipher: 33-byte overhead, length-prefixed AAD, row-swap defence; Python executed correctly (43-byte blob for a 10-char date, swap rejected). Go/Rust compile against std / aes-gcm 0.10. KMS calls (`GenerateDataKey` returns key ARN, `kms:EncryptionContext:purpose` condition, CloudTrail logging of context) correct. Blind-index arithmetic (2.3 / 596 / 152,588 candidates; 0.0023 / 0.6 / 153 false positives) correct. NIST SP 800-38D 2^32 limit, XChaCha20 192-bit nonce, 2^-33 and 2^-65 birthday numbers correct. Naveed et al. CCS 2015, Partitioning Oracle Attacks, FF3-1 withdrawal draft correctly characterised.
- ch13 libsodium, ring (`LessSafeKey`, `assume_unique_for_key`), aes-gcm 0.10, `cipher.NewGCMWithRandomNonce`, ed25519-dalek v2 `verify_strict`, `crypto/hkdf` (Go 1.24) snippets are API-correct; Lazar et al. 83 percent, Egele et al., Acar et al., Green and Smith citations correct; FIPS 140-2 historical date (Sept 2026), CAVP/CMVP distinction, Go `GOFIPS140=v1.0.0` / `fips140.Enabled()` / `fips140=only` correct (Go's own page now lists CMVP certificate #5247 for v1.0.0 and says newer versions have superseded it; "check the CMVP listing" in the text is the right instruction).
- ch14: all three KAT vectors byte-correct; RFC 2202 vs 4231 point correct; Atheris, cargo-fuzz, Go fuzz CLI and output shape (including `slice bounds out of range [:10] with capacity 6` for the six-byte input) correct; `hmac.compare_digest`, `hmac.Equal`, `verify_slice` constant-time claims correct; ECDSA `(r, n-s)` malleability and the replay-cache story correct; Go 1.25 `ecdsa.ParseUncompressedPublicKey` exists; Wycheproof flags/comments quoted in the chapter (`SignatureSize`, tcId 121, "replaced r by r + 2**256") match the published P-256 P1363 file (checked via a summarising fetch of the first 157 test cases only).

## Gaps worth a paragraph (not errors)

- ch11 never mentions the `crit` header (RFC 7515 4.1.11: a verifier must reject tokens with unknown critical extensions) or the compact-only advice for JWS JSON serialisation in the review checklist; the CVE-2022-39227 history item argues for it but the code review list omits it.
- ch11 offers no code for the JWKS fetch itself (TLS pinning to the configured host, size limit, redirect refusal, SSRF-safe resolver); this is where the Python tab (M1) and the "unknown kid" test meet reality.
- ch12 never states the per-key GCM message budget for the *DEK cache* case: a per-customer DEK is safe, but a per-tenant or per-column DEK (the table lists both) needs the 2^32 counter the Expert corner mentions only in passing.
- ch13/14 never say that ES256 in JOSE is raw `r || s` while X.509/TLS is DER, even though both chapters then hit that exact trap (ch14's Wycheproof lesson).
