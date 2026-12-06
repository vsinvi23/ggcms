# Learning library: start here

Eleven modules of revision notes built from personal notebooks, a book, a handbook and course documents. Each module folder has a `README.md` with a study path, prerequisites and an honest statement of what was and was not read. Review files for every source are in [`_Review/`](_Review/).

## Modules

Doc counts exclude each module's `README.md` and `assets/`. Coverage levels are the review files' own terms: Full, Key sections, Headings only. "Text" means the written text was read; images were viewed only in part.

| # | Module | Source | Docs | Coverage status |
|---|---|---|---|---|
| 01 | [Programming, DSA and C++](01-Programming-DSA-Cpp/README.md) | LearnRevisit OneNote notebook (pages 001-044) | 19 | Text Full; images partly viewed; some page attachments missing |
| 02 | [Cloud, containers, Docker](02-Cloud-Containers-Docker/README.md) | LearnRevisit OneNote notebook (pages 034, 045-067) | 14 | Text Full; images partly viewed; 5 attachments missing |
| 03 | [AI, LLM and GenAI foundations](03-AI-LLM-GenAI-Foundations/README.md) | ML OneNote notebook (83 pages) | 14 | Mixed (Full, Key sections, Headings only); many slide images unviewed |
| 04 | [ML, statistics, data science](04-ML-Statistics-DataScience/README.md) | ML OneNote notebook (83 pages) | 19 | Mixed; image-only pages need OCR; R code not run |
| 05 | [Agentic AI design patterns](05-Agentic-AI-Design-Patterns/README.md) | AIDesign book (Agentic Design Patterns), text converted from .docx | 27 | Chapters 1-16, 18-21 and appendices Full; no Chapter 17 in source (doc 17 is added background) |
| 06 | [Cryptography engineering](06-Cryptography-Engineering/README.md) | Cryptography Engineering Handbook, TLS 1.3 guide, certificate notes, Cryptography Unlocked | 19 | Key sections for most large sources; handbook 03 (PKI) Headings only |
| 07 | [PKI and certificates](07-PKI-and-Certificates/README.md) | PKI book (17 chapters) | 17 | Key sections for every chapter; roughly 90-97 percent by estimate after gap passes; book exercises not carried over |
| 08 | [Identity, OAuth, OIDC](08-Identity-OAuth-OIDC/README.md) | courseDoc docs: OAuth Security Model, Web Cookie, microservice survey PDF, diagrams | 12 | Docx Full; survey PDF Key sections; diagrams viewed |
| 09 | [Architecture and design patterns](09-Architecture-and-Design-Patterns/README.md) | courseDoc docs: four design and architecture .docx files, mapping-study PDF | 10 | Docx Full; PDF Key sections; two source headings empty |
| 10 | [Application security and governance](10-Application-Security-and-Governance/README.md) | courseDoc docs and PDFs (OWASP, disclosure, OSS, incidents, cloud security) | 12 | Mostly Full; cloud security PDF read from page images, no OCR |
| 11 | [AI security and neural networks](11-AI-Security-and-Neural-Networks/README.md) | courseDoc docs and PDFs (neural networks, LLM book, prompt injection, AI in cybersecurity) | 10 | Mixed; LLM book Chapter 3 only; module 203 PDF excluded |

Total: 173 concept docs.

## Recommended order

1. Foundations: 01 (programming and DSA), 02 (containers and cloud). Take 02 before 09 and 10 if you work on services.
2. ML and AI: 04 (ML and statistics) and 03 (AI and LLM foundations), then 11 chapters 01-05 for neural networks and transformers.
3. Agents: 05 (agentic patterns), after 03.
4. Security chain: 06 (cryptography), then 07 (PKI), then 08 (identity, OAuth, OIDC).
5. Design: 09 (architecture and design patterns).
6. Application security: 10, which pulls together 06-09.
7. AI security: 11 chapters 06-10 (prompt injection, risks, AI in security, secure AI coding), after 05 and 10.

Interview revision: each of 07, 08, 10 and 11 ends with an interview or cheatsheet doc.

## Known issues

- **Plaintext credentials in the source notebooks.** LearnRevisit p.033 (a training-site login and password) and p.067 (a MySQL root password); ML p.006 (a host login), p.054 and p.067 (a shared training login). The learning docs redact them, but the originals still contain them. Remove them from the notebooks and rotate any that are still valid.
- **Excluded source.** The Secure Code using AI module 203 PDF (about 131 pages) is excluded at the user's request. Module 11 covers that topic only through Coding with AI.docx.
- **Many sources were skimmed, not fully read.** Several large documents (handbook files, PKI chapters, the LLM interview book) were read as Key sections or Headings only. Each module README says which. Do not treat a doc as a full summary of its source.
- **Image coverage is partial** in modules 01-04, where many slide images were not viewed and some pages are image-only and need OCR.
- **Facts to verify before relying on them.** Standards and product status (PQC standards, CA/B Forum dates, OCSP, vendor features, model ids, A2A method names) are flagged "verify" or "per source" inside the docs.
- **Doc 17 in module 05** is added background, not from the book, and is missing from the review index fragments.
- **No code was compiled or run** in the cryptography, PKI and agent modules; R code in module 04 was not executed.
