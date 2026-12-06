# 11. Goal setting and monitoring

## Why it matters
An agent that merely executes steps has no way to know whether it succeeded, or when to stop, retry or escalate. This pattern gives the agent explicit, measurable objectives and a monitor that compares progress against them, creating a feedback loop that drives re-planning, correction or hand-off to a human.

## Core ideas
- **Goal**: a specific target state with success criteria. Good goals are **SMART**: specific, measurable, achievable, relevant, time-bound (per source).
- **Success criteria / metrics**: what the monitor checks (billing change confirmed, test pass rate, risk within limit).
- **Monitoring**: observing agent actions, environment state and tool outputs against the goal.
- **Feedback loop**: monitor result feeds back to adapt the plan, retry, or escalate.
- **Stop conditions**: goal met, budget (iterations, time, cost) exhausted, or escalation.
- **Judge**: whatever decides "goal met": deterministic checks (tests, schemas, thresholds) or an LLM. Deterministic is more trustworthy; an LLM judge is a fallback for fuzzy criteria.

> **Note (source conflict):** the chapter's "Pattern Overview" section actually discusses planning (trip analogy, generating steps) rather than goals and monitoring; it repeats Chapter 6 material. The goal/monitor content is in the use cases, the code example and the "At a Glance" section, which this document uses. See [06 Planning](06-planning.md).

## How it works
![Agent with an explicit list of goals (Goal 1..5) next to prompt and output](assets/goal-setting-agent-goals.png)

The figure shows a user prompt going to the agent, which is connected to a target icon with Goal 1 to Goal 5, then returns output to the user: goals are an explicit input to the agent, not implicit in the prompt.

![Code agent loop: prompt to code, then self-review plus quality checklist, a True/False decision; False loops back to code, True goes to output](assets/goal-monitoring-code-agent-loop.jpg)

The flow in the second figure: user prompt, generate code, run "Self-Review + Quality Checklist", decision "If Good": False returns to the code step for revision, True produces the output.

```mermaid
flowchart TD
  G[Goals + success criteria] --> P[Plan / act]
  P --> M[Monitor: measure vs criteria]
  M -->|met| D[Done: deliver]
  M -->|not met, budget left| F[Feedback: what is missing]
  F --> P
  M -->|budget exhausted or blocked| E[Escalate to human / fail safely]
```

Use cases in the source: customer support ("resolve billing inquiry", confirm the change, escalate if unresolved), adaptive tutoring, project milestone tracking, trading within risk limits, autonomous vehicles, content moderation with precision/recall tracking and human escalation.

In ADK terms (per source), goals are conveyed in agent instructions, and monitoring is done through state management and tool interactions.

## Example
Distilled from the book's code agent: generate, judge against goals, refine, stop on True or max iterations. `call_llm` is a placeholder.

```python
def call_llm(prompt: str) -> str: ...

def run_code_agent(use_case: str, goals: list[str], max_iterations: int = 5) -> str:
    code, feedback = "", ""
    goal_text = "\n".join(f"- {g}" for g in goals)
    for i in range(max_iterations):                       # hard budget: avoids infinite loop
        prompt = (f"Write Python code for: {use_case}\nGoals:\n{goal_text}\n"
                  + (f"Previous code:\n{code}\nFeedback:\n{feedback}\n" if code else "")
                  + "Return only code.")
        code = call_llm(prompt)

        feedback = call_llm(f"Review this code against the goals.\nGoals:\n{goal_text}\nCode:\n{code}")
        verdict = call_llm("Given this review, are ALL goals met? Answer only True or False.\n"
                           + feedback).strip().lower()
        if verdict == "true":
            break
    return code
```

Stronger monitor: replace or combine the LLM verdict with something objective, for example run the tests.

```python
import subprocess, tempfile, pathlib

def tests_pass(code: str, test_code: str) -> bool:
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d)
        (p / "solution.py").write_text(code)
        (p / "test_solution.py").write_text(test_code)
        r = subprocess.run(["python", "-m", "pytest", "-q"], cwd=d,
                           capture_output=True, timeout=60)
        return r.returncode == 0
```

Executing model-generated code must happen in a sandbox (container, no secrets, no network) [added background].

The book's own caveats about its example: it is illustrative, not production-ready. An LLM may misunderstand a goal and wrongly judge success, may hallucinate, and when the same LLM writes and judges the code it struggles to notice it is on the wrong path. The loop can in principle run forever without a cap. A more robust design separates roles in a multi-agent set-up (programmer, code reviewer with a distinct reviewer prompt, documenter, test writer, prompt refiner), see [07](07-multi-agent-collaboration.md).

## Pitfalls and misconceptions
- **Vague goals.** "Make it good" cannot be monitored. Write criteria that can be checked.
- **Self-grading.** The same model judging its own output is biased; use tests, rules or a separate reviewer.
- **No budget.** Always cap iterations, time and spend; define what happens at the cap.
- **Goodhart effects.** Agents optimise the metric, not the intent; combine metrics and sample outputs by hand [added background].
- **Monitoring is not logging.** Monitoring here is a decision input to the agent's loop; operational observability and evaluation of the whole system are covered in [19 Evaluation and monitoring](../05-Agentic-AI-Design-Patterns/19-evaluation-and-monitoring.md).
- **Silent failure.** If the goal cannot be met, escalate ([13 Human-in-the-loop](../05-Agentic-AI-Design-Patterns/13-human-in-the-loop.md)) rather than returning a plausible but unverified answer.
- **Goal drift in long runs.** Re-state the goal in context at each step [added background].

## Interview questions
1. **What does this pattern add on top of planning?** Explicit success criteria plus a monitor that measures progress and triggers adaptation or escalation.
2. **What makes a goal monitorable?** SMART: measurable metric, a threshold, a deadline or budget.
3. **Why not let the LLM that wrote the output judge it?** It tends to agree with itself and can misread the goal; use independent checks (tests, separate reviewer, rules).
4. **How do you prevent an endless loop?** Max iterations, time and cost budgets, no-progress detection, and an escalation path.
5. **How do reflection and goal monitoring relate?** Goals provide the benchmark, monitoring detects deviation, reflection (Chapter 4) is the corrective step.

## Recap
- Give agents explicit, measurable (SMART) goals.
- Monitor actions, state and tool outputs against success criteria.
- Feed results back: continue, re-plan, or escalate.
- Prefer deterministic checks; separate the judge from the producer.
- Bound every loop with budgets.
- Related: [04 Reflection](04-reflection.md), [06 Planning](06-planning.md), [08 Memory](08-memory-management.md) (progress state), [09 Learning](09-learning-and-adaptation.md), [12 Exception handling](../05-Agentic-AI-Design-Patterns/12-exception-handling-and-recovery.md), [13 Human-in-the-loop](../05-Agentic-AI-Design-Patterns/13-human-in-the-loop.md), [19 Evaluation and monitoring](../05-Agentic-AI-Design-Patterns/19-evaluation-and-monitoring.md), [20 Prioritization](../05-Agentic-AI-Design-Patterns/20-prioritization.md).

## Sources
- AIDesign/Chapter 11_ Goal Setting and Monitoring.docx (sections "Practical Applications", "Hands-On Code Example", "Caveats and Considerations", "At a Glance", "Key takeaways")
