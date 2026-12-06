import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { search, type SearchResult } from '../lib/search/searchIndex'
import { findChapterTrack } from '../data/tracks'

const TYPE_LABEL: Record<SearchResult['type'], string> = {
  'chapter-section': 'Section',
  'glossary-term': 'Glossary',
  'qa-pair': 'Q&A',
}

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((v) => !v)
      } else if (e.key === 'Escape') {
        setOpen(false)
      }
    }
    function onToggleEvent() {
      setOpen((v) => !v)
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('toggle-command-palette', onToggleEvent)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('toggle-command-palette', onToggleEvent)
    }
  }, [])

  useEffect(() => {
    if (open) {
      setQuery('')
      setResults([])
      setActiveIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  useEffect(() => {
    let cancelled = false
    search(query).then((r) => {
      if (!cancelled) {
        setResults(r)
        setActiveIndex(0)
      }
    })
    return () => {
      cancelled = true
    }
  }, [query])

  function go(result: SearchResult) {
    setOpen(false)
    if (!result.chapterId) return
    const track = findChapterTrack(result.chapterId)
    const path = `/learn/${track?.id ?? 'pki-enterprise-trust'}/${result.chapterId}`
    navigate(path)
    if (result.sectionAnchor) {
      setTimeout(() => {
        document.getElementById(result.sectionAnchor!)?.scrollIntoView({ block: 'start' })
      }, 100)
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && results[activeIndex]) {
      go(results[activeIndex])
    }
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-[15vh]"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)]"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search chapters, glossary, Q&A…"
          className="w-full border-b border-[var(--border)] bg-transparent px-4 py-3 text-sm outline-none"
        />
        <ul className="max-h-96 overflow-y-auto">
          {results.map((r, i) => (
            <li key={r.id}>
              <button
                type="button"
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => go(r)}
                className={`block w-full px-4 py-2.5 text-left text-sm ${
                  i === activeIndex ? 'bg-[var(--accent-bg)]' : ''
                }`}
              >
                <div className="font-medium text-[var(--text-h)]">{r.title}</div>
                <div className="text-xs text-[var(--text)]/60">
                  {TYPE_LABEL[r.type]} · {r.breadcrumb}
                </div>
              </button>
            </li>
          ))}
          {query && results.length === 0 && (
            <li className="px-4 py-3 text-sm text-[var(--text)]/60">No results</li>
          )}
        </ul>
      </div>
    </div>
  )
}
