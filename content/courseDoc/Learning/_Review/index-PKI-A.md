## PKI and certificates: part A (foundations to cloud-native)

1. [01-why-pki-exists.md](07-PKI-and-Certificates/01-why-pki-exists.md) - The trust problem, why asymmetric crypto needs a CA, PKI history, and why OAuth/JWT sit on top of PKI.
2. [02-cryptography-deep-dive.md](07-PKI-and-Certificates/02-cryptography-deep-dive.md) - RSA, ECDSA, hashes, forward secrecy, algorithm comparison and post-quantum migration for PKI.
3. [03-pki-components.md](07-PKI-and-Certificates/03-pki-components.md) - Roots, intermediates, RA, AIA, CRL, OCSP, CT, TSA, CP/CPS and how each fails.
4. [04-certificate-lifecycle.md](07-PKI-and-Certificates/04-certificate-lifecycle.md) - CSR to expiry: SAN, KU/EKU, ACME/EST/SCEP/CMP, validation, rotation, revocation and the shrinking validity limits.
5. [05-tls-deep-dive.md](07-PKI-and-Certificates/05-tls-deep-dive.md) - TLS 1.2 vs 1.3 handshakes, resumption, 0-RTT, downgrade defences, SNI/ECH, mTLS.
6. [06-enterprise-pki-platforms.md](07-PKI-and-Certificates/06-enterprise-pki-platforms.md) - ADCS, EJBCA, Vault, step-ca, cloud and public CAs, orchestration, and how to choose.
7. [07-hybrid-pki.md](07-PKI-and-Certificates/07-hybrid-pki.md) - Cross-certification, bridge CAs, name constraints and M&A trust unification without a flag day.
8. [08-cloud-native-pki.md](07-PKI-and-Certificates/08-cloud-native-pki.md) - SPIFFE/SPIRE attestation, SVIDs, service mesh mTLS, cert-manager and federation.

### Suggested study path
- Read 01, then 02 for the cryptography PKI depends on; pair with `../06-Cryptography-Engineering/` for primitives.
- Read 03 and 04 together: components first, then the lifecycle, spending extra time on revocation and soft-fail.
- Read 05 and be able to draw the TLS 1.3 handshake and explain 0-RTT replay from memory.
- Read 06 and 07 as the design-review pair: platform choice, then how multiple PKIs interoperate.
- Finish with 08 for workload identity, then continue with the second half of the module (PKI-B) on Zero Trust, HSM, threat modelling and operations.
- Before relying on any date or vendor claim, check the "source conflict" notes flagged "verify".
