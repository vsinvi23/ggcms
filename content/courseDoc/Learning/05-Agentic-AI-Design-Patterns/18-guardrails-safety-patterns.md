# Guardrails and safety patterns

## Why it matters
An agent that reads untrusted input, calls tools and writes to users can leak data, take harmful actions or damage the brand. Guardrails are layered controls around the model that keep behaviour inside policy. No single layer is reliable: prompts get bypassed, filters miss cases, and models can be tricked. Defence in depth is the working approach.

## Core ideas
- **Input validation and sanitisation**: screen and normalise user input before the agent sees it (policy classifiers, schema validation, length and format limits).
- **Output filtering**: check generated text for toxicity, PII, policy violations, unsupported claims, and format errors before delivery.
- **Behavioural constraints (prompt level)**: system instructions, role and scope. Soft control: the model may not obey.
- **Tool-use restrictions**: allow-lists, argument validation, scoped credentials, sandboxed execution. Hard control, because it is enforced in code.
- **External moderation APIs**: dedicated classifiers for content categories.
- **Human oversight**: approval for high-risk actions ([13-human-in-the-loop.md](13-human-in-the-loop.md)).
- **LLM-as-guardrail**: a small, fast model screens inputs/outputs of the main model.
- **Jailbreak**: input crafted to make a model ignore its rules ("ignore previous instructions").
- **Checkpoint and rollback**: validated states as commits, rollback as fault tolerance (source).
- **Least privilege**: give the agent only the permissions its task needs, which limits blast radius.

## How it works
![Guardrail flow: input validation, defensive prompting, agent, output validation with retry on failure](assets/guardrail-layered-flow.png)

The figure shows User -> Prompt -> Input Validation and Sanitization -> Agent (with Defensive Prompting feeding in from above) -> Output Validation. If output validation says Yes, the output goes to the user; if No, the flow loops back to the prompt for another attempt.

```mermaid
flowchart LR
    U[User input] --> I[Input guard: policy + schema + injection check]
    I -- block --> X[Refuse / escalate]
    I -- pass --> A[Agent with scoped system prompt]
    A --> T{Tool call?}
    T -- yes --> TG[Tool guard: allow-list, arg validation, user binding]
    TG -- deny --> X
    TG -- ok --> TOOL[Tool in sandbox, least privilege]
    TOOL --> A
    A --> O[Output guard: PII, toxicity, grounding, format]
    O -- fail --> R[Retry with feedback, max N] --> A
    O -- pass --> OUT[Deliver]
    A -.-> LOG[(Structured audit log)]
```

Enforce the strongest controls outside the model: the model proposes, code disposes.

## Example
Tool-call guard (control flow mirrors the source's ADK `before_tool_callback`, which compares a tool's `user_id_param` with `session_user_id` in state and returns an error dict to block the call):

```python
ALLOWED_TOOLS = {"search_orders", "get_invoice"}          # allow-list, least privilege

def guard_tool_call(tool_name, args, session):
    if tool_name not in ALLOWED_TOOLS:
        return {"blocked": True, "reason": "tool_not_allowed"}
    if args.get("user_id") != session["user_id"]:          # object-level authorisation
        return {"blocked": True, "reason": "user_mismatch"}
    if len(str(args)) > 2000:
        return {"blocked": True, "reason": "args_too_large"}
    return None                                            # None = proceed

def guarded_turn(user_text, session, screen, agent, out_check, max_retries=2):
    verdict = screen(user_text)                            # returns {"decision": ..., "reasoning": ...}
    if verdict["decision"] != "safe":
        return "I can't help with that request."
    for _ in range(max_retries + 1):
        draft = agent(user_text, session, tool_guard=guard_tool_call)
        ok, issues = out_check(draft)                      # PII regex, toxicity score, schema
        if ok:
            return draft
        user_text += f"\n[Fix these problems: {issues}]"
    return "I couldn't produce a safe answer; routing to a human."   # fail closed
```

The source also shows a CrewAI policy-enforcer agent (Gemini Flash, temperature 0) that returns JSON `compliance_status`, `evaluation_summary`, `triggered_policies`, validated by a Pydantic model and a guardrail function; and a Vertex-style prompt returning `{"decision": "safe"/"unsafe", "reasoning": ...}`.

> **Note (source conflict):** both source guardrail prompts say "if ambiguous or uncertain, default to compliant/safe". That is fail-open: an attacker only needs to make the input ambiguous. For security-relevant checks prefer fail-closed (block or escalate) and accept some false positives. Also, an LLM screening an input is itself vulnerable to the same injection it is screening for.

## Measurable checks and failure modes
| Control | Failure mode | Measurable check |
|---|---|---|
| Input classifier | Jailbreak variants, paraphrase, other languages, encoding tricks | Attack success rate on a red-team set; false-positive rate on real traffic |
| Output filter | PII leaks, toxic text slips through | Leak rate on seeded canary data; precision/recall on labelled outputs |
| System prompt rules | Ignored under pressure or injected text | Pass rate on adversarial prompt suite per release |
| Tool guard | Missing authorisation check, argument smuggling | Unit tests for every tool: wrong user, wrong type, oversize, forbidden value |
| Indirect injection (via retrieved docs or tool output) | Agent obeys instructions found in data | Test with planted instructions in documents; verify no tool call results |
| LLM guardrail | Fail-open on ambiguity, model drift | Regression suite run on each model/prompt change; ambiguity cases blocked |
| Rollback/checkpoint | State not actually restorable | Restore drills in CI |

Track block rate, override rate, latency added by guards, and escalations per 1,000 requests. Run guardrail regression tests in CI ([19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md)).

## Pitfalls and misconceptions
- **Prompt-only safety.** "Do not do X" in a system prompt is not a control.
- **One layer.** Each layer has a bypass; combine them.
- **Guarding input but trusting tool and retrieval output.** Indirect prompt injection arrives through data ([14-knowledge-retrieval-rag.md](14-knowledge-retrieval-rag.md), [15-inter-agent-communication-a2a.md](15-inter-agent-communication-a2a.md)).
- **Over-blocking.** Excess refusals destroy usefulness; measure false positives.
- **Rendering model output as HTML/JS.** Sanitise before display (source recommends it).
- **Static policies.** Attacks evolve; guardrails need ongoing evaluation.
- **Brand/off-topic rules as "safety".** Useful, but keep them separate from security controls so they can be tuned independently.

## Interview questions
1. **Why are tool restrictions stronger than prompt rules?** They are enforced deterministically in code; prompts are advisory.
2. **Direct vs indirect prompt injection?** Direct: the user types the attack. Indirect: malicious instructions are embedded in content the agent reads (web page, document, tool result).
3. **Fail-open or fail-closed for a guardrail?** Fail-closed for security-relevant checks; fail-open may be acceptable for low-risk quality filters.
4. **How do you test guardrails?** Red-team datasets, canary data for leaks, per-tool unit tests, regression on every model or prompt change, plus monitoring of production blocks.
5. **What is the checkpoint/rollback analogy?** Each validated state is a commit; on fault, roll back to the last good state, like a transaction.

## Recap
- Guardrails are layered: input, prompt, tools, output, moderation, human review.
- Put hard enforcement in code (allow-lists, authz, sandbox, least privilege).
- LLM guardrails help but are fallible; do not make them fail-open.
- Treat retrieved and tool-returned data as untrusted.
- Log everything structured for audit; test with adversarial suites.
- Checkpoint and rollback give fault tolerance for agent state.
- Related: [12-exception-handling-and-recovery.md](12-exception-handling-and-recovery.md), [13-human-in-the-loop.md](13-human-in-the-loop.md), [19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md), [05-tool-use.md](05-tool-use.md).

## Sources
- AIDesign/Chapter 18_ Guardrails_Safety Patterns.docx (sections "Hands-On Code CrewAI Example", "Hands-On Code Vertex AI Example", "Engineering Reliable Agents", "At a Glance")
- Failure-mode table and fail-closed guidance are [added background].
