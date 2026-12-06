# Exploration and discovery

## Why it matters
Most agent patterns optimise within a known solution space. Some problems (research, strategy, market analysis, security testing) have no known answer to retrieve; the agent must generate hypotheses, test them and learn. This pattern covers systems built to search an open-ended space, usually as a team of specialised agents that imitate the scientific method, with humans steering.

## Core ideas
- **Exploration vs exploitation** [added background, the chapter cites it in references]: exploitation repeats what is known to work; exploration tries new options to find better ones. Too little exploration gets stuck; too much wastes budget.
- **Unknown unknowns**: things the agent was not told to look for.
- **Generate, debate, evolve**: produce candidate ideas, critique them, improve the best ones, repeat.
- **Test-time compute scaling**: spending more inference compute on iterating and reasoning to improve output quality.
- **Elo-style tournament**: candidates are compared pairwise (via simulated debates) and ranked by a rating.
- **Scientist-in-the-loop**: the human sets the goal, gives feedback and decides ([13-human-in-the-loop.md](13-human-in-the-loop.md)).

## How it works
### Google AI co-scientist (source)
![AI co-scientist overview: supervisor and specialist agents, test-time compute curve, ideas tournament](assets/ai-co-scientist-architecture.png)

The figure shows a scientist specifying a research goal; a supervisor agent coordinating Generation, Review, Ranking, Evolution, Proximity and Meta-Review agents; a plot where research-idea quality and novelty rise with test-time compute; and a "research ideas tournament" list.

| Agent | Role |
|---|---|
| Supervisor | Assigns work, manages asynchronous task execution and resource scaling |
| Generation | Initial hypotheses via literature exploration and simulated debate |
| Reflection (Review) | Peer-review style check of correctness, novelty, quality |
| Ranking | Elo tournament over hypotheses via simulated debates |
| Evolution | Refines top hypotheses: simplify, combine, try unconventional angles |
| Proximity | Builds a proximity graph to cluster similar ideas |
| Meta-review | Synthesises patterns from all reviews to improve later rounds |

```mermaid
flowchart LR
    S[Scientist: research goal] --> SV[Supervisor]
    SV --> G[Generate hypotheses]
    G --> R[Review / reflect]
    R --> K[Rank: Elo tournament]
    K --> EV[Evolve top ideas]
    EV --> R
    K --> P[Proximity clustering]
    R --> M[Meta-review feedback]
    M --> G
    K --> OUT[Top hypotheses to scientist]
    OUT --> S
```

Results reported by the source (treat as per-source, I did not verify them): internal Elo concordant with accuracy on the GPQA benchmark with 78.4% top-1 on the "diamond" set; quality increased with test-time compute over 200+ research goals; drug-repurposing candidates for acute myeloid leukemia (including KIRA6) validated in vitro; epigenetic targets for liver fibrosis validated in human hepatic organoids; the system reproduced, in two days, a mechanism (cf-PICIs and phage tails) an independent group had found over about a decade. Stated limits: open-access literature only, little access to negative results, inherited LLM hallucination. Safety: research goals and hypotheses are reviewed; 1,200 adversarial goals were used in a preliminary safety evaluation; access via a Trusted Tester Program.

### Agent Laboratory (source)
An open-source framework (MIT licence) for autonomous research that "augments rather than replaces" the researcher. Phases: literature review (for example from arXiv), experimentation (plan, data preparation, run code, analyse; uses Python and Hugging Face), report writing (LaTeX), and knowledge sharing through **AgentRxiv**, a shared repository where agents deposit and build on each other's results.

Roles: **Professor** (research agenda, delegation), **PostDoc** (literature review, plans, experiments, papers, writes and runs code), **Reviewer agents** (three reviewers with different stances: rigorous experiments, impact, novelty; each returns a scored JSON review with Accept or Reject), **ML Engineer** and **Software Engineer** agents (dialogue to produce simple data-preparation code).

## Example
A minimal explore-evaluate-refine loop with a budget and an exploration/exploitation split. `propose`, `critique` and `mutate` are placeholders for LLM calls.

```python
import random

def discover(goal, propose, critique, mutate, rounds=5, pool=8, explore_frac=0.3):
    # generate
    pop = [{"idea": propose(goal), "score": None} for _ in range(pool)]
    for r in range(rounds):
        for c in pop:                                  # review all candidates
            if c["score"] is None:
                c["score"] = critique(goal, c["idea"])   # 0..1, rubric-based
        pop.sort(key=lambda c: c["score"], reverse=True)
        keep = pop[: pool // 2]                         # exploit: keep the best
        children = [{"idea": mutate(goal, random.choice(keep)["idea"]), "score": None}
                    for _ in range(int(pool * (1 - explore_frac)) - len(keep))]
        fresh = [{"idea": propose(goal), "score": None}  # explore: brand new ideas
                 for _ in range(pool - len(keep) - len(children))]
        pop = keep + children + fresh
    return sorted(pop, key=lambda c: c["score"] or 0, reverse=True)[:3]
```

Final candidates still need real-world validation (experiments, expert review). The scoring step is the weak point: a critic LLM can be fooled or biased ([19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md)).

## Figure

![Agent with a Critique agent and a list of hypotheses HP 1 to HP n](assets/exploration-agent-critique-hypotheses.png)

The diagram shows the main agent producing a list of hypotheses (HP 1 to HP n) and passing work to a separate Critique agent that sends feedback back, with the result going to Output. Learning point: discovery systems pair a generator with a critic so that candidate hypotheses are filtered and refined; this is the reflection pattern applied to exploration (see the AI co-scientist figure above).

## Pitfalls and misconceptions
- **"Discovery" outputs are hypotheses, not facts.** LLMs hallucinate; novel claims need independent verification (the source's best results were confirmed in lab experiments, not by the model).
- **Self-evaluation loops reward plausibility, not truth.** Debate and Elo ranking depend on the judge model's quality; use external validators (code execution, experiments, data).
- **Cost.** Test-time compute and many agents are expensive; set budgets ([16-resource-aware-optimization.md](16-resource-aware-optimization.md)).
- **Missing negative results.** Models trained on published work see mostly successes.
- **Safety and dual use.** Exploration agents (including security-vulnerability discovery) can be misused; screen goals and outputs ([18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md)).
- **Role-play hierarchies are a design device,** not evidence of real expertise; the "Professor" and "PostDoc" are prompts.
- **Evidence quality.** The chapter's results are the authors' reports on specific studies; do not generalise them.

## Interview questions
1. **How does exploration differ from optimisation?** Optimisation searches a defined space for the best known option; exploration expands the space and looks for options not yet specified.
2. **Why multiple specialised agents in the co-scientist?** Separation of generation, critique, ranking and refinement allows iterative improvement and different evaluation perspectives, coordinated by a supervisor.
3. **What does test-time compute scaling mean?** Using more inference compute (more iterations, debates, samples) to improve output quality without changing the model weights.
4. **How would you validate discoveries from an agent?** External checks: experiments, code execution, expert review, held-out data, and tracking of claims to sources.
5. **Where does a human stay in the loop?** Setting goals, giving feedback on hypotheses, approving experiments, and safety review.

## Recap
- Exploration agents search open-ended spaces and generate new hypotheses.
- Typical structure: supervisor plus generate, review, rank, evolve, meta-review agents.
- Elo tournaments and critique loops rank ideas; more test-time compute improves quality (per source).
- Agent Laboratory splits research into literature, experiments, reports, with reviewer agents.
- Output is a hypothesis needing real validation; the human steers.
- Related: [04-reflection.md](04-reflection.md), [07-multi-agent-collaboration.md](07-multi-agent-collaboration.md), [14-knowledge-retrieval-rag.md](14-knowledge-retrieval-rag.md), [20-prioritization.md](20-prioritization.md).

## Sources
- AIDesign/Chapter 21_ Exploration and Discovery.docx (sections "Google Co-Scientist", "Hands-On Code Example" [Agent Laboratory], "At a Glance")
- Exploration/exploitation framing and the loop code are [added background]. The excerpts of Agent Laboratory code in the source are illustrative and were not reproduced here.
