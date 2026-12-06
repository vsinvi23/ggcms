# Index fragment: CRY1 (docs 01-09, Cryptography Engineering)

Recommended reading order:

1. `01-cryptography-foundations.md` - Security properties, attacker models (COA to CCA2), STRIDE-to-crypto mapping, hybrid encryption and agility.
2. `02-randomness-and-nonces.md` - CSPRNGs, nonce/IV rules, birthday bound, replay protection, real RNG failures.
3. `03-symmetric-encryption-and-aead.md` - Block/stream ciphers, modes, AES-GCM and ChaCha20-Poly1305 internals, nonce reuse, GCM vs CBC+HMAC.
4. `04-hashes-macs-and-kdfs.md` - Hash properties, length extension, HMAC, HKDF, password hashing with Argon2id/PBKDF2.
5. `05-public-key-and-signatures.md` - RSA, DH/ECDH/X25519, forward secrecy, RSA-PSS, ECDSA nonce failure, Ed25519, CVE-2022-21449.
6. `06-tls-13-handshake-and-records.md` - TLS 1.3 message flow, HKDF key schedule, record protection, HRR, 0-RTT, KeyUpdate, alerts, downgrade protection, 1.2 vs 1.3.
7. `07-ssl-tls-certificates-and-validation.md` - X.509 fields and extensions, DV/OV/EV and certificate types, validation steps, revocation, mTLS, pinning.
8. `08-common-mistakes-and-hardening.md` - Padding oracles, Bleichenbacher, side channels, TLS misconfigurations, code anti-patterns, defaults, source corrections.
9. `09-pki-handbook-crosswalk.md` - Maps handbook PKI section to PKI book chapters and lists unique items the PKI module should keep.

Suggested study path:
- Start with 01 then 02-04 to get the symmetric toolbox (AEAD, nonces, MAC/HKDF) before any protocol.
- Read 05 to understand key exchange and signatures, then 06 to see them assembled in TLS 1.3.
- Read 07 for how a client decides to trust a server, then do the OpenSSL commands in 06 and 07 against a real host.
- Use 08 as a review checklist and interview drill; check the source-conflict notes first.
- Read 09 only when you move into the PKI module.
- Continue with the post-quantum and operations documents (10-19) after 08.
