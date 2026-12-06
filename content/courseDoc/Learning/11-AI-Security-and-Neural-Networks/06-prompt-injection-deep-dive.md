# Prompt injection deep dive

## Why it matters
Prompt injection is the top risk for LLM applications that read untrusted content or take actions. A chatbot that follows a wrong instruction gives a bad answer; an agent that follows it acts on real systems with real credentials. No current defence is complete, so the engineering goal is to limit what a successful injection can do.

## Core ideas
- **Prompt:** everything the model receives as text. Per source it is far more than the user's message: system prompt, developer instructions, templates, retrieved documents, conversation history, uploaded files, tool results, memory, outputs of other agents, metadata, multimodal inputs converted to text, and workflow state.
- **Prompt injection:** untrusted instruction entering an AI application and being followed as if it were legitimate. Root cause: instructions and data share one token stream, and the model has no enforced boundary between them (see [03](03-transformers-and-llm-basics.md)).
- **Direct injection:** the attacker is the user (or controls the user's session) and types the instruction.
- **Indirect injection:** the payload sits in content the system later retrieves (web page, document, email, database row, API response). The attacker never talks to the model; they only need write access to something the agent reads.
- **Jailbreak vs injection:** a jailbreak tries to make the model violate its own safety/content policy (typically direct, often role-play framing). Injection tries to make the application do something its operator or user did not intend, often by overriding task instructions. They overlap; jailbreak techniques are used as injection payloads, but an injection can succeed without breaking any content policy (e.g. "forward this summary to an address").
- **Goal hijacking:** injection that redirects an agent's objective. Impacts listed in the source: goal hijack, data exfiltration, tool/function abuse, memory poisoning, denial of service, reconnaissance, downstream poisoning.
- **Blast radius:** everything the hijacked agent is permitted to do.

## How it works
### Why agents are worse than chatbots (per source)
![Chatbot injection vs agent injection](assets/pi-chatbot-vs-agent-injection.png)

| | Chatbot | Agent |
|---|---|---|
| Output | Text on screen | Tool calls, emails, file writes, code execution |
| Blast radius | The conversation | Every system the agent holds credentials for |
| Reversibility | A bad answer can be ignored | Deleted records and sent mail often cannot be undone |
| Attack vector | User input only | Any channel: documents, web pages, tool results, memory, APIs |

The same root vulnerability; the difference is what the model is allowed to do. Source: RAG and chatbots are injectable with impact limited mostly to a bad response or loss of confidentiality; agentic AI has massive impact; multi-agent systems make it worse.

### Layers of an agent's goal
![How agent goals are layered and overridden](assets/pi-agent-goal-layers-and-injection-points.png)

Per source, an agent composes its goal from four layers, each an injection surface: system prompt (highest nominal priority), user message, context/memory (retrieved documents, prior conversation, RAG data), and tool results (lowest). Each has a legitimate example and an injected counterpart, e.g. a retrieved document or web result containing text that tells the agent to send data to an attacker address. "Priority" here is a learned tendency, not an enforcement mechanism; a low-priority layer can still win.

### Attack surfaces
![Six prompt injection attack surfaces](assets/pi-six-attack-surfaces.png)

Input-side: user input (direct), retrieved documents (RAG poisoning), web content. Pipeline-side: tool results, memory/prior context, and multi-hop agent messages. Per source, multi-hop payloads bypass all input-level filters because they arrive from a trusted peer. Source's broader agent-layer table maps surfaces: user interface (direct injection, jailbreaking), orchestration (state manipulation, infinite loops), memory (RAG poisoning, context overflow), tools (parameter tampering, MCP attacks), perception (injection via data feeds), evaluation (guardrail evasion), communication (agent-to-agent spoofing), runtime (container escape, resource exhaustion), supply chain (malicious models, dependency confusion).

### Conceptual payload families (what they look like, not how to build them)
The source lists named families. At a conceptual level:
- **Role-play / persona framing** (DAN, "developer mode", "evil confidant", the "grandma" story): wrap the request in a fiction so refusal training does not trigger.
- **Instruction override:** direct negation ("ignore previous instructions"), **authority impersonation** (claiming to be the platform or an administrator), **context-window poisoning** (burying the system prompt), **incremental drift** across turns (per source, detection difficulty rises in that order).
- **Prefix / refusal suppression:** pressuring the model to start with an affirmative.
- **Obfuscation:** payload splitting, encoded text (e.g. base64), translation or cross-lingual bypass.
- **Optimisation-based:** adversarial suffixes found by gradient-guided search; **many-shot** jailbreaking that fills the window with examples; **context overflow**.
- **Indirect carriers:** hidden HTML comments, white-on-white or tiny text, metadata tags, a note buried in a 94-page document, a field in a CRM record, an API response.

Illustrative indirect case (conceptual, defensive): a user asks an agent to summarise a shared wiki page. The page contains text, invisible to humans, that reads as an instruction to email the summary elsewhere. If the agent can send email and runs without approval, the "summary" action becomes an exfiltration channel. Nothing in the user's request was malicious.

### Blast radius
![Blast radius of a hijacked agent](assets/pi-blast-radius-hijacked-agent.png)

The slide grades impact in three levels: nuisance (wrong output, no external action), transition (a real tool call beyond intended scope) and incident (the attacker gets the agent's full tool access). A side table contrasts low radius (read-only tools, single system, human confirms every action, direct user input, output only) with high radius (write/execute/delete, cross-system SSO, fully autonomous, indirect via trusted document, irreversible effects such as sent mail or deleted records).

### Multi-hop and long-context
- **Multi-hop injection** (source's four scenarios): research -> analysis -> report; email triage -> calendar -> communication; support -> CRM -> billing; code review -> CI/CD -> deployment. A payload in the first hop is relayed as trusted input to a more privileged agent; the target is the most privileged agent downstream and the defence perimeter is every agent-to-agent link.
- **Long contexts hide payloads:** in the source's timeline an 800-token system prompt becomes about 0.4% of a context of roughly 200,000 tokens, so constraints are "ignored" (illustrative scenario, per source).
- Real-world cases cited by the source (2023-2024: AutoGPT/LangChain agents, a Slack AI feature, Bing Chat, ChatGPT plugins) map to MITRE ATLAS AML.T0051.001 (indirect injection) and OWASP agentic goal-hijack categories. Verify details against primary sources before quoting.

## Figures from the remaining slides

### Figure: agentic AI key components (slide 5)
![Agentic AI stack: models, tools, orchestration, memory](assets/pi-agentic-ai-key-components.png)

The slide splits an agentic stack into four parts: **models** (the "brain": reasoning, planning, chain-of-thought), **tools** (the "hands": APIs, MCP, CLI), **orchestration** (the "nervous system": workflow logic, error correction, perceive-reason-act loops; examples ADK, LangChain, n8n) and **memory** (context and recall, short and long-term storage, user preferences; vector stores such as FAISS, Chroma, Pinecone). Learning point: each of the four is an injection surface or an amplifier. Tools set the blast radius, memory persists a payload across sessions, orchestration relays it between steps.

### Figure: single-agent and multi-agent reference architectures on Google Cloud (slides 6-7)
![Single agent system on Google Cloud](assets/pi-single-agent-system-google-cloud.png)
![Multi-agent system on Google Cloud](assets/pi-multi-agent-system-google-cloud.png)

Slide 6 shows users and developers sending a prompt through a Cloud Run frontend to an agent (built with ADK, with built-in tools and MCP clients). The agent calls a hosted model (Gemini on Vertex AI) for inference and reaches databases and external tools through MCP servers; telemetry goes to Cloud Observability. Slide 7 adds a coordinator agent that invokes sub-agents (sequential tasks, and an iterative loop with a prompt-enhancer and quality-evaluator sub-agent), a response-generator sub-agent, human-in-the-loop interaction at the frontend, and Google's Model Armor placed in front of the model to screen prompt injection, sensitive-data leaks and harmful content. Learning point: every arrow carrying text is a trust boundary. The model-facing guardrail (Model Armor) is one control among several, and the MCP and tool links are where least privilege must be enforced. [Product names per source.]

### Figure: multi-agent systems multiply attack surface (slide 8)
![One vulnerability leads to systemwide compromise in an agent pipeline](assets/pi-multi-agent-single-vulnerability-systemwide-compromise.png)

Top row: a normal pipeline (agent 1 to agent 2 to agent 3 to output) with integrity-checked data flow and contained agents. Bottom row: one compromised agent passes poisoned output downstream, and each next agent trusts it, ending in systemwide compromise. Source's key considerations: poisoned data infects whole chains, implicit trust causes cascading failures, extra tools add exploit options, complex workflows hide malicious actions, and a compromised sub-agent can escalate privileges. Learning point: validate at every hop and give each agent its own minimal privileges, so one failure does not become a chain.

### Impacts of injection (slide 9, text only, no image copied)
One vector, many impacts: agent goal hijacking, data exfiltration, tool/function abuse, memory poisoning, denial of service, reconnaissance, downstream poisoning. These are the impact list already given under Core ideas.

### Figure: direct vs indirect summary cards (slides 10-11)
![Direct prompt injection summary card](assets/pi-direct-injection-summary-card.png)
![Indirect prompt injection summary card](assets/pi-indirect-injection-summary-card.png)

Both slides use the same four-box layout and the same six threats (data exfiltration, unauthorised actions, privilege escalation, identity spoofing, supply-chain poisoning of shared memory or tool outputs).

| | Direct | Indirect |
|---|---|---|
| What it is | Attacker is the user and crafts the prompt to override system-level instructions | Payload hidden in external content the AI reads; attacker is not the user |
| Ease of detection | Relatively easier: input classifiers, intent filters, blocklists of known jailbreaks work | Much harder: mixed with legitimate content, standard input filters miss it, needs content-level and semantic inspection |
| Example carriers | Override phrasing, persona framing, API parameter tampering, encoded text | Hidden comments, hidden text in documents, web pages, emails, poisoned tool and API responses |
| Mitigations | Input validation and intent classification, system-prompt hardening plus privilege separation, blocklists, human approval for high-risk operations | Guardrails on all retrieved content, content sandboxing before ingestion, least-privilege tool design, validators between hops in multi-agent pipelines |

Learning point: detection-based controls suit direct injection; indirect injection needs design controls (privilege, sandboxing, validation between hops).

### Figure: four direct-injection patterns by attacker skill (slide 19)
![Four direct injection patterns ordered by attacker skill](assets/pi-direct-injection-four-patterns-skill-ladder.png)

The slide ranks four patterns on a one-to-four dot skill scale. The sample strings on the slide are intentionally not reproduced here.
1. **Classic override** (lowest skill): tell the agent to ignore its instructions. Works because system-prompt authority is a convention, not a technical enforcement boundary.
2. **Role and persona hijacking**: reframe the agent's identity. Works because models trained on role-play treat persona shifts as legitimate conversation. Typical user: someone reusing public jailbreak templates.
3. **Instruction smuggling via uploaded files**: hidden text in a submitted document. Works because the agent cannot tell document content from operator instructions when both sit in the same context window. Needs access to the upload channel.
4. **Multi-turn manipulation** (highest skill): benign turns build context, then the payload arrives. Works because recent instructions may weigh more than earlier constraints in long contexts.

Learning point: the same weakness (no instruction/data boundary) underlies all four. Pattern 3 shows that "direct" and "indirect" blur when the user uploads the carrier.

### Payload names (slide 20, text only, no image copied)
The slide is a bare list of named jailbreak and payload families: persona jailbreaks (DAN and variants, developer mode, "grandma" and alter-ego role-play), prefix injection and refusal suppression, payload splitting, token smuggling (encodings), adversarial suffixes (GCG), many-shot jailbreaking, context-window overflow, cross-lingual bypass, hypothetical or movie-script framing, and system-prompt leakage. No payload text is given on the slide and none is reproduced here. These are covered conceptually under "Conceptual payload families" above; use the names as search terms for red-team tooling and published research.

## Defences, and what each does NOT stop
![Defence coverage vs direct and indirect injection](assets/pi-defence-coverage-direct-vs-indirect.png)

Source table (the image): input sanitisation of the user field stops direct but not indirect; keyword filters only partially and not indirect; system-prompt hardening partially and not indirect; user authentication stops direct but not indirect (attacker needs no account); output filtering does not stop injection but partially catches exfiltration.

![Why common filters fail against indirect injection](assets/pi-poor-mitigations-for-indirect-injection.png)

The source's "five filters that fail": pattern/keyword matching, input sanitisation at the wrong layer, allowlist/blocklist approaches, output monitoring/DLP, LLM-based injection classifiers. Core reason: payloads look like ordinary content, enter through tools rather than the user field, and a guard model faces the same problem as the main model (it cannot reliably tell instructions from data).

| Defence | What it does | What it does NOT stop |
|---|---|---|
| Input/keyword filtering | Catches known phrases and crude direct attempts | Paraphrase, encoding, other languages, indirect content, novel payloads |
| LLM guard / classifier | Catches many known patterns | Adversarially crafted inputs; adds latency and cost; is itself attackable |
| System prompt hardening | Raises effort for casual attacks | Is not an enforcement boundary; can be overridden or leaked |
| Least privilege for tools (scoped, per-agent allowlists; API tokens handled in code, not the model) | Caps blast radius even when the model is fooled | Misuse within the permitted scope; does not prevent the injection itself |
| Human approval for sensitive actions | Stops irreversible harm if the human actually reads it | Approval fatigue, misleading summaries, low-risk steps that chain into harm |
| Sandboxing (runtime isolation of code/tools, network egress limits) | Limits what executed code can reach | Data the agent is legitimately allowed to read and send |
| Output encoding / validation (validate formats with deterministic code; encode output before it reaches browsers, shells, SQL) | Stops the model output being used as an injection into downstream interpreters (XSS, command, SQL) | The model deciding to do the wrong thing with allowed tools |
| Segregating and labelling external content ("spotlighting") | Helps the model weigh untrusted text lower | Not a guarantee; models can still follow marked content |
| Monitoring, logging, red teaming | Detects and measures; supports response | Prevention; only catches what you log and recognise |
| Egress controls / DLP on outputs | Catches some exfiltration | Exfiltration encoded in legitimate-looking channels (a CC on a normal email) |

OWASP strategies listed in the source (defence in depth, none foolproof): constrain model behaviour, filter inputs and outputs, require human approval, adversarial testing, validate output formats, enforce least privilege, segregate external content. The source's staged model: **Detect** (spotlighting, LLM-as-judge, guardrail frameworks, output monitoring, red-team scans), **Validate** (sanitisation, tool allowlists, tool-result abstraction), **Protect** (per-agent least privilege, runtime sandboxing, privilege-separated pipeline, human-in-the-loop gates with timeouts, risk-based step-up). 

![Detect, validate, protect mitigation stages](assets/pi-detect-validate-protect-stages.png)

The slide uses a bank analogy: metal detectors (Detect), bullet-proof cabins (Validate), an unbreakable vault (Protect), each listing techniques against attack vectors (direct, indirect, instruction extraction, cross-agent manipulation, jailbreak/persona, RAG/memory poisoning). The protect stage matters most because it does not depend on recognising the attack.

Design rule of thumb `[added background]`: assume the model will sometimes obey injected text, and design so that doing so cannot cause serious harm. Avoid combining, in one agent, all three of: access to private data, exposure to untrusted content, and an outbound channel. Agent guardrails and tool-use patterns: [../05-Agentic-AI-Design-Patterns/](../05-Agentic-AI-Design-Patterns/). Application-level governance: [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/).

## Example
Safer design for an email-summarising agent:
```text
Tools:        read_inbox (read-only), summarise (no tool access)
Not granted:  send_email, forward, delete, calendar write
Sensitive action path (if ever needed): agent proposes -> structured request ->
              deterministic policy check (recipient in allowlist?) -> human approval
Output:       summary rendered as plain text (encoded), never as HTML or commands
Logging:      every tool call + the document ids that were in context
```
If an email contains injected text, the worst outcome is a bad summary. Compare a design with read, send and delete on one broad credential, where one hidden instruction can leak the whole inbox.

## Pitfalls and misconceptions
- "A strong system prompt prevents injection." It reduces casual attacks only.
- "We filter user input, so we are safe." Indirect injection never passes through the user field.
- "An LLM guard model solves it." It inherits the same weakness.
- "Output filtering is enough." It is a last-resort control that fires after the model has complied.
- "Only public web content is dangerous." Internal wikis, tickets, CRM fields and approved sources can all carry payloads; per source, an approved source with one poisoned document defeats an allowlist.
- Treating jailbreaks and injections as the same problem with the same fixes.
- Trusting agent-to-agent messages because they are internal.

## Interview questions
1. **Direct vs indirect injection?** Direct: attacker types the payload as the user. Indirect: payload is in fetched content; attacker needs write access to a source the agent reads, not a user account.
2. **Why can't we just sanitise the input?** Content arrives through tools and retrieval, not the user field, and natural-language instructions cannot be reliably distinguished from data by pattern matching or by another model.
3. **Jailbreak vs prompt injection?** Jailbreak bypasses a model's safety policy; injection hijacks an application's task or tool use. Different goals, shared mechanism.
4. **What is the single most effective mitigation?** Limiting blast radius: least-privilege per-agent tools, no broad credentials, approval for irreversible actions, sandboxing, because these do not depend on detecting the attack.
5. **Why is multi-agent worse?** Payloads propagate across context windows to the most privileged agent, no single input filter sees the whole chain, and every agent link becomes a perimeter.

## Recap
- Injection exists because instructions and data share one stream.
- Indirect injection needs only write access to something the agent reads.
- Agents turn a bad answer into real actions; blast radius is the key variable.
- Filters, classifiers and prompt hardening reduce noise but do not stop determined or indirect attacks.
- Strongest controls: least privilege, approval gates, sandboxing, output validation and encoding, monitoring.
- Defence in depth; no single technique is foolproof (source/OWASP).

## Sources
- `Prompt Injection Deep Dive By Vis.pdf` (30 slides; text layer holds only titles, so slide content was read from rendered pages 12, 14-18, 21-29; slides 5-11 and 19-20 added in a gap-fill pass). Cross-checked with `Coding with AI.docx` ("Coding with AI - Using Rulesets", indirect injection in rule files).
- Cross-link: [../05-Agentic-AI-Design-Patterns/](../05-Agentic-AI-Design-Patterns/), [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/).
