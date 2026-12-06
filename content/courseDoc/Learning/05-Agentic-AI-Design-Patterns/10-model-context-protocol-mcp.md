# 10. Model Context Protocol (MCP)

## Why it matters
Plain function calling ([05 Tool use](05-tool-use.md)) ties each tool to one application and one vendor's request format. With N applications and M tools you write N x M integrations. MCP is an open protocol that standardises how an LLM application discovers and calls external tools, data and prompt templates, so a tool is written once as a server and reused by any compliant client.

## Core ideas
- **MCP server**: exposes capabilities of one domain (a database, a file system, an email service). It may front a third-party service (the optional "3P" component).
- **MCP client**: the component inside the LLM host application or agent that connects to servers, discovers capabilities and relays the model's requests.
- **Three capability types** (per source):
  - **Tool**: an executable function that performs an action (send email, query an API).
  - **Resource**: data the model can read (a file, a database record).
  - **Prompt**: a reusable template that guides how to use resources or tools.
- **Discovery**: the client asks the server what it offers, at run time, so new capabilities need no redeploy.
- **Transports** (per source): JSON-RPC over STDIO for local servers; Streamable HTTP and Server-Sent Events for remote ones.
- **Federation / wrapping**: legacy services stay independent but are composed into LLM workflows by wrapping them in an MCP interface.

## How it works
![MCP architecture: user prompt to agent (MCP client); client talks to MCP server; server fronts tools, APIs, legacy services, data services and wrappers](assets/mcp-client-server-architecture.png)

The figure shows a prompt going to an agent labelled MCP Client, which has a two-way link to an MCP Server; the server in turn connects to Tools, APIs, Legacy Services, Data Services (web pages, external databases) and Wrappers. Output returns to the user.

```mermaid
sequenceDiagram
  participant L as LLM
  participant C as MCP client (host app)
  participant S as MCP server
  participant X as Underlying service
  C->>S: initialise, list capabilities
  S-->>C: tools / resources / prompts manifest
  C->>L: tool descriptions + user request
  L->>C: call send_email(args)
  C->>S: standardised tool call
  S->>S: authenticate, validate
  S->>X: perform action
  X-->>S: result
  S-->>C: standardised response
  C-->>L: result added to context
```

Five steps per source: discovery; the LLM formulates a call; the client sends a standard request; the server authenticates, validates and executes; the response goes back to update the LLM's context. On the wire MCP messages are JSON-RPC 2.0 [added background]; operations include listing and calling tools (`tools/list`, `tools/call`).

### MCP vs function calling

| Aspect | Function calling | MCP |
|---|---|---|
| Standard | Vendor-specific formats | Open protocol |
| Scope | Call one predefined function | Framework for discovery and communication |
| Architecture | App with its own tool-handling code | Client-server, many servers |
| Discovery | Tools listed in the request | Dynamic: client queries the server |
| Reuse | Coupled to app and LLM | Standalone servers usable by any client |

They are complementary: MCP clients typically hand the discovered tools to the model through its normal function-calling interface [added background]. For a small fixed set of functions, direct function calling is enough.

### Design cautions from the source
- MCP is only a contract. Wrapping a legacy API unchanged can be poor for agents: if tickets can only be fetched one at a time, summarising high-priority tickets is slow. Add deterministic filtering and sorting to the underlying API.
- Data must be agent-readable. A document server returning PDFs is useless if the agent cannot parse them; return Markdown or text.
- Needs authentication and authorisation, clear error reporting back to the LLM, and a local vs remote decision (local for speed and sensitive data, remote for shared scalable access).

## Example
A minimal FastMCP server, as in the book:

```python
# fastmcp_server.py   (pip install fastmcp)
from fastmcp import FastMCP

mcp_server = FastMCP()

@mcp_server.tool
def greet(name: str) -> str:
    """Generates a personalized greeting.

    Args:
        name: The name of the person to greet.
    """
    return f"Hello, {name}! Nice to meet you."

if __name__ == "__main__":
    mcp_server.run(transport="http", host="127.0.0.1", port=8000)
```

FastMCP builds the tool's schema from the signature, type hints and docstring. An ADK agent consumes it:

```python
from google.adk.agents import LlmAgent
from google.adk.tools.mcp_tool.mcp_toolset import MCPToolset, HttpServerParameters

root_agent = LlmAgent(
    model="gemini-2.0-flash",
    name="fastmcp_greeter_agent",
    instruction='You are a friendly assistant. Use the "greet" tool.',
    tools=[MCPToolset(
        connection_params=HttpServerParameters(url="http://localhost:8000"),
        tool_filter=["greet"],          # expose only what the agent needs
    )],
)
```

And a local file-system server over STDIO launched with `npx`:

```python
MCPToolset(connection_params=StdioServerParameters(
    command="npx",
    args=["-y", "@modelcontextprotocol/server-filesystem", TARGET_FOLDER_PATH],  # absolute path
))
```

Run `adk web` from the parent directory of the agent package (the package needs an `__init__.py` with `from . import agent`). The source also shows `uvx` to run Python MCP servers, and `StdioConnectionParams(server_params={...})` with `env` entries for credentials; keep such values in environment or a secret store, never in code.

> **Note (source conflict):** the source lists "Streamable HTTP and Server-Sent Events" for remote transport. In the MCP specification, Streamable HTTP is the current remote transport and the older standalone HTTP+SSE transport is deprecated in its favour. [added background; verify against the spec version you use] Also, `StdioServerParameters` and `HttpServerParameters` import paths and parameter wrappers have varied across ADK versions; check your installed version.

## Pitfalls and misconceptions
- **"MCP makes any API agent-ready."** It does not fix poorly shaped APIs or unreadable formats.
- **"MCP replaces function calling."** It standardises discovery and transport; the model still emits tool calls.
- **Over-exposing tools.** Every tool you expose is attack surface and prompt tokens. Use `tool_filter` and least privilege.
- **Untrusted servers.** A malicious server can return poisoned tool descriptions or results (prompt injection) [added background]. Vet servers, pin versions, authenticate, and apply [18 Guardrails](../05-Agentic-AI-Design-Patterns/18-guardrails-safety-patterns.md).
- **Credentials in config.** Pass secrets via environment or a secret manager.
- **Confusing MCP with A2A.** MCP connects an agent to tools and data; A2A connects agents to agents ([15](../05-Agentic-AI-Design-Patterns/15-inter-agent-communication-a2a.md)).
- **Unhandled failures.** Servers can be down or tools can fail; surface errors to the model and plan fallbacks ([12](../05-Agentic-AI-Design-Patterns/12-exception-handling-and-recovery.md)).

## Interview questions
1. **What problem does MCP solve?** The N x M custom-integration problem: a standard client-server protocol so tools and data sources are written once and reused by any compliant LLM app.
2. **MCP vs function calling?** Function calling is the model-to-app request mechanism, vendor-specific, tools fixed per request; MCP standardises discovery and communication with reusable servers.
3. **Name the three MCP primitives.** Tools (actions), resources (data), prompts (templates).
4. **What transports does MCP use?** STDIO for local processes; HTTP-based (Streamable HTTP, previously HTTP+SSE) for remote.
5. **Security concerns?** Authentication and authorisation, least-privilege tool exposure, trust in third-party servers, prompt injection through tool output, secret handling.

## Recap
- MCP = open client-server protocol for tools, resources and prompts.
- Dynamic discovery enables reusable servers and no redeploy for new tools.
- Complements, not replaces, function calling.
- Quality of the underlying API and data format still decides usefulness.
- Local servers over STDIO; remote over HTTP.
- Secure it: authn/authz, tool filters, vetted servers.
- Related: [05 Tool use](05-tool-use.md), [06 Planning](06-planning.md) (Deep Research can use MCP tools), [14 RAG](../05-Agentic-AI-Design-Patterns/14-knowledge-retrieval-rag.md), [15 A2A](../05-Agentic-AI-Design-Patterns/15-inter-agent-communication-a2a.md).

## Sources
- AIDesign/Chapter 10_ Model Context Protocol (MCP).docx (sections "MCP Pattern Overview", "MCP vs. Tool Function Calling", "Additional considerations for MCP", "Practical Applications", "Hands-On Code Example with ADK", "At a Glance")
