import { Link, Route, Routes } from 'react-router-dom'
import { Home } from './pages/Home'
import { Learn } from './pages/Learn'
import { TrackSyllabus } from './pages/TrackSyllabus'
import { ChapterReader } from './pages/ChapterReader'
import { Playgrounds } from './pages/Playgrounds'
import { RsaEccPlayground } from './playgrounds/rsa-ecc/RsaEccPlayground'
import { HashingIntegrityPlayground } from './playgrounds/hashing-integrity/HashingIntegrityPlayground'
import { CommandPalette } from './components/CommandPalette'

function App() {
  return (
    <div className="min-h-svh">
      <header className="border-b border-[var(--border)]">
        <nav className="mx-auto flex max-w-4xl items-center gap-6 px-4 py-3 text-sm">
          <Link to="/" className="font-semibold text-[var(--text-h)]">
            CryptoVerse
          </Link>
          <Link to="/learn" className="text-[var(--text)]/80 hover:text-[var(--accent)]">
            Learn
          </Link>
          <Link to="/playground" className="text-[var(--text)]/80 hover:text-[var(--accent)]">
            Playgrounds
          </Link>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('toggle-command-palette'))}
            className="ml-auto flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--text)]/60 hover:border-[var(--accent-border)]"
          >
            Search
            <kbd className="rounded border border-[var(--border)] px-1 font-mono">⌘K</kbd>
          </button>
        </nav>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/learn/:trackId" element={<TrackSyllabus />} />
        <Route path="/learn/:trackId/:chapterId" element={<ChapterReader />} />
        <Route path="/playground" element={<Playgrounds />} />
        <Route path="/playground/rsa-ecc" element={<RsaEccPlayground />} />
        <Route path="/playground/hashing-integrity" element={<HashingIntegrityPlayground />} />
      </Routes>
      <CommandPalette />
    </div>
  )
}

export default App
