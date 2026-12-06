# Section 4 — TLS 1.2 / 1.3 Deep Dive

> **Numbering convention.** Section 4 uses alphabetic top-level subsections (A, B, C, …, Q) with numeric leaves (A.1, B.5, N.10, …). Section 3 uses dotted-decimal numbering (3.1, 3.1.6, 3.2.7). The two schemes coexist in this handbook for historical reasons: §4's letter scheme is older than the §3 rewrite and a substantial number of cross-references inside §4 (and from the §3 ↔ §4 cross-section consistency table in the review notes) anchor on letters. When citing §4 from elsewhere, always include the leading letter (e.g. "§4.B.5", "§4.N.10") to avoid ambiguity with §3's "3.X.Y" anchors.

> **Scope.** This section dissects TLS from wire format up through application code, with Go and Java side by side. We cover both versions because TLS 1.2 (RFC 5246) still dominates in long-tail enterprise estates while TLS 1.3 (RFC 8446) is the only sane default for new builds.
>
> **Hybrid PQ TLS status as of May 2026** (used consistently throughout this section): hybrid `X25519MLKEM768` (IANA codepoint `0x11EC`) is production-shipping in Chrome, Firefox, Cloudflare, AWS edge, Google front ends, OpenSSL 3.5, BoringSSL, and the Go 1.24 standard library; on the Java side, the BouncyCastle TLS provider (BCJSSE) supports hybrid groups while **stock SunJSSE does not yet ship hybrid PQ TLS** (native SunJSSE support is expected post-JDK 24). We treat hybrid PQ as mainstream for clients/servers built on the supported stacks above, and explicitly call out the JDK gap wherever Java appears.

---

## Table of Contents

- [A. TLS Protocol Anatomy](#a-tls-protocol-anatomy)
- [B. TLS 1.3 Handshake (RFC 8446)](#b-tls-13-handshake-rfc-8446)
- [C. TLS 1.2 Handshake (RFC 5246)](#c-tls-12-handshake-rfc-5246)
- [D. Cipher Suites](#d-cipher-suites)
- [E. Forward Secrecy](#e-forward-secrecy)
- [F. Session Resumption](#f-session-resumption)
- [G. Mutual TLS (mTLS)](#g-mutual-tls-mtls)
- [H. Certificate Validation](#h-certificate-validation)
- [I. Downgrade Protection](#i-downgrade-protection)
- [J. Performance](#j-performance)
- [K. Mobile / IoT](#k-mobile--iot)
- [L. Server Config Cookbook](#l-server-config-cookbook)
- [M. Debugging](#m-debugging)
- [N. Application Code (Go + Java)](#n-application-code-go--java)
- [O. Anti-patterns](#o-anti-patterns)
- [P. Migration Playbook](#p-migration-playbook)
- [Q. Mermaid Diagrams Gallery](#q-mermaid-diagrams-gallery)
- [TLS Hardening Checklist](#tls-hardening-checklist)
- [TLS 1.2 vs 1.3 Comparison Table](#tls-12-vs-13-comparison-table)

---

## A. TLS Protocol Anatomy

### A.1 The record layer

TLS is structured as two stacked sub-protocols. The **record layer** is the lower half: it fragments outbound application data into TLSPlaintext records (≤ 16 384 bytes plaintext), optionally compresses (deprecated; RFC 9325 forbids it), encrypts with the current write key, and prepends a 5-byte header. The header is:

```
struct {
  ContentType  type;        // 1 byte: 20=ChangeCipherSpec, 21=Alert, 22=Handshake, 23=ApplicationData
  ProtocolVersion legacy_version;   // 2 bytes: always 0x0303 ("TLS 1.2") for TLS 1.3 records
  uint16       length;      // 2 bytes, big-endian, ≤ 2^14 + 256 for TLSCiphertext
} TLSPlaintext;
```

In TLS 1.3 the **outer** record version is frozen at `0x0303` to traverse buggy middleboxes (the "GREASE-the-version" lesson from the 1.3 deployment war). The real version is announced inside the `ClientHello.supported_versions` extension. The inner record carries the real `ContentType` *after* decryption — outer ContentType for encrypted records is hard-coded to `23` (ApplicationData), masking handshake message types from on-path observers.

The four content types map onto:

| Type | Semantics | TLS 1.3 use |
|------|-----------|-------------|
| 20 (CCS) | Legacy "switch cipher" signal | Sent once as a "dummy" by both sides for middlebox compatibility; ignored |
| 21 (Alert) | 2-byte alert: level (warning/fatal) + description | Mostly fatal in 1.3; warnings deprecated except `user_canceled`, `close_notify` |
| 22 (Handshake) | Carries ClientHello, ServerHello, Finished, etc. | Encrypted after ServerHello |
| 23 (ApplicationData) | Opaque payload | Used as outer type for all encrypted records |

### A.2 AEAD record protection (TLS 1.3)

TLS 1.3 mandates AEAD; CBC and stream ciphers are gone. The per-record nonce is constructed *without* sending it on the wire:

```
record_nonce = static_iv  XOR  pad_left(seq_num, 12 bytes)
```

`static_iv` is a 12-byte secret derived from the traffic secret. `seq_num` is a 64-bit counter that **resets to 0 on every key change** (each application_traffic_secret epoch). The Additional Authenticated Data (AAD) is the 5-byte outer record header — this binds the length and the legacy version into the AEAD tag, preventing truncation and version confusion attacks.

After AEAD encryption the ciphertext payload is `inner_plaintext_with_type || padding || aead_tag`. The inner plaintext is `content || ContentType || 0..N zero pad`. Pad length is implicit (parsed from the end), giving traffic-analysis-resistant length hiding for free.

### A.3 The TLS 1.3 key schedule

RFC 8446 §7.1 defines a labelled HKDF tree rooted at three secrets: an external PSK (or 32 zero bytes), the (EC)DHE shared secret, and 32 zero bytes. The schedule is intentionally *cascade-monotone* — each later secret extracts from the previous, so compromise of a later secret never reveals earlier ones.

```
        0
        |
        v
PSK ->  HKDF-Extract = Early Secret
        |
        +-> Derive-Secret(., "ext binder" | "res binder", "")  = binder_key
        +-> Derive-Secret(., "c e traffic", ClientHello)        = client_early_traffic_secret
        +-> Derive-Secret(., "e exp master", ClientHello)       = early_exporter_master_secret
        |
        v
        Derive-Secret(., "derived", "")
        |
        v
(EC)DHE -> HKDF-Extract = Handshake Secret
        |
        +-> Derive-Secret(., "c hs traffic", ClientHello..ServerHello) = client_handshake_traffic_secret
        +-> Derive-Secret(., "s hs traffic", ClientHello..ServerHello) = server_handshake_traffic_secret
        |
        v
        Derive-Secret(., "derived", "")
        |
        v
0    -> HKDF-Extract = Master Secret
        |
        +-> Derive-Secret(., "c ap traffic", ClientHello..server Finished) = client_application_traffic_secret_0
        +-> Derive-Secret(., "s ap traffic", ClientHello..server Finished) = server_application_traffic_secret_0
        +-> Derive-Secret(., "exp master",   ClientHello..server Finished) = exporter_master_secret
        +-> Derive-Secret(., "res master",   ClientHello..client Finished) = resumption_master_secret
```

`HKDF-Expand-Label` is the universal expansion:

```
HKDF-Expand-Label(Secret, Label, Context, Length) =
    HKDF-Expand(Secret, HkdfLabel, Length)
    where HkdfLabel = struct { uint16 length; opaque label<7..255> = "tls13 " + Label;
                               opaque context<0..255> = Context; }
```

The `"tls13 "` prefix domain-separates from any other HKDF usage that might share the same secret material. Each traffic key/IV is then `HKDF-Expand-Label(traffic_secret, "key" | "iv", "", L)`.

### A.4 The alert protocol

Alerts are two bytes: level and description. TLS 1.3 collapses the distinction — almost every alert is implicitly fatal, with the lone exception being `close_notify` (graceful shutdown) and `user_canceled` (advisory). The frequent ones:

- `0` close_notify — clean stream close, integrity-protected, prevents truncation attacks against HTTP/1.1.
- `40` handshake_failure — generic "could not negotiate".
- `42` bad_certificate — cert parse/format error.
- `43` unsupported_certificate — algorithm not understood (e.g., ML-DSA before client supports it).
- `44` certificate_revoked / `45` certificate_expired / `46` certificate_unknown — chain validation result.
- `47` illegal_parameter — extension/value out of allowed range.
- `48` unknown_ca — chain ended at a CA not in the trust store.
- `50` decode_error — TLS message malformed.
- `51` decrypt_error — Finished MAC, signature, or binder verification failed (most common silent symptom of clock skew, wrong PSK, wrong key).
- `70` protocol_version — peer sent an unacceptable version (e.g., 1.3-only server saw a 1.2 ClientHello with no `supported_versions`).
- `109` missing_extension — required extension absent (e.g., `supported_versions` from a 1.3 client).
- `116` certificate_required — server sent `CertificateRequest` and client returned an empty cert (mTLS misconfig).

In TLS 1.3, alerts after the handshake are encrypted under the application traffic key, so a passive attacker cannot tell `unknown_ca` from `decrypt_error`. This is a hardening property — error messages no longer leak.

### A.5 Dummy ChangeCipherSpec

TLS 1.3 does not need ChangeCipherSpec because each handshake message change implicitly re-keys via the schedule. But middleboxes from the TLS 1.2 era inspect the wire pattern and drop unfamiliar connections. RFC 8446 §D.4 therefore says: send one **dummy** CCS record after ClientHello (client side) and after ServerHello (server side). The receiver MUST ignore it. This is pure middlebox-compatibility theatre and is the single biggest wart of the 1.3 wire format.

---

## B. TLS 1.3 Handshake (RFC 8446)

### B.1 1-RTT handshake — the canonical case

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant S as Server
    Note over C,S: TCP open; everything below is over a single connection
    C->>S: ClientHello { random, key_share[x25519,mlkem768x25519], <br/> supported_versions=[1.3], signature_algorithms, server_name, ALPN }
    Note over S: derive Early Secret (PSK=0), <br/> select group, generate (EC)DHE share
    S-->>C: ServerHello { random, key_share, selected_version=1.3 }
    Note over C,S: both compute Handshake Secret <br/> -> handshake traffic keys
    S-->>C: {EncryptedExtensions} { ALPN, SNI ack, max_early_data, ... }
    S-->>C: {CertificateRequest} [optional, mTLS only]
    S-->>C: {Certificate} { cert chain, OCSP staples, SCTs }
    S-->>C: {CertificateVerify} { signature over transcript hash }
    S-->>C: {Finished} { HMAC over transcript with server finished_key }
    Note over C: validate chain, verify CV, derive Master Secret
    C-->>S: [Certificate + CertificateVerify] [optional, mTLS]
    C-->>S: {Finished} { HMAC over transcript with client finished_key }
    Note over C,S: switch to application traffic keys
    C->>S: [ApplicationData] HTTP/2 request
    S->>C: [ApplicationData] HTTP/2 response
```

Braces `{...}` mean **handshake-encrypted**; brackets `[...]` mean **application-encrypted**. Note how the server signs *the transcript hash*, not just the ClientHello — this binds every parameter (cipher suite, supported groups, ALPN, SNI, raw key shares) into the signature, eliminating the entire class of TLS 1.2 cross-protocol downgrade attacks like FREAK and Logjam-CCS.

The transcript hash is `Hash(ClientHello || ServerHello || ...)` with the hash function fixed by the selected cipher suite (SHA-256 for `TLS_AES_128_GCM_SHA256`, SHA-384 for `TLS_AES_256_GCM_SHA384`). Critically, `CertificateVerify` is computed over the SHA-256/384 of a string of 64 0x20 bytes || a context label || transcript hash — the 0x20 prefix prevents legacy signing oracles from being used as TLS-CertVerify oracles.

### B.2 HelloRetryRequest (HRR)

If the client's first ClientHello did not include a key_share in a group the server accepts, the server replies with `HelloRetryRequest` — actually just a ServerHello with the magic random `cf21ad74e59a6111be1d8c021e65b891`. The client then resends ClientHello with the right group. HRR costs one extra round trip but never reveals which group was rejected to the network.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello { key_share=[x25519] }
    S-->>C: HelloRetryRequest { selected_group=mlkem768x25519, cookie }
    C->>S: ClientHello { key_share=[mlkem768x25519], cookie }
    S-->>C: ServerHello { key_share=[mlkem768x25519] }
    Note over C,S: ... normal 1-RTT continues ...
```

The `cookie` extension lets the server be stateless during the HRR window — defends against ClientHello-flooding DoS. The client must echo it verbatim.

### B.3 0-RTT and replay risk

When the client has a previously cached PSK (a NewSessionTicket from a prior session), it may attach **early_data** to ClientHello, encrypted with `client_early_traffic_secret`. The server can accept or reject. Accepted 0-RTT removes one full RTT for the first request.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello { psk_modes, pre_shared_key, key_share, early_data }
    C->>S: {EarlyData} GET /api/idempotent
    S-->>C: ServerHello { selected_psk_index, key_share }
    S-->>C: {EncryptedExtensions} { early_data accepted }
    S-->>C: {Finished}
    C-->>S: {Finished}
    S->>C: [ApplicationData] response
```

**Replay risk:** a network attacker who captures the 0-RTT flight can replay it to the same or any clustered server. Server-side mitigation requires a **single-use anti-replay window** (RFC 8470 §3) — typically a Bloom filter keyed by `ticket_age + ClientHello.random` scoped per ticket within the ticket lifetime, or a strict-counter ticket. Applications MUST treat 0-RTT requests as replayable:

- Allow only idempotent GETs/HEAD/OPTIONS at the layer above TLS.
- Reject 0-RTT for any request that mutates state (RFC 8470 §5.2 — return `425 Too Early` to bounce the request to 1-RTT).
- Cap `max_early_data_size` at the smallest useful value (16 KB or less).

### B.4 PSK and NewSessionTicket

After Finished, the server MAY send one or more `NewSessionTicket` messages, each carrying a PSK identity, a ticket lifetime (≤ 7 days; RFC 9325 BCP says ≤ 24 h for ticket reuse), a 32-bit ticket_age_add (random offset added to the obfuscated age the client sends back), an extensions block (notably `early_data` with `max_early_data_size`), and the opaque ticket itself.

The PSK is derived as `HKDF-Expand-Label(resumption_master_secret, "resumption", ticket_nonce, Hash.length)`. Each ticket has its own `ticket_nonce`, so issuing N tickets from one session gives N independent PSKs — useful for issuing one ticket per "channel" without correlation.

The ticket itself is opaque to the client. Servers typically encrypt the PSK + metadata under a rotating **Session Ticket Encryption Key (STEK)** so they remain stateless. The STEK is the single most overlooked TLS secret in operations — anyone with the current STEK can decrypt all resumed traffic, breaking forward secrecy retroactively for the resumption ticket lifetime. See §F.3.

### B.5 Key exchange groups

The wire registry of `supported_groups` in 2026:

| Group | Name | Status | Notes |
|-------|------|--------|-------|
| 0x001D | x25519 | Recommended | Default for clients; 32-byte key, fast |
| 0x0017 | secp256r1 (P-256) | Acceptable | FIPS-mandated in some envs |
| 0x0018 | secp384r1 | Acceptable | Slower, sometimes required by compliance |
| 0x001E | x448 | Optional | Rarely needed; 56-byte key |
| (draft) | mlkem512 / mlkem768 / mlkem1024 (standalone) | Draft / not IANA-allocated | Early IETF draft codepoints; no permanent IANA assignment as of May 2026. Standalone ML-KEM in TLS is niche — hybrid is the deployed form |
| 0x11EC | X25519MLKEM768 | **Recommended (PQ-hybrid)** | IANA-assigned. The de-facto deployed PQ-hybrid as of 2026 |
| 0x11ED | secp256r1mlkem768 | Recommended (PQ-hybrid, FIPS) | IANA-assigned. For FIPS environments |
| 0x11EE | secp384r1mlkem1024 | Optional (PQ-hybrid, high-sec) | IANA-assigned. Larger PQ category |
| 0x0100..0x0103 | ffdhe2048/3072/4096/6144 | Legacy | Finite-field DH; avoid unless required |

Note that PQ-hybrid `X25519MLKEM768` produces a ~1.2 KB ClientHello key_share, which exceeds the historical 1500-byte MTU when combined with other extensions. Servers and middleboxes MUST handle TLS records that fragment across multiple TCP segments — many old load balancers did not, hence the IETF's TLS-WG took two years getting hybrid through.

### B.6 signature_algorithms

The `signature_algorithms` extension is the single biggest "is your server still alive in 2030?" lever. TLS 1.3 separates *cert chain signatures* (`signature_algorithms_cert`) from *handshake (CertificateVerify) signatures* (`signature_algorithms`). Common values in 2026:

- `ecdsa_secp256r1_sha256` (0x0403) — default for ECDSA leaf certs.
- `ecdsa_secp384r1_sha384` (0x0503).
- `rsa_pss_rsae_sha256` (0x0804) — PSS over RSA leaf, recommended over PKCS#1 v1.5.
- `rsa_pss_rsae_sha384` (0x0805) / `rsa_pss_rsae_sha512` (0x0806).
- `rsa_pss_pss_sha256` (0x0809) — pure PSS keys (rare).
- `ed25519` (0x0807) — increasing adoption; not yet WebPKI-CA-issuable everywhere but valid for internal mTLS.
- `mldsa44/65/87` (0x0904/0905/0906) — PQ signatures. Used in CA-issued ML-DSA hybrid certs in 2026 pilot deployments.

`rsa_pkcs1_sha256` is permitted only for certificate chain signatures, never for the handshake — RFC 8446 §4.2.3.

### B.7 Certificate Compression (RFC 8879)

When the server presents a chain of 6–8 KB (typical for an RSA leaf + CT-stapled SCTs), and especially when stapling an OCSP response, the second flight (ServerHello…Finished) can blow past initcwnd. RFC 8879 adds a `compress_certificate` extension; client and server negotiate algorithms (`zlib`, `brotli`, `zstd`) and the server's Certificate message is sent compressed under the chosen algo. The compressed payload typically shrinks 60-70%. For PQ ML-DSA-65 cert chains (~10 KB) compression is mandatory for fast handshake.

### B.8 ECH (Encrypted ClientHello, RFC 9460 + draft-ietf-tls-esni)

ECH eliminates SNI plaintext leakage. The client looks up the destination's ECH config in DNS (a `HTTPS` RR per RFC 9460 containing the `ech` parameter), HPKE-encrypts an "inner" ClientHello (with real SNI, ALPN, etc.) using the server's ECH public key, and wraps it inside an "outer" ClientHello with a benign cover SNI (`cdn.example.com`). The receiving server uses its ECH private key to decrypt the inner CH and proceed.

```mermaid
sequenceDiagram
    participant C as Client
    participant DNS
    participant S as Edge (decryption server)
    C->>DNS: HTTPS RR query for api.private.example
    DNS-->>C: HTTPS RR { ech=<ECHConfig>, alpn=[h3,h2], ipv4hint=... }
    C->>S: Outer ClientHello { outer_SNI=cdn.example.com, ech_extension=HPKE(inner CH) }
    S->>S: HPKE-decrypt -> inner CH (SNI=api.private.example)
    S-->>C: ServerHello { confirming inner CH }
    Note over C,S: ... rest of TLS 1.3 1-RTT continues normally
```

ECH protects the *destination* host. It does not hide the IP (IP-layer fingerprinting still works) but in CDN-fronted deployments where thousands of tenants share one IP and outer SNI, ECH is meaningful traffic analysis defense. As of 2026 it's enabled-by-default in Chrome/Firefox/Safari and on Cloudflare and Fastly edges; on-prem rollout is still rare.

### B.9 Post-handshake authentication

RFC 8446 §4.6.2 allows the server, mid-connection, to send a `CertificateRequest` after the original handshake completed. The client then provides a Certificate + CertificateVerify. Use cases:

- An HTTP/1.1 reverse proxy detects a request to `/admin/*` and demands a client cert only for those routes, not for the rest of the connection.
- Long-lived connections (gRPC streams) where the server only learns the resource being accessed after multiple frames.

HTTP/2 explicitly **forbids** this (RFC 8740) because HTTP/2 frames are interleaved across requests and a per-resource client cert would not bind cleanly. So in 2026 post-handshake auth is mostly used in custom protocols or HTTP/1.1.

### B.10 KeyUpdate

Either side can send `KeyUpdate { update_requested(0) | update_not_requested(1) }`. On send, the sender derives a new application traffic secret = `HKDF-Expand-Label(prev, "traffic upd", "", L)` and switches to it for outgoing data; sequence number resets to 0. With `update_requested(0)` the peer is asked to KeyUpdate as well, giving full bidirectional rotation.

Real triggers:
- AES-GCM 2^24 record limit per key (BCP RFC 9325; the GCM tag becomes distinguishable from random near that bound).
- Long-lived gRPC connections — many production gRPC clients KeyUpdate every 8 GB or every 1 hour.
- After a sensitive event such as "user changed password" to invalidate any compromised in-memory key.

---

## C. TLS 1.2 Handshake (RFC 5246)

### C.1 ECDHE-RSA / ECDHE-ECDSA 1-RTT

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant S as Server
    C->>S: ClientHello { client_random, ciphers=[ECDHE-ECDSA-AES128-GCM-SHA256,...], <br/> extensions(SNI, supported_groups, signature_algorithms, ALPN, EMS) }
    S-->>C: ServerHello { server_random, cipher=ECDHE-ECDSA-AES128-GCM-SHA256, EMS }
    S-->>C: Certificate { server cert chain }
    S-->>C: ServerKeyExchange { curve=x25519, server_pub, signature(client_random|server_random|params) }
    S-->>C: CertificateRequest [optional]
    S-->>C: ServerHelloDone
    C-->>S: Certificate [optional]
    C-->>S: ClientKeyExchange { client_pub }
    C-->>S: CertificateVerify [optional]
    C-->>S: ChangeCipherSpec
    C-->>S: Finished { PRF(master_secret, "client finished", handshake_hash) }
    S-->>C: ChangeCipherSpec
    S-->>C: Finished { PRF(master_secret, "server finished", handshake_hash) }
    Note over C,S: Application Data
```

Master secret derivation in TLS 1.2 with EMS (RFC 7627, mandatory in 2026):

```
master_secret = PRF(pre_master_secret, "extended master secret", session_hash)[0..47]
session_hash  = Hash(handshake_messages_up_to_ClientKeyExchange)
```

Without EMS, the master secret depends only on the client+server randoms — enabling the Triple-Handshake attack (CVE-2014-1295). Always require EMS; modern stacks abort the handshake if both peers do not advertise it.

### C.2 Why static RSA key exchange is dead

The original 1996 cipher suites used RSA key exchange: the client encrypts a 48-byte premaster_secret under the server's RSA public key. The server decrypts with the long-lived RSA private key, giving both sides the premaster. This has three fatal properties in 2026:

1. **No forward secrecy.** Stealing the server's RSA private key at any later date decrypts every recorded session forever.
2. **Bleichenbacher oracle.** PKCS#1 v1.5 padding leaks bit-by-bit under almost any timing/error oracle (Bleichenbacher 1998, ROBOT 2017, Marvin 2023). Every few years researchers find new variants.
3. **Quantum.** A future CRQC decrypts every recorded RSA-KEX session.

TLS 1.3 removed RSA KEX entirely. TLS 1.2 still supports it but every modern config (Mozilla, NIST 800-52r2, BSI TR-02102-2, CNSA 2.0) bans `TLS_RSA_*` suites. If you see them in a config, delete them; they exist only for OpenSSL `s_client` interop testing.

### C.3 Secure Renegotiation (RFC 5746)

Old TLS allowed mid-stream renegotiation, but the old handshake hash was not bound into the new one — attacker could splice their own ClientHello in front of the legitimate one and inject a few KB of data attributable to the victim (CVE-2009-3555). RFC 5746 adds the `renegotiation_info` extension carrying `client_verify_data || server_verify_data` from the previous handshake. Both sides verify. Servers and clients MUST refuse renegotiation if the peer omits the extension.

In TLS 1.3 renegotiation is gone entirely; KeyUpdate + post-handshake auth replace its narrow legitimate uses.

### C.4 Session ID vs Session Ticket

TLS 1.2 has two stateful resumption mechanisms:

- **Session ID** (RFC 5246 §F.1.4). The server stores the master_secret, cipher, etc., indexed by a server-chosen 32-byte ID. The client sends the ID in the next ClientHello. Pros: server fully controls revocation. Cons: server-side cache; doesn't scale to a fleet of load-balanced servers without distributed cache.
- **Session Ticket** (RFC 5077). The server encrypts the session state under a STEK and hands the opaque blob to the client. Client presents it in `session_ticket` extension on the next ClientHello. Pros: stateless; works behind LBs. Cons: STEK rotation is hard (see §F.3); compromise of STEK retroactively breaks forward secrecy until the ticket expires.

### C.5 CBC risks: Lucky 13, BEAST

TLS 1.2 with CBC-mode AES is still permitted in some FIPS configs. Don't use it.

- **BEAST (2011)**: chosen-boundary attack on CBC IV reuse in TLS 1.0. Mitigated by 1/n-1 record splitting in clients and by switching to TLS 1.1/1.2.
- **Lucky 13 (2013)**: timing side channel on the MAC-then-encrypt construction. Server distinguishes valid vs invalid padding by the time taken to compute HMAC over a longer plaintext. Patched in OpenSSL via constant-time MAC-pad, but the construction is brittle.
- **POODLE (2014)** and variants — block-cipher-padding oracle. Killed SSLv3.

In all of 2026, use only AEAD ciphers: AES-GCM, ChaCha20-Poly1305, or AES-CCM-8 for IoT. Never CBC-HMAC.

---

## D. Cipher Suites

### D.1 TLS 1.3 suites — there are only five

```
0x1301  TLS_AES_128_GCM_SHA256
0x1302  TLS_AES_256_GCM_SHA384
0x1303  TLS_CHACHA20_POLY1305_SHA256
0x1304  TLS_AES_128_CCM_SHA256
0x1305  TLS_AES_128_CCM_8_SHA256
```

In 1.3 a cipher suite picks the AEAD and the HKDF hash *only*. Key exchange (`supported_groups`) and authentication (`signature_algorithms`) are negotiated separately. So `TLS_AES_128_GCM_SHA256` works equally well with x25519, P-256, hybrid PQ, ECDSA, RSA-PSS, or Ed25519. This is the cleanest aspect of the 1.3 redesign.

Picking among the five:

- `TLS_AES_128_GCM_SHA256` — default; AES-NI everywhere; 128-bit security adequate for almost all uses.
- `TLS_AES_256_GCM_SHA384` — when policy mandates 256-bit symmetric; ~10% slower with AES-NI.
- `TLS_CHACHA20_POLY1305_SHA256` — for clients without AES hardware accel (ARMv7 phones still in the field, ARMv8 without AES extension, some IoT MCUs).
- `TLS_AES_128_CCM_SHA256` / `..._CCM_8_SHA256` — IoT/constrained. CCM-8 has an 8-byte tag (vs 16) — saves bandwidth, weakens forgery margin. Use only inside a tight L2 like LoRaWAN.

### D.2 TLS 1.2 naming and the canonical good-set

A TLS 1.2 suite encodes everything: KEX, auth, bulk cipher, MAC/AEAD, PRF hash. Format: `TLS_<KEX>_<AUTH>_WITH_<CIPHER>_<MAC|MODE>`.

The "modern intermediate" 1.2 cipher list in 2026:

```
TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256
TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384
TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256
TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256
TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384
TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256
```

Everything else — RSA KEX, DSS, anonymous DH, NULL ciphers, EXPORT ciphers, RC4, 3DES, CBC modes, MD5 or SHA1 MACs — should be excluded.

### D.3 Server preference

TLS 1.3 deprecates the historical "server picks from intersection in server-preference order" because there's barely anything to pick. Stacks still expose `ssl_prefer_server_ciphers on/off` knobs. In practice: leave **server preference on**, list ChaCha20 first for clients on ARM, AES-GCM-128 second, AES-GCM-256 third. Clients on devices with AES-NI override by preferring AES-GCM in their own list, and the intersect-with-server-pref logic in Chrome/Boring still ends up at AES-GCM for AES-NI clients (the "equal preference cipher groups" mechanism).

### D.4 Mozilla profiles (May 2026)

- **Modern**: TLS 1.3 only, the five 1.3 suites, x25519 + P-256 + hybrid X25519MLKEM768, ECDSA-P256 + Ed25519 + RSA-PSS-2048+ certs, HSTS preloaded. Use for anything not legally required to keep older browsers alive.
- **Intermediate**: TLS 1.2 + 1.3, the six ECDHE suites above + the five 1.3 suites, no RSA KEX, OCSP stapling on. Default for general-purpose web servers.
- **Old**: TLS 1.0/1.1/1.2/1.3, includes 3DES and SHA1, AES-128-CBC. Only for legacy hardware that cannot be upgraded. **Avoid**.

---

## E. Forward Secrecy

### E.1 The property

Forward secrecy means: given a snapshot of the server's long-term identity key + a recording of past TLS sessions, the attacker cannot decrypt those past sessions. The only way to achieve it is to negotiate symmetric session keys via an **ephemeral** Diffie–Hellman exchange whose private values are deleted at the end of the handshake.

TLS 1.2 with ECDHE-* suites delivers it. TLS 1.2 with TLS_RSA_* suites does not. TLS 1.3 mandates (EC)DHE for all non-PSK handshakes, removing the choice.

### E.2 Static ECDH banned in 1.3

Static ECDH ("ECDH_RSA", "ECDH_ECDSA") used a long-lived ECDH key in the server certificate as the server's contribution to the key exchange — no FS. TLS 1.3 has no static-DH cipher suites. If you see a `ECDH_` (no `E`) suite, it is TLS 1.2 static-DH and breaks FS.

### E.3 STEK rotation as the silent FS killer

Session tickets break the FS promise if the STEK is compromised retroactively. An attacker who steals the STEK today can decrypt every recorded session that was *resumed* via a ticket encrypted under that STEK. Worse, ticket lifetimes have historically been 7 days, and many production fleets never rotated the STEK at all because rotation required restarting nginx workers without dropping connections.

Modern operational rules:

1. **Rotate STEK hourly** (Cloudflare publishes every 1 h; AWS ALB rotates every 6 h). Application servers should follow the same cadence.
2. **Two-key window**: serve with the current STEK, accept either current or previous STEK on the decryption side. After 2× the maximum ticket lifetime has elapsed past the rotation, retire the previous STEK.
3. **Generate STEK from a strong RNG** (CSPRNG, never derived from a static seed). Treat the STEK as a "tier-1 secret" alongside the TLS private key.
4. **Never share STEK across environments.** Production STEKs never appear in staging.

We give Go and Java implementations in §N.10.

---

## F. Session Resumption

### F.1 TLS 1.2: IDs vs Tickets

| Feature | Session ID | Session Ticket |
|---------|-----------|---------------|
| State location | Server-side cache | Client (opaque blob) |
| Scale across fleet | Needs shared cache (Redis, memcached) | Stateless if STEK shared |
| Revocation | Easy: drop entry | Hard: STEK rotation + blocklist |
| FS exposure window | Cache TTL | Ticket lifetime |
| RTTs saved on resume | 1 (vs full 2) | 1 (vs full 2) |

### F.2 TLS 1.3 PSK resumption

In 1.3 there is only one resumption mechanism: an external- or resumption-PSK presented in the `pre_shared_key` extension of ClientHello. With `psk_dhe_ke` mode (default), the resumed handshake still includes a fresh DHE key exchange, so each resumed session has its own forward secrecy. With `psk_ke` mode (no DHE), no FS — avoid unless the underlying tickets are very short-lived. Most stacks default to `psk_dhe_ke`.

### F.3 Cross-server STEK rotation pattern

For a fleet of N servers behind a TCP/TLS load balancer with TLS termination on the backends:

1. A central **STEK manager** (e.g., a small gRPC service backed by Vault or KMS) generates a new 80-byte STEK every hour.
2. Each backend pulls (or has pushed) the current STEK list (current + previous) over an authenticated channel.
3. STEKs are zeroized in memory; never written to disk.
4. After 24 h, the oldest STEK is purged; tickets encrypted under it become unresumable, which is fine because the corresponding session is past resumption lifetime.

Anti-pattern: derive the STEK from `HKDF(server_private_key, "stek")`. If the server private key leaks, every past ticket is retroactively decryptable — same flaw as TLS 1.2 RSA KEX.

---

## G. Mutual TLS (mTLS)

### G.1 What client-cert auth buys you

In mTLS, both ends present X.509 certificates. The TLS handshake authenticates both sides cryptographically, *before* any application bytes flow. Properties:

- **Zero-trust network compatible.** No reliance on network position.
- **Replay-proof.** Each handshake binds a fresh DH key to a CertificateVerify signed by the client private key.
- **Independent of application protocol.** Works for HTTP, gRPC, AMQP, custom TCP.

In TLS 1.3, the server signals it by sending `CertificateRequest` between EncryptedExtensions and Certificate. The client replies with its Certificate + CertificateVerify before its Finished. Same structure as the server side, transcript-bound.

### G.2 Trust stores per environment

A common anti-pattern: trust the public WebPKI root store for client certs. Don't. Public WebPKI CAs are designed to issue *server* certs to anyone who proves DNS control; they are not your authentication authority. Always run your own internal CA for client certs (Smallstep, AWS Private CA, Vault PKI engine, HashiCorp Boundary, SPIFFE/SPIRE issuing SVIDs).

```
ENV         | server-cert root      | client-cert root
prod        | public WebPKI         | corp-internal-CA-PROD
staging     | LE staging or internal| corp-internal-CA-STG
dev         | self-signed internal  | dev-CA (rotates weekly)
```

Cross-env reuse of a client CA is the most common "low-severity-until-it-isn't" mistake — a leaked dev client cert grants prod access.

### G.3 SAN-based identity

The Subject DN is decoration in 2026. Real identity lives in the Subject Alternative Name extension:

- `DNSName` — for service-to-service over DNS-rooted naming.
- `URI` — for SPIFFE: `spiffe://trust-domain/workload/payments-api`.
- `IPAddress` — only if you must, prefer DNS or URI.

SPIFFE SVIDs are the dominant pattern in cloud-native (Istio, Linkerd, AWS App Mesh, Consul Connect). The trust-domain prefix scopes the URI to one PKI; the path encodes service identity. Servers verify `peerCert.URIs[0] == expected_spiffe_id` after the chain verifies.

### G.4 Go mTLS server

```go
// Go: mTLS server, TLS 1.3, requires client cert from internal CA, validates SPIFFE URI.
package main
import (
    "crypto/tls"; "crypto/x509"; "log"; "net/http"; "os"
)
func main() {
    caPEM, _ := os.ReadFile("/etc/ca/internal-client-ca.pem")
    pool := x509.NewCertPool()
    pool.AppendCertsFromPEM(caPEM)
    cert, err := tls.LoadX509KeyPair("/etc/tls/server.crt", "/etc/tls/server.key")
    if err != nil { log.Fatal(err) }
    cfg := &tls.Config{
        MinVersion:   tls.VersionTLS13,
        Certificates: []tls.Certificate{cert},
        ClientAuth:   tls.RequireAndVerifyClientCert,
        ClientCAs:    pool,
        NextProtos:   []string{"h2"},
        VerifyConnection: func(cs tls.ConnectionState) error {
            if len(cs.PeerCertificates) == 0 { return os.ErrInvalid }
            for _, u := range cs.PeerCertificates[0].URIs {
                if u.Scheme == "spiffe" && u.Host == "corp.example" { return nil }
            }
            return os.ErrPermission
        },
    }
    srv := &http.Server{Addr: ":8443", TLSConfig: cfg}
    log.Fatal(srv.ListenAndServeTLS("", ""))
}
```

### G.5 Java mTLS server

```java
// Java 21: mTLS server using built-in com.sun.net.httpserver + SSLContext.
import com.sun.net.httpserver.*;
import javax.net.ssl.*; import java.io.*; import java.security.KeyStore;
public class MtlsServer {
  public static void main(String[] a) throws Exception {
    KeyStore ks = KeyStore.getInstance("PKCS12");
    try (var in = new FileInputStream("/etc/tls/server.p12")) {
      ks.load(in, "changeit".toCharArray());
    }
    KeyManagerFactory kmf = KeyManagerFactory.getInstance("PKIX");
    kmf.init(ks, "changeit".toCharArray());
    KeyStore ts = KeyStore.getInstance("PKCS12");
    try (var in = new FileInputStream("/etc/tls/client-ca-truststore.p12")) {
      ts.load(in, "changeit".toCharArray());
    }
    TrustManagerFactory tmf = TrustManagerFactory.getInstance("PKIX");
    tmf.init(ts);
    SSLContext ctx = SSLContext.getInstance("TLSv1.3");
    ctx.init(kmf.getKeyManagers(), tmf.getTrustManagers(), null);
    HttpsServer srv = HttpsServer.create(new java.net.InetSocketAddress(8443), 0);
    srv.setHttpsConfigurator(new HttpsConfigurator(ctx) {
      @Override public void configure(HttpsParameters p) {
        SSLParameters sp = ctx.getDefaultSSLParameters();
        sp.setNeedClientAuth(true);       // mandatory client cert
        sp.setProtocols(new String[]{"TLSv1.3"});
        sp.setApplicationProtocols(new String[]{"h2","http/1.1"});
        p.setSSLParameters(sp);
      }});
    srv.createContext("/", ex -> { ex.sendResponseHeaders(200, 0); ex.close(); });
    srv.start();
  }
}
```

### G.6 Client presenting a cert

Go client side:

```go
cert, _ := tls.LoadX509KeyPair("client.crt","client.key")
cfg := &tls.Config{MinVersion: tls.VersionTLS13,
    Certificates: []tls.Certificate{cert}, RootCAs: srvPool}
http.DefaultClient = &http.Client{Transport: &http.Transport{TLSClientConfig: cfg}}
```

Java client side via HttpClient:

```java
SSLContext ctx = SSLContext.getInstance("TLSv1.3");
ctx.init(kmf.getKeyManagers(), tmf.getTrustManagers(), null);
HttpClient client = HttpClient.newBuilder().sslContext(ctx).version(HttpClient.Version.HTTP_2).build();
```

---

## H. Certificate Validation

### H.1 Chain building (RFC 5280 §6)

Given a leaf cert L and a trust store T, build any path L → I1 → I2 → ... → R where R ∈ T, all signatures verify, NotBefore ≤ now ≤ NotAfter for every cert, name-constraints respected, basic constraints (CA:TRUE for non-leaves), path length not exceeded. Multiple paths can exist; verifiers should accept any one valid path.

Common chain-building bugs:

- Servers don't send intermediates → verifier can't build path. Always send full chain except root.
- Cross-signed intermediate confusion (Let's Encrypt R3 / R10 / R11 swap of 2024) — clients with stale chains fail. Modern OpenSSL uses AIA fetching to repair this; many embedded stacks don't.
- Expired intermediate that is still in some browser stores — the verifier sees expiry, fails. Solution: roll forward intermediate via cross-sign and ensure clients update.

### H.2 Hostname verification (RFC 9525)

RFC 9525 obsoletes RFC 2818. Rules:

1. CN (Common Name) is **ignored** for hostname verification. Only `subjectAltName.DNSName` counts.
2. Wildcards: a single `*` at the leftmost label only (`*.example.com`), matching exactly one label. `foo.bar.example.com` does NOT match `*.example.com`.
3. IP literals: must match `subjectAltName.IPAddress`, not DNSName.
4. Case insensitive comparison after Unicode-IDNA normalization to A-labels.

Almost every TLS stack got this right by 2026; the only common bug is custom HTTP clients written before 2018 that still consult CN. Audit them.

### H.3 EKU enforcement

`Extended Key Usage` is the cert's declared purpose. Servers must have `id-kp-serverAuth (1.3.6.1.5.5.7.3.1)`; clients in mTLS must have `id-kp-clientAuth (1.3.6.1.5.5.7.3.2)`. RFC 5280 says EKU constraints chain — an intermediate restricted to `serverAuth` cannot issue a leaf with `clientAuth`. WebPKI in particular enforces this. Internal CAs sometimes get this wrong by issuing intermediates with no EKU (meaning "any"), which is overly permissive but works.

### H.4 Revocation

In 2026:

- **CRLs (RFC 5280)**: still issued by every public CA, often dozens of MB. Browsers don't fetch them inline; instead CRL is mirrored into CRLite (Mozilla) or CRLSets (Chrome) as a compact bloom-filter delta.
- **OCSP** (RFC 6960): inline status check. Hard-fail is rare because a CA outage stops the world; soft-fail is the default, which is almost-no-security.
- **OCSP Stapling** (RFC 6066 §8): server periodically fetches its own OCSP response and staples it in `CertificateStatus` (TLS 1.2) or `status_request` extension on Certificate (TLS 1.3). Clients verify the stapled response signature and freshness.
- **Must-Staple** (RFC 7633): leaf cert declares `tls_feature` extension with `status_request`. Browsers then *hard-fail* if no staple. Strong but rare in 2026 because issuance is fiddly.
- **Short-lived certs**: the dominant approach for cloud-native — Let's Encrypt 90-day, ACME 6-day in 2026 pilot, SPIFFE SVIDs 1h. Revocation collapses into "wait for expiry".

### H.5 SPKI pinning

Pin the **SubjectPublicKeyInfo** SHA-256, not the cert. Reason: rotating a cert with the same key (e.g., extending validity) keeps the pin valid; rotating the key (e.g., compromise response) invalidates it. The pin is computed as:

```
pin = base64( SHA-256( DER-encoded SubjectPublicKeyInfo of leaf cert ) )
```

Standard HTTP Public Key Pinning (HPKP) has been deprecated; pin in application code or via on-device certificate transparency lookups. Always set a backup pin (next cert's key) to avoid a bricked client.

Go SPKI pin:

```go
func verifySPKIPin(state tls.ConnectionState, pinB64 string) error {
    spki := state.PeerCertificates[0].RawSubjectPublicKeyInfo
    sum := sha256.Sum256(spki)
    if base64.StdEncoding.EncodeToString(sum[:]) != pinB64 {
        return errors.New("SPKI pin mismatch")
    }
    return nil
}
// hook via tls.Config{ VerifyConnection: func(s tls.ConnectionState) error {
//     return verifySPKIPin(s, "1pX7DBPSE73...=")  } }
```

Java SPKI pin:

```java
static void verifyPin(SSLSession s, String pinB64) throws Exception {
    var leaf = (X509Certificate) s.getPeerCertificates()[0];
    byte[] spki = leaf.getPublicKey().getEncoded(); // X.509 SubjectPublicKeyInfo DER
    byte[] hash = MessageDigest.getInstance("SHA-256").digest(spki);
    if (!Base64.getEncoder().encodeToString(hash).equals(pinB64))
        throw new SSLPeerUnverifiedException("SPKI pin mismatch");
}
```

---

## I. Downgrade Protection

### I.1 TLS_FALLBACK_SCSV (RFC 7507)

Some clients used to "fall back" by reconnecting with a lower TLS version when an upgrade failed (transient middlebox glitch). POODLE (CVE-2014-3566) used exactly that bug — knock the connection until SSL3 was negotiated, then exploit CBC padding oracle. Mitigation: the client adds a *Signaling Cipher Suite Value* `TLS_FALLBACK_SCSV (0x5600)` to its ClientHello whenever it is reconnecting at a downgraded version. Servers that see SCSV in a sub-max ClientHello respond with `inappropriate_fallback` alert and the client aborts. In 2026 most clients (Chrome, Firefox) no longer downgrade-fallback at all, but the SCSV defense still gates older codebases.

### I.2 TLS 1.3 downgrade sentinel

TLS 1.3 ServerHello.server_random has a *fixed sentinel* in its last 8 bytes when the server selected a version lower than 1.3 despite supporting 1.3:

```
TLS 1.2 negotiated by 1.3-capable server: random[24..32] = 44 4F 57 4E 47 52 44 01  ("DOWNGRD\1")
TLS 1.1/1.0 negotiated by 1.3-capable server: random[24..32] = 44 4F 57 4E 47 52 44 00 ("DOWNGRD\0")
```

A 1.3-capable client that sees this sentinel in a 1.2 ServerHello knows the server **could** have done 1.3 and aborts — defeating active downgrade where an attacker fakes an old ClientHello.

### I.3 POODLE retrospective

POODLE worked because SSL 3.0 CBC padding had no integrity protection and oracles were trivial. The mitigation is now: support no SSLv3 anywhere. By 2026 every modern stack has compile-time-disabled SSL3; you only see it on industrial IoT devices that may be insecure for other reasons too.

---

## J. Performance

### J.1 RTT budget

| Scenario | Round trips |
|----------|-------------|
| TLS 1.2 full handshake | 2 RTT |
| TLS 1.2 abbreviated resume | 1 RTT |
| TLS 1.3 full handshake | 1 RTT |
| TLS 1.3 resume (PSK) | 1 RTT |
| TLS 1.3 + 0-RTT | 0 RTT (for early data) |
| QUIC + TLS 1.3 first connection | 1 RTT (combined transport + TLS) |
| QUIC + TLS 1.3 resume | 0 RTT |

The bigger latency win in 2026 is HTTP/3 over QUIC: TCP+TLS is two handshakes (1 RTT for TCP, 1 RTT for TLS 1.3 = 2 RTT total to first byte). QUIC merges them into 1 RTT.

### J.2 False Start (1.2 only)

TLS 1.2 False Start lets a client send application data after sending Finished, without waiting for the server Finished. Saves 1 RTT on full handshakes. Conditions: ECDHE+AEAD only, ALPN negotiated, server cert chain in a Chrome-allowlisted CA. Largely irrelevant in 2026 because everyone has moved to 1.3 (which is 1-RTT natively).

### J.3 Ticket reuse hazard

A buggy client that uses the same TLS 1.3 ticket twice ("zombie connection" after a crash, or a NAT rebinding race) is detectable to a server tracking ticket use; treat as a potential replay if 0-RTT was attached. The defense is server-side anti-replay (§B.3).

### J.4 OCSP stapling

The win: avoid a separate OCSP HTTPS round trip per connection (which was a 50–200 ms hit and a privacy leak because the OCSP responder learns which sites the user visits). Cost: server fetches a fresh OCSP every few hours and staples to the ServerHello flight.

NGINX:

```nginx
ssl_stapling on;
ssl_stapling_verify on;
ssl_trusted_certificate /etc/ssl/full-chain-with-root.pem;
resolver 1.1.1.1 9.9.9.9 valid=300s;
```

Don't enable stapling for a cert that does not include `Authority Information Access` with an OCSP URL — nginx will log "OCSP responder URL not found" and serve nothing.

### J.5 QUIC + TLS 1.3 (RFC 9001)

QUIC uses TLS 1.3 as its **handshake protocol** but does NOT use the TLS record layer — QUIC has its own packet protection. RFC 9001 specifies:

- TLS handshake messages travel inside QUIC CRYPTO frames, not TLS records.
- QUIC derives packet-protection keys directly from TLS 1.3 traffic secrets via `HKDF-Expand-Label`.
- 0-RTT in QUIC works exactly like TLS 1.3 0-RTT, with the same replay caveats.
- ALPN negotiation is identical to TLS over TCP.

The practical TLS-engineer takeaway: same X.509 certs, same key exchange, same cipher suites; you just deploy `h3` in your ALPN list and serve UDP/443. The Cloudflare and Google fleets are >90% QUIC for browser HTTPS by 2026.

### J.6 Hardware acceleration

- **AES-NI** (Intel from 2010, AMD from 2011): AES-GCM at 1.5 cycles/byte. Essentially free.
- **VAES + AVX-512** (Intel Ice Lake, AMD Zen 4): AES-GCM at ~0.4 cycles/byte for long streams.
- **ARMv8 crypto extensions** (mandatory since ARMv8.4, optional before): AES + SHA + PMULL. Without it ChaCha20-Poly1305 wins by 4-8×.
- **GPU**: niche, only matters for handful of MITM appliances.

Library support: OpenSSL/BoringSSL/RustCrypto/Go crypto/aes all auto-detect AES-NI at runtime. Java SunJSSE in JDK 21+ uses AES-NI via HotSpot intrinsics. BouncyCastle has its own optimized AES paths and detects ARMv8 crypto.

---

## K. Mobile / IoT

### K.1 Pinning with rotation

Mobile apps are special: you control both the client and server, and you cannot trust the device's trust store on a rooted phone or against state-level MITM. Pin SPKI to a small set of known keys (current + next + emergency-backup), shipped in code. Rotate by:

1. Three months before rotation, ship app version that trusts {current, next}.
2. Wait for ~95% of installed base to update (analytics).
3. Switch server cert to the new key.
4. Three months later, ship app version that trusts {next, emergency} — drops {current}.

The emergency-backup key lives offline in an HSM and is never used until disaster. Without it, a single key compromise + slow app store rollout = full denial of service for your fleet.

### K.2 Constrained-device TLS stacks

- **mbedTLS** (Arm-sponsored, MIT/Apache-2.0): ~50 KB code; TLS 1.2+1.3; widely used in Zephyr, ESP-IDF (now optional alongside ESP-TLS), and Mongoose OS.
- **wolfSSL** (GPL/commercial dual): smaller still (~30 KB); FIPS 140-3 validated module available; supports DTLS 1.3, EDHOC.
- **BearSSL** (single-author, BSD-2-Clause): constant-time everywhere; ~25 KB; client-only in most builds; no allocation in the hot path. Great fit for "audit it once and trust it" embedded uses.

The trade-off: mbedTLS has the broadest config flexibility and the easiest porting; wolfSSL is fastest and most certified; BearSSL is auditable and timing-attack-resistant.

### K.3 DTLS 1.3 (RFC 9147)

UDP-based DTLS 1.3 finally landed in 2022 and is reasonably deployed in CoAP-over-DTLS, WebRTC's media plane uses still on DTLS 1.2 + SRTP but moving), and SIP. Differences from TLS 1.3:

- Records carry an explicit sequence number for reorder handling.
- Records can be retransmitted at handshake time; the receiver dedupes by epoch + record_number.
- ACK message type added.
- Connection ID (CID) extension makes the connection survive NAT rebinding by carrying an opaque CID in the record header instead of relying on 5-tuple.

For very constrained devices that cannot afford even DTLS, the IETF has standardised **EDHOC** (RFC 9528) — a 3-message authenticated key exchange producing a shared secret for **OSCORE** (RFC 8613, object security for CoAP). EDHOC + OSCORE is ~100 bytes of overhead per session vs DTLS 1.3's ~2–3 KB. Use it on LoRaWAN, NB-IoT, and similar links.

### K.4 Certificate compression for low BW

RFC 8879 compression is critical for narrow-band IoT. A typical leaf+intermediate chain is 3-5 KB raw; zstd gets it to 1.2-1.6 KB. mbedTLS and wolfSSL both support it as of 2024. Pair with brotli/zstd RFC 8879 dictionaries seeded with common CA names for even more shrink in tightly-controlled fleets.

---

## L. Server Config Cookbook

These are short, focused, **2026-modern** server configurations. They assume you have valid certs from a public or internal CA already.

### L.1 NGINX

```nginx
# /etc/nginx/conf.d/tls.conf
ssl_protocols TLSv1.2 TLSv1.3;
ssl_prefer_server_ciphers off;                # 1.3 selects on its own; 1.2 client-pref OK for ChaCha
ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:
            ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:
            ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
ssl_ecdh_curve X25519MLKEM768:X25519:secp256r1:secp384r1;   # hybrid PQ first
ssl_session_tickets on;
ssl_session_timeout 1h;
ssl_session_ticket_key /etc/nginx/stek_current.key;
ssl_session_ticket_key /etc/nginx/stek_previous.key;        # decrypt-only
ssl_stapling on;
ssl_stapling_verify on;
ssl_trusted_certificate /etc/ssl/chain_with_root.pem;
resolver 1.1.1.1 9.9.9.9 valid=300s;
add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
add_header X-Content-Type-Options "nosniff" always;
# HTTP/3
listen 443 quic reuseport;
listen 443 ssl;
http2 on;
add_header Alt-Svc 'h3=":443"; ma=86400' always;
```

The two `ssl_session_ticket_key` lines implement the rotation pattern: the first is current (encrypt+decrypt), subsequent are decrypt-only.

### L.2 Envoy

```yaml
# Downstream (clients -> Envoy) with mTLS + SDS for dynamic certs
listeners:
- name: ingress
  address: { socket_address: { address: 0.0.0.0, port_value: 443 } }
  filter_chains:
  - transport_socket:
      name: envoy.transport_sockets.tls
      typed_config:
        "@type": type.googleapis.com/envoy.extensions.transport_sockets.tls.v3.DownstreamTlsContext
        common_tls_context:
          tls_params:
            tls_minimum_protocol_version: TLSv1_3
            tls_maximum_protocol_version: TLSv1_3
          tls_certificate_sds_secret_configs:
          - name: server_cert
            sds_config: { resource_api_version: V3, ads: {} }
          validation_context_sds_secret_config:
            name: client_ca_bundle
            sds_config: { resource_api_version: V3, ads: {} }
        require_client_certificate: true

# Upstream (Envoy -> backend) mTLS
clusters:
- name: backend
  transport_socket:
    name: envoy.transport_sockets.tls
    typed_config:
      "@type": type.googleapis.com/envoy.extensions.transport_sockets.tls.v3.UpstreamTlsContext
      sni: backend.internal
      common_tls_context:
        tls_params: { tls_minimum_protocol_version: TLSv1_3 }
        tls_certificate_sds_secret_configs:
        - name: envoy_client_cert
          sds_config: { resource_api_version: V3, ads: {} }
        validation_context:
          trusted_ca: { filename: /etc/ssl/backend-ca.pem }
          match_typed_subject_alt_names:
          - san_type: URI
            matcher: { exact: "spiffe://corp.example/backend" }
```

SDS pushes certs at runtime via the xDS control plane (Istio Citadel, SPIRE, or your own) so cert rotation never restarts Envoy. This is the bedrock of zero-trust service mesh.

### L.3 HAProxy

```haproxy
global
    ssl-default-bind-options ssl-min-ver TLSv1.2 ssl-max-ver TLSv1.3
    ssl-default-bind-ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:\
                              ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305
    ssl-default-bind-ciphersuites TLS_AES_128_GCM_SHA256:TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256
    ssl-default-bind-curves X25519MLKEM768:X25519:P-256
    ssl-default-server-options no-sslv3 no-tlsv10 no-tlsv11 ssl-min-ver TLSv1.2
    tune.ssl.default-dh-param 2048

frontend https_front
    # HAProxy 2.8+: enable the built-in OCSP auto-updater per crt-store / bind.
    # "ocsp-update on" is a real HAProxy keyword; the updater runs inside HAProxy
    # itself — no external program block needed.
    bind :443 ssl crt /etc/haproxy/certs/ alpn h2,http/1.1 ocsp-update on
    bind quic4@:443 ssl crt /etc/haproxy/certs/ alpn h3 ocsp-update on
    http-response set-header Strict-Transport-Security "max-age=31536000; includeSubDomains"
```

HAProxy ≥ 2.8 ships a built-in OCSP auto-updater enabled via the `ocsp-update on` keyword on `bind`/crt-store entries — no external `halog` command exists (`halog` is the log-analysis tool, not an OCSP refresher). For HAProxy < 2.8 the legacy pattern is a cron job that calls `openssl ocsp ...` to produce a DER response and pushes it through the admin socket:

```bash
# Legacy pre-2.8 pattern (cron, every few hours per cert):
openssl ocsp -issuer chain.pem -cert leaf.pem \
    -url "$(openssl x509 -in leaf.pem -noout -ocsp_uri)" \
    -respout /tmp/leaf.ocsp.der
echo "set ssl ocsp-response $(base64 -w0 /tmp/leaf.ocsp.der)" \
    | socat - UNIX-CONNECT:/run/haproxy/admin.sock
```

### L.4 Apache mod_ssl

```apache
<VirtualHost *:443>
  SSLEngine on
  SSLProtocol all -SSLv2 -SSLv3 -TLSv1 -TLSv1.1
  SSLCipherSuite TLSv1.3 TLS_AES_128_GCM_SHA256:TLS_CHACHA20_POLY1305_SHA256:TLS_AES_256_GCM_SHA384
  SSLCipherSuite ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:\
                 ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305
  SSLHonorCipherOrder off
  SSLOpenSSLConfCmd Groups X25519MLKEM768:X25519:P-256
  SSLUseStapling on
  SSLStaplingCache "shmcb:/run/apache2/stapling_cache(512000)"
  Header always set Strict-Transport-Security "max-age=63072000; includeSubDomains; preload"
  SSLCertificateFile      /etc/ssl/server.crt
  SSLCertificateKeyFile   /etc/ssl/server.key
  SSLCertificateChainFile /etc/ssl/chain.pem
</VirtualHost>
```

### L.5 Caddy

```caddy
example.com {
    tls {
        protocols tls1.3 tls1.3
        curves x25519mlkem768 x25519 p256
    }
    reverse_proxy localhost:8080
}
```

That's the entire config. Caddy auto-provisions Let's Encrypt or ZeroSSL certs, rotates them, staples OCSP, supports HTTP/3, and emits HSTS. The shortest correct TLS config of any mainstream server.

### L.6 Cloud LB one-liners

**AWS ALB / NLB** — choose a TLS-1.3-capable security policy such as `ELBSecurityPolicy-TLS13-1-3-2021-06` (TLS 1.3-only, FS-only) or `ELBSecurityPolicy-TLS13-1-2-2021-06` (TLS 1.2+1.3, FS-only, AEAD). **Always check the [current AWS ELB security policies doc](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/describe-ssl-policies.html) for the newest recommended policy** — AWS adds new policies periodically and any PQ-hybrid policy name should be verified against live AWS docs before pinning it in IaC. Set ALPN policy `HTTP2Optional`. SNI-multi-cert: attach multiple certs to one listener and ALB does SNI selection. ACM auto-rotates managed certs (~13 months for public certs, free).

**GCP Cloud Load Balancing** — `ssl-policies` resource sets `MODERN` profile or `RESTRICTED` (1.2+1.3, FS only). 2026: PQ-hybrid available via `--enable-quic` + `--ssl-policy=tls-1-3-pqh-2025`. Google-managed certs auto-rotate; otherwise wire to Certificate Manager (free) + Cloud DNS.

**Azure App Gateway / Front Door** — TLS policy `AppGwSslPolicy20220101S` is TLS 1.2+1.3, AES-GCM only. Front Door Premium adds bot rules + WAF; both terminate TLS and forward over private link. Key Vault-managed certs auto-renew.

### L.7 Cloudflare Authenticated Origin Pulls (AOP)

AOP makes Cloudflare's edge present a client cert to your origin so the origin can refuse anyone else. Two flavours:

1. **Global AOP**: Cloudflare presents a single CF-issued cert; origin trusts the public CF AOP CA. Easy but doesn't prove "this is *your* zone's traffic" — any CF tenant could in theory hit your origin if they knew its IP and SNI.
2. **Per-hostname AOP** (recommended): you upload your own client cert pair; CF presents *that* on outbound origin connections; origin trusts only your CA. Bind per zone.

Combine with a strict origin allowlist of Cloudflare's published IPv4/6 ranges; this gives you a clean "origin reachable only via CF" property.

---

## M. Debugging

### M.1 openssl s_client cookbook

```bash
# Basic 1.3 inspection
openssl s_client -connect example.com:443 -servername example.com -tls1_3 -alpn h2,http/1.1 \
  -keylogfile /tmp/keylog.txt -showcerts -msg -tlsextdebug </dev/null

# Force a single cipher suite (1.2 syntax)
openssl s_client -connect example.com:443 -tls1_2 -cipher ECDHE-RSA-CHACHA20-POLY1305

# Inspect a chain
openssl s_client -connect example.com:443 -servername example.com -showcerts </dev/null \
  | awk '/BEGIN CERT/,/END CERT/'

# OCSP stapled response
openssl s_client -connect example.com:443 -status </dev/null 2>&1 | sed -n '/OCSP response/,/-----/p'

# Test mTLS by presenting a client cert
openssl s_client -connect api.internal:443 -cert client.crt -key client.key \
  -CAfile /etc/ssl/internal-ca.pem -verify_return_error

# Check supported groups by trying each
for g in x25519 X25519MLKEM768 P-256 P-384; do
  echo "=== $g"; openssl s_client -connect example.com:443 -groups $g -tls1_3 </dev/null 2>&1 \
    | grep -E 'Server Temp Key|Cipher'
done
```

### M.2 SSLKEYLOGFILE

The single most useful TLS debugging tool. Every modern client honours the `SSLKEYLOGFILE` environment variable; pointing it at a file causes the client to write per-connection master secrets in NSS Key Log Format. Wireshark imports the file and decrypts in place.

- **Chrome / Chromium / Edge**: launch with `SSLKEYLOGFILE=/tmp/keylog.txt`.
- **Firefox**: same env var.
- **curl** (built with OpenSSL ≥ 3.0): same env var.
- **Go (1.8+)**: set `tls.Config.KeyLogWriter = file`. See §N.11.
- **Java (17+)**: `-Djavax.net.ssl.keyLogFile=/tmp/keylog.txt`. JDK 21 added this; earlier need a custom Provider or an agent.

```
# Wireshark decryption setup:
Edit -> Preferences -> Protocols -> TLS -> (Pre)-Master-Secret log filename = /tmp/keylog.txt
```

### M.3 Common alert diagnoses

| Alert observed | Most likely cause | Fix |
|----------------|------------------|-----|
| handshake_failure (40) | Cipher/version intersection empty | Align `ssl_ciphers`/`minVersion`; check FIPS mode |
| certificate_unknown (46) | Verifier could not validate but no specific reason | Usually wrong hostname; check SAN |
| bad_certificate (42) | Cert parse failure | Wrong DER/PEM concat; intermediate corrupted |
| unknown_ca (48) | Client trust store missing the issuing CA | Add CA bundle to trust store, or fix server chain |
| decrypt_error (51) | Finished MAC fail | Clock skew (PSK), wrong PSK, MITM; check NTP |
| protocol_version (70) | 1.3 client sees pre-1.3 ServerHello with no `supported_versions` | Server probably misconfigured to 1.0 only |
| certificate_required (116) | Server demanded mTLS, client sent empty | Configure client cert; check `ClientAuth` setting |
| inappropriate_fallback (86) | Client downgrade with TLS_FALLBACK_SCSV | Stop downgrading; fix middlebox |

When a TLS handshake "just hangs", capture with `tcpdump -i any -w /tmp/tls.pcap port 443` and open in Wireshark. Almost always you'll see one side waiting on a record that never came — typically because the server sent a 16-KB record but the client's buffer ate only 14 KB (MTU mismatch + IPv6 PMTUD black hole).

---

## N. Application Code (Go + Java)

### N.1 Go: TLS 1.3 server with mTLS, ALPN, cert hot-reload

```go
package main
import (
    "crypto/tls"; "log"; "net/http"; "sync/atomic"; "time"
)
type CertHolder struct{ v atomic.Pointer[tls.Certificate] }
func (h *CertHolder) Set(c *tls.Certificate) { h.v.Store(c) }
func (h *CertHolder) Get(_ *tls.ClientHelloInfo) (*tls.Certificate, error) {
    return h.v.Load(), nil
}
func main() {
    holder := &CertHolder{}
    reload := func() {
        c, err := tls.LoadX509KeyPair("/etc/tls/server.crt", "/etc/tls/server.key")
        if err == nil { holder.Set(&c); log.Println("cert reloaded") } else { log.Println(err) }
    }
    reload()
    go func() { for { time.Sleep(1 * time.Hour); reload() } }()
    cfg := &tls.Config{
        MinVersion:     tls.VersionTLS13,
        GetCertificate: holder.Get,
        ClientAuth:     tls.VerifyClientCertIfGiven,
        NextProtos:     []string{"h2", "http/1.1"},
        CurvePreferences: []tls.CurveID{tls.X25519MLKEM768, tls.X25519, tls.CurveP256},
    }
    srv := &http.Server{Addr: ":8443", TLSConfig: cfg, ReadHeaderTimeout: 5 * time.Second}
    log.Fatal(srv.ListenAndServeTLS("", ""))
}
```

`GetCertificate` is invoked per-handshake, so hot-reload requires no server restart. The `tls.X25519MLKEM768` constant landed in Go 1.24.

### N.2 Go: TLS client with custom RootCAs, hostname verify, OCSP staple verify

```go
package main
import (
    "crypto/tls"
    "crypto/x509"
    "encoding/asn1"
    "fmt"
    "net/http"
    "os"
    "time"

    "golang.org/x/crypto/ocsp"
)

// id-kp-OCSPSigning, RFC 6960 §4.2.2.2
var oidExtKeyUsageOCSPSigning = asn1.ObjectIdentifier{1, 3, 6, 1, 5, 5, 7, 3, 9}

// findIssuer locates the issuer of leaf inside the presented chain.
// Some servers send only the leaf, so we tolerate length 1 (and fail clearly).
func findIssuer(chain []*x509.Certificate) (*x509.Certificate, error) {
    if len(chain) == 0 {
        return nil, fmt.Errorf("empty peer certificate chain")
    }
    if len(chain) == 1 {
        return nil, fmt.Errorf("peer sent only the leaf; cannot validate OCSP without issuer")
    }
    leaf := chain[0]
    for _, c := range chain[1:] {
        if c.Subject.String() == leaf.Issuer.String() {
            return c, nil
        }
    }
    // Fall back to the last cert in the chain (typical case: leaf, intermediate).
    return chain[len(chain)-1], nil
}

func hasOCSPSigningEKU(c *x509.Certificate) bool {
    for _, oid := range c.UnknownExtKeyUsage {
        if oid.Equal(oidExtKeyUsageOCSPSigning) {
            return true
        }
    }
    return false
}

func verifyStapledOCSP(s tls.ConnectionState) error {
    if len(s.OCSPResponse) == 0 {
        return fmt.Errorf("no OCSP staple")
    }
    issuer, err := findIssuer(s.PeerCertificates)
    if err != nil {
        return err
    }
    // ocsp.ParseResponse verifies the response signature when:
    //   - issuer is non-nil AND the response was signed directly by the issuer, OR
    //   - the response embeds a delegated responder cert with EKU id-kp-OCSPSigning,
    //     in which case ParseResponse validates the responder cert was signed by issuer.
    resp, err := ocsp.ParseResponse(s.OCSPResponse, issuer)
    if err != nil {
        return fmt.Errorf("parse OCSP: %w", err)
    }
    if resp.Status != ocsp.Good {
        return fmt.Errorf("OCSP status not Good: %v", resp.Status)
    }
    // Freshness window (RFC 6960 §3.2): ThisUpdate <= now <= NextUpdate with skew.
    const skew = 5 * time.Minute
    now := time.Now()
    if resp.ThisUpdate.IsZero() || now.Add(skew).Before(resp.ThisUpdate) {
        return fmt.Errorf("OCSP response not yet valid (ThisUpdate=%s)", resp.ThisUpdate)
    }
    if resp.NextUpdate.IsZero() {
        return fmt.Errorf("OCSP response has no NextUpdate; reject as stale")
    }
    if now.After(resp.NextUpdate.Add(skew)) {
        return fmt.Errorf("OCSP response stale (NextUpdate=%s)", resp.NextUpdate)
    }
    // If a delegated responder cert was embedded, sanity-check the EKU.
    if resp.Certificate != nil && !hasOCSPSigningEKU(resp.Certificate) {
        return fmt.Errorf("delegated OCSP responder missing id-kp-OCSPSigning EKU")
    }
    return nil
}

func main() {
    pool := x509.NewCertPool()
    pem, _ := os.ReadFile("/etc/ssl/internal-root.pem")
    pool.AppendCertsFromPEM(pem)
    cfg := &tls.Config{
        MinVersion:       tls.VersionTLS13,
        RootCAs:          pool,
        ServerName:       "api.internal.corp", // SNI + hostname verify target
        VerifyConnection: verifyStapledOCSP,
    }
    c := &http.Client{Transport: &http.Transport{TLSClientConfig: cfg}}
    r, _ := c.Get("https://api.internal.corp/health")
    fmt.Println(r.Status)
}
```

### N.3 Go: QUIC + TLS 1.3 with quic-go

```go
package main
import (
    "context"; "crypto/tls"; "io"; "log"
    "github.com/quic-go/quic-go/http3"
)
func main() {
    cfg := &tls.Config{
        MinVersion: tls.VersionTLS13,
        NextProtos: []string{"h3"},
    }
    cert, _ := tls.LoadX509KeyPair("server.crt", "server.key")
    cfg.Certificates = []tls.Certificate{cert}
    srv := &http3.Server{Addr: ":443", TLSConfig: cfg, Handler: http.DefaultServeMux}
    go log.Fatal(srv.ListenAndServe())
    // Client side
    rt := &http3.RoundTripper{TLSClientConfig: &tls.Config{MinVersion: tls.VersionTLS13}}
    c := &http.Client{Transport: rt}
    r, _ := c.Get("https://example.com/")
    io.Copy(io.Discard, r.Body)
    _ = context.Background()
}
```

### N.4 Java: SSLContext (TLSv1.3) server with SNI, ALPN, KeyStore/TrustStore

```java
import javax.net.ssl.*; import java.io.*; import java.security.KeyStore;
public class TlsServer {
  public static void main(String[] a) throws Exception {
    KeyStore ks = KeyStore.getInstance("PKCS12");
    try (var in = new FileInputStream("server.p12")) { ks.load(in, "pw".toCharArray()); }
    KeyManagerFactory kmf = KeyManagerFactory.getInstance("PKIX");
    kmf.init(ks, "pw".toCharArray());
    SSLContext ctx = SSLContext.getInstance("TLSv1.3");
    ctx.init(kmf.getKeyManagers(), null, null);
    SSLServerSocketFactory ssf = ctx.getServerSocketFactory();
    try (SSLServerSocket ss = (SSLServerSocket) ssf.createServerSocket(8443)) {
      SSLParameters sp = ctx.getDefaultSSLParameters();
      sp.setProtocols(new String[]{"TLSv1.3"});
      sp.setApplicationProtocols(new String[]{"h2", "http/1.1"});
      sp.setUseCipherSuitesOrder(true);
      ss.setSSLParameters(sp);
      while (true) {
        var s = (SSLSocket) ss.accept();
        new Thread(() -> { try (s) {
          s.startHandshake();
          var sess = s.getSession();
          System.out.println("ALPN=" + s.getApplicationProtocol()
                          + " SNI=" + ((ExtendedSSLSession) sess).getRequestedServerNames());
          s.getOutputStream().write("HTTP/1.1 200 OK\r\n\r\nhi".getBytes());
        } catch (Exception e) { e.printStackTrace(); }}).start();
      }
    }
  }
}
```

### N.5 Java: SSLContext client with hostname verify, custom Trust+KeyManager

```java
import javax.net.ssl.*; import java.io.*; import java.net.*; import java.security.KeyStore;
public class TlsClient {
  public static void main(String[] a) throws Exception {
    KeyStore ts = KeyStore.getInstance("PKCS12");
    try (var in = new FileInputStream("internal-roots.p12")) { ts.load(in, "pw".toCharArray()); }
    TrustManagerFactory tmf = TrustManagerFactory.getInstance("PKIX");
    tmf.init(ts);
    SSLContext ctx = SSLContext.getInstance("TLSv1.3");
    ctx.init(null, tmf.getTrustManagers(), null);
    SSLSocketFactory sf = ctx.getSocketFactory();
    try (SSLSocket s = (SSLSocket) sf.createSocket("api.internal.corp", 443)) {
      SSLParameters p = s.getSSLParameters();
      p.setEndpointIdentificationAlgorithm("HTTPS");   // turns ON RFC 9525 hostname verify
      p.setProtocols(new String[]{"TLSv1.3"});
      p.setApplicationProtocols(new String[]{"h2"});
      s.setSSLParameters(p);
      s.startHandshake();
      System.out.println("negotiated " + s.getSession().getProtocol() + "/"
                         + s.getSession().getCipherSuite() + " alpn=" + s.getApplicationProtocol());
    }
  }
}
```

`setEndpointIdentificationAlgorithm("HTTPS")` is the single line you must not forget; without it Java will validate the chain but **skip** hostname verification, accepting any valid cert for any name.

### N.6 Java: mTLS — needClientAuth / wantClientAuth

```java
SSLParameters sp = ctx.getDefaultSSLParameters();
sp.setNeedClientAuth(true);    // mandatory; abort if no client cert
// sp.setWantClientAuth(true); // optional; proceed even without client cert
ss.setSSLParameters(sp);
// Once a connection is up:
sslSocket.getSession().getPeerCertificates(); // throws SSLPeerUnverifiedException if no peer cert
```

### N.7 Java: HttpClient with TLS 1.3

```java
import java.net.http.*; import java.net.URI; import javax.net.ssl.*;
SSLContext ctx = SSLContext.getInstance("TLSv1.3");
ctx.init(null, tmf.getTrustManagers(), null);
HttpClient client = HttpClient.newBuilder()
        .sslContext(ctx)
        .sslParameters(new SSLParameters() {{ setProtocols(new String[]{"TLSv1.3"});
                                              setEndpointIdentificationAlgorithm("HTTPS"); }})
        .version(HttpClient.Version.HTTP_2)
        .build();
HttpResponse<String> r = client.send(
        HttpRequest.newBuilder(URI.create("https://example.com/")).build(),
        HttpResponse.BodyHandlers.ofString());
System.out.println(r.statusCode());
```

### N.8 Go: SPKI cert pinning

```go
// expectedPin = base64(sha256(leaf.RawSubjectPublicKeyInfo))
func pinningVerify(expectedPin string) func(tls.ConnectionState) error {
    return func(s tls.ConnectionState) error {
        for _, c := range s.PeerCertificates {
            sum := sha256.Sum256(c.RawSubjectPublicKeyInfo)
            if base64.StdEncoding.EncodeToString(sum[:]) == expectedPin { return nil }
        }
        return errors.New("no matching SPKI pin")
    }
}
// usage:
cfg := &tls.Config{MinVersion: tls.VersionTLS13,
    VerifyConnection: pinningVerify("1pX7DBPSE73DM..."),
    InsecureSkipVerify: false} // still validate chain THEN pin
```

### N.9 Java: SPKI cert pinning

**Security defect to avoid.** The 2-arg `X509TrustManager.checkServerTrusted(chain, authType)` overload performs *no* hostname verification — it lacks the `Socket`/`SSLEngine` context that triggers endpoint identification. A wrapping TrustManager that delegates to the 2-arg overload (a very common cut-and-paste mistake) silently turns off hostname verification across the whole client. The correct pattern is to extend `X509ExtendedTrustManager`, type the delegate as `X509ExtendedTrustManager`, override **all four** check overloads, and forward each to the matching 4-arg extended-TM call so endpoint identification runs.

```java
import javax.net.ssl.*;
import java.net.Socket;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.util.Arrays;
import java.util.Base64;

public final class SpkiPinning {

  public static SSLContext withPinning(String pinB64) throws Exception {
      TrustManagerFactory tmf = TrustManagerFactory.getInstance("PKIX");
      tmf.init((KeyStore) null);                            // platform default trust store
      X509ExtendedTrustManager delegate = (X509ExtendedTrustManager) Arrays.stream(tmf.getTrustManagers())
              .filter(t -> t instanceof X509ExtendedTrustManager)
              .findFirst()
              .orElseThrow(() -> new IllegalStateException("no X509ExtendedTrustManager available"));

      X509ExtendedTrustManager pinTm = new X509ExtendedTrustManager() {
          @Override
          public void checkServerTrusted(X509Certificate[] chain, String authType, Socket socket)
                  throws CertificateException {
              // 4-arg overload: runs PKIX validation AND endpoint identification when
              // SSLParameters.setEndpointIdentificationAlgorithm("HTTPS") is set on the socket.
              delegate.checkServerTrusted(chain, authType, socket);
              checkPin(chain);
          }
          @Override
          public void checkServerTrusted(X509Certificate[] chain, String authType, SSLEngine engine)
                  throws CertificateException {
              // 4-arg overload: same as above but for the SSLEngine path used by java.net.http and Netty.
              delegate.checkServerTrusted(chain, authType, engine);
              checkPin(chain);
          }
          @Override
          public void checkServerTrusted(X509Certificate[] chain, String authType)
                  throws CertificateException {
              // Legacy 2-arg overload — performs NO hostname verification on its own.
              // Reject calls here so a misconfigured caller does not bypass endpoint identification.
              throw new CertificateException(
                  "SpkiPinning requires the 4-arg checkServerTrusted overload "
                + "(HttpsURLConnection / java.net.http use it automatically)");
          }
          @Override
          public void checkClientTrusted(X509Certificate[] chain, String authType, Socket socket)
                  throws CertificateException {
              delegate.checkClientTrusted(chain, authType, socket);
          }
          @Override
          public void checkClientTrusted(X509Certificate[] chain, String authType, SSLEngine engine)
                  throws CertificateException {
              delegate.checkClientTrusted(chain, authType, engine);
          }
          @Override
          public void checkClientTrusted(X509Certificate[] chain, String authType)
                  throws CertificateException {
              delegate.checkClientTrusted(chain, authType);
          }
          @Override
          public X509Certificate[] getAcceptedIssuers() {
              return delegate.getAcceptedIssuers();
          }
          private void checkPin(X509Certificate[] chain) throws CertificateException {
              try {
                  byte[] hash = MessageDigest.getInstance("SHA-256")
                          .digest(chain[0].getPublicKey().getEncoded());
                  if (!Base64.getEncoder().encodeToString(hash).equals(pinB64)) {
                      throw new CertificateException("SPKI pin mismatch");
                  }
              } catch (NoSuchAlgorithmException e) {
                  throw new CertificateException(e);
              }
          }
      };

      SSLContext ctx = SSLContext.getInstance("TLSv1.3");
      ctx.init(null, new TrustManager[]{ pinTm }, null);
      return ctx;
  }

  // Caller must also enable RFC 9525 / RFC 2818 hostname verification on the
  // SSLSocket or SSLEngine before handshake:
  //
  //   SSLSocket s = (SSLSocket) ctx.getSocketFactory().createSocket(host, port);
  //   SSLParameters sp = s.getSSLParameters();
  //   sp.setEndpointIdentificationAlgorithm("HTTPS");
  //   s.setSSLParameters(sp);
  //   s.startHandshake();
  //
  // For java.net.http.HttpClient pass an SSLParameters with the same setting
  // via HttpClient.newBuilder().sslParameters(sp).
}
```

### N.10 Rotating STEKs (Go + Java)

Go: `(*tls.Config).SetSessionTicketKeys(keys [][32]byte)` is the only stdlib STEK knob (available since Go 1.5). Slice ordering: index 0 is the **encryption** key (new tickets are sealed with it); subsequent entries are still-accepted **decryption** keys for resumption of previously issued tickets. There is no `SessionTicketKeys()` getter — you must keep your own copy of the current key list. Maintain the list in a small manager struct outside `tls.Config`:

```go
import (
    "crypto/rand"
    "crypto/tls"
    "sync"
    "time"
)

// stekMgr owns the current list of session ticket keys and pushes
// the list into a *tls.Config whenever it rotates.
type stekMgr struct {
    mu   sync.Mutex
    cfg  *tls.Config
    keys [][32]byte // index 0 = encryption key; 1..N = decryption-only
}

// rotate generates a fresh 32-byte STEK, prepends it as the new
// encryption key, retains up to 3 older keys for resumption acceptance,
// and re-installs the list into the *tls.Config.
func (m *stekMgr) rotate() error {
    var k [32]byte
    if _, err := rand.Read(k[:]); err != nil {
        return err
    }
    m.mu.Lock()
    defer m.mu.Unlock()
    next := append([][32]byte{k}, m.keys...)
    if len(next) > 4 { // keep current + up to 3 older
        next = next[:4]
    }
    m.keys = next
    m.cfg.SetSessionTicketKeys(next) // real method on *tls.Config since Go 1.5
    return nil
}

// Schedule (e.g. every 10 minutes; pick to fit your ticket lifetime):
//   go func() {
//       t := time.NewTicker(10 * time.Minute)
//       defer t.Stop()
//       for range t.C { _ = mgr.rotate() }
//   }()
```

Bootstrap by calling `mgr.rotate()` once before the listener accepts connections so the *tls.Config* has an initial STEK installed.

Java: SunJSSE exposes STEK rotation via system properties + `SSLSessionContext`:

```java
// Force per-process STEK derivation seed (production: load from KMS each rotation)
System.setProperty("jdk.tls.server.sessionTicketTimeout", "3600");   // ticket lifetime
SSLSessionContext sctx = sslCtx.getServerSessionContext();
sctx.setSessionTimeout(3600);
sctx.setSessionCacheSize(20000);
// Hot rotation requires loading a new SSLContext and atomically swapping references.
// Pattern: AtomicReference<SSLContext> current; hourly rebuild from rotated STEK material.
```

The Java story is less ergonomic — SunJSSE does not expose direct STEK byte arrays; you rotate by rebuilding `SSLContext` with new credentials. Netty's `OpenSslSessionTicketKey` exposes raw STEK bytes if you use Netty + BoringSSL.

### N.11 SSLKEYLOGFILE (Go + Java)

Go:

```go
f, _ := os.OpenFile("/tmp/keylog.txt", os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0600)
cfg := &tls.Config{MinVersion: tls.VersionTLS13, KeyLogWriter: f}
// Wireshark: point TLS pref "(Pre)-Master-Secret log filename" at /tmp/keylog.txt
```

Java 21+:

```bash
java -Djavax.net.ssl.keyLogFile=/tmp/keylog.txt -Djdk.tls.keyLogFile=/tmp/keylog.txt App
```

Or programmatically pre-21 via the `SSLContextSpi` + reflection workaround — most teams just upgrade to 21+.

---

## O. Anti-patterns

### O.1 TLS 1.0 / 1.1

Both are formally deprecated (RFC 8996, March 2021). Their MAC-then-encrypt CBC construction is fundamentally broken. PCI DSS 4.0 (effective March 2024) bans 1.0/1.1 outright for cardholder traffic. NIST 800-52r2 same. There is no scenario in 2026 where 1.0 or 1.1 is acceptable for new builds; if a partner demands it, treat the integration as an isolated security incident in waiting.

### O.2 Static RSA KEX

Every `TLS_RSA_*` cipher suite (no `_ECDHE_` / `_DHE_`) has zero forward secrecy. Recorded sessions become decryptable the moment the long-term RSA key leaks — and once a CRQC exists, *all* recorded sessions become decryptable. Remove from all cipher lists today.

### O.3 InsecureSkipVerify / TrustAll

The most common production breach root cause for "rolling your own TLS client". Symptoms:

- Go: `tls.Config{InsecureSkipVerify: true}`.
- Java: a `X509TrustManager` whose `checkServerTrusted` returns silently. Often a "trust all" copied from StackOverflow during dev.
- Python: `ssl._create_unverified_context()` or `verify=False`.

The fix: always pin a CA bundle, even for self-signed dev certs. Generate a dev CA at project bootstrap, add to the project's trust store, and never disable verification. CI should fail the build if `InsecureSkipVerify` appears in non-test code.

### O.4 Self-signed certs in prod

Acceptable for service-to-service inside a tight network if you also distribute the cert as a trust anchor — but then it's effectively a private CA of one. Better: run a real internal CA (Vault, Smallstep, AWS PCA, Google CAS, Azure DCE) that issues short-lived leaf certs. Operational cost is one engineer-week of setup and ~$30/mo of infrastructure.

### O.5 Long-lived tickets

Tickets with `lifetime > 24h` extend the FS exposure window and the replay surface. RFC 9325 says ≤ 24h; in 2026 most CDNs use 1h. Cap at 1h server-side; clients can resume within that window, beyond that they full-handshake.

### O.6 Cross-environment key reuse

Same TLS private key in dev/staging/prod. A leaked dev key + DNS misdirection lets attackers impersonate prod. Always rotate keys per environment. Same for STEKs, client certs, OCSP signing keys.

### O.7 Hostname verification disabled in mTLS

A subtle one: when you do mTLS to an internal IP-addressed backend, it's tempting to skip hostname verification because "we trust the CA". Don't — the CA may have been compromised or mis-issued. Always require `setEndpointIdentificationAlgorithm("HTTPS")` (or `tls.Config.ServerName`) match.

### O.8 Trusting Public WebPKI for client certs

Public CAs in your trust store as **client** CAs means anyone with a DV cert for any domain authenticates as a client. Use a separate, private trust store for client cert verification.

### O.9 OCSP soft-fail without monitoring

If your client soft-fails on OCSP errors (the default) and your OCSP responder is down for a week, you'd never know. Monitor staple freshness in CI; alert if OCSP responder is unreachable from your fleet for > 1 h.

---

## P. Migration Playbook

### P.1 TLS 1.2 → 1.3 cutover

Goal: every internal and external endpoint negotiates TLS 1.3 by default; TLS 1.2 only as a safety net for legacy clients you cannot upgrade.

**Phase 1 — Inventory (2-4 weeks).** Run an SSLyze or testssl.sh scan across all public IPs and internal endpoints. Catalog by:
- Negotiated version range (`-v 1.0|1.1|1.2|1.3`).
- Cipher suite list.
- Cert algorithm (RSA-2048, RSA-4096, ECDSA-P256, hybrid).
- mTLS yes/no.
- ALPN list.
- HSTS / OCSP staple presence.

**Phase 2 — Server upgrades (4-8 weeks).** Bring every server to a stack that supports 1.3: OpenSSL ≥ 3.0 (or BoringSSL), nginx ≥ 1.21, HAProxy ≥ 2.4, Apache ≥ 2.4.36 with OpenSSL ≥ 1.1.1. Java ≥ 11 (17+ preferred). Go ≥ 1.12. .NET ≥ 6. Most stack upgrades are now backward-compatible; the hard ones are middleboxes (legacy F5 BIG-IP, ASA, embedded device LBs).

**Phase 3 — Negotiation policy (2-4 weeks).** Set `minVersion = TLS 1.2` and `maxVersion = TLS 1.3`. Roll out gradually with feature flag per service. Monitor client-version metric (1.3% / 1.2% / lower%) and downgrade ratios.

**Phase 4 — Drop 1.2 default (4 weeks).** For services with ≥ 99% 1.3 adoption, set `minVersion = TLS 1.3`. Document any service still pinned at 1.2-min and the partner driving it.

**Phase 5 — Cleanup (forever).** Quarterly review of 1.2-pinned services with an aim to retire each.

### P.2 ECDHE-only

While in Phase 3 of the above, scrub cipher lists. Allowed only:
```
TLS 1.3: TLS_AES_128_GCM_SHA256, TLS_AES_256_GCM_SHA384, TLS_CHACHA20_POLY1305_SHA256
TLS 1.2: ECDHE-ECDSA-* / ECDHE-RSA-* with GCM or ChaCha20-Poly1305 only
```

Forbid: DHE-ffdhe (slower, OpenSSL has shipped buggy ffdhe params before), RSA-KEX (no FS), CBC modes, anonymous, NULL.

### P.3 Hybrid PQ TLS rollout (X25519MLKEM768)

By May 2026 the curve is widely deployable. Plan:

1. **Server side, opt-in (months 0-3).** Enable `X25519MLKEM768` group on a fraction of edge servers behind an A/B flag. Monitor handshake-failure rate vs control (target < 0.05% delta). Watch for KEX-frame fragmentation regressions (MTU < ~1.4 KB drops). Confirm middleboxes don't reject the larger ClientHello.
2. **Server side, default (months 3-6).** Promote `X25519MLKEM768` to first preference, with `X25519` as immediate fallback.
3. **Client side, default (months 6-12).** Bake hybrid into all internal HTTP clients. Go: append `tls.X25519MLKEM768` to `CurvePreferences` (Go 1.24+, stdlib). Java: **stock SunJSSE does NOT yet support hybrid PQ groups as of May 2026** — use the BouncyCastle TLS provider (BCJSSE) which exposes hybrid groups including `X25519MLKEM768`. SunJSSE hybrid-group support is expected post-JDK 24; until then `-Djdk.tls.namedGroups=x25519mlkem768,...` is a no-op on stock JDK. Mobile apps: ship in next release, A/B flagged.
4. **Cert chain PQ (2027-2028).** Once CAs broadly issue ML-DSA-65 leaf+intermediate hybrid certs, switch certificate-chain signature algorithms. Note that handshake gets ~5-8 KB larger per direction; certificate compression (RFC 8879) becomes essential.

### P.4 Concrete timeline for Go + Java services

| Step | Go | Java |
|------|----|------|
| TLS 1.3-only flag | Set `MinVersion: tls.VersionTLS13` in `tls.Config` | `sslContext.getDefaultSSLParameters().setProtocols(new String[]{"TLSv1.3"})` |
| Add hybrid PQ group | Append `tls.X25519MLKEM768` to `CurvePreferences` (Go 1.24+, stdlib) | Use BouncyCastle TLS provider via BCJSSE (stock SunJSSE has no hybrid PQ support as of May 2026; native support expected post-JDK 24) |
| Verify in pre-prod | testssl.sh `--pq` to confirm hybrid negotiates | testssl.sh same |
| Roll-out | Canary 1% -> 10% -> 50% -> 100% | Same |
| Lock | Remove the X25519-only fallback after 30 days | Same |

---

## Q. Mermaid Diagrams Gallery

### Q.1 TLS 1.2 full handshake

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant S as Server
    C->>S: ClientHello (random, ciphers, exts: SNI, ALPN, EMS, sig_algs, supported_groups)
    S-->>C: ServerHello (random, chosen cipher, ext: EMS)
    S-->>C: Certificate
    S-->>C: ServerKeyExchange (curve, server_pub, sig)
    S-->>C: CertificateRequest [optional, mTLS]
    S-->>C: ServerHelloDone
    C-->>S: Certificate [optional, mTLS]
    C-->>S: ClientKeyExchange (client_pub)
    C-->>S: CertificateVerify [optional, mTLS]
    C-->>S: [ChangeCipherSpec]
    C-->>S: Finished
    S-->>C: [ChangeCipherSpec]
    S-->>C: Finished
    Note over C,S: Application data
```

### Q.2 TLS 1.3 1-RTT with key schedule overlay

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant S as Server
    C->>S: ClientHello (key_share, sig_algs, exts)
    Note left of C: Early Secret = HKDF-Extract(0, PSK or 0)
    Note right of S: same Early Secret
    S-->>C: ServerHello (key_share)
    Note left of C: Handshake Secret = HKDF-Extract(ECDHE, derive(ES))
    Note right of S: idem
    Note over C,S: derive (c|s) hs traffic secrets; switch to handshake keys
    S-->>C: {EncryptedExtensions}
    S-->>C: {CertificateRequest} [optional]
    S-->>C: {Certificate}
    S-->>C: {CertificateVerify}
    S-->>C: {Finished}
    Note right of S: Master Secret = HKDF-Extract(0, derive(HS))
    Note right of S: (c|s) app traffic secret_0
    C-->>S: [Certificate] [optional, mTLS]
    C-->>S: [CertificateVerify] [optional]
    C-->>S: {Finished}
    Note left of C: same Master + app secrets
    C->>S: [Application Data]
    S->>C: [Application Data]
```

### Q.3 TLS 1.3 0-RTT

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    Note over C,S: prior session left a NewSessionTicket
    C->>S: ClientHello (pre_shared_key, early_data, key_share)
    C->>S: {EarlyData} GET /idempotent
    S-->>C: ServerHello (selected_psk_index, key_share)
    S-->>C: {EncryptedExtensions(early_data=accepted)}
    S-->>C: {Finished}
    C-->>S: end_of_early_data
    C-->>S: {Finished}
    S->>C: [ApplicationData] 200 OK
    Note over S: 0-RTT replay window keyed by ClientHello.random
```

### Q.4 HelloRetryRequest

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello (key_share=[x25519])
    S-->>C: HelloRetryRequest (selected_group=X25519MLKEM768, cookie)
    C->>S: ClientHello' (key_share=[X25519MLKEM768], cookie)
    S-->>C: ServerHello (key_share=[X25519MLKEM768])
    Note over C,S: normal 1-RTT continues
```

### Q.5 Mutual TLS (1.3)

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant S as Server
    C->>S: ClientHello
    S-->>C: ServerHello
    S-->>C: {EncryptedExtensions}
    S-->>C: {CertificateRequest}
    S-->>C: {Certificate}
    S-->>C: {CertificateVerify}
    S-->>C: {Finished}
    C-->>S: {Certificate} (client chain)
    C-->>S: {CertificateVerify} (signed transcript)
    C-->>S: {Finished}
    Note over S: validate client chain, EKU=clientAuth, SAN URI
    C->>S: [ApplicationData]
```

### Q.6 TLS+TCP vs QUIC+TLS 1.3 first connection

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    Note over C,S: TLS 1.3 over TCP — 2 RTT to first byte
    C->>S: TCP SYN
    S-->>C: TCP SYN-ACK
    C->>S: TCP ACK + ClientHello
    S-->>C: ServerHello..Finished
    C->>S: Finished + HTTP GET
    S->>C: HTTP 200
    Note over C,S: QUIC + TLS 1.3 — 1 RTT to first byte
    C->>S: Initial(ClientHello)
    S-->>C: Initial(ServerHello), Handshake(EE..Finished), 1-RTT data possible
    C->>S: Handshake(Finished) + 1-RTT(HTTP GET)
    S->>C: 1-RTT(HTTP 200)
```

### Q.7 ECH (Encrypted ClientHello)

```mermaid
sequenceDiagram
    participant C as Client
    participant D as DNS
    participant E as Edge
    C->>D: HTTPS RR query example.com
    D-->>C: HTTPS RR (ech=<config>, ipv4hint, alpn=h2,h3)
    C->>E: TCP/QUIC Outer ClientHello (outer_SNI=cdn.example.com, ech=HPKE(Inner))
    Note over E: HPKE decrypt with ECH priv key -> Inner ClientHello (real SNI)
    E-->>C: ServerHello confirming Inner
    Note over C,E: rest of TLS 1.3 1-RTT normally
```

### Q.8 Resumption (PSK)

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    Note over C,S: prior session ended with NewSessionTicket
    C->>S: ClientHello (pre_shared_key, psk_dhe_ke, key_share, [early_data])
    Note over S: validate PSK binder; pick PSK index
    S-->>C: ServerHello (selected_psk_index, key_share)
    S-->>C: {EncryptedExtensions, Finished}
    C-->>S: {Finished}
    Note over C,S: handshake auth without server signing cert
    C->>S: [ApplicationData]
```

---

## TLS Hardening Checklist

A practical, **prioritised** checklist. Every yes/no should be verifiable in your CI or in a runtime probe.

1. **TLS 1.3 enabled and preferred** on every endpoint; configuration explicit, not relying on stack default.
2. **TLS 1.2 minimum**; 1.0 and 1.1 explicitly disabled. Verify with `nmap --script ssl-enum-ciphers`.
3. **SSLv2 / SSLv3 compiled out** — confirm by attempting to negotiate; expect TCP reset or alert.
4. **AEAD-only ciphers**: GCM and ChaCha20-Poly1305 in TLS 1.2; the five 1.3 AEADs. No CBC suites.
5. **No `TLS_RSA_*` suites** (no static RSA KEX). All KEX is (EC)DHE.
6. **No anonymous DH, no NULL, no EXPORT, no RC4, no 3DES**. Grep config.
7. **EMS (Extended Master Secret, RFC 7627) required** on TLS 1.2. Stack aborts on absence.
8. **Hybrid PQ key exchange** `X25519MLKEM768` offered as first preference (rollout-dependent).
9. **Server cert signature uses RSA-PSS or ECDSA-P256/P384 or Ed25519**, no PKCS#1 v1.5 leaf signatures.
10. **Cert chain validity ≤ 90 days for public endpoints** (Let's Encrypt or ACME-managed).
11. **Cert chain fits within initial congestion window** (ideally < 4 KB) — use cert compression (RFC 8879) if not.
12. **OCSP stapling enabled and verified**; staple freshness alerted in monitoring.
13. **HSTS preload-ready** (`max-age >= 31536000; includeSubDomains; preload`) for all public-facing hosts.
14. **TLS Session tickets STEKs rotated hourly**, with previous-STEK fallback for one rotation period.
15. **TLS Session ticket lifetime ≤ 1 hour**.
16. **0-RTT enabled only on idempotent endpoints**; non-idempotent endpoints return 425 Too Early.
17. **0-RTT anti-replay window** active (Bloom filter or single-use ticket).
18. **mTLS at every internal service hop** (zero-trust mesh) with SPIFFE-style URI SANs.
19. **Public WebPKI trust store NOT used for client cert verification** — separate internal CA bundle.
20. **EKU enforcement**: serverAuth on server certs, clientAuth on client certs; rejected otherwise.
21. **Hostname verification ON** (`setEndpointIdentificationAlgorithm("HTTPS")` in Java; `tls.Config.ServerName` not empty in Go).
22. **No `InsecureSkipVerify` / `TrustAll TrustManager`** in non-test code; CI fails the build if found.
23. **ALPN negotiated**; HTTP/2 or HTTP/3 — no plaintext HTTP/1.1 in fallback path on the public internet.
24. **HTTP/3 (QUIC + TLS 1.3) offered** via `Alt-Svc` header.
25. **Secure renegotiation (RFC 5746) supported and required** for TLS 1.2 deployments. Insecure renegotiation rejected.
26. **TLS_FALLBACK_SCSV honored** on the server; client downgrades suppressed.
27. **KeyUpdate scheduled** for long-lived connections (every 8 GB or 1 h).
28. **SSLKEYLOGFILE disabled in production binaries** — guard via env var presence assertion at startup.
29. **TLS private keys live in HSM / KMS / TPM** where possible; never in flat files in container images.
30. **Cert+key bound to single environment** — no key sharing across prod/staging/dev.
31. **CT (Certificate Transparency) logs verified** for issued certs; alerts on misissuance.
32. **CAA records published** for each domain restricting which CAs may issue.
33. **CSP / SRI / Referrer-Policy / X-Content-Type-Options headers set** alongside HSTS.
34. **Trust store reviewed quarterly** — drop expired or compromised CAs.
35. **Build-time grep blocks** for `TLSv1`, `TLSv1\.1`, `SSLv3`, `INSECURE`, `TrustAll` in production code.

## TLS 1.2 vs 1.3 Comparison Table

| Aspect | TLS 1.2 (RFC 5246) | TLS 1.3 (RFC 8446) |
|--------|-------------------|-------------------|
| Full handshake RTT | 2 RTT | 1 RTT |
| Resumed handshake RTT | 1 RTT | 1 RTT (PSK) or 0 RTT (early_data) |
| Forward secrecy | Optional (only with `_ECDHE_` / `_DHE_`) | Mandatory |
| Static RSA key exchange | Supported (must disable) | Removed entirely |
| Anonymous DH | Supported (must disable) | Removed |
| Renegotiation | Supported (with RFC 5746) | Removed; replaced by KeyUpdate + post-handshake auth |
| Cipher suite scope | KEX + Auth + Bulk + MAC + PRF, all bundled | Bulk + Hash only; KEX & sig negotiated separately |
| MAC scheme | HMAC for CBC; AEAD for GCM/CCM/ChaCha | AEAD only |
| Allowed bulk ciphers | AES-CBC, AES-GCM, ChaCha20-Poly1305, 3DES (deprecated) | AES-GCM, AES-CCM, ChaCha20-Poly1305 |
| Allowed hash for handshake | SHA-256, SHA-384 | SHA-256, SHA-384 |
| Signature schemes | RSA-PKCS1v1.5 allowed for handshake | RSA-PSS mandatory; PKCS1v1.5 only for cert chain |
| `ChangeCipherSpec` | Functional (signals cipher switch) | Dummy record for middlebox compat |
| Encrypted handshake | No (after CCS, but EncExt didn't exist) | Yes, from `EncryptedExtensions` onward |
| Server cert encrypted on wire | No | Yes |
| Session resumption | Session ID (stateful) or Ticket (stateless) | PSK only (covers both modes) |
| Session ticket FS | Tickets break FS if STEK leaks | Same caveat; PSK with `psk_dhe_ke` retains FS |
| 0-RTT data | Not supported | Supported with replay caveats (RFC 8470) |
| Downgrade protection | TLS_FALLBACK_SCSV (RFC 7507) | Sentinel in server_random + SCSV |
| Key derivation | PRF based on HMAC-SHA-256/384 | HKDF with labelled Extract/Expand |
| Master secret context | EMS optional (must require via RFC 7627) | Implicitly bound via transcript hash |
| HelloRetryRequest | n/a | Yes, with cookie |
| Cert compression | n/a | RFC 8879 supported |
| ECH (Encrypted ClientHello) | n/a | Supported (RFC 9460 + draft ESNI) |
| Post-handshake auth | Renegotiation-based, fragile | Clean message exchange, but HTTP/2 forbids |
| Hybrid PQ KEX (X25519MLKEM768) | Not standardised | Standardised, deployed by 2026 |
| QUIC integration | n/a | RFC 9001; QUIC uses 1.3 directly |
| Middlebox compat issues | Built around them | "GREASE" + dummy CCS + frozen outer version |
| Wire alert visibility | Alerts in cleartext after warning | Alerts encrypted (post-handshake) |
| Wire ClientHello padding | Optional `padding` extension | Optional; ECH increases real-world use |
| Compression | Supported (deprecated by RFC 3749; CRIME) | Removed entirely |
| Deprecation status (RFC 8996) | Allowed but only with hardening | Recommended baseline |

---

## Section 4 — Revision History

- 2026-05: §B.5 supported_groups table — removed duplicate `0x11EC` assignment; `X25519MLKEM768=0x11EC`, `secp256r1mlkem768=0x11ED`, `secp384r1mlkem1024=0x11EE` per IANA; standalone ML-KEM rows marked "draft / not IANA-allocated".
- 2026-05: §N.10 Go STEK rotation snippet rewritten — removed fictional `Config.mu` and `Config.SessionTicketKeys()`; now uses an external `stekMgr` struct that owns the key list and calls the real `(*tls.Config).SetSessionTicketKeys` API.
- 2026-05: §N.9 Java SPKI pinning snippet replaced — full `X509ExtendedTrustManager` pattern that delegates to the 4-arg `checkServerTrusted(chain, authType, Socket|SSLEngine)` overloads so endpoint identification ("HTTPS") still runs; legacy 2-arg overload rejects calls; added explicit `setEndpointIdentificationAlgorithm("HTTPS")` reminder.
- 2026-05: §N.2 Go OCSP staple verifier rewritten — issuer is searched in chain (no more `PeerCertificates[1]` panic on single-cert chains); `ThisUpdate`/`NextUpdate` freshness checked with ±5 min skew; delegated OCSP responder EKU `id-kp-OCSPSigning` (1.3.6.1.5.5.7.3.9) verified.
- 2026-05: §L.3 HAProxy — removed fictitious `halog -ocsp-update` command; replaced with HAProxy 2.8+ `bind … ocsp-update on` keyword and added the legacy `openssl ocsp` + admin-socket `set ssl ocsp-response` pattern for pre-2.8 deployments.
- 2026-05: §L.6 AWS — replaced unverifiable `ELBSecurityPolicy-TLS13-1-3-2025-04` / `ELBSecurityPolicy-TLS13-1-2-Res-FS-PQH-2025-09` names with verified `ELBSecurityPolicy-TLS13-1-3-2021-06` / `ELBSecurityPolicy-TLS13-1-2-2021-06` and a note to check current AWS docs.
- 2026-05: §P.3 / §P.4 Java hybrid PQ guidance corrected — stock SunJSSE does NOT support hybrid PQ groups as of May 2026; use BouncyCastle TLS provider (BCJSSE); native SunJSSE support expected post-JDK 24.
- 2026-05: Scope paragraph rewritten with a single canonical "Hybrid PQ TLS status as of May 2026" statement applied consistently across §B.5, §J.5, §P.3, and §P.4.
- 2026-05: Added top-of-section numbering-convention note explaining that §4 uses letter-prefixed subsections (A–Q) while §3 uses dotted-decimal numbering, and how to cite §4 anchors unambiguously.

---

> **End of Section 4.** Section 5 covers secrets management, HSMs, KMS architectures, and key-lifecycle automation; Section 6 covers operations, compliance mappings, and historical breach case studies.
