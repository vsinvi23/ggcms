# Knowledge retrieval (RAG)

## Why it matters
An LLM only knows its training data: nothing recent, nothing private. Retrieval-Augmented Generation fetches relevant passages at query time and puts them in the prompt, so the model answers "open book" and can cite sources. It is the main way to ground agents in company documents, current data and verifiable facts, and it reduces (not eliminates) hallucination.

## Core ideas
- **Retrieval + augmentation + generation**: search a knowledge base, append the hits to the prompt, then generate.
- **Embedding**: a vector (list of numbers, hundreds to thousands of dimensions) representing meaning; similar texts are close in vector space.
- **Semantic similarity / distance**: closeness of meaning, usually cosine similarity or distance between embeddings. "a furry feline companion" and "a domestic cat" share almost no words yet embed close together.
- **Chunking**: splitting documents into smaller pieces (sections, paragraphs, sentences) so that retrieval returns focused context. Chunk size and overlap trade precision against context.
- **Vector database**: stores embeddings and does fast approximate nearest-neighbour search (for example HNSW). Source lists Pinecone, Weaviate, Chroma, Milvus, Qdrant, and vector support in Redis, Elasticsearch, Postgres (pgvector); FAISS and ScaNN are search libraries.
- **BM25**: keyword ranking by term frequency, no semantic understanding.
- **Hybrid search**: combine BM25 (exact terms, IDs, rare words) with vector search (meaning).
- **GraphRAG**: retrieval over a knowledge graph (entities as nodes, relations as edges) to answer questions whose evidence spans many documents.
- **Agentic RAG**: an agent layer that evaluates, filters, reconciles and supplements retrieval.

## How it works
![RAG pipeline: external document chunked, embedded and stored; query embedded and matched to top-k chunks](assets/rag-pipeline-chunk-embed-retrieve.png)

The figure shows an external document split into Chunk 1-3, each turned into an Embedding stored in a Vector Database. A query is embedded, the most similar k embeddings are fetched, and both go to Response Synthesis.

```mermaid
flowchart LR
    subgraph Offline
      D[Documents] --> C[Chunk] --> E[Embed] --> V[(Vector DB)]
    end
    subgraph Online
      Q[Query] --> QE[Embed query] --> S[Top-k search] --> P[Prompt = question + chunks] --> L[LLM] --> A[Answer + citations]
    end
    V --> S
```

Agentic RAG differs from naive RAG as shown here:

![Naive RAG vs Agentic RAG](assets/naive-vs-agentic-rag.png)

Left: naive RAG sends query vectors to a database, gets chunks and feeds them to the model. Right: an agent picks which tools to call, reaches several sources (Source 1, 2, 3, more), and feeds all results to the model.

Agentic RAG behaviours from the source:
1. **Source validation**: prefer the 2025 policy over a 2020 blog post using metadata.
2. **Conflict reconciliation**: a proposal says 50,000 EUR, the final financial report says 65,000 EUR; trust the authoritative report.
3. **Multi-step decomposition**: split a comparison question into four sub-queries, then synthesise.
4. **Gap detection with tools**: nothing in the weekly-updated store about yesterday's launch, so call live web search.

## Example
Minimal RAG with hybrid fusion. `embed` and `llm` are placeholders for your embedding model and LLM client (not a real library API).

```python
import numpy as np

def chunk(text, size=800, overlap=100):
    step = size - overlap
    return [text[i:i+size] for i in range(0, max(len(text)-overlap, 1), step)]

def build_index(docs, embed):
    chunks = [(doc_id, c) for doc_id, t in docs.items() for c in chunk(t)]
    vecs = np.array([embed(c) for _, c in chunks], dtype=float)
    vecs /= np.linalg.norm(vecs, axis=1, keepdims=True)      # unit vectors
    return chunks, vecs

def vector_rank(q, chunks, vecs, embed, k=20):
    qv = np.asarray(embed(q), dtype=float); qv /= np.linalg.norm(qv)
    scores = vecs @ qv                                       # cosine similarity
    return list(np.argsort(-scores)[:k])

def rrf(rank_lists, k=60):                                   # reciprocal rank fusion
    s = {}
    for ranks in rank_lists:
        for r, idx in enumerate(ranks):
            s[idx] = s.get(idx, 0) + 1 / (k + r + 1)
    return sorted(s, key=s.get, reverse=True)

def answer(q, chunks, vecs, embed, llm, bm25_rank, top=5):
    fused = rrf([vector_rank(q, chunks, vecs, embed), bm25_rank(q)])[:top]
    ctx = "\n\n".join(f"[{chunks[i][0]}] {chunks[i][1]}" for i in fused)
    prompt = ("Answer using only the context. If it is not there, say you don't know. "
              "Cite the [doc_id].\n\nContext:\n" + ctx + "\n\nQuestion: " + q)
    return llm(prompt)
```

The source also shows (a) ADK `google_search` as a tool, (b) ADK `VertexAiRagMemoryService` with `similarity_top_k=5` and `vector_distance_threshold=0.7`, and (c) a LangGraph retrieve -> generate graph over Weaviate. Source code (c) writes `prompt | llm | StrOutputParser()` (rendered as `/` in the converted text) and uses an older Weaviate client and `gpt-3.5-turbo`; check current library docs before running it.

## Figure 1

![Agent exchanging requests and results with a database](assets/rag-agent-database-lookup.png)

The diagram shows the agent sending a query to a Database and getting results back before it produces its Output. This is the simplest retrieval shape: a private knowledge store the agent consults. Learning point: retrieval is a tool call in a loop (query out, context back), and the quality of the answer depends on what the store returns.

## Figure 2

![Agent exchanging requests and results with web search](assets/rag-agent-web-search.png)

Same layout as the database figure, with Web Search in place of the database. The agent issues a search and receives results. Learning point: the retrieval source can be a live, open-ended one (web) as well as a curated one (database); web results are less trustworthy and need source checks, and an agent may use both.

## Pitfalls and misconceptions
- **"RAG removes hallucination."** It only grounds; the model can still ignore or misread context. Measure faithfulness (see [19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md)).
- **Bad chunking.** Splitting mid-table or mid-argument loses meaning; no overlap drops boundary facts.
- **Multi-chunk answers.** Evidence spread over several chunks or documents is the classic failure (source). Mitigate with query decomposition, larger top-k plus reranking, or GraphRAG.
- **Stale index.** The knowledge base needs periodic reconciliation; track document freshness.
- **Similarity threshold too loose or tight.** Too loose adds noise, too tight returns nothing; tune on real queries.
- **Prompt injection via documents** [added background]: retrieved text is untrusted input and can carry instructions; treat it as data (see [18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md)). Also enforce per-user access control at retrieval time.
- **Cost.** Extra latency, tokens and infrastructure; agentic RAG adds reasoning loops and new failure modes (loops, wrongly discarded sources).
- **Pure vector search misses exact identifiers** (error codes, SKUs); use hybrid.

## Interview questions
1. **Why chunk documents?** Whole documents exceed context and dilute relevance; chunks give focused, cheaper, more precise retrieval.
2. **Vector search vs BM25?** Vector finds meaning with different wording; BM25 finds exact terms. Hybrid combines both, often with rank fusion plus a reranker.
3. **When use GraphRAG?** Questions needing relationships across documents (multi-hop). Cost: building and maintaining the graph, higher latency.
4. **What does the agent add in Agentic RAG?** Source validation, conflict resolution, decomposition, tool use for gaps. Costs: complexity, latency, new error sources.
5. **How do you evaluate a RAG system?** Separately score retrieval (recall@k, precision) and generation (faithfulness to context, answer relevance), on a labelled question set.

## Recap
- RAG = retrieve relevant chunks, augment the prompt, generate with citations.
- Core parts: embeddings, chunking, vector DB, optional BM25 hybrid.
- Failure points: chunk quality, fragmented evidence, stale data, contradictory sources.
- GraphRAG handles multi-document relationships at higher build cost.
- Agentic RAG adds judgment (validate, reconcile, decompose, call tools) at higher latency and cost.
- Retrieved text is untrusted; apply access control and injection defences.
- Related: [05-tool-use.md](05-tool-use.md), [08-memory-management.md](08-memory-management.md), [04-reflection.md](04-reflection.md), [10-model-context-protocol-mcp.md](10-model-context-protocol-mcp.md).

## Sources
- AIDesign/Chapter 14_ Knowledge Retrieval (RAG).docx (sections "Pattern Overview", "Graph RAG", "Agentic RAG", "Hands-On Code Example (ADK / LangChain)", "At Glance")
- Hybrid fusion code, injection and access-control notes are [added background].
