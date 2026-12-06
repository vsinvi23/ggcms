import { useCallback, useReducer, useRef, useState } from 'react'
import { PlaygroundEngine, type PlaygroundStepDef } from './PlaygroundEngine'

export function usePlaygroundEngine<TState>(
  initialState: TState,
  steps: PlaygroundStepDef<TState>[],
) {
  const engineRef = useRef<PlaygroundEngine<TState> | null>(null)
  if (!engineRef.current) engineRef.current = new PlaygroundEngine(initialState, steps)
  const engine = engineRef.current

  const [, forceRender] = useReducer((c: number) => c + 1, 0)
  const [lastError, setLastError] = useState<string | null>(null)

  const advance = useCallback(async () => {
    try {
      await engine.advance()
      setLastError(null)
    } catch (err) {
      setLastError(err instanceof Error ? err.message : String(err))
    } finally {
      forceRender()
    }
  }, [engine])

  const rewind = useCallback(() => {
    engine.rewind()
    setLastError(null)
    forceRender()
  }, [engine])

  const jumpTo = useCallback(
    (index: number) => {
      engine.jumpTo(index)
      setLastError(null)
      forceRender()
    },
    [engine],
  )

  const reset = useCallback(() => {
    engine.reset()
    setLastError(null)
    forceRender()
  }, [engine])

  return {
    state: engine.state,
    stepIndex: engine.stepIndex,
    totalSteps: engine.totalSteps,
    trace: engine.traceLog,
    isComplete: engine.isComplete,
    currentStepDef: engine.currentStepDef,
    lastError,
    advance,
    rewind,
    jumpTo,
    reset,
  }
}
