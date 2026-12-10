# Volume 2 spec map

Maps every row of the Volume 2 specification to parts, chapters, page targets and key concepts. Source: `../../Specification and details/Vol. 2.html` (spreadsheet export). Cell references below are to that sheet.

## A. What the spec says

| Cell | Content |
|---|---|
| A4 | Cryptography: Unlocked, Volume 2 |
| B5 | The Engineering: Mathematics, Algorithms and Implementation |
| E5 | Length: 350 to 400 pages |
| F5 | 18 chapters; code examples, mathematical walkthroughs and practical labs |
| G5 | Developer (level tag, outside the header row) |
| C6 | Audience: software developers, computer science students, engineers and technical professionals |
| D7 to D19 | Thirteen topic rows (see section B) |

No parts, no chapter numbers, no per-chapter pages, no Volume 2 cover, and no chapter titles are given. Two images are embedded in the sheet but are not in `resources/` (the files there belong to Volume 1).

## B. Topic rows and their chapters

| Sheet row | Spec topic (column D) | Chapter(s) | Note |
|---|---|---|---|
| 7 | Mathematical foundations: number theory, modular arithmetic | 1 | |
| 8 | Prime numbers, GCD, Euler's theorem | 2 | |
| 9 | Randomness, entropy and secure random number generation | 3 | |
| 10 | XOR, bitwise operations and finite fields | 4 | |
| 11 | AES, DES and ChaCha20 | 5 and 6 | Split: block ciphers (5), stream cipher (6) |
| 12 | RSA, Diffie-Hellman and ECC | 7 and 8 | Split: RSA and DH (7), ECC (8) |
| 13 | SHA-2, SHA-3 and BLAKE | 9 and 10 | Split: SHA-2 (9), SHA-3 and BLAKE (10) |
| 14 | HMAC, HKDF and key derivation | 11 and 12 | Split: HMAC (11), HKDF and KDFs (12) |
| 15 | Digital signatures: RSA, ECDSA and EdDSA | 13 | |
| 16 | Cryptographic APIs and libraries | 14 | |
| 17 | OpenSSL and Java Cryptography Architecture | 15 | |
| 18 | Python and Java implementation exercises | 16 | |
| 19 | Secure key storage, rotation and lifecycle management | 17 and 18 | Split: storage (17), rotation and lifecycle (18) |

The five splits take the 13 rows to 18 chapters. The spec's "18 chapters" is kept. Confirm with the authors (README, open decision 1).

## C. Parts (proposed, not in spec)

| Part | Title | Chapters | Pages (framework) |
|---|---|---|---|
| I | Mathematical Foundations | 1 to 4 | 80 |
| II | Symmetric Encryption | 5 to 6 | 38 |
| III | Public-Key Cryptography | 7 to 8 | 44 |
| IV | Hashing and Key Derivation | 9 to 12 | 70 |
| V | Signatures, Libraries and Implementation | 13 to 16 | 84 |
| VI | Keys in Practice | 17 to 18 | 34 |

Total: 350 chapter pages. Part totals are sums of the chapter budgets in section D.

## D. Chapter map

Code column: **expected** (a listing is central), **optional** (a listing helps but the chapter stands without it). Learning outcomes are in the chapter prereq strips in `book2/`. Concepts are in `VOL2-GUARDRAILS.md` section 7.2.

| Ch | Working title | Part | Pages | Target words | Min figures | Vol 2 before | Volume 1 recap | Code | Boundary teasers (Vol 3 / 4 / 5) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Number Theory and Modular Arithmetic | I | 18 | 5,130 | 5 | none | Ch 7 (clock arithmetic) | optional | none |
| 2 | Primes, GCD and Euler's Theorem | I | 22 | 6,270 | 6 | 1 | Ch 7 (primes, one-way intuition) | expected (Euclid) | none |
| 3 | Randomness, Entropy and Secure Random Numbers | I | 20 | 5,700 | 5 | none | Ch 6 (entropy in bits) | expected (secrets, SecureRandom) | Vol 3: weak randomness as attacks |
| 4 | XOR, Bitwise Operations and Finite Fields | I | 20 | 5,700 | 5 | 1 | Ch 7 (binary, XOR light) | expected (bit operations) | none |
| 5 | Block Ciphers: DES and AES | II | 22 | 6,270 | 6 | 1, 4 | Ch 3, Ch 5 | expected (ECB vs CBC/GCM on vectors) | Vol 3: padding oracle, differential |
| 6 | ChaCha20 and Stream Ciphers | II | 16 | 4,560 | 4 | 4, 5 | Ch 3 | expected (quarter round, RFC vector) | Vol 3: side channels |
| 7 | RSA and Diffie-Hellman | III | 24 | 6,840 | 6 | 1, 2 | Ch 5, Ch 7 | expected (toy RSA, DH with library) | Vol 4: TLS and certificates; Vol 5: one sentence on quantum threat |
| 8 | Elliptic-Curve Cryptography | III | 20 | 5,700 | 5 | 2, 7 | Ch 5, Ch 7 | expected (ECDH with library) | Vol 5: advanced curve theory, pairings |
| 9 | SHA-2 in Depth | IV | 18 | 5,130 | 5 | 4 | Ch 8 | expected (SHA-256 known answers) | Vol 3: collision finding |
| 10 | SHA-3, BLAKE and the Sponge | IV | 18 | 5,130 | 5 | 9 | Ch 8 | expected (SHA3, BLAKE2 vectors) | none |
| 11 | HMAC: Keyed Hashing for Message Authentication | IV | 18 | 5,130 | 5 | 9 | Ch 8, Ch 10 | expected (HMAC vectors, compare_digest) | Vol 3: length extension and timing |
| 12 | HKDF and Key Derivation | IV | 16 | 4,560 | 4 | 3, 11 | Ch 4, Ch 6 | expected (RFC 5869 vectors) | Vol 4: TLS 1.3 key schedule |
| 13 | Digital Signatures: RSA, ECDSA and EdDSA | V | 24 | 6,840 | 6 | 7, 8, 9 | Ch 9 | expected (sign and verify) | Vol 4: X.509; Vol 5: one sentence on post-quantum |
| 14 | Cryptographic APIs and Libraries | V | 18 | 5,130 | 5 | 5, 13 | Ch 2 (Kerckhoffs) | expected (misuse examples and fixes) | Vol 3: implementation bugs; Vol 4: service architecture |
| 15 | OpenSSL and the Java Cryptography Architecture | V | 20 | 5,700 | 5 | 12, 14 | Ch 3 | expected (OpenSSL commands, JCA) | Vol 4: TLS, PKCS #11 |
| 16 | Implementation Exercises in Python and Java | V | 22 | 6,270 | 6 | 2, 4, 9, 11, 13 | Ch 15 (labs) | expected (central) | Vol 3: testing and verification |
| 17 | Secure Key Storage | VI | 18 | 5,130 | 5 | 12, 14 | Ch 4, Ch 13 | expected (PKCS12 KeyStore) | Vol 4: HSM, PKCS #11, KMS |
| 18 | Key Rotation and the Key Lifecycle | VI | 16 | 4,560 | 4 | 17, 12 | Ch 4 (rotation concept) | optional (versioned format) | Vol 4: certificate lifecycle, ACME; Vol 5: crypto-agility |
| | **Total** | | **350** | **99,750** | | | | | |

Front and back matter: preface 6 pages, how-to-use 3, glossary 5, references 5, answers compact, index and closing 5. Grand total about 374 pages.

## E. Volume boundaries (from the spec rows of Volumes 1, 3, 4 and 5)

| Volume | Spec topics that touch Volume 2 | Volume 2 treatment |
|---|---|---|
| 1 | "What NOT to include": AES, DES, ChaCha20; RSA, ECC, DH; SHA-256, SHA-3, BLAKE; modular proofs; HMAC, HKDF | Volume 2 owns these in full |
| 3 | Cryptanalysis fundamentals; brute force; classical cipher analysis; differential and linear; side channels; timing and cache; padding oracle; replay and downgrade; weak randomness and key-management failures; implementation vulnerabilities; protocol analysis; threat modelling; secure implementation; testing, auditing, verification | Boundary only. Each row names the chapter where a teaser is due (section D) |
| 4 | TLS 1.2 and 1.3; PKI and certificate lifecycle; X.509 and ACME; HSM and PKCS #11; OAuth 2.0 and OIDC; secure API and microservices; distributed key distribution; end-to-end messaging; blockchain; cloud KMS; IoT; secure boot; payments; enterprise governance | Boundary only (ch 7, 12, 13, 14, 15, 17, 18) |
| 5 | Advanced ECC; pairing-based cryptography; ZKP; zk-SNARKs and zk-STARKs; MPC; FHE; enclaves; quantum computing; PQC; lattice; ML-KEM and ML-DSA; SLH-DSA; hybrid; crypto-agility; formal verification; research directions | Boundary only, at most one sentence each (ch 7, 8, 13, 18) |

## F. Concepts by chapter (quick view)

The full table with definitions and the Volume 1 recap list is in `VOL2-GUARDRAILS.md` section 7. The short version:

1. modular arithmetic. 2. primes, GCD, Euler. 3. entropy, CSPRNG. 4. XOR, GF(2^8). 5. block cipher, modes, padding. 6. stream cipher, ARX, AEAD. 7. RSA, DH, OAEP. 8. ECC, ECDH. 9. Merkle–Damgård, SHA-2, birthday bound. 10. sponge, SHA-3, BLAKE2. 11. HMAC, constant-time check. 12. HKDF, password KDFs. 13. hash-then-sign, RSA-PSS, ECDSA, Ed25519. 14. misuse-resistant APIs, transformation strings. 15. OpenSSL, JCA engines. 16. known-answer tests. 17. key stores, envelope encryption. 18. cryptoperiod, key versions, re-encryption.

## G. Gaps and ambiguities in the spec

1. 18 chapters but 13 topic rows: resolved by splitting five rows (section B).
2. No parts: six parts proposed (section C).
3. No per-chapter page targets: framework split of the 350 to 400 range (section D).
4. "BLAKE" has three variants (BLAKE, BLAKE2, BLAKE3): BLAKE2 chosen by default.
5. "AES, DES and ChaCha20" does not mention modes or padding; included as mechanics.
6. The two embedded images in `Vol. 2.html` are not in `resources/`; their content is unknown.
7. No Volume 2 cover; `assets/COVER-NOTE.txt` is the placeholder.
8. No Volume 2 authors; the series authors are listed in the series specification.
9. The spec does not set an answers-page budget.
10. The spec's Volume 1 chapter pages (12 to 18) and Volume 2 totals are not in one table; the Volume 2 chapter budgets here are estimates.
11. Chapter titles are working titles, derived from the topic rows.
12. The spec does not say whether code must run on Python 3.10, 3.12 or later; Python 3.10+ is the Volume 1 floor.

## H. Cross-volume teaser count (framework)

Teaser boxes planned in the chapter security sections: Volume 3 (ch 3, 5, 6, 9, 11, 14, 16), Volume 4 (ch 7, 12, 13, 14, 15, 17, 18), Volume 5 (ch 7, 8, 13, 18). Each is a stub until the chapter is written.
