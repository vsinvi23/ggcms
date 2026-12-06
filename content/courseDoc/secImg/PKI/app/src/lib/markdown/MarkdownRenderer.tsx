import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from './CodeBlock'
import { Mermaid } from './Mermaid'

interface MarkdownRendererProps {
  markdown: string
}

const PLAIN_ENGLISH_RE = /\*\*In Plain English:?\*\*/i

export function MarkdownRenderer({ markdown }: MarkdownRendererProps) {
  const components: Components = {
    code({ className, children }) {
      const match = /language-(\w+)/.exec(className ?? '')
      const codeText = String(children).replace(/\n$/, '')
      if (!match) {
        return <code className="rounded bg-[var(--code-bg)] px-1.5 py-0.5 text-[0.85em]">{children}</code>
      }
      const lang = match[1]
      if (lang === 'mermaid') return <Mermaid code={codeText} />
      return <CodeBlock language={lang} code={codeText} />
    },
    blockquote({ node, children }) {
      const raw =
        node?.position && markdown.slice(node.position.start.offset, node.position.end.offset)
      const isPlainEnglish = raw ? PLAIN_ENGLISH_RE.test(raw) : false
      return (
        <blockquote
          className={
            isPlainEnglish
              ? 'my-4 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-bg)] px-4 py-3'
              : 'my-4 border-l-2 border-[var(--border)] pl-4 text-[var(--text)]/80'
          }
        >
          {children}
        </blockquote>
      )
    },
    table({ children }) {
      return (
        <div className="my-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">{children}</table>
        </div>
      )
    },
    th({ children }) {
      return (
        <th className="border border-[var(--border)] bg-[var(--code-bg)] px-3 py-2 text-left font-medium">
          {children}
        </th>
      )
    },
    td({ children }) {
      return <td className="border border-[var(--border)] px-3 py-2 align-top">{children}</td>
    },
    a({ href, children }) {
      return (
        <a href={href} className="text-[var(--accent)] underline underline-offset-2">
          {children}
        </a>
      )
    },
  }

  return (
    <div className="prose-crypto max-w-none">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  )
}
