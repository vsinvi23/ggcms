# Index fragment: AID1 (Agentic Design Patterns, chapters 1-11)

Docs in recommended reading order:

1. [01-prompt-chaining.md](05-Agentic-AI-Design-Patterns/01-prompt-chaining.md) - split a task into sequential LLM steps with structured hand-offs and gates; includes context engineering.
2. [02-routing.md](05-Agentic-AI-Design-Patterns/02-routing.md) - classify input and dispatch to the right chain, tool or agent (LLM, embedding, rule, classifier routers).
3. [03-parallelization.md](05-Agentic-AI-Design-Patterns/03-parallelization.md) - run independent sub-tasks concurrently, then merge; asyncio vs true parallelism.
4. [04-reflection.md](05-Agentic-AI-Design-Patterns/04-reflection.md) - generate, critique, refine loops; producer-critic split and stop conditions.
5. [05-tool-use.md](05-Agentic-AI-Design-Patterns/05-tool-use.md) - function calling: the model proposes, your code executes; loop, validation, safety.
6. [06-planning.md](05-Agentic-AI-Design-Patterns/06-planning.md) - plan-then-execute with re-planning; deep research agents.
7. [07-multi-agent-collaboration.md](05-Agentic-AI-Design-Patterns/07-multi-agent-collaboration.md) - specialised agents, topologies, agent-as-tool, ADK composition agents.
8. [08-memory-management.md](05-Agentic-AI-Design-Patterns/08-memory-management.md) - short-term vs long-term memory, ADK Session/State/Memory, LangGraph store.
9. [09-learning-and-adaptation.md](05-Agentic-AI-Design-Patterns/09-learning-and-adaptation.md) - RL, PPO, DPO, SICA self-improvement, AlphaEvolve and OpenEvolve.
10. [10-model-context-protocol-mcp.md](05-Agentic-AI-Design-Patterns/10-model-context-protocol-mcp.md) - MCP client-server standard for tools, resources and prompts vs function calling.
11. [11-goal-setting-and-monitoring.md](05-Agentic-AI-Design-Patterns/11-goal-setting-and-monitoring.md) - SMART goals, monitors, feedback loops and stop conditions.

## Suggested study path
- Start with 01-04, the control-flow primitives (chain, branch, fan-out, loop); be able to sketch each.
- Then 05 and 10 together: function calling first, then why MCP standardises it.
- Read 06 and 11 as a pair (decide the steps, then check success), with 04 as the corrective loop.
- Read 07 and 08 next: how agents split work and share state or memory.
- Finish with 09 for how agents improve over time, then move on to chapters 12-21 (error handling, human-in-the-loop, RAG, A2A, guardrails, evaluation).
- Interview drill: for each pattern state the problem, one trade-off and one failure mode.
