export type SignAlgorithm = 'RSA' | 'ECDSA'

export interface RsaEccState {
  algorithm: SignAlgorithm
  message: string
  tamperedMessage: string
  keyPair?: CryptoKeyPair
  publicKeyPem?: string
  privateKeyPem?: string
  signatureHex?: string
  verifiedOriginal?: boolean
  verifiedTampered?: boolean
}
