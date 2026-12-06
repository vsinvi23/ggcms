# 04. Reflection

## Why it matters
First-pass LLM output is often wrong, incomplete or off-spec, and a pipeline has no way to notice. Reflection adds a feedback loop: produce, critique, refine, repeat until good enough. It trades latency and cost for quality.

## Core ideas
- **Reflection**: the agent (or another agent) evaluates an output against criteria and uses the critique to improve it.
- **Loop stages**: execute, evaluate/critique, refine, iterate (with a stop condition).
- **Self-reflection**: the same agent critiques itself.
- **Producer-Critic (Generator-Critic, Producer-Reviewer)**: two roles, via two agents or two LLM calls with different system prompts. The critic has a distinct persona ("senior engineer", "fact-checker") and fixed criteria. Separation reduces the bias of an author reviewing their own work.
- **Stop condition**: a sentinel from the critic (for example `CODE_IS_PERFECT`) or a maximum number of iterations. Always have both.
- Reflection works better with memory of earlier critiques ([08 Memory](08-memory-management.md)) and a clear goal to judge against ([11 Goal setting](11-goal-setting-and-monitoring.md)): the goal is the benchmark, monitoring measures progress, reflection is the corrective step.

## How it works
Self-reflection:

![Self-reflection diagram: prompt to one agent, with a loop from the agent back to itself labelled Reflection, and output to user](assets/reflection-self-loop.png)

The agent receives the prompt, feeds its own result back into itself (arrow labelled Reflection), and only then returns output to the user.

Producer and critic:

![Producer-critic diagram: prompt to Producer agent, Producer to Critique agent, critique returns to Producer as Reflection, output goes to user](assets/reflection-producer-critic.png)

The Producer generates; the Critique agent evaluates; the critique flows back to the Producer; the final output goes to the user.

```mermaid
flowchart TD
  T[Task] --> P[Producer: draft]
  P --> C{Critic}
  C -->|OK or max iterations| O[Final output]
  C -->|issues| F[Feedback list]
  F --> P
```

External signals make critique stronger than model-only opinion [added background]: unit test results, linters, schema validation, retrieval of source passages.

## Example
Loop with a sentinel and iteration cap, in the style of the book's factorial example (placeholders for the LLM client):

```python
def call_llm(messages: list[dict]) -> str: ...

TASK = "Write Python `calculate_factorial(n)` with docstring; 0! = 1; ValueError if n < 0."
CRITIC = ("You are a senior Python engineer doing a code review against the task. "
          "If perfect reply exactly CODE_IS_PERFECT, else a bulleted list of issues.")

def reflect(task: str, max_iter: int = 3) -> str:
    history = [{"role": "user", "content": task}]
    code = ""
    for i in range(max_iter):
        if i > 0:
            history.append({"role": "user",
                            "content": "Refine the code using the critique above."})
        code = call_llm(history)
        history.append({"role": "assistant", "content": code})

        critique = call_llm([
            {"role": "system", "content": CRITIC},
            {"role": "user", "content": f"Task:\n{task}\n\nCode:\n{code}"},
        ])
        if "CODE_IS_PERFECT" in critique:
            break
        history.append({"role": "user", "content": f"Critique:\n{critique}"})
    return code
```

The ADK variant is a `SequentialAgent([generator, reviewer])`: the generator saves to `draft_text`, the reviewer reads it and writes `{"status": "ACCURATE"|"INACCURATE", "reasoning": ...}` to `review_output`. This is a single critique pass; the source notes a `LoopAgent` can iterate it.

## Pitfalls and misconceptions
- **Cost and latency.** Each iteration is at least two more LLM calls; unsuitable for time-sensitive paths.
- **Growing context.** Appending every draft and critique inflates the history; summarise or keep only the latest draft and critique. The source flags this as memory-intensive and a risk for context limits and API throttling.
- **No stop rule.** Without a cap and a sentinel the loop can run forever or oscillate.
- **Same-model blind spots.** A critic that is the same model with the same assumptions may agree with errors. Use different prompts, a stronger model, or objective checks (tests) [added background].
- **Vague critiques.** "Improve it" gives no signal; give criteria and ask for specific, actionable issues.
- **Self-reflection is not guaranteed to fix facts.** The critic can hallucinate too; ground it in sources.

## Interview questions
1. **What is the Reflection pattern?** A generate-evaluate-refine feedback loop that lets an agent correct its own output.
2. **Why separate producer and critic?** Fresh perspective, specialised criteria and structured feedback; reduces self-review bias.
3. **How do you bound the loop?** Iteration cap plus a critic-approved sentinel or score threshold.
4. **What are the trade-offs?** Better quality versus higher cost, latency, context growth.
5. **How does reflection relate to goal monitoring and memory?** Goals give the criteria, monitoring detects deviation, memory carries prior critiques across iterations.

## Recap
- Reflection = loop of produce, critique, refine.
- Producer-critic with different prompts is the robust form.
- Always cap iterations and define "good enough".
- Strongest when critique uses objective signals (tests, schemas, sources).
- Costs extra calls and context.
- Related: [01 Chaining](01-prompt-chaining.md), [06 Planning](06-planning.md) (critique plans), [07 Multi-agent](07-multi-agent-collaboration.md) (critic as a second agent), [09 Learning](09-learning-and-adaptation.md), [11 Goal setting](11-goal-setting-and-monitoring.md), [12 Exception handling](../05-Agentic-AI-Design-Patterns/12-exception-handling-and-recovery.md), [19 Evaluation](../05-Agentic-AI-Design-Patterns/19-evaluation-and-monitoring.md).

## Sources
- AIDesign/Chapter 4_ Reflection.docx (sections "Reflection Pattern Overview", "Practical Applications", "Hands-On Code Example (LangChain)", "(ADK)", "At Glance", "Key Takeaways")
