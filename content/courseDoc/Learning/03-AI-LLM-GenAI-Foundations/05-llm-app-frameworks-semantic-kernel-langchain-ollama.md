# LLM application frameworks: Semantic Kernel, LangChain and local models with Ollama

## Why it matters
Calling a model API is one line. Building an application (prompts as code, tools, memory, retrieval, model swapping) is where SDKs help. The notes cover Semantic Kernel, LangChain and LangChain4j, and a 2023 hackathon that ran Llama 2 locally via Ollama.

## Core ideas
- **Semantic Kernel (SDK)**: the notes describe it as an open-source SDK to interact with LLMs and generate responses. [added background] It is a Microsoft SDK for C#, Python and Java that wraps model connectors, prompt templates, plugins (functions the model may call) and memory behind one "kernel" object.
- **LangChain**: [added background] a framework of building blocks for LLM apps: document loaders, text splitters, embeddings, vector stores, retrievers, chains and agents. Used in the course notes for "chat with your data" ([RAG doc](04-embeddings-vector-stores-and-rag.md)).
- **LangChain4j**: a Java counterpart; the notes list its GitHub repos.
- **Ollama**: a tool that downloads and serves open models (the notes use llama2) on your own machine with a local HTTP API.
- **Orchestration layer**: the application-side code that assembles prompts, calls the model, calls tools and post-processes output. SDKs standardise this layer.

## How it works
Typical request path in a framework-based app:

```mermaid
flowchart LR
  U[User] --> A[App / kernel]
  A --> P[Prompt template]
  A --> M[Memory / retriever]
  A --> T[Tools / plugins]
  P --> LLM[Model connector]
  M --> LLM
  LLM --> T
  T --> LLM
  LLM --> A --> U
```

Why teams adopt an SDK: swap model providers without rewriting the app, reuse prompt templates, register functions the model can call, plug in memory or retrieval, and get logging hooks.

### Local models with Ollama (hackathon notes)
The notes show the Linux installer output: it installs the binary, creates an `ollama` user and a systemd service, and says the API is available on port 11434. Once running, the HTTP API can be called directly.

## Example
Calling a local Ollama server (default `http://localhost:11434`). The model must already be pulled (`ollama pull llama2`):

```bash
curl http://localhost:11434/api/generate -d '{
  "model": "llama2",
  "prompt": "Explain RAG in two sentences.",
  "stream": false
}'
```

The same from Python using only `requests`:

```python
import requests

r = requests.post("http://localhost:11434/api/generate",
                  json={"model": "llama2", "prompt": "Explain RAG in two sentences.", "stream": False},
                  timeout=120)
print(r.json()["response"])
```

Hackathon use cases recorded in the notes (the learning content, not the logistics): sales training, customer product education, a conversational interface to get customer tasks done, and feature recommendations for planning based on Jira, service tickets and Confluence data. The "winning team architecture" page holds a RAG architecture diagram and an attached project zip; the image could not be viewed in this pass, so only that it is a RAG design is recorded.

## Figures from the course material

Two Semantic Kernel slides from a company AI learning session (OneNote p.010). Other slides on that page were text lists already covered above and carry the company's confidentiality notice, so they are not reproduced.

![Diagram: Semantic Kernel architecture](assets/semantic-kernel-architecture.png)

Figure: the application sends a request into the kernel. Invoke prompt runs three steps: select AI service, render prompt, invoke AI service. These are tied to model selection, templatization and reliability. Results come back through parse LLM response and create function result, with responsible AI, telemetry and monitoring and event notifications around the kernel. Models shown: Azure, OpenAI, Hugging Face. Learning point: the kernel is the orchestration layer between your code and the model, adding templating, selection and observability.

![Slide: Semantic Kernel R1 tour pipeline](assets/semantic-kernel-r1-tour-flow.png)

Figure: it starts with a user's AI ask, goes into the kernel, and a planner prepares steps. The steps gather skills, contexts and connectors, then execute through a running-steps pipeline until the result is ready and returned (GET). This is the planner pattern: the LLM proposes a plan and the kernel executes it. The slide is from an early release (R1); current names such as plugins replace skills `[added background]`.

## Pitfalls and misconceptions
- The notes' installer output shows the API on `0.0.0.0:11434`. Binding to all interfaces exposes an unauthenticated model API to the network. Keep it on localhost or put it behind authentication.
- Framework APIs change fast (LangChain package split, Semantic Kernel planner replaced by function calling). Pin versions and read current docs; do not trust 2023 snippets.
- Abstractions hide prompts; log the final prompt sent to the model when debugging.
- Local small models are weaker and slower on CPU; evaluate before committing.
- Never keep credentials from lab hosts in notes. The hackathon page contained host login details; they are [redacted] here.

## Interview questions
1. **What problem does Semantic Kernel solve?** It provides a common orchestration layer (connectors, prompts, plugins, memory) so apps are not tied to one model API.
2. **LangChain in one sentence?** A toolkit for composing loaders, splitters, embeddings, vector stores and chains or agents into LLM apps.
3. **Why run a model locally?** Data privacy, offline work, cost control and experimentation, at the price of capability and hardware.
4. **What is a plugin or tool in this context?** A function the model can request to be called to fetch data or act, executed by the app.
5. **Security risk of a local model server?** Exposed unauthenticated endpoint; model files from untrusted sources can also run code (see [security doc](08-ai-ml-security-threats-and-defenses.md)).

## Recap
- SDKs standardise the orchestration layer around the model.
- Semantic Kernel (C#/Python/Java), LangChain (Python/JS), LangChain4j (Java).
- Ollama serves open models locally on port 11434.
- Bind local servers to localhost.
- Pin versions; framework APIs move quickly.

## Sources
- `ML/ALL.md` p.010 "SDK Semantic Kernel" (images not viewable; one typed line used), p.008 "Resources", p.006 "Genrative ai Hackathon" (credentials redacted, logistics dropped), p.007 "Winning team architecture"
- p.013 "LangChain"
