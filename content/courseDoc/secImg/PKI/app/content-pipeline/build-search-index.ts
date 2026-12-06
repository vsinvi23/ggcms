import MiniSearch from 'minisearch'
import type { Chapter, GlossaryEntry, SearchDoc } from './chapter-schema.ts'

export function buildSearchDocs(chapters: Chapter[], glossary: GlossaryEntry[]): SearchDoc[] {
  const docs: SearchDoc[] = []

  for (const chapter of chapters) {
    for (const section of chapter.sections) {
      if (section.sectionType === 'toc' || section.id === 'intro') continue
      docs.push({
        id: `section:${chapter.id}:${section.id}`,
        type: 'chapter-section',
        title: section.title,
        breadcrumb: `${chapter.title} › ${section.title}`,
        corpus: chapter.corpus,
        text: section.plainText,
        chapterId: chapter.id,
        sectionAnchor: section.anchor,
      })
    }
    for (const qa of chapter.qaPairs) {
      docs.push({
        id: `qa:${qa.id}`,
        type: 'qa-pair',
        title: qa.question,
        breadcrumb: `${chapter.title} › Interview Q&A`,
        corpus: chapter.corpus,
        text: `${qa.question} ${qa.answerExcerpt}`,
        chapterId: chapter.id,
        sectionAnchor: qa.sectionId,
      })
    }
  }

  for (const entry of glossary) {
    docs.push({
      id: `glossary:${entry.slug}`,
      type: 'glossary-term',
      title: entry.term,
      breadcrumb: `Encyclopedia › ${entry.term}`,
      corpus: 'glossary',
      text: `${entry.term} ${entry.plainEnglish ?? ''} ${entry.expertExcerpt}`,
    })
  }

  return docs
}

export function serializeSearchIndex(docs: SearchDoc[]): unknown {
  const mini = new MiniSearch<SearchDoc>({
    idField: 'id',
    fields: ['title', 'text', 'breadcrumb'],
    storeFields: ['title', 'breadcrumb', 'type', 'corpus', 'chapterId', 'sectionAnchor'],
    searchOptions: { boost: { title: 3, breadcrumb: 1.5 }, fuzzy: 0.2, prefix: true },
  })
  mini.addAll(docs)
  return mini.toJSON()
}
