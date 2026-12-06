import { useEffect, useState } from 'react'

function readIsDark(): boolean {
  return document.documentElement.classList.contains('dark')
}

export function useIsDark(): boolean {
  const [isDark, setIsDark] = useState(readIsDark)

  useEffect(() => {
    const target = document.documentElement
    const observer = new MutationObserver(() => setIsDark(readIsDark()))
    observer.observe(target, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  return isDark
}
