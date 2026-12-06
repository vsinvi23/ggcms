# 03 - Symmetric encryption, modes and AEAD

## Why it matters
Symmetric ciphers protect almost all real data: TLS records, disks, databases, backups, tokens. Choosing the wrong mode (ECB, unauthenticated CBC/CTR) or mishandling nonces turns a strong cipher into a weak system. The modern answer is simple: use an AEAD and manage nonces correctly.

## Core ideas
- **Block cipher**: keyed permutation on fixed-size blocks. AES uses a 128-bit block and 128/192/256-bit keys.
- **Stream cipher**: generates a keystream XORed with plaintext. ChaCha20 is the common modern one.
- **Mode of operation**: how a block cipher handles messages longer than one block.
- **AEAD** (RFC 5116): authenticated encryption with associated data. Input: key, nonce, plaintext, associated data (AAD). Output: ciphertext plus tag. AAD is authenticated but not encrypted (headers, version, routing fields, context). Decryption either returns plaintext or fails.
- **Tag**: authentication value; use full 128 bits.

| Mode | Integrity | IV / nonce | Parallel | Status |
|---|---|---|---|---|
| ECB | No | none | yes | Never use. Equal blocks give equal ciphertext (the "ECB penguin") |
| CBC | No | unique and unpredictable | encrypt: no | Legacy. Needs separate MAC, padding oracle risk |
| CTR | No | unique | yes | Building block; malleable alone |
| GCM | Yes (AEAD) | unique 96-bit | yes | Default (TLS 1.3, IPsec, cloud KMS) |
| CCM | Yes (AEAD) | unique | no | Constrained devices (TLS `AES_128_CCM`, Bluetooth, Matter) |
| ChaCha20-Poly1305 (RFC 8439) | Yes (AEAD) | unique 96-bit | yes | Default without AES hardware; constant-time everywhere |
| XChaCha20-Poly1305 | Yes (AEAD) | 192-bit, random safe | yes | Not a standard RFC (IETF draft); libsodium, `x/crypto` |
| AES-GCM-SIV (RFC 8452) | Yes (AEAD) | 96-bit; reuse is tolerated | yes | Nonce-misuse-resistant |
| AES-OCB3 (RFC 7253) | Yes (AEAD) | unique | yes | Niche |

3DES and other 64-bit block ciphers are obsolete: the 64-bit block allows birthday attacks (Sweet32) after a few tens of GB. Do not use them [added background].

## How it works
**GCM** (NIST SP 800-38D) = CTR-mode encryption plus GHASH, a polynomial authenticator over GF(2^128).
1. `H = AES_K(0^128)` is the hash subkey.
2. Counter block starts at `J0` (for a 96-bit nonce, `nonce || 0x00000001`). Encryption uses `J0+1, J0+2, ...`.
3. GHASH runs over `AAD || ciphertext || lengths` using `H`.
4. Tag = `GHASH XOR AES_K(J0)`.

```mermaid
graph LR
    K[Key] --> CTR[AES-CTR from J0+1]
    N[Nonce] --> CTR
    P[Plaintext] --> CTR --> C[Ciphertext]
    K --> H[H = AES_K 0]
    C --> G[GHASH]
    AAD --> G
    H --> G
    G --> X[XOR AES_K J0]
    X --> T[128-bit tag]
```

![One-page symmetric cryptography sheet: AES key sizes, ECB/CBC/CTR/GCM diagrams, AES-GCM structure, nonce rules, GCM vs CBC+HMAC, nonce-reuse consequences](assets/symmetric-crypto-aes-gcm-cheat-sheet.png)

The image shows eight panels: symmetric basics, AES key sizes and modes, diagrams of ECB/CBC/CTR/GCM, AES-GCM with AAD and tag, nonce rules, a GCM vs CBC+HMAC comparison, the effect of nonce reuse, and key-management practice (KDF, envelope encryption with KMS). Its content agrees with this document.

**Limits for GCM**: at most 2^32 invocations per key with random 96-bit nonces; a single message must stay below about 2^36 bytes (roughly 64 GiB); tags shorter than 128 bits weaken forgery resistance.

**ChaCha20-Poly1305** (RFC 8439): ChaCha20 produces the keystream, Poly1305 is a one-time MAC keyed from the first keystream block. 256-bit key, 96-bit nonce, 128-bit tag. Roughly several times faster than AES-GCM on CPUs without AES instructions [per source ~3x].

**Composition of cipher and MAC** (if you must build it): Encrypt-then-MAC is the only generically safe order (IPsec ESP). MAC-then-encrypt (TLS 1.0-1.2 CBC suites) and encrypt-and-MAC (some SSH modes) can leak through padding or error oracles. AEAD packages the safe order for you.

**GCM vs CBC+HMAC** (interview staple): GCM gives confidentiality and integrity in one pass and is parallelizable; CBC+HMAC needs two algorithms, correct ordering, constant-time verification, padding handling, and two keys. GCM's weakness is catastrophic nonce reuse.

## Example
AES-256-GCM in Java with AAD:

```java
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import java.security.SecureRandom;

public class AesGcm {
    private static final SecureRandom RNG = new SecureRandom();

    public static byte[] encrypt(SecretKey key, byte[] pt, byte[] aad) throws Exception {
        byte[] nonce = new byte[12];
        RNG.nextBytes(nonce);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, nonce));
        c.updateAAD(aad);
        byte[] ct = c.doFinal(pt); // ciphertext || 16-byte tag
        byte[] out = new byte[nonce.length + ct.length];
        System.arraycopy(nonce, 0, out, 0, nonce.length);
        System.arraycopy(ct, 0, out, nonce.length, ct.length);
        return out;
    }

    public static byte[] decrypt(SecretKey key, byte[] blob, byte[] aad) throws Exception {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, blob, 0, 12));
        c.updateAAD(aad);
        return c.doFinal(blob, 12, blob.length - 12); // throws AEADBadTagException on tamper
    }
}
```

For the Go equivalent see `02-randomness-and-nonces.md`.

**Algorithm choice (short)**: general use AES-256-GCM (or AES-128-GCM); no AES hardware or mobile: ChaCha20-Poly1305; stateless or many writers with weak nonce control: AES-GCM-SIV or XChaCha20-Poly1305; constrained IoT: AES-CCM; wrapping keys: AES-KW/KWP (RFC 3394/5649).

### Mode details from handbook 02 sections 2.3-2.8 (added by GAP-CRY)
- **CTR**: a block cipher turned into a stream cipher; typically a 96-bit nonce plus a 32-bit block counter. It gives no integrity, so never use it alone; pair it with HMAC or Poly1305, or use an AEAD. A repeated counter block under one key leaks the XOR of plaintexts, the same failure as GCM nonce reuse. AES-XTS (SP 800-38E) for disks is a different construction.
- **AES-SIV (RFC 5297) and AES-GCM-SIV (RFC 8452)**: nonce-misuse-resistant. With a repeated nonce the only leak is that the same (key, nonce, AAD, plaintext) was seen before. AES-SIV uses two AES keys (256/384/512 bits total); AES-GCM-SIV takes a 128- or 256-bit key and runs at about 0.7x GCM throughput on AES-NI (per source). Go's standard library has neither; the source suggests `secure-io/siv-go` and BoringSSL via cgo. Java: Bouncy Castle `GCMSIVBlockCipher`.
- **AES-CCM** (SP 800-38C, RFC 3610): CTR encryption plus CBC-MAC. Nonce 7-13 bytes, tag 4-16 bytes (`AES-128-CCM-8` is the 8-byte tag form). It needs the message length up front (not "online"), so it suits short frames, not streaming. Used by 802.11i, 802.15.4 (Zigbee, Thread) and BLE. Go's standard library has no CCM.
- **AES-KW and AES-KWP** (RFC 3394, RFC 5649, SP 800-38F): deterministic, nonce-less key wrap for wrapping keys under a KEK (HSM, KMS, JOSE `A256KW`, PKCS#11). The same key and wrapped key always give the same blob, so do not use it for arbitrary data. KWP handles inputs that are not a multiple of 8 bytes. In Java `"AESWrapPad"` is KWP (per source); plain KW is `"AESWrap"` [added background].
- **ChaCha20-Poly1305** (RFC 8439): 96-bit nonce, 256-bit key, about 256 GiB per (key, nonce) (per source); constant-time by construction; not FIPS-approved. **XChaCha20-Poly1305**: the 192-bit nonce makes random nonces safe (HChaCha20 derives a subkey); still an IETF draft, not an RFC. **Poly1305** is a one-time MAC: one key authenticates exactly one message.

> **Note (source conflict):** handbook 02 contradicts itself on SIV status. Section 2.4 says AES-SIV and AES-GCM-SIV are not NIST-approved and not CNSA 2.0 acceptable; the comparison table (2.9) marks them "Yes" and "Allowed" and the decision tree (2.10) picks GCM-SIV under "FIPS required". See the earlier note: treat as unverified and use AES-GCM where validation is mandatory.

> **Note (source conflict):** section 2.7 cites "RFC 7253 (NA)" and "SSH (RFC 8709)" for ChaCha20-Poly1305. RFC 7253 is OCB and RFC 8709 is Ed25519/Ed448 for SSH; the SSH cipher is OpenSSH's `chacha20-poly1305@openssh.com`. The table's "64 (KCV)" for AES-KW is also wrong: it is a 64-bit integrity check value, not a key check value [added background].

## Pitfalls and misconceptions
- **Nonce reuse in GCM**: keystream reuse leaks plaintext XOR and exposes the authentication key `H`, allowing arbitrary forgeries.
- **Releasing plaintext before the tag is verified** (streaming decrypt): gives an attacker modified plaintext and an oracle.
- **Using the same key for encryption and MAC, or the same key for multiple purposes**: derive separate keys with HKDF.
- **Treating AAD as secret**: it is only authenticated.
- **Truncating tags** to save bytes.
- **CBC with predictable IV** (BEAST-class) or without a MAC.
- **Variable-length data leaks length**: AEAD hides content, not size.
- `Cipher.getInstance("AES")` in Java defaults to ECB with the standard provider. Always spell out `AES/GCM/NoPadding`.

> **Note (source conflict):** `02_algorithms.md` marks AES-SIV and AES-GCM-SIV "FIPS 140-3: Yes" and CNSA-allowed. I could not confirm that; SIV and GCM-SIV are not in NIST SP 800-38 modes at the time of my knowledge. Treat their FIPS status as unverified and check the current CMVP/SP list before relying on it.

## Interview questions
1. **Why is ECB insecure?** Deterministic per block: identical plaintext blocks leak as identical ciphertext blocks, revealing structure.
2. **What does AEAD add to encryption?** Integrity and authenticity of the ciphertext and AAD, with a single failure result.
3. **Why prefer AES-GCM over AES-CBC+HMAC?** One standard primitive, no padding, parallelizable, fewer ways to misuse; CBC+HMAC needs correct order and constant-time checks.
4. **What breaks if a GCM nonce repeats?** Keystream reuse plus recoverable GHASH key: loss of confidentiality and forgeable tags.
5. **When would you pick ChaCha20-Poly1305?** Devices without AES acceleration, or where constant-time software performance matters.

## Recap
- Use AEAD only; AES-GCM or ChaCha20-Poly1305 by default.
- Never ECB; avoid CBC and bare CTR.
- 128-bit tags, unique nonces, rotate keys before 2^32 random-nonce messages.
- GCM-SIV or XChaCha20 for weak nonce control.
- Use AAD to bind context (version, key id, headers).
- Do not use 64-bit block ciphers (3DES).

## Sources
- `Cryptography_Engineering_Handbook/01_foundations.md` sections 2 (symmetric), 6.5 (composition), 8 (AEAD).
- `Cryptography_Engineering_Handbook/02_algorithms.md` sections 2.1-2.10 (AEAD comparison, decision tree; key sections only).
- `cryptography.png`, panels 1-8, copied as `assets/symmetric-crypto-aes-gcm-cheat-sheet.png`.
- Sweet32 note and Java ECB default are [added background].
