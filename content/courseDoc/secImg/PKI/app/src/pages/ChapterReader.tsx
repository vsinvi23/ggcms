import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadChapter } from '../data/loadContent'
import { findTrack } from '../data/tracks'
import { PLAYGROUNDS } from '../data/playgrounds'
import { isChapterComplete, useProgressStore } from '../store/progress'
import type { Chapter, Section } from '../data/content-types'
import { MarkdownRenderer } from '../lib/markdown/MarkdownRenderer'

const MAIN_SECTION_TYPES = new Set<Section['sectionType']>([
  'generic',
  'hands-on',
  'summary',
  'threat-model',
])

export function ChapterReader() {
  const { trackId, chapterId } = useParams<{ trackId: string; chapterId: string }>()
  const [chapter, setChapter] = useState<Chapter | null>(null)
  const [error, setError] = useState<string | null>(null)

  const completed = useProgressStore((s) => s.completed)
  const toggleComplete = useProgressStore((s) => s.toggleComplete)
  const markVisited = useProgressStore((s) => s.markVisited)

  useEffect(() => {
    if (!chapterId) return
    setChapter(null)
    setError(null)
    loadChapter(chapterId)
      .then(setChapter)
      .catch((err: Error) => setError(err.message))
  }, [chapterId])

  useEffect(() => {
    if (trackId && chapterId) markVisited(trackId, chapterId)
  }, [trackId, chapterId, markVisited])

  const track = trackId ? findTrack(trackId) : undefined

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-red-500">Failed to load chapter: {error}</p>
        <Link to="/learn" className="text-[var(--accent)] underline">
          Back to Learn
        </Link>
      </div>
    )
  }

  if (!chapter) {
    return <div className="mx-auto max-w-3xl px-4 py-10 text-[var(--text)]/60">Loading…</div>
  }

  const index = track?.chapters.findIndex((c) => c.chapterId === chapter.id) ?? -1
  const chapterRef = index >= 0 ? track?.chapters[index] : undefined
  const prev = track && index > 0 ? track.chapters[index - 1] : undefined
  const next = track && index >= 0 && index < (track.chapters.length ?? 0) - 1 ? track.chapters[index + 1] : undefined

  const mainSections = chapter.sections.filter((s) => MAIN_SECTION_TYPES.has(s.sectionType))
  const qaSections = chapter.sections.filter((s) => s.sectionType === 'interview-qa')
  const playground = chapterRef?.playgroundId
    ? PLAYGROUNDS.find((p) => p.id === chapterRef.playgroundId)
    : undefined

  const done = track ? isChapterComplete(completed, track.id, chapter.id) : false

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="text-sm text-[var(--text)]/60">
        <Link to="/learn" className="hover:text-[var(--accent)]">
          Learn
        </Link>
        {track && (
          <>
            {' › '}
            <Link to={`/learn/${track.id}`} className="hover:text-[var(--accent)]">
              {track.title}
            </Link>
          </>
        )}
      </div>

      <div className="mt-2 flex items-start justify-between gap-4">
        <h1 className="text-3xl font-semibold text-[var(--text-h)]">{chapter.title}</h1>
        {track && (
          <button
            type="button"
            onClick={() => toggleComplete(track.id, chapter.id)}
            className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium ${
              done
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--border)] text-[var(--text)]/70 hover:border-[var(--accent-border)]'
            }`}
          >
            {done ? '✓ Complete' : 'Mark complete'}
          </button>
        )}
      </div>

      {chapterRef?.objective && (
        <p className="mt-2 text-[var(--text)]/80">{chapterRef.objective}</p>
      )}

      <div className="mt-6">
        {mainSections.map((section) =>
          section.sectionType === 'hands-on' ? (
            <section
              key={section.id}
              id={section.anchor}
              className="my-6 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] p-4"
            >
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
                Try it yourself
              </p>
              <MarkdownRenderer markdown={section.markdown} />
            </section>
          ) : (
            <section key={section.id} id={section.anchor}>
              <MarkdownRenderer markdown={section.markdown} />
            </section>
          ),
        )}
      </div>

      {playground && (
        <Link
          to={`/playground/${playground.id}`}
          className="mt-8 block rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] p-5 hover:border-[var(--accent)]"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
            Practice this now
          </p>
          <p className="mt-1 font-medium text-[var(--text-h)]">{playground.title} →</p>
          <p className="mt-1 text-sm text-[var(--text)]/70">{playground.description}</p>
        </Link>
      )}

      {qaSections.length > 0 && (
        <details className="mt-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <summary className="cursor-pointer font-medium text-[var(--text-h)]">
            Test your understanding
          </summary>
          <div className="mt-4">
            {qaSections.map((section) => (
              <section key={section.id} id={section.anchor}>
                <MarkdownRenderer markdown={section.markdown} />
              </section>
            ))}
          </div>
        </details>
      )}

      <div className="mt-10 flex items-center justify-between border-t border-[var(--border)] pt-4 text-sm">
        {prev ? (
          <Link to={`/learn/${trackId}/${prev.chapterId}`} className="text-[var(--accent)] hover:underline">
            ← {prev.label}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={`/learn/${trackId}/${next.chapterId}`} className="text-[var(--accent)] hover:underline">
            {next.label} →
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  )
}
