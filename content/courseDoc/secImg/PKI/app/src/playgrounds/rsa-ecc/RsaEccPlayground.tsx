import { useMemo, useState } from 'react'
import { usePlaygroundEngine } from '../../lib/sdk/engine/usePlaygroundEngine'
import { TraceTerminal } from '../../lib/sdk/trace/TraceTerminal'
import { CodeBlock } from '../../lib/markdown/CodeBlock'
import { buildRsaEccSteps } from './steps'
import { RSA_ECC_VIEW_SOURCE } from './viewSource'
import type { RsaEccState, SignAlgorithm } from './types'

function RsaEccSession({ algorithm, message, tamperedMessage }: RsaEccState) {
  const steps = useMemo(() => buildRsaEccSteps(), [])
  const initialState = useMemo<RsaEccState>(
    () => ({ algorithm, message, tamperedMessage }),
    [algorithm, message, tamperedMessage],
  )
  const engine = usePlaygroundEngine(initialState, steps)

  const currentStepId = engine.currentStepDef?.id
  const viewSource = currentStepId ? RSA_ECC_VIEW_SOURCE[currentStepId] : undefined

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <div className="mb-4 flex items-center gap-3">
          <button
            type="button"
            onClick={engine.advance}
            disabled={engine.isComplete}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            {engine.isComplete ? 'Complete' : `Run step ${engine.stepIndex + 1}: ${engine.currentStepDef?.title}`}
          </button>
          <button
            type="button"
            onClick={engine.rewind}
            disabled={engine.stepIndex === 0}
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm disabled:opacity-40"
          >
            Rewind
          </button>
          <button
            type="button"
            onClick={engine.reset}
            className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
          >
            Reset
          </button>
        </div>

        {engine.lastError && (
          <p className="mb-3 text-sm text-red-500">{engine.lastError}</p>
        )}

        <TraceTerminal
          trace={engine.trace}
          stepIndex={engine.stepIndex}
          onJump={engine.jumpTo}
          renderPayload={(payload) => {
            const s = payload as RsaEccState
            return (
              <div className="space-y-1 font-mono text-xs text-[var(--text)]/80">
                {s.publicKeyPem && <div>public key exported (SPKI PEM, {s.publicKeyPem.length} chars)</div>}
                {s.signatureHex && <div>signature: {s.signatureHex.slice(0, 32)}…</div>}
                {s.verifiedOriginal !== undefined && (
                  <div>verified against original message: {String(s.verifiedOriginal)}</div>
                )}
                {s.verifiedTampered !== undefined && (
                  <div>verified against tampered message: {String(s.verifiedTampered)}</div>
                )}
              </div>
            )
          }}
        />
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium text-[var(--text)]/60">View Source</h3>
        {viewSource ? (
          <CodeBlock language="typescript" code={viewSource} />
        ) : (
          <p className="text-sm text-[var(--text)]/50">Run a step to see the WebCrypto code behind it.</p>
        )}
      </div>
    </div>
  )
}

export function RsaEccPlayground() {
  const [algorithm, setAlgorithm] = useState<SignAlgorithm>('RSA')
  const [message, setMessage] = useState('Transfer $500 to account #4471')
  const [tamperedMessage, setTamperedMessage] = useState('Transfer $9500 to account #4471')

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-[var(--text-h)]">RSA / ECC — Sign &amp; Verify</h1>
      <p className="mt-2 text-sm text-[var(--text)]/70">
        Generate a key pair, sign a message with the private key, then verify with the public key
        — and see verification fail the moment the message is tampered with.
      </p>

      <div className="mt-6 grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          Algorithm
          <select
            value={algorithm}
            onChange={(e) => setAlgorithm(e.target.value as SignAlgorithm)}
            className="rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5"
          >
            <option value="RSA">RSA-2048 (RSASSA-PKCS1-v1_5)</option>
            <option value="ECDSA">ECDSA P-256</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm md:col-span-2">
          Message
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm md:col-span-3">
          Tampered message (used in the last step)
          <input
            value={tamperedMessage}
            onChange={(e) => setTamperedMessage(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5"
          />
        </label>
      </div>

      <div className="mt-8">
        <RsaEccSession
          key={`${algorithm}:${message}:${tamperedMessage}`}
          algorithm={algorithm}
          message={message}
          tamperedMessage={tamperedMessage}
        />
      </div>
    </div>
  )
}
