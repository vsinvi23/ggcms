import type { ReactNode } from 'react'
import type { TraceEntry } from '../engine/PlaygroundEngine'

interface TraceTerminalProps {
  trace: TraceEntry[]
  stepIndex: number
  onJump?: (index: number) => void
  renderPayload?: (payload: unknown, entry: TraceEntry) => ReactNode
}

export function TraceTerminal({ trace, stepIndex, onJump, renderPayload }: TraceTerminalProps) {
  if (trace.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border)] bg-[var(--code-bg)] p-4 text-sm text-[var(--text)]/50">
        Run the first step to start the trace.
      </div>
    )
  }

  return (
    <ol className="space-y-2">
      {trace.map((entry, i) => (
        <li key={entry.stepId}>
          <button
            type="button"
            disabled={!onJump}
            onClick={() => onJump?.(i + 1)}
            className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
              entry.status === 'error'
                ? 'border-red-400/40 bg-red-500/5'
                : 'border-[var(--border)] bg-[var(--code-bg)]'
            } ${i + 1 === stepIndex ? 'ring-1 ring-[var(--accent)]' : ''} ${onJump ? 'cursor-pointer hover:border-[var(--accent-border)]' : ''}`}
          >
            <div className="flex items-center justify-between font-mono text-xs text-[var(--text)]/60">
              <span>
                step {entry.stepIndex + 1} · {entry.stepId}
              </span>
              <span className={entry.status === 'error' ? 'text-red-500' : 'text-[var(--accent)]'}>
                {entry.status}
              </span>
            </div>
            <div className="mt-1 text-[var(--text-h)]">{entry.title}</div>
            {entry.status === 'error' ? (
              <pre className="mt-2 whitespace-pre-wrap font-mono text-xs text-red-500">
                {entry.error}
              </pre>
            ) : renderPayload ? (
              <div className="mt-2">{renderPayload(entry.payload, entry)}</div>
            ) : null}
          </button>
        </li>
      ))}
    </ol>
  )
}
