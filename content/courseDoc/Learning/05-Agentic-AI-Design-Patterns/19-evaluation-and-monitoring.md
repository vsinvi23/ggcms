# Evaluation and monitoring

## Why it matters
Agents are non-deterministic and their environment drifts, so "it passed once" proves little. You need offline evaluation before release and continuous monitoring after, covering the final answer, the path taken (trajectory), cost and latency. Without it you cannot tell whether a prompt change, model upgrade or new tool made things better or worse.

## Core ideas
- **Response evaluation**: is the output correct, relevant, grounded, safe? Methods: exact match (brittle), string similarity (Levenshtein, Jaccard), keyword checks, embedding cosine similarity, RAG metrics (faithfulness, relevance), and LLM-as-a-judge.
- **LLM-as-a-judge**: a model scores another model's output against a rubric. Scalable and consistent, but limited by the judge's own ability and may overlook intermediate steps (source).
- **Trajectory**: the sequence of tool calls and steps an agent took. Compared with a reference trajectory.
- **Trajectory match types** (source): exact match; in-order match (right actions in order, extras allowed); any-order match (extras allowed); precision (fraction of the agent's actions that were relevant); recall (fraction of essential actions that were taken); single-tool-use (a specific action occurred).
- **Operational metrics**: latency, token usage (input and output), cost, error rate, resolution rate.
- **Drift**: quality degrades as inputs or environment change (data/concept drift).
- **Monitoring**: continuous measurement, alerting and audit in production. See the observer-and-alarm picture below.
- **A/B testing**: compare two agent versions on live or replayed traffic.
- **Agent "contract"** (source, Agent Companion): a formal task specification with deliverables, acceptable sources, cost and time, negotiated before execution.

## How it works
![Observer metrics watching the agent's input and output and raising an alarm](assets/monitoring-observer-alarm.jpg)

The figure shows the normal Prompt -> Agent -> Output -> User loop with an "Observer Metrics" box attached to the agent and output paths, feeding an "Alarm".

```mermaid
flowchart LR
    G[Golden dataset: inputs, expected answers, expected trajectories] --> OFF[Offline eval in CI]
    OFF --> GATE{Meets thresholds?}
    GATE -- no --> FIX[Fix prompt/model/tool]
    GATE -- yes --> DEPLOY[Deploy]
    DEPLOY --> TRACE[Structured traces: latency, tokens, tool calls, outcome]
    TRACE --> DASH[Dashboards + drift detectors]
    DASH --> ALERT[Alert on threshold]
    TRACE --> SAMPLE[Sample for human / judge review] --> G
```

The ADK evaluation formats described in the source:
- **Test file** (JSON): one session with several turns; each turn has the user query, expected tool-use trajectory, intermediate responses, final response. Fast; for unit-style tests during development. Optional `test_config.json` defines criteria.
- **Evalset file**: many longer, multi-turn sessions ("evals") for integration tests.
- Run via **`adk web`** (interactive UI, build eval sets from sessions), **pytest** (`AgentEvaluator.evaluate` with agent module and test path), or **`adk eval`** (CLI for CI).

![ADK web UI showing the event list, tool call and response for a sample conversation](assets/adk-web-eval-ui.png)

The screenshot shows the ADK dev UI: tabs Events, State, Artifacts, Sessions, Eval; the event list (text, `functionCall:get_current_time`, `functionResponse`, final text) and a chat asking "What time is it?" where the agent asks for a city before calling the tool.

Multi-agent evaluation questions (source): do agents hand off correct data (flight dates to the hotel agent)? Did they follow the plan (no hotel before flight confirmed) and avoid getting stuck? Was the right agent chosen for the task? Does adding an agent improve or hurt overall performance?

## Example
Trajectory scoring and a judge wrapper (plain Python; `judge_llm` is a placeholder):

```python
def trajectory_scores(actual, expected):
    exact = actual == expected
    # in-order: expected is a subsequence of actual
    it = iter(actual)
    in_order = all(step in it for step in expected)
    any_order = set(expected) <= set(actual)
    precision = len([a for a in actual if a in expected]) / max(len(actual), 1)
    recall = len([e for e in expected if e in actual]) / max(len(expected), 1)
    return dict(exact=exact, in_order=in_order, any_order=any_order,
                precision=round(precision, 2), recall=round(recall, 2))

print(trajectory_scores(
    actual=["classify_intent", "search_db", "search_db", "write_report"],
    expected=["classify_intent", "search_db", "write_report"]))
# exact False, in_order True, any_order True, precision 1.0, recall 1.0
# (precision here is by action name; duplicated calls are not penalised. Count them separately.)

def judge(question, answer, rubric, judge_llm, n=3):
    """Median of n judgments to reduce variance; temperature low."""
    scores = [judge_llm(rubric, question, answer)["overall_score"] for _ in range(n)]
    return sorted(scores)[len(scores)//2]
```

The source's naive accuracy function (`agent_output == expected_output` after lower/strip) returns 0.0 for "The capital of France is Paris." vs "Paris is the capital of France.", which the source itself calls out as a flaw. Its token monitor uses `len(text.split())` as a placeholder; real counts come from the provider's usage fields or tokenizer. Its judge example uses a 1-5 rubric over five criteria with `response_mime_type="application/json"`; the model names in it are dated.

Comparison of evaluation methods (source):

| Method | Strength | Weakness |
|---|---|---|
| Human | Captures subtle behaviour | Slow, costly, subjective |
| LLM-as-judge | Scalable, consistent | Misses intermediate steps, bounded by judge ability |
| Automated metrics | Cheap, objective | Incomplete picture of capability |

## Concrete failure modes and measurable checks
- **Judge bias** [added background]: position bias, verbosity bias, self-preference. Check by swapping order, calibrating against human labels (report agreement or correlation), and using a different model family as judge.
- **Flaky eval from non-determinism**: run n samples, report pass rate with confidence intervals, not a single run.
- **Dataset leakage/staleness**: refresh the golden set from production failures; keep a held-out set.
- **Tool-call regressions**: track tool-selection accuracy, argument validity rate, redundant-call rate.
- **Cost regressions**: tokens per successful task, p95 latency, cost per task alongside quality.
- **Drift**: compare rolling windows (judge score, refusal rate, retrieval hit rate) against a baseline; alert on sustained shifts.
- **Safety**: guardrail block rate and red-team attack success ([18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md)).
- **Metrics gaming**: the agent optimises the judged metric; keep hidden test items.

## Figure

![Five-step pyramid titled Monitoring and Evaluating Agent Performance](assets/agent-performance-five-step-pyramid.png)

The pyramid lists five steps: define clear and measurable objectives and indicators; use a mix of quantitative and qualitative data; collect data regularly and consistently; reward and incentivize your agents; provide feedback and coaching. Learning point: the first three steps map directly to agent evaluation (metrics, mixed measures, continuous collection). The last two come from human performance management and are only loosely analogous: for agents, 'feedback and coaching' means changing prompts, tools or training data, and 'reward' is not a standard engineering term [added background].

### Agent contract lifecycle (source Fig. 2)
![Contract lifecycle: submitted, assessment, revision or execution, task resolution, deliverables](assets/agent-contract-lifecycle.png)

A contract is submitted and assessed for feasibility, cost and duration. It is either accepted or sent for revision (ambiguities, cost). During execution the agent generates a plan, executes tasks and may generate subcontracts; task resolution loops through candidate generation, review, scoring, ranking and evolution; execution can suggest a revision back to the revision stage; output is the contract deliverables.

## Pitfalls and misconceptions
- **Evaluating only the final answer.** A right answer through a wrong or unsafe path is a latent failure.
- **Treating LLM-judge scores as ground truth.**
- **Averages hiding tails.** Report p95/p99 latency and per-segment quality.
- **Logging to the console only.** Persist structured logs/metrics (JSON logs, Prometheus/InfluxDB, warehouse, observability platform per source).
- **Evaluating once at launch.** Models, data and tools change; evaluate in CI and monitor continuously.
- **No outcome definition.** "Helpful" must become a rubric with anchors before it is measurable.
- **Source's "contracts" are a proposal, not an established standard** [added background]; treat as a design idea (task specs with verifiable acceptance criteria, negotiation of ambiguity, subcontracts).

## Interview questions
1. **Why is trajectory evaluation needed?** Final answers can be right by luck or wrong due to one bad step; the path reveals tool misuse, inefficiency and unsafe actions.
2. **Exact vs in-order vs any-order match?** Exact needs an identical sequence; in-order allows extra steps but requires the expected ones in order; any-order only requires that the expected ones appear. Use exact for high-stakes flows.
3. **How do you make LLM-as-judge trustworthy?** Fixed rubric with anchors, low temperature, multiple samples, order swapping, different judge model, and calibration against human-labelled data.
4. **What do you monitor in production?** Latency, tokens/cost, error and fallback rates, tool failure, judge or user-feedback scores, drift versus baseline, guardrail triggers.
5. **How do you evaluate a multi-agent system?** Per-agent quality plus system-level: handoff correctness, plan adherence, correct delegation, and marginal value of each added agent.

## Recap
- Evaluate outputs and trajectories; monitor cost and latency too.
- Exact-match metrics fail on paraphrase; use similarity, rubrics, judges, and RAG-specific metrics.
- Trajectory metrics: exact, in-order, any-order, precision, recall.
- ADK offers test files, evalsets, `adk web`, pytest and `adk eval`.
- Calibrate LLM judges and treat scores statistically.
- Feed production failures back into the golden dataset.
- Related: [11-goal-setting-and-monitoring.md](11-goal-setting-and-monitoring.md), [16-resource-aware-optimization.md](16-resource-aware-optimization.md), [18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md), [14-knowledge-retrieval-rag.md](14-knowledge-retrieval-rag.md).

## Sources
- AIDesign/Chapter 19_ Evaluation and Monitoring.docx (sections "Hands-On Code Example", "Agents trajectories", "From Agents to Advanced Contractors", "Google's ADK", "At a Glance")
- The source text refers to a Chapter 17 (Reasoning); it is absent from the provided material.
- Judge-bias list and code are [added background]. Images: contract-lifecycle figure copied (see the figure subsection above), pyramid "best practices" graphic embedded in the Figure section with a note that steps 4-5 are only a loose analogy.
