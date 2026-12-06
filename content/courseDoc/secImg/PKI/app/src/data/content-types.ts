// Mirrors app/content-pipeline/chapter-schema.ts — kept separate so `src/` has no
// dependency on the build-time-only content-pipeline directory.

export type Corpus = 'pki-chapters' | 'crypto-handbook'

export type SectionType =
  | 'generic'
  | 'interview-qa'
  | 'hands-on'
  | 'threat-model'
  | 'summary'
  | 'toc'

export interface QAPair {
  id: string
  chapterId: string
  sectionId: string
  question: string
  level: string | null
  answerExcerpt: string
}

export interface Section {
  id: string
  title: string
  level: number
  anchor: string
  markdown: string
  plainText: string
  sectionType: SectionType
  hasPlainEnglish: boolean
}

export interface Chapter {
  id: string
  corpus: Corpus
  order: string
  title: string
  sourceFile: string
  sections: Section[]
  qaPairs: QAPair[]
}

export interface GlossaryEntry {
  term: string
  slug: string
  plainEnglish: string | null
  expertExcerpt: string
  sourceRefs: { chapterId: string; sectionId: string }[]
}

export type SearchDocType = 'chapter-section' | 'glossary-term' | 'qa-pair'

export interface SearchDoc {
  id: string
  type: SearchDocType
  title: string
  breadcrumb: string
  corpus: Corpus | 'glossary'
  text: string
  chapterId?: string
  sectionAnchor?: string
}

export interface ManifestEntry {
  id: string
  corpus: Corpus
  order: string
  title: string
  sectionCount: number
  qaCount: number
}

export interface Manifest {
  generatedAt: string
  chapters: ManifestEntry[]
}
