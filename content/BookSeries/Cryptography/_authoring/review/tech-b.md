# Technical accuracy and code correctness review: Book 1, chapters 6 to 10

Reviewer lens: technical accuracy and code correctness (ch06 Key Exchange, ch07 Signatures, ch08 Passwords/Identity, ch09 TLS 1.3, ch10 Certificates/PKI).

Snapshot: 2026-12-05, roughly 19:45 to 20:20 IST. The chapters were being edited by another process while this review ran. Several issues I first noted were fixed mid-review and are NOT listed below: the 5-minute vs 24-hour replay window in ch07, the `_sane` bypass in ch08 `login.py`, the Go ed25519 stored-public-key note in ch07, the Java 8+ fragment, the Go 1.26 `crypto/hpke` mention, and the "seven tests (four negative)" count in the ch06 lab. Everything below was re-checked against the file text at about 20:15. Re-read before quoting.

## Verdict

The cryptography is unusually accurate for a teaching book. Every standard number, parameter table, HPKE and TLS 1.3 constant, OWASP/RFC 9106 Argon2id figure, RFC 9525 wildcard rule, OpenSSL error number and Go/Python API I checked was right. I found no false statement about the TLS 1.3 handshake. The real problems are: (1) one design claim that cannot be implemented as written (an HPKE X25519 key held in a KMS), (2) one pepper design that ships plaintext passwords to the KMS, (3) one overclaim about revocation sets, (4) an expiry monitor whose thresholds contradict the chapter's own certificate lifetimes, and (5) a cluster of standard statuses that went stale between drafting and Dec 2026.

## How I verified

Executed or compiled (Python 3.13 venv with cryptography 51, argon2-cffi 25, pyhpke, webauthn; Go 1.25.4):

| Chapter | Block | Result |
|---|---|---|
| 6 | X25519+HKDF (Py, Go) | Runs. Go returns `crypto/ecdh: bad X25519 remote ECDH input: low order point` for the zero point, as the comment claims. |
| 6 | pyhpke seal/open | Runs (enc is 32 B). |
| 6 | circl HPKE Seal/Open (Go) | Compiles and round-trips (circl v1.6.5). |
| 6 | RSA-OAEP fallback (Py, Go) | Python runs; the RSA-2048 refusal works. Go seal compiles and runs (414 B for a 2-byte input). |
| 7 | Ed25519 first signature; ECDSA/RSA-PSS (Py); Go ECDSA/PSS | Run/compile. |
| 7 | refundsig (Py, Go) | Python runs and rejects tamper, wrong key, unknown id and newline in event id. Go compiles. |
| 7 | nonce-reuse `recover()` | Verified against python-ecdsa with a forced repeated k: it recovers d. The algebra is correct. |
| 8 | argon2id passwords.py, pepper.py, login.py (Py) | Run; a hostile PHC string with `m=786432` is now rejected on both the `verify_password` and the login path. |
| 8 | Go Argon2id Hash/Verify | Compiles and round-trips; parses an argon2-cffi style PHC string. |
| 8 | py_webauthn calls | Parameter names and result attributes match the installed library (`credential_backed_up`, `sign_count`, `new_sign_count`). |
| 9 | Go client, Go server, Go negative test | Compile; the `errors.As(err, &x509.UnknownAuthorityError)` test passes against `httptest.NewTLSServer`. |
| 10 | three-tier PKI script, pyca verifier, openssl commands | Run on pyca 51 / OpenSSL 3.2.4: `leaf.pem: OK`; missing intermediate gives `error 20 at 0 depth lookup`; wrong host gives `error 62 at 0 depth lookup: hostname mismatch`, exactly as the lab states. |
| 10 | Go verify / internalClient / partner mTLS / reloader / monitor | Compile together and pass go vet. |
| 10 | certmon.py | Runs. |

Not compiled (no C or MSVC linker on this machine): all Rust blocks (x25519-dalek, rust-hpke, rsa, p256, ed25519-dalek, argon2, rustls/reqwest, x509-parser), the Java OAEP fragment, the browser WebAuthn JS, nginx and cert-manager YAML. I read these against the crate APIs from memory and found no error, but treat them as unexecuted. I also read the SVG text of the handshake (Fig 9.4), key schedule (9.5), record (9.6), round trips (9.7), validation (9.8) and interception (9.9) figures.

TLS 1.3 handshake check against RFC 8446 sections 2, 4, 5, 7 (no defects found): ClientHello fields; legacy_version 0x0303; the key_share gamble and HelloRetryRequest (including the SHA-256("HelloRetryRequest") random); ServerHello then {EncryptedExtensions, CertificateRequest, Certificate, CertificateVerify, Finished}; client {Certificate, CertificateVerify, Finished}; NewSessionTicket under application keys; the three-step key schedule with `derived` salts and the labels in Fig 9.5; HkdfLabel layout; finished_key derivation; record header, inner content type, zero padding, nonce = IV xor 64-bit sequence number, 16-byte tag; DOWNGRD sentinel bytes (`44 4F 57 4E 47 52 44 01`, and `00` for 1.1 and below); 0-RTT replay properties; psk_dhe_ke vs psk_ke; KeyUpdate "traffic upd" and the 2^24.5 record limit (about 390 GB); alert codes 45/48/40/116; the CertificateVerify 64-space prefix and context string.

## Findings

### F1 (major) ch06: "Kestrel's X25519 key lives in its KMS" is not implementable as written, and the CADR depends on it

Evidence (ch06, Step 2 and code comments):

- "Kestrel generates an X25519 key pair in its KMS and sends NexaSphere the 32-byte public key."
- `# Kestrel side, once: in reality this key lives in their KMS.` and `// Kestrel, once, in its KMS`
- Production guidance: "Keep private keys in a KMS or HSM (Book 3)." Expert corner: "Keep the private key in a KMS or HSM so that 'steal the key' becomes 'abuse the KMS, with audit logs'." CADR trade-offs: "mitigated by KMS custody, scheduled rotation and short retention."

Problems:

1. Mainstream cloud KMS ECDH does not do X25519. AWS KMS `DeriveSharedSecret` supports only `ECC_NIST_P256`, `P384`, `P521` (and SM2 in China Regions). Its Edwards25519 key spec is signing only. So the default suite (KEM 0x0020, DHKEM X25519) cannot have its recipient key in AWS KMS. ch07 warns that Ed25519 support varies across KMS products; ch06 never says the equivalent about X25519.
2. Even with a P-256 key, every HPKE library the chapter uses (pyhpke, circl, rust-hpke) takes the private key as an in-process object (`open_manifest(kp.private_key, ...)`, `Open(skRaw, ...)`). None calls out to a KMS for the DH. KMS custody needs the KMS to do the DH and the DHKEM key schedule to run in app code, which is exactly the hand-rolled code the chapter tells readers not to write.

Fix: say plainly that KMS custody and default X25519 HPKE are in tension. Either (a) make DHKEM(P-256) (0x0010) the suite wherever KMS/HSM custody is a requirement, with an honest note that stock HPKE libraries need a KMS-aware KEM adapter, or (b) state that the recipient key is protected by an HSM with Curve25519 support or by process isolation, and downgrade the CADR wording from "KMS custody" to what is actually achievable. Add the same caveat to the "what to remember" bullet and the Production guidance.

### F2 (major) ch08: the KMS-computed HMAC pepper sends every plaintext password to the KMS

Evidence (ch08, Pepper section): "Pre-hash with HMAC. Compute HMAC-SHA-256(pepper, password) and feed that into Argon2id instead of the raw password. Portable, works with any password hashing library, and the HMAC can be done by NexaKMS so the pepper never enters identity-svc's memory." In `pepper.py`: `# one calls kms.hmac(kid, data) so the pepper never enters this process.` The CADR repeats "HMAC pepper in NexaKMS".

Problem: the data being HMACed is the user's password (after NFKC). A KMS-side HMAC means the raw password crosses to the KMS on every login. The KMS, its request logs and the network path to it become plaintext-password recipients; one KMS call per login adds a quota and an availability dependency on the login path; and the design contradicts the chapter's own checklist item "Plaintext passwords never reach logs, traces, analytics or error reports". The only threat it improves is "database leaked, key store did not".

Fix: for the KMS-held variant, run Argon2id first and apply the pepper to the output: `tag = Argon2id(password, salt)`, then `stored = HMAC_KMS(pepper_kid, tag)` (or AEAD-encrypt the tag under a KMS key). The KMS then sees only a salted slow-hash output. Keep the in-process HMAC pre-hash as the "simple variant". If the pre-hash design stays, state explicitly that the KMS sees passwords and must sit inside identity-svc's trust boundary. Note that changing the order changes the day-0 "wrap" migration and the `argon2id-wrapped` branch, so the Level-3 section needs one consistent decision.

### F3 (major) ch10: overclaim that pushed revocation sets would have protected desktop browsers "within hours"

Evidence (ch10, end of Revocation): "if the NexaShop wildcard key had leaked, NexaSphere would have revoked it, and desktop browsers would have learned within hours through their pushed revocation sets."

Problem: only Firefox's CRLite is designed to cover (essentially) all WebPKI revocations. Chrome's CRLSets are a size-limited curated subset with no guarantee that any given revocation is included, and Safari has no pushed set. "Desktop browsers learn within hours" is true for some Firefox users and only possibly for Chrome. It also sits oddly beside the chapter's own point that revocation is the softest step.

Fix: "Firefox's CRLite would very likely have carried it within a day; Chrome's CRLSets might or might not; Safari and every non-browser client would have kept trusting the key until 26 November." Keep the (correct) conclusion that short lifetimes and one key per service are the real answer.

### F4 (major, because the book sells accurate standards) Statuses that went stale by Dec 2026

1. NIST IR 8547. ch06 ("the NIST IR 8547 initial public draft (November 2024) proposes deprecating 112-bit-strength public-key algorithms after 2030 and disallowing quantum-vulnerable ones after 2035") and its sources line; ch07 ("deprecated after 2030 in the IR 8547 draft", "NIST IR 8547, still a draft at time of writing") and its sources line. NIST published the final IR 8547 on 2026-10-27 and withdrew the draft. Per NIST's page and secondary summaries, the final applies the 2030/2035 dates to all approved quantum-vulnerable public-key algorithms regardless of key size, which is broader than the draft wording the chapters paraphrase. Read the final text and rewrite those sentences.
2. WebAuthn Level 3. ch08: "Level 3 was at Candidate Recommendation stage at time of writing" and the sources line "Level 3 (Candidate Recommendation at time of writing)". W3C published WebAuthn L3 as a Recommendation on 2026-08-25. The JSON helpers the chapter uses (`parseCreationOptionsFromJSON`, `toJSON`) are now in a Recommendation.
3. Hybrid TLS group. ch06 sources: "draft-ietf-tls-ecdhe-mlkem (X25519MLKEM768), work in progress at time of writing." ch09 already (correctly) cites RFC 10024 (2026) for the same group. Make ch06 agree.
4. Optional: ch06's CADR "review when hybrid post-quantum HPKE KEMs are standardized" is still fair (draft-ietf-hpke-pq is not an RFC as far as I could find), but Go 1.26's `crypto/hpke` already ships ML-KEM hybrids; one clause would help readers.

### F5 (major) ch10: expiry monitor thresholds contradict the chapter's own certificate lifetimes

Evidence: the Python, Go and Rust monitors all hard-code 21 days (`WARN_DAYS = 21`, `const warnAfter = 21 * 24 * time.Hour`, `const WARN_DAYS: i64 = 21;`) and the CADR says "expiry monitor (warn 21 days, page 7 days ...)". The same chapter issues internal leaves for 7 days (`make_leaf(..., days=7)`; CADR "7-day leaves, 72-hour leaves"), says public lifetimes drop to 47 days by 2029, and configures cert-manager to renew at two thirds of lifetime.

Consequences: every healthy 7-day or 72-hour internal certificate is in WARN for its whole life. A healthy 47-day certificate renews with about 15.7 days left, so it also warns every cycle. I ran certmon.py against example.com (a short-lived public certificate): it printed `WARN ... (13 days)` while healthy. The chapter itself says a dashboard that shouts "teaches people to ignore it", and its Production-guidance note says these monitors are "production-shaped ... meant to ship as written".

Fix: make the threshold relative to lifetime (for example WARN when remaining is under one third of total validity, i.e. a renewal is overdue; page at under one tenth or at the last retry window), computed from `notBefore` and `notAfter`. Also reconcile ch09's CADR ("certificate expiry alerts at 30, 21 and 7 days") and ch09's production-guidance sentence ("alert on certificates with less than 21 days to expiry, at a minimum") with ch10; the latter has the same problem for 47-day certificates.

### F6 (minor) ch08: Argon2i trade-off attack citation is for the older variant

Evidence: "For Argon2i with a single pass, published trade-off attacks (Alwen and Blocki, 2016) reduce the effective cost noticeably..." and the source "Efficiently Computing Data-Independent Memory-Hard Functions. CRYPTO 2016." That paper analyses the earlier Argon2i-A. The attack on the current version (Argon2i-B, v1.3, the one RFC 9106 specifies) is Alwen and Blocki, "Towards Practical Attacks on Argon2i and Balloon Hashing", IEEE EuroS&P 2017. Cite both, or the 2017 paper for the v1.3 claim.

### F7 (minor) ch08: analogy figure contradicts the chapter's own numbers

Evidence: "a machine that tries ten billion hands an hour" (Level 1 analogy) versus "A single modern GPU computes SHA-256 on the order of billions of times per second" and the widget default of 10^10 guesses per second. Ten billion per hour is about 2.8 million per second, roughly three orders of magnitude below the figure used everywhere else. Say "ten billion hands a second".

### F8 (minor) ch06: key_id and fingerprint input are unspecified, which breaks cross-language interop

Evidence: header table `key_id 16 SHA-256(partner public key)[0:16]` and the lab step "print the public key and its SHA-256 fingerprint (first 16 bytes as hex)". Hash of what: the 32 raw X25519 bytes, SPKI DER, or PEM text? The lab requires Python-seal/Go-open interoperation and the OAEP path uses RSA keys, where only DER SPKI is natural. Define it once (for example "SHA-256 over the raw 32-byte X25519 public key, or the DER SubjectPublicKeyInfo for RSA keys") and add it to the known-answer tests.

### F9 (minor) ch06: Bouncy Castle HPKE version is unverified and changed during review

The Priya line moved from "BouncyCastle has had HPKE since 1.78" to "Bouncy Castle has shipped HPKE in its lightweight API since 1.73, in 2023". I could not confirm either number from the release notes (my recollection is that `org.bouncycastle.crypto.hpke` appeared around 1.72). Pin the claim to the BC release notes or drop the version number.

### F10 (nit) ch07: unit label in the first-signature demo

`msg = b"refund approved: NX-88231 amount=3840000 INR"` while the incident JSON in the same chapter says `"amount_minor":3840000` (that is 38,400.00 rupees). As written the demo reads as 38.4 lakh rupees. Use `amount_minor=3840000 currency=INR`.

## Things I checked that were right (so you do not re-spend time)

- ch06: DH worked example (5^6 mod 23 = 8; 5^15 mod 23 = 19; shared secret 2); OAEP capacities (190/318/446); HPKE KEM/KDF/AEAD IDs (0x0020, 0x0010, 0x0001, AEAD 0x0001 to 0x0003); RFC 9180 date; RFC 8446 s7.4.2 zero-check; RUSTSEC-2023-0071 scope; the Java MGF1-SHA1 default quirk; `crypto/hkdf` taking `info string`; pyca/Go/Rust API names; the 27-byte NXM1 header offsets; the P-256 mandatory-to-implement statement in the table.
- ch07: FIPS 186-5 (Feb 2023); RFC 8032 and 6979; ML-DSA sizes (public key 1,952 and signature 3,309 for ML-DSA-65; 1,312 and 2,420 for ML-DSA-44); CVE-2022-21449 affected and fixed versions; Bleichenbacher 2006 and BERserk; PS3 2010; Android SecureRandom 2013; RFC 3161; OpenSSH `-Y sign` with `namespaces=` in allowed_signers; ECDSA recovery algebra; ECDSA (r, n-s) malleability; the Ed25519 S-range rule; ZIP-215.
- ch08: all OWASP Argon2id rows and KiB conversions; RFC 9106 first and second recommended settings; PHC string field lengths (22 and 43 base64 characters); bcrypt 72-byte behaviour in Go and Python; scrypt memory (128 MiB); NIST SP 800-63B-4 numbers (15, 8, 64); RFC 9807 (OPAQUE); the password-space maths (51.7 bits, about 5,800 years); the WebAuthn origin, RP ID and counter checks.
- ch09: everything in the handshake list above; RFC 9846, 9849 and 10024 with the 0x11EC codepoint and the roughly 1.2 KB hybrid share; HSTS preload rules; mTLS `RequireAndVerifyClientCert` vs `RequireAnyClientCert`; RFC 8740; Go `CipherSuites` ignored for 1.3; the CA/B 200/100/47-day schedule.
- ch10: SC-063/SC-081 dates; Let's Encrypt OCSP shutdown in 2025; RFC 9773 ARI; RFC 8659/8657 CAA syntax; RFC 5280 DNS name constraints covering subdomains; the DST Root CA X3 failure mode; the precert poison OID; CT proof sizes; OpenSSL ordering of hostname vs date checks and Go's ordering; OpenSSL error numbers 7/9/10/19/20/23/24/25/26/47/62.

## Residual risks (could not settle)

- Rust code is unexecuted. The two places I would build first: `rsa::Oaep::new_with_label::<Sha256, _>` with the rand_core 0.6 `OsRng` re-exported by aes-gcm, and `<Kem as KemTrait>::EncappedKey::from_bytes` in the rust-hpke snippet. Also check that a typical self-signed staging certificate with CA:TRUE can be used as a trust anchor in reqwest/rustls (webpki has historically rejected CA:TRUE certificates used as end-entity), since ch09's staging scenario is exactly that.
- The sample certificate in ch10 shows only `CA Issuers` in AIA and no OCSP or CRL DP. Plausible after SC-063, but check it against the Baseline Requirements effective dates for a certificate dated Oct 2025.
- The ch09 FIPS paragraph ("plain X25519 is not an approved key agreement, although the X25519MLKEM768 hybrid generally is") is correctly hedged with "check your module's security policy"; leave the hedge in.
