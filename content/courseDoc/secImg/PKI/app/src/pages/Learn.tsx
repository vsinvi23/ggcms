import { useState } from 'react'
import { Link } from 'react-router-dom'
import { TRACKS } from '../data/tracks'
import { isChapterComplete, trackProgress, useProgressStore } from '../store/progress'
import { ProgressBar } from '../components/ProgressBar'

export function Learn() {
  const completed = useProgressStore((s) => s.completed)
  const toggleComplete = useProgressStore((s) => s.toggleComplete)
  const [expanded, setExpanded] = useState<string | null>(TRACKS[0]?.id ?? null)

  const overall = TRACKS.reduce(
    (acc, track) => {
      const chapterIds = track.chapters.map((c) => c.chapterId)
      const p = trackProgress(completed, track.id, chapterIds)
      return { done: acc.done + p.done, total: acc.total + p.total }
    },
    { done: 0, total: 0 },
  )

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold text-[var(--text-h)]">Academy</h1>
      <p className="mt-2 max-w-2xl text-[var(--text)]/80">
        Guided courses across cryptography, PKI, and post-quantum migration — each track ends
        with playgrounds so the concepts stick.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {TRACKS.map((track) => {
            const chapterIds = track.chapters.map((c) => c.chapterId)
            const progress = trackProgress(completed, track.id, chapterIds)
            const isOpen = expanded === track.id
            return (
              <div
                key={track.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)]"
              >
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : track.id)}
                  className="flex w-full items-center gap-4 p-5 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-medium text-[var(--text-h)]">{track.title}</h2>
                    <p className="mt-1 text-sm text-[var(--text)]/80">{track.description}</p>
                    <div className="mt-3 max-w-xs">
                      <ProgressBar done={progress.done} total={progress.total} />
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[var(--text)]/50 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    aria-hidden
                  >
                    ▾
                  </span>
                </button>

                {isOpen && (
                  <ol className="space-y-2 border-t border-[var(--border)] p-4">
                    {track.chapters.map((c, i) => {
                      const done = isChapterComplete(completed, track.id, c.chapterId)
                      return (
                        <li
                          key={c.chapterId}
                          className="flex items-start gap-3 rounded-lg p-2 hover:bg-[var(--accent-bg)]"
                        >
                          <button
                            type="button"
                            onClick={() => toggleComplete(track.id, c.chapterId)}
                            aria-label={done ? 'Mark incomplete' : 'Mark complete'}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                              done
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                                : 'border-[var(--border)] text-transparent'
                            }`}
                          >
                            ✓
                          </button>
                          <div className="min-w-0 flex-1">
                            <Link
                              to={`/learn/${track.id}/${c.chapterId}`}
                              className="font-medium text-[var(--text-h)] hover:text-[var(--accent)]"
                            >
                              {i + 1}. {c.label}
                            </Link>
                            <p className="mt-1 text-sm text-[var(--text)]/70">
                              {c.objective ?? `Explore ${c.label}.`}
                            </p>
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </div>
            )
          })}
        </div>

        <aside className="h-fit space-y-4 lg:sticky lg:top-6">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text)]/60">
              Your progress
            </p>
            <p className="mt-2 text-2xl font-semibold text-[var(--text-h)]">
              {overall.done} / {overall.total}
            </p>
            <p className="text-sm text-[var(--text)]/60">chapters complete</p>
            <div className="mt-4">
              <ProgressBar done={overall.done} total={overall.total} />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text)]/60">
              Tracks
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {TRACKS.map((track) => (
                <li key={track.id}>
                  <button
                    type="button"
                    onClick={() => setExpanded(track.id)}
                    className={`text-left hover:text-[var(--accent)] ${
                      expanded === track.id ? 'font-medium text-[var(--accent)]' : 'text-[var(--text)]/80'
                    }`}
                  >
                    {track.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <Link
            to="/playground"
            className="block rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] p-5 hover:border-[var(--accent)]"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
              Practice
            </p>
            <p className="mt-1 font-medium text-[var(--text-h)]">Jump into a playground →</p>
          </Link>
        </aside>
      </div>
    </div>
  )
}
