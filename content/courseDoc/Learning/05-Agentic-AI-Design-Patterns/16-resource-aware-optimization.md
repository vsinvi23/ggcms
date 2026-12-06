# Resource-aware optimization

## Why it matters
LLM calls cost money, take time and consume energy. Using the strongest model for every step wastes budget; using the cheapest for every step wrecks quality. This pattern makes the agent (or its orchestrator) choose models, tools and effort per task against explicit cost, latency and quality constraints, and keep working when the preferred option is unavailable.

## Core ideas
- **Resource budgets**: financial (tokens, API spend), temporal (latency, deadlines), computational/energy (edge devices).
- **Dynamic model switching**: small, cheap model for easy queries; large model for hard ones.
- **Router**: a component that classifies a request and picks the model or path. Can be a rule (query length), an ML classifier, or an LLM router. See [02-routing.md](02-routing.md).
- **Critique agent**: reviews answers; its verdicts show when the router sent a hard query to a weak model or an easy one to an expensive model, so routing can be tuned. It does not itself enforce the budget (source).
- **Fallback chain**: ordered list of models or providers tried when one is unavailable, throttled or filters the request.
- **Graceful degradation**: reduced quality instead of failure under constraints ([12-exception-handling-and-recovery.md](12-exception-handling-and-recovery.md)).
- **Other levers (source list)**: adaptive tool selection by cost and latency; contextual pruning and summarisation to cut prompt tokens; proactive resource prediction; cost-sensitive exploration (communication cost in multi-agent systems); energy-efficient deployment; parallelisation; learned allocation policies.

## How it works
```mermaid
flowchart LR
    Q[Request + budget/deadline] --> R[Router: classify difficulty / needs]
    R -->|simple| F[Fast cheap model]
    R -->|complex reasoning| P[Strong model]
    R -->|needs fresh data| S[Search tool + mid model]
    F --> C[Critique / quality check]
    P --> C
    S --> C
    C -->|poor| E[Escalate to stronger model]
    C -->|ok| O[Answer]
    C -.feedback.-> R
```

1. Estimate the task's difficulty and requirements (reasoning depth, freshness, latency).
2. Route to the cheapest option expected to meet the quality bar.
3. Track actual spend, tokens and time against the budget during the run.
4. Check quality; escalate or re-route on failure (cascade).
5. On provider error or throttling, walk the fallback chain.
6. Log model, tokens, latency, cost and critic score per request, and use them to retune the router ([19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md)).

In the source's travel-planner idea, a strong model does the high-level planning, while repetitive tool calls (flight prices, hotel lookups) run on a fast cheap model ([06-planning.md](06-planning.md)).

## Example
A cascade router with budget tracking and fallback. `call_model` is a placeholder for your client; model names are illustrative.

```python
TIERS = ["small-fast", "medium", "large-reasoning"]   # placeholder names, cheapest first

def route(query: str) -> int:
    # Replace with a trained classifier or LLM router; length is only a crude proxy.
    if any(w in query.lower() for w in ("prove", "derive", "multi-step", "compare")):
        return 2
    return 0 if len(query.split()) < 20 else 1

def answer(query, call_model, judge, budget_usd, price_per_call):
    spent, tier = 0.0, route(query)
    while tier < len(TIERS):
        if spent + price_per_call[TIERS[tier]] > budget_usd:
            return {"answer": best_so_far if spent else None, "status": "budget_exhausted"}
        try:
            out = call_model(TIERS[tier], query)
        except (TimeoutError, ConnectionError):          # fallback: try next tier
            tier += 1
            continue
        spent += price_per_call[TIERS[tier]]
        best_so_far = out
        if judge(query, out) >= 0.8:                      # cheap quality check
            return {"answer": out, "tier": TIERS[tier], "cost": spent}
        tier += 1                                          # cascade up
    return {"answer": best_so_far, "status": "low_confidence", "cost": spent}
```

The source's OpenAI example classifies a prompt as `simple` (small model), `reasoning` (a reasoning model) or `internet_search` (search results added to a mid model), and its OpenRouter example shows `openrouter/auto` model selection and a `models` array giving sequential fallback. Model names in the source are dated; do not copy them. The source's ADK router is explicitly "conceptual, not runnable".

## Figure 1

![Agent with a two-way link to a Budget](assets/resource-aware-agent-budget.png)

The diagram shows the agent checking a Budget and getting a response before it acts. Learning point: cost, token or time limits are an input to the agent's decisions (pick a cheaper model, stop early), so the budget must be a live feedback signal and not only a bill read afterwards.

## Figure 2

![OpenRouter landing page with The Unified Interface For LLMs and three featured model cards](assets/openrouter-unified-llm-interface.png)

The screenshot is a product page for a model gateway: one message box in front of several featured models, each card showing tokens per week, latency and weekly growth. Learning point: a unified gateway makes model switching and fallback a routing decision, which is the mechanism behind resource-aware model selection. It is vendor marketing; the model names and numbers are a dated snapshot and are not evidence for anything.

## Pitfalls and misconceptions
- **Cheap router, expensive mistakes.** Misrouting a hard query to a weak model costs more in rework than it saved. Measure routing accuracy.
- **Length is a weak difficulty signal.** Short queries can be hard.
- **Judge cost.** An LLM critic on every call can erase the savings; sample or use a smaller judge.
- **Unbounded cascades.** Escalating without a spend cap defeats the purpose.
- **Silent fallback.** A fallback to a weaker model changes behaviour; log and surface it. Also check that fallback models handle your tool schemas and data-residency rules [added background].
- **Optimising cost only.** Track quality alongside cost; optimise the trade-off, not one axis.
- **Ignoring caching** [added background]: prompt caching and response caching are often the largest savings and are not in the source.

## Interview questions
1. **How would you reduce LLM cost without hurting quality?** Route by difficulty, cascade with a quality check, prune context, cache, use smaller models for tool-call steps, cap output length.
2. **Router vs cascade?** A router decides up front; a cascade tries cheap first and escalates on failed quality checks. Cascades cost extra on hard queries; routers risk misrouting.
3. **What is the role of a critique agent?** Detects poor outputs and bad routing decisions, giving feedback for retuning and escalation.
4. **How do you design a fallback chain?** Order by capability/cost, distinguish provider errors from content refusals, keep schemas compatible, log every switch.
5. **What metrics do you track?** Cost per successful task, p50/p95 latency, tokens, fallback rate, escalation rate, quality score per tier.

## Recap
- Treat cost, latency and quality as budgets the system manages.
- Route easy work to small models and hard work to strong ones.
- A critique step reveals bad routing and enables escalation.
- Fallback chains keep service up when a model is throttled or down.
- Prune context, choose tools by cost, and cache.
- Always cap spend and log per-request model, tokens, cost, latency.
- Related: [02-routing.md](02-routing.md), [06-planning.md](06-planning.md), [12-exception-handling-and-recovery.md](12-exception-handling-and-recovery.md), [20-prioritization.md](20-prioritization.md).

## Sources
- AIDesign/Chapter 16_ Resource-Aware Optimization.docx (sections "Hands-On Code Example", "Hands-On Code with OpenAI", "OpenRouter", "Beyond Dynamic Model Switching", "At a Glance")
- Cascade code and caching note are [added background]. Figures 1 and 2 (resource-aware budget loop; OpenRouter unified-interface screenshot, promotional, shown only to illustrate gateway routing) are embedded above.
