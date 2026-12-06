import { useMemo, useState } from 'react'
import { usePlaygroundEngine } from '../../lib/sdk/engine/usePlaygroundEngine'
import { TraceTerminal } from '../../lib/sdk/trace/TraceTerminal'
import { CodeBlock } from '../../lib/markdown/CodeBlock'
import { buildHashingSteps } from './steps'
import { HASHING_VIEW_SOURCE } from './viewSource'
import type { HashingState } from './types'

function HashingSession(initial: HashingState) {
  const steps = useMemo(() => buildHashingSteps(), [])
  const engine = usePlaygroundEngine(initial, steps)

  const currentStepId = engine.currentStepDef?.id
  const viewSource = currentStepId ? HASHING_VIEW_SOURCE[currentStepId] : undefined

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

        {engine.lastError && <p className="mb-3 text-sm text-red-500">{engine.lastError}</p>}

        <TraceTerminal
          trace={engine.trace}
          stepIndex={engine.stepIndex}
          onJump={engine.jumpTo}
          renderPayload={(payload) => {
            const s = payload as HashingState
            return (
              <div className="space-y-1 break-all font-mono text-xs text-[var(--text)]/80">
                {s.sha256Hex && <div>sha256(original): {s.sha256Hex}</div>}
                {s.sha256HexTampered && <div>sha256(tampered): {s.sha256HexTampered}</div>}
                {s.hmacHex && <div>hmac tag: {s.hmacHex}</div>}
                {s.hmacValidOriginal !== undefined && (
                  <div>hmac valid vs. original: {String(s.hmacValidOriginal)}</div>
                )}
                {s.hmacValidTampered !== undefined && (
                  <div>hmac valid vs. tampered: {String(s.hmacValidTampered)}</div>
                )}
                {s.pbkdf2Hex && <div>derived key: {s.pbkdf2Hex}</div>}
                {s.pbkdf2SaltHex && <div>salt: {s.pbkdf2SaltHex}</div>}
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

export function HashingIntegrityPlayground() {
  const [message, setMessage] = useState('Invoice #8841 total: $250.00')
  const [tamperedMessage, setTamperedMessage] = useState('Invoice #8841 total: $9250.00')
  const [hmacSecret, setHmacSecret] = useState('shared-secret-do-not-log')
  const [password, setPassword] = useState('correct-horse-battery-staple')

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-[var(--text-h)]">Hashing &amp; Integrity</h1>
      <p className="mt-2 text-sm text-[var(--text)]/70">
        SHA-256 digests, HMAC message authentication, and PBKDF2 password key derivation — all
        native WebCrypto, running entirely in your browser.
      </p>

      <div className="mt-6 grid gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <label className="flex flex-col gap-1 text-sm">
          Message
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Tampered message
          <input
            value={tamperedMessage}
            onChange={(e) => setTamperedMessage(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            HMAC shared secret
            <input
              value={hmacSecret}
              onChange={(e) => setHmacSecret(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Password (for PBKDF2)
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-transparent px-2 py-1.5"
            />
          </label>
        </div>
      </div>

      <div className="mt-8">
        <HashingSession
          key={`${message}:${tamperedMessage}:${hmacSecret}:${password}`}
          message={message}
          tamperedMessage={tamperedMessage}
          hmacSecret={hmacSecret}
          password={password}
        />
      </div>
    </div>
  )
}
