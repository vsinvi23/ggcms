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
  /** Raw markdown source for this section (verbatim, includes nested headings/code/mermaid). */
  markdown: string
  /** Plain text with code/mermaid stripped, used for search + excerpting. */
  plainText: string
  sectionType: SectionType
  hasPlainEnglish: boolean
}

export interface Chapter {
  id: string
  corpus: Corpus
  /** Sort key across the whole corpus, e.g. "01.02" */
  order: string
  title: string
  /** Path relative to repo root, for reference/debugging. */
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
