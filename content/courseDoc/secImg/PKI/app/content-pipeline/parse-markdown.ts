import { readFileSync } from 'node:fs'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import { toString as mdastToString } from 'mdast-util-to-string'
import type { Root, Heading } from 'mdast'
import type { Chapter, Corpus, Section } from './chapter-schema.ts'
import {
  detectSectionType,
  extractQAPairs,
  hasPlainEnglishCallout,
  slugify,
  stripToPlainText,
} from './extract-callouts.ts'

const processor = unified().use(remarkParse).use(remarkGfm)

interface HeadingMark {
  depth: number
  text: string
  start: number
}

export interface ParseInput {
  filePath: string
  sourceFile: string
  corpus: Corpus
  id: string
  order: string
}

export function parseChapterFile(input: ParseInput): Chapter {
  const raw = readFileSync(input.filePath, 'utf-8')
  const tree = processor.parse(raw) as Root

  const marks: HeadingMark[] = []
  for (const node of tree.children) {
    if (node.type === 'heading' && (node as Heading).depth <= 2 && node.position) {
      marks.push({
        depth: (node as Heading).depth,
        text: mdastToString(node),
        start: node.position.start.offset ?? 0,
      })
    }
  }

  const titleMark = marks.find((m) => m.depth === 1)
  const title = titleMark ? titleMark.text.replace(/^Chapter\s+\d+\s*—\s*/i, '').trim() : input.id

  const h2Marks = marks.filter((m) => m.depth === 2)
  const sections: Section[] = []

  // Content between the H1 (or file start) and the first H2 becomes an "intro" section.
  const firstH2Start = h2Marks[0]?.start ?? raw.length
  const introStart = titleMark ? titleMark.start : 0
  const introMarkdown = raw.slice(introStart, firstH2Start).trim()
  if (introMarkdown) {
    sections.push(buildSection('intro', title, 1, introMarkdown))
  }

  for (let i = 0; i < h2Marks.length; i++) {
    const mark = h2Marks[i]
    const end = h2Marks[i + 1]?.start ?? raw.length
    const markdown = raw.slice(mark.start, end).trim()
    const id = slugify(mark.text) || `section-${i}`
    sections.push(buildSection(id, mark.text, 2, markdown))
  }

  const qaPairs = sections
    .filter((s) => s.sectionType === 'interview-qa')
    .flatMap((s) => extractQAPairs(s.markdown, input.id, s.id))

  return {
    id: input.id,
    corpus: input.corpus,
    order: input.order,
    title,
    sourceFile: input.sourceFile,
    sections,
    qaPairs,
  }
}

function buildSection(id: string, title: string, level: number, markdown: string): Section {
  return {
    id,
    title,
    level,
    anchor: id,
    markdown,
    plainText: stripToPlainText(markdown),
    sectionType: detectSectionType(title),
    hasPlainEnglish: hasPlainEnglishCallout(markdown),
  }
}
