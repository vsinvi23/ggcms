# Chapter 5 — TLS Deep Dive

> Status: ✅ Full content.
>
> Chapter 1 argued that PKI exists to solve one narrow problem: proving a public key genuinely
> belongs to a claimed identity. TLS is where that proof gets *used* — every single connection,
> billions of times a second, across the internet. Most engineers can say "TLS encrypts traffic"
> and stop there. That's not enough for a Staff/Principal interview, and it's not enough to debug a
> production TLS outage at 2 a.m. either. This chapter goes hop by hop, byte-region by byte-region,
> through what actually happens on the wire, because "every packet explained" is the only standard
> that survives a follow-up question. We can't embed a real Wireshark screenshot in a markdown file,
> so every place a screenshot would go is marked **[Wireshark capture placeholder]** with a precise
> text description of exactly what you'd see in the packet list and byte pane if you captured it
> yourself — and Section 5.8's Hands-on Exercise tells you how to actually do that capture.

---

## 5.1 TLS 1.2 vs TLS 1.3 — What Actually Changed and Why

> **In Plain English:** Think of TLS 1.2 as an old-fashioned diplomatic negotiation — envoys shuttle
> back and forth twice, exchanging sealed credentials in the open before anyone agrees on a shared
> code word. TLS 1.3 is the same two parties meeting once, each already holding out a locked box with
> their half of the secret, so they can agree on the code word and start talking business in a single
> meeting. Almost everything that makes TLS 1.3 faster and safer comes from cutting away optional,
> old-fashioned ceremony that the old negotiation allowed.

It's tempting to describe TLS 1.3 as "TLS 1.2 but faster and more secure." That's true but
unhelpful for an interview — it doesn't explain *why* those improvements were possible, or what
tradeoffs were accepted to get them. The honest framing: **TLS 1.3 is a deliberate reduction in the
protocol's flexibility, and almost every security and performance win comes directly from removing
options, not adding features.**

### The core structural differences

| Property | TLS 1.2 | TLS 1.3 | Why it changed |
|---|---|---|---|
| **Key exchange** | Static RSA key exchange *or* (EC)DHE, negotiated per cipher suite | **Only** (EC)DHE — static RSA key exchange removed entirely | Static RSA key exchange has no forward secrecy (Section 5.4) and enabled the Bleichenbacher/ROBOT class of padding-oracle attacks (full detail in Chapter 13) — removing it removes an entire attack family, not just a weak configuration |
| **Cipher suite negotiation** | Cipher suite name bundles key exchange + authentication + bulk cipher + MAC (e.g. `TLS_RSA_WITH_AES_128_CBC_SHA`) | Cipher suite only specifies AEAD bulk cipher + hash (e.g. `TLS_AES_128_GCM_SHA256`); key exchange and signature algorithm are negotiated separately via extensions | Untangles independent concerns that TLS 1.2 conflated into one opaque string, which had made "just pick a modern cipher suite" harder than it should be |
| **Handshake round trips** | 2-RTT (full handshake) before application data flows | **1-RTT**, and 0-RTT possible on resumption | 1.3 lets the client guess/send its ECDHE key share in the *first* flight instead of waiting to learn the server's preferred group first |
| **Renegotiation** | In-session renegotiation supported (source of CVE-2009-3555, Section 5.5) | **Removed entirely.** Post-handshake "key update" and post-handshake client auth exist but are structurally different — no renegotiation of the full handshake state | Renegotiation's complexity was the direct cause of a real, exploitable MITM vulnerability; 1.3 just deletes the feature rather than patching around it forever |
| **Compression** | TLS-level compression allowed | Removed | Root cause of CRIME (Chapter 13) — compressed ciphertext leaks plaintext length/content correlations |
| **Certificate message encryption** | Sent in cleartext after ServerHello | **Encrypted** — sent after a key has already been derived | Discussed in depth in 5.1.1 below — this is one of the highest-signal interview questions in this chapter |
| **Record protocol downgrade dance** | Version negotiated openly | 1.3 masquerades as a TLS 1.2 session (`legacy_version = 0x0303`) to survive middleboxes that choke on unknown versions, with the real version signaled via extension | A practical, slightly ugly compatibility hack — worth knowing because it explains a genuinely confusing wire artifact (Section 5.7) |
| **Static Diffie-Hellman groups** | Custom/arbitrary DH groups permitted, some weak (Logjam, Chapter 13) | Only a fixed, vetted set of named groups (x25519, secp256r1, secp384r1, secp521r1, ffdhe2048+) | Removes an entire class of "downgrade to weak custom DH parameters" attacks by not allowing custom parameters at all |

Concretely pinning a client to TLS 1.3 and forbidding the removed modes isn't abstract policy — it's
a few lines of configuration on either major platform. In Java, that means shaping the
`SSLContext`/`SSLEngine` directly:

```java
SSLContext ctx = SSLContext.getInstance("TLSv1.3");
ctx.init(null, null, null); // use platform defaults for KM/TM
SSLEngine engine = ctx.createSSLEngine();
engine.setEnabledProtocols(new String[] { "TLSv1.3" });
engine.setEnabledCipherSuites(new String[] { "TLS_AES_128_GCM_SHA256" });
engine.setUseClientMode(true);
```

The equivalent in Go is a `tls.Config` with an explicit floor and an explicit cipher list — note
that Go's TLS 1.3 cipher suites aren't independently configurable via `CipherSuites` (the runtime
picks among the fixed AEAD set), so this mainly matters for pinning a TLS 1.2 fallback safely:

```go
cfg := &tls.Config{
    MinVersion: tls.VersionTLS13,
    CipherSuites: []uint16{
        tls.TLS_AES_128_GCM_SHA256,
        tls.TLS_CHACHA20_POLY1305_SHA256,
    },
}
conn, err := tls.Dial("tcp", "example.com:443", cfg)
```

### 5.1.1 Why TLS 1.3 encrypts the Certificate message

> **In Plain English:** Imagine showing your passport to a border guard while standing in an open
> plaza where anyone can photograph it, versus showing it inside a private booth after the door is
> already locked. TLS 1.2 hands over the "passport" (the certificate) in the open plaza because the
> locked booth (the encryption key) doesn't exist yet. TLS 1.3 builds the booth first — in the very
> first exchange — so the passport is only ever shown once the door is shut.

In TLS 1.2, the server's certificate chain travels in cleartext, visible to anyone sniffing the
wire, before any encryption key exists yet — because in 1.2's 2-RTT dance, the shared secret can't
be derived until *after* both sides have exchanged key-share material across two round trips, and
the certificate is needed early (the client needs it to validate identity and, in RSA key exchange
mode, to encrypt the pre-master secret). Two consequences fall out of that:

1. **Passive observers can fingerprint which server/service a client is talking to** even over an
   otherwise "encrypted" connection, just by reading the certificate in the clear — a metadata leak
   that matters a lot for privacy-sensitive scenarios (this is the same class of leak SNI has,
   covered in 5.6).
2. It couples "identity revealed" to "handshake not yet secured" — the exact window an active
   attacker wants to manipulate.

TLS 1.3 restructures the handshake so that **both sides derive a shared secret from a single
ECDHE exchange in the very first flight** (client sends its key share in ClientHello; server
responds with its own key share in ServerHello). Once that exchange completes, a set of
*handshake* traffic keys can be derived immediately — before the Certificate message is ever sent.
Everything from `EncryptedExtensions` onward, including the Certificate, `CertificateVerify`, and
`Finished` messages, is then symmetrically encrypted under those handshake keys. The certificate
is no longer visible on the wire to a passive observer, and it can't be tampered with by an active
one without breaking the handshake's integrity checks. This is a direct, mechanical consequence of
collapsing the handshake into 1-RTT — it wasn't a separate feature bolted on, it fell out of the
redesign for free once key derivation moved to the first flight.

---

## 5.2 The Handshake, Hop by Hop

> **In Plain English:** A TLS handshake is two strangers agreeing, over a walkie-talkie, on a secret
> code before they'll say anything sensitive to each other. TLS 1.2 is a cautious pair who spend a
> full extra round of chatter figuring out who's who and what code to use before either commits to
> anything. TLS 1.3 is a pair who've read each other's playbook in advance, blurt out their guessed
> code offer immediately, and start the real conversation the moment the other side confirms it.

### 5.2.1 TLS 1.2 full handshake (2-RTT)

```
Client                                                  Server
  |------------------- ClientHello ---------------------->|   RTT 1
  |<---- ServerHello, Certificate, ServerKeyExchange, -----|
  |            ServerHelloDone                             |
  |----- ClientKeyExchange, ChangeCipherSpec, Finished --->|   RTT 2
  |<--------- ChangeCipherSpec, Finished ------------------|
  |======================= Application Data ==============>|
```

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello (versions, ciphers, random)
    S->>C: ServerHello
    S->>C: Certificate (cleartext)
    S->>C: ServerKeyExchange (ECDHE + signature)
    S->>C: ServerHelloDone
    C->>S: ClientKeyExchange (ECDHE or RSA-encrypted PMS)
    C->>S: ChangeCipherSpec
    C->>S: Finished (encrypted)
    S->>C: ChangeCipherSpec
    S->>C: Finished (encrypted)
    Note over C,S: Application Data (after 2 RTTs)
```

Step by step:

1. **ClientHello** — client sends supported TLS versions, a random 32-byte nonce
   (`client_random`), a list of supported cipher suites, and extensions (supported groups, signature
   algorithms, SNI, ALPN if used).
2. **ServerHello** — server picks one TLS version, one cipher suite, sends its own 32-byte
   `server_random`, and (if resuming) a Session ID.
3. **Certificate** — server sends its full certificate chain, **in cleartext**.
4. **ServerKeyExchange** — sent when the negotiated cipher suite uses ephemeral key exchange
   (ECDHE): contains the server's ephemeral public key share and a signature over it (proving the
   *long-term* certified key signed off on this *ephemeral* one — this signature is what binds
   the ephemeral exchange to the authenticated identity). Omitted entirely for static RSA key
   exchange suites, which is exactly the mode TLS 1.3 deleted.
5. **ServerHelloDone** — server signals it's finished its half of the flight.
6. **ClientKeyExchange** — client sends its own ephemeral public key share (ECDHE) or, in RSA mode,
   an RSA-encrypted pre-master secret. Both sides now compute the same shared secret and derive the
   session's master secret from `client_random`, `server_random`, and that shared secret.
7. **ChangeCipherSpec** — a one-byte record signaling "everything after this is encrypted under the
   just-derived keys." (This is a separate, tiny protocol inside TLS 1.2 — it does not exist as a
   message type in TLS 1.3, another simplification.)
8. **Finished** — the first *encrypted* message either side sends, containing a MAC over the entire
   handshake transcript so far. Verifying it detects any tampering with any prior handshake message
   — a critical integrity check, and the historical target of downgrade/renegotiation attacks
   (Section 5.5).
9. Application data flows only after **both** Finished messages are exchanged — hence 2 full round
   trips before the client can send its first HTTP request.

### 5.2.2 TLS 1.3 full handshake (1-RTT)

```
Client                                                  Server
  |-- ClientHello                                          |
  |     + key_share (ECDHE guess)                          |
  |     + supported_versions, sig_algs, SNI, ALPN --------->|   RTT 1
  |<-- ServerHello + key_share ----------------------------|
  |    {EncryptedExtensions}                                |
  |    {Certificate}                                        |
  |    {CertificateVerify}                                  |
  |    {Finished} ------------------------------------------|
  |-- {Finished} ------------------------------------------>|
  |======================= Application Data ================>|
  (client can begin sending application data immediately
   after its own Finished — effectively 1-RTT)
```

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello + key_share (ECDHE guess)
    Note over S: Shared secret derivable now
    S->>C: ServerHello + key_share
    S->>C: {EncryptedExtensions}
    S->>C: {Certificate}
    S->>C: {CertificateVerify}
    S->>C: {Finished}
    C->>S: {Finished} + Application Data
    Note over C,S: 1-RTT total
```

`{ }` denotes "encrypted under handshake traffic keys," derived immediately after the ECDHE
exchange in the first flight.

Step by step:

1. **ClientHello** — same basic fields as 1.2, but critically now includes a **`key_share`
   extension**: the client *guesses* which named group the server prefers (commonly x25519) and
   sends its ephemeral public key for that group **immediately**, without waiting to be told which
   group to use. This guess is what collapses the round trip. If the guess is wrong, the server
   sends a `HelloRetryRequest` telling the client which group to use instead, costing one extra
   round trip only in that fallback case.
2. **ServerHello** — server selects the group/cipher suite and responds with its own `key_share`.
   At this point **both sides can independently compute the same shared secret** — this is the
   single fact that makes 1-RTT possible.
3. Both sides derive **handshake traffic secrets** from that shared secret immediately.
4. **{EncryptedExtensions}** — an entirely new message type in 1.3, carrying extensions that don't
   need to be public (ALPN result, further negotiated parameters) — now encrypted rather than
   living in the cleartext ServerHello as they would have in 1.2.
5. **{Certificate}** — server's certificate chain, now encrypted (Section 5.1.1).
6. **{CertificateVerify}** — a signature, made with the certificate's private key, over the entire
   handshake transcript so far. This is 1.3's replacement for 1.2's `ServerKeyExchange` signature —
   it proves possession of the private key corresponding to the presented certificate.
7. **{Finished}** — MAC over the full transcript, same purpose as 1.2's Finished.
8. Client verifies the certificate chain, verifies `CertificateVerify`, verifies the server's
   Finished, derives its own **application traffic secrets**, sends its own **{Finished}**, and can
   send application data in the *same flight* as its Finished message. No `ChangeCipherSpec`
   message exists in 1.3 at the protocol level — modern deployments send a cosmetic, ignorable
   ChangeCipherSpec-shaped record purely so that middleboxes built for TLS 1.2 don't choke on an
   unfamiliar sequence, but it carries no cryptographic meaning in 1.3.

### 5.2.3 The round-trip difference, made explicit

- TLS 1.2: ClientHello → ServerHello+cert+ServerKeyExchange → ClientKeyExchange+Finished →
  ServerFinished → **then** application data. That's a full 2-RTT before the browser's first HTTP
  request byte leaves the wire.
- TLS 1.3: ClientHello+key_share → ServerHello+key_share+cert+Finished → ClientFinished+application
  data. That's **1-RTT** — the client can start sending its HTTP request in the same flight as its
  Finished message, because it already has everything it needs to derive application keys after
  just one round trip.
- With 0-RTT resumption (Section 5.3.3), a returning client can send application data in its
  **very first flight**, before the handshake even completes — 0 round trips of *additional* delay
  beyond the initial ClientHello, at the cost of a specific, serious replay risk.

This isn't a minor performance tweak — for a mobile client on a high-latency network, cutting one
full round trip off every new TLS connection is a measurable, user-visible latency win multiplied
across every connection on every page load.

```mermaid
flowchart LR
    subgraph TLS12["TLS 1.2 — 2 RTT"]
        direction LR
        A1[ClientHello] --> A2[ServerHello+Cert+SKE] --> A3[ClientKeyExchange+Finished] --> A4[ServerFinished] --> A5[App Data]
    end
    subgraph TLS13["TLS 1.3 — 1 RTT"]
        direction LR
        B1[ClientHello+key_share] --> B2[ServerHello+key_share+Cert+Finished] --> B3[ClientFinished+App Data]
    end
    subgraph ZeroRTT["TLS 1.3 resumed — 0 RTT"]
        direction LR
        C1[ClientHello+early_data] --> C2[App Data sent immediately]
    end
```

That round-trip count carries straight into how sessions get reused on a second connection — which
is exactly the resumption machinery covered next.

---

## 5.3 Session Keys, Session Tickets, and Resumption

> **In Plain English:** Full authentication every visit is like showing a passport and getting a new
> visa stamp at the border each time you cross — slow, and repetitive for a regular traveler. Session
> resumption is a fast-track pass: once you've been vetted once, you flash a token on your next visit
> instead of redoing the whole interview. TLS 1.2 had two competing versions of that fast-track pass;
> TLS 1.3 merged them into one.

Doing a full handshake for every single connection is expensive (asymmetric crypto operations, a
full round trip, certificate validation). Both TLS 1.2 and 1.3 provide resumption mechanisms so a
client and server that have talked before can skip most of that work — but the mechanisms are
different, and 1.3's is a clean redesign rather than a patch.

### 5.3.1 TLS 1.2 — Session IDs vs Session Tickets

- **Session ID resumption**: the server generates a Session ID during the full handshake and
  caches the negotiated master secret server-side, keyed by that ID. On a later connection, the
  client sends that Session ID in its ClientHello; if the server still has it cached, both sides
  skip straight to an abbreviated handshake (ChangeCipherSpec/Finished only) using the cached
  secret. The weakness: this requires **server-side session state**, which doesn't scale cleanly
  across a load-balanced fleet of stateless servers (a session cached on server A is useless if the
  resumption attempt lands on server B) — a genuine, practical operational problem, not just a
  theoretical one.
- **Session Tickets (RFC 5077)**: the server instead encrypts the session state itself (master
  secret, cipher suite, etc.) into an opaque **ticket** using a key only the server(s) know, and
  hands that ticket to the client to store. On resumption, the client presents the ticket; the
  server decrypts it, recovers the session state, and skips the full handshake — with **no
  server-side storage required**, solving the fleet-scaling problem Session IDs had. The ticket
  itself is the state, held by the (untrusted) client, protected only by encryption under a key the
  server(s) control.

### 5.3.2 TLS 1.3 — Unified PSK-based resumption

> **In Plain English:** Instead of the border guard either remembering your face (server-side
> session cache) or reading a note you carry (session ticket) — two different systems doing the same
> job — TLS 1.3 gives everyone one universal token: a PSK. Show the token, prove you can still speak
> the current day's fresh handshake language too, and you're through almost instantly.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    Note over C,S: Earlier full handshake completed
    S->>C: {NewSessionTicket} (opaque PSK identity)
    Note over C: Client stores ticket
    C->>S: ClientHello + pre_shared_key + key_share (fresh ECDHE)
    S->>C: ServerHello + pre_shared_key selected + key_share
    Note over C,S: Traffic keys = PSK + fresh (EC)DHE (forward-secret resumption)
    S->>C: {Finished}
    C->>S: {Finished} + Application Data
```

TLS 1.3 throws out Session IDs and the 1.2-style Session Ticket mechanism and replaces both with a
single concept: **Pre-Shared Keys (PSK)**. After a full handshake completes, the server can send
one or more `NewSessionTicket` messages (post-handshake, already encrypted), each containing an
opaque ticket that the client can present on a future connection as a **PSK identity** in its
ClientHello. If the server recognizes the ticket, both sides derive a fresh set of traffic keys
from that PSK **combined with a fresh ECDHE exchange** (this combination — PSK + fresh (EC)DHE —
is the mode actually recommended and widely deployed; PSK-only mode without fresh key exchange is
permitted by the spec but forfeits forward secrecy for that resumed session, so production TLS 1.3
deployments overwhelmingly use PSK-with-(EC)DHE).

Why this is cleaner than 1.2's split Session ID / Session Ticket story: it's **one mechanism**
(PSK) that naturally supports both server-side-stateful and stateless deployments (the ticket can
either be an index into server state or a self-encrypted blob, transparently to the client), and it
composes cleanly with 0-RTT (below), which has no clean equivalent in TLS 1.2 at all.

### 5.3.3 0-RTT and its replay-attack trade-off — be precise about this

> **In Plain English:** 0-RTT is like a courier who, holding yesterday's approved delivery slip,
> hands over the package the instant they arrive — without waiting for today's guard to confirm the
> slip is still valid and hasn't been photocopied by someone else. It's fast, but if an attacker
> photocopied that slip while it was in transit, the guard has no way to tell the real courier from
> the copy on first sight.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    Note over C: Holds PSK ticket from earlier session
    C->>S: ClientHello + pre_shared_key + early_data (0-RTT Application Data)
    Note over S: Server decrypts early data using PSK-derived key<br/>before any live confirmation of freshness
    S->>C: ServerHello + key_share + {EncryptedExtensions}
    S->>C: {Finished}
    C->>S: {Finished}
    Note over C,S: 0 additional round trips before first app data — but replayable
```

0-RTT lets a client that holds a valid PSK ticket send **application data in its very first
flight**, alongside the ClientHello, before the handshake completes or any fresh randomness has
been exchanged and confirmed. This is the fastest possible resumption — genuinely zero additional
round trips.

**The replay risk, stated precisely** (this is exactly what the Interview Questions section will
probe): 0-RTT data is encrypted using key material derived *purely from the PSK* (plus a limited
early-secret derivation) — critically, **before the server has had any chance to inject fresh,
server-chosen randomness into that specific key derivation and confirm the client is live in real
time.** An attacker who captures a legitimate 0-RTT ClientHello + early data on the wire can
**replay that exact same flight to the server again** (or to multiple server instances behind a
load balancer), and the server — if it doesn't defend against it — will decrypt and process it as a
second, valid request. This isn't a theoretical concern: **0-RTT data has no built-in
replay-protection at the TLS layer.** The TLS 1.3 spec is explicit that 0-RTT data should be
treated by the application as **at-most-once is not guaranteed** — it may be delivered zero, one,
or multiple times.

Consequences and mitigations, all of which are the application's responsibility, not TLS's:

- **Never put a non-idempotent operation in 0-RTT data.** A `POST /transfer-funds` sent as 0-RTT
  data can be replayed and executed twice by an attacker who simply re-sends the captured flight.
  A `GET /homepage` is comparatively harmless to replay.
- Servers can maintain a **replay cache** (e.g., of recently-seen ticket-age / obfuscated-ticket-age
  values or single-use ticket tracking) to reject a ticket used more than once — but this
  reintroduces server-side state, undermining part of the reason 0-RTT/PSK was attractive in the
  first place, and doesn't work cleanly across a distributed fleet without a shared cache.
- Some deployments restrict 0-RTT to **idempotent, GET-only, side-effect-free requests** at the
  application layer as the pragmatic mitigation, or disable 0-RTT entirely for anything
  transaction-sensitive.
- This is precisely why forward secrecy (Section 5.4) and replay-resistance are *different*
  properties: 0-RTT with PSK+(EC)DHE can still be forward-secret (fresh key material is mixed in
  once the handshake completes) while remaining replayable for that *first* flight of data — the
  two guarantees are orthogonal, and conflating them is a common mistake under interview pressure.

---

## 5.4 Forward Secrecy — Why Ephemeral Key Exchange Is Mandatory in TLS 1.3

> **In Plain English:** Imagine every letter you ever mailed was sealed with the same master key
> your landlord holds a copy of. If the landlord's copy is ever stolen, every letter you've ever sent
> — including ones from years ago — can be opened retroactively. Forward secrecy is like sealing each
> letter with a one-time key you burn immediately after sealing it: even if someone later steals your
> landlord's master key, it never unlocked anything, because the master key was only ever used to
> notarize the letter, never to seal it.

Chapter 2 covers Perfect Forward Secrecy (PFS) as a cryptographic property in the abstract; here's
the concrete TLS mechanics of why 1.3 made it non-optional.

In TLS 1.2's static RSA key exchange, the client encrypts the pre-master secret directly with the
server's long-term RSA public key. **Every session's confidentiality reduces to the same one
long-term private key.** If that private key is ever compromised — stolen, subpoenaed, extracted
from a poorly protected HSM, or broken by a future cryptanalytic advance — an attacker who has been
passively recording encrypted traffic **for years** can retroactively decrypt every single one of
those historical sessions, all at once. This isn't hypothetical: mass-surveillance threat models
(and, less dramatically, the reality that private keys eventually do leak via misconfiguration or
insider incidents) assume patient adversaries who record ciphertext today and wait for a key to
surface later.

Ephemeral (EC)DHE key exchange breaks that chain. Each handshake generates a **fresh, short-lived
key pair used only for that one session's key agreement**, and then discards it. The server's
long-term certified key is used only to *sign* the ephemeral exchange (proving it's the legitimate
server), never to directly protect the session's confidentiality. Compromise of the long-term
private key at some future point tells an attacker *nothing* about the ephemeral secret from a past
session, because that ephemeral secret was never derived from, or transmitted encrypted under, the
long-term key — it existed transiently in memory during the handshake and was thrown away. This is
exactly why TLS 1.3 **removed static RSA key exchange as an option entirely** rather than
deprecating it softly: a mode with no forward secrecy at all had no reason to keep existing once
faster ECDHE implementations made the ephemeral-exchange performance cost negligible.

Practical corollary worth stating in an interview: forward secrecy protects **past** sessions from
a **future** key compromise. It does nothing to protect a session whose ephemeral key is
compromised *during* that same session (e.g., a live memory-scraping attack), and it does nothing
to prevent an *active* MITM at handshake time if the attacker can already forge the server's
identity — forward secrecy is a confidentiality property layered on top of authentication, not a
replacement for it.

---

## 5.5 Renegotiation and Downgrade Attacks

> **In Plain English:** Renegotiation without binding is like letting someone slip into an ongoing
> phone call, start a brand-new "who is this" introduction mid-conversation, and have the other party
> simply assume the rest of the call is still with the original speaker. A downgrade attack is a
> different trick — quietly intercepting two fluent speakers' attempt to agree on a shared language
> and forcing them both to fall back to a weaker dialect neither actually needed to use.

### 5.5.1 The renegotiation flaw (CVE-2009-3555)

TLS 1.2 (and earlier) allowed either party to trigger **renegotiation** — starting a brand-new
handshake *inside* an already-established, encrypted TLS connection, to rotate keys or upgrade to
client certificate authentication mid-session, without tearing down the underlying TCP connection.

The flaw: the original renegotiation design had **no cryptographic binding between the old session
and the new one.** An attacker could open a TCP connection to a server, send some attacker-chosen
plaintext application data, then — before the victim's actual request arrived — trigger the server
to begin a *new* handshake and effectively splice the victim's subsequent legitimate request onto
the attacker's already-established connection prefix. The server would process both as if they came
from the same authenticated party, because nothing tied the identity established in the
renegotiated handshake back to what had (or hadn't) already happened on the connection. This
enabled a real, exploitable **prefix-injection MITM** against HTTPS — most famously demonstrated
against Twitter's account-settings endpoint in 2009. (This attack, and the broader family of
protocol-downgrade and injection attacks, gets full forensic treatment in Chapter 13 — the point to
retain here is *why the fix looks the way it does*.)

**The fix (RFC 5746)**: a `renegotiation_info` extension cryptographically binds each renegotiated
handshake to the Finished value of the *previous* handshake on that same connection, so a
renegotiation can no longer be spliced onto attacker-controlled connection state without detection.
TLS 1.3's more radical fix: **remove renegotiation from the protocol entirely.** Session-key updates
in 1.3 exist as a separate, much simpler primitive (`KeyUpdate`) that just rotates the current
traffic key without re-running an entire handshake state machine — deliberately narrower in scope
so it can't reintroduce the same class of bug.

### 5.5.2 Downgrade attacks and the downgrade sentinel

A **downgrade attack** is any attack where an on-path adversary manipulates the version/cipher
negotiation so that two parties who both support a strong protocol version end up talking a weaker,
more attackable one instead — by, for example, stripping the `supported_versions` extension from a
ClientHello, or interfering with retries so the client believes the server only supports TLS 1.0.

TLS 1.3 defends against this with a **downgrade sentinel**: when a TLS 1.3-capable server detects
that it's negotiating down to TLS 1.2 or TLS 1.1 *in a handshake where the client's
`supported_versions` extension indicated it also supports 1.3*, the server sets specific, fixed
bytes in the last 8 bytes of its `ServerHello.random` field (a reserved downgrade-signaling value,
different constants for "downgrading from 1.3" vs "downgrading from 1.2 to something older"). A
TLS 1.3-capable client checks for these sentinel values after receiving the ServerHello; if it sees
them despite having offered 1.3 support, it knows the negotiated lower version was **not** a
genuine mutual limitation but a sign of tampering, and **aborts the connection**. This turns a
silent, successful downgrade into a detectable, loud failure — the attacker can still force a
connection failure, but can no longer force a silent fallback to a version they can then attack.

---

## 5.6 ALPN, SNI, and ECH

> **In Plain English:** Picture arriving at a huge office building where the receptionist needs to
> know, before you even reach the front desk, which company you're visiting (SNI, said out loud in
> the lobby) and which language you'd like to conduct business in (ALPN, stated alongside). ECH is
> the receptionist handing you a sealed note in advance so you can whisper your actual destination
> without anyone else in the lobby overhearing which company you're really here to see.

These three extensions all solve "the server needs to know something about what the client wants
before/while the TLS layer completes" — but they trade off differently between functionality and
privacy.

### 5.6.1 ALPN (Application-Layer Protocol Negotiation)

Carried as an extension in the ClientHello, listing the application protocols the client is willing
to speak (e.g., `h2` for HTTP/2, `http/1.1`), in preference order. The server picks one and returns
its choice in `EncryptedExtensions` (TLS 1.3) or its own extension in ServerHello (TLS 1.2). This
lets protocol negotiation (HTTP/1.1 vs HTTP/2 vs HTTP/3-over-QUIC framing choices, etc.) happen
*inside* the TLS handshake itself, avoiding an extra round trip that would otherwise be needed to
negotiate the application protocol after the TLS connection is already up.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello + SNI="app.example.com" (cleartext) + ALPN=[h2, http/1.1]
    Note over S: Server picks cert for app.example.com<br/>and picks h2 from the ALPN list
    S->>C: ServerHello / {EncryptedExtensions: ALPN=h2}
    Note over C,S: Both SNI selection and protocol negotiation<br/>finished inside the handshake, zero extra round trips
```

Once ALPN settles which application protocol wins, Go's `crypto/tls` exposes that negotiated choice
on the completed connection, which is useful for confirming in code that a handshake actually landed
on `h2` rather than silently falling back to `http/1.1`:

```go
conn, err := tls.Dial("tcp", "example.com:443", &tls.Config{
    NextProtos: []string{"h2", "http/1.1"},
})
if err != nil {
    log.Fatal(err)
}
defer conn.Close()
fmt.Println("negotiated ALPN protocol:", conn.ConnectionState().NegotiatedProtocol)
```

### 5.6.2 SNI (Server Name Indication) and its privacy problem

A single IP address commonly hosts many different HTTPS sites/services (virtual hosting) — a
TLS-terminating load balancer or reverse proxy needs to know **which certificate to present**
before it can even start the handshake, but it doesn't know which of its hundreds of hosted
domains the client wants until the client tells it. SNI solves this: the client includes the
target hostname in cleartext in its ClientHello, and the server uses it to select the correct
certificate to send back.

The privacy problem is exactly what "in cleartext" implies: **SNI reveals the destination hostname
to every passive observer on the network path, even though the rest of the TLS session is fully
encrypted.** A censor, an ISP, or a network-level adversary can see that a client connected to
`whistleblower-news.example` even if they can never read a single byte of the actual page content —
because that hostname traveled unencrypted in the very first packet of the handshake, before any
encryption key existed. This matters a lot in practice: TLS's core promise ("only the two endpoints
can read the exchange") turns out to have a metadata-shaped hole in it that's been exploitable for
network-level censorship and traffic analysis since SNI's introduction.

### 5.6.3 ECH (Encrypted Client Hello)

ECH closes that hole by encrypting the sensitive parts of the ClientHello — most importantly the
real target SNI — under a public key that the client obtains **in advance**, out-of-band, typically
via a DNS HTTPS/SVCB resource record published by the hosting provider. Mechanically:

1. The client fetches the target's **ECH configuration** (containing a public key and cipher
   suite for ECH) via DNS, ahead of connecting.
2. The client constructs two ClientHellos: an **outer ClientHello** with a generic/cover SNI (often
   a shared, innocuous name used across many sites on the same front-door infrastructure, e.g. a
   CDN's own domain), and an **inner ClientHello** containing the *real* SNI and the client's actual
   handshake parameters.
3. The inner ClientHello is encrypted (HPKE — Hybrid Public Key Encryption) using the ECH public
   key, and embedded as an extension inside the outer, cleartext ClientHello.
4. The TLS-terminating server (which holds the corresponding ECH private key) decrypts the inner
   ClientHello and proceeds the handshake using the real parameters; a passive observer only ever
   sees the generic outer SNI.

```mermaid
sequenceDiagram
    participant C as Client
    participant DNS as DNS (HTTPS/SVCB record)
    participant S as Front-door Server
    C->>DNS: Resolve ECH config for target (ahead of connecting)
    DNS->>C: ECH public key + cipher suite
    Note over C: Build inner ClientHello (real SNI) + outer ClientHello (cover SNI)<br/>Encrypt inner with HPKE under ECH public key
    C->>S: Outer ClientHello (cover SNI, cleartext) + encrypted inner ClientHello extension
    Note over S: Decrypts inner ClientHello with ECH private key<br/>Proceeds handshake using real SNI/params
    S->>C: ServerHello ... (handshake continues as normal)
    Note over C,S: Passive observer only ever saw the generic cover SNI
```

This works cleanly with the "many sites behind one CDN/front door" deployment pattern precisely
because the *outer* SNI can legitimately be the same shared value across many different backend
sites — the front-door infrastructure can route based on the decrypted inner SNI once ECH is
unwrapped, without needing the real hostname to ever appear in cleartext on the network. ECH is
still an evolving, incrementally-deployed standard (interoperability depends on both the resolver
path supporting the relevant DNS record type and every middlebox on path tolerating an unfamiliar
extension) — worth flagging in an interview as "directionally where the protocol is going" rather
than "universally deployed today."

### 5.6.4 Mutual TLS (mTLS) — the handshake when the client authenticates too

Everything in Sections 5.2 and 5.7 covers the server proving its identity to the client. **mTLS**
adds a mirror-image step: the server also demands and validates a certificate from the client,
turning the one-way trust check into a two-way one — the mechanism most service-mesh and
zero-trust internal-network designs rely on.

> **In Plain English:** Ordinary TLS is a bouncer checking the venue's own credentials are legit
> before letting a guest in — the guest never has to prove anything. mTLS is the same bouncer also
> demanding the guest's ID at the door: nobody gets in, in either direction, without showing papers
> the other side actually trusts.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: ClientHello + key_share
    S->>C: ServerHello + key_share
    S->>C: {Certificate} (server's chain)
    S->>C: {CertificateRequest} (server demands a client cert)
    S->>C: {CertificateVerify}, {Finished}
    C->>S: {Certificate} (client's chain)
    C->>S: {CertificateVerify} (proves client holds the private key)
    C->>S: {Finished} + Application Data
    Note over C,S: Both sides now cryptographically authenticated
```

Enabling mTLS on the server side in Java means requiring, not just requesting, a client certificate:

```java
SSLContext ctx = SSLContext.getInstance("TLSv1.3");
ctx.init(keyManagers, trustManagers, null);
SSLEngine engine = ctx.createSSLEngine();
engine.setUseClientMode(false);
engine.setNeedClientAuth(true); // reject handshakes with no valid client cert
```

The Go equivalent on the server side pairs `ClientAuth: tls.RequireAndVerifyClientCert` with a
`ClientCAs` pool the presented certificate must chain to:

```go
cfg := &tls.Config{
    ClientAuth: tls.RequireAndVerifyClientCert,
    ClientCAs:  clientCAPool, // x509.CertPool trusted to sign client certs
    MinVersion: tls.VersionTLS13,
}
srv := &http.Server{Addr: ":8443", TLSConfig: cfg}
```

---

## 5.7 Full Annotated Packet-Level Walkthrough — One Complete TLS 1.3 Handshake

> **In Plain English:** Everything so far has been the theory of the negotiation; this section is
> the equivalent of standing behind a one-way mirror with a court stenographer, watching the actual
> exchange happen frame by frame — every field, every byte region, in the exact order it crosses the
> wire, so the abstract handshake description finally has a concrete, inspectable shape.

This section walks a single real handshake, message by message, describing exactly what you'd see
in Wireshark's packet list and byte pane at each step, field by field, in the order bytes actually
appear on the wire.

**[Wireshark capture placeholder — Frame 1: ClientHello]**
Annotated as follows: Wireshark's protocol tree shows `Transmission Control Protocol` →
`Transport Layer Security` → `TLSv1.3 Record Layer: Handshake Protocol: Client Hello`. Expanding it:

```
TLS Record Layer
  Content Type: Handshake (22)
  Version: TLS 1.0 (0x0301)          <-- legacy record-layer version, always 1.0 for compatibility
  Length: <record length>
Handshake Protocol: Client Hello
  Handshake Type: Client Hello (1)
  Length: <handshake length>
  Version: TLS 1.2 (0x0303)          <-- legacy_version field, masquerading as 1.2 (Section 5.1)
  Random: <32 bytes, client_random>  <-- fresh random nonce, mixed into every derived secret
  Session ID Length: 32
  Session ID: <32 bytes>             <-- "compatibility" session ID, not used for real 1.2-style
                                          resumption in a 1.3 handshake; sent purely so middleboxes
                                          see a ClientHello shape they recognize
  Cipher Suites Length: <n>
  Cipher Suites: TLS_AES_128_GCM_SHA256, TLS_AES_256_GCM_SHA384, TLS_CHACHA20_POLY1305_SHA256, ...
  Compression Methods: null (0x00)   <-- always null in 1.3; compression is gone (Section 5.1)
  Extensions:
    server_name (SNI): "example.com"                     <-- cleartext (Section 5.6.2)
    supported_versions: TLS 1.3, TLS 1.2                  <-- the real version list
    supported_groups: x25519, secp256r1, secp384r1
    key_share: x25519, <32-byte public key>               <-- the ECDHE guess (Section 5.2.2)
    signature_algorithms: ecdsa_secp256r1_sha256, rsa_pss_rsae_sha256, ...
    application_layer_protocol_negotiation: h2, http/1.1  <-- ALPN
    psk_key_exchange_modes: psk_dhe_ke                    <-- present only if resuming
    pre_shared_key: <ticket identity, obfuscated age>      <-- present only if resuming (0-RTT/PSK)
```

**[Wireshark capture placeholder — Frame 2: ServerHello + first encrypted messages]**
Annotated as follows: because TLS 1.3 encrypts everything from `EncryptedExtensions` onward,
Wireshark (without a decryption key loaded) shows `ServerHello` in cleartext, followed by a single
opaque blob labeled `Application Data` — this is actually the encrypted handshake continuation, and
Wireshark cannot show you its internal structure unless it has been given the session's traffic
secrets. With `SSLKEYLOGFILE` loaded (Section 5.8), Wireshark decrypts it in place and displays:

```
Handshake Protocol: Server Hello
  Version: TLS 1.2 (0x0303)                    <-- legacy_version again
  Random: <32 bytes, server_random>
    (last 8 bytes checked by client for the downgrade sentinel — Section 5.5.2)
  Session ID Echo: <32 bytes, echoed back>
  Cipher Suite: TLS_AES_128_GCM_SHA256          <-- server's selection
  Compression Method: null
  Extensions:
    supported_versions: TLS 1.3                <-- confirms real negotiated version
    key_share: x25519, <32-byte server public key>   <-- ECDHE now complete both directions

--- everything below is encrypted under handshake traffic secrets, decrypted here via keylog ---

Handshake Protocol: Encrypted Extensions
    application_layer_protocol_negotiation: h2      <-- ALPN result, now hidden from passive observers
    server_name (ack, empty)
Handshake Protocol: Certificate
    Certificate Request Context: <empty for server cert>
    Certificate List: [leaf cert, intermediate cert, ...]   <-- full chain, now encrypted (5.1.1)
Handshake Protocol: Certificate Verify
    Signature Algorithm: ecdsa_secp256r1_sha256
    Signature: <signature over full transcript hash>
Handshake Protocol: Finished
    Verify Data: <HMAC over transcript, keyed by handshake traffic secret>
```

**[Wireshark capture placeholder — Frame 3: Client Finished + application data]**
Annotated as follows: a short encrypted record from the client, decrypted via keylog to show:

```
Handshake Protocol: Finished
    Verify Data: <HMAC over full transcript including server's Finished>

--- immediately followed in the same or next TCP segment by ---

Application Data Protocol: <encrypted HTTP/2 or HTTP/1.1 request, under application traffic keys>
```

At this point Wireshark's `Follow > TLS Stream` view, once the keylog file is loaded, reconstructs
the actual HTTP request/response bytes exchanged over the connection — the moment where "TLS deep
dive" and "application-layer traffic" finally meet, and where you can visually confirm the entire
chain: cleartext ClientHello/ServerHello and SNI, encrypted certificate and Finished messages, then
encrypted application data — exactly matching the message-by-message description in Section 5.2.2.

**[Wireshark capture placeholder — NewSessionTicket, post-handshake]**
Annotated as follows: one or more additional encrypted records arrive from the server shortly after
the handshake completes, decrypting to `Handshake Protocol: New Session Ticket`, containing a
`ticket_lifetime`, `ticket_age_add` (a random obfuscation value added to the ticket's age when
presented later, so passive observers can't correlate ticket reuse across connections by watching
raw age values), and the opaque `ticket` blob itself (Section 5.3.2) — this is what a returning
client will present as a PSK identity on its next connection.

---

## 5.8 Hands-on Exercise

**Goal**: capture a real TLS 1.3 handshake, decrypt it with the negotiated session secrets, and
annotate every message yourself — turning Section 5.7's description into something you've actually
seen on your own machine.

1. **Set up the keylog environment variable.** Most browsers (Chrome, Firefox) and TLS tooling
   (curl with a suitable build, OpenSSL `s_client`) honor the `SSLKEYLOGFILE` environment variable:
   whenever a TLS session's secrets are derived, the client writes the corresponding
   `CLIENT_RANDOM <client_random> <master_secret>` (TLS 1.2) or the TLS 1.3-specific labeled
   secrets (`CLIENT_HANDSHAKE_TRAFFIC_SECRET`, `SERVER_HANDSHAKE_TRAFFIC_SECRET`,
   `CLIENT_TRAFFIC_SECRET_0`, `SERVER_TRAFFIC_SECRET_0`, `EXPORTER_SECRET`) to a file you specify.
   Set it before launching the browser/tool: e.g. `SSLKEYLOGFILE=~/tls-keys.log`. **Treat this file
   as highly sensitive** — anyone with it can decrypt every session it logs; only ever use it in a
   controlled lab/test environment, never against production traffic.
2. **Start a Wireshark capture** on the relevant network interface (or loopback, if testing
   locally), filtered to `tcp.port == 443` (or your test server's port) to keep the capture focused.
3. **Point Wireshark at the keylog file**: Preferences → Protocols → TLS → "(Pre)-Master-Secret log
   filename" → select the file from step 1. Wireshark will start decrypting matching sessions live.
4. **Generate a fresh connection** — visit a test HTTPS site in the instrumented browser, or run
   `curl -v --tlsv1.3 https://example.com` against a server you control. Prefer a connection you
   fully own end-to-end for a first pass, so you can also inspect server-side logs/config.
5. **Stop the capture and walk the frames in order**, matching each one against Section 5.2.2 and
   Section 5.7: identify the ClientHello and note its cleartext SNI, cipher suite list, and
   `key_share`; identify the ServerHello and check the last 8 bytes of `server_random` against the
   downgrade-sentinel values (Section 5.5.2) — they should be absent/zero for a clean, non-downgraded
   1.3 handshake; use `Follow > TLS Stream` to confirm the decrypted Certificate, CertificateVerify,
   and Finished messages appear in the order described.
6. **Force a resumption** by reconnecting to the same server within the ticket lifetime (reload the
   page, or re-run `curl` against a server that issues session tickets) and capture again. Compare
   the second ClientHello against the first: it should now carry a `pre_shared_key` extension and
   (if 0-RTT is enabled server-side) an `early_data` extension, and you should see the client's
   first application-data record appear **before** the handshake's Finished messages complete —
   visually confirming the 0-RTT round-trip savings, and the exact window where replay risk
   (Section 5.3.3) lives.
7. **Optional stretch goal**: capture a TLS 1.2 handshake against a server/client pair still
   supporting it (or force it with `curl --tlsv1.2`), and diff the frame sequence against your 1.3
   capture side by side — you should be able to point at the extra round trip and the cleartext
   Certificate message directly in your own two captures, rather than taking Sections 5.1–5.2 on
   faith.

---

## 5.9 Interview Questions

### Q1 (Junior/Senior boundary): "What's the difference between TLS and SSL, and which should I say in an interview?"

**Model answer**: "SSL is the deprecated predecessor protocol — SSL 2.0 and 3.0 both have known,
serious vulnerabilities (SSL 3.0 is the one broken by POODLE, covered in Chapter 13) and shouldn't
be enabled anywhere. TLS is the IETF-standardized successor, currently at TLS 1.2 and 1.3 in real
deployment, with 1.0 and 1.1 formally deprecated by browsers and standards bodies. People still say
'SSL certificate' and 'SSL termination' colloquially because the terminology stuck around
historically, but the actual protocol running today is TLS. I'd say 'TLS' precisely in a technical
discussion, and not correct someone for saying 'SSL cert' casually, but if asked directly I'd be
clear that SSL itself is retired."

### Q2 (Senior): "Walk me through a full TLS 1.3 handshake."

**Model answer**: "The client sends a ClientHello that already includes an ECDHE key share — it
guesses the group the server prefers, usually x25519, and sends its ephemeral public key for that
group right away, along with supported cipher suites, signature algorithms, and extensions like
SNI and ALPN. The server responds with a ServerHello containing its own key share for the same
group, plus its chosen cipher suite. At that point both sides can independently compute the same
shared secret from the ECDHE exchange, and derive handshake traffic keys immediately — before
anything else is sent. Everything after that — EncryptedExtensions, the server's Certificate chain,
a CertificateVerify signature over the transcript, and the server's Finished message — is encrypted
under those handshake keys. The client verifies the certificate chain, verifies the CertificateVerify
signature, verifies the server's Finished MAC to confirm the transcript wasn't tampered with, derives
its own application traffic keys, and sends its own Finished message — and it can start sending
actual application data in that same flight. So the whole thing completes in one round trip, versus
two in TLS 1.2, because moving the key exchange to the very first message lets both sides derive
keys immediately instead of waiting for a second round trip to exchange key material."

### Q3 (Senior/Staff): "Why does TLS 1.3 encrypt the Certificate message when TLS 1.2 didn't?"

**Model answer**: "It's not a bolt-on privacy feature, it falls directly out of the handshake
restructuring. In TLS 1.2, the two round trips are needed partly because the key exchange itself
spans two flights — the server sends its key exchange material, then the client sends its own, and
only after both are in does either side have a shared secret. The certificate has to be sent before
that shared secret exists, so it's necessarily in the clear. TLS 1.3 moves the entire ECDHE exchange
into the very first ClientHello/ServerHello pair, so a shared secret — and from it, handshake
traffic keys — exists immediately after the ServerHello. Once those keys exist, there's no reason
not to encrypt everything that follows, including the certificate. The side benefit is real and
intentional: in TLS 1.2, anyone passively sniffing the wire could read which certificate — and
therefore which service — a client was connecting to, even on an otherwise 'encrypted' connection.
TLS 1.3 removes that leak as a natural consequence of the redesign, though the SNI field in the
ClientHello itself is a separate, still-cleartext leak of the same kind, which is what ECH is
trying to close."

### Q4 (Staff): "What's the actual security trade-off of enabling 0-RTT?"

**Model answer**: "0-RTT lets a returning client send application data in its very first flight,
using key material derived from a previously issued PSK, before any fresh handshake completes or
any live confirmation happens that this isn't a replay. The concrete risk is that 0-RTT data has no
built-in replay protection — an attacker who captures that first flight on the wire can resend the
exact same bytes to the server again, or to other instances behind a load balancer, and the server
has no cryptographic way to distinguish a legitimate retransmission from a malicious replay unless
it implements its own defenses, like a single-use ticket cache. The spec is explicit that 0-RTT data
should be treated as 'might be delivered more than once.' So the trade-off is: you save a full round
trip of latency, at the cost of losing the guarantee that any given piece of 0-RTT data was only
processed once. The mitigation is entirely at the application layer — you only put idempotent,
side-effect-free operations in 0-RTT data, or you maintain a replay cache at the cost of
reintroducing server-side state, which was part of what you were trying to avoid by using
tickets in the first place. It's a legitimate trade-off for something like a GET for a static asset;
it's not a trade-off I'd accept for anything transactional."

### Q5 (Senior): "Explain forward secrecy in terms of what specifically it protects against, and what it doesn't."

**Model answer**: "Forward secrecy means that even if an attacker later obtains the server's
long-term private key, they cannot use it to decrypt TLS sessions that were recorded in the past,
because each session's actual encryption keys were derived from an ephemeral key pair generated
just for that session and then discarded — the long-term key was only ever used to sign the
ephemeral exchange, never to directly encrypt anything. TLS 1.3 makes this mandatory by removing
static RSA key exchange entirely; everything uses ECDHE now. What it doesn't protect against: it
doesn't help if the ephemeral key is compromised during the session itself, for example via a
memory-scraping attack while the handshake is live — that specific session is still exposed. And it
doesn't substitute for authentication — if an attacker can forge or steal a valid certificate and
run an active MITM at handshake time, forward secrecy doesn't stop that, because the attacker is
generating their own fresh ephemeral keys for their own fraudulent session. Forward secrecy is
specifically about protecting historical confidentiality against future key compromise — nothing
more, nothing less."

### Q6 (Staff): "A client and server both support TLS 1.3, but a captured handshake shows them negotiating TLS 1.2. How do you determine whether that's benign or an attack?"

**Model answer**: "I'd check the ServerHello's random field, specifically the last 8 bytes. TLS 1.3
defines a downgrade sentinel: if a server that's TLS 1.3-capable sees a client's
supported_versions extension advertising 1.3, but ends up negotiating 1.2 or lower — because
something on the path stripped that extension or otherwise interfered — the server is required to
set specific fixed bytes in that field. If I see those sentinel bytes present, that's the server
itself flagging 'I would have gone to 1.3, something forced this down' — which means it's not a
benign compatibility fallback, it's evidence of tampering, and a 1.3-aware client should have
already aborted rather than complete that handshake. If those sentinel bytes are absent and the
version genuinely reflects what both endpoints advertised as their actual maximum support — say,
one of them is a legacy client that genuinely never sent a 1.3 supported_versions extension at all
— that's a real capability mismatch, not an attack. So the sentinel bytes are the actual, checkable
signal; I wouldn't just infer intent from the negotiated version alone."

### Q7 (Principal): "You're designing TLS termination for a new multi-tenant CDN edge platform. Do you enable 0-RTT by default, and how do you decide?"

**Model answer**: "I wouldn't enable it by default platform-wide — I'd expose it as an opt-in,
per-route or per-origin control, because the replay risk isn't something the platform can safely
absorb on behalf of every tenant's workload without knowing what's behind each route. For static
asset delivery, cached GET responses, anything read-only and idempotent, 0-RTT is close to free
latency savings with essentially no downside — I'd default it *on* for routes explicitly classified
as cacheable/idempotent, since that classification usually already exists for caching purposes
anyway. For anything that reaches an origin capable of mutating state — API routes, anything doing
a POST/PUT/DELETE, payment or auth flows — I'd default it off, and require an explicit,
documented opt-in with a warning about the replay semantics, because a tenant's engineering team is
the only party that actually knows whether their specific endpoint is safe to receive duplicate
requests. I'd also want the platform to offer an anti-replay cache as a value-add for tenants who
want 0-RTT on less-clearly-idempotent routes, accepting the operational cost of that shared state,
rather than making every tenant build their own. The core design principle: 0-RTT is a
per-application-semantics decision disguised as a TLS configuration flag, and a platform shouldn't
make that decision silently on behalf of tenants who haven't reasoned about it."

### Q8 (Principal): "How does SNI's cleartext hostname leak interact with your threat model for a privacy-sensitive service, and what would you actually deploy today to address it?"

**Model answer**: "SNI leaking the destination hostname means that even with perfect TLS
encryption of content, a network-level observer — an ISP, a national censor, anyone with a passive
tap — can build a record of which specific hostnames a given client connected to, which is
sometimes exactly the information a privacy-sensitive service most needs to protect, independent of
the page content itself. The theoretically correct fix is Encrypted Client Hello: the real SNI
travels encrypted inside an inner ClientHello, under a key fetched in advance via DNS, while
observers only see a generic, shared outer SNI. The honest answer on 'what I'd deploy today' is
that I'd check current client and middlebox support carefully before treating ECH as a solved
problem platform-wide — support has been rolling out incrementally and depends on the client
resolving the right DNS record type and nothing on path mangling the extension. In the meantime,
practical mitigations I'd actually ship: putting the sensitive service behind shared CDN
infrastructure where many unrelated sites share the same front-door SNI, so the SNI alone doesn't
distinguish which backend service was reached, is a partial, deployable-today mitigation. I'd frame
this to stakeholders honestly as defense-in-depth against a metadata leak, not full closure of it,
until ECH support is broad enough to rely on as the primary control."

---

## 5.10 Threat Modeling

| TLS mechanism | What it's supposed to guarantee | What breaks if bypassed or misconfigured | Where covered in depth |
|---|---|---|---|
| Version negotiation + downgrade sentinel | Both parties actually get the strongest mutually-supported protocol version | Silent downgrade to TLS 1.0/1.1 or weak cipher suites reopens historical protocol attacks (BEAST, POODLE, Logjam) that modern versions were designed to close | Chapter 13 (named attack catalog) |
| ECDHE ephemeral key exchange (forward secrecy) | Past sessions stay confidential even after a future long-term key compromise | If static RSA key exchange is still permitted/negotiated (legacy config, TLS 1.2 misconfiguration), one leaked private key retroactively decrypts every recorded past session | Chapter 2 (PFS fundamentals), Section 5.4 |
| Renegotiation binding (RFC 5746) / removal in 1.3 | A mid-session handshake can't be spliced onto attacker-controlled connection state | Absent the fix, prefix-injection MITM lets an attacker inject requests that appear to come from an authenticated victim session | Chapter 13 |
| Certificate + CertificateVerify | The party on the connection actually possesses the private key for the identity it's claiming | If validation is skipped, weakened (e.g., accepting self-signed certs "temporarily"), or the trust store is poisoned, the entire authentication guarantee collapses and MITM becomes trivial | Chapter 1 (trust fundamentals), Chapter 4 (validation/revocation) |
| Session tickets / PSK resumption | Faster reconnection without repeating the full asymmetric handshake | A stolen or brute-forceable ticket-encryption key lets an attacker forge or decrypt tickets, effectively resurrecting old session state without re-authenticating | Section 5.3, Chapter 13 |
| 0-RTT early data | Zero-round-trip resumption for returning clients | No built-in replay protection — captured 0-RTT flights can be replayed against the server (or multiple fleet instances) and processed more than once if the application isn't idempotent | Section 5.3.3 |
| SNI (cleartext) | Server selects the correct certificate for virtual hosting | Passive network observers learn every destination hostname a client visits, even over an otherwise fully encrypted connection — a metadata/privacy leak, not a confidentiality break of content | Section 5.6.2 |
| ECH | Hides the real SNI from passive observers | Incomplete deployment (client/resolver/middlebox support gaps) means the protection is inconsistent — falling back silently to cleartext SNI without the operator or user realizing coverage is partial | Section 5.6.3 |

---

## Summary

- TLS 1.3's improvements are mostly *removals*: static RSA key exchange, renegotiation, custom DH
  groups, and compression are all gone, and each removal closes an entire historical attack family
  rather than just hardening a configuration default.
- TLS 1.3 collapses the handshake to 1-RTT by sending the ECDHE key share in the very first
  ClientHello, which lets both sides derive handshake keys before the Certificate message is ever
  sent — that's *why* the Certificate can now be encrypted, not a separate feature.
- Session resumption moved from TLS 1.2's split Session ID (stateful) / Session Ticket (stateless)
  model to a single, unified PSK-based mechanism in TLS 1.3, which also enables 0-RTT.
- 0-RTT trades a full round trip of latency for a specific, well-documented replay risk — 0-RTT
  data has no built-in at-most-once guarantee, so only idempotent operations belong in it.
- Forward secrecy — mandatory via ephemeral ECDHE in TLS 1.3 — protects *past* sessions from a
  *future* long-term key compromise; it says nothing about live-session compromise or active MITM
  at handshake time.
- The renegotiation vulnerability (CVE-2009-3555) is why TLS 1.3 removed renegotiation outright
  rather than patching it again; the downgrade sentinel in `ServerHello.random` is how TLS 1.3
  makes silent version downgrade detectable instead of exploitable.
- SNI leaks the destination hostname in cleartext even over an otherwise fully encrypted
  connection; Encrypted Client Hello (ECH) is the emerging, not-yet-universal fix.
- Every mechanism in this chapter has a corresponding failure mode if bypassed or misconfigured —
  the Threat Modeling table above is the fast-recall version; Chapter 13 is the full forensic
  treatment of the named attacks (POODLE, BEAST, Bleichenbacher, ROBOT, Logjam, CRIME, Heartbleed)
  this chapter only gestured at.

**Next**: [Chapter 6 — Enterprise PKI Platforms](../part04-enterprise-pki/06-enterprise-pki-platforms.md)
moves from the wire protocol to the infrastructure that issues, manages, and rotates the
certificates TLS depends on — ADCS, EJBCA, Vault, cloud CAs, and how to choose between them.
