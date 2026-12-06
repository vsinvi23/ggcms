# 06 - TLS 1.3: handshake, key schedule and record protection

## Why it matters
TLS 1.3 (RFC 8446) protects most internet traffic. It removed legacy cryptography, made forward secrecy mandatory, encrypted most of the handshake and cut a full round trip. You need to know the message order, how keys are derived, what 0-RTT costs in replay risk, and how TLS 1.3 differs from 1.2.

## Core ideas
- **Layers**: handshake protocol negotiates and authenticates; record layer fragments, encrypts and authenticates. Application data (HTTP, gRPC, SMTP) rides on top, TCP below (QUIC embeds the same handshake, RFC 9001).
- **Cipher suite (TLS 1.3)** names only the AEAD and the HKDF hash. Key exchange (`supported_groups`, `key_share`) and signatures (`signature_algorithms`) are negotiated separately.
- **Transcript hash**: hash of all handshake messages so far; binds every negotiated parameter into signatures, Finished and key derivation.
- **Traffic secret**: per-direction secret from which a write key and IV are expanded.
- **PSK**: pre-shared key, from an earlier session (resumption) or external.
- **ECDHE**: ephemeral key agreement; gives forward secrecy.

TLS 1.3 cipher suites (RFC 8446 appendix B.4, RFC 8446 section 9.1):

| Code | Suite | Notes |
|---|---|---|
| 0x1301 | `TLS_AES_128_GCM_SHA256` | MUST implement |
| 0x1302 | `TLS_AES_256_GCM_SHA384` | SHOULD implement |
| 0x1303 | `TLS_CHACHA20_POLY1305_SHA256` | SHOULD implement; clients without AES hardware |
| 0x1304 | `TLS_AES_128_CCM_SHA256` | IoT |
| 0x1305 | `TLS_AES_128_CCM_8_SHA256` | IoT, 8-byte tag, weaker forgery margin |

Common groups: `x25519` (0x001D), `secp256r1` (0x0017), `secp384r1` (0x0018), `x448` (0x001E), and the hybrid post-quantum group `X25519MLKEM768` (0x11EC). Common signature schemes: `ecdsa_secp256r1_sha256` (0x0403), `rsa_pss_rsae_sha256` (0x0804), `ed25519` (0x0807).

## How it works
**1-RTT handshake.** Braces mean encrypted with handshake keys.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello (random, cipher_suites, supported_versions, supported_groups, key_share, signature_algorithms, server_name, ALPN)
    S->>C: ServerHello (random, cipher_suite, key_share, supported_versions)
    Note over C,S: Both derive handshake traffic keys. Everything below is encrypted.
    S->>C: {EncryptedExtensions}
    S->>C: {CertificateRequest} (only for mutual TLS)
    S->>C: {Certificate}
    S->>C: {CertificateVerify}
    S->>C: {Finished}
    C->>S: {Certificate, CertificateVerify} (only for mutual TLS)
    C->>S: {Finished}
    Note over C,S: Application traffic keys. Application data both ways.
```

In words: the client guesses a group and sends its key share in ClientHello. The server answers with ServerHello (its key share); from here both can derive handshake keys. The server then sends EncryptedExtensions, optionally CertificateRequest, its Certificate, CertificateVerify (signature proving possession of the private key) and Finished (MAC over the transcript). The client verifies, replies with Finished (and its certificate if requested), and application data flows. The client can send application data right after its Finished.

**CertificateVerify** is a signature over `64 bytes of 0x20 || "TLS 1.3, server CertificateVerify" || 0x00 || Transcript-Hash(handshake so far)`. The padding and label prevent cross-protocol reuse of signatures. **Finished** is `HMAC(finished_key, Transcript-Hash(...))` with `finished_key = HKDF-Expand-Label(base_key, "finished", "", Hash.length)`.

**Key schedule** (RFC 8446 section 7.1). `Derive-Secret(Secret, Label, Messages) = HKDF-Expand-Label(Secret, Label, Transcript-Hash(Messages), Hash.length)`. `HKDF-Expand-Label` prefixes the label with `"tls13 "`.

```text
PSK (or 0^Hash.len)  --> HKDF-Extract(salt = 0)                       = Early Secret
   Early Secret      --> Derive-Secret(., "ext binder"|"res binder")   = binder_key
                     --> Derive-Secret(., "c e traffic", ClientHello)  = client_early_traffic_secret
   Derive-Secret(Early, "derived", "")  = salt
(EC)DHE shared secret --> HKDF-Extract(salt, IKM = DHE)                = Handshake Secret
   Handshake Secret  --> Derive-Secret(., "c hs traffic", CH..SH)      = client_handshake_traffic_secret
                     --> Derive-Secret(., "s hs traffic", CH..SH)      = server_handshake_traffic_secret
   Derive-Secret(Handshake, "derived", "") = salt
0^Hash.len           --> HKDF-Extract(salt, IKM = 0)                   = Master Secret
   Master Secret     --> Derive-Secret(., "c ap traffic", CH..server Finished) = client_application_traffic_secret_0
                     --> Derive-Secret(., "s ap traffic", CH..server Finished) = server_application_traffic_secret_0
                     --> Derive-Secret(., "res master",   CH..client Finished) = resumption_master_secret
```

Each traffic secret expands to a write key (`"key"`) and a 12-byte IV (`"iv"`).

**Record protection.** Outer header is 5 bytes: content type, `legacy_record_version = 0x0303`, 2-byte length. After keys are active, the outer type is always 23 (application_data); the real content type is inside the encrypted inner plaintext, followed by optional zero padding (hides length). Per-record nonce is `static_iv XOR sequence_number` (64-bit counter padded to 12 bytes, reset to 0 on each key change). AAD is the 5-byte record header. A middlebox-compatibility ChangeCipherSpec record may be sent and must be ignored. Maximum plaintext per record is 2^14 bytes.

**HelloRetryRequest.** If the client's key shares do not include a group the server accepts, the server sends a ServerHello with the fixed "HelloRetryRequest" random value (SHA-256 of the string "HelloRetryRequest"), naming the group it wants (and optionally a cookie). The client sends a new ClientHello. Cost: one extra round trip. The chosen group is visible on the wire.

**Resumption and 0-RTT.** After the handshake the server sends `NewSessionTicket` messages. Each carries an opaque ticket, lifetime (at most 7 days), `ticket_age_add`, and optionally `early_data` permission. The PSK is `HKDF-Expand-Label(resumption_master_secret, "resumption", ticket_nonce, Hash.length)`. A resuming client sends `pre_shared_key` and `psk_key_exchange_modes`; `psk_dhe_ke` mode keeps forward secrecy by also doing ECDHE, whereas `psk_ke` does not.

0-RTT early data is encrypted under `client_early_traffic_secret` and sent with the ClientHello. It has no replay protection at the TLS layer and no forward secrecy for the early data. Servers should use single-use tickets or an anti-replay store (RFC 8446 section 8); applications must only accept idempotent requests as early data and may answer HTTP `425 Too Early` (RFC 8470). The client ends early data with an `EndOfEarlyData` message.

**KeyUpdate.** Either side sends `KeyUpdate(update_requested = 1 | update_not_requested = 0)`; the sender derives the next application traffic secret with label `"traffic upd"` and resets the sequence number. AES-GCM must rekey before about 2^24.5 full-size records (RFC 8446 section 5.5).

**Post-handshake client authentication** is allowed in TLS 1.3 but forbidden for HTTP/2 (RFC 8740).

**Alerts.** Two bytes (level, description). In TLS 1.3 all alerts except `close_notify` and `user_canceled` are fatal. Frequent ones: 40 handshake_failure, 42 bad_certificate, 44 certificate_revoked, 45 certificate_expired, 46 certificate_unknown, 47 illegal_parameter, 48 unknown_ca, 50 decode_error, 51 decrypt_error, 70 protocol_version, 109 missing_extension, 116 certificate_required. Alerts sent after keys are installed are encrypted, so a passive observer cannot tell failure types apart.

**Downgrade protection.** A TLS 1.3-capable server negotiating 1.2 sets the last 8 bytes of ServerHello.random to `44 4F 57 4E 47 52 44 01` ("DOWNGRD" 0x01); for 1.1 or below `... 00`. A 1.3-capable client that sees this aborts. The 1.2-era `TLS_FALLBACK_SCSV` (0x5600, RFC 7507) covers clients that retry at lower versions.

**TLS 1.2 vs 1.3** (short):

| Topic | TLS 1.2 | TLS 1.3 |
|---|---|---|
| Round trips (full) | 2 | 1 |
| Key exchange | RSA (static) or (EC)DHE | (EC)DHE or PSK only |
| Ciphers | AEAD and CBC/RC4/3DES possible | AEAD only |
| Handshake privacy | Certificate sent in clear | Encrypted after ServerHello |
| Renegotiation | Yes (RFC 5746 for safety) | Removed; use KeyUpdate |
| Compression | Possible (CRIME) | Removed |
| Signature over handshake | Only key-exchange parameters | Full transcript |
| Resumption | Session ID / ticket | PSK tickets |

TLS 1.0 and 1.1 are deprecated (RFC 8996, March 2021); SSL 3.0 is prohibited (RFC 7568). Use TLS 1.3, with TLS 1.2 only where clients require it, restricted to ECDHE with AEAD suites.

> **Note (source conflict):** `TLS13_Deep_Technical_Guide.docx` (sections 9-10, 12) writes the schedule as `handshake_secret = HKDF-Extract(early_secret, shared_secret)`, `master_secret = HKDF-Extract(handshake_secret, 0)`, handshake traffic secrets as `HKDF-Expand(handshake_secret, transcript_hash)` and `signature = Sign(private_key, transcript_hash)`. These are simplified. The standard inserts `Derive-Secret(., "derived", "")` as the salt before each Extract, uses distinct labels `"c hs traffic"`/`"s hs traffic"` with `HKDF-Expand-Label`, and signs the 64-space prefix + context string + transcript hash. The doc's `OKM = HMAC(PRK, info || counter)` is also the first-block form only.

> **Note (source conflict):** `04_tls.md` B.10 says `update_requested(0) | update_not_requested(1)`; RFC 8446 defines `update_not_requested(0)` and `update_requested(1)`. B.2 says HRR "never reveals which group was rejected"; the HRR names the selected group. B.3 cites RFC 8470 section 3 for anti-replay; the anti-replay mechanisms are in RFC 8446 section 8 (RFC 8470 defines the `425` status and HTTP usage). The handbook's group names `mlkem768x25519` and codepoints 0x11ED (`secp256r1mlkem768`) and 0x11EE (`secp384r1mlkem1024`) look wrong: the registered names are `X25519MLKEM768` (0x11EC), `SecP256r1MLKEM768` (0x11EB) and `SecP384r1MLKEM1024` (0x11ED) to the best of my knowledge; confirm against the IANA TLS Supported Groups registry.

## Example
Inspect a real handshake and decrypt it locally:

```bash
# Show negotiated version, cipher suite, group, certificate chain, stapled OCSP
openssl s_client -connect example.com:443 -servername example.com -tls1_3 -status </dev/null

# Force a TLS 1.3 suite
openssl s_client -connect example.com:443 -tls1_3 -ciphersuites TLS_CHACHA20_POLY1305_SHA256 </dev/null

# Decrypt in Wireshark: write session secrets from curl, then point Wireshark's
# TLS "(Pre)-Master-Secret log filename" setting at the file.
SSLKEYLOGFILE=/tmp/keys.log curl -sS https://example.com/ -o /dev/null
```

In Wireshark use the display filter `tls.handshake` to see ClientHello, ServerHello, and, with the key log, the encrypted handshake messages. Never enable key logging in production.

Go server pinned to TLS 1.3 with hybrid group preferred (Go 1.24 or later, where `tls.X25519MLKEM768` exists):

```go
cfg := &tls.Config{
    MinVersion:       tls.VersionTLS13,
    CurvePreferences: []tls.CurveID{tls.X25519MLKEM768, tls.X25519, tls.CurveP256},
}
```

### Operations details from handbook 04 sections F, J, K, M (added by GAP-CRY)
**Resumption in fleets.** TLS 1.2 has session IDs (server-side cache, easy to revoke, needs a shared cache across servers) and session tickets (client-held blob, stateless only if every server shares the ticket key). TLS 1.3 has one mechanism, PSK resumption. With `psk_dhe_ke` (the usual default) a fresh DHE is mixed in, so each resumed session keeps forward secrecy; `psk_ke` has none. A fleet pattern from the source: a central STEK manager (backed by Vault or a KMS) issues a new 80-byte STEK hourly (80 bytes is the source's figure, [verify]), servers hold current plus previous keys only in memory, and keys are purged after about 24 hours. Anti-pattern: deriving the STEK from the server private key, because a key leak then decrypts every past ticket, the same flaw as static RSA key exchange. A client that reuses a TLS 1.3 ticket (crash recovery, NAT rebinding) looks like replay if 0-RTT data was attached, so servers need anti-replay for early data.

**Latency.** Round trips: TLS 1.2 full = 2, TLS 1.2 resume = 1, TLS 1.3 full = 1, TLS 1.3 PSK resume = 1, with 0-RTT = 0 for early data. QUIC carries the TLS 1.3 handshake in CRYPTO frames (RFC 9001), derives packet-protection keys from the TLS traffic secrets, and combines transport and TLS handshakes into one round trip. TLS 1.2 False Start (send data before the server Finished, only with ECDHE and AEAD) is obsolete next to TLS 1.3. AES-NI and ARMv8 crypto extensions make AES-GCM nearly free; without them ChaCha20-Poly1305 is faster in software.

**Constrained devices.** The source lists mbedTLS, wolfSSL (FIPS-validated module available) and BearSSL (constant-time, small) as embedded stacks; sizes quoted (25-50 KB) are per source. DTLS 1.3 (RFC 9147) adds explicit record sequence numbers, ACK messages and a Connection ID so a session survives NAT rebinding. For very constrained links the source points to EDHOC (RFC 9528) for key exchange plus OSCORE (RFC 8613) for CoAP object security, with far less overhead than DTLS. RFC 8879 certificate compression shrinks a 3-5 KB chain, which matters on narrow-band IoT.

**Debugging.** `openssl s_client` with `-servername`, `-alpn`, `-status` (stapled OCSP), `-cert/-key/-CAfile` (mTLS) and `-groups` (try each supported group) covers most checks. `SSLKEYLOGFILE` makes browsers, curl and Go (`tls.Config.KeyLogWriter`) write secrets for Wireshark; treat the file as sensitive and never enable it in production. Alert guide from the source: `handshake_failure` (no common version or suite), `unknown_ca` (client trust store lacks the issuer or the server omitted the intermediate), `bad_certificate`, `certificate_required` (server wanted a client cert, none sent), `inappropriate_fallback` (client downgrade with `TLS_FALLBACK_SCSV`), `decrypt_error` (Finished verification failed).

> **Note (source conflict):** the source says `-Djavax.net.ssl.keyLogFile` works from JDK 17/21. I know of no such standard JDK property; the usual route is a Java agent or provider hook. Verify before relying on it. The source also attributes `decrypt_error` to "clock skew (PSK)"; ticket-age skew affects 0-RTT acceptance, whereas a failed Finished check means a wrong key or transcript [added background]. Its claim that ARMv8 crypto extensions are "mandatory since ARMv8.4" and the ">90% QUIC" fleet share are unverified.

## Pitfalls and misconceptions
- "TLS 1.3 handshake is 0-RTT": it is 1-RTT; 0-RTT is optional, for resumed sessions only, and replayable.
- Treating the STEK (ticket encryption key) casually: whoever has it can decrypt resumed sessions. Rotate often (hourly to daily), never share across environments.
- Believing the certificate is hidden from everyone: it is encrypted, but SNI is still plaintext unless Encrypted ClientHello (ECH) is used. ECH uses a DNS `HTTPS` record (RFC 9460) and HPKE.
- Forgetting that large hybrid key shares (about 1.2 KB for X25519MLKEM768) can break buggy middleboxes.
- Using TLS 1.2 static RSA suites: no forward secrecy and Bleichenbacher exposure.
- Assuming TLS authenticates the client; it authenticates the server unless mTLS is configured.

## Interview questions
1. **List the TLS 1.3 server flight.** ServerHello, then encrypted EncryptedExtensions, (CertificateRequest), Certificate, CertificateVerify, Finished.
2. **How are TLS 1.3 keys derived?** HKDF chain: Early Secret from the PSK, Handshake Secret from the ECDHE output, Master Secret from zero; each step salted with `Derive-Secret(., "derived", "")`, traffic secrets bound to the transcript hash with distinct labels.
3. **What is the risk of 0-RTT?** Replay of early data and weaker forward secrecy; mitigate with single-use tickets/anti-replay and idempotent-only requests.
4. **What does the CertificateVerify signature protect?** It proves the server holds the key for the certificate and binds the whole transcript, so negotiation cannot be tampered with.
5. **How does TLS 1.3 stop downgrade?** The signed transcript plus the DOWNGRD sentinel in ServerHello.random when a 1.3-capable server negotiates 1.2 or lower.

## Recap
- Order: ClientHello, ServerHello, then encrypted EncryptedExtensions, Certificate, CertificateVerify, Finished.
- Suites are only AEAD plus hash; groups and signatures negotiated separately.
- Key schedule: Early, Handshake, Master secrets via HKDF with `"derived"` salts and transcript-bound labels.
- Records are AEAD with `static_iv XOR seq` nonce and the header as AAD; outer type hidden.
- 0-RTT is replayable and not forward secret; use sparingly.
- Deprecate TLS 1.0/1.1; keep 1.2 only with ECDHE + AEAD.

## Sources
- `TLS13_Deep_Technical_Guide.docx` (text extract, sections 1-20; Full). Used as an overview; its HKDF sections are simplified (see note).
- `Cryptography_Engineering_Handbook/04_tls.md` sections A (record layer, key schedule, alerts), B (handshake, HRR, 0-RTT, PSK, groups, signature algorithms, KeyUpdate, ECH), C (TLS 1.2), D (suites), I (downgrade), O.1; key sections only.
- `Cryptography_Engineering_Handbook/02_algorithms.md` section 7 (TLS suites).
- RFC references (8446, 8470, 8740, 8996, 7568, 7507, 9001, 9460) checked from memory against my knowledge of the standards; group codepoints flagged above.
