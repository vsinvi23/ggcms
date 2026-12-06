export interface HashingState {
  message: string
  tamperedMessage: string
  hmacSecret: string
  password: string
  sha256Hex?: string
  sha256HexTampered?: string
  hmacKey?: CryptoKey
  hmacHex?: string
  hmacValidOriginal?: boolean
  hmacValidTampered?: boolean
  pbkdf2SaltHex?: string
  pbkdf2Hex?: string
}
