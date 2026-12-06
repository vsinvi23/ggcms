# Conceptual Flow — How This Book Is Structured

This is the map the entire book is built from. Every chapter attaches to one node below. Use it to
orient yourself before diving into any chapter, and come back to it whenever a topic feels
disconnected from the whole.

```
                                          PKI
                                           │
                ┌──────────────────────────┼───────────────────────────┐
                │                          │                           │
          Cryptography                Trust Model              Certificate Lifecycle
        (Ch 2)                        (Ch 1, 3)                (Ch 4)
                │                          │                           │
       ┌────────┴────────┐        ┌────────┴────────┐         ┌────────┴────────┐
   Public Key          CA/RA   Chain of Trust   Root/Intermediate   Enrollment
   Private Key      Directory  Validation       CA                 Renewal
   CSR               HSM       Revocation       CT Logs             Rotation
   Algorithms        AIA/CRL   OCSP/Stapling     Cross/Bridge CA     Automation
                                           │
                                           ▼
                                    Enterprise PKI
                                     (Ch 6, 5 feeds in)
                                           │
                ┌──────────────────────────┼───────────────────────────┐
                │                          │                           │
          Internal PKI               Public PKI                  Hybrid PKI
          (Ch 6)                     (Ch 6)                      (Ch 7)
                │                          │                           │
           ADCS                     DigiCert                   Cross Trust
           EJBCA                    Entrust                     Multi-CA
           Vault PKI                Sectigo                     Federation
                                           │
                                           ▼
                                  Modern Cloud PKI
                                     (Ch 8)
                                           │
                ┌──────────────────────────┼───────────────────────────┐
                │                          │                           │
             SPIFFE                  Service Mesh                Kubernetes
             SPIRE                   Istio / Envoy /             cert-manager
                                      Linkerd / Consul            Vault
                                           │
                                           ▼
                              Advanced Architect Topics
                    (Ch 9 Zero Trust · Ch 10 Brokerage · Ch 11 HSM ·
                     Ch 13 Threat Model · Ch 15 PQC/Future)
                                           │
             ┌──────────────┬─────────────┼─────────────┬──────────────┐
             │              │             │             │              │
        mTLS          Certificate      HSM          Certificate     ACME / EST /
     Brokerage        Automation    Integration    Transparency        SCEP
        │                                                               │
        │              ┌────────────────────────────────────────────────┘
        │              │
    PKCS#11      Quantum-Safe PKI ── Short-Lived Certs ── Workload Identity ── Zero Trust PKI
```

## How to read this

- **Top of the tree (PKI → Trust Model / Crypto / Lifecycle)** is Part 1–3 — the fundamentals.
  Nobody skips this and gets away with it in a Staff+ interview.
- **Enterprise PKI branch** (Internal / Public / Hybrid) is Part 4–5 — where most "design our PKI"
  interview questions live, and where product choice (ADCS vs EJBCA vs Vault vs cloud CA) matters.
- **Modern Cloud PKI branch** (SPIFFE/SPIRE, Service Mesh, Kubernetes) is Part 6 — the fastest-moving
  area and increasingly the *default* expectation for Staff/Principal candidates.
- **Advanced Architect Topics** is Parts 7–11 and 15 — this is what separates a Senior Engineer
  answer from a Principal Architect answer: brokerage across trust domains, HSM key ceremonies,
  full STRIDE threat modeling, and the PQC transition.
- Parts 12–14 (**Operations, Interview Masterclass, Case Studies**) sit orthogonal to this diagram —
  they are the *applied* layer that pulls from every branch above.

## Cross-references
- Trust Model concepts (chain of trust, revocation) → detailed fully in [Chapter 3 — PKI Components](chapters/part01-foundations/03-pki-components.md) and [Chapter 4 — Certificate Lifecycle](chapters/part02-certificate-lifecycle/04-certificate-lifecycle.md).
- "Modern Cloud PKI" branch → [Chapter 8 — Cloud Native PKI](chapters/part06-cloud-native-pki/08-cloud-native-pki.md).
- "Advanced Architect Topics" branch → Chapters 9, 10, 11, 13, 17.
- See [00-TOC.md](00-TOC.md) for the full chapter index and status.
