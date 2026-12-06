# Review: AID1

- Agent key: AID1
- Sources: AIDesign Chapters 1-11 (text converted from .docx) plus the book overview
- Date: 2026-11-04
- Output module: `05-Agentic-AI-Design-Patterns/` (docs 01-11, about 11.5k words total)

## Source table

| Source file | Type | Size | Coverage (Full/Key sections/Headings only) | Disposition | Notes |
|---|---|---|---|---|---|
| Chapter 1_ Prompt Chaining.docx(.txt) | docx text | 26.9 KB | Full | Consolidated into 01-prompt-chaining.md | Context-engineering section merged in. LCEL pipe `\|` appears as `/` in the conversion; corrected. |
| Chapter 2_ Routing.docx(.txt) | docx text | 26.0 KB | Full | Consolidated into 02-routing.md | Same `/` artefact; ADK fallback handler is unused in the source. |
| Chapter 3_ Parallelization.docx(.txt) | docx text | 25.5 KB | Full | Consolidated into 03-parallelization.md | asyncio vs parallelism note kept. |
| Chapter 4_ Reflection.docx(.txt) | docx text | 23.4 KB | Full | Consolidated into 04-reflection.md | |
| Chapter 5_ Tool Use.docx(.txt) | docx text | 37.3 KB | Full | Consolidated into 05-tool-use.md | ADK snippet uses `ADKAgent` without import; model ids are point-in-time. |
| Chapter 6_ Planning.docx(.txt) | docx text | 21.3 KB | Full | Consolidated into 06-planning.md | OpenAI Deep Research model ids kept "per source". |
| Chapter 7_ Multi-Agent Collaboration.docx(.txt) | docx text | 31.0 KB | Full | Consolidated into 07-multi-agent-collaboration.md | |
| Chapter 8_ Memory Management.docx(.txt) | docx text | 38.6 KB | Full | Consolidated into 08-memory-management.md | LangChain ConversationBufferMemory/LLMChain are legacy; flagged. |
| Chapter 9_ Learning and Adaptation.docx(.txt) | docx text | 22.7 KB | Full | Consolidated into 09-learning-and-adaptation.md | AlphaEvolve numbers are per source, unverified. |
| Chapter 10_ Model Context Protocol (MCP).docx(.txt) | docx text | 30.2 KB | Full | Consolidated into 10-model-context-protocol-mcp.md | SSE transport note added. |
| Chapter 11_ Goal Setting and Monitoring.docx(.txt) | docx text | 20.2 KB | Full | Consolidated into 11-goal-setting-and-monitoring.md | Overview section is actually planning text. |
| Agentic Design Patterns.docx(.txt) | docx text | 3.4 KB | Full | Reference only (cross-linked) | Table of contents; used for chapter placement. Chapter 17 (Reasoning Techniques) is listed in it but is not in anyone's brief. |

The original .docx files were not opened; the text conversions looked sound apart from the pipe artefact.

## Image table

| Image | What it shows (1 line) | Used in doc | Action (copied/skipped - reason) |
|---|---|---|---|
| Ch1 image1.png | Prompt chaining pipeline, prompt n to agent n | 01 | copied: prompt-chaining-pipeline.png |
| Ch1 image2.png | Venn of context engineering (RAG, prompt eng., state, memory, structured output) | 01 | copied: context-engineering-venn.png |
| Ch2 image1.jpg | LLM router fanning out to agents | 02 | copied: routing-llm-router.jpg |
| Ch3 image1.png | ParallelAgent with 3 sub-agents | 03 | copied: parallel-agent-fanout.png |
| Ch3 image2.jpg | Prompt fanning out to agents (generic) | none | skipped - near duplicate of image1 |
| Ch4 image1.png | Producer and critique agents with reflection arrow | 04 | copied: reflection-producer-critic.png |
| Ch4 image2.png | Self-reflection loop | 04 | copied: reflection-self-loop.png |
| Ch5 image1.jpg | Agent with multi-step tool calling and tool catalogue | 05 | copied: tool-use-proxy-tools-catalog.jpg |
| Ch5 image2.jpg | Agent-to-Tools loop | 05 | copied: tool-use-agent-tool-loop.jpg |
| Ch6 image1.png | Gemini Deep Research plan screenshot | 06 | copied: deep-research-plan-screenshot.png |
| Ch6 image2.jpg | Agent with plan store | 06 | copied: planning-agent-plan-store.jpg |
| Ch6 image3.png | Deep Research report screenshot with market figures | none | skipped - example output, third-party figures |
| Ch6 image4.png | Deep Research output screenshot | none | skipped - not viewed; same kind as image3 |
| Ch7 image1.png | Supervisor team with specialists and sub-agents | 07 | copied: multi-agent-supervisor-team.png |
| Ch7 image2.png | Six multi-agent topologies | 07 | copied: multi-agent-topologies.png |
| Ch7 image3.jpg | Generic Agent 1..n overview | none | skipped - adds nothing over the text |
| Ch8 image1.png | Agent with two-way Memory link | 08 | copied: memory-agent-store-loop.png |
| Ch9 image1.png | Agent with Learning 1..n store | 09 | copied: learning-agent-learnings-store.png |
| Ch9 image2.png | OpenEvolve architecture | 09 | copied: openevolve-architecture.png |
| Ch9 image3.png | SICA meta-improvement iterations | 09 | copied: sica-self-improvement-iterations.png |
| Ch9 image4.png | SICA utility chart across iterations | 09 | copied: sica-utility-over-iterations.png |
| Ch10 image1.png | MCP client, server and backing services | 10 | copied: mcp-client-server-architecture.png |
| Ch11 image1.png | Agent with Goal 1..5 | 11 | copied: goal-setting-agent-goals.png |
| Ch11 image2.jpg | Code agent loop with self-review checklist and True/False | 11 | copied: goal-monitoring-code-agent-loop.jpg |

## Duplicates
- No exact-duplicate files (sizes all distinct; no hashes computed). Content overlap: Chapter 11 overview repeats Chapter 6 planning; Chapters 3, 4 and 7 each show ADK Sequential/Parallel agents.

## Conflicts between source and standard practice
- `|` rendered as `/` in LCEL code (Ch 1-3).
- Ch 5 ADK snippet uses `ADKAgent` without import; Ch 7 `TaskExecutor` yields string content.
- Ch 8: legacy LangChain memory classes; ADK session calls sync in book vs async in newer versions.
- Ch 9: PPO described as continuous-action only.
- Ch 10: SSE transport superseded by Streamable HTTP in the MCP spec.
- Ch 11: overview section is about planning.

## Open questions
- Chapter 17 (Reasoning Techniques) is not assigned to AID1 or AID2; no doc covers it.
- Model ids and framework API names (Gemini, ADK, CrewAI, OpenAI Deep Research) should be re-verified against current docs before use.
- Cross-links to chapters 12-21 assume the AID2 filenames given in the brief.
