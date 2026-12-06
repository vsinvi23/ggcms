# 05. Tool use (function calling)

## Why it matters
An LLM alone has static knowledge, cannot do exact arithmetic reliably, and cannot touch the outside world. Tool use lets the model request calls to external functions (APIs, databases, code interpreters, other agents), so the agent can fetch live data and take actions. It is what turns a text generator into an agent.

## Core ideas
- **Tool**: a capability exposed to the model with a name, a description, and a typed parameter schema. It may be a plain function, an API endpoint, a database query, or another agent. The book prefers the broader term "tool calling" over "function calling".
- **Function calling**: the model emits a structured request (often JSON) naming a tool and its arguments. The model does not run anything.
- **Orchestration layer / executor**: your code or framework; it parses the request, runs the real function, and returns the result.
- **Observation**: the tool result fed back to the model as context.
- **Tool description quality**: the model chooses tools from their names and docstrings, so these are effectively prompts.

## How it works
![Agent with prompt, multi-step tool calling, and a catalogue of tools: memory, database, storage, web browser, web search, agents as tool, chat, maps](assets/tool-use-proxy-tools-catalog.jpg)

The figure shows a user prompt going to an agent, which runs "multi-step tool calling" against a set of proxy tools: memory, database, storage, web browser, web search, agents as tools, chat, maps, and more.

![Simple loop: prompt to agent, agent to tools and back, then output to user](assets/tool-use-agent-tool-loop.jpg)

The second figure shows the basic loop: the agent sends calls to Tools and receives results back before producing output.

```mermaid
sequenceDiagram
  participant U as User
  participant L as LLM
  participant X as Executor (your code)
  participant T as Tool / API
  U->>L: request + tool definitions
  L->>X: tool_call {name, args}
  X->>T: run function(args)
  T-->>X: result or error
  X-->>L: tool result message
  L-->>U: final answer (or another tool_call)
```

Steps, per the source: define tools; model decides if a tool is needed; model generates the structured call; framework executes; result returns; model uses it to answer or to call another tool. The loop repeats until the model answers without a tool call.

## Example
Provider-neutral control flow. The schema shape is the common JSON-schema style; exact field names differ per SDK, so adapt to yours.

```python
import json

def get_stock_price(ticker: str) -> float:
    prices = {"AAPL": 178.15, "MSFT": 425.50}          # simulated, as in the book
    if ticker.upper() not in prices:
        raise ValueError(f"unknown ticker {ticker}")
    return prices[ticker.upper()]

TOOLS = {"get_stock_price": get_stock_price}
SCHEMAS = [{
    "name": "get_stock_price",
    "description": "Latest simulated price for a stock ticker symbol.",
    "parameters": {"type": "object",
                   "properties": {"ticker": {"type": "string"}},
                   "required": ["ticker"]},
}]

def agent(user_msg: str, call_model, max_steps: int = 5) -> str:
    messages = [{"role": "user", "content": user_msg}]
    for _ in range(max_steps):                       # bound the loop
        reply = call_model(messages, SCHEMAS)        # placeholder SDK call
        if not reply.get("tool_call"):
            return reply["content"]
        call = reply["tool_call"]
        try:
            result = TOOLS[call["name"]](**call["args"])   # validate args first in real code
        except Exception as e:
            result = f"ERROR: {e}"                   # let the model recover
        messages.append({"role": "tool", "name": call["name"],
                         "content": json.dumps(result)})
    return "step limit reached"
```

Framework forms in the book:
- LangChain: `@tool` decorator on a function, then `create_tool_calling_agent(llm, tools, prompt)` and `AgentExecutor(...)`. The prompt needs an `agent_scratchpad` placeholder.
- CrewAI: `@tool("Name")` function given to an `Agent(tools=[...])`; the tool raises `ValueError` for unknown tickers rather than returning an error string so the agent can handle the failure.
- Google ADK built-ins: `google_search`, `BuiltInCodeExecutor` (sandboxed Python for exact calculations), and Vertex AI Search (`VSearchAgent`) for enterprise datastores. The book also describes Vertex AI Extensions, which Vertex executes automatically, unlike plain function calls which the client executes.

> **Note (source conflict):** the book's first ADK snippet instantiates `ADKAgent(...)` but imports `Agent`; the second ADK example imports `Agent as ADKAgent`. Use one consistent name. Model ids in the source (`gemini-2.0-flash`) are point-in-time; check current ones.

## Pitfalls and misconceptions
- **"The model calls the API."** It only proposes a call. Your code executes it, so your code is where authorisation, validation and sandboxing belong.
- **Trusting arguments.** Model-generated arguments are untrusted input: validate types and ranges, allow-list tools, scope credentials [added background]. See [18 Guardrails](../05-Agentic-AI-Design-Patterns/18-guardrails-safety-patterns.md).
- **Prompt injection via tool results.** Retrieved web or document text can contain instructions; treat results as data [added background].
- **Poor descriptions** cause wrong tool choice. Write them like API docs with examples.
- **Too many tools** degrade selection; route first ([02 Routing](02-routing.md)) or expose a subset.
- **Errors as strings vs exceptions.** Return clear error observations so the model can retry or change plan ([12 Exception handling](../05-Agentic-AI-Design-Patterns/12-exception-handling-and-recovery.md)).
- **Unbounded loops.** Always cap steps.
- **Side-effecting tools** (send email, payments) may need human approval ([13 Human-in-the-loop](../05-Agentic-AI-Design-Patterns/13-human-in-the-loop.md)).
- Using the LLM for arithmetic when a calculator or code executor is available.

## Interview questions
1. **Walk through a function-calling round trip.** Tool schemas go with the request; model returns a structured call; executor runs it; result is appended; model continues or answers.
2. **Function calling vs tool calling?** Tool is broader: functions, APIs, DB queries, even other agents.
3. **Who executes the tool?** The orchestration layer, not the model (except managed tools such as Vertex Extensions, per the source).
4. **How do you secure tool use?** Allow-lists, least-privilege credentials, argument validation, sandboxed code execution, human approval for risky actions.
5. **How does tool use relate to MCP?** MCP standardises how tools/resources are described and discovered across servers; see [10 MCP](10-model-context-protocol-mcp.md).

## Recap
- Tools = described, typed capabilities the model can request.
- The model emits structured calls; your code executes them.
- Loop until a final answer; cap iterations.
- Descriptions are prompts; validate arguments; sandbox code.
- Return errors as observations to enable recovery.
- Related: [01 Chaining](01-prompt-chaining.md) (tools between steps), [06 Planning](06-planning.md), [07 Multi-agent](07-multi-agent-collaboration.md) (agent as tool), [10 MCP](10-model-context-protocol-mcp.md), [14 RAG](../05-Agentic-AI-Design-Patterns/14-knowledge-retrieval-rag.md).

## Sources
- AIDesign/Chapter 5_ Tool Use.docx (sections "Tool Use Pattern Overview", "Practical Applications", "Hands-On Code Example (LangChain)", "(CrewAI)", "Hands-on code (Google ADK)", "At a Glance", "Key Takeaways")
