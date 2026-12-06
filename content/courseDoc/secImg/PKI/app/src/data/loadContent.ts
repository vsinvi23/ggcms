import type { Chapter, GlossaryEntry, Manifest } from './content-types'

export const manifest = (await import('./generated/manifest.json')).default as unknown as Manifest

const chapterLoaders = import.meta.glob('./generated/chapters/*.json') as Record<
  string,
  () => Promise<{ default: Chapter }>
>

const chapterCache = new Map<string, Chapter>()

export async function loadChapter(id: string): Promise<Chapter> {
  const cached = chapterCache.get(id)
  if (cached) return cached

  const key = `./generated/chapters/${id}.json`
  const loader = chapterLoaders[key]
  if (!loader) throw new Error(`Unknown chapter id: ${id}`)

  const mod = await loader()
  const chapter = mod.default as unknown as Chapter
  chapterCache.set(id, chapter)
  return chapter
}

let glossaryPromise: Promise<GlossaryEntry[]> | null = null

export function loadGlossary(): Promise<GlossaryEntry[]> {
  if (!glossaryPromise) {
    glossaryPromise = import('./generated/glossary.json').then(
      (mod) => (mod.default as unknown as GlossaryEntry[]),
    )
  }
  return glossaryPromise
}
