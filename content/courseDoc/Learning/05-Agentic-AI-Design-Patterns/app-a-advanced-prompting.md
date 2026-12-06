# Appendix A: Advanced prompting techniques

## Why it matters
Every agent pattern ends in a prompt. Reliability of chaining, routing, tool use and reflection depends on how well each model call is specified, how its output is structured, and how its reasoning is elicited. This appendix is the toolbox for those calls.

## Core ideas
Principles:
- **Clarity and specificity**: unambiguous task, format, constraints.
- **Conciseness**: direct wording, active verbs (Analyze, Classify, Extract, Rank, Summarize, ...).
- **Instructions over constraints**: say what to do; use "do not" for hard limits (safety, format).
- **Iteration**: draft, test, inspect, refine, document. Models, temperature and top-p change results.

Technique families:
| Family | Techniques |
|---|---|
| Example-based | zero-shot, one-shot, few-shot (about 3-5 examples), many-shot (hundreds, enabled by long context) |
| Structure | system prompt, role prompt, delimiters (XML tags, triple backticks, ---), structured output (JSON/XML/CSV), user-persona |
| Context | context engineering: system prompt + retrieved documents + tool outputs + implicit data (identity, history, state) |
| Reasoning | Chain of Thought (CoT), Self-Consistency, Step-Back, Tree of Thoughts (ToT) |
| Action | function calling, ReAct |
| Optimisation | APE, programmatic optimisation (DSPy-style), iterative refinement, meta-prompting (LLM improves the prompt) |
| Other | negative examples, analogies, factored decomposition, RAG, code and multimodal prompting |

## How it works
- **Few-shot**: examples must be accurate, diverse and cover edge cases; for classification, mix class order so the model does not overfit to sequence.
- **Context engineering** (versus prompt engineering): treat the whole context window as a built artefact. Build pipelines that fetch and transform data at run time. Implicit data raises privacy and governance duties. It is what gives agents memory, grounding and coordination ([08-memory-management.md](08-memory-management.md), [14-knowledge-retrieval-rag.md](14-knowledge-retrieval-rag.md)).
- **Structured output**: ask for JSON with a schema, then parse and validate at the boundary. Pydantic's `model_validate_json` parses and validates in one step and raises `ValidationError` on mismatch.
- **CoT**: add reasoning steps before the answer. Zero-shot CoT = "Let's think step by step". Few-shot CoT shows worked examples. Put the final answer after the reasoning; for single-answer tasks use temperature 0 (source). Costs more tokens.
- **Self-Consistency**: sample several CoT paths at higher temperature, extract each answer, majority vote. Higher accuracy, N times the cost.
- **Step-back**: first ask a general question about principles, then use that answer as context for the specific task.
- **ToT**: explore branches of intermediate "thoughts" with evaluation and backtracking; costlier than CoT, suited to search-like problems.
- **ReAct**: loop of Thought, Action (tool call), Observation until Final Answer ([05-tool-use.md](05-tool-use.md)). The model emits a structured call; your code executes it.
- **Programmatic optimisation (DSPy-style)**: with a gold dataset and a metric, an optimiser searches few-shot example sets and instruction wording to maximise the metric.

```mermaid
flowchart LR
    P[Problem] --> Q{Needs tools or fresh data?}
    Q -- yes --> R[ReAct / function calling + RAG]
    Q -- no --> S{Multi-step reasoning?}
    S -- no --> Z[Zero/few-shot + structured output]
    S -- yes --> C[CoT]
    C --> V{High stakes or error-prone?}
    V -- yes --> SC[Self-consistency or ToT]
    V -- no --> D[Done]
```

## Example
Structured output with validation and a bounded retry (the Pydantic API shown is real; `llm` is a placeholder callable returning text):

```python
from pydantic import BaseModel, EmailStr, Field, ValidationError
from typing import List

class User(BaseModel):
    name: str = Field(..., description="Full name")
    email: EmailStr
    interests: List[str] = Field(default_factory=list)

PROMPT = """<instruction>Extract the user as JSON with keys name, email, interests.
Return only JSON.</instruction>
<text>{text}</text>"""

def extract_user(text, llm, retries=2):
    msg = PROMPT.format(text=text)
    for _ in range(retries + 1):
        raw = llm(msg)
        try:
            return User.model_validate_json(raw)        # parse + validate
        except ValidationError as e:
            msg += f"\nYour last output was invalid: {e.errors()[:2]}. Fix it."
    raise ValueError("model did not produce valid JSON")
```

`EmailStr` needs the `email-validator` package installed. Self-consistency sketch:

```python
from collections import Counter
def self_consistent(question, llm_cot, extract, n=5):
    answers = [extract(llm_cot(question + "\nLet's think step by step.", temperature=0.8))
               for _ in range(n)]
    return Counter(answers).most_common(1)[0]            # (answer, votes)
```

## Figure

![Gemini Gem editor for an ADK code reviewer with instructions and a PDF knowledge file](assets/gemini-gem-adk-code-reviewer.png)

The screenshot shows a Gem called 'ADK code reviewer' (model label 2.5 Pro). The Instructions box tells it to act as an expert reviewer, use the enclosed ADK manual, identify and correct errors, simplify and refactor, explain each change and show before and after code. A Knowledge section holds one PDF and a Preview pane lets you test it. Learning point: a Gem is a persistent role prompt plus reference documents, which is prompting techniques (role, steps, output format) and grounding in one reusable artefact. The PDF filename is truncated in the screenshot and is not reproduced.

## Pitfalls and misconceptions
- **CoT is not always faithful.** Displayed reasoning is a generated text and may not reflect the actual computation [added background]. Do not treat it as an audit log.
- **Reasoning models change the advice.** Models that reason internally may not need "think step by step" and may degrade with heavy CoT scaffolding [added background]; test per model.
- **Self-consistency voting needs extractable, comparable answers.** Free text does not vote well.
- **Few-shot examples can leak into answers** or bias toward the example distribution.
- **Negative instructions can backfire.** Prefer positive instructions; reserve negatives for hard limits.
- **System prompts are not security boundaries.** Hidden instructions can be extracted or overridden ([18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md)).
- **No tests for prompts.** Store prompts in version control, use variables not hard-coded values, and run automated evals ([19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md)).
- **Source's tool-call example emits both `tool_code` and `tool_name`** keys; real APIs define their own function-call schema, so do not copy that JSON shape.

## Interview questions
1. **Zero-shot vs few-shot?** Zero-shot gives only the task; few-shot adds example input/output pairs to fix format, style and edge-case behaviour.
2. **What is context engineering and how is it different from prompt engineering?** Designing the full runtime context (instructions, retrieved docs, tool output, history, user state) and the pipelines that build it, not just phrasing a query.
3. **Why validate structured output?** Models can return malformed or off-schema data; validation at the boundary prevents bad data flowing into the pipeline.
4. **CoT vs self-consistency vs ToT?** CoT = one reasoning path; self-consistency = many independent paths with voting; ToT = branching search with evaluation and backtracking.
5. **What is ReAct?** Interleaved reasoning and tool actions with observations fed back until a final answer.

## Recap
- Be clear, specific, concise; prefer positive instructions; iterate and document.
- Choose example count by task difficulty; mix classes; keep examples correct.
- Context engineering is the larger discipline: what the model knows, when, and how.
- Always request and validate structured output for machine consumption.
- CoT, self-consistency, step-back, ToT trade tokens for accuracy.
- ReAct and function calling connect models to tools.
- Optimise prompts with data and metrics, not only by hand.
- Related: [01-prompt-chaining.md](01-prompt-chaining.md), [04-reflection.md](04-reflection.md), [06-planning.md](06-planning.md), [05-tool-use.md](05-tool-use.md).

## Sources
- AIDesign/Appendix A_ Advanced Prompting Techniques.docx (sections "Core Prompting Principles", "Basic Prompting Techniques", "Contextual Engineering", "Structured Output", "Reasoning and Thought Process Techniques", "Action and Interaction Techniques", "Advanced Techniques", "Best Practices")
- Retry and voting code, faithfulness and reasoning-model notes are [added background]. The Google Gems section (a screenshot of a Gemini "Gem" with instructions and a PDF knowledge file) is summarised only: a Gem is a saved persistent instruction set plus knowledge for a repeatable task.
