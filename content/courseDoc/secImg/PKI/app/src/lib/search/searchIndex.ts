import MiniSearch from 'minisearch'
import type { SearchDoc } from '../../data/content-types'

const MINISEARCH_OPTIONS = {
  idField: 'id',
  fields: ['title', 'text', 'breadcrumb'],
  storeFields: ['title', 'breadcrumb', 'type', 'corpus', 'chapterId', 'sectionAnchor'],
  searchOptions: { boost: { title: 3, breadcrumb: 1.5 }, fuzzy: 0.2, prefix: true },
}

let indexPromise: Promise<MiniSearch<SearchDoc>> | null = null

export function loadSearchIndex(): Promise<MiniSearch<SearchDoc>> {
  if (!indexPromise) {
    indexPromise = import('../../data/generated/search-index.json?raw').then(
      (mod) => MiniSearch.loadJSON<SearchDoc>(mod.default, MINISEARCH_OPTIONS),
    )
  }
  return indexPromise
}

export interface SearchResult {
  id: string
  title: string
  breadcrumb: string
  type: SearchDoc['type']
  corpus: SearchDoc['corpus']
  chapterId?: string
  sectionAnchor?: string
  score: number
}

export async function search(query: string, limit = 20): Promise<SearchResult[]> {
  if (!query.trim()) return []
  const index = await loadSearchIndex()
  return index
    .search(query)
    .slice(0, limit)
    .map((r) => ({
      id: r.id,
      title: r.title as string,
      breadcrumb: r.breadcrumb as string,
      type: r.type as SearchDoc['type'],
      corpus: r.corpus as SearchDoc['corpus'],
      chapterId: r.chapterId as string | undefined,
      sectionAnchor: r.sectionAnchor as string | undefined,
      score: r.score,
    }))
}
