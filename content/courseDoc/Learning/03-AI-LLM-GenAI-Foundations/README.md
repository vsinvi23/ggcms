# AI LLM GenAI Foundations: module guide

## Purpose and audience

Foundations of AI, generative AI, LLM inference, embeddings and RAG, application frameworks, early AI security, plus the Python and tooling basics that go with them. Written for an engineer entering AI work who wants the vocabulary and the mechanisms.

## Suggested study path

Read in this order. The link text is each document's title.

1. [AI, ML, DL and generative AI: the landscape](01-ai-ml-dl-genai-landscape.md)
2. [Generative AI concepts and model types](02-generative-ai-concepts-and-model-types.md)
3. [What happens when you send a prompt to an LLM](03-llm-inference-pipeline-and-parameters.md)
4. [Embeddings, vector stores and retrieval-augmented generation (RAG)](04-embeddings-vector-stores-and-rag.md)
5. [LLM application frameworks: Semantic Kernel, LangChain and local models with Ollama](05-llm-app-frameworks-semantic-kernel-langchain-ollama.md)
6. [Generative AI learning path, LLM training stages and prompting](06-genai-learning-path-and-prompting.md)
7. [AI safety, AI security and AI risk fundamentals](07-ai-safety-security-and-risk-fundamentals.md)
8. [AI/ML security: threats, attacks and defences](08-ai-ml-security-threats-and-defenses.md)
9. [Python basics for data work: mutability, OOP and modules](09-python-basics-types-oop-and-modules.md)
10. [NumPy and Pandas essentials](10-numpy-and-pandas-essentials.md)
11. [Parallel and distributed programming: CUDA, MPI and OpenMP](11-parallel-and-distributed-programming-intro.md)
12. [NLP tooling: NER, text preprocessing, embeddings and PII detection](12-nlp-ner-and-text-tooling.md)
13. [Log analytics with ML: root cause hints, anomaly detection and log parsing](13-log-analytics-with-ml.md)
14. [ML lifecycle and engineering for systems that make mistakes](14-ml-lifecycle-and-specifying-acceptable-errors.md)

## Prerequisites

Programming experience; high-school maths. Module 04 helps with the ML side. Module 11 goes deeper on neural networks and transformers.

## Coverage and limits

Levels used in the review files: Full, Key sections, Headings only.

- Source: OneNote notebook ML (83 pages), shared with module 04. Text of all pages was read; by the review's tally 52 pages Full, 13 Key sections, 18 Headings only or empty.
- Images: many slide images were not viewed (the image viewer failed in the first pass), so only viewed images were embedded. Pages made of images only (002-004, 011-012) and several slide decks (009, 010, 013, 016, 024-025, 031, 036, 074, 076) are marked `Needs OCR/manual review`. A follow-up pass (GAP-ML) was still running when this README was written, so image coverage may be higher than stated in `_Review/ML.md`.
- Internal company slides (p.031) were not used. Some docs (for example Semantic Kernel) lean on `[added background]` because the source was images only.
- Python snippets were run; R snippets were not.

## Source conflicts

15 flagged conflicts for the ML notebook (modules 03 and 04 together; items marked A01-A10 belong here), listed in `_Review/ML.md`, section "Source conflicts".

## Review files

Review files are in `_Review/`:

- [ML.md](../_Review/ML.md)
- [index-ML.md](../_Review/index-ML.md)
- [Start here: all modules](../00-START-HERE.md)
