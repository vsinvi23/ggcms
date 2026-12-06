import { Link } from 'react-router-dom'
import { TRACKS, findTrack } from '../data/tracks'
import { PLAYGROUNDS } from '../data/playgrounds'
import { trackProgress, useProgressStore } from '../store/progress'
import { ProgressBar } from '../components/ProgressBar'

export function Home() {
  const completed = useProgressStore((s) => s.completed)
  const lastVisited = useProgressStore((s) => s.lastVisited)

  const lastTrack = lastVisited ? findTrack(lastVisited.trackId) : undefined
  const lastChapter = lastTrack?.chapters.find((c) => c.chapterId === lastVisited?.chapterId)
  const availablePlaygrounds = PLAYGROUNDS.filter((p) => p.status === 'available')
  const overall = TRACKS.reduce(
    (acc, track) => {
      const chapterIds = track.chapters.map((c) => c.chapterId)
      const p = trackProgress(completed, track.id, chapterIds)
      return { done: acc.done + p.done, total: acc.total + p.total }
    },
    { done: 0, total: 0 },
  )

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
            The Unified Cryptography &amp; PKI Workspace
          </p>
          <h1 className="mx-auto mt-3 max-w-3xl text-4xl font-semibold text-[var(--text-h)] sm:text-5xl">
            CryptoVerse
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[var(--text)]/80">
            Learn Cryptography, PKI, and Post-Quantum Cryptography through a guided course flow —
            then lock it in with real WebCrypto playgrounds. 100% client-side, nothing leaves
            your browser.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link
              to="/learn"
              className="inline-block rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-medium text-white"
            >
              {lastVisited ? 'Continue in Academy' : 'Start Learning'}
            </Link>
            <Link
              to="/playground"
              className="inline-block rounded-lg border border-[var(--border)] px-6 py-3 text-sm font-medium text-[var(--text-h)]"
            >
              Try a Playground
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12">
        {/* Continue where you left off */}
        {lastVisited && lastTrack && lastChapter && (
          <Link
            to={`/learn/${lastTrack.id}/${lastChapter.chapterId}`}
            className="mb-10 flex items-center justify-between rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] p-5 hover:border-[var(--accent)]"
          >
            <div>
              <p className="text-xs uppercase tracking-wide text-[var(--accent)]">
                Continue where you left off
              </p>
              <p className="mt-1 font-medium text-[var(--text-h)]">{lastChapter.label}</p>
              <p className="text-sm text-[var(--text)]/70">{lastTrack.title}</p>
            </div>
            <span className="text-[var(--accent)]">→</span>
          </Link>
        )}

        {/* Main feature grid */}
        <h2 className="text-lg font-medium text-[var(--text-h)]">Where to go</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Link
            to="/learn"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 hover:border-[var(--accent-border)]"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
              Academy
            </p>
            <p className="mt-2 text-xl font-medium text-[var(--text-h)]">
              Guided courses, track by track
            </p>
            <p className="mt-2 text-sm text-[var(--text)]/70">
              Cryptography fundamentals, enterprise PKI, and post-quantum migration — with
              progress tracking and a &quot;test yourself&quot; block per lesson.
            </p>
            <div className="mt-4 max-w-xs">
              <ProgressBar done={overall.done} total={overall.total} />
            </div>
          </Link>

          <Link
            to="/playground"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 hover:border-[var(--accent-border)]"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
              Playgrounds
            </p>
            <p className="mt-2 text-xl font-medium text-[var(--text-h)]">
              Show, don&apos;t tell
            </p>
            <p className="mt-2 text-sm text-[var(--text)]/70">
              Real WebCrypto in your browser — sign and verify RSA/ECC keys, compute HMACs, derive
              keys with PBKDF2, and watch tampering fail verification live.
            </p>
            <p className="mt-4 text-sm text-[var(--text)]/60">
              {availablePlaygrounds.length} playground{availablePlaygrounds.length === 1 ? '' : 's'} live
            </p>
          </Link>
        </div>

        {/* Playground shortcuts */}
        {availablePlaygrounds.length > 0 && (
          <>
            <h2 className="mt-12 text-lg font-medium text-[var(--text-h)]">
              Jump into a playground
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {availablePlaygrounds.map((pg) => (
                <Link
                  key={pg.id}
                  to={`/playground/${pg.id}`}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--accent-border)]"
                >
                  <p className="font-medium text-[var(--text-h)]">{pg.title}</p>
                  <p className="mt-1 text-sm text-[var(--text)]/70">{pg.description}</p>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Trust strip */}
      <section className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-center sm:grid-cols-3">
          <div>
            <p className="font-medium text-[var(--text-h)]">100% Client-Side</p>
            <p className="mt-1 text-sm text-[var(--text)]/70">
              Every keypair, hash, and signature is computed in your browser via WebCrypto. Nothing
              is sent to a server.
            </p>
          </div>
          <div>
            <p className="font-medium text-[var(--text-h)]">Zero Setup Cost</p>
            <p className="mt-1 text-sm text-[var(--text)]/70">
              No account, no install. Progress is saved locally so you can pick up where you left
              off.
            </p>
          </div>
          <div>
            <p className="font-medium text-[var(--text-h)]">Learn, Then Play</p>
            <p className="mt-1 text-sm text-[var(--text)]/70">
              Every course track links straight into the playground that makes the concept stick.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
