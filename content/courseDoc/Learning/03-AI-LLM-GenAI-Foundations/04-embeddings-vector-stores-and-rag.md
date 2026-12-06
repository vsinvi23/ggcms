# Embeddings, vector stores and retrieval-augmented generation (RAG)

## Why it matters
LLMs do not know your private documents and can hallucinate. RAG fixes both by retrieving relevant text at question time and giving it to the model. It is the most common production pattern for "chat with your data", and also a security surface (see the end).

## Core ideas
- **Embedding**: numeric vector for a piece of text. Similar content gives similar vectors, so you can compare vectors to find related text.
- **Chunk / split**: a document is cut into small, semantically meaningful pieces before embedding. Chunking is done by a text splitter (the lecture uses a recursive character splitter).
- **Vector store**: a database that stores vectors and finds the nearest ones to a query vector. The lecture uses Chroma (lightweight, in-memory, can persist to disk) and notes LangChain integrates with 30+ stores, some hosted.
- **Similarity search**: embed the question, compare to stored vectors, return the top k chunks.
- **RAG**: retrieve top chunks, put them in the prompt with the question, let the LLM answer from them.

## How it works
Ingest pipeline (from the notes): upload data -> split -> embed -> store in the vector store.
Query pipeline: embed the question -> similarity search (k nearest) -> pass question plus chunks to the LLM -> answer.

```mermaid
flowchart LR
  subgraph Ingest
    D[Documents] --> S[Split into chunks] --> E[Embed] --> V[(Vector store)]
  end
  subgraph Query
    Q[Question] --> QE[Embed] --> V
    V --> C[Top-k chunks]
    C --> L[LLM + prompt]
    Q --> L
    L --> A[Answer]
  end
```

The lecture compares embeddings with a dot product: two similar sentences scored 0.96 while a pet sentence against a car sentence scored about 0.77. [added background] Dot product equals cosine similarity only for normalised vectors, which OpenAI embeddings are; for others use cosine.

### Failure modes the lecture demonstrates
1. **Duplicates**: the first lecture was loaded twice on purpose, so the top two results were identical chunks. The LLM gets the same text twice and wastes context. Fix: maximal marginal relevance (MMR) to retrieve relevant and diverse chunks.
2. **Structured constraints ignored**: asking "what did they say about regression in the third lecture?" returned chunks from lectures 1, 2 and 3, because the embedding captures "regression" but not the structured fact "lecture = 3". Fix: metadata filtering or self-query retrieval (the lecture defers these to the next lesson).
3. **k trade-off**: larger k retrieves more but the tail is less relevant.

Notes from the training deck (p.016): the "hallucination problem is solved by RAG", with the caution that RAG "is doing own intelligence which can be a threat". The threat is that retrieved text becomes part of the prompt: if a poisoned or attacker-written document is retrieved, it can carry indirect prompt injection. GloVe is noted as an embedding that turns a string into numbers.

## Example
Minimal end-to-end idea with no framework (runs as is):

```python
import numpy as np

docs = ["Reset your password from the account page.",
        "Invoices are emailed on the first of the month.",
        "Contact support at the help desk for course questions."]

# toy "embedding": bag of words over a tiny vocabulary
vocab = sorted({w for d in docs for w in d.lower().replace(".", "").split()})
def embed(t):
    v = np.zeros(len(vocab))
    for w in t.lower().replace("?", "").replace(".", "").split():
        if w in vocab: v[vocab.index(w)] += 1
    n = np.linalg.norm(v)
    return v / n if n else v

store = np.array([embed(d) for d in docs])
q = embed("who do I contact for course help")
top = np.argsort(store @ q)[::-1][:2]          # top-k=2
context = "\n".join(docs[i] for i in top)
prompt = f"Answer only from the context.\nContext:\n{context}\nQuestion: who do I contact for course help?"
print(prompt)
```

With LangChain the same flow is `split -> embed -> Chroma.from_documents(...) -> similarity_search(q, k=3)`. Package layout and the persistence call have changed between LangChain versions (the lecture's `vectordb.persist()` is from 2023), so check the current docs for imports.

## Figures from the course material

![Notebook intro to vector stores with the RAG pipeline and a create/index diagram](assets/rag-workflow-and-vector-store.png)

Figure: from the LangChain course (OneNote p.013). The left side is the RAG pipeline: document loading from URLs, PDFs and databases; splitting; storage in a vector store; retrieval of relevant splits for a query; then a prompt to the LLM and an answer. The right side zooms into the vector store. Create: each split is embedded into a vector and stored with the original text. Index: the query is embedded, compared with all entries, and the n most similar are returned. The code cell reads an API key from an environment variable, which is the safe pattern.

## Additional figures

Two slides from a company AI learning session (OneNote p.016).

![Slide: RAG with low-shot learning steps](assets/rag-with-low-shot-learning-steps.png)

Figure: a five-step table. Preprocessing turns the question into a numerical representation. Retrieval returns a ranked list of relevant documents. Augmentation produces a contextual embedding highlighting key facts. Generation produces a set of candidate answers. Postprocessing selects the final answer (the example is the capital of France). [added background] Real RAG systems usually pass retrieved text into the prompt rather than a separate embedding step; read the table as a conceptual flow.

![Slide: RAG as an LLM brain plus vector database memory](assets/rag-llm-and-vector-db-memory.png)

Figure: the LLM is one half-brain and a vector database is the memory half. The question goes to the LLM, filtered embeddings from the vector DB come back as context, and the answer is anchored and constrained by that context. The slide claims answers are without hallucinations; in practice RAG reduces but does not eliminate them.

## Pitfalls and misconceptions
- "RAG eliminates hallucination". It reduces it; the model can still ignore or misread context. Instruct it to say "I don't know" when the context lacks the answer.
- Poor chunk size breaks answers: too small loses context, too large dilutes the embedding.
- Duplicate or stale documents pollute retrieval; deduplicate and version content.
- Embeddings from different models are not comparable; re-embed everything if you change the model.
- Treat retrieved text as untrusted input; apply access control per document so users only retrieve what they may read.

## Interview questions
1. **Describe a RAG pipeline.** Chunk, embed, store; at query time embed the question, retrieve top-k, build a prompt with the chunks, generate.
2. **Why did "regression in lecture 3" fail?** Semantic embedding does not encode structured metadata; use metadata filters or self-query.
3. **How do you reduce duplicate results?** Deduplicate at ingest and use MMR at retrieval.
4. **RAG vs fine-tuning?** RAG injects fresh, private knowledge at query time and is easy to update; fine-tuning changes model behaviour or style and bakes knowledge in.
5. **Security risk of RAG?** Indirect prompt injection via retrieved documents and data leakage across users if ACLs are not enforced.

## Recap
- Pipeline: documents -> chunks -> embeddings -> vector store -> top-k -> LLM.
- Similar text gives close vectors; compare with cosine or dot product.
- Duplicates and ignored metadata are classic failure modes.
- RAG grounds answers but does not guarantee them.
- Retrieved content is untrusted input.

## Sources
- `ML/ALL.md` p.013 "LangChain" (DeepLearning.AI "LangChain: Chat with your data", lesson 4 transcript)
- p.016 "intro" (typed notes on RAG and GloVe)
- p.008 "Resources" (Ollama, LangChain4j links)
