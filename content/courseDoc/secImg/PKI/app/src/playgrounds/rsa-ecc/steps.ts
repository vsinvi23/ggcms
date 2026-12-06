import type { PlaygroundStepDef } from '../../lib/sdk/engine/PlaygroundEngine'
import {
  exportPrivateKeyPem,
  exportPublicKeyPem,
  generateEcKeyPair,
  generateRsaKeyPair,
  signPayload,
  toHex,
  utf8ToBytes,
  verifySignature,
} from '../../lib/sdk/crypto'
import type { RsaEccState } from './types'

export function buildRsaEccSteps(): PlaygroundStepDef<RsaEccState>[] {
  return [
    {
      id: 'generate-keypair',
      title: 'Generate key pair',
      description: 'Create a fresh public/private key pair in the browser via WebCrypto.',
      run: async (state) => {
        const keyPair =
          state.algorithm === 'RSA' ? await generateRsaKeyPair(2048) : await generateEcKeyPair('P-256')
        const [publicKeyPem, privateKeyPem] = await Promise.all([
          exportPublicKeyPem(keyPair.publicKey),
          exportPrivateKeyPem(keyPair.privateKey),
        ])
        return { ...state, keyPair, publicKeyPem, privateKeyPem }
      },
    },
    {
      id: 'sign-message',
      title: 'Sign the message with the private key',
      description: 'The private key never leaves this step — only the signature is produced.',
      run: async (state) => {
        if (!state.keyPair) throw new Error('No key pair yet')
        const signature = await signPayload(state.keyPair.privateKey, utf8ToBytes(state.message))
        return { ...state, signatureHex: toHex(signature) }
      },
    },
    {
      id: 'verify-original',
      title: 'Verify signature against the original message',
      description: 'The verifier only ever needs the public key.',
      run: async (state) => {
        if (!state.keyPair || !state.signatureHex) throw new Error('Missing signature')
        const signature = hexToBytes(state.signatureHex)
        const verifiedOriginal = await verifySignature(
          state.keyPair.publicKey,
          signature,
          utf8ToBytes(state.message),
        )
        return { ...state, verifiedOriginal }
      },
      validate: (state) => (state.verifiedOriginal ? null : 'Signature failed to verify — unexpected'),
    },
    {
      id: 'verify-tampered',
      title: 'Verify signature against a tampered message',
      description: 'Same signature, one changed byte in the message — integrity check must fail.',
      run: async (state) => {
        if (!state.keyPair || !state.signatureHex) throw new Error('Missing signature')
        const signature = hexToBytes(state.signatureHex)
        const verifiedTampered = await verifySignature(
          state.keyPair.publicKey,
          signature,
          utf8ToBytes(state.tamperedMessage),
        )
        return { ...state, verifiedTampered }
      },
    },
  ]
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return bytes
}
