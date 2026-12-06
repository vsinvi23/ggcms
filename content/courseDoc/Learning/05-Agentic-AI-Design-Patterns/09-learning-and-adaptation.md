# 09. Learning and adaptation

## Why it matters
Agents deployed in changing environments meet situations the designer never anticipated. Learning and adaptation are the mechanisms by which an agent changes its behaviour, knowledge or even its own code based on experience, so it improves without constant manual re-engineering. For LLM agents "learning" ranges from cheap (retrieve past examples into the prompt) to expensive (fine-tuning) to exotic (self-modifying code).

## Core ideas
- **Learning**: updating knowledge or behaviour from experience or data. **Adaptation**: the visible change in behaviour that results.
- Learning modes listed in the source:
  - **Reinforcement learning (RL)**: act, receive reward or penalty, learn a policy.
  - **Supervised**: learn input-to-output mappings from labelled examples.
  - **Unsupervised**: find structure in unlabelled data.
  - **Few-shot / zero-shot** with LLMs: adapt via examples or instructions in the prompt, no weight updates.
  - **Online learning**: update continuously from a data stream.
  - **Memory-based learning**: recall similar past experiences to guide current action ([08 Memory](08-memory-management.md)).
- **PPO (Proximal Policy Optimization)**: an RL algorithm that improves a policy in small, stable steps using a clipped objective that keeps the new policy close to the old one (a trust-region-like safety brake).
- **DPO (Direct Preference Optimization)**: aligns an LLM to human preference data directly, skipping the separate reward model that the PPO-based RLHF pipeline needs. It raises the probability of preferred responses relative to dispreferred ones.
- **Self-improvement**: the agent modifies its own code or prompts based on measured performance (SICA).
- **Evolutionary coding agents**: LLMs propose program variants, automated evaluators score them, the best are kept and mutated (AlphaEvolve, OpenEvolve).

> **Note (source conflict):** the source describes PPO as used "in environments with a continuous range of actions". PPO supports both continuous and discrete action spaces; continuous control is just a common use. [added background]

## How it works
Generic loop: act, observe outcome, evaluate, store or update, act better next time.

![Learning pattern: prompt to agent; agent exchanges with a list of learnings (Learning 1 to n); output to user](assets/learning-agent-learnings-store.png)

The figure shows the user's prompt reaching the agent, which reads from and writes to an accumulating list of "Learning 1..n" and returns output to the user.

```mermaid
flowchart LR
  A[Act] --> O[Observe outcome]
  O --> E[Evaluate vs goal or benchmark]
  E --> U[Update: prompt / memory / weights / code]
  U --> A
```

Where the update can land [added background], from cheapest to costliest: the agent's memory or example store; its prompt/instructions (procedural memory, via reflection); fine-tuning model weights (supervised, DPO, RL); its own source code.

### Case study: SICA (Self-Improving Coding Agent)
Authors per source: Robeyns, Aitchison, Szummer. The agent is both modifier and modified.

![SICA: Agent 0 (base code, benchmarks) meta-improves into Agent 1, Agent 2, and so on, each tested on benchmarks; the best of the archive seeds the next step](assets/sica-self-improvement-iterations.png)

The figure shows Agent 0 with base code and Bench 1-3, then "Meta-Improvement" arrows producing Agent 1 and Agent 2, each re-benchmarked; the selection bar at the bottom shows the best agent so far feeding the next round.

Cycle per source: review the archive of past versions and benchmark results; pick the best by a weighted score of success, time and compute cost; analyse for improvements; edit its own code; benchmark the result; add it to the archive; repeat.

![Line chart of SICA utility over 15 iterations with annotations for Smart Edit tool, code context summarisation, file edit verification, AST symbol locator, hybrid symbol locator](assets/sica-utility-over-iterations.png)

The chart plots utility (about 0.55 to 0.67) against iteration; the best-so-far line steps up at labelled self-made tool additions such as the Smart Edit tool, the AST Symbol Locator and the Hybrid Symbol Locator.

Notable details (per source): tools the agent invented included smart/diff-enhanced editors and AST-based symbol locators; sub-agents (coding, problem-solving, reasoning) are invoked like tools to decompose work and manage context length; an asynchronous LLM **overseer** watches for loops and stagnation and can cancel the run; the agent runs inside Docker for isolation; the context is structured as system prompt, core prompt (problem, open files, directory map) and assistant messages. Known limitation: getting the LLM to propose genuinely novel, feasible modifications each iteration.

### AlphaEvolve and OpenEvolve
AlphaEvolve (Google; per source) combines Gemini Flash (broad idea generation) and Gemini Pro (deeper refinement) with automated evaluation and an evolutionary loop. The source reports a 0.7% reduction in global compute use from data-centre scheduling, a 23% speedup of a core Gemini kernel, a 4x4 complex matrix multiplication method with 48 scalar multiplications, and rediscovery of state-of-the-art on over 50 open problems in 75% of cases with improvements in 20% (all "per source", not independently verified).

![OpenEvolve architecture: controller orchestrating program database, prompt sampler, LLM ensemble and evaluator pool in an evolutionary loop](assets/openevolve-architecture.png)

The diagram shows a central Controller connected to four parts: Program Database (stores programs and metrics), Prompt Sampler (builds context-rich prompts from past programs), LLM Ensemble (generates code modifications) and Evaluator Pool (tests programs, returns metrics), forming an asynchronous evolutionary loop.

## Example
A practical, low-risk form for LLM agents: learn from feedback by storing lessons and retrieving them as few-shot guidance. `call_llm`, `embed` and the store are placeholders.

```python
lessons: list[dict] = []   # {"task": str, "lesson": str, "vec": [...]}

def learn(task: str, outcome_ok: bool, feedback: str):
    if outcome_ok:
        return
    lesson = call_llm(f"Task: {task}\nFeedback: {feedback}\n"
                      "State one reusable rule to avoid this failure.")
    lessons.append({"task": task, "lesson": lesson, "vec": embed(task)})

def act(task: str) -> str:
    q = embed(task)
    top = sorted(lessons, key=lambda l: -cosine(q, l["vec"]))[:3]
    guidance = "\n".join(f"- {l['lesson']}" for l in top)
    return call_llm(f"Lessons from past mistakes:\n{guidance}\n\nTask: {task}")
```

Evolutionary loop in miniature (what AlphaEvolve/OpenEvolve generalise):

```python
def evolve(seed_program: str, evaluate, mutate_with_llm, iters: int = 50):
    pool = [(evaluate(seed_program), seed_program)]
    for _ in range(iters):
        _, parent = max(pool)                       # or sample by score
        child = mutate_with_llm(parent)             # LLM proposes a code change
        pool.append((evaluate(child), child))       # automated, objective scoring
    return max(pool)
```

The book's OpenEvolve snippet is the same idea at library level: `OpenEvolve(initial_program_path=..., evaluation_file=..., config_path=...)` then `await evolve.run(iterations=1000)` and print `best_program.metrics`.

## Pitfalls and misconceptions
- **Learning needs a reliable signal.** Without an objective evaluator or trusted feedback, the agent optimises noise. Evolutionary and self-improving systems depend on automated, hard-to-game benchmarks.
- **Reward hacking.** A policy can exploit flaws in a reward model (the book notes this for the PPO-with-reward-model pipeline).
- **Forgetting and drift.** Online updates can degrade earlier skills; version and test every change [added background].
- **Safety of self-modification.** A self-editing agent that can run shell commands must be sandboxed (SICA uses Docker) and supervised (overseer, kill switch).
- **Poisoned feedback.** Learning from user input or retrieved text can be manipulated [added background].
- **"Learning" does not always mean training.** Most production LLM agents adapt via memory, prompts and retrieval, not weight updates.
- **Multi-agent learning** needs training data that captures each agent's inputs and outputs across the whole trajectory (per the source conclusion).

## Interview questions
1. **How can an LLM agent learn without retraining?** Few-shot examples, retrieving past successes and failures, updating its instructions via reflection, storing user profile facts.
2. **PPO vs DPO?** PPO-based RLHF trains a reward model then optimises the LLM against it with clipped policy updates; DPO optimises directly on preference pairs, with no reward model, so it is simpler and avoids reward-model exploitation.
3. **What is the core loop of SICA?** Select best past version from an archive, self-modify, benchmark, archive; with an overseer for safety and progress.
4. **What do AlphaEvolve and OpenEvolve add?** LLM-proposed code mutations plus automated evaluators in an evolutionary search.
5. **What guardrails are needed for self-improving agents?** Sandboxing, an independent overseer, objective evaluation, rollback and audit logs.

## Recap
- Learning changes behaviour from experience; adaptation is the visible effect.
- Modes: RL, supervised, unsupervised, few/zero-shot, online, memory-based.
- PPO = stable RL updates via clipping; DPO = direct preference alignment without a reward model.
- Self-improvement (SICA) and evolutionary search (AlphaEvolve, OpenEvolve) need objective evaluation and strong isolation.
- Cheapest practical route: memory and prompt updates, not weights.
- Related: [04 Reflection](04-reflection.md), [08 Memory](08-memory-management.md), [11 Goal setting and monitoring](11-goal-setting-and-monitoring.md), [19 Evaluation and monitoring](../05-Agentic-AI-Design-Patterns/19-evaluation-and-monitoring.md), [21 Exploration and discovery](../05-Agentic-AI-Design-Patterns/21-exploration-and-discovery.md), [18 Guardrails](../05-Agentic-AI-Design-Patterns/18-guardrails-safety-patterns.md).

## Sources
- AIDesign/Chapter 9_ Learning and Adaptation.docx (sections "The big picture", "Practical Applications", "Case Study: SICA", "AlphaEvolve and OpenEvolve", "At a Glance")
