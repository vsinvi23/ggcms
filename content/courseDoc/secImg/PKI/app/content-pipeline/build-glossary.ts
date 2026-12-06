import type { Chapter, GlossaryEntry } from './chapter-schema.ts'
import { slugify, stripToPlainText } from './extract-callouts.ts'

/**
 * Curated seed list — the terms an encyclopedia-style glossary should surface first.
 * Spans crypto foundations, PKI/X.509, TLS, PQC, and the JWT/OAuth platform topics.
 * Each maps to the first strong occurrence across the parsed corpora at build time;
 * hand corrections layer on top via glossary-overrides.ts at runtime, not here.
 */
export const GLOSSARY_SEED_TERMS: string[] = [
  'Symmetric Cryptography', 'Asymmetric Cryptography', 'AES', 'ChaCha20', 'RSA', 'ECC',
  'ECDSA', 'ECDH', 'Ed25519', 'Diffie-Hellman', 'Perfect Forward Secrecy', 'AEAD',
  'HMAC', 'SHA-256', 'Hash Function', 'Key Derivation Function', 'HKDF', 'Argon2',
  'PBKDF2', 'Salt', 'Nonce', 'Digital Signature', 'Public Key Infrastructure',
  'Certificate Authority', 'Registration Authority', 'X.509', 'Certificate Signing Request',
  'Chain of Trust', 'Root Certificate', 'Intermediate Certificate', 'Certificate Revocation List',
  'OCSP', 'OCSP Stapling', 'Certificate Transparency', 'ACME', 'EST', 'SCEP',
  'Hardware Security Module', 'PKCS#11', 'Key Ceremony', 'FIPS 140-3', 'TLS Handshake',
  'TLS 1.3', 'Cipher Suite', 'mTLS', 'SNI', 'SPIFFE', 'SPIRE', 'Zero Trust',
  'Bleichenbacher Attack', 'ROBOT Attack', 'Heartbleed', 'POODLE', 'STRIDE',
  'Harvest Now Decrypt Later', 'Post-Quantum Cryptography', 'ML-KEM', 'ML-DSA', 'SLH-DSA',
  'FN-DSA', 'Hybrid Certificate', 'Crypto-Agility', 'Shor\'s Algorithm', 'Grover\'s Algorithm',
  'JWT', 'JOSE', 'JWKS', 'JWS', 'JWE', 'alg:none Attack', 'Key Confusion Attack', 'DPoP',
  'OAuth 2.0', 'OpenID Connect', 'PKCE', 'Authorization Code Flow', 'Client Credentials Flow',
  'PAR', 'RAR', 'WebAuthn', 'Passkey', 'FIDO2', 'Secure Enclave', 'Android Keystore',
  'Envelope Encryption', 'Key Management Service', 'Cross-Certification', 'Bridge CA',
  'Domain Validation', 'Organization Validation', 'Extended Validation', 'Short-Lived Certificate',
]

const WINDOW = 420

export function buildGlossary(chapters: Chapter[]): GlossaryEntry[] {
  const entries: GlossaryEntry[] = []

  for (const term of GLOSSARY_SEED_TERMS) {
    const pattern = new RegExp(`\\b${escapeRegExp(term).replace(/\\'/g, "['’]")}\\b`, 'i')
    let found: { chapter: Chapter; sectionIdx: number; excerpt: string; plainEnglish: string | null } | null = null
    const refs: { chapterId: string; sectionId: string }[] = []

    for (const chapter of chapters) {
      chapter.sections.forEach((section, idx) => {
        if (!pattern.test(section.plainText)) return
        refs.push({ chapterId: chapter.id, sectionId: section.id })
        if (found) return
        const matchIdx = section.plainText.search(pattern)
        const start = Math.max(0, matchIdx - 60)
        const excerpt = section.plainText.slice(start, start + WINDOW).trim()
        found = {
          chapter,
          sectionIdx: idx,
          excerpt,
          plainEnglish: extractPlainEnglish(section.markdown, term),
        }
      })
    }

    if (!found) continue
    entries.push({
      term,
      slug: slugify(term),
      plainEnglish: found.plainEnglish,
      expertExcerpt: found.excerpt,
      sourceRefs: refs.slice(0, 8),
    })
  }

  return entries
}

function extractPlainEnglish(markdown: string, _term: string): string | null {
  for (const block of markdown.matchAll(/^(>.*\*\*In Plain English:?\*\*[\s\S]*?)(?=\n\n|\n#|$)/gim)) {
    const text = stripToPlainText(block[1])
    if (text) return text.slice(0, 500)
  }
  return null
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
