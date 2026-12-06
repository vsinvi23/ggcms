# Review: AID2

- Agent key: AID2
- Date: 2026-11-04
- Sources: AIDesign chapters 12-16, 18-21 and Appendices A-G (.docx converted to text under c:\tmp\courseText\AIDesign\)
- Module folder: 05-Agentic-AI-Design-Patterns (shared with AID1, chapters 01-11)
- Chapter 17 note: the source set has NO chapter 17 file. Chapter 19 refers to "Chapter 17 addresses Reasoning mechanisms", so it exists in the book but was not provided. No doc 17 was written and nothing was invented. Appendix F (reasoning engines) is the nearest related material.
- Merge note: Appendix D (AgentSpace, short, "on-line only") is merged into `app-c-agentic-frameworks-overview.md`; there is no `app-d` file.
- Link assumption: links to chapters 01-11 use AID1's filenames as found on disk (`10-model-context-protocol-mcp.md`).

## Source table

| Source file | Type | Size | Coverage | Disposition | Notes |
|---|---|---|---|---|---|
| Chapter 12_ Exception Handling and Recovery.docx | docx text | 13.6 KB | Full | Consolidated into 12-exception-handling-and-recovery.md | |
| Chapter 13_ Human-in-the-Loop.docx | docx text | 18.5 KB | Full | Consolidated into 13-human-in-the-loop.md | ADK callback inserts role="system" content; flagged |
| Chapter 14_ Knowledge Retrieval (RAG).docx | docx text | 31.5 KB | Full | Consolidated into 14-knowledge-retrieval-rag.md | LangChain code uses old APIs; pipe shown as `/` |
| Chapter 15_ Inter-Agent Communication (A2A).docx | docx text | 24.2 KB | Full | Consolidated into 15-inter-agent-communication-a2a.md | Method names and card path inconsistent/outdated; flagged |
| Chapter 16_ Resource-Aware Optimization.docx | docx text | 27.1 KB | Full | Consolidated into 16-resource-aware-optimization.md | Code marked "conceptual"; dated model names |
| Chapter 17 | missing | - | - | Not provided | See header |
| Chapter 18_ Guardrails_Safety Patterns.docx | docx text | 39.7 KB | Full | Consolidated into 18-guardrails-safety-patterns.md | Fail-open prompts flagged; long CrewAI code summarised |
| Chapter 19_ Evaluation and Monitoring.docx | docx text | 34.9 KB | Full | Consolidated into 19-evaluation-and-monitoring.md | |
| Chapter 20_ Prioritization.docx | docx text | 17.9 KB | Full | Consolidated into 20-prioritization.md | Source example only labels tasks |
| Chapter 21_ Exploration and Discovery.docx | docx text | 27.0 KB | Full | Consolidated into 21-exploration-and-discovery.md | Result figures kept "per source" |
| Appendix A_ Advanced Prompting Techniques.docx | docx text | 59.5 KB | Full | Consolidated into app-a-advanced-prompting.md | Google Gems section summarised only |
| Appendix B - AI Agentic Interactions.docx | docx text | 15.7 KB | Full | Consolidated into app-b-gui-agent-interactions.md | Vendor product descriptions; dated |
| Appendix C - Quick overview of Agentic Frameworks.docx | docx text | 15.3 KB | Full | Consolidated into app-c-agentic-frameworks-overview.md | `google_Search` typo; LCEL pipe shown as `/` |
| Appendix D - Building an Agent with AgentSpace.docx | docx text | 4.3 KB | Full | Consolidated into app-c-agentic-frameworks-overview.md | Mostly screenshots; only 1 of 6 viewed |
| Appendix E - AI Agents on the CLI.docx | docx text | 10.5 KB | Full | Consolidated into app-e-agents-on-the-cli.md | MCP mis-expanded in source; flagged |
| Appendix F - Under the Hood.docx | docx text | 26.6 KB | Full | Consolidated into app-f-agent-reasoning-engines.md | Grok section has corrupted text |
| Appendix G - Coding agents.docx | docx text | 13.0 KB | Full | Consolidated into app-g-coding-agents.md | Unverified Google/Microsoft statistics |

## Image table

| Image | What it shows (1 line) | Used in doc | Action |
|---|---|---|---|
| Ch12 image1 | Detect, handle, recover loop | 12 | copied: exception-detect-handle-recover.png |
| Ch12 image2 | Generic prompt/agent/output with exception box | - | skipped - generic loop |
| Ch13 image1 | Agent loop with a Human node | 13 | copied: hitl-agent-human-loop.png |
| Ch14 image1, image3 | Generic agent with database / web search | - | skipped - generic |
| Ch14 image2 | Naive RAG vs Agentic RAG | 14 | copied: naive-vs-agentic-rag.png |
| Ch14 image4 | RAG pipeline chunks, embeddings, vector DB | 14 | copied: rag-pipeline-chunk-embed-retrieve.png |
| Ch15 image1 | Generic agent with multiple agents | - | skipped - generic |
| Ch15 image2 | A2A vs MCP | 15 | copied: a2a-vs-mcp.png |
| Ch16 image1 | Generic agent with Budget | - | skipped - generic |
| Ch16 image2 | OpenRouter marketing screenshot | - | skipped - promotional |
| Ch18 image1 | Guardrail flow with input/output validation | 18 | copied: guardrail-layered-flow.png |
| Ch19 image1 | Agent contract lifecycle | 19 | copied: agent-contract-lifecycle.png |
| Ch19 image2 | ADK web UI session | 19 | copied: adk-web-eval-ui.png |
| Ch19 image3 | Five-step performance-management pyramid | - | skipped - generic management graphic |
| Ch19 image4 | Observer metrics and alarm | 19 | copied: monitoring-observer-alarm.jpg |
| Ch20 image1 | Generic agent with priority list | - | skipped - generic (described in text) |
| Ch21 image1 | Generic agent + critique + hypotheses list | - | skipped - generic |
| Ch21 image2 | AI co-scientist architecture | 21 | copied: ai-co-scientist-architecture.png |
| App A image1 | Gemini Gem configuration screenshot | - | skipped - UI screenshot (text summary) |
| App B image1 | Browser and agent two-box diagram | - | skipped - trivial |
| App D image5 | AgentSpace knowledge graph config page | app-c | copied: agentspace-knowledge-graph-config.png |
| App D image1-4, 6 | AgentSpace UI screenshots | - | not opened - UI walkthrough only |
| App G image1 | Coding specialist agent pipeline | app-g | copied: coding-agent-team-pipeline.png |

## Duplicates
- Overlaps cross-linked, not duplicated: RAG (Ch14, App A), A2A (Ch15, App D), vibe coding (App B, App G).
- No exact duplicate files (all sizes differ).

## Source conflicts and corrections (flagged in docs)
- A2A: `sendTask`/`sendTaskSubscribe` vs `tasks/send`; card path `/.well-known/agent.json`. Newer spec names (`message/send`, `message/stream`, `/.well-known/agent-card.json`) are from recollection and unverified.
- Appendix E: "Multi-tool Control Protocol (MCP)" should be Model Context Protocol.
- Appendix C: `google_Search` typo; LCEL pipe shown as `/` (conversion artefact).
- Chapter 18: guardrail prompts default to compliant on ambiguity (fail-open).
- Chapter 13: ADK callback inserts a "system" role content.
- Chapter 19: accuracy example is deliberately flawed (explained by source).

## Open questions
- Chapter 17 content (reasoning techniques) absent; confirm whether to source it elsewhere.
- Verify A2A method names against the spec version you target.
- Chapter 21 and Appendix G statistics are unverified claims from the source.
- Chapter 19 doc has an extra figure subsection after "Sources"; harmless but not template-ordered.
- The sed link fix for `10-model-context-protocol.md` ran over the whole module folder, so AID1 files containing that old link may also have been corrected.
