import type { PlaygroundStepDef } from '../../lib/sdk/engine/PlaygroundEngine'
import {
  digest,
  hmacKeyFromRaw,
  hmacSign,
  hmacVerify,
  pbkdf2Derive,
  randomBytes,
  toHex,
  utf8ToBytes,
} from '../../lib/sdk/crypto'
import type { HashingState } from './types'

export function buildHashingSteps(): PlaygroundStepDef<HashingState>[] {
  return [
    {
      id: 'sha256-digest',
      title: 'Hash both messages with SHA-256',
      description: 'One changed character produces a completely unrelated digest (the avalanche effect).',
      run: async (state) => {
        const [original, tampered] = await Promise.all([
          digest('SHA-256', utf8ToBytes(state.message)),
          digest('SHA-256', utf8ToBytes(state.tamperedMessage)),
        ])
        return { ...state, sha256Hex: toHex(original), sha256HexTampered: toHex(tampered) }
      },
    },
    {
      id: 'hmac-sign',
      title: 'HMAC-authenticate the message with a shared secret',
      description: 'A hash alone proves nothing about origin — HMAC binds the digest to a secret key.',
      run: async (state) => {
        const hmacKey = await hmacKeyFromRaw(utf8ToBytes(state.hmacSecret), 'SHA-256')
        const mac = await hmacSign(hmacKey, utf8ToBytes(state.message))
        return { ...state, hmacKey, hmacHex: toHex(mac) }
      },
    },
    {
      id: 'hmac-verify',
      title: 'Verify the HMAC against the original vs. the tampered message',
      description: 'Same tag, two messages — only the untampered one should verify.',
      run: async (state) => {
        if (!state.hmacKey || !state.hmacHex) throw new Error('Missing HMAC key/tag')
        const tag = hexToBytes(state.hmacHex)
        const [hmacValidOriginal, hmacValidTampered] = await Promise.all([
          hmacVerify(state.hmacKey, tag, utf8ToBytes(state.message)),
          hmacVerify(state.hmacKey, tag, utf8ToBytes(state.tamperedMessage)),
        ])
        return { ...state, hmacValidOriginal, hmacValidTampered }
      },
      validate: (state) => (state.hmacValidOriginal ? null : 'HMAC failed to verify against the original message'),
    },
    {
      id: 'pbkdf2-derive',
      title: 'Derive a key from the password with PBKDF2',
      description: 'Slow, salted key stretching — the right tool for passwords, never a bare hash.',
      run: async (state) => {
        const salt = randomBytes(16)
        const derived = await pbkdf2Derive(utf8ToBytes(state.password), salt, 100_000, 'SHA-256', 256)
        return { ...state, pbkdf2SaltHex: toHex(salt), pbkdf2Hex: toHex(derived) }
      },
    },
  ]
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return bytes
}
