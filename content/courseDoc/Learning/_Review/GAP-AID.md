# GAP-AID review

Agent KEY=GAP-AID. Scope: images skipped by AID1/AID2, Appendix D screenshots, missing Chapter 17. Module: `05-Agentic-AI-Design-Patterns`. Exact-duplicate check: md5 over all source images found no duplicates.

## Images (all viewed with Read)

| Image | Viewed? | Decision | Doc | Reason |
|---|---|---|---|---|
| Ch3 image2.jpg | Yes | Embedded (parallel-independent-agent-outputs.jpg) | 03 | Not a duplicate of image1 (shows independent outputs returning to user) |
| Ch6 image3.png | Yes | Embedded (deep-research-report-output.png) | 06 | Public example report; figures flagged as third-party, not relied on; no credentials |
| Ch6 image4.png | Yes | Embedded (deep-research-thinking-and-sources.png) | 06 | Execution trace and public website source list; no personal data |
| Ch7 image3.jpg | Yes | Embedded (multi-agent-group-overview.jpg) | 07 | Generic, but explained as black-box view vs internal topology |
| Ch12 image2.png | Yes | Embedded (exception-handling-feedback-loop.png) | 12 | Shows exception block looping back to agent |
| Ch14 image1.png | Yes | Embedded (rag-agent-database-lookup.png) | 14 | Database retrieval shape |
| Ch14 image3.png | Yes | Embedded (rag-agent-web-search.png) | 14 | Web search retrieval shape |
| Ch15 image1.png | Yes | Embedded (a2a-agent-with-peer-agents.png) | 15 | Agent with peer agents |
| Ch16 image1.png | Yes | Embedded (resource-aware-agent-budget.png) | 16 | Budget feedback loop |
| Ch16 image2.png | Yes | Embedded (openrouter-unified-llm-interface.png) | 16 | Promotional, but illustrates gateway routing; caveat about dated vendor numbers added |
| Ch19 image3.png | Yes | Embedded (agent-performance-five-step-pyramid.png) | 19 | Generic management graphic; explanation maps steps 1-3 to evaluation and flags 4-5 as loose analogy |
| Ch20 image1.png | Yes | Embedded (prioritization-agent-priority-list.png) | 20 | Priority store |
| Ch21 image1.png | Yes | Embedded (exploration-agent-critique-hypotheses.png) | 21 | Generator plus critique with hypotheses list |
| App A image1.png | Yes | Embedded (gemini-gem-adk-code-reviewer.png) | app-a | Gem config; truncated PDF filename not reproduced; no credentials |
| App B image1.png | Yes | Embedded (gui-agent-browser-loop.png) | app-b | Perceive-act loop |
| App D image1.png | Yes | Embedded (agentspace-prompt-gallery.png) | app-c | Walkthrough step 2 |
| App D image2.png | Yes | Embedded (agentspace-create-prompt-form.png) | app-c | Walkthrough step 3 |
| App D image3.png | Yes | Embedded (agentspace-app-type-selection.png) | app-c | Walkthrough step 1 |
| App D image4.png | Yes | Embedded (agentspace-chat-home.png) | app-c | Walkthrough step 5; greeting text "Hello, student" is generic, no personal data |
| App D image6.png | Yes | Embedded (agentspace-add-action-sources.png) | app-c | Walkthrough step 4 |
| App D image5.png | Not re-viewed (already embedded by AID2) | Kept as is | app-c | Already used |
| Agentic Design Patterns/image1.jpg | Yes | Skipped | none | Pure decoration (abstract blue ink swirl, book cover art) |

Tallies: 21 viewed, 19 newly embedded, 1 skipped (decoration), 1 already embedded (not re-viewed). Duplicates skipped: none. Credential or internal-only skips: none.

## Appendix D status
Done in `app-c-agentic-frameworks-overview.md` (new "Screenshot walkthrough" subsection, 5 steps). No separate `app-d` file: content is 5 screenshots with limited text, not substantial enough. Only visible labels were used. The configuration step after "Add an action" and any authentication screens are not in the source and are explicitly marked as not shown.

## Chapter 17 status
Created `17-reasoning-techniques.md`, labelled "Added background - not in the source book". Covers CoT, self-consistency, tree of thoughts, ReAct, reflection vs search, plan-and-execute, test-time compute, best-of-N with verifier; has comparison table, example code, pitfalls, interview questions, cross-links to 04, 06, 19, 16 and app-f. Paper attributions (authors, years) are from memory and marked verify. Not attributed to the book.

## Notes and open items
- Figures were inserted as sections immediately before "Pitfalls and misconceptions" in each doc (Ch6, 14 and 16 use Figure 1 and Figure 2).
- Edits to docs 03-21 and app-a/app-b were done by a small script (exact insert before one unique heading; CRLF preserved) because Edit requires prior Read of each file.
- Several older "Sources" lines in docs 16 and app-a still say these images were skipped; not rewritten, to avoid whole-doc edits. Index fragments (`index-AID1/2.md`) do not yet list doc 17; orchestrator should add it.
- Doc 06 text before the figures still describes only the plan screenshot; consider noting the report figures are dated third-party data.
