export const HASHING_VIEW_SOURCE: Record<string, string> = {
  'sha256-digest': `const digest = await crypto.subtle.digest(
  'SHA-256',
  new TextEncoder().encode(message),
)`,
  'hmac-sign': `const key = await crypto.subtle.importKey(
  'raw', new TextEncoder().encode(secret),
  { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify'],
)
const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message))`,
  'hmac-verify': `const validOriginal = await crypto.subtle.verify('HMAC', key, tag, originalBytes)
const validTampered = await crypto.subtle.verify('HMAC', key, tag, tamperedBytes)
// validOriginal === true, validTampered === false`,
  'pbkdf2-derive': `const salt = crypto.getRandomValues(new Uint8Array(16))
const baseKey = await crypto.subtle.importKey('raw', passwordBytes, 'PBKDF2', false, ['deriveBits'])
const bits = await crypto.subtle.deriveBits(
  { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
  baseKey,
  256,
)`,
}
