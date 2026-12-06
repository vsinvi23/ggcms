const subtle = () => globalThis.crypto.subtle

export type HashAlg = 'SHA-256' | 'SHA-384' | 'SHA-512'

export async function digest(alg: HashAlg, data: Uint8Array): Promise<ArrayBuffer> {
  return subtle().digest(alg, data as BufferSource)
}

export async function hmacKeyFromRaw(rawKey: Uint8Array, hash: HashAlg = 'SHA-256'): Promise<CryptoKey> {
  return subtle().importKey('raw', rawKey as BufferSource, { name: 'HMAC', hash }, false, ['sign', 'verify'])
}

export async function hmacSign(key: CryptoKey, data: Uint8Array): Promise<ArrayBuffer> {
  return subtle().sign('HMAC', key, data as BufferSource)
}

export async function hmacVerify(
  key: CryptoKey,
  signature: ArrayBuffer | Uint8Array,
  data: Uint8Array,
): Promise<boolean> {
  return subtle().verify('HMAC', key, signature as BufferSource, data as BufferSource)
}

export async function pbkdf2Derive(
  password: Uint8Array,
  salt: Uint8Array,
  iterations: number,
  hash: HashAlg = 'SHA-256',
  lengthBits = 256,
): Promise<ArrayBuffer> {
  const baseKey = await subtle().importKey('raw', password as BufferSource, 'PBKDF2', false, [
    'deriveBits',
  ])
  return subtle().deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations, hash },
    baseKey,
    lengthBits,
  )
}

export function randomBytes(length: number): Uint8Array {
  return globalThis.crypto.getRandomValues(new Uint8Array(length))
}
