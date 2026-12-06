# 03. Parallelization

## Why it matters
Agent workflows often wait on slow I/O: web search, APIs, database queries, LLM calls. If sub-tasks do not depend on each other, running them sequentially makes total latency the sum of all durations. Running them concurrently makes it roughly the slowest one.

## Core ideas
- **Parallelization**: run independent LLM calls, tool calls or sub-agents at the same time, then join the results.
- **Fan-out / fan-in** [added background]: split into branches, then aggregate in a later step (often an LLM "synthesis" call).
- **Independence**: a branch may not need another branch's output. Dependent steps remain sequential (chaining).
- **Concurrency vs parallelism**: `asyncio` gives concurrency on one thread (good for waiting on network I/O); it is not CPU parallelism and is bound by Python's GIL. The source states this explicitly.
- Framework constructs: LCEL `RunnableParallel`; LangGraph multiple nodes launched from one node and merged at a join; ADK `ParallelAgent` (often inside a `SequentialAgent`).

## How it works
![ParallelAgent diagram: one input fanned out to three sub-agents, each producing its own output](assets/parallel-agent-fanout.png)

The figure shows one Input going into a "Parallel Agent" box holding three sub-agents; each produces a separate output.

```mermaid
flowchart LR
  Q[Topic] --> A[Search source A]
  Q --> B[Search source B]
  Q --> C[Search source C]
  A --> M[Merge / synthesise]
  B --> M
  C --> M
  M --> R[Final answer]
```

Steps:
1. Identify steps with no data dependency.
2. Start them together (async tasks, threads, or framework parallel node).
3. Wait for all (or a quorum / timeout) to finish.
4. Merge. In ADK the parallel sub-agents write to session state via `output_key`, and the next agent reads those keys in its instruction.

Typical uses (source): researching a company from news, stock data and social media; running sentiment, keywords and categorisation over feedback; checking flights/hotels/events for a trip; validating several input fields; analysing text and image of one post; generating several headline options to pick from.

## Example
Plain `asyncio` fan-out with per-branch failure isolation. `acall_llm` is a placeholder async client call.

```python
import asyncio

async def acall_llm(prompt: str) -> str: ...

async def branch(name: str, instruction: str, topic: str):
    return name, await acall_llm(f"{instruction}\n\nTopic: {topic}")

async def run(topic: str) -> str:
    tasks = [
        branch("summary",   "Summarise concisely.", topic),
        branch("questions", "Write three interesting questions.", topic),
        branch("terms",     "List 5-10 key terms, comma separated.", topic),
    ]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    ok = {n: r for x in results if not isinstance(x, Exception) for n, r in [x]}
    prompt = "Synthesise a comprehensive answer from:\n" + \
             "\n".join(f"{k}: {v}" for k, v in ok.items()) + f"\nTopic: {topic}"
    return await acall_llm(prompt)

# asyncio.run(run("The history of space exploration"))
```

The book's LangChain version is the same shape:

```python
map_chain = RunnableParallel({
    "summary": summarize_chain, "questions": questions_chain,
    "key_terms": terms_chain, "topic": RunnablePassthrough(),
})
full_parallel_chain = map_chain | synthesis_prompt | llm | StrOutputParser()
```

> **Note (source conflict):** the converted text renders `|` as `/`; the real LCEL operator is `|`.

The ADK version: three `LlmAgent` researchers (each with `google_search` and an `output_key`) inside a `ParallelAgent`, followed by a merger `LlmAgent` inside a `SequentialAgent`.

## Figure

![One prompt fanned out to several agents, each returning its own output to the user](assets/parallel-independent-agent-outputs.jpg)

The diagram shows one user prompt sent to several agents at once (two are drawn, with a dots box for more). Each agent produces its own Output and each output goes back to the user, with no merge step drawn. Learning point: parallelization only helps when the branches are independent; in practice you add a join or aggregation step, otherwise the user receives separate, unreconciled results. [added background: the aggregation step is not drawn in the source figure.]

## Pitfalls and misconceptions
- **"Async means parallel CPU."** It does not; it overlaps waiting. Use processes for CPU-bound work.
- **Hidden dependencies.** If branch B actually needs A's result, parallel execution gives wrong output.
- **Cost is not reduced.** The number of LLM calls is the same or higher; only wall-clock time drops. The source also warns of higher design, debugging and logging complexity.
- **Rate limits and throttling.** Many simultaneous calls can hit provider limits [added background].
- **Partial failure.** Decide up front: fail all, skip the failed branch, or retry it ([12 Exception handling](../05-Agentic-AI-Design-Patterns/12-exception-handling-and-recovery.md)).
- **Race on shared state.** Give each branch its own output key.
- **Synthesis hallucination.** Instruct the merger to use only the supplied branch outputs, as the book's merger prompt does.

## Interview questions
1. **When is parallelization appropriate?** When sub-tasks are independent and latency-bound, such as multiple API/search/LLM calls.
2. **Concurrency vs parallelism in Python?** asyncio is single-thread cooperative concurrency; the GIL prevents CPU parallelism in threads; processes give true parallelism.
3. **How do you combine parallel and sequential steps?** Fan out independent work, join, then chain dependent steps (collate -> synthesise -> review).
4. **What are the costs?** Complexity in debugging/logging, rate limits, partial-failure handling; no token savings.
5. **How do parallel ADK agents share results?** Each writes to a distinct `output_key` in session state; a later agent references those keys.

## Recap
- Run independent sub-tasks together to cut latency.
- Fan-out, then a (usually sequential) merge.
- asyncio overlaps I/O waits; it does not use multiple cores.
- Handle partial failure and rate limits explicitly.
- Cost and complexity rise even though time falls.
- Related: [01 Chaining](01-prompt-chaining.md), [02 Routing](02-routing.md), [07 Multi-agent](07-multi-agent-collaboration.md), [16 Resource-aware optimization](../05-Agentic-AI-Design-Patterns/16-resource-aware-optimization.md).

## Sources
- AIDesign/Chapter 3_ Parallelization.docx (sections "Parallelization Pattern Overview", "Practical Applications", "Hands-On Code Example (LangChain)", "(Google ADK)", "At a Glance", "Key Takeaways")
