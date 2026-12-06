# Inter-agent communication (A2A)

## Why it matters
Real systems end up with agents built in different frameworks (ADK, LangGraph, CrewAI) by different teams or vendors. Without a shared protocol each pair needs custom glue. The Agent2Agent (A2A) protocol is an open, HTTP-based standard that lets one agent discover another, delegate a task and receive results, without knowing the other's internals.

## Core ideas
- **Actors**: the **user**; the **A2A client** (client agent) acting for the user; the **A2A server** (remote agent) exposing an HTTP endpoint. The remote agent is **opaque**: the client does not see its prompts, tools or memory.
- **Agent Card**: a JSON document describing the agent: name, description, endpoint URL, version, capabilities (streaming, push notifications), skills (id, description, examples, tags), default input/output modes, and authentication requirements.
- **Discovery**: well-known URI (agent card at a standard path), curated registry (central catalog, good for enterprises), or direct configuration (private, tightly coupled).
- **Task**: the unit of work, with a unique id and a lifecycle (for example submitted, working, input-required, completed, failed).
- **Message**: a communication turn with a role and one or more **parts** (text, file, structured JSON).
- **Artifact**: a tangible output of a task, also made of parts; can be streamed incrementally.
- **contextId** (source: server-generated): groups related tasks so context persists across interactions.
- **Transport**: HTTP(S) with JSON-RPC 2.0 payloads.
- **Interaction modes**: synchronous request/response; asynchronous polling; streaming with Server-Sent Events (SSE); push notifications via webhook for very long tasks.

## How it works
```mermaid
sequenceDiagram
    participant U as User
    participant C as Client agent
    participant S as Remote agent (A2A server)
    U->>C: request
    C->>S: GET agent card (well-known URI)
    S-->>C: skills, endpoint, auth, capabilities
    C->>S: JSON-RPC: send task/message (with credentials)
    alt streaming
        S-->>C: SSE: status updates, partial artifacts
    else polling
        S-->>C: task id, state=working
        C->>S: get task status (repeat)
    else webhook
        S-->>C: POST to registered URL on completion
    end
    S-->>C: final task state + artifacts
    C-->>U: result
```

A2A and MCP solve different problems:

![A2A connects agents to agents; MCP connects an agent to tools and data](assets/a2a-vs-mcp.png)

The top band shows a source agent talking through the Agent2Agent Protocol to target agents (Agent 1, Agent 2). The bottom band shows a source agent talking through the Model Context Protocol to tools: browser, local file system, vector database, APIs. In short: **MCP = agent-to-tool/data; A2A = agent-to-agent** ([10-model-context-protocol-mcp.md](10-model-context-protocol-mcp.md)).

Security per the source: mutual TLS, audit logs of all inter-agent traffic, authentication requirements declared in the Agent Card, credentials (OAuth 2.0 tokens or API keys) sent in HTTP headers never in URLs or bodies. Secure the card endpoint too.

## Example
Agent Card from the source (WeatherBot), trimmed:

```json
{
  "name": "WeatherBot",
  "description": "Provides accurate weather forecasts and historical data.",
  "url": "http://weather-service.example.com/a2a",
  "version": "1.0.0",
  "capabilities": {"streaming": true, "pushNotifications": false},
  "authentication": {"schemes": ["apiKey"]},
  "defaultInputModes": ["text"],
  "defaultOutputModes": ["text"],
  "skills": [{"id": "get_forecast", "name": "Get Forecast",
              "description": "Get 5-day weather predictions.",
              "examples": ["5-day forecast for New York"], "tags": ["weather"]}]
}
```

Client-side delegation flow (conceptual, using plain `requests`; method names must match the spec version of the server):

```python
import requests, uuid

def discover(base_url):
    return requests.get(f"{base_url}/.well-known/agent.json", timeout=10).json()

def delegate(card, text, token):
    body = {"jsonrpc": "2.0", "id": str(uuid.uuid4()),
            "method": "sendTask",                 # per source; see note below
            "params": {"id": str(uuid.uuid4()),
                       "message": {"role": "user", "parts": [{"type": "text", "text": text}]}}}
    r = requests.post(card["url"], json=body,
                      headers={"Authorization": f"Bearer {token}"}, timeout=30)
    r.raise_for_status()
    return r.json()
```

> **Note (source conflict):** the source uses `sendTask` / `sendTaskSubscribe` in its JSON examples, `tasks/send` / `tasks/sendSubscribe` in its takeaways, and `/.well-known/agent.json` for the card. My understanding is that later versions of the A2A specification renamed these (for example `message/send`, `message/stream`, `tasks/get`, and a card path `/.well-known/agent-card.json`). I could not verify this against the live spec here; check the version you target at a2a-protocol.org before coding.

The source's ADK sample builds a calendar agent (`LlmAgent` with `CalendarToolset`), declares an `AgentSkill` and `AgentCard`, and serves it via `A2AStarletteApplication` under Uvicorn, with in-memory session, artifact, memory and task stores (fine for demos, not production).

## Figure

![An agent with two-way links to several other agents](assets/a2a-agent-with-peer-agents.png)

The diagram shows one agent with two-way arrows to several peer agents (two drawn plus a dots box). Learning point: A2A is about an agent talking to other agents as peers across boundaries, with requests and responses in both directions, which is different from calling a tool (see the A2A vs MCP figure above).

## Pitfalls and misconceptions
- **A2A is not MCP.** Do not use A2A to call a database or API; do not use MCP for peer delegation.
- **The Agent Card is a claim, not proof.** Verify identity (mTLS, signed cards where supported) before delegating sensitive work [added background].
- **Untrusted remote output.** A remote agent's reply is untrusted data and can carry injected instructions; validate before acting on it.
- **Over-sharing context.** Send the minimum the remote agent needs.
- **Long tasks need async.** Blocking synchronous calls on long jobs time out; use polling, SSE or webhooks.
- **Confused-deputy risk** [added background]: a client agent holding broad credentials delegating to a less trusted agent; scope tokens per task.
- **Version drift** between draft spec and implementations (see note above).

## Interview questions
1. **What is an Agent Card and why does it matter?** A JSON identity/capability document used for discovery and negotiation of auth, modes and skills.
2. **A2A vs MCP?** A2A coordinates autonomous agents (tasks, delegation); MCP gives a model standard access to tools and data.
3. **Which interaction mode for a 2-hour task?** Push notification (webhook) or polling; SSE only if a connection can be held and updates matter.
4. **What does "opaque agent" mean?** The client uses the declared interface only; internals stay hidden, which enables cross-vendor interop and encapsulation.
5. **How is A2A secured?** TLS/mTLS, tokens in headers, auth declared in the card, audit logging, protected card endpoints.

## Recap
- A2A = open HTTP + JSON-RPC protocol for agent discovery, task delegation and result exchange.
- Agent Card advertises skills, endpoint, capabilities and auth.
- Tasks have lifecycles; results are artifacts made of parts.
- Four interaction styles: sync, polling, SSE streaming, webhooks.
- Complements MCP: A2A between agents, MCP between agent and tools.
- Treat remote agents and their output as untrusted; check spec version for method names.
- Related: [07-multi-agent-collaboration.md](07-multi-agent-collaboration.md), [10-model-context-protocol-mcp.md](10-model-context-protocol-mcp.md), [18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md).

## Sources
- AIDesign/Chapter 15_ Inter-Agent Communication (A2A).docx (sections "Core Concepts of A2A", "A2A vs. MCP", "Hands-On Code Example", "Key Takeaways")
- Trust, confused-deputy and the client sketch are [added background].
