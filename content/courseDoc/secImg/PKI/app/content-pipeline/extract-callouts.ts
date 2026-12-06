import type { QAPair, SectionType } from './chapter-schema.ts'

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[`*_"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export function detectSectionType(title: string): SectionType {
  const t = title.toLowerCase()
  if (t.includes('table of contents')) return 'toc'
  if (t.includes('interview question') || t.includes('rapid-fire q&a')) return 'interview-qa'
  if (t.includes('hands-on') || t.includes('whiteboard') || t.includes('exercise')) return 'hands-on'
  if (t.includes('threat model')) return 'threat-model'
  if (t.trim() === 'summary') return 'summary'
  return 'generic'
}

export function hasPlainEnglishCallout(markdown: string): boolean {
  return />\s*\*\*In Plain English:?\*\*/i.test(markdown)
}

/**
 * Fenced code blocks and mermaid diagrams are excluded from search text — they add
 * tokenizer noise without helping relevance ranking.
 */
export function stripToPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/^>\s?/gm, '')
    .replace(/\|.*\|/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
    .replace(/[#*_~>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const QA_HEADING = /^###\s+(Q\d+)\s*\(([^)]*)\)\s*:?\s*(.+)$/

/**
 * Interview-Q&A sections in the pki-chapters corpus use a consistent
 * `### Q<n> (Level): "question text"` heading followed by prose paragraphs as the answer,
 * up to the next `###`/`##` heading. Extracted via regex on the raw section markdown rather
 * than the mdast tree since the pattern is heading-text-shaped, not structurally nested.
 */
export function extractQAPairs(
  sectionMarkdown: string,
  chapterId: string,
  sectionId: string,
): QAPair[] {
  const lines = sectionMarkdown.split('\n')
  const pairs: QAPair[] = []
  let current: { level: string; question: string; answerLines: string[] } | null = null

  const flush = () => {
    if (!current) return
    const answer = current.answerLines.join(' ').replace(/\s+/g, ' ').trim()
    pairs.push({
      id: `${sectionId}-${slugify(current.question).slice(0, 40)}`,
      chapterId,
      sectionId,
      question: current.question.replace(/^"|"$/g, ''),
      level: current.level || null,
      answerExcerpt: stripToPlainText(answer).slice(0, 600),
    })
  }

  for (const line of lines) {
    const m = QA_HEADING.exec(line)
    if (m) {
      flush()
      current = { level: m[2].trim(), question: m[3].trim(), answerLines: [] }
      continue
    }
    if (/^#{2,3}\s/.test(line)) {
      flush()
      current = null
      continue
    }
    if (current) current.answerLines.push(line)
  }
  flush()
  return pairs
}
