# 02. Routing

## Why it matters
Real requests are not uniform. A support bot gets order-status questions, product questions and angry escalations, and each needs a different workflow. Routing adds a decision point that classifies the input (or current state) and sends control to the right specialised chain, tool or sub-agent.

## Core ideas
- **Router**: the component that evaluates the input/state and picks the next destination.
- **Route / handler**: a destination: a prompt chain, tool, or sub-agent.
- **Fallback route**: where unclear or out-of-scope inputs go (clarification prompt, human).
- Four ways to implement the router (per source):
  - **LLM-based**: prompt the model to output only a label such as `booker`, `info`, `unclear`.
  - **Embedding-based**: embed the query and send it to the route whose embedding is closest (semantic routing; embeddings are covered in [14 RAG](../05-Agentic-AI-Design-Patterns/14-knowledge-retrieval-rag.md)).
  - **Rule-based**: if/else, keywords, regex or structured fields. Fast and deterministic, brittle on novel input.
  - **ML-classifier-based**: a small discriminative model fine-tuned on labelled examples; the decision is in learned weights, not a prompt at inference time. LLMs may only help generate training data.
- Routing can occur at the start (classify the task), mid-chain (choose the next step) or inside a sub-routine (choose a tool).

## How it works
![Router diagram: user prompt goes to an LLM router, which forwards to one of several agents, each producing output back to the user](assets/routing-llm-router.jpg)

The figure shows a user prompt entering a Router (an LLM), which fans out to one of several agents; each agent's output returns to the user. Only the chosen branch runs.

```mermaid
flowchart TD
  U[User request] --> R{Router}
  R -->|booking| B[Booking agent]
  R -->|info| I[Info agent]
  R -->|unclear| C[Clarify / human]
  B --> O[Response]
  I --> O
  C --> O
```

Steps:
1. Receive input (and any state).
2. Router outputs a decision (label, score or tool name).
3. Orchestration code maps the decision to a handler. Unknown labels go to the fallback.
4. The handler runs; its result is returned.

Framework mapping (per source): LangChain uses `RunnableBranch` over a router chain's output; LangGraph uses conditional edges in a state graph, good when the decision depends on accumulated state; Google ADK declares `sub_agents` on a coordinator and the model delegates (Auto-Flow) based on each sub-agent's `description`.

## Example
Framework-free LLM router with a strict fallback. `call_llm` is a placeholder.

```python
def call_llm(prompt: str) -> str: ...

HANDLERS = {
    "booker": lambda q: f"[booking flow] {q}",
    "info":   lambda q: f"[info flow] {q}",
}

def clarify(q: str) -> str:
    return f"Could you clarify: '{q}'?"

def route(query: str) -> str:
    label = call_llm(
        "Classify the request. Output ONE word: booker, info, or unclear.\n"
        f"Request: {query}"
    ).strip().lower()
    handler = HANDLERS.get(label, clarify)     # unknown label -> fallback
    return handler(query)
```

Rule-based pre-filter before paying for an LLM call [added background]:

```python
if query.lower().startswith("order #"):
    return order_status_flow(query)
return route(query)
```

The book's ADK example gives a `Coordinator` agent with `sub_agents=[booking_agent, info_agent]` and an instruction "delegate, do not answer directly".

> **Note (source conflict):** the book's ADK text says an `unclear_handler` exists as fallback but the coordinator never actually uses it; in the code shown only two sub-agents are registered. Treat the fallback as something you must wire in yourself.

## Pitfalls and misconceptions
- **No fallback.** If the label is outside the set, the system must still do something sensible. Normalise (`strip`, lowercase) and default.
- **LLM router drift.** Free-form output ("I think it's booking") breaks matching; constrain to a fixed label set or use structured output.
- **Router cost on every request.** A cheap model, rule pre-filter or embedding match keeps the hop small [added background].
- **Misrouting is silent.** Log decisions and measure accuracy ([19 Evaluation and monitoring](../05-Agentic-AI-Design-Patterns/19-evaluation-and-monitoring.md)).
- Routing is not the same as multi-agent collaboration: a router picks one handler; collaborating agents exchange work ([07](07-multi-agent-collaboration.md)).
- Tool selection by the LLM in [05 Tool use](05-tool-use.md) is itself a kind of routing.

## Interview questions
1. **What problem does routing solve?** Fixed chains cannot adapt; routing picks the workflow based on input intent or state.
2. **Compare the four router types.** LLM: flexible, costly, nondeterministic. Embedding: semantic, needs vectors. Rules: fast, deterministic, brittle. Classifier: cheap at inference, needs labelled data and training.
3. **Where can routing happen in an agent?** At entry, between chain steps, and when picking a tool.
4. **How do you make an LLM router safe?** Closed label set, normalise output, fallback route, log and evaluate.
5. **Why is LangGraph suited to routing?** Conditional edges over shared state allow decisions based on everything accumulated so far.

## Recap
- Routing = conditional control flow chosen by classification.
- Four mechanisms: LLM, embedding, rule, trained classifier.
- Always include a fallback/clarify route.
- Combine with chaining (branch inside a chain) and parallelization (route to several).
- Frameworks: RunnableBranch, LangGraph conditional edges, ADK sub_agents delegation.
- Related: [01](01-prompt-chaining.md), [07](07-multi-agent-collaboration.md), [16 Resource-aware optimization](../05-Agentic-AI-Design-Patterns/16-resource-aware-optimization.md) (routing to cheaper/stronger models), [20 Prioritization](../05-Agentic-AI-Design-Patterns/20-prioritization.md).

## Sources
- AIDesign/Chapter 2_ Routing.docx (sections "Routing Pattern Overview", "Practical Applications", "Hands-On Code Example (LangChain)", "(Google ADK)", "At a Glance")
