import { pkcs8ToPem, spkiToPem } from './encoding'

const subtle = () => globalThis.crypto.subtle

export async function generateRsaKeyPair(
  modulusLength: 2048 | 3072 | 4096 = 2048,
): Promise<CryptoKeyPair> {
  return subtle().generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  )
}

export async function generateEcKeyPair(
  namedCurve: 'P-256' | 'P-384' | 'P-521' = 'P-256',
): Promise<CryptoKeyPair> {
  return subtle().generateKey({ name: 'ECDSA', namedCurve }, true, ['sign', 'verify'])
}

export async function exportPublicKeyPem(key: CryptoKey): Promise<string> {
  const der = await subtle().exportKey('spki', key)
  return spkiToPem(der)
}

export async function exportPrivateKeyPem(key: CryptoKey): Promise<string> {
  const der = await subtle().exportKey('pkcs8', key)
  return pkcs8ToPem(der)
}
