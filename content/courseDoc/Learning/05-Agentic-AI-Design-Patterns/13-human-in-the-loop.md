# Human-in-the-loop (HITL)

## Why it matters
LLM agents are probabilistic. In domains where an error is costly (money, safety, legal, reputation) full autonomy is imprudent. HITL puts a human at defined decision points so that judgment, accountability and ethics stay with a person while the agent does the volume work.

## Core ideas
- **Human oversight**: monitoring behaviour via logs or dashboards.
- **Intervention and correction**: the agent asks for help on errors or ambiguity; the human fixes or supplies data.
- **Feedback for learning**: human labels and preferences feed improvement (for example RLHF, see [09-learning-and-adaptation.md](09-learning-and-adaptation.md)).
- **Decision augmentation**: the agent recommends, the human decides.
- **Human-agent collaboration**: split by strength; agent handles routine processing, human handles creative or negotiated parts.
- **Escalation policy**: explicit rules for when the agent must hand off.
- **Human-on-the-loop**: the human sets policy up front and monitors; the agent acts within it without per-case approval (for example a trading bot with rules "max 5% in one stock, sell on a 10% drop"). Contrast with human-in-the-loop, where a person approves individual cases.

## How it works
![Agent with a human in the loop](assets/hitl-agent-human-loop.png)

The figure shows the standard prompt -> agent -> output -> user loop, plus a two-way arrow between the agent and a "Human" node: the agent sends something to a human and receives a decision or input back.

```mermaid
flowchart LR
    U[User request] --> A[Agent]
    A --> R{Needs human?}
    R -- no --> O[Output]
    R -- yes --> Q[Review queue]
    Q --> H[Human: approve / edit / reject]
    H --> A
    H --> L[(Feedback log)]
```

Typical triggers for escalation (make them measurable):
1. **Risk**: action is irreversible or above a value threshold (refund over a limit, deleting data, sending external email).
2. **Confidence**: model or verifier score below a threshold [added background: raw LLM self-reported confidence is poorly calibrated; prefer a verifier, agreement across samples, or rule checks].
3. **Policy**: category always needs approval (legal, medical, sentencing-like decisions).
4. **Failure**: retries exhausted ([12-exception-handling-and-recovery.md](12-exception-handling-and-recovery.md)).
5. **User request**: user asks for a human or is clearly frustrated.

## Example
Approval gate around a risky tool, framework-neutral:

```python
RISKY = {"issue_refund": lambda a: a["amount"] > 100,
         "delete_record": lambda a: True}

def run_tool(name, args, tools, review_queue, audit):
    gate = RISKY.get(name)
    if gate and gate(args):
        ticket = review_queue.submit(tool=name, args=args,
                                     context=summarise_state())   # anonymise PII first
        audit.log("pending_approval", ticket.id, name, args)
        decision = ticket.wait(timeout_s=3600)                    # async in real systems
        if decision.status != "approved":
            audit.log("rejected_or_timeout", ticket.id)
            return {"status": "blocked", "reason": decision.status}
        args = decision.edited_args or args
    return tools[name](**args)
```

Design notes: on timeout the default must be **deny** (fail closed), and the approval must bind to the exact arguments shown to the human.

The source's ADK example is a technical-support agent with tools `troubleshoot_issue`, `create_ticket`, `escalate_to_human`; its prompt tells it to escalate complex issues, and a `personalization_callback` injects customer name, tier and purchases into the LLM request from session state. The escalation is only instruction-driven there; the code above makes it a hard gate.

> **Note (source conflict):** the source's callback inserts a `role="system"` content into `llm_request.contents`; Gemini content roles are normally `user`/`model`, and system instructions go in the system-instruction config. Treat that snippet as conceptual.

## Pitfalls and misconceptions
- **Scalability.** Humans cannot review millions of items; sample, threshold and tier (the source's "hybrid" approach).
- **Rubber-stamping (automation bias).** Reviewers approve whatever is shown. Measure approval rate and time-to-approve; an approval rate near 100 percent with seconds per item means the gate is decorative.
- **Reviewer expertise.** A non-expert cannot catch subtle code or legal errors.
- **Privacy.** Data shown to reviewers must be minimised or anonymised.
- **Ambiguous context handed to humans.** Escalation without a summary, history and the proposed action wastes the reviewer's time.
- **Confusing in-the-loop with on-the-loop.** Different latency, cost and risk profiles.
- **Fail-open timeouts.** An unanswered approval must not auto-approve.

## Interview questions
1. **HITL vs human-on-the-loop?** In-the-loop: a human approves or edits individual decisions. On-the-loop: a human sets policy and monitors; the system acts autonomously within it.
2. **How do you decide what to escalate?** Risk and reversibility, value thresholds, verifier or rule-based confidence, policy categories, repeated failure.
3. **How do you measure whether HITL works?** Escalation rate, override/edit rate, time to decision, post-approval error rate, reviewer agreement, backlog age.
4. **What are the HITL scaling limits and mitigations?** Humans are slow and costly; use risk tiering, sampling, batching and automate the low-risk path.
5. **Privacy concern?** Reviewers may see sensitive data; redact or anonymise before queueing.

## Recap
- HITL keeps judgment and accountability with humans at defined points.
- Six aspects: oversight, intervention, feedback, decision augmentation, collaboration, escalation policy.
- Human-on-the-loop = policy-setting plus monitoring.
- Make escalation triggers explicit and measurable; fail closed on timeout.
- Main costs: scalability, expertise, privacy, automation bias.
- Related: [12-exception-handling-and-recovery.md](12-exception-handling-and-recovery.md), [18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md), [19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md).

## Sources
- AIDesign/Chapter 13_ Human-in-the-Loop.docx (sections "Pattern Overview", "Caveats", "Practical Applications", "Hands-On Code Example", "At Glance")
- Escalation triggers, approval-gate code and metrics are [added background].
