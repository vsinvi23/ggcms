export interface TrackChapterRef {
  chapterId: string
  label: string
  /** One-sentence learning objective, sourced from the chapter's own opening paragraph. */
  objective?: string
  /** Playground id (see data/playgrounds.ts) to surface as a "Practice this now" CTA. */
  playgroundId?: string
}

export interface Track {
  id: string
  title: string
  description: string
  chapters: TrackChapterRef[]
}

export const TRACKS: Track[] = [
  {
    id: 'pki-enterprise-trust',
    title: 'PKI & Enterprise Trust',
    description:
      'From first principles of trust to certificate lifecycle, TLS, enterprise/hybrid/cloud-native PKI, zero trust, HSMs, threat modeling, and real incident case studies.',
    chapters: [
      { chapterId: 'pki-01-why-pki-exists', label: 'Why PKI Exists' },
      {
        chapterId: 'pki-02-cryptography-deep-dive',
        label: 'Cryptography Deep Dive',
        objective:
          'Ground PKI’s public-key claim in the actual mathematics — RSA, ECC, hashing, and digital signatures — including why each algorithm choice was made and what breaks it.',
        playgroundId: 'rsa-ecc',
      },
      { chapterId: 'pki-03-pki-components', label: 'PKI Components' },
      { chapterId: 'pki-04-certificate-lifecycle', label: 'The Full Certificate Lifecycle' },
      { chapterId: 'pki-05-tls-deep-dive', label: 'TLS Deep Dive' },
      { chapterId: 'pki-06-enterprise-pki-platforms', label: 'Enterprise PKI Platforms' },
      { chapterId: 'pki-07-hybrid-pki', label: 'Hybrid PKI, Roots & Cross-Certification' },
      { chapterId: 'pki-08-cloud-native-pki', label: 'Cloud-Native PKI' },
      { chapterId: 'pki-09-zero-trust-identity', label: 'Zero Trust Identity' },
      { chapterId: 'pki-10-mtls-brokerage', label: 'mTLS Brokerage' },
      { chapterId: 'pki-11-hsm', label: 'Hardware Security Modules' },
      { chapterId: 'pki-12-enterprise-challenges', label: 'Enterprise Challenges' },
      { chapterId: 'pki-13-threat-modeling', label: 'Threat Modeling' },
      { chapterId: 'pki-14-pki-operations', label: 'PKI Operations' },
      { chapterId: 'pki-15-interview-masterclass', label: 'Interview Masterclass' },
      { chapterId: 'pki-16-case-studies', label: 'Case Studies' },
      { chapterId: 'pki-17-future-of-pki', label: 'The Future of PKI' },
    ],
  },
  {
    id: 'crypto-engineering',
    title: 'Cryptography Engineering',
    description:
      'Expert-depth engineering reference with paired Go + Java code: foundations, algorithms, PKI, TLS, JWT/OAuth/WebAuthn platform security, ops & compliance, and PQC.',
    chapters: [
      { chapterId: 'handbook-01-foundations', label: 'Foundations' },
      {
        chapterId: 'handbook-02-algorithms',
        label: 'Algorithm Reference',
        objective:
          'An algorithm-by-algorithm engineering reference for the primitives you’ll actually deploy — AEAD ciphers, RSA/ECC/EdDSA, hash functions, KDFs, MACs, TLS cipher suites, and post-quantum algorithms.',
        playgroundId: 'hashing-integrity',
      },
      { chapterId: 'handbook-03-pki', label: 'PKI' },
      { chapterId: 'handbook-04-tls', label: 'TLS' },
      { chapterId: 'handbook-05-platform-and-secdev', label: 'Platform & SecDev (JWT, OAuth, WebAuthn)' },
      { chapterId: 'handbook-06-ops-compliance-cases', label: 'Ops, Compliance & Case Studies' },
      { chapterId: 'handbook-07-pqc', label: 'Post-Quantum Cryptography' },
    ],
  },
  {
    id: 'post-quantum-migration',
    title: 'Post-Quantum Migration',
    description:
      'Cross-cutting track pairing the engineering-depth PQC reference with the PKI roadmap chapter on hybrid certs, crypto-agility, and passkeys.',
    chapters: [
      { chapterId: 'handbook-07-pqc', label: 'Post-Quantum Cryptography (engineering reference)' },
      { chapterId: 'pki-17-future-of-pki', label: 'The Future of PKI (roadmap & hybrid migration)' },
    ],
  },
]

export function findTrack(trackId: string): Track | undefined {
  return TRACKS.find((t) => t.id === trackId)
}

export function findChapterTrack(chapterId: string): Track | undefined {
  return TRACKS.find((t) => t.chapters.some((c) => c.chapterId === chapterId))
}
