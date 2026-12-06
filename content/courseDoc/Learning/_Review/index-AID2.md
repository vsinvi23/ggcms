# Index fragment: AID2 (Agentic AI Design Patterns, chapters 12-21 and appendices)

## Concept docs in reading order
1. [12-exception-handling-and-recovery.md](12-exception-handling-and-recovery.md): detect, handle, recover; retries, fallbacks, rollback, escalation.
2. [13-human-in-the-loop.md](13-human-in-the-loop.md): approval gates, escalation policy, in-the-loop vs on-the-loop.
3. [14-knowledge-retrieval-rag.md](14-knowledge-retrieval-rag.md): chunking, embeddings, hybrid search, GraphRAG, Agentic RAG.
4. [15-inter-agent-communication-a2a.md](15-inter-agent-communication-a2a.md): Agent Cards, tasks, interaction modes, A2A vs MCP.
5. [16-resource-aware-optimization.md](16-resource-aware-optimization.md): model routing, cascades, fallback chains, budgets.
6. [18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md): layered controls, tool guards, failure modes and measurable checks (no chapter 17 in the source).
7. [19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md): trajectory metrics, LLM-as-judge, ADK evals, drift, contracts.
8. [20-prioritization.md](20-prioritization.md): criteria, scheduling with dependencies, re-prioritisation.
9. [21-exploration-and-discovery.md](21-exploration-and-discovery.md): AI co-scientist, Agent Laboratory, explore vs exploit.
10. [app-a-advanced-prompting.md](app-a-advanced-prompting.md): few-shot, structured output, CoT, ReAct, context engineering.
11. [app-b-gui-agent-interactions.md](app-b-gui-agent-interactions.md): computer-use agents, real-world multimodal agents.
12. [app-c-agentic-frameworks-overview.md](app-c-agentic-frameworks-overview.md): LangChain, LangGraph, ADK, CrewAI and others; includes Appendix D (AgentSpace).
13. [app-e-agents-on-the-cli.md](app-e-agents-on-the-cli.md): Claude CLI, Gemini CLI, Aider, Copilot CLI, Terminal-Bench.
14. [app-f-agent-reasoning-engines.md](app-f-agent-reasoning-engines.md): what LLM "reasoning" is and its limits.
15. [app-g-coding-agents.md](app-g-coding-agents.md): human-led team of coding agents.

## Suggested study path
- Reliability core: 12, 13, 18, 19 (failure modes, gates, measurable checks).
- Knowledge and collaboration: 14, 15, then chapter 10 (MCP) for the contrast.
- Efficiency and control: 16, 20.
- Open-ended work: 21, then app-g for practical agent teams.
- Foundations to read first or alongside: app-a (prompting), app-f (reasoning limits).
- Tooling: app-c to choose a framework; app-e and app-b for coding and GUI agents.
