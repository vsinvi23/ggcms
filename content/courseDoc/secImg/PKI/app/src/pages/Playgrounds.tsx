import { Link } from 'react-router-dom'
import { PLAYGROUNDS } from '../data/playgrounds'

export function Playgrounds() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-semibold text-[var(--text-h)]">Playgrounds</h1>
      <p className="mt-2 text-[var(--text)]/80">
        Interactive, browser-native crypto — everything runs client-side via WebCrypto.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {PLAYGROUNDS.map((pg) =>
          pg.status === 'available' ? (
            <Link
              key={pg.id}
              to={`/playground/${pg.id}`}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--accent-border)]"
            >
              <h2 className="font-medium text-[var(--text-h)]">{pg.title}</h2>
              <p className="mt-1 text-sm text-[var(--text)]/70">{pg.description}</p>
            </Link>
          ) : (
            <div
              key={pg.id}
              className="rounded-xl border border-dashed border-[var(--border)] p-5 opacity-60"
            >
              <h2 className="font-medium text-[var(--text-h)]">{pg.title}</h2>
              <p className="mt-1 text-sm text-[var(--text)]/70">{pg.description}</p>
              <span className="mt-2 inline-block text-xs uppercase text-[var(--text)]/50">
                Coming soon
              </span>
            </div>
          ),
        )}
      </div>
    </div>
  )
}
