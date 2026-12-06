# Exception handling and recovery

## Why it matters
Agents call tools, networks and models, and all of them fail: timeouts, 5xx errors, malformed JSON, empty results, rate limits. An agent without a failure strategy either crashes or, worse, keeps going on bad data and produces a confident wrong answer. This pattern gives failures a defined path: detect, handle, recover.

## Core ideas
- **Error detection**: noticing that something went wrong. Signals: HTTP error codes (404, 500), timeouts or unusually slow responses, tool output that fails schema validation, nonsensical or off-format model output, and an external monitor flagging anomalies.
- **Error handling**: the immediate response. Logging, retry, fallback, graceful degradation, notification.
- **Recovery**: returning to a stable state. State rollback, diagnosis, self-correction or replanning, escalation to a human.
- **Transient vs permanent error** [added background]: transient errors (timeout, 429, 503) may succeed on retry; permanent errors (invalid input, 403, "insufficient funds") will not. Retrying a permanent error is a bug.
- **Graceful degradation**: return a weaker but useful result (for example a city-level answer when a precise address lookup fails) rather than nothing.
- **Fallback**: an alternative tool, model or path used when the primary one fails.
- **Escalation**: handing the case to a human or higher-level system when automatic recovery is exhausted (see [13-human-in-the-loop.md](13-human-in-the-loop.md)).

## How it works
![Error detection, error handling and recovery loop](assets/exception-detect-handle-recover.png)

The figure shows three boxes in a loop: 1 Error Detection, 2 Error Handling, 3 Recovery, with an arrow from Recovery back to Detection (recovery itself can fail and must be monitored).

```mermaid
flowchart TD
    A[Call tool / model] --> B{Valid result?}
    B -- yes --> Z[Continue]
    B -- no --> C{Transient?}
    C -- yes --> D[Retry with backoff, max N]
    D --> B
    C -- no / retries exhausted --> E{Fallback available?}
    E -- yes --> F[Use fallback / degrade]
    E -- no --> G[Rollback state, log, escalate]
    F --> Z
```

Steps:
1. Wrap every external call in a boundary that validates the result (schema, status code, non-empty, within latency budget).
2. Classify the failure. Retry transient ones with exponential backoff and jitter, with a hard cap.
3. If retries are exhausted, switch to a fallback or degrade.
4. If the failed step had side effects, roll back or compensate before continuing.
5. Log structured error context (tool, arguments, error, attempt, trace id).
6. If nothing works, escalate with enough context for a human to act, and tell the user plainly.

Reflection ties in: when a model call fails validation, feed the error back and retry with a refined prompt ([04-reflection.md](04-reflection.md)).

## Example
Plain Python showing the control flow (framework-neutral):

```python
import random, time

class TransientError(Exception): ...
class PermanentError(Exception): ...

def call_with_recovery(primary, fallback, args, max_retries=3, base_delay=0.5):
    last_err = None
    for attempt in range(max_retries + 1):
        try:
            result = primary(**args)
            if not result:                       # detection: empty result
                raise TransientError("empty result")
            return {"status": "ok", "source": "primary", "data": result}
        except PermanentError as e:              # do not retry
            last_err = e
            break
        except TransientError as e:
            last_err = e
            time.sleep(base_delay * 2**attempt + random.random() * 0.1)
    # handling: fallback / graceful degradation
    try:
        return {"status": "degraded", "source": "fallback", "data": fallback(**args)}
    except Exception as e:
        # recovery failed: escalate with context
        return {"status": "failed", "error": str(last_err), "escalate": True}
```

The source's ADK example uses a `SequentialAgent` of three sub-agents: `primary_handler` (precise location tool), `fallback_handler` (reads `state["primary_location_failed"]`; if true, uses a general-area tool), and `response_agent` (presents `state["location_result"]` or apologises). It is a fallback chain expressed as agents sharing state. Note it relies on the LLM to read the flag; deterministic code in a tool wrapper is more reliable.

## Figure

![Agent with an Exception Handling block looping back to the agent](assets/exception-handling-feedback-loop.png)

The diagram adds an Exception Handling block beside the agent: the agent sends a failure to it and it sends a result back so the agent can continue, while the normal path goes to Output and the user. Learning point: error handling is a loop that returns control to the agent (retry, fallback, escalate), not a dead end that ends the run.

## Pitfalls and misconceptions
- **Retrying everything.** Retrying non-idempotent calls (payments, emails) can duplicate side effects. Use idempotency keys or do not retry.
- **Unbounded retries and loops.** An agent that retries or replans forever burns budget. Cap attempts and total time.
- **Swallowing errors.** Returning an empty string to the LLM lets it hallucinate. Pass a clear error to the model or to the caller.
- **Fallbacks that silently lower quality.** Mark degraded results so downstream steps and users know.
- **No rollback story.** Multi-step workflows need compensation for steps already done (see checkpoint and rollback in [18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md)).
- **Treating LLM garbage as a non-error.** Malformed or incoherent model output is a failure to detect, not a result to pass on.

## Interview questions
1. **Retry vs fallback?** Retry assumes the same call may succeed later (transient fault). Fallback switches to a different tool, model or path when the primary is unavailable or retries are exhausted.
2. **Why exponential backoff with jitter?** It spreads load and avoids synchronised retry storms against a recovering service.
3. **How do you handle a failure halfway through a multi-step workflow?** Detect, stop forward progress, roll back or compensate completed side effects, then retry the step, replan, or escalate.
4. **How do you detect a bad LLM output as an error?** Schema validation, range checks, required-field checks, and an independent verifier or critic step.
5. **When should an agent escalate?** Permanent errors it cannot fix, repeated failure after the cap, high-impact actions, or low confidence.

## Recap
- Three stages: detect, handle, recover; recovery can loop back to detection.
- Classify errors: retry transient, never blindly retry permanent.
- Cap retries; use backoff with jitter.
- Fallback and graceful degradation keep partial value; label degraded output.
- Roll back or compensate side effects; use idempotency for safe retries.
- Escalate with context when automation is exhausted.
- Related: [04-reflection.md](04-reflection.md), [05-tool-use.md](05-tool-use.md), [13-human-in-the-loop.md](13-human-in-the-loop.md), [16-resource-aware-optimization.md](16-resource-aware-optimization.md).

## Sources
- AIDesign/Chapter 12_ Exception Handling and Recovery.docx (sections "Pattern Overview", "Practical Applications", "Hands-On Code Example (ADK)", "At a Glance")
- Transient/permanent classification, idempotency and the Python sketch are [added background].
