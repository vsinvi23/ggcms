# 08. Memory management

## Why it matters
An LLM call is stateless: it knows only what is in the prompt. Without memory an agent cannot hold a conversation, track progress on a multi-step task, remember a user, or improve. Memory design decides what goes into the context window now, and what is stored outside and fetched when needed.

## Core ideas
- **Short-term (contextual) memory**: what is in the context window for this interaction: recent messages, tool results, reflections. Limited, ephemeral, and costly to resend. Long-context models enlarge it but do not make it persistent.
- **Long-term (persistent) memory**: external storage (database, knowledge graph, vector store) that survives sessions. The agent queries it, then injects relevant results into the context.
- **Semantic search**: embed text as vectors and retrieve by similarity, not keywords.
- **Three long-term memory types** (per the LangGraph discussion in the source):
  - *Semantic*: facts and preferences (user profile or collection of fact documents).
  - *Episodic*: past experiences; in practice often few-shot examples of earlier successful interactions.
  - *Procedural*: rules for how to act, i.e. instructions/system prompt; an agent may rewrite its own instructions via reflection.
- **Google ADK vocabulary**: `Session` (one conversation thread with its `Event` history), `State` (`session.state` key-value scratchpad), `Memory` (searchable cross-session store), `SessionService`, `MemoryService`.
- **State prefixes in ADK**: no prefix = this session; `user:` = per user across sessions; `app:` = all users of the app; `temp:` = this processing turn only, not persisted.

## How it works
![Agent reads and writes Memory; prompt in, output out](assets/memory-agent-store-loop.png)

The figure shows the user's prompt reaching the agent, which has a two-way arrow with a Memory store (read and write), and sends output to the user.

```mermaid
flowchart LR
  U[User message] --> A[Agent]
  A <-->|recall / store| LT[(Long-term memory: DB / vector store)]
  A <--> ST[Session: history + state in context window]
  A --> R[Response]
```

Turn cycle in ADK (per source): message arrives; the Runner gets or creates the Session via `SessionService`; the agent reads history and state; it responds and may change state; the Runner wraps this as an `Event`; `append_event` records it and applies the state change; the session waits for the next message.

Updating state, per source: use `output_key` on an `LlmAgent` for the agent's final text, or put changes in `EventActions.state_delta` when appending an event (a tool using `ToolContext.state` is the recommended wrapper). Do not mutate `session.state` directly after fetching a session: the change is not recorded as an event, may not persist, risks concurrency problems and skips timestamps.

Memory service operations: `add_session_to_memory(session)` stores a finished session's content; `search_memory(...)` retrieves. Implementations named in the source: `InMemoryMemoryService` (testing), `VertexAiRagMemoryService` (RAG-backed, with `similarity_top_k` and `vector_distance_threshold`), and the managed Vertex AI Memory Bank (`VertexAiMemoryBankService`), which uses Gemini models to extract facts asynchronously from conversations, consolidate and resolve contradictions, and retrieve by full recall or embedding similarity. Session stores: `InMemorySessionService`, `DatabaseSessionService` (SQLAlchemy URL), `VertexAiSessionService`.

LangChain/LangGraph (per source): short-term memory is thread-scoped and persisted by a checkpointer; long-term memory is JSON documents in a `store`, addressed by a namespace tuple plus a key, with optional vector-indexed search.

## Example
Framework-free two-tier memory. `embed` and `call_llm` are placeholders; the vector store is simulated with a list.

```python
import math

def embed(text: str) -> list[float]: ...
def call_llm(messages: list[dict]) -> str: ...

def cosine(a, b):
    dot = sum(x*y for x, y in zip(a, b))
    return dot / (math.sqrt(sum(x*x for x in a)) * math.sqrt(sum(y*y for y in b)))

class Memory:
    def __init__(self, max_turns: int = 8):
        self.turns: list[dict] = []              # short-term (context)
        self.facts: list[tuple[list[float], str]] = []   # long-term
        self.max_turns = max_turns

    def remember(self, fact: str):               # write to long-term
        self.facts.append((embed(fact), fact))

    def recall(self, query: str, k: int = 3) -> list[str]:
        q = embed(query)
        ranked = sorted(self.facts, key=lambda f: cosine(q, f[0]), reverse=True)
        return [t for _, t in ranked[:k]]

    def chat(self, user: str) -> str:
        context = "Known about user:\n" + "\n".join(self.recall(user))
        msgs = [{"role": "system", "content": context}, *self.turns,
                {"role": "user", "content": user}]
        reply = call_llm(msgs)
        self.turns += [{"role": "user", "content": user},
                       {"role": "assistant", "content": reply}]
        self.turns = self.turns[-self.max_turns:]   # trim short-term window
        return reply
```

ADK state update via a tool (as in the book), using prefixes for scope:

```python
def log_user_login(tool_context):
    s = tool_context.state
    s["user:login_count"] = s.get("user:login_count", 0) + 1   # persists per user
    s["task_status"] = "active"                                  # this session
    s["temp:validation_needed"] = True                           # this turn only
    return {"status": "success"}
```

> **Note (source conflict):** the LangChain snippets use `ConversationBufferMemory` with `LLMChain`. These classes are legacy in current LangChain; current guidance is to use LangGraph persistence (checkpointers and stores). Also, in newer ADK versions `session_service.create_session(...)`/`get_session(...)` are async and must be awaited, whereas the book's state example calls them synchronously; its Memory Bank snippet uses `await`. Check your installed version. [added background]

## Pitfalls and misconceptions
- **"A bigger context window is memory."** It is still per-session and expensive; it is not persistence.
- **Appending everything forever.** Cost and latency grow and the model loses focus; summarise old turns, trim, or retrieve selectively.
- **Writing everything to long-term memory.** Store distilled facts, not raw transcripts; resolve contradictions and expire stale items.
- **Direct state mutation in ADK** (see above).
- **In-memory services in production.** Data vanishes on restart.
- **Privacy.** Long-term memory stores personal data: scope it by user id, allow deletion, and avoid storing secrets [added background]; see [18 Guardrails](../05-Agentic-AI-Design-Patterns/18-guardrails-safety-patterns.md).
- **Memory poisoning.** Stored text later re-enters the prompt, so untrusted content saved to memory can carry injected instructions [added background].
- **Confusing memory and RAG.** RAG retrieves from a document corpus ([14](../05-Agentic-AI-Design-Patterns/14-knowledge-retrieval-rag.md)); memory retrieves from the agent's own experience. They share the retrieval mechanism.

## Interview questions
1. **Short-term vs long-term agent memory?** Short-term is the context window of the current interaction; long-term is external, persistent, searched and injected on demand.
2. **What are semantic, episodic and procedural memory in agents?** Facts/preferences; past experiences, often as few-shot examples; behavioural rules/instructions that can be updated by reflection.
3. **What is ADK's difference between Session, State and Memory?** Session is a thread with events; State is its key-value scratchpad; Memory is the searchable cross-session store.
4. **What do `user:`, `app:` and `temp:` mean?** User-scoped across sessions, app-wide, and current-turn only.
5. **How do you stop the context from overflowing?** Summarise or trim history, retrieve only relevant memories, keep state small.

## Recap
- Stateless LLM plus memory design equals a useful agent.
- Short-term = context window; long-term = external store with semantic search.
- Long-term types: semantic, episodic, procedural.
- ADK: Session, State (with `user:`/`app:`/`temp:`), MemoryService; update state through events.
- LangGraph: checkpointer for threads, store for cross-thread memories.
- Trim, summarise, and distil; protect privacy; beware poisoning.
- Related: [01 Context engineering](01-prompt-chaining.md), [04 Reflection](04-reflection.md), [09 Learning](09-learning-and-adaptation.md), [14 RAG](../05-Agentic-AI-Design-Patterns/14-knowledge-retrieval-rag.md), [07 Multi-agent](07-multi-agent-collaboration.md) (shared state).

## Sources
- AIDesign/Chapter 8_ Memory Management.docx (sections "Hands-On Code: Memory Management in Google ADK", "in LangChain and LangGraph", "Vertex Memory Bank", "At a Glance", "Key Takeaways")
