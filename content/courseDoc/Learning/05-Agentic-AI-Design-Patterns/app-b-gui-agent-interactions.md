# Appendix B: GUI and real-world agent interactions

## Why it matters
Many systems have no API, or the API does not cover what a user can do in the UI. Agents that see a screen and drive a mouse and keyboard can automate those systems, at the cost of speed, reliability and a much larger attack surface. Agents that use cameras and microphones extend the same idea to the physical world.

## Core ideas
- **Agent-Computer Interface (ACI)**: the layer that lets a model perceive and operate a computer through its GUI.
- **Computer use / GUI agent**: takes screenshots, interprets elements, and issues clicks, typing, scrolling, dragging.
- **DOM-based browser agent**: works with the page's Document Object Model through a library instead of pixels (the source names Browser Use, an open-source library).
- **Multimodal real-world agent**: takes camera, microphone and voice input and responds in real time. Source examples: Google Project Astra and Gemini Live, OpenAI GPT-4o with a Realtime API, Microsoft Seeing AI (describes surroundings for blind or low-vision users).
- **Vibe coding**: describing the desired outcome conversationally and iterating with an AI coding assistant instead of specifying the implementation (see [app-g-coding-agents.md](app-g-coding-agents.md)).

## How it works
The GUI loop (source, four stages):
1. **Visual perception**: capture a screenshot.
2. **GUI element recognition**: identify buttons, fields, labels, banners.
3. **Contextual interpretation**: map elements to the task (a magnifier means search; radio buttons mean a choice) and plan.
4. **Dynamic action and response**: act, then re-observe; handle loading states, pop-ups and errors.

```mermaid
flowchart LR
    S[Screenshot / DOM snapshot] --> M[Model: interpret and plan next action]
    M --> H{Risky action?}
    H -- yes --> U[Ask user to confirm]
    U --> A
    H -- no --> A[Action: click / type / scroll]
    A --> E[Computer or browser]
    E --> S
```

Products named in the source (descriptions per source; product status may have changed): OpenAI Operator and ChatGPT Agent (browse, run code, use third-party apps; the source says it requires explicit user authorisation for some action classes and ships with a system card), Google Project Mariner (research prototype in Chrome), Anthropic Computer Use (Claude controls a desktop through screenshots plus mouse and keyboard), Browser Use (DOM library).

The source figure for this appendix is a simple two-box diagram of a Web Browser exchanging data with an Agent in both directions; it carries no extra information and was not copied.

## Example
Skeleton of a screenshot-driven loop with a confirmation gate. `observe`, `decide` and `execute` are placeholders for your screen-capture, model and input-control code.

```python
SENSITIVE = {"submit_payment", "delete", "send_email", "change_password"}

def gui_agent(goal, observe, decide, execute, confirm, max_steps=25):
    history = []
    for step in range(max_steps):
        screen = observe()                       # screenshot or DOM snapshot
        action = decide(goal, screen, history)   # {"type": "click", "target": ..., "intent": ...}
        if action["type"] == "done":
            return history
        if action.get("intent") in SENSITIVE and not confirm(action):
            history.append({"blocked": action}); continue
        result = execute(action)                 # click/type/scroll
        history.append({"action": action, "result": result})
    raise TimeoutError("step budget exhausted")  # bounded loop
```

## Figure

![Web Browser and Agent exchanging arrows in both directions](assets/gui-agent-browser-loop.png)

The diagram shows a Web Browser and an Agent with arrows in both directions inside one box. The agent perceives the page and acts on it, and the page changes in response. Learning point: a GUI agent works in a closed perceive-act loop with the interface itself, so every action changes what it sees next.

## Pitfalls and misconceptions
- **Screen content is untrusted input.** A web page or document on screen can contain instructions aimed at the agent (indirect prompt injection). Isolate the agent in a sandbox or VM, use least-privilege accounts, and require confirmation for sensitive actions ([18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md), [13-human-in-the-loop.md](13-human-in-the-loop.md)) [added background].
- **Fragile and slow.** UI changes, pop-ups, CAPTCHAs and latency break GUI agents; prefer an API or MCP tool when one exists ([10-model-context-protocol-mcp.md](10-model-context-protocol-mcp.md)).
- **Non-idempotent clicks.** A retried "Submit" can duplicate orders ([12-exception-handling-and-recovery.md](12-exception-handling-and-recovery.md)).
- **Screens capture secrets.** Screenshots can include passwords, personal data or tokens; control what is sent to the model [added background].
- **Real-time and embodied agents add privacy issues** (always-on cameras and microphones).
- **Vibe coding is not a spec.** Fast for prototypes; production code still needs review, tests and security checks.
- **Marketing claims.** The appendix describes vendor products; capabilities, names and safety measures change quickly, so verify against current vendor documentation.

## Interview questions
1. **When would you use a GUI agent instead of an API integration?** When no API exists or covers the needed function, or for legacy systems; otherwise APIs are faster, cheaper and more reliable.
2. **What are the main risks of computer-use agents?** Prompt injection from on-screen content, unintended irreversible actions, credential exposure, and unreliable perception.
3. **Screenshot-based vs DOM-based browser control?** Screenshots work on any UI but are slower and less exact; DOM access is precise and fast but limited to web pages.
4. **How would you make a GUI agent safe to deploy?** Sandboxed session, least privilege, allow-listed sites, confirmation on sensitive actions, step and time budgets, full action logs.
5. **What is vibe coding?** Conversational, outcome-first development with an AI assistant, iterating on its output.

## Recap
- GUI agents loop: perceive, recognise, interpret, act, re-observe.
- They bypass missing APIs but are slower, brittle and riskier.
- DOM-based libraries give web agents precise control.
- Real-world agents add voice, camera and real-time multimodality.
- Sandbox, least privilege and human confirmation are essential.
- Prefer APIs or MCP tools when available.
- Related: [05-tool-use.md](05-tool-use.md), [13-human-in-the-loop.md](13-human-in-the-loop.md), [18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md).

## Sources
- AIDesign/Appendix B - AI Agentic Interactions_ From GUI to Real world environment.docx (sections "Interaction: Agents with Computers", "Interaction: Agents with the Environment", "Vibe Coding", "Key takeaways")
- The sandboxing, secrets and idempotency notes and the code skeleton are [added background].
