import { useEffect, useId, useRef, useState } from 'react'
import { useIsDark } from '../theme/useIsDark'

interface MermaidProps {
  code: string
}

export function Mermaid({ code }: MermaidProps) {
  const ref = useRef<HTMLDivElement>(null)
  const id = useId().replace(/:/g, '-')
  const isDark = useIsDark()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function render() {
      const mermaid = (await import('mermaid')).default
      mermaid.initialize({ startOnLoad: false, theme: isDark ? 'dark' : 'default' })
      try {
        const { svg } = await mermaid.render(`mermaid-${id}`, code)
        if (!cancelled && ref.current) ref.current.innerHTML = svg
      } catch (err) {
        if (!cancelled) setError((err as Error).message)
      }
    }

    render()
    return () => {
      cancelled = true
    }
  }, [code, id, isDark])

  if (error) {
    return (
      <pre className="my-4 rounded-lg border border-[var(--border)] bg-[var(--code-bg)] p-3 text-xs text-red-500">
        Mermaid render error: {error}
      </pre>
    )
  }

  return <div ref={ref} className="my-4 flex justify-center overflow-x-auto" />
}
