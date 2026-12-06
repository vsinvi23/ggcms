# Chapter 2 — Cryptography Deep Dive

> Status: ✅ Full content.
>
> Chapter 1 established *why* PKI exists: asymmetric cryptography solves the shared-secret
> bootstrap problem but introduces a smaller one — proving a public key genuinely belongs to a
> claimed identity. This chapter grounds that claim in the actual mathematics, at the depth an
> interviewer actually probes: not "can you recite RSA," but "do you understand *why* each
> algorithm choice was made, what breaks it, and how you'd plan around the next one that will."

---

## 2.1 Symmetric vs Asymmetric — Why PKI Specifically Needs Asymmetric

> **In Plain English:** Symmetric crypto is like a single house key you and a friend both need a
> copy of — great once you both have it, but you have to meet up safely first to make the copy.
> Asymmetric crypto is like a locked mailbox with a slot: anyone can drop a letter in (the public
> key), but only the person with the physical key (the private key) can open it and read what's
> inside. PKI is built on that mailbox idea, because a certificate is really just a name tag glued
> to a publicly known mailbox slot, vouched for by someone everyone trusts.

**Symmetric cryptography** (AES, ChaCha20) uses one key for both encryption and decryption. It is
fast, well understood, and — this is the part worth stating precisely in an interview — **not
broken in any way**. AES-256 is not the weak link in any modern breach. The problem was never the
math; it was distribution, exactly as Chapter 1 argued: both parties must already possess the same
key, and getting it there safely requires a channel that doesn't yet exist.

**Asymmetric cryptography** (RSA, ECC) uses a mathematically related key *pair*: a private key
that never leaves its owner, and a public key that can be broadcast openly. The relationship
between the two is built on a *trapdoor function* — a problem that's computationally easy in one
direction and effectively impossible in the other, unless you hold a specific secret (the private
key):

- **RSA's trapdoor**: multiplying two large primes together is fast; factoring the product back
  into those primes is (currently) infeasible at sufficient key sizes.
- **ECC's trapdoor**: multiplying a point on an elliptic curve by an integer (scalar multiplication)
  is fast; recovering that integer from the resulting point (the discrete log problem on the
  curve) is (currently) infeasible.

Neither operation is "encryption" or "signing" in isolation — they're one-way math problems that
signature and key-exchange protocols are built on top of.

**Why PKI specifically requires the asymmetric kind, not just "more crypto":** a certificate binds
an *identity* to a *public key*. That only makes sense if the key can be published without
compromising anything — which is only true of the public half of an asymmetric pair. You cannot
build a certificate around a symmetric key, because publishing it (which a certificate necessarily
does — it's meant to be handed to anyone) would hand out the ability to decrypt and forge
everything the key protects. The entire certificate model — "here is a public value, trust that it
belongs to this name" — is only coherent because asymmetric cryptography created a public value
that's safe to publish in the first place.

In practice, PKI-secured protocols (TLS being the canonical example) use *both*: asymmetric crypto
for authentication and initial key exchange (the part that needs public verifiability), then
switch to symmetric crypto (AES/ChaCha20) for the actual bulk data because it's orders of magnitude
faster. This hybrid pattern — asymmetric to establish trust and a session key, symmetric to do the
heavy lifting — appears everywhere in this book and is worth having ready as a one-line answer:
**"asymmetric crypto for identity and key agreement, symmetric crypto for throughput."**

The setup code makes the contrast concrete: a symmetric key is a single generated secret meant to
stay hidden, while an asymmetric key generator hands back a *pair* whose public half is designed to
be handed out.

```java
// Symmetric: one shared key for both encrypt and decrypt
KeyGenerator aesGen = KeyGenerator.getInstance("AES");
aesGen.init(256);
SecretKey aesKey = aesGen.generateKey(); // must reach the other party through a secure channel

// Asymmetric: a key PAIR — public half safe to publish, private half never leaves its owner
KeyPairGenerator rsaGen = KeyPairGenerator.getInstance("RSA");
rsaGen.initialize(2048);
KeyPair rsaPair = rsaGen.generateKeyPair();

KeyPairGenerator ecGen = KeyPairGenerator.getInstance("EC");
ecGen.initialize(new ECGenParameterSpec("secp256r1")); // P-256
KeyPair ecPair = ecGen.generateKeyPair();
```

---

## 2.2 RSA — Intuition, Key Sizes, and Weaknesses

> **In Plain English:** Imagine a padlock you can snap shut with your fingers but that needs a
> special key to open — anyone can walk up and click it shut (the public operation), but only you
> hold the key that opens it (the private operation). RSA builds that padlock out of really big
> numbers instead of metal: multiplying two huge secret prime numbers together is the "click it
> shut" step, and pulling those two primes back apart is deliberately, monstrously hard unless you
> already know one of them — that's what keeps the padlock closed to everyone but you.

### How it works, at the level an interview actually needs

RSA key generation: pick two large random primes *p* and *q*, compute *n = p·q* (the modulus).
Choose a public exponent *e* (almost always 65537 in practice). Compute the private exponent *d*
such that *d* is the modular inverse of *e* with respect to *(p-1)(q-1)*. The public key is
*(n, e)*; the private key is *(n, d)* — and critically, *p* and *q* themselves must be discarded
securely or protected, because anyone who recovers them can derive *d*.

- **Sign**: raise the message hash to the power *d*, mod *n*. Only the private-key holder can do
  this efficiently.
- **Verify**: raise the signature to the power *e*, mod *n*, and check it matches the hash. Anyone
  can do this — *e* is public.

```
Signer (holds private key d)              Verifier (holds public key e, n)
------------------------------             --------------------------------
1. message
2. HASH(message) -> h
3. signature = h^d mod n  ------------->   4. receives message + signature
                                            5. recomputes h' = HASH(message)
                                            6. checks h'' = signature^e mod n
                                            7. h'' == h'  ->  signature valid
```

```mermaid
sequenceDiagram
    participant S as Signer (private key d)
    participant V as Verifier (public key e, n)
    S->>S: h = HASH(message)
    S->>S: signature = h^d mod n
    S->>V: message + signature
    V->>V: h' = HASH(message)
    V->>V: h'' = signature^e mod n
    alt h'' == h'
        V->>V: Signature valid — message untampered
    else h'' != h'
        V->>V: Signature invalid — reject
    end
```

The same seven steps look like this with `java.security.Signature`, which handles the
hash-then-private-key-operation and public-key-operation-then-compare pairing internally:

```java
KeyPair pair = KeyPairGenerator.getInstance("RSA").generateKeyPair();

Signature signer = Signature.getInstance("SHA256withRSA");
signer.initSign(pair.getPrivate());
signer.update(certBody);          // byte[] of the data being signed
byte[] signature = signer.sign(); // hash, then raise to d mod n

Signature verifier = Signature.getInstance("SHA256withRSA");
verifier.initVerify(pair.getPublic());
verifier.update(certBody);
boolean valid = verifier.verify(signature); // raises signature to e mod n, compares to hash
```

The security rests entirely on the fact that factoring *n* back into *p* and *q* is computationally
infeasible for large enough *n* — nobody has demonstrated an efficient classical factoring
algorithm, though the *record* factored modulus keeps creeping up as compute and algorithms improve
(the General Number Field Sieve is the best known classical approach, and it's sub-exponential, not
polynomial — meaning it gets harder fast as key size grows, but not *impossibly* hard the way a
truly exponential problem would).

### Key sizes

| Key size | Status (2026) | Typical use |
|---|---|---|
| 1024-bit | **Deprecated / broken for practical purposes** — considered factorable by well-resourced adversaries; banned by all major trust stores and CA/Browser Forum baseline requirements | Legacy systems only; a finding in any audit |
| 2048-bit | **Current minimum baseline** — CA/Browser Forum minimum for publicly trusted certs; still considered secure for the medium term | Default for most TLS server certs, most enterprise PKI |
| 3072-bit | Higher assurance / longer validity horizons | Root CAs, long-lived code-signing certs, some government profiles |
| 4096-bit | High assurance, notably slower | Root CAs, HSM-backed signing keys, environments prioritizing margin over performance |

The size jump matters because RSA security doesn't scale linearly with key size — but the
*performance cost* does scale worse than linearly (signing/verification time grows faster than key
size), which is exactly why nobody defaults to 4096-bit for high-volume TLS termination: the
security margin gained over 2048-bit isn't the bottleneck for most threat models, but the CPU cost
on every handshake is real at scale.

### Known weaknesses (the part interviewers actually probe)

1. **Padding oracle attacks / Bleichenbacher's attack (1998, and its many descendants — ROBOT in
   2017)**: RSA as a raw trapdoor function is deterministic and malleable, so it's never used
   directly on a message — it needs padding (PKCS#1 v1.5 historically, OAEP for encryption today).
   Bleichenbacher showed that if a server distinguishes "padding was valid" from "padding was
   invalid" in its error responses or timing, an attacker can use that oracle to incrementally
   decrypt ciphertext or forge signatures through tens of thousands of adaptive queries — without
   ever breaking the underlying math. This is a **protocol/implementation** failure, not a
   cryptographic break of RSA itself, and it's the single most important lesson RSA teaches: **the
   primitive can be mathematically sound while the surrounding protocol leaks exactly the bit of
   information an attacker needs.** ROBOT (2017) found this same class of bug freshly reintroduced
   in modern TLS stacks nearly two decades after Bleichenbacher's original paper — a strong
   indicator of why "don't roll your own crypto padding logic" is not a cliché, it's a repeated,
   documented failure pattern.
2. **Factoring progress**: no one has broken RSA-2048 and there's no credible near-term classical
   threat to it, but the factoring record has advanced steadily (RSA-768 was factored in 2009,
   RSA-829 in 2020), and it's the reason 1024-bit is fully retired and why key-size guidance gets
   periodically revisited by NIST rather than treated as permanent.
3. **Weak/predictable randomness in key generation**: if *p* and *q* aren't generated with a proper
   CSPRNG, keys become factorable via shared-prime attacks (famously demonstrated across large
   internet-wide scans of embedded devices reusing weak entropy sources at boot). This is a
   generation-time failure, covered further in Section 2.9.
4. **Small/reused public exponent misuse**: not a break of properly implemented RSA, but a
   historical source of real vulnerabilities (e.g., Coppersmith-style attacks against small *e*
   under certain broadcast conditions) — another reason implementations universally converged on
   *e = 65537* rather than very small exponents like 3.

---

## 2.3 ECC / ECDSA / ECDH — Same Guarantees, Smaller Keys

> **In Plain English:** Picture a ball bouncing around a pinball machine shaped like a curve,
> where each bounce follows a fixed rule. If someone tells you "it started here and bounced 10,000
> times," retracing every bounce to check their math is quick. But if you only see where the ball
> ended up, figuring out *how many times* it bounced to get there is nearly impossible — there's no
> shortcut, you'd have to replay bounces one at a time. That one-way "easy to bounce forward,
> brutal to count backward" property is what lets elliptic-curve keys be so much smaller than RSA
> keys while staying just as hard to break.

### Why smaller keys achieve equivalent security

Elliptic Curve Cryptography relies on the **elliptic curve discrete logarithm problem (ECDLP)**:
given a point *G* on the curve and a point *P = k·G* (scalar multiplication of *G* by secret
integer *k*), recovering *k* from *P* and *G* is believed to be exponentially hard — with **no known
sub-exponential attack**, unlike RSA's factoring problem, which has the sub-exponential GNFS
attack. That difference is the entire reason EC keys can be so much smaller for equivalent security:
RSA needs a bigger key to outrun a sub-exponential attack; ECC's best known attack (Pollard's rho)
is fully exponential, so security scales much more efficiently with key/curve size.

| Security level (bits) | RSA key size | ECC key size |
|---|---|---|
| 112-bit | 2048-bit | 224-bit |
| 128-bit | 3072-bit | 256-bit |
| 192-bit | 7680-bit | 384-bit |
| 256-bit | 15360-bit | 512-bit |

A 256-bit EC key gives roughly the security of a 3072-bit RSA key, at a fraction of the
computation and bandwidth cost — smaller certificates, faster handshakes, lower CPU per TLS
connection. This is exactly why ECDSA became the default for new high-volume TLS deployments
rather than RSA: same trust guarantee, meaningfully cheaper at scale.

### Common curves

- **P-256 (secp256r1 / prime256v1)** — the NIST curve, ubiquitous in Web PKI, the default choice
  for most CAs issuing ECDSA certs today. Widely supported, widely audited, but a NIST curve — some
  practitioners have historically (and largely unfoundedly, but persistently) raised concerns about
  NIST curve parameter provenance dating back to Dual_EC_DRBG-era distrust; worth knowing this
  history exists even though P-256 itself has no demonstrated backdoor.
- **P-384 (secp384r1)** — higher assurance tier, used where a 192-bit security level is mandated
  (e.g., some government/Suite B-successor CNSA profiles).
- **Curve25519 / Ed25519** — designed by Daniel J. Bernstein specifically to avoid the class of
  implementation pitfalls that plague other curves: no need for a CSPRNG-quality nonce per
  signature the way ECDSA requires (more on why that matters below), resistant to several classes
  of timing side-channels by construction, and fast. Ed25519 is the signature scheme; X25519 is the
  matching key-exchange function. Increasingly the default in new protocol design (SSH, WireGuard,
  modern TLS libraries) though **historically less common in the Web PKI certificate ecosystem**
  because CA/Browser Forum baseline requirements and broad legacy client support lagged its
  adoption — know this gap, because "why isn't everything just Ed25519" is a fair follow-up
  question and the honest answer is ecosystem inertia and standards-body pace, not a technical flaw.

An ECDSA sign/verify round-trip in Go looks almost identical in shape to the RSA version above —
same "sign with private key, verify with public key" pattern, just backed by a different trapdoor:

```go
priv, _ := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
hash := sha256.Sum256(message)

// Sign: the standard library draws a fresh random nonce k internally on every call
sig, _ := ecdsa.SignASN1(rand.Reader, priv, hash[:])

// Verify: only needs the public half of the key
valid := ecdsa.VerifyASN1(&priv.PublicKey, hash[:], sig)
```

### ECDSA's nonce problem (a favorite "gotcha" interview detail)

> **In Plain English:** Think of the nonce as a one-time-use secret ingredient you're supposed to
> throw away after each signature, like a disposable code word you invent fresh for every message.
> If you ever reuse the same code word twice, someone who overhears both conversations can compare
> them and work backward to figure out your permanent secret — even though neither conversation
> alone gave anything away. That's exactly what happened to Sony's PlayStation 3: they reused the
> same "one-time" word every time, and it cost them the master signing key.

ECDSA signing requires a fresh, secret, unpredictable random number (the nonce, *k*) for every
single signature. If that nonce ever repeats across two signatures from the same key — or is even
partially predictable/biased — an attacker can solve for the private key directly using simple
algebra on the two signatures. This is not a theoretical risk: the 2010 Sony PlayStation 3
firmware-signing compromise happened precisely because Sony reused the same nonce for every ECDSA
signature instead of generating a fresh one, handing attackers the private signing key outright.
**Ed25519 was designed to eliminate this entire class of failure** by deriving the nonce
deterministically from the message and private key rather than depending on a fresh random draw at
signing time — a good illustration of how cryptographic engineering evolves specifically to remove
footguns, not just to add more math.

### ECDH — key exchange

> **In Plain English:** Imagine you and a stranger each publicly mix your own secret color of
> paint into a shared, publicly-visible base color, and swap results in full view of anyone
> watching. Each of you then mixes your *own* secret color into the mixture you just received.
> You both land on the exact same final color — but an eavesdropper who only saw the public swaps
> can't easily un-mix paint to recover either secret color. That's Diffie-Hellman: two secrets
> combined over an open channel into one shared secret, without ever sending the secret itself.

**ECDH (Elliptic Curve Diffie-Hellman)** lets two parties, each holding an EC key pair, compute the
*same* shared secret by combining their own private key with the other party's public key — without
ever transmitting the secret itself. This is the mechanism, not RSA, that actually establishes
session keys in modern TLS (see Section 2.6 on forward secrecy — this is where it matters most).

```
Alice                                        Bob
-----                                        ---
private a, public A = a·G                    private b, public B = b·G
                        --- A (public) --->
                        <-- B (public) ---
shared = a·B = a·(b·G)                       shared = b·A = b·(a·G)
       = ab·G                                       = ab·G   (same value, both sides)
```

```mermaid
sequenceDiagram
    participant Alice
    participant Bob
    Note over Alice: private a, public A = a·G
    Note over Bob: private b, public B = b·G
    Alice->>Bob: public value A
    Bob->>Alice: public value B
    Alice->>Alice: shared = a·B = ab·G
    Bob->>Bob: shared = b·A = ab·G
    Note over Alice,Bob: Both derive the same shared secret;<br/>an eavesdropper seeing only A and B cannot feasibly compute ab·G
```

### ECC vs RSA trade-offs summary

- **For**: smaller keys/certs, faster handshakes at scale, better mobile/IoT fit (less compute,
  less bandwidth), no sub-exponential attack known.
- **Against**: implementation correctness is *less* forgiving (nonce reuse, invalid curve attacks,
  more subtle side-channel surface) — RSA's failure modes are mostly padding/protocol-layer; ECC's
  historically included more implementation-layer footguns, though modern libraries have closed
  most of these. Also somewhat less universal legacy hardware/software support than RSA, though
  this gap has nearly closed as of 2026.

---

## 2.4 Hashing — Collision vs Preimage Resistance, and Why SHA-1 Is Dead for Certificates

> **In Plain English:** A hash function is like a wax seal pressed onto a document — the seal
> gives a unique-looking impression of exactly what's underneath it, and it's supposed to be
> practically impossible to (a) reverse-engineer the document from the seal alone, or (b) craft a
> *different* document that presses into an identical-looking seal. Certificates lean entirely on
> that second guarantee: a CA "seals" a summary of your certificate, not the whole thing, so if
> anyone ever finds two different documents that produce the same seal, they can swap in a forged
> one and the seal still looks perfectly legitimate.

A cryptographic hash function takes arbitrary-length input and produces a fixed-length digest, with
three properties a certificate signature depends on:

- **Preimage resistance**: given a hash output, you can't find *any* input that produces it.
- **Second-preimage resistance**: given a specific input, you can't find a *different* input that
  produces the same hash.
- **Collision resistance**: you can't find *any two* distinct inputs that hash to the same output —
  this is the weakest guarantee to break and the one that matters most for certificates, because
  it's exactly what a certificate-forgery attack needs.

### Why collisions specifically break certificate chains

A CA doesn't sign the entire certificate — it signs the **hash** of the certificate's contents.
If an attacker can find two different certificate bodies that hash to the *same* value, they can
get a CA to legitimately sign one (an innocuous-looking cert they requested) and then swap in the
other (a forged cert for a different identity, or with different key usage) — the signature stays
mathematically valid on the substituted content, because the signature only ever covered the hash,
and the hash is now shared between both documents. This is precisely the attack class that killed
MD5 and SHA-1 for CA use:

- **MD5**: broken for collision resistance since 2004 (theoretical), weaponized in 2008 when
  researchers demonstrated a **rogue CA certificate** by exploiting an MD5 collision against a real
  commercial CA still using MD5 to sign — a direct, practical proof of the attack described above.
- **SHA-1**: theoretically weakened progressively through the 2000s; practically broken in 2017 with
  **SHAttered**, the first demonstrated real-world SHA-1 collision (two distinct PDFs with identical
  SHA-1 hashes). Browsers and CA/Browser Forum rules had already begun deprecating SHA-1 for
  certificate signing before SHAttered landed, precisely because the cryptographic community
  correctly predicted collisions would become practical.

**The key nuance an interviewer wants to hear**: MD5 and SHA-1 aren't broken for *every* use — SHA-1
is still fine for some non-adversarial checksumming contexts. They're specifically unacceptable for
certificate signing (and any other context requiring collision resistance against an adversary who
controls part of the input), because that's exactly the property that failed.

### Current standards

- **SHA-256** — the default today for certificate signatures (RSA-SHA256, ECDSA-SHA256), no known
  practical attack.
- **SHA-384** — paired with P-384 or higher-assurance profiles to match security levels.
- **SHA-3** — a structurally different design (Keccak, sponge construction) standardized as a hedge
  against any future structural weakness discovered in the SHA-2 family (which shares design
  lineage with SHA-1). Not yet common in Web PKI certificate signing as of 2026, but present in
  newer protocol designs and increasingly relevant to post-quantum hash-based signature schemes
  (Section 2.8).

Computing that fixed-length digest is a one-liner in most languages — the simplicity is exactly why
it's tempting to reach for it everywhere, and exactly why the collision-resistance property (not the
API) is what actually needs scrutinizing before using it for anything security-sensitive:

```go
digest := sha256.Sum256(certBody)
fmt.Printf("%x\n", digest) // always 32 bytes, regardless of certBody's length
```

---

## 2.5 Digital Signatures Mapped onto Certificate Issuance

> **In Plain English:** Think of getting a certificate like getting a notarized letter. You write
> the letter (your certificate request), a notary checks your ID, then presses their own official
> seal onto a summary of the letter's contents — not a photocopy of the whole thing, just a
> tamper-evident fingerprint of it. Anyone who later receives the letter can check the notary's
> seal against that same fingerprint: if it matches, they know both that the letter hasn't been
> altered since the notary saw it, and that it really was this specific notary who approved it.

This is the section that ties Sections 2.2-2.4 together into the actual mechanism a certificate
relies on.

```
CSR / cert-to-be-signed              CA signing step                  Relying party verification
--------------------------          --------------------------       --------------------------------
1. Applicant generates key pair
   (RSA or EC)
2. Applicant builds CSR:             3. CA validates identity          6. Relying party recomputes
   public key + identity claims          (domain/org/extended            hash of cert body
3. CSR sent to CA                       validation - Ch. 3)           7. Relying party uses CA's
                                     4. CA computes HASH(cert body)       PUBLIC key to "verify" -
                                     5. CA encrypts hash with its          mathematically, raises
                                        PRIVATE key -> signature            signature to CA's public
                                        embedded in the issued cert          exponent, compares to
                                                                             recomputed hash
                                                                      8. Match -> cert is untampered
                                                                         AND was issued by a party
                                                                         holding the CA private key
```

```mermaid
sequenceDiagram
    participant App as Applicant
    participant CA as Certificate Authority
    participant RP as Relying Party
    App->>App: Generate key pair (RSA or EC)
    App->>App: Build CSR (public key + identity claims)
    App->>CA: Submit CSR
    CA->>CA: Validate identity (domain/org/EV — Ch. 3)
    CA->>CA: h = HASH(cert body)
    CA->>CA: signature = sign(h, CA private key)
    CA->>App: Issued certificate (body + signature)
    App->>RP: Present certificate
    RP->>RP: h' = HASH(cert body)
    RP->>RP: verify(signature, h', CA public key)
    alt Match
        RP->>RP: Cert untampered AND issued by CA
    else No match
        RP->>RP: Reject certificate
    end
```

Precisely stated: **sign = hash, then apply the private-key operation to the hash. Verify = apply
the public-key operation to the signature, and compare to an independently recomputed hash.** The
applicant's own key pair proves *possession* (via the TLS handshake using their private key later);
the CA's key pair proves *issuance* (the CA vouches this public key belongs to this identity). Two
completely separate key pairs are doing two completely separate jobs inside a single certificate,
and conflating them is a common early-career misunderstanding worth naming precisely if asked.

Step 7-8 above is exactly what `X509Certificate.verify()` does under the hood in Java — it
recomputes the hash, applies the CA's public-key operation to the embedded signature, and throws if
they don't match:

```java
X509Certificate cert = ...;               // the issued certificate
PublicKey caPublicKey = caCert.getPublicKey();

try {
    cert.verify(caPublicKey); // recompute hash, apply CA's public-key op, compare
    // untampered AND signed by whoever holds the matching CA private key
} catch (SignatureException e) {
    // hash mismatch or wrong signer — reject
}
```

This is also where hash weaknesses (Section 2.4) and signature-algorithm weaknesses (Sections 2.2,
2.3) compound: a broken hash lets an attacker forge step 4 undetected; a broken signature scheme
(weak RSA key, nonce-reused ECDSA) lets an attacker forge step 5 without ever touching the CA's
private key at all. Both failure classes produce the same outcome — a certificate that verifies
successfully but shouldn't — which is why certificate cryptographic requirements (Chapter 3) specify
*both* the signature algorithm *and* the hash algorithm as a pair, never one without the other.

---

## 2.6 Key Exchange and Forward Secrecy

> **In Plain English:** Forward secrecy is like using a fresh, disposable burner phone for every
> single phone call and smashing it right after — even if someone later steals your *permanent*
> phone, they can't retroactively listen in on any call you already finished, because none of those
> calls ever depended on the permanent phone in the first place. Old-style RSA key exchange is the
> opposite: every call routes through the one permanent phone, so stealing it later unlocks every
> past call that was ever recorded.

**Diffie-Hellman (DH)**, and its elliptic-curve form **ECDHE**, let two parties derive a shared
secret over a public channel without ever transmitting the secret itself — each side combines its
own private exponent/scalar with the other side's public value, and the math guarantees both sides
land on the same result, while an eavesdropper who only sees the public values cannot feasibly
derive it (the discrete-log or EC discrete-log problem again).

**The critical letter is the "E" — ephemeral.** In ECDHE, each side generates a *fresh* key pair
for that handshake alone, uses it once, and discards it. This is what delivers **forward secrecy**:
if the long-term certificate private key is compromised *later*, an attacker who recorded past
encrypted traffic still cannot decrypt it, because the actual session keys were never derived from
the long-term key — they were derived from ephemeral keys that no longer exist anywhere. Contrast
this with classic RSA key exchange (used in TLS 1.2 and earlier, where the client encrypts a
pre-master secret directly with the server's RSA public key): if the server's private key is ever
compromised, *every past session ever recorded* becomes decryptable, because the same long-term key
protected all of them. This exact property is why TLS 1.3 removed static RSA key exchange entirely
and mandates ephemeral (EC)DHE for every handshake — forward secrecy stopped being a nice-to-have
and became a protocol requirement.

```
Static RSA key exchange (TLS <=1.2)          Ephemeral ECDHE (TLS 1.3 mandatory)
------------------------------------          ------------------------------------
Client encrypts pre-master secret             Client + server each generate a FRESH
with server's long-term RSA public key        EC key pair for this handshake only
        |                                             |
        v                                             v
Server decrypts with long-term                Both sides combine ephemeral keys ->
RSA private key                               shared secret, then DISCARD ephemeral keys
        |                                             |
        v                                             v
If that RSA private key leaks LATER  --->     If long-term cert key leaks LATER, past
every past recorded session becomes           sessions stay safe: ephemeral keys used to
decryptable                                    derive them no longer exist anywhere
```

```mermaid
flowchart LR
    subgraph Static RSA key exchange - TLS 1.2 and earlier
        A1[Client encrypts pre-master secret<br/>with server's long-term RSA public key] --> A2[Server decrypts with<br/>long-term RSA private key]
        A2 --> A3[Long-term key leaks later]
        A3 --> A4[Every past recorded session<br/>becomes decryptable]
    end
    subgraph Ephemeral ECDHE - TLS 1.3 mandatory
        B1[Client and server generate a<br/>fresh EC key pair per handshake] --> B2[Combine ephemeral keys -<br/>derive session key]
        B2 --> B3[Ephemeral keys discarded<br/>immediately after handshake]
        B3 --> B4[Long-term cert key leaks later]
        B4 --> B5[Past sessions remain safe -<br/>ephemeral keys no longer exist]
    end
```

Enforcing this in code is mostly about *not* leaving the door open to the legacy path — pin the
minimum TLS version and let the curve preference list drive which ephemeral key exchange gets used:

```go
cfg := &tls.Config{
    MinVersion:       tls.VersionTLS13, // mandates ephemeral (EC)DHE; no static-RSA fallback exists
    CurvePreferences: []tls.CurveID{tls.X25519, tls.CurveP256},
}
// A fresh ephemeral key pair is generated per handshake from these curves and discarded
// immediately after — nothing here depends on the certificate's long-term private key.
```

The certificate's role in this exchange is authentication, not the exchange itself: the
certificate's signature proves *who* you're doing ephemeral key exchange with, so a MITM can't just
substitute their own ephemeral public value — that substitution would be a value never vouched for
by anyone the client trusts. Key exchange without authentication (anonymous DH) is trivially
MITM'able; this is the concrete mechanical reason a TLS handshake needs *both* a certificate *and*
ephemeral key exchange, not one or the other.

---

## 2.7 Algorithm Comparison Table

> **In Plain English:** This table is a translation chart between "brands" of lock. A 2048-bit RSA
> padlock and a 256-bit elliptic-curve padlock can offer roughly the same resistance to a burglar,
> even though one number looks eight times bigger than the other — because they're built on
> completely different kinds of hard problems, and "bigger number" only means something when you're
> comparing locks of the *same* brand.

| Algorithm | Typical key size | Approx. security level | Typical PKI use | Relative performance |
|---|---|---|---|---|
| RSA | 2048 / 3072 / 4096-bit | 112 / 128 / 152-bit | TLS server certs (legacy/compat), code signing, root/intermediate CAs, S/MIME | Slower signing, fast verification; larger certs |
| ECDSA (P-256) | 256-bit | 128-bit | Modern TLS server certs, mTLS workload certs, most new CA issuance | Fast sign and verify; small certs |
| ECDSA (P-384) | 384-bit | 192-bit | High-assurance/government profiles, some root CAs | Moderate cost; small certs |
| Ed25519 | 256-bit (fixed) | ~128-bit | SSH, WireGuard, newer protocols; growing but limited Web-PKI cert support | Very fast; small certs; deterministic (no nonce risk) |
| ECDH/ECDHE (X25519, P-256) | 256-384-bit | 128-192-bit | TLS key exchange (forward secrecy) | Fast; low bandwidth |
| SHA-256 | 256-bit digest | 128-bit (collision) | Standard cert-signature hash today | Fast |
| SHA-384 | 384-bit digest | 192-bit (collision) | Paired with P-384 / higher-assurance profiles | Fast |
| SHA-1 (deprecated) | 160-bit digest | Broken (collision) | Legacy only - do not use for signing | N/A |
| MD5 (deprecated) | 128-bit digest | Broken (collision, practically weaponized) | None - historical only | N/A |
| ML-KEM (Kyber) | Varies by level | Post-quantum (lattice) | Emerging TLS hybrid key exchange | Fast; larger ciphertexts than ECDH |
| ML-DSA (Dilithium) | Varies by level | Post-quantum (lattice) | Emerging PQC signatures | Moderate; larger signatures than ECDSA |
| SLH-DSA (SPHINCS+) | Varies by level | Post-quantum (hash-based) | Long-horizon/high-assurance PQC signatures | Slow signing, large signatures; minimal new hardness assumptions |

Use this table as the interview cheat sheet: **security level, not key size, is the number that
actually compares across algorithm families** — a 256-bit EC key and a 3072-bit RSA key are roughly
equivalent, and conflating "bigger key = more secure" across families is a tell that someone is
pattern-matching rather than understanding the underlying math.

---

## 2.8 Post-Quantum Cryptography and PKI

> **In Plain English:** Today's locks (RSA, ECC) are safe because picking them requires trying an
> astronomical number of combinations by hand — no lock-picker alive can get through in time. A
> quantum computer is like inventing a master tool that skips straight to the right combination for
> *that whole category* of lock, no matter how big you made the lock beforehand. It's not that the
> lock got weaker over time — it's that someone might eventually build a tool that makes the entire
> category of lock irrelevant. "Harvest now, decrypt later" means an attacker can photograph your
> locked box today and simply wait for that master tool to be invented before opening it.

### The threat, precisely stated

**Shor's algorithm**, running on a sufficiently large fault-tolerant quantum computer, solves both
integer factorization and the discrete logarithm problem (including its elliptic-curve form) in
polynomial time. That single fact breaks RSA, DH, ECDSA, and ECDH simultaneously — not because any
flaw was found in the math as currently understood, but because the entire *classical hardness
assumption* these algorithms rest on stops holding once a large enough quantum computer exists. This
is worth stating carefully in an interview: **RSA-2048 and ECDSA P-256 are not "getting weaker"
against classical computers over time in any alarming way — they remain robust classically. The
threat is categorically different: a future capability that breaks the *class* of problem, not a
gradual erosion of the current one.**

**"Harvest now, decrypt later"** is the operationally urgent part: an adversary who records
encrypted traffic *today* can decrypt it retroactively once a capable quantum computer exists,
provided that traffic's confidentiality depended on RSA/ECDH key exchange. This makes the migration
timeline for *confidentiality* (encryption/key exchange) far more urgent than for *signatures*: a
signature only needs to resist forgery *at the moment it's relied upon*, whereas encrypted data
recorded today is vulnerable to a threat that may not exist for years, but the data itself may still
need to stay confidential for that entire span.

### NIST PQC standards (finalized 2024)

- **ML-KEM (based on Kyber)** — the standardized lattice-based key-encapsulation mechanism,
  replacing (or hybridized with) ECDH for key exchange. This is the highest-priority piece to
  deploy given the harvest-now-decrypt-later risk above.
- **ML-DSA (based on Dilithium)** — the primary standardized lattice-based signature scheme,
  intended as the general-purpose RSA/ECDSA signature replacement.
- **SLH-DSA (based on SPHINCS+)** — a hash-based signature scheme, deliberately built on a
  *different* mathematical foundation (hash function security, not lattice problems) as a hedge:
  if a future cryptanalytic advance weakens lattice-based schemes, hash-based signatures don't fall
  with them. Trade-off: much larger signatures and slower signing than ML-DSA, so it's positioned
  as the conservative/high-assurance fallback rather than the default.

### Hybrid classical + PQ certificates

The pragmatic near-term deployment pattern is **hybrid**: a certificate or handshake that combines
a classical algorithm (ECDSA/ECDH) *and* a post-quantum algorithm (ML-DSA/ML-KEM) together, such
that breaking either one alone isn't sufficient to compromise the connection or signature — an
attacker needs to break *both* simultaneously. This matters for two practical reasons: (1) PQC
algorithms are new relative to decades of cryptanalysis on RSA/ECC, so hybrid deployment hedges
against an undiscovered weakness in the *new* algorithms, not just the old ones; (2) it lets
organizations start migrating now without waiting for every downstream system (client libraries,
HSMs, embedded devices) to support pure PQC, since the classical component keeps compatibility with
systems that can't yet parse or verify the PQ component.

```
Hybrid signature/handshake
---------------------------
Classical component (ECDSA / ECDHE)  ---\
                                          +---> BOTH must be broken to compromise
PQ component (ML-DSA / ML-KEM)       ---/       the signature or the session key

Legacy verifier -> checks classical component only -> still interoperates
Updated verifier -> checks classical AND PQ components -> full protection
```

```mermaid
flowchart TD
    M[Certificate / handshake message] --> C[Classical algorithm<br/>ECDSA / ECDHE]
    M --> P[Post-quantum algorithm<br/>ML-DSA / ML-KEM]
    C --> R{Both components<br/>must be broken}
    P --> R
    R -->|Legacy verifier| L[Checks classical component only<br/>- still interoperates]
    R -->|Updated verifier| U[Checks classical AND PQ components<br/>- full protection]
```

### Migration planning basics (this is the load-bearing content for the Principal-level interview question)

1. **Inventory before anything else** — you cannot migrate what you haven't found. Cryptographic
   inventory (every certificate, every algorithm, every key size, every system that pins a specific
   algorithm) is consistently the step organizations skip and consistently the step that blows up
   migration timelines later.
2. **Prioritize by data sensitivity and exposure window, not by convenience** — confidentiality of
   long-lived sensitive data (harvest-now-decrypt-later) is more urgent than signature migration for
   short-lived operational certs, because the *attack already started* for anything encrypted today
   with classical key exchange.
3. **Crypto-agility is the actual deliverable, not "switch to algorithm X"** — the real
   organizational output of a PQC migration program should be the *capacity* to swap algorithms
   again without a multi-year re-architecture, because PQC will not be the last transition. Systems
   hardcoded to a single algorithm/key-size assumption are the ones that turn every future
   transition into a crisis.
4. **Hybrid first, pure-PQC later** — deploy hybrid classical+PQ where the stack supports it,
   rather than waiting for a single "flag day" cutover across the whole estate.
5. **Long-validity/high-consequence certs get prioritized structurally, not just technically** —
   code-signing certs with multi-year or decade-long trust horizons (because signed artifacts must
   remain verifiable long after issuance) are exactly the case where the exposure window extends
   deep into the period a quantum threat might materialize, so they deserve earlier PQC/hybrid
   adoption than, say, a 90-day TLS server cert that will rotate through several algorithm
   generations before quantum risk is realistic.

---

## 2.9 Common Pitfalls

> **In Plain English:** Almost every real-world cryptographic disaster wasn't a case of the master
> lock itself being pickable — it was someone leaving a spare key under the doormat (weak
> randomness), labeling two different keys as interchangeable (algorithm confusion), letting a
> guest talk the door into accepting an old, flimsier lock (downgrade attacks), or using the same
> key for the front door and the safe (key reuse). The math held; the habits around it didn't.

- **Weak CSPRNG at key generation** — repeatedly the actual root cause behind "cryptographically
  broken" keys in the real world, not a flaw in RSA/ECC math itself. Internet-wide scans have found
  duplicate or factorable RSA moduli traced directly to embedded devices generating keys from
  insufficient boot-time entropy. The lesson: audit the entropy source, not just the algorithm
  choice.
- **Algorithm confusion / mismatched pairs** — signing with one hash algorithm while a verifier
  assumes another, or accepting a certificate whose signature algorithm field doesn't match what
  was actually used to sign it, has historically been a vector for forgery (this is exactly the
  class of bug Bleichenbacher-style and related "signature verification confusion" issues exploit).
  Treat signature algorithm + hash algorithm as one indivisible unit, never independently swappable.
- **Downgrade attacks** — an attacker on the network path strips or manipulates protocol
  negotiation to force both sides onto the weakest mutually "supported" algorithm (e.g., forcing a
  fallback to SHA-1 or an export-grade cipher, as in the historical FREAK and Logjam attacks against
  TLS). The defense isn't stronger crypto — it's removing weak options from the negotiable set
  entirely, which is precisely what TLS 1.3 did structurally rather than trusting servers to
  negotiate correctly.
- **Key reuse across purposes** — using the same key pair for both signing and encryption, or
  across multiple unrelated services, multiplies blast radius on compromise and can, in some
  algorithm/protocol combinations, enable cross-protocol attacks where a signature in one context is
  replayed as valid in another. Purpose-bound keys (enforced via certificate key-usage extensions,
  Chapter 3) exist specifically to prevent this.
- **Rolling your own padding/protocol logic** — Bleichenbacher/ROBOT and the SHA-1 collision history
  both demonstrate the same meta-lesson: the raw cryptographic primitive is rarely the failure
  point; the surrounding protocol construction is. Use vetted, current libraries and standardized
  padding/construction schemes (OAEP, PSS, current TLS versions) rather than reimplementing.
- **Treating key size as the only knob** — as shown in Section 2.7, comparing RSA and ECC key sizes
  directly (rather than by security level) leads to both over-provisioning (unnecessarily large RSA
  keys, wasted performance) and under-provisioning (assuming a 256-bit *RSA* key would be remotely
  adequate, which it would not be - 256-bit RSA is trivially factorable, unlike 256-bit EC).

---

## 2.10 Interview Questions

### Q1 (Junior): "Explain the difference between symmetric and asymmetric encryption, and why does PKI need both?"

**What the interviewer is testing**: basic conceptual grounding, and whether you understand PKI
uses both rather than treating them as competing choices.

**Model answer**: "Symmetric encryption uses the same key to encrypt and decrypt — it's fast, but
both sides need to already have that same key, which means you need a secure way to share it
first. Asymmetric encryption uses a key pair: a private key that never leaves its owner and a
public key that anyone can have. That solves the sharing problem because the public key is safe to
publish, but it's computationally much more expensive than symmetric crypto. PKI actually needs
both: asymmetric crypto is what makes a certificate possible at all, because you can publish a
public key and have a CA vouch that it belongs to a given identity — you could never do that with a
symmetric key without also handing out the ability to decrypt everything. But once two parties have
authenticated each other and agreed on a session key using asymmetric operations, the actual bulk
data — the webpage content, the API payload — gets encrypted with a fast symmetric cipher like AES,
because doing that with RSA or ECC for every byte of traffic would be far too slow. So it's
asymmetric crypto for identity and key agreement, symmetric crypto for the actual data."

### Q2 (Senior): "Why is RSA-2048 still considered secure while SHA-1 is not?"

**What the interviewer is testing**: whether you understand these are different attack surfaces
with different real-world states, not "old crypto is bad."

**Model answer**: "They're not comparable failures — SHA-1 has a demonstrated practical break;
RSA-2048 doesn't. SHA-1's job is collision resistance, and in 2017 researchers actually produced
two different files with the same SHA-1 hash — the SHAttered attack — which is exactly the
property a certificate signature depends on, because a CA signs the *hash* of a certificate, not the
certificate itself. If you can find a collision, you can get a CA to sign an innocuous document and
then swap in a malicious one with the same hash, and the signature still checks out. RSA-2048's
security depends on factoring a 2048-bit modulus, and nobody has demonstrated that at anywhere near
a practical scale — the factoring record is still hundreds of bits short of that, and the best known
algorithm, the general number field sieve, is sub-exponential but still far too slow at that size.
So the honest comparison is: SHA-1 has a real, demonstrated, practical attack against the exact
property certificates rely on; RSA-2048 doesn't have anything close to that yet. That's why NIST and
the CA/Browser Forum deprecated SHA-1 for signing outright but still allow RSA-2048 as a baseline —
though I'd add that RSA-2048's long-term margin is exactly why serious deployments are moving toward
3072-bit RSA or ECDSA P-256 for anything with a long validity horizon, to keep margin ahead of
factoring progress rather than waiting until 2048-bit looks the way 1024-bit does today."

### Q3 (Senior): "Why does ECDSA require a fresh random nonce for every signature, and what happens if that requirement is violated?"

**What the interviewer is testing**: whether you know a specific, real, high-profile failure, not
just the abstract requirement.

**Model answer**: "ECDSA signing involves a secret per-signature value, the nonce, and the math only
holds together securely if that nonce is unpredictable and never reused across two signatures from
the same private key. If it ever repeats, or is even partially predictable, an attacker who has two
signatures produced with the same nonce can solve a simple system of equations and recover the
private key directly — no factoring, no discrete-log solving, just algebra. This isn't theoretical:
Sony's PlayStation 3 firmware signing was broken exactly this way in 2010 because they reused the
same nonce for every signature instead of generating a fresh one, which handed attackers the
platform's private signing key outright and let them sign arbitrary firmware. It's actually one of
the reasons Ed25519 was designed the way it was — it derives the nonce deterministically from the
message and the private key instead of depending on a fresh random draw at signing time, which
removes this entire failure mode by construction rather than relying on every implementation
getting randomness right."

### Q4 (Staff): "Walk me through what forward secrecy actually protects against, and why TLS 1.3 removed static RSA key exchange."

**What the interviewer is testing**: whether you understand forward secrecy as a distinct property
from authentication, and can connect it to a concrete historical design decision.

**Model answer**: "Forward secrecy protects past sessions if a long-term key is compromised later.
In classic RSA key exchange, the client encrypts the session's pre-master secret directly with the
server's long-term RSA public key — which means if that private key is ever compromised, even years
later, someone who recorded the encrypted traffic at the time can go back and decrypt every session
that key ever protected. With ephemeral Diffie-Hellman — ECDHE specifically — each handshake
generates a brand-new, one-time key pair that's discarded right after that session, and the actual
session key is derived from that ephemeral exchange, not from the long-term certificate key. So if
the certificate's private key leaks later, none of the past sessions are recoverable, because they
never depended on that key for confidentiality in the first place — only for authenticating who you
were exchanging ephemeral keys with. That's exactly why TLS 1.3 dropped static RSA key exchange as
an option entirely and mandates ephemeral (EC)DHE for every handshake — it turns forward secrecy
from an optional configuration choice into a protocol guarantee, which matters a lot given how many
real incidents involve a key being compromised well after the traffic it protected was already
recorded."

### Q5 (Staff/Principal): "A vendor claims their new signature scheme is quantum-resistant because it uses a 4096-bit RSA key. How do you respond?"

**What the interviewer is testing**: whether you understand Shor's algorithm breaks the *problem
class*, not just "today's key size," and can push back on a vendor claim confidently.

**Model answer**: "That claim doesn't hold up, and it's worth separating two different things people
conflate. A 4096-bit RSA key is more resistant to *classical* factoring attacks than a 2048-bit key
— that part's true. But Shor's algorithm, run on a sufficiently capable quantum computer, solves the
integer factorization problem in polynomial time regardless of key size — it doesn't get
meaningfully harder as you double or quadruple the modulus the way it does classically. So a bigger
RSA key buys you more classical margin, but essentially nothing against a quantum adversary; it's
solving the wrong problem. Actual quantum resistance requires a fundamentally different
mathematical foundation — lattice-based problems like the ones behind ML-KEM and ML-DSA, or
hash-based signatures like SLH-DSA — because those don't reduce to factoring or discrete log at all.
I'd tell the vendor their claim is a category error, not a matter of degree, and ask what algorithm
they're actually planning to adopt from the NIST PQC standards rather than accepting 'bigger RSA
key' as a quantum-readiness answer."

### Q6 (Principal): "Walk me through how you would plan a post-quantum migration for an enterprise PKI with a 10-year certificate validity horizon for code-signing certs."

**What the interviewer is testing**: whether you can build a realistic, sequenced, risk-prioritized
plan rather than just naming NIST algorithm names.

**Model answer**: "I'd start by separating the two threats that get conflated: harvest-now-decrypt-
later against confidentiality, and forgery risk against signatures. Code signing is a signature
problem specifically — the concern isn't that today's traffic gets decrypted later, it's that a
signature we issue today needs to remain unforgeable for as long as the signed artifacts are trusted
and deployed, which given a 10-year validity horizon plus however long those artifacts stay in
production after that, could mean a 15-20 year window where the signature has to hold. That's a long
enough horizon that I wouldn't bet purely on classical RSA or ECDSA remaining safe for the entire
period, given where quantum computing research could plausibly be by the end of it.

First step is inventory: every code-signing key, its algorithm, its key size, its HSM or key-storage
mechanism, and every downstream system that verifies those signatures — because the verifiers are
often the harder constraint than the signers; you can't issue a hybrid or PQC-signed artifact if the
install base verifying it can't parse the new signature format.

Second, I'd push for hybrid signatures as the near-term target rather than waiting for pure ML-DSA:
sign with both ECDSA and ML-DSA together, so an artifact remains verifiable by legacy verifiers on
the classical signature while new/updated verifiers can additionally check the PQC signature, and
neither algorithm alone is sufficient to forge a valid signature. This avoids a hard flag-day cutover
across an entire install base, which for widely distributed signed software is usually not
realistic in a single migration window.

Third, I'd treat crypto-agility as the actual architectural deliverable, not just this one
migration: the signing infrastructure, HSM key-ceremony process, and certificate profiles need to be
able to add or swap a second algorithm without a full re-architecture, because PQC standards are
still maturing and there's a real chance ML-DSA parameters or preferred algorithm get revised, or a
new NIST round changes recommendations, well within that 10-20 year artifact lifetime.

Fourth, I'd sequence rollout by consequence: root and intermediate code-signing CAs — the
highest-consequence, longest-lived keys in the hierarchy — get hybrid or PQC treatment earliest,
since compromising a signing root has the largest blast radius and the longest exposure window.
Lower-consequence, shorter-lived certs can follow on a slower timeline.

And finally, I'd build in a re-evaluation checkpoint rather than treating this as a one-time
project — say, annually — because NIST PQC guidance, cryptanalysis of the new algorithms, and actual
quantum computing progress are all still moving targets, and a 10-year cert validity horizon means
whatever we decide today has to survive being wrong about at least some of those assumptions."

---

## 2.11 Hands-On / Whiteboard Exercise

**Prompt**: You're asked to design the cryptographic profile for a new internal CA that will issue
mTLS certificates to ~5,000 short-lived (24-hour) microservice workload identities, plus a small
number of long-lived (5-year) root and intermediate CA certificates for the hierarchy itself. Choose
algorithms, key sizes, and hash functions for each tier, and justify the differences.

**Framework for a strong answer**:

1. **Separate the tiers by exposure window, not by "pick one algorithm for everything."** The root
   and intermediate CAs need the longest security margin because they're long-lived and
   high-consequence if compromised — reasonable choice: ECDSA P-384 or RSA-4096 with SHA-384, biased
   toward the larger/more conservative option specifically because these keys will exist far longer
   than any individual workload cert and a compromise cascades to every cert they've signed.
2. **Workload certs should optimize for issuance/verification volume, not maximum margin.** At
   5,000 identities rotating every 24 hours, you're generating and verifying an enormous number of
   signatures continuously — ECDSA P-256 with SHA-256 is the right choice: strong security margin
   for a 24-hour validity window, small certificates, fast handshakes, low CPU cost per rotation
   compared to RSA at any size.
3. **Justify the mismatch explicitly, out loud**: a 24-hour cert doesn't need the same algorithm
   margin as a 5-year root, because the exposure window an attacker has to exploit any given key is
   bounded by that cert's own lifetime, not the CA's. This is the exact reasoning a Staff/Principal
   interviewer wants to hear articulated, not just the algorithm names.
4. **Address crypto-agility from day one**: since this is a new CA being stood up now, this is the
   cheapest possible point to build in support for a second, PQC/hybrid signature algorithm later —
   name that as part of the design rather than treating PQC as someone else's future problem.
5. **Don't forget the nonce/CSPRNG question**: if choosing ECDSA over Ed25519 for workload certs
   (often necessary for broader library/tooling compatibility as of 2026), explicitly confirm the
   signing library uses a properly implemented deterministic-nonce variant (RFC 6979) or a verified
   CSPRNG — this is exactly the kind of detail that separates "picked the right algorithm" from
   "actually safe to deploy."

---

## 2.12 Threat Modeling

| Design decision made in this chapter | Attack surface it creates | Where it's fully addressed |
|---|---|---|
| Certificates sign a hash, not the full document | A hash collision lets an attacker substitute forged content under a legitimately obtained signature | Chapter 3 (signature algorithm requirements), Chapter 13 (rogue certificate forgery) |
| RSA/ECDSA rely on classical hardness assumptions (factoring, discrete log) | A future large-scale quantum computer breaks both simultaneously via Shor's algorithm; harvest-now-decrypt-later is already active today | Chapter 17 (PQC migration in depth) |
| ECDSA requires a fresh secret nonce per signature | Nonce reuse or predictability leaks the private key directly via simple algebra (PS3 precedent) | Chapter 11 (key ceremony/HSM discipline), Chapter 13 |
| Long-term certificate keys used for both authentication and (historically) static key exchange | Compromise of the long-term key retroactively decrypts previously recorded sessions unless ephemeral key exchange is enforced | Chapter 5 (TLS handshake hardening) |
| Padding/protocol logic layered on top of RSA (PKCS#1, error handling) | Bleichenbacher/ROBOT-style oracle attacks recover plaintext or forge signatures without breaking RSA itself | Chapter 13 (protocol-level attack classes) |
| Trust-store/negotiation logic permits weak legacy algorithms for compatibility | Downgrade attacks (FREAK, Logjam-style) force negotiation to the weakest mutually offered option | Chapter 5, Chapter 13 |

The recurring theme, worth stating explicitly at the end of any cryptography discussion in an
interview: **almost every historical cryptographic PKI failure was not "the math was broken" — it
was a padding scheme, a nonce, a random-number generator, or a negotiation fallback around
otherwise-sound math.** That framing is what separates someone who can recite algorithm names from
someone who understands where the actual risk lives.

---

## Summary

- Asymmetric cryptography is what makes a certificate coherent at all — a public value safe to
  publish is required for the CA-vouches-for-a-key model; PKI pairs it with fast symmetric crypto
  for bulk data, using asymmetric operations only for identity and key agreement.
- RSA's security rests on factoring being hard; its real-world failures have mostly come from
  padding/protocol layers (Bleichenbacher, ROBOT) and weak key generation, not the core math.
- ECC achieves equivalent security at much smaller key sizes because its best known attack is fully
  exponential, unlike RSA's sub-exponential factoring attack — but ECDSA's nonce requirement is an
  implementation-correctness trap (PS3 precedent) that Ed25519 was specifically designed to remove.
- Hashing's collision resistance is exactly the property certificate signatures depend on, which is
  why demonstrated collisions (MD5 in 2008, SHA-1's SHAttered in 2017) killed those algorithms for
  CA use specifically, even where they remained usable elsewhere.
- Forward secrecy, delivered by ephemeral (EC)DHE rather than static key exchange, protects
  *past* sessions from *future* key compromise — the exact reason TLS 1.3 mandates it.
- Post-quantum migration is not "swap RSA for a bigger RSA key" — Shor's algorithm breaks the
  underlying problem class outright, requiring genuinely different math (lattice-based ML-KEM/
  ML-DSA, hash-based SLH-DSA), deployed via hybrid classical+PQ constructions as the realistic near-
  term path, with crypto-agility — not any single algorithm choice — as the actual long-term
  deliverable.
- Nearly every notable historical cryptographic failure in PKI was a protocol, implementation, or
  randomness failure layered around sound math, not a break of the math itself — that's the habit
  to bring into every cryptographic design discussion.

**Next**: [Chapter 3 — X.509 Certificates & Extensions](03-x509-certificates-extensions.md) takes
the cryptographic primitives from this chapter and shows exactly how they're packaged into the
certificate format the rest of this book builds on.
