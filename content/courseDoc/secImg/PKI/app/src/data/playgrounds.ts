export interface PlaygroundMeta {
  id: string
  title: string
  description: string
  status: 'available' | 'planned'
}

export const PLAYGROUNDS: PlaygroundMeta[] = [
  {
    id: 'rsa-ecc',
    title: 'RSA / ECC — Sign & Verify',
    description: 'Keygen, sign, verify, and watch verification fail on a tampered message.',
    status: 'available',
  },
  {
    id: 'hashing-integrity',
    title: 'Hashing & Integrity',
    description: 'SHA-2 digests, HMAC authentication, and PBKDF2 password derivation.',
    status: 'available',
  },
  { id: 'tls-handshake', title: 'TLS Handshake Visualizer', description: 'TLS 1.2/1.3 handshake, step by step.', status: 'planned' },
  { id: 'cert-chain', title: 'X.509 Certificate Chain', description: 'Build and validate a certificate chain.', status: 'planned' },
  { id: 'pqc-hybrid-kex', title: 'PQC Hybrid Key Exchange', description: 'ML-KEM + ECDH hybrid key exchange sandbox.', status: 'planned' },
  { id: 'jwt-jose', title: 'JWT / JOSE', description: 'Sign, verify, and attack JWTs (alg:none, key confusion).', status: 'planned' },
  { id: 'oauth-oidc', title: 'OAuth 2.0 / OIDC', description: 'Authorization code + PKCE flow simulator.', status: 'planned' },
]
