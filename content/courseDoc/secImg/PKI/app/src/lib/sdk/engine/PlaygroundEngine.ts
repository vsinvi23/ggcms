export interface PlaygroundStepDef<TState> {
  id: string
  title: string
  description?: string
  run: (state: TState) => Promise<TState> | TState
  validate?: (state: TState) => string | null
}

export interface TraceEntry {
  stepIndex: number
  stepId: string
  title: string
  status: 'done' | 'error'
  payload?: unknown
  error?: string
}

export class PlaygroundEngine<TState> {
  private readonly initialState: TState
  private readonly steps: PlaygroundStepDef<TState>[]
  private snapshots: TState[]
  private trace: TraceEntry[] = []
  private cursor = 0

  constructor(initialState: TState, steps: PlaygroundStepDef<TState>[]) {
    this.initialState = initialState
    this.steps = steps
    this.snapshots = [initialState]
  }

  get state(): TState {
    return this.snapshots[this.cursor]
  }

  get stepIndex(): number {
    return this.cursor
  }

  get totalSteps(): number {
    return this.steps.length
  }

  get traceLog(): TraceEntry[] {
    return this.trace.slice(0, this.cursor)
  }

  get isComplete(): boolean {
    return this.cursor >= this.steps.length
  }

  get currentStepDef(): PlaygroundStepDef<TState> | undefined {
    return this.steps[this.cursor]
  }

  async advance(): Promise<void> {
    if (this.isComplete) return
    const step = this.steps[this.cursor]
    try {
      const nextState = await step.run(this.state)
      const validationError = step.validate?.(nextState) ?? null
      if (validationError) {
        this.trace[this.cursor] = {
          stepIndex: this.cursor,
          stepId: step.id,
          title: step.title,
          status: 'error',
          error: validationError,
        }
        throw new Error(validationError)
      }
      this.snapshots[this.cursor + 1] = nextState
      this.trace[this.cursor] = {
        stepIndex: this.cursor,
        stepId: step.id,
        title: step.title,
        status: 'done',
        payload: nextState,
      }
      this.cursor += 1
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      this.trace[this.cursor] = {
        stepIndex: this.cursor,
        stepId: step.id,
        title: step.title,
        status: 'error',
        error: message,
      }
      throw err
    }
  }

  rewind(): void {
    if (this.cursor > 0) this.cursor -= 1
  }

  jumpTo(index: number): void {
    if (index < 0 || index > this.snapshots.length - 1) return
    this.cursor = index
  }

  reset(): void {
    this.cursor = 0
    this.snapshots = [this.initialState]
    this.trace = []
  }
}
