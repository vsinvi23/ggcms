import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface VisitedRef {
  trackId: string
  chapterId: string
}

interface ProgressState {
  completed: Record<string, boolean>
  lastVisited: VisitedRef | null
  toggleComplete: (trackId: string, chapterId: string) => void
  markVisited: (trackId: string, chapterId: string) => void
}

function key(trackId: string, chapterId: string): string {
  return `${trackId}:${chapterId}`
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      completed: {},
      lastVisited: null,
      toggleComplete: (trackId, chapterId) =>
        set((state) => {
          const k = key(trackId, chapterId)
          return { completed: { ...state.completed, [k]: !state.completed[k] } }
        }),
      markVisited: (trackId, chapterId) => set({ lastVisited: { trackId, chapterId } }),
    }),
    { name: 'cryptoverse-progress' },
  ),
)

export function isChapterComplete(
  completed: Record<string, boolean>,
  trackId: string,
  chapterId: string,
): boolean {
  return Boolean(completed[key(trackId, chapterId)])
}

export function trackProgress(
  completed: Record<string, boolean>,
  trackId: string,
  chapterIds: string[],
): { done: number; total: number } {
  const done = chapterIds.filter((id) => isChapterComplete(completed, trackId, id)).length
  return { done, total: chapterIds.length }
}
