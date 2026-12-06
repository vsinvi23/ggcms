# Review: AISEC (AI security and neural networks)

Agent key: AISEC. Module: `Learning/11-AI-Security-and-Neural-Networks/`. Date: 2026-11-04.
Sources assigned: Neural Networks (x2), Overview of AI and Security, llm-system-interview-chapter-3, Prompt Injection Deep Dive, AI in Cybersecurity (CyberAngel talk), Coding with AI, Secure Code module 203 PDF, two secImg images.

## Source table
| Source file | Type | Size | Coverage | Disposition | Notes |
|---|---|---|---|---|---|
| Neural Networks_1.docx | docx | 3,613,327 B | Full | Consolidated into 01, 02, 03 | Newer (Jan 30 2026); treated as primary |
| Neural Networks.docx | docx | 3,613,947 B | Full (via diff) | Duplicate of Neural Networks_1.docx | Older (Jan 18 2026). Text diff: one line (656) differs only by whitespace around the conditional-probability bar. All 8 images byte-identical. `~$ural Networks_1.docx` lock file ignored |
| Overview of AI and Security.docx | docx | 79,484 B | Key sections (lines 1-548 read, all headings) | Consolidated into 07 | Remaining text not re-read after line 548 if any; headings list ended at "Trustworthy AI Principles" |
| llm-system-interview-chapter-3.pdf | pdf | 940,755 B | Key sections | Consolidated into 04, 05 | Contains book front matter, notation and Chapter 3 (pp. 24-46 read via key takeaways and sections 3.1-3.4); chapters 1-2, 4-31 and appendices exist only as table-of-contents entries. Not "Chapter 3 only" |
| Prompt Injection Deep Dive By Vis.pdf | pdf (30 slides) | 8,705,696 B | Full (text layer holds titles only; slides 12, 14-18, 21-29 read from rendered images; slides 5-11, 19-20 text/titles only) | Consolidated into 06 | Slides 6-8, 10-11, 19 are diagrams not viewed in detail |
| AI in Cybersecurity ... CyberAngel 1.pdf | pdf (12 slides) | 453,679 B | Full | Consolidated into 08 | Vendor talk; all numbers per source, unverified |
| Coding with AI.docx | docx | 473,922 B | Key sections (read nearly in full; rule-file Cursor sections 698-745 skimmed) | Consolidated into 03, 09 | |
| Secure COde using AI/module_203_...pdf | pdf (129 pages) | 15,697,999 B | Headings only (2 pages viewed) | Needs OCR/manual review | No text layer; slide-video export. Topic duplicates docx section "Secure Code Warrior: The Dangers of Using AI to Write Code", which was used instead |

## Image table
| Image | What it shows | Used in doc | Action |
|---|---|---|---|
| Neural Networks_1/image1.png | Original transformer architecture figure | 03, 04 | copied: transformer-architecture-original.png |
| Neural Networks_1/image2.gif | Animated attention visualiser (235 frames) | 03 | copied: attention-visualization-layer0.gif (viewed frame 120) |
| Neural Networks_1/image3.png | Biological vs artificial neuron | 01 | copied |
| Neural Networks_1/image4.png | ReLU plot | 01 | copied |
| Neural Networks_1/image5.png | Sigmoid and tanh plot | 01 | copied |
| Neural Networks_1/image6.png | 4-6-2 feedforward network | 01 | copied |
| Neural Networks_1/image7.png | Fully connected network with weights and bias nodes | 01 | copied |
| Neural Networks_1/image8.png | Gradient descent on convex loss surface | 02 | copied |
| Neural Networks/image1-8 | Identical hashes to the _1 set | - | skipped, duplicates |
| Coding with AI/image1.png | LLM next-token loop flowchart | 03 | copied |
| Coding with AI/image2.png | Training loop (tokens, optimisation, probabilities, adjust) | 03 | copied |
| Coding with AI/image3.png | Git feature-branch workflow | 09 | copied |
| Coding with AI/image4.png | Git history reverted to OAuth commit | 09 | copied |
| Coding with AI/image5.png | OWASP chart: scanning vs pen test vs manual review | 09 | copied |
| Prompt Injection PDF slides 14, 15, 16, 17, 22, 27, 29 | Goal layers, chatbot vs agent, blast radius, six surfaces, defence coverage table, failing filters, detect/validate/protect | 06 | rendered at 90 dpi and saved as pi-*.png |
| secImg/ChatGPT Image Jul 27, 2026, 04_31_32 PM.png | MD5 8db95b33... identical to secImg/OIDC.png | - | skipped: identity diagram, leave to IAM module (not viewed separately since byte-identical) |
| secImg/unnamed.png | "Architect's Handbook: 6 Design Patterns" (Factory Method, Abstract Factory, Builder, Adapter, Decorator, Proxy), NotebookLM style | - | skipped: not AI/LLM; belongs to Architecture and Design Patterns module |

## Duplicates
- Neural Networks.docx vs Neural Networks_1.docx (text and images effectively identical; _1 is newer).
- secImg ChatGPT Image ... vs OIDC.png (identical hash).
- Secure code PDF topic duplicates a docx section.

## Source conflicts and errors flagged in docs
- `<|im_start|>` etc. described as "inner monologue" tokens; they are chat-template role delimiters (03).
- GPT-4 "1.8 trillion parameters / 1 petabyte" not officially published; marked unconfirmed (03).
- LLM book: KV cache "about 0.17 GB" and decode step "roughly 8 ms" do not match its own formulas (about 0.54 GB and about 4 ms); derived values used (05).
- Z-loss wording "z -> 1" should be log-normaliser -> 0, i.e. Z -> 1 (04).
- Emergence "appears suddenly" stated as fact; debated (02).
- Git revert example uses `reset --hard` plus force-push on main; recommend `git revert` (09). Same sha label appears twice in the diagram.
- Source cites the Oct 2023 US Executive Order as an AI definition; status may have changed (07).
- Prompt-injection slide 14 shows LLM "priority" by layer; flagged as learned tendency, not enforcement (06).

## Open questions
- Module 203 PDF needs OCR to confirm it matches the docx text.
- Prompt injection slides 5-11 and 19-20 are diagram-only and were not read in detail.
- Many study citations (NJIT, Stanford, NOLIMA, package hallucination stats, vendor-talk figures) are repeated "per source" and not verified.
- Overlap with `../03-AI-LLM-GenAI-Foundations/` and `../05-Agentic-AI-Design-Patterns/` may exist; docs cross-link rather than duplicate.
- Overview of AI and Security: coverage line above should be read as Key sections.
