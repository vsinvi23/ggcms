import { Link, useParams } from 'react-router-dom'
import { findTrack } from '../data/tracks'
import { isChapterComplete, trackProgress, useProgressStore } from '../store/progress'
import { ProgressBar } from '../components/ProgressBar'

export function TrackSyllabus() {
  const { trackId } = useParams<{ trackId: string }>()
  const completed = useProgressStore((s) => s.completed)
  const toggleComplete = useProgressStore((s) => s.toggleComplete)

  const track = trackId ? findTrack(trackId) : undefined

  if (!track) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-red-500">Unknown track.</p>
        <Link to="/learn" className="text-[var(--accent)] underline">
          Back to Learn
        </Link>
      </div>
    )
  }

  const chapterIds = track.chapters.map((c) => c.chapterId)
  const progress = trackProgress(completed, track.id, chapterIds)
  const firstIncomplete =
    track.chapters.find((c) => !isChapterComplete(completed, track.id, c.chapterId)) ??
    track.chapters[0]

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="text-sm text-[var(--text)]/60">
        <Link to="/learn" className="hover:text-[var(--accent)]">
          Learn
        </Link>
      </div>

      <h1 className="mt-2 text-3xl font-semibold text-[var(--text-h)]">{track.title}</h1>
      <p className="mt-2 text-[var(--text)]/80">{track.description}</p>

      <div className="mt-5 max-w-xs">
        <ProgressBar done={progress.done} total={progress.total} />
      </div>

      {firstIncomplete && (
        <Link
          to={`/learn/${track.id}/${firstIncomplete.chapterId}`}
          className="mt-5 inline-block rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white"
        >
          {progress.done === 0 ? 'Start the course' : 'Continue'}
        </Link>
      )}

      <ol className="mt-8 space-y-2">
        {track.chapters.map((c, i) => {
          const done = isChapterComplete(completed, track.id, c.chapterId)
          return (
            <li
              key={c.chapterId}
              className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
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
    </div>
  )
}
