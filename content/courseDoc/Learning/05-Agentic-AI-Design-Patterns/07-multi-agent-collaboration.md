# 07. Multi-agent collaboration

## Why it matters
One agent with one prompt and many tools becomes overloaded when a task spans several domains or phases: its context fills up, its tool list grows, and quality drops. Splitting the work among specialised agents gives each a narrow role, its own tools and context, and lets you run, test and replace them independently.

## Core ideas
- **Multi-agent system**: several agents (each with a role, goal, tools and knowledge) cooperating toward a shared goal.
- **Role / specialisation**: researcher, writer, editor, tester, and so on.
- **Communication channel**: how agents exchange work: shared session state, messages, or direct calls. The source says a standard protocol and shared ontology are needed (see [15 A2A](../05-Agentic-AI-Design-Patterns/15-inter-agent-communication-a2a.md)).
- **Collaboration forms** (per source): sequential handoff, parallel processing, debate and consensus, hierarchical (manager delegates to workers), expert teams, critic-reviewer.
- **Topologies** (per source figure): single agent, network, supervisor, supervisor-as-tool, hierarchical, custom.
- **Agent as a tool**: a parent agent calls another agent like a function and gets its result back, keeping control (ADK `AgentTool`), versus delegating control to a sub-agent.

## How it works
![Multi-agent team: user talks to a Supervisor, which delegates to specialists; one specialist has its own sub-agents](assets/multi-agent-supervisor-team.png)

The figure shows a user interacting with a Supervisor inside a "Multi-Agent Team"; the supervisor delegates to three specialists, and one specialist delegates further to two sub-agents.

![Six topologies: single agent with tools, network, supervisor, supervisor as tools, hierarchical, custom](assets/multi-agent-topologies.png)

The grid shows six layouts: Single Agent (LLM with tools); Network (every agent talks to every other); Supervisor (one hub coordinating subordinates); Supervisor as Tools (the LLM calls agents like tools); Hierarchical (tree of supervisors); Custom (arbitrary mix).

| Topology | Strength | Weakness (per source) |
|---|---|---|
| Single agent | Simple | Limited scope and resources |
| Network (peer to peer) | Resilient, no hub | Communication overhead, hard to keep decisions coherent |
| Supervisor | Clear authority, easy control | Single point of failure, bottleneck |
| Supervisor as tool | Leverages specialist without rigid control | Needs clear tool contracts [added background] |
| Hierarchical | Scales to complex problems, layered responsibility | More layers, more latency [added background] |
| Custom | Tailored to the problem | Needs deep design effort |

```mermaid
flowchart TD
  U[User goal] --> S[Supervisor]
  S -->|sub-task 1| R[Research agent]
  S -->|sub-task 2| A[Analysis agent]
  R --> S
  A --> S
  S --> W[Writer agent]
  W --> C[Critic agent]
  C -->|revise| W
  C -->|approved| O[Final output]
```

Design steps: decompose the goal; define each agent's role, instructions, tools and output format; choose a topology and a hand-off mechanism (state keys or messages); add termination conditions and a final synthesiser; add a critic if quality or safety matters.

## Example
Framework-free supervisor with sequential hand-off and a critic loop. `call_llm(system, user)` is a placeholder.

```python
def call_llm(system: str, user: str) -> str: ...

AGENTS = {
    "researcher": "You are a research analyst. List 3 key AI trends with facts.",
    "writer":     "You are a technical writer. Write a 500-word blog post from the notes.",
    "critic":     "You are an editor. Reply APPROVED or a list of required fixes.",
}

def run_agent(name: str, task: str) -> str:
    return call_llm(AGENTS[name], task)

def blog_team(topic: str, max_rounds: int = 2) -> str:
    notes = run_agent("researcher", f"Topic: {topic}")
    post = run_agent("writer", f"Notes:\n{notes}")
    for _ in range(max_rounds):
        review = run_agent("critic", post)
        if review.strip().startswith("APPROVED"):
            break
        post = run_agent("writer", f"Notes:\n{notes}\nDraft:\n{post}\nFixes:\n{review}")
    return post
```

The book's CrewAI example is the same shape: two `Agent`s (Senior Research Analyst, Technical Content Writer), two `Task`s where the writing task has `context=[research_task]`, assembled in `Crew(..., process=Process.sequential)` and started with `kickoff()`.

Google ADK building blocks shown in the book:
- Hierarchy: a coordinator `LlmAgent(sub_agents=[greeter, task_doer])`; ADK sets `parent_agent`. A custom agent extends `BaseAgent` and implements `_run_async_impl`.
- `SequentialAgent(sub_agents=[step1, step2])` with `output_key` writing to session state that the next agent reads.
- `ParallelAgent(sub_agents=[weather_fetcher, news_fetcher])`, each with its own `output_key`.
- `LoopAgent(sub_agents=[process_step, ConditionChecker()], max_iterations=10)`; the checker yields an event with `EventActions(escalate=True)` to stop the loop.
- Agent as tool: `AgentTool(agent=image_generator_agent, description=...)` placed in the parent's `tools`.

> **Note (source conflict):** the book's custom `TaskExecutor` yields `Event(author=..., content="Task finished successfully.")` with a plain string. In ADK, event content is normally a `types.Content` object; treat the snippet as illustrative.

## Figure

![A prompt going to a group of Agent 1 to Agent n that returns one output](assets/multi-agent-group-overview.jpg)

The diagram shows a prompt entering a boxed group of agents (1, 2, i, n) with a single Output returned to the user. A footnote says agents can have connections to multiple agents. Learning point: from the user's side a multi-agent system looks like one agent; the collaboration topology inside the box (supervisor, network, hierarchy and so on, see the topologies figure above) is a design choice.

## Pitfalls and misconceptions
- **"More agents is better."** Each agent adds LLM calls, latency, cost and failure modes. Start with one agent; split only when roles or tools truly diverge [added background].
- **Unclear boundaries.** Overlapping roles cause duplicated or contradictory work.
- **Supervisor bottleneck / single point of failure** in supervisor and hierarchical designs.
- **No termination rule.** Debate and critic loops need a round cap and an approval signal.
- **Shared-state collisions.** Parallel agents must write distinct keys.
- **Lost context between agents.** Pass explicit, structured hand-offs, not just "the previous message".
- **Emergent behaviour is hard to debug.** Log every inter-agent message; evaluate the team, not just single agents ([19](../05-Agentic-AI-Design-Patterns/19-evaluation-and-monitoring.md)).
- Agents that talk to each other can be manipulated through each other's output; apply guardrails at agent boundaries ([18](../05-Agentic-AI-Design-Patterns/18-guardrails-safety-patterns.md)).

## Interview questions
1. **When should you use multiple agents instead of one?** When the task needs distinct expertise or tool sets, distinct phases, parallel work, or independent verification, and a single agent's context or tool list is overloaded.
2. **Compare supervisor and network topologies.** Supervisor: central control, simple, but bottleneck/single point of failure. Network: decentralised and resilient, but coordination is hard.
3. **What is "agent as a tool"?** A parent agent invokes another agent like a function and keeps control of the flow; the sub-agent returns a result rather than taking over.
4. **How does multi-agent differ from parallelization or chaining?** Those are control flows; multi-agent is about specialised autonomous roles that may use any of those flows plus negotiation or review.
5. **How do ADK agents share data?** Through session state keys (`output_key` and instructions that read `state[...]`).

## Recap
- Specialised agents with clear roles beat one overloaded agent on complex tasks.
- Choose a topology: network, supervisor, supervisor-as-tool, hierarchical, or custom.
- Forms of collaboration: handoff, parallel, debate, hierarchy, expert team, critic-reviewer.
- Always define communication, termination and ownership of the final answer.
- Costs: more calls, harder debugging, emergent behaviour.
- Related: [03 Parallelization](03-parallelization.md), [04 Reflection](04-reflection.md) (critic-reviewer), [05 Tool use](05-tool-use.md), [06 Planning](06-planning.md), [08 Memory](08-memory-management.md) (shared memory), [15 A2A](../05-Agentic-AI-Design-Patterns/15-inter-agent-communication-a2a.md), [13 Human-in-the-loop](../05-Agentic-AI-Design-Patterns/13-human-in-the-loop.md).

## Sources
- AIDesign/Chapter 7_ Multi-Agent Collaboration.docx (sections "Pattern Overview", "Practical Applications", "Exploring Interrelationships and Communication Structures", "Hands-On code (Crew AI)", "Hands-on Code (Google ADK)", "At a Glance")
- Image 3 (generic "Agent 1..n" overview figure) not used; it adds nothing beyond the text.
