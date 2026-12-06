# TLS 1.2 and 1.3 deep dive

## Why it matters
TLS is where certificates are actually used. Knowing the handshake message by message explains why TLS 1.3 is faster and safer, where the certificate and revocation data appear, and why features like 0-RTT, SNI and renegotiation carry specific risks. "Walk me through a TLS 1.3 handshake" is a standard senior interview question.

## Core ideas
- **TLS vs SSL.** SSL is obsolete (SSL 2.0/3.0 are broken); "SSL certificate" is a legacy phrase. Current protocol versions are TLS 1.2 (RFC 5246) and TLS 1.3 (RFC 8446). TLS 1.0 and 1.1 were formally deprecated by RFC 8996 [added background].
- **TLS 1.3 is mostly removals:** static RSA key exchange, renegotiation, compression, custom DH groups, CBC and RC4 suites, and a separate ChangeCipherSpec. Each removal closes an attack family.
- **Cipher suite.** TLS 1.2 suites bundle key exchange, authentication, bulk cipher and MAC (for example `TLS_RSA_WITH_AES_128_CBC_SHA`). TLS 1.3 suites name only the AEAD and hash (`TLS_AES_128_GCM_SHA256`, `TLS_AES_256_GCM_SHA384`, `TLS_CHACHA20_POLY1305_SHA256`); key exchange and signature algorithm are negotiated separately.
- **key_share.** The client sends an ephemeral (EC)DHE public value in its first flight, guessing the group (usually X25519). A wrong guess costs one extra round trip through HelloRetryRequest.
- **CertificateVerify.** A signature over the handshake transcript with the certificate's private key. It proves possession and replaces TLS 1.2's signed ServerKeyExchange.
- **Finished.** A MAC over the whole transcript, detecting tampering with any earlier message.
- **PSK resumption.** TLS 1.3 unifies session IDs and tickets into one PSK mechanism.
- **0-RTT (early data).** Application data in the first flight on resumption; replayable.
- **SNI, ALPN, ECH.** SNI carries the hostname (cleartext in ClientHello); ALPN negotiates the application protocol (h2, http/1.1; RFC 7301); ECH encrypts the inner ClientHello.
- **mTLS.** The server also requests and validates a client certificate.

## How it works
**TLS 1.2 full handshake (2 RTT).** ClientHello; ServerHello, Certificate (cleartext), ServerKeyExchange (ephemeral share plus signature), ServerHelloDone; ClientKeyExchange, ChangeCipherSpec, Finished; ChangeCipherSpec, Finished. Application data after two round trips.

**TLS 1.3 full handshake (1 RTT).**

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello + key_share + supported_versions + SNI + ALPN
    Note over S: Can derive handshake keys now
    S->>C: ServerHello + key_share
    S->>C: EncryptedExtensions (encrypted)
    S->>C: Certificate (encrypted)
    S->>C: CertificateVerify (encrypted)
    S->>C: Finished (encrypted)
    C->>S: Finished + application data
```

Because both sides derive handshake traffic keys right after the first flight, everything from EncryptedExtensions on is encrypted, including the Certificate. This is a consequence of the 1-RTT redesign, not a separate feature. Passive observers no longer see the certificate chain, which removes one metadata leak (but not SNI). The server's `legacy_version` is 0x0303 and a cosmetic ChangeCipherSpec may be sent for middlebox compatibility; the real version is in the `supported_versions` extension.

**Resumption.** TLS 1.2: session IDs need server-side state (awkward behind load balancers); session tickets (RFC 5077) put encrypted state in the client, but a stolen ticket key decrypts or forges sessions. TLS 1.3: after the handshake the server sends `NewSessionTicket`; the client presents a PSK identity next time, ideally with a fresh (EC)DHE share (PSK plus (EC)DHE keeps forward secrecy). PSK-only mode is allowed but loses forward secrecy for that session.

**0-RTT and replay.**

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    Note over C: Holds ticket from earlier session
    C->>S: ClientHello + pre_shared_key + early_data + application data
    S->>C: ServerHello + EncryptedExtensions + Finished
    C->>S: Finished
```

Early data is encrypted only under keys derived from the PSK, before the server contributes fresh randomness. An attacker can capture and replay the first flight, to the same server or to several fleet nodes. RFC 8446 states that 0-RTT does not provide the at-most-once guarantee that normal TLS data has. Mitigations are application-level: only idempotent requests, a replay cache (stateful, hard across a fleet), or disable it for sensitive endpoints.

> **Note (source conflict):** the source says 0-RTT with PSK plus (EC)DHE "can still be forward-secret ... for that first flight of data". The early data itself is **not** forward secret, because it is encrypted under a key derived only from the PSK. Forward secrecy applies to data sent after the handshake mixes in the fresh (EC)DHE secret [added background].

**Forward secrecy.** Mandatory in TLS 1.3 because only (EC)DHE key exchange exists. It protects past sessions against later long-term key compromise. It does not protect a live session against endpoint compromise or an active MITM during the handshake.

**Renegotiation and downgrade.** TLS 1.2 renegotiation had no binding between old and new handshakes; CVE-2009-3555 allowed prefix injection. RFC 5746 added `renegotiation_info`; TLS 1.3 removed renegotiation and offers `KeyUpdate` instead. Downgrade protection: a TLS 1.3-capable server negotiating TLS 1.2 or lower sets the last 8 bytes of `ServerHello.random` to a sentinel (`DOWNGRD` followed by 0x01 for 1.2, 0x00 for 1.1 or below [added detail]); a client that offered 1.3 and sees it aborts.

**SNI and ECH.** SNI exists so a shared IP can pick the right certificate, but it exposes the destination hostname to passive observers. ECH encrypts the inner ClientHello under a public key fetched out of band via DNS HTTPS/SVCB records; observers see only the shared outer SNI. ECH deployment is still incremental.

**mTLS.** The server adds `CertificateRequest`; the client replies with Certificate and CertificateVerify.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello + key_share
    S->>C: ServerHello + key_share
    S->>C: Certificate + CertificateRequest + CertificateVerify + Finished
    C->>S: Certificate + CertificateVerify + Finished
    Note over C,S: Both peers authenticated
```

## Example
Inspect a real handshake and its negotiated parameters, and force a protocol version:

```bash
openssl s_client -connect example.com:443 -servername example.com -tls1_3 </dev/null 2>/dev/null \
  | grep -E "Protocol|Cipher|Server certificate|Verification"
openssl s_client -connect example.com:443 -servername example.com -tls1_2 -status </dev/null 2>/dev/null \
  | grep -A4 "OCSP response"   # shows a stapled response if the server provides one
```

Go server requiring client certificates (mTLS):

```go
cfg := &tls.Config{
    MinVersion: tls.VersionTLS13,
    ClientAuth: tls.RequireAndVerifyClientCert,
    ClientCAs:  clientCAPool, // *x509.CertPool of CAs allowed to sign client certs
}
srv := &http.Server{Addr: ":8443", TLSConfig: cfg}
```

In Go, `CipherSuites` has no effect on TLS 1.3 suites, which are fixed by the runtime. It only constrains TLS 1.2.

## Pitfalls and misconceptions
- "TLS 1.3 is just faster." Its main gains are removing options; speed follows from 1-RTT.
- Encrypting the certificate does not hide the SNI. Hostname privacy needs ECH.
- Putting non-idempotent requests (a funds transfer) in 0-RTT data.
- Confusing forward secrecy with replay protection; they are orthogonal.
- Treating a negotiated TLS 1.2 session between two 1.3-capable peers as normal. Check the downgrade sentinel; it may be an attack or a middlebox.
- Session ticket keys shared and never rotated undo forward secrecy for resumed TLS 1.2 sessions and weaken TLS 1.3 resumption [added background].
- `RequireAnyClientCert` without verification is not mTLS. Always verify against a trusted CA pool.
- In mTLS with public CAs, the client certificate EKU must include `clientAuth`; public CAs are moving away from issuing it (see [04-certificate-lifecycle.md](04-certificate-lifecycle.md)).

## Interview questions
1. **TLS vs SSL, and which to say?** SSL is the obsolete predecessor; say TLS. Versions below TLS 1.2 should be disabled.
2. **Walk through a TLS 1.3 handshake.** ClientHello with key_share, supported_versions, SNI, ALPN; ServerHello with key_share; both derive handshake keys; EncryptedExtensions, Certificate, CertificateVerify and Finished from the server; client verifies chain, signature and Finished, then sends Finished plus data. One round trip.
3. **Why does TLS 1.3 encrypt the Certificate?** The key exchange moved into the first flight, so handshake keys exist before the server sends its certificate. It falls out of the 1-RTT design and removes passive fingerprinting.
4. **Security trade-off of 0-RTT?** Early data is replayable, because the server cannot confirm freshness. Limit it to idempotent requests or disable it.
5. **What does forward secrecy protect against?** Decryption of recorded past traffic after later compromise of the server's long-term key. Not live compromise, not an active MITM at handshake.
6. **A capture shows TLS 1.2 though both support 1.3. Benign or attack?** Look for the downgrade sentinel in ServerHello.random and for retries or version stripping. A legitimate server never sets the sentinel unless the client offered 1.3. Also check for middleboxes that terminate TLS.
7. **How does SNI interact with privacy?** It leaks hostnames in cleartext; deploy ECH where the front door supports it, and understand ECH needs DNS HTTPS records.

## Additional material (sections 5.7-5.9; read in gap pass)

### Annotated TLS 1.3 handshake as seen in Wireshark (5.7)
The source marks four "Wireshark capture placeholder" frames: it describes what you would see but contains no actual capture output. Nothing below is a real capture; the layouts are field lists.

- **ClientHello (cleartext).** Record-layer version `0x0301` (legacy), handshake `legacy_version` `0x0303` (TLS 1.2 look-alike), 32-byte `random`, a 32-byte compatibility `legacy_session_id`, cipher suites (`TLS_AES_128_GCM_SHA256`, `TLS_AES_256_GCM_SHA384`, `TLS_CHACHA20_POLY1305_SHA256`), null compression, and extensions: `server_name` (cleartext), `supported_versions` (the real list), `supported_groups`, `key_share` (x25519 public value), `signature_algorithms`, ALPN, and, only when resuming, `psk_key_exchange_modes` and `pre_shared_key` (plus `early_data` for 0-RTT).
- **ServerHello (cleartext).** `legacy_version` 0x0303, `random`, echoed session ID, chosen suite, `supported_versions` = TLS 1.3, server `key_share`. After this both sides derive handshake traffic keys.
- **Encrypted flight** (opaque `Application Data` in Wireshark unless a key log is loaded): EncryptedExtensions (ALPN result), Certificate (full chain, now hidden), CertificateVerify (signature over the transcript hash), Finished (HMAC over the transcript).
- **Client Finished**, then application data under application traffic keys. `Follow > TLS Stream` shows the plaintext once secrets are loaded.
- **NewSessionTicket** (post-handshake, encrypted): `ticket_lifetime`, `ticket_age_add` (random value that obscures the ticket age so observers cannot correlate reuse), and the opaque ticket, used as a PSK identity next time.

> **Note (source conflict):** the source's lab (5.8 step 5) says the last 8 bytes of `server_random` "should be absent/zero" in a clean TLS 1.3 handshake. That is wrong: in a genuine TLS 1.3 handshake those bytes are ordinary random data. The sentinel (`44 4F 57 4E 47 52 44 01` for a server that supports 1.3 but negotiated 1.2, `...00` for 1.1 or below, per RFC 8446 section 4.1.3) appears only in a downgrade case. A clean 1.3 ServerHello simply has no sentinel [added background]. Also, the source calls the record version "always 1.0": it is 0x0301 in the initial ClientHello, and implementations may use 0x0303 afterwards (for example after HelloRetryRequest) [added background]. Middlebox-compatibility ChangeCipherSpec records (a dummy record) may also appear in captures; they carry no handshake meaning.

### Hands-on: decrypt your own TLS 1.3 handshake (5.8)
Commands in the source are conceptual, not literal lab output; no outputs are reproduced here.
1. Set `SSLKEYLOGFILE` before starting a browser or a tool that supports it. TLS 1.3 labels written: `CLIENT_HANDSHAKE_TRAFFIC_SECRET`, `SERVER_HANDSHAKE_TRAFFIC_SECRET`, `CLIENT_TRAFFIC_SECRET_0`, `SERVER_TRAFFIC_SECRET_0`, `EXPORTER_SECRET` (TLS 1.2 uses `CLIENT_RANDOM`). Treat the file as a secret: it decrypts every session it logs. Lab use only.
2. Capture on the interface or loopback, filter `tcp.port == 443`.
3. Wireshark: Preferences, Protocols, TLS, "(Pre)-Master-Secret log filename".
4. Generate a connection (for example `curl -v --tlsv1.3 https://example.com` against a server you control; key log support in curl depends on the build).
5. Walk the frames in order; check that `server_random` shows no downgrade sentinel.
6. Reconnect within the ticket lifetime to see `pre_shared_key` (and `early_data` if the server allows 0-RTT) in the second ClientHello, with the first application data before the handshake completes: the replay window.
7. Stretch: force TLS 1.2 (`--tlsv1.2`) and compare, to see the extra round trip and the cleartext Certificate.

### Interview answers not yet in this doc (5.9)
- **0-RTT mitigations (Q4).** Early data has no built-in replay protection; the server cannot distinguish a retransmission from a replay, including replays against other instances behind a load balancer. Options: allow only idempotent requests, or keep a single-use ticket cache (re-introduces server state). The spec treats early data as "may be delivered more than once".
- **0-RTT policy for a multi-tenant CDN (Q7).** Do not enable by default. Opt-in per route or origin; default on only for routes already classed as cacheable and idempotent (static GET); default off for anything reaching a state-changing origin (POST/PUT/DELETE, payment, auth); offer a shared anti-replay cache for tenants who want it. 0-RTT is an application-semantics decision disguised as a TLS flag.
- **What forward secrecy does not do (Q5).** It does not protect a session whose ephemeral key is exposed while it is live, and it does not replace authentication: an active MITM with a valid forged or stolen certificate runs its own ephemeral exchange.
- **SNI privacy today (Q8).** ECH hides the real name inside an encrypted inner ClientHello, keyed from a DNS HTTPS record; verify client, resolver and middlebox support before relying on it. Interim, partial mitigation: host the service behind shared CDN infrastructure so the outer SNI does not identify the backend. Present this as defence in depth against metadata leakage, not closure.
- **Downgrade check (Q6).** Inspect the last 8 bytes of ServerHello.random. A sentinel means a 1.3-capable server was forced down (tampering); no sentinel and a legacy client that never offered 1.3 means a capability mismatch.

### More interview questions
1. **Why does ServerHello still show `legacy_version` 0x0303 in TLS 1.3?** Middlebox compatibility; the real version is in `supported_versions`.
2. **What is the compatibility `legacy_session_id` in a TLS 1.3 ClientHello?** A random 32-byte value that is echoed back so the exchange resembles a TLS 1.2 resumption for middleboxes; it is not used for 1.3 resumption.
3. **What is `ticket_age_add` for?** It obfuscates the ticket age sent when resuming so passive observers cannot link connections by raw age values.
4. **What can you see without a key log?** ClientHello, SNI, ServerHello, then opaque records; certificates and extensions after ServerHello are encrypted.

## Recap
- TLS 1.3 removes static RSA, renegotiation, compression and custom DH groups.
- 1-RTT works because the client guesses and sends its key share first; HelloRetryRequest handles a wrong guess.
- Certificate, CertificateVerify and Finished are encrypted in 1.3; SNI is not (without ECH).
- Resumption is PSK-based; use PSK plus (EC)DHE. 0-RTT is replayable and not forward secret for early data.
- Downgrade sentinel and removal of renegotiation make the old attack families harder.
- mTLS adds CertificateRequest and a client CertificateVerify.

Related: signature and key exchange primitives in [../06-Cryptography-Engineering/](../06-Cryptography-Engineering/); named attacks against these mechanisms are covered by the second half of this module.

## Sources
- `PKI/chapters/part03-tls-deep-dive/05-tls-deep-dive.md` sections 5.1 "TLS 1.2 vs 1.3", 5.1.1, 5.2 "Handshake hop by hop", 5.3 "Session keys, tickets and 0-RTT", 5.4 "Forward secrecy", 5.5 "Renegotiation and downgrade", 5.6 "ALPN, SNI, ECH, mTLS", 5.10 threat model, Summary. Sections 5.7 (packet walkthrough; placeholders, no real capture), 5.8 and Q7-Q8 read in the gap pass (GAP-PKI-A).
