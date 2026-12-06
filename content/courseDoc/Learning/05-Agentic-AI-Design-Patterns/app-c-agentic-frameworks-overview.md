# Appendix C (with D): Agentic frameworks overview and AgentSpace

This document merges Appendix C (frameworks overview) and Appendix D (building an agent with AgentSpace). Appendix D is a short, UI-walkthrough chapter marked "on-line only" in the source, so it is covered as one section here and no separate `app-d` file exists.

## Why it matters
Choosing a framework is choosing an abstraction level: how much control flow you write yourself versus how much the framework imposes. A wrong choice shows up as either boilerplate (too low-level) or fighting the framework (too opinionated). The patterns in this module (chaining, routing, reflection, multi-agent) can be built in any of them.

## Core ideas
- **LangChain**: components and the LangChain Expression Language (LCEL), which pipes steps together, `chain = prompt | model | output_parser`. Suited to linear, acyclic flows: simple RAG, summarisation, extraction.
- **LangGraph**: library on top of LangChain that models a workflow as a **graph of nodes and edges** with an explicit **state** object and support for **cycles** (loops, retries, tool loops). Suited to multi-agent supervisors, plan-and-execute, and human-in-the-loop waits.
- **Google ADK (Agent Development Kit)**: opinionated multi-agent framework with built-in agent types (`LlmAgent`, `SequentialAgent`, `ParallelAgent`) and implicit session and state management.
- **CrewAI**: team metaphor. **Agents** (role, goal, backstory), **Tasks** (description, expected output, assigned agent), **Crew** running a **Process** (sequential or hierarchical with a manager).
- **Others (source)**: Microsoft AutoGen (conversation-driven multi-agent, less predictable paths), LlamaIndex (data ingestion and retrieval for RAG), Haystack (production search pipelines), MetaGPT (SOP-driven software-company roles), SuperAGI (lifecycle management, monitoring), Semantic Kernel (Microsoft SDK with plugins and planners, .NET and Python), Strands Agents (AWS lightweight model-driven SDK with MCP support).

| | LangChain | LangGraph |
|---|---|---|
| Abstraction | Chain (LCEL) | Graph of nodes |
| Flow | Linear (acyclic) | Cyclic |
| State | Generally stateless per run | Explicit, persistent state |
| Use | Predictable sequences | Dynamic, stateful agents |

## How it works
Spectrum from fine control to high-level convention:

```mermaid
flowchart LR
    A[LangChain: components + LCEL] --> B[LangGraph: stateful graph, you wire nodes/edges]
    B --> C[ADK: pre-built agent types, delegation]
    C --> D[CrewAI: roles, tasks, process]
```

Decision guide:
1. Fixed A to B to C sequence, no loops: LCEL chain.
2. Needs loops, retries, tool use with reflection, explicit state, human pause points: LangGraph.
3. Team of agents with delegation and managed sessions, on Google Cloud: ADK.
4. Role-playing crew with a simple sequential or manager process: CrewAI.
5. Data retrieval is the hard part: LlamaIndex or Haystack.
6. Need an A2A or MCP connection: check each framework's support ([15-inter-agent-communication-a2a.md](15-inter-agent-communication-a2a.md), [10-model-context-protocol-mcp.md](10-model-context-protocol-mcp.md)).

## Example
Parallel fan-out and fan-in in LangGraph (from the source, tidied; `llm` is a chat model you must define). This is the parallelisation pattern ([03-parallelization.md](03-parallelization.md)).

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    topic: str
    joke: str
    story: str
    poem: str
    combined_output: str

def call_llm_1(state: State): return {"joke":  llm.invoke(f"Write a joke about {state['topic']}").content}
def call_llm_2(state: State): return {"story": llm.invoke(f"Write a story about {state['topic']}").content}
def call_llm_3(state: State): return {"poem":  llm.invoke(f"Write a poem about {state['topic']}").content}
def aggregator(state: State):
    return {"combined_output": f"STORY:\n{state['story']}\n\nJOKE:\n{state['joke']}\n\nPOEM:\n{state['poem']}"}

g = StateGraph(State)
for name, fn in [("call_llm_1", call_llm_1), ("call_llm_2", call_llm_2),
                 ("call_llm_3", call_llm_3), ("aggregator", aggregator)]:
    g.add_node(name, fn)
for n in ("call_llm_1", "call_llm_2", "call_llm_3"):
    g.add_edge(START, n)          # fan out
    g.add_edge(n, "aggregator")   # fan in
g.add_edge("aggregator", END)
workflow = g.compile()
print(workflow.invoke({"topic": "cats"})["combined_output"])
```

ADK search agent (source; `google_search` is the ADK built-in tool):

```python
from google.adk.agents import LlmAgent
from google.adk.tools import google_search

agent = LlmAgent(model="gemini-2.0-flash-exp", name="question_answer_agent",
                 description="Answers questions.",
                 instruction="Respond to the query using google search",
                 tools=[google_search])
```

> **Note (source conflict):** the source imports `google_Search` (capital S) but uses `google_search`, and shows LCEL as `prompt / model / output_parse`. LCEL composes with the `|` operator (the converted text rendered it as `/`). Model names in the source are dated.

CrewAI minimal wiring (from the source, inside a `@CrewBase` class): `Crew(agents=self.agents, tasks=self.tasks, process=Process.sequential, verbose=True)`.

### Appendix D: building an agent with AgentSpace
AgentSpace (Google Cloud, reached from the Cloud Console under "AI Applications") is described as an enterprise platform with:
- **Unified enterprise search** across documents, email and databases, powered by Gemini.
- **Agents** that reason, plan and run multi-step tasks (for example research, compile a cited report, produce an audio summary).
- An **enterprise knowledge graph** mapping people, documents and data, with a Google Cloud knowledge graph option and a private one.
- **Agent Designer**: a no-code UI to create agents, pick a prompt from a prompt gallery or write your own, and connect services (the source lists Calendar, Gmail, Workday, Jira, Outlook, ServiceNow).
- Datastores, a web interface, analytics, role-based access control and encryption.
- Multi-agent collaboration over the A2A protocol.

![AgentSpace configuration page with Google Cloud and Private Knowledge Graph toggles](assets/agentspace-knowledge-graph-config.png)

The screenshot shows the Configurations page of an app named "Agent test" with a Knowledge Graph tab and two toggles: "Enable Google Cloud Knowledge Graph" (off) and "Enable Private Knowledge Graph" (on, with a note that regeneration can take up to 24 hours). The other source screenshots are covered in the walkthrough below.

#### Screenshot walkthrough
The source images are in the order below. Labels are copied only from what is visible; the source text does not give more detail than this.

1. **Choose an app type.** A "Which app type do you want to build?" page under "Search and assistant" offers two cards: "Agentspace" (marked Preview; described as an enterprise-compliant search and assistant tool powered by Gemini, for finding answers in company data, automating content creation and running tasks with connected apps) and "Custom search (general)" (tailored search over structured catalogs, unstructured content, connectors such as Google Workspace, and public sites). Each has a Create link. Pick Agentspace for this appendix.

![App type selection page with Agentspace (Preview) and Custom search (general) cards](assets/agentspace-app-type-selection.png)

2. **Prompt gallery.** Breadcrumb "Apps > Agent test > Prompt gallery". Tabs: All, Google-made (selected), Our prompts, plus a "New prompt" button. The table lists Name, Status, Display name, Title and Icon. Visible Google-made entries include goog_analyze_data (Analyze Data), goog_book_time_off, goog_chat_with_content, goog_chat_with_documents, goog_create_jira_ticket, goog_deep_research, goog_draft_email, goog_explain_technical_documentation, goog_find_information, goog_generate_code, goog_generate_image and goog_generate_marketing_copy. Most show Enabled; goog_draft_an_email shows Disabled.

![Prompt gallery listing Google-made prompts with status](assets/agentspace-prompt-gallery.png)

3. **Create your own prompt.** The "Create prompt" form has required fields Name (example "write"), Display name ("writing assistant"), Title ("My personal writing assistant") and Description ("Help me to write concise sentences"). Prompt type is "User query"; the User query field holds "You are a writing assistant who helps me to write concise sentences". Activation behavior is "New session", there is an Icon field and an Enabled toggle (on).

![Create prompt form with name, display name, title, description, prompt type and activation behavior](assets/agentspace-create-prompt-form.png)

4. **Add an action (connect a service).** "Add an action" is a two-step flow: 1 Source, 2 Configuration. Step 1, "Connect a service for your action", shows Google sources (Calendar, Google Gmail) and third-party sources (Workday, Jira, Outlook, ServiceNow), each with a Connect link. The configuration step (2) is not shown in the source.

![Add an action page listing Google and third-party sources with Connect links](assets/agentspace-add-action-sources.png)

5. **Use the agent.** The end-user page "Google Agentspace" greets "Hello, student" with a box "Search your data and ask questions", a Sources button, a plus button and a send arrow. This is where the prompts and connected actions are used.

![Google Agentspace chat home with a search-and-ask box and Sources button](assets/agentspace-chat-home.png)

Learning point: Agent Designer is configuration, not code. The pieces are an app, reusable prompts (ready-made or your own), connected services that let the agent act (read or write Jira, Gmail and so on), and a knowledge source. Each connected service widens what the agent can do and therefore needs least-privilege access and an owner (see doc 18). The screenshots do not show authentication or permission screens, so those steps are not described here.

Product names and UI change often (Google has since rebranded and reorganised some of these offerings [added background]); the appendix is a snapshot, so verify against current Google Cloud documentation.

## Pitfalls and misconceptions
- **Using a graph framework for a straight line.** LangGraph adds state-management overhead you may not need.
- **Using a linear chain for a loop.** If the agent must retry or reflect, you will rebuild a graph by hand.
- **Role-play frameworks hide control flow.** Harder to debug; confirm what runs and in what order.
- **Conversation-driven systems (AutoGen-style) may not converge** without careful prompt and termination design (source).
- **Framework lock-in.** Keep prompts, tools and evaluation sets framework-independent; use MCP for tool portability.
- **No-code agent builders** do not remove the need for evaluation, access control and guardrails ([18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md), [19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md)).
- **The overview is an opinionated comparison**, not a benchmark; there are no performance numbers in the source.

## Interview questions
1. **LangChain vs LangGraph?** LangChain chains are linear and mostly stateless; LangGraph adds cyclic graphs and explicit persistent state, enabling loops, retries and multi-agent control.
2. **When pick CrewAI over LangGraph?** When a role-based team with a simple sequential or manager process fits; LangGraph when you need precise control of state and branching.
3. **What does ADK's `SequentialAgent` do?** Runs sub-agents in a guaranteed order, sharing session state.
4. **What is a state object in LangGraph?** A typed structure passed between nodes and updated by each, which supports resumption and human-in-the-loop.
5. **What is Agent Designer?** AgentSpace's no-code UI for creating agents with prompts and connected services.

## Recap
- Frameworks sit on an abstraction spectrum from components to opinionated teams.
- LangChain: linear. LangGraph: stateful cyclic graphs. ADK and CrewAI: higher-level multi-agent orchestration.
- Others specialise: LlamaIndex/Haystack (retrieval), MetaGPT (SOP software teams), AutoGen (conversation), Semantic Kernel (enterprise SDK), Strands (lightweight).
- Pick by control-flow shape and where the hard part of the problem lies.
- AgentSpace packages enterprise search, knowledge graph and no-code agents on Google Cloud.
- Keep prompts, tools and evals portable.
- Related: [01-prompt-chaining.md](01-prompt-chaining.md), [03-parallelization.md](03-parallelization.md), [07-multi-agent-collaboration.md](07-multi-agent-collaboration.md), [15-inter-agent-communication-a2a.md](15-inter-agent-communication-a2a.md).

## Sources
- AIDesign/Appendix C - Quick overview of Agentic Frameworks.docx (sections "LangChain", "LangGraph", "Google's ADK", "Crew.AI", "Other agent development framework", "Conclusion")
- AIDesign/Appendix D - Building an Agent with AgentSpace (on-line only).docx (sections "Overview", "How to build an Agent with AgentSpace UI"; image5)
- Decision guide and the lock-in note are [added background].
