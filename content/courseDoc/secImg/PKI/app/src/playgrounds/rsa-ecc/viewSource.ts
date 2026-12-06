export const RSA_ECC_VIEW_SOURCE: Record<string, string> = {
  'generate-keypair': `// RSA
const keyPair = await crypto.subtle.generateKey(
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
  true, ['sign', 'verify'],
)

// ECDSA
const keyPair = await crypto.subtle.generateKey(
  { name: 'ECDSA', namedCurve: 'P-256' },
  true, ['sign', 'verify'],
)`,
  'sign-message': `const data = new TextEncoder().encode(message)
const signature = await crypto.subtle.sign(
  { name: 'ECDSA', hash: 'SHA-256' }, // or { name: 'RSASSA-PKCS1-v1_5' } for RSA
  privateKey,
  data,
)`,
  'verify-original': `const ok = await crypto.subtle.verify(
  { name: 'ECDSA', hash: 'SHA-256' }, // or { name: 'RSASSA-PKCS1-v1_5' } for RSA
  publicKey,
  signature,
  new TextEncoder().encode(message),
)`,
  'verify-tampered': `// Same call, one byte different in the message input:
const ok = await crypto.subtle.verify(alg, publicKey, signature, tamperedBytes)
// ok === false — any change to the signed bytes invalidates the signature.`,
}
