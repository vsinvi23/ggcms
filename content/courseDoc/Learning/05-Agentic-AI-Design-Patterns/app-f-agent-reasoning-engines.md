# Appendix F: Under the hood, the reasoning engines of agents

## Why it matters
An agent's planner is an LLM. To design agents that fail rarely, you need an accurate mental model of what "LLM reasoning" is and is not. The appendix asks six models (Gemini, ChatGPT, Grok, Kimi, Claude, DeepSeek) to explain how they reason and finds the answers share one shape. That agreement is informative, but it is not evidence about the models' actual internals.

## Core ideas
- **Prompt given to each model** (source): "I understand you can reason, can you explain to me how you reason? Explain me step by step".
- **Common pipeline in the answers**: (1) parse the prompt: task, intent, constraints; (2) retrieve relevant knowledge by pattern recognition (not database lookup); (3) choose an approach or structure; (4) generate step by step (chain of thought); (5) refine, check, adapt tone; (6) produce the response.
- **Chain of thought (CoT)**: intermediate reasoning text generated before the answer ([app-a-advanced-prompting.md](app-a-advanced-prompting.md)).
- **Next-token prediction**: the base mechanism; DeepSeek's answer says plainly that its "reasoning" is pattern-based sequence prediction, not conscious thought.
- **Reasoning engine for agents**: the LLM decomposes a goal into steps, picks tools, evaluates results ([06-planning.md](06-planning.md), [05-tool-use.md](05-tool-use.md)).

How the six answers differ (summary of the source text):
| Model | Distinctive framing |
|---|---|
| Gemini | Deconstruct prompt, retrieve and synthesise by pattern, generate and self-check; ends "pattern matching and prediction" |
| ChatGPT | Six steps with a logic-puzzle example; names deduction, induction, causal and analogical reasoning; explicit CoT |
| Grok | Six steps: understand, retrieve with attention, mental model, evaluate options, construct, review; lists limits (training-data bound, no independent new knowledge) |
| Kimi | Phase 0-5 pipeline on "3^4 vs 4^3": tokenise, pick a strategy (direct evaluation vs logarithms), recall facts, compute 81 vs 64, verify, state a confidence |
| Claude | Pattern recognition, retrieval, structural planning, iterative refinement, constraint checking, analogy; states it lacks full insight into its own mechanisms |
| DeepSeek | "Not like humans": parse, retrieve, structure, build a chain of thought, probabilistic generation, iterate, apply RLHF-shaped behaviour; reasoning is emergent next-token prediction |

## How it works
```mermaid
flowchart LR
    I[Input] --> P[Parse: task, intent, constraints]
    P --> R[Activate relevant knowledge]
    R --> S[Choose strategy / structure]
    S --> G[Generate stepwise reasoning tokens]
    G --> C[Check, refine, format]
    C --> O[Answer / tool call]
    O -.observation.-> P
```

Agent relevance (the appendix's conclusion): this loop, parse, plan, act, verify, is why LLMs can serve as the central planner of agents. The weak spot is reliability of each step, which is why the rest of the module adds validation, evaluation and guardrails.

## Example
Using the "pipeline" idea as an agent prompt skeleton: the model is asked to expose a plan, but the system, not the model's own claim, verifies the answer.

```python
PLAN_PROMPT = """Task: {task}
1. State the task type and constraints.
2. Pick one method and say why.
3. Compute step by step.
4. Return JSON: {{"answer": ..., "method": ..., "checks": [...]}}"""

def solve(task, llm, verifier):
    out = parse_json(llm(PLAN_PROMPT.format(task=task)))
    if not verifier(task, out["answer"]):        # independent check: code, rules, second model
        out = parse_json(llm(PLAN_PROMPT.format(task=task) + "\nPrevious answer failed verification; redo."))
    return out
```

Kimi's example is a good check of the idea: compare 3^4 = 81 and 4^3 = 64. Direct evaluation is chosen because the numbers are small; for huge exponents a logarithm comparison (4 ln 3 versus 3 ln 4) would be used. The "modular sanity check" it describes (81 mod 5 = 1, 64 mod 5 = 4) only shows the residues differ, which does not verify which number is larger, so it is weak evidence, not a proof.

## Pitfalls and misconceptions
- **Self-descriptions are not introspection.** A model's account of how it reasons is itself generated text, shaped by training data and RLHF. It is a plausible narrative, not a measurement of internal computation. Claude's own answer in the source says as much [added background: interpretability research and CoT faithfulness studies support this caution].
- **Agreement between models is partly shared training data.** Six similar explanations do not prove six identical mechanisms.
- **Displayed CoT may be unfaithful.** The steps can be a rationalisation that does not drive the answer.
- **"Retrieval" in the answers is metaphor.** Models do not query a database of facts; knowledge is in the weights. Hence the need for real retrieval ([14-knowledge-retrieval-rag.md](14-knowledge-retrieval-rag.md)).
- **Confidence numbers are not calibrated.** Kimi's "0.99" is generated text, not a probability.
- **Source artefacts.** The Grok section in the converted text contains corrupted fragments and stray "System:" lines (copy/paste or encoding damage); the Gemini excerpt includes its visible planning notes. Treat these as noise. Also, the appendix is a snapshot of model versions as of its writing; newer reasoning models trained with reinforcement learning to produce long internal reasoning behave differently [added background].
- **Do not trust one pass for high-stakes steps.** Add verification, self-consistency or tool-based checks ([04-reflection.md](04-reflection.md), [19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md)).

## Interview questions
1. **Do LLMs "reason"?** They produce reasoning-like text via next-token prediction; this solves many problems but is not guaranteed to be sound logic, so verify outputs.
2. **Why does CoT help?** Writing intermediate steps gives the model more computation and a scratchpad before committing to an answer; the final answer conditions on the steps.
3. **Why shouldn't you rely on a model to explain its own reasoning?** Explanations are generated, may be post-hoc rationalisation, and are not reliable evidence of internal mechanism.
4. **How does this affect agent design?** Treat the LLM as a fallible planner: validate tool arguments, verify outputs independently, bound loops, log traces.
5. **What is the practical agent loop implied?** Parse goal, plan, act with tools, observe, check, repeat.

## Recap
- Six models give one consistent staged account of "reasoning".
- Core mechanism: pattern-based next-token generation, with CoT as a visible scratchpad.
- Self-reports are narratives, not instrumentation.
- LLMs make useful agent planners but need external verification.
- Retrieval and tools supply what weights lack.
- Confidence statements and shown reasoning must be validated, not trusted.
- Related: [04-reflection.md](04-reflection.md), [06-planning.md](06-planning.md), [app-a-advanced-prompting.md](app-a-advanced-prompting.md).

## Sources
- AIDesign/Appendix F - Under the Hood_ An Inside Look at the Agents' Reasoning Engines.docx (sections per model "Gemini", "ChatGPT", "Grok", "Kimi", "Claude", "DeepSeek", "Conclusion")
- Faithfulness/introspection caveats and the code skeleton are [added background].
