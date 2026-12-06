# 06. Planning

## Why it matters
Some goals cannot be reached by one prompt or a fixed chain because the steps are not known in advance ("organise a team offsite", "write a market report"). Planning lets the agent turn a goal into an ordered set of steps, execute them, and revise when something changes.

## Core ideas
- **Plan**: an ordered (possibly dependency-aware) list of steps from the initial state to a goal state.
- **Dynamic planning**: the plan is created in response to the request, not hard-coded. The "how" is discovered.
- **Adaptability**: a plan is a starting point; on new constraints (venue unavailable) the agent re-plans.
- **Flexibility vs predictability trade-off**: if the "how" is already known and repeatable, use a fixed workflow ([01 Chaining](01-prompt-chaining.md)) instead. The deciding question from the book: does the "how" need to be discovered, or is it known?
- **Plan-then-execute**: one phase drafts the plan, another executes it, often with the plan shown to the user for approval.
- **Deep research agents**: long-running planners that decompose a topic, search iteratively, detect gaps, and synthesise a cited report.

## How it works
![Planning pattern: prompt to agent, agent exchanges with a store of plans (Plan 1, 2, 3), then output to user](assets/planning-agent-plan-store.jpg)

The figure shows a prompt reaching an agent that reads and writes a set of plans (Plan 1, 2, 3...) before producing output for the user.

```mermaid
flowchart TD
  G[Goal + constraints] --> P[Draft plan]
  P --> H{Approve / edit?}
  H -->|edit| P
  H -->|ok| E[Execute next step]
  E --> O[Observe result]
  O -->|obstacle or new info| R[Re-plan]
  R --> E
  O -->|steps remain| E
  O -->|goal met| D[Synthesise result]
```

Steps:
1. Capture the goal, constraints and current state (budget, dates, tools available).
2. Ask the model for a numbered plan with dependencies.
3. Optionally let a human review it (Gemini Deep Research shows a multi-point plan with Edit plan / Start research).
4. Execute steps, using tools ([05](05-tool-use.md)).
5. After each step compare with the plan; re-plan on failure or new facts.
6. Synthesise the final output.

### Deep research as planning
![Gemini Deep Research showing a research plan for a VC-investment question with Edit plan and Start research buttons](assets/deep-research-plan-screenshot.png)

The screenshot shows a user question about European VC investment turned into a plan: six search steps, then "Analyze Results" and "Create Report", with buttons Edit plan and Start research.

Per the source, Google's agent breaks the prompt into a research plan, runs an iterative search-and-analysis loop, finds knowledge gaps, runs more searches, works asynchronously (so one failure does not kill a run of hundreds of sources), and returns a structured report with citations. OpenAI's Deep Research API (per source, at the time of writing, models `o3-deep-research-2025-06-26` and `o4-mini-deep-research-2025-06-26`) exposes intermediate steps (reasoning summaries, search queries, code runs) and can use MCP tools for private data.

## Example
Plan-then-execute with re-planning, framework-free. `call_llm` and `run_step` are placeholders.

```python
import json

def call_llm(prompt: str) -> str: ...
def run_step(step: str, context: list[str]) -> str: ...   # may use tools

def make_plan(goal: str, done: list[str]) -> list[str]:
    out = call_llm(
        "Return a JSON list of short, ordered steps to achieve the goal. "
        f"Goal: {goal}\nAlready done: {done}\nOnly remaining steps."
    )
    return json.loads(out)

def solve(goal: str, max_replans: int = 2) -> list[str]:
    done, replans = [], 0
    plan = make_plan(goal, done)
    while plan:
        step = plan.pop(0)
        try:
            done.append(run_step(step, done))
        except Exception as e:
            if replans >= max_replans:
                raise
            replans += 1
            done.append(f"FAILED: {step}: {e}")
            plan = make_plan(goal, done)               # re-plan with the failure known
    return done
```

The book's CrewAI example is the minimal "plan then write" form: one `Agent` with `Process.sequential` and a `Task` that asks for "1. a bullet-point plan, 2. the summary based on the plan", with the expected output split into "### Plan" and "### Summary" sections.

The OpenAI snippet in the book calls `client.responses.create(model=..., input=[...], reasoning={"summary": "auto"}, tools=[{"type": "web_search_preview"}])` and reads `response.output[-1].content[0].text` and its `annotations` for citations. Verify model names and tool types against current OpenAI docs before use.

## Figure 1

![Gemini Deep Research final report with an Export to Docs button](assets/deep-research-report-output.png)

The screenshot shows the end product of the plan: a titled report with an Executive Summary and sections on European VC investment in 2024. The visible text notes that different data providers report different totals and that the differences likely come from methodology, which shows that a planning agent must reconcile conflicting sources rather than pick one. The figures are third-party and shown only as an example; do not rely on them.

## Figure 2

![Deep Research thinking trace with headings and a long list of researched websites](assets/deep-research-thinking-and-sources.png)

The screenshot shows the execution phase: a Show thinking panel with step headings (initial landscape, key players, growth, next steps) followed by a grid of many website sources being researched. Learning point: after the plan is approved, the agent works through it step by step, narrates progress and gathers many sources before the final report. Plan, execute, then synthesise is the shape of the planning pattern.

## Pitfalls and misconceptions
- **Planning everything for a known procedure.** It adds cost and variance. Use a fixed workflow when the steps are known.
- **Plans that are never checked.** Validate that steps are feasible with available tools and that dependencies are respected.
- **No re-planning path.** A plan that cannot change is a script. Define triggers for re-planning and a cap on re-plans.
- **Unbounded plan size.** Long plans exceed context and budget; limit steps and summarise results [added background].
- **Plan quality is LLM-quality.** The model can produce plausible but infeasible plans; reflect on the plan ([04 Reflection](04-reflection.md)) or have a human approve it ([13](../05-Agentic-AI-Design-Patterns/13-human-in-the-loop.md)).
- **Confusing plan with goal.** Goals and success criteria live in [11 Goal setting and monitoring](11-goal-setting-and-monitoring.md); the plan is one way to reach them.

## Interview questions
1. **When plan dynamically vs use a fixed workflow?** Plan when the path must be discovered; fix the workflow when the "how" is known and predictability matters.
2. **How does an agent adapt a plan?** It observes each step's result, detects obstacles or new constraints, and regenerates the remaining steps.
3. **What makes deep-research agents different from a single search call?** They plan, search iteratively, detect gaps, run asynchronously and return cited reports.
4. **How can planning go wrong?** Infeasible or over-long plans, no verification, endless re-planning.
5. **How does planning relate to multi-agent systems?** A planner/manager can assign steps to specialist agents ([07](07-multi-agent-collaboration.md)).

## Recap
- Planning = decompose a goal into steps, execute, re-plan.
- Use it only when the path is not known in advance.
- Plan-then-execute with human review is a common safe form.
- Cap steps and re-plans; verify feasibility.
- Deep research agents are planning plus iterative search plus synthesis.
- Related: [01](01-prompt-chaining.md), [04](04-reflection.md), [05](05-tool-use.md), [07](07-multi-agent-collaboration.md), [11](11-goal-setting-and-monitoring.md), [20 Prioritization](../05-Agentic-AI-Design-Patterns/20-prioritization.md), [21 Exploration and discovery](../05-Agentic-AI-Design-Patterns/21-exploration-and-discovery.md).

## Sources
- AIDesign/Chapter 6_ Planning.docx (sections "Planning Pattern Overview", "Practical Applications", "Hands-on code (Crew AI)", "Google DeepResearch", "OpenAI Deep Research API", "At a Glance")
