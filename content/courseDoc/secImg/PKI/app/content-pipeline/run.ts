import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseChapterFile, type ParseInput } from './parse-markdown.ts'
import { buildGlossary } from './build-glossary.ts'
import { buildSearchDocs, serializeSearchIndex } from './build-search-index.ts'
import type { Chapter, ManifestEntry } from './chapter-schema.ts'

const APP_ROOT = process.cwd()
const CHAPTERS_DIR = path.resolve(APP_ROOT, '../chapters')
const HANDBOOK_DIR = path.resolve(APP_ROOT, '../../../Cryptography_Engineering_Handbook')
const OUT_DIR = path.resolve(APP_ROOT, 'src/data/generated')

function listMarkdownFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => path.join(dir, f))
}

function collectChapterInputs(): ParseInput[] {
  const inputs: ParseInput[] = []

  const partDirs = readdirSync(CHAPTERS_DIR)
    .filter((f) => statSync(path.join(CHAPTERS_DIR, f)).isDirectory())
    .sort()

  for (const partDir of partDirs) {
    const files = listMarkdownFiles(path.join(CHAPTERS_DIR, partDir))
    for (const filePath of files) {
      const base = path.basename(filePath, '.md')
      const numMatch = /^(\d+)-/.exec(base)
      const order = numMatch ? numMatch[1].padStart(2, '0') : '99'
      const slug = base.replace(/^(\d+)-/, '')
      inputs.push({
        filePath,
        sourceFile: path.relative(path.resolve(APP_ROOT, '..'), filePath).replace(/\\/g, '/'),
        corpus: 'pki-chapters',
        id: `pki-${order}-${slug}`,
        order,
      })
    }
  }

  const handbookFiles = listMarkdownFiles(HANDBOOK_DIR).filter(
    (f) => !/INDEX|REVIEW/i.test(path.basename(f)),
  )
  for (const filePath of handbookFiles) {
    const base = path.basename(filePath, '.md')
    const numMatch = /^(\d+)_/.exec(base)
    const order = numMatch ? numMatch[1].padStart(2, '0') : '99'
    const slug = base.replace(/^(\d+)_/, '').replace(/_/g, '-')
    inputs.push({
      filePath,
      sourceFile: path.relative(path.resolve(APP_ROOT, '../../..'), filePath).replace(/\\/g, '/'),
      corpus: 'crypto-handbook',
      id: `handbook-${order}-${slug}`,
      order,
    })
  }

  return inputs
}

function main() {
  const inputs = collectChapterInputs()
  console.log(`[content-pipeline] parsing ${inputs.length} source files...`)

  const chapters: Chapter[] = inputs.map((input) => {
    try {
      return parseChapterFile(input)
    } catch (err) {
      throw new Error(`Failed parsing ${input.filePath}: ${(err as Error).message}`)
    }
  })

  mkdirSync(path.join(OUT_DIR, 'chapters'), { recursive: true })
  for (const chapter of chapters) {
    writeFileSync(
      path.join(OUT_DIR, 'chapters', `${chapter.id}.json`),
      JSON.stringify(chapter, null, 2),
    )
  }

  const manifest: ManifestEntry[] = chapters.map((c) => ({
    id: c.id,
    corpus: c.corpus,
    order: c.order,
    title: c.title,
    sectionCount: c.sections.length,
    qaCount: c.qaPairs.length,
  }))
  writeFileSync(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), chapters: manifest }, null, 2),
  )

  const glossary = buildGlossary(chapters)
  writeFileSync(path.join(OUT_DIR, 'glossary.json'), JSON.stringify(glossary, null, 2))

  const searchDocs = buildSearchDocs(chapters, glossary)
  const index = serializeSearchIndex(searchDocs)
  writeFileSync(path.join(OUT_DIR, 'search-index.json'), JSON.stringify(index))

  const totalSections = chapters.reduce((n, c) => n + c.sections.length, 0)
  const totalQa = chapters.reduce((n, c) => n + c.qaPairs.length, 0)
  console.log(
    `[content-pipeline] done: ${chapters.length} chapters, ${totalSections} sections, ` +
      `${totalQa} interview Q&A pairs, ${glossary.length} glossary terms, ${searchDocs.length} search docs.`,
  )
}

main()
