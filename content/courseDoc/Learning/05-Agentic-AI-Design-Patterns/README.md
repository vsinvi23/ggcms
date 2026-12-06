# Agentic AI Design Patterns: module guide

## Purpose and audience

Design patterns for building LLM-based agents: chaining, routing, tools, planning, memory, MCP, A2A, guardrails, evaluation, and the appendices on prompting, frameworks and coding agents. Written for an engineer designing or reviewing agent systems.

## Suggested study path

Read in this order. The link text is each document's title.

1. [01. Prompt chaining](01-prompt-chaining.md)
2. [02. Routing](02-routing.md)
3. [03. Parallelization](03-parallelization.md)
4. [04. Reflection](04-reflection.md)
5. [05. Tool use (function calling)](05-tool-use.md)
6. [06. Planning](06-planning.md)
7. [07. Multi-agent collaboration](07-multi-agent-collaboration.md)
8. [08. Memory management](08-memory-management.md)
9. [09. Learning and adaptation](09-learning-and-adaptation.md)
10. [10. Model Context Protocol (MCP)](10-model-context-protocol-mcp.md)
11. [11. Goal setting and monitoring](11-goal-setting-and-monitoring.md)
12. [Exception handling and recovery](12-exception-handling-and-recovery.md)
13. [Human-in-the-loop (HITL)](13-human-in-the-loop.md)
14. [Knowledge retrieval (RAG)](14-knowledge-retrieval-rag.md)
15. [Inter-agent communication (A2A)](15-inter-agent-communication-a2a.md)
16. [Resource-aware optimization](16-resource-aware-optimization.md)
17. [17. Reasoning techniques](17-reasoning-techniques.md)
18. [Guardrails and safety patterns](18-guardrails-safety-patterns.md)
19. [Evaluation and monitoring](19-evaluation-and-monitoring.md)
20. [Prioritization](20-prioritization.md)
21. [Exploration and discovery](21-exploration-and-discovery.md)
22. [Appendix A: Advanced prompting techniques](app-a-advanced-prompting.md)
23. [Appendix B: GUI and real-world agent interactions](app-b-gui-agent-interactions.md)
24. [Appendix C (with D): Agentic frameworks overview and AgentSpace](app-c-agentic-frameworks-overview.md)
25. [Appendix E: AI agents on the CLI](app-e-agents-on-the-cli.md)
26. [Appendix F: Under the hood, the reasoning engines of agents](app-f-agent-reasoning-engines.md)
27. [Appendix G: Coding agents](app-g-coding-agents.md)

Doc 17 (`17-reasoning-techniques.md`) is not in either index fragment by design; it is included in the path above as added background, not book content.

## Prerequisites

Module 03 (LLM basics) and some Python. Module 11 covers prompt injection and AI security in depth.

## Coverage and limits

Levels used in the review files: Full, Key sections, Headings only.

- Source: the book Agentic Design Patterns (AIDesign), converted from .docx to text. Chapters 1-16, 18-21 and Appendices A-G were read in full from the text conversion; the original .docx files were not opened.
- **There is no Chapter 17 in the source set.** The book's own text refers to it (Reasoning Techniques) but it was not provided. `17-reasoning-techniques.md` was added later as background, is not from the book, and is not listed in `_Review/index-AID1.md` or `index-AID2.md`. Treat it as supplementary and verify it.
- Appendix D (AgentSpace) is merged into `app-c-agentic-frameworks-overview.md`; there is no `app-d` file.
- Images that the first pass skipped were later viewed and embedded (`_Review/GAP-AID.md`).
- Model ids, framework API names, A2A method names and statistics are "per source" or point-in-time and should be re-verified before use.

## Source conflicts

12 flagged conflicts (6 from chapters 1-11, 6 from chapters 12-21 and appendices), listed in `_Review/AID1.md` and `_Review/AID2.md` (sections on conflicts), for example `|` rendered as `/` in LCEL code, SSE transport superseded, fail-open guardrail prompts.

## Review files

Review files are in `_Review/`:

- [AID1.md](../_Review/AID1.md)
- [AID2.md](../_Review/AID2.md)
- [GAP-AID.md](../_Review/GAP-AID.md)
- [index-AID1.md](../_Review/index-AID1.md)
- [index-AID2.md](../_Review/index-AID2.md)
- [Start here: all modules](../00-START-HERE.md)
