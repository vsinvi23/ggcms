# 01. Prompt chaining

## Why it matters
A single large prompt asking an LLM to do many things at once is the most common cause of unreliable output. Prompt chaining (also called the Pipeline pattern) splits the job into small steps, each with one focused prompt, so you can validate, debug and tune every step on its own. It is the base pattern; every later pattern in the book is built on top of it.

## Core ideas
- **Prompt chain**: a fixed sequence of LLM calls (and ordinary code) where the output of step *n* becomes part of the input of step *n+1*.
- **Divide and conquer**: each step has one job, so the model's load per call is low.
- **Gate / checkpoint** [added background]: deterministic code between two LLM calls that validates, transforms or branches. The source stresses that chaining lets you insert such logic between model calls.
- **Structured output**: passing JSON or XML between steps so the next prompt receives unambiguous data.
- **Role per step**: optionally give each step its own persona (for example "Market Analyst", then "Expert Documentation Writer").
- **Context engineering**: designing the whole information environment given to the model before it generates (system prompt, retrieved documents, tool outputs, history, memory, structured output format). Prompt engineering (wording one query) is a subset of it.

Failure modes of one monolithic prompt, per the source: instruction neglect, contextual drift, error propagation, context-window pressure, and hallucination from high cognitive load.

## How it works
![Prompt chaining diagram: user to Prompt 1 to Agent 1, through intermediate steps, to Prompt n and Agent n, then output](assets/prompt-chaining-pipeline.png)

The figure shows the user's request entering Prompt 1 / Agent 1, the result flowing through intermediate steps to Prompt n / Agent n, and the final output returning to the user.

```mermaid
flowchart LR
  I[Input] --> P1[LLM step 1: summarise]
  P1 --> G1{Validate / parse}
  G1 -->|ok| P2[LLM step 2: extract trends as JSON]
  G1 -->|bad| P1
  P2 --> P3[LLM step 3: draft email]
  P3 --> O[Output]
```

Steps:
1. Decompose the task into stages with clear inputs and outputs.
2. Write one prompt per stage. State the output format (prefer JSON/XML).
3. Run stage 1, parse its output, check it.
4. Feed the validated output into stage 2, and so on.
5. Optionally call tools between stages (database lookup, calculator, search).

Typical chains from the source: extract text -> summarise -> extract entities -> query knowledge base -> write report; or outline -> draft section 1 -> draft section 2 (with section 1 as context) -> review.

Hybrid note: independent sub-tasks (extract facts from 10 articles) can run in parallel ([03 Parallelization](03-parallelization.md)), while dependent stages (collate -> synthesise -> review) stay chained.

### Context engineering
![Venn diagram: context engineering contains prompt engineering, RAG, state/history, memory and structured outputs](assets/context-engineering-venn.png)

The diagram shows context engineering as the large region that contains prompt engineering, RAG, state/history, memory and structured outputs, with overlaps. The book's claim: output quality depends more on the richness of context than on model architecture. A context-engineered email agent would combine calendar availability (tool output), relationship to the recipient (implicit data) and notes from earlier meetings (retrieved documents).

## Example
Minimal framework-free chain with a validation gate. `call_llm(prompt) -> str` is a placeholder for any provider SDK.

```python
import json

def call_llm(prompt: str) -> str:
    raise NotImplementedError  # plug in your provider client

def extract_specs(text: str) -> str:
    return call_llm(f"Extract the technical specifications from:\n\n{text}")

def to_json(specs: str, retries: int = 2) -> dict:
    prompt = ("Convert these specifications to a JSON object with keys "
              "'cpu', 'memory', 'storage'. Output JSON only.\n\n" + specs)
    for _ in range(retries + 1):
        raw = call_llm(prompt)
        try:
            data = json.loads(raw)
            if {"cpu", "memory", "storage"} <= data.keys():   # gate
                return data
        except json.JSONDecodeError:
            pass
        prompt += "\n\nYour last answer was not valid JSON with the required keys. Try again."
    raise ValueError("step 2 failed validation")

text = "3.5 GHz octa-core processor, 16GB of RAM, and a 1TB NVMe SSD."
print(to_json(extract_specs(text)))
```

The book's LangChain version does the same with LCEL:

```python
extraction_chain = prompt_extract | llm | StrOutputParser()
full_chain = {"specifications": extraction_chain} | prompt_transform | llm | StrOutputParser()
```

> **Note (source conflict):** the converted text shows `/` between components (`prompt_extract / llm / StrOutputParser()`). That is a conversion artefact of the table pipe character. LCEL composition uses the `|` operator, as in the snippet above. The book's own Chapter 3 text confirms `|` is the sequential operator.

## Pitfalls and misconceptions
- **Unvalidated hand-offs.** Free-text output between steps breaks the next prompt. Use structured output and parse it; fail fast.
- **Chain too fine-grained.** Every step adds latency and cost (extra LLM calls) [added background]. Do not split trivial tasks.
- **Error propagation still exists.** A bad step 1 poisons all later steps; gates and retries are what stop that.
- **Chaining is not routing.** The path is fixed. If the path depends on the input, see [02 Routing](02-routing.md).
- **Chaining is not an agent loop.** A chain has a fixed number of steps; loops with stop conditions are [04 Reflection](04-reflection.md) and [11 Goal setting](11-goal-setting-and-monitoring.md).
- Passing the *whole* history to every step wastes context; pass only what the step needs.
- Do not use an LLM for arithmetic inside the chain; delegate to a calculator tool ([05 Tool use](05-tool-use.md)). The source's OCR example normalises "one thousand and fifty" to 1050 with the LLM and then calls a calculator.

## Interview questions
1. **Why chain prompts instead of one big prompt?** Each call is simpler, so fewer ignored instructions, less drift and hallucination; each stage can be tested, validated and tuned alone.
2. **What makes a chain reliable?** Structured intermediate output (JSON/XML), validation between steps, one clear role per step, and retries on failed validation.
3. **How is chaining different from routing and parallelization?** Chaining is fixed and sequential; routing picks a branch based on input; parallelization runs independent steps at once.
4. **What is context engineering and how does it relate?** Building the full context (system prompt, retrieved docs, tool results, history) delivered before generation; chaining is one way to assemble it step by step.
5. **Where do tools fit?** Between steps: a step can call a search, database or calculator and the result becomes input to the next prompt.

## Recap
- Break complex tasks into focused, sequential LLM calls.
- Pass structured data (JSON/XML) between steps.
- Put deterministic validation and branching between calls.
- Costs: more calls, more latency; benefits: reliability, debuggability.
- Combine with parallel fan-out for independent sub-tasks.
- Context engineering generalises prompt engineering to the whole input environment.
- Related: [02 Routing](02-routing.md), [03 Parallelization](03-parallelization.md), [08 Memory](08-memory-management.md); error handling for failed steps is extended in [12 Exception handling](../05-Agentic-AI-Design-Patterns/12-exception-handling-and-recovery.md).

## Sources
- AIDesign/Chapter 1_ Prompt Chaining.docx (sections "Prompt Chaining Pattern Overview", "Practical Applications", "Hands-On Code Example", "Context Engineering and Prompt Engineering", "At a Glance", "Key Takeaways")
- AIDesign/Agentic Design Patterns.docx (book overview, for placement of the chapter)
