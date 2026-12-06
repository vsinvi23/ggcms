export function utf8ToBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

export function bytesToUtf8(bytes: ArrayBuffer | Uint8Array): string {
  return new TextDecoder().decode(bytes)
}

export function toHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function toBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export function toBase64Url(buffer: ArrayBuffer | Uint8Array): string {
  return toBase64(buffer).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function pemToDer(pem: string): Uint8Array {
  const b64 = pem.replace(/-----(BEGIN|END)[^-]+-----/g, '').replace(/\s+/g, '')
  return fromBase64(b64)
}

function derToPem(der: ArrayBuffer, label: string): string {
  const b64 = toBase64(der)
  const lines = b64.match(/.{1,64}/g) ?? []
  return `-----BEGIN ${label}-----\n${lines.join('\n')}\n-----END ${label}-----`
}

export function spkiToPem(der: ArrayBuffer): string {
  return derToPem(der, 'PUBLIC KEY')
}

export function pkcs8ToPem(der: ArrayBuffer): string {
  return derToPem(der, 'PRIVATE KEY')
}

export function pemToSpkiDer(pem: string): Uint8Array {
  return pemToDer(pem)
}

export function pemToPkcs8Der(pem: string): Uint8Array {
  return pemToDer(pem)
}
