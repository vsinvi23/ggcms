const subtle = () => globalThis.crypto.subtle

function algFor(key: CryptoKey): EcdsaParams | AlgorithmIdentifier {
  if (key.algorithm.name === 'ECDSA') return { name: 'ECDSA', hash: 'SHA-256' } satisfies EcdsaParams
  return { name: key.algorithm.name }
}

export async function signPayload(privateKey: CryptoKey, data: Uint8Array): Promise<ArrayBuffer> {
  return subtle().sign(algFor(privateKey), privateKey, data as BufferSource)
}

export async function verifySignature(
  publicKey: CryptoKey,
  signature: ArrayBuffer | Uint8Array,
  data: Uint8Array,
): Promise<boolean> {
  return subtle().verify(algFor(publicKey), publicKey, signature as BufferSource, data as BufferSource)
}
