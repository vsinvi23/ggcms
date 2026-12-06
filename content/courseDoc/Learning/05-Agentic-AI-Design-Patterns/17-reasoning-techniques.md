# 17. Reasoning techniques

> **Added background - not in the source book.** The book's table of contents lists a chapter called "Reasoning Techniques", but no source file for it exists in the course material. This document is written from general knowledge of well-established ideas. Nothing here is attributed to the book. Items marked "verify" should be checked against primary papers or current vendor documentation before you rely on them.

## Why it matters
Agent quality depends on how the model thinks before it acts: whether it writes out intermediate steps, tries several candidate answers, or searches over alternatives. These techniques trade extra tokens and latency for accuracy. An agent designer needs to know which one fits which task, and what it costs.

## Core ideas
- **Chain-of-thought (CoT).** The model produces intermediate reasoning steps before the final answer. Introduced as few-shot CoT prompting (Wei et al., 2022). Zero-shot CoT is the trigger phrase style "think step by step" (Kojima et al., 2022). Helps on multi-step arithmetic, logic and planning-like questions; gains are larger for bigger models (verify the size claim for current models).
- **Self-consistency.** Sample several independent CoT reasoning paths at non-zero temperature, extract each final answer, and take the majority vote (Wang et al., 2022). It only works when answers can be compared (a number, a label, a choice).
- **Tree of thoughts (ToT).** The model proposes multiple "thoughts" (partial solutions) at each step, scores them, and searches the tree (breadth-first or depth-first, with backtracking) (Yao et al., 2023). Useful when early choices matter and can be evaluated, such as puzzles and constrained planning.
- **ReAct.** Interleaves reasoning text with actions (tool calls) and observations (Yao et al., 2022). This is the basic loop behind most tool-using agents (see `05-tool-use.md`).
- **Reflection (self-critique).** The model, or a second model, critiques a draft and revises it. It is a loop over one trajectory, not a search over many. Covered in [04-reflection.md](04-reflection.md).
- **Plan-and-execute.** Produce an explicit plan first, then carry out the steps, replanning when needed. Covered in [06-planning.md](06-planning.md).
- **Test-time compute.** The general idea of spending more computation at inference (longer reasoning, more samples, search, verification) to improve answers, instead of only making the model bigger. Self-consistency, ToT and best-of-N are examples. Dedicated "reasoning models" are trained to produce long internal reasoning before answering; how they work internally is vendor-specific (verify per vendor).
- **Best-of-N with a verifier.** Generate N candidates and choose using a scorer: a unit test, a rule checker, or a judge model. Stronger than majority vote when a reliable verifier exists.

## How it works
The techniques differ in what varies and what selects.

| Technique | What is generated | How the answer is chosen | Extra cost | Needs |
|---|---|---|---|---|
| CoT | One reasoning path | The path's final answer | More output tokens | Nothing |
| Self-consistency | N independent paths | Majority vote of final answers | About N times the cost | Comparable final answers |
| Tree of thoughts | A tree of partial thoughts | Scored search with pruning | Many model calls | A way to score partial progress |
| Best-of-N + verifier | N candidates | Verifier score | N generations plus verification | A trustworthy verifier |
| Reflection | Draft, critique, revision | Critic's judgement, loop until pass or limit | 2 to k times the cost, sequential | A useful critique signal |
| ReAct | Thought, action, observation steps | The loop ends when the model answers | Tool and token cost per step | Tools |

Reflection versus search: reflection improves one answer by iterating on it. Search (self-consistency, ToT, best-of-N) explores several answers in parallel or as a tree and then picks. Reflection without an external signal can fail to fix errors, because a model may not recognise its own mistakes; research suggests self-correction works best when there is outside feedback such as test results or tool output (verify with current literature). Search without a verifier reduces to voting, which can still be wrong if the model is systematically wrong.

Where to spend compute:
1. Use plain CoT first; it is the cheapest.
2. If answers are checkable by code or rules, add best-of-N or a reflection loop that uses the real checker.
3. If answers are short and comparable but unverifiable, add self-consistency.
4. Use tree-style search only when partial states can be scored and the problem has many dead ends.
5. Always cap the budget (samples, depth, steps, tokens); see [16-resource-aware-optimization.md](16-resource-aware-optimization.md).

## Example
Minimal self-consistency in Python. `call_model` is a placeholder for your client; it must sample with temperature above 0, and `extract_answer` must parse the final answer from the reasoning text.

```python
from collections import Counter

def self_consistent_answer(question: str, n: int = 5) -> str:
    prompt = f"{question}\nThink step by step, then end with 'ANSWER: <value>'."
    answers = []
    for _ in range(n):
        text = call_model(prompt, temperature=0.8)   # placeholder client call
        answers.append(extract_answer(text))          # e.g. regex on 'ANSWER: '
    value, votes = Counter(answers).most_common(1)[0]
    # votes/n is a rough agreement signal, not a calibrated probability
    return value
```

The agreement ratio `votes / n` is a useful cheap uncertainty signal: low agreement is a good trigger to escalate to a human or a stronger model (see `13-human-in-the-loop.md`).

## Pitfalls and misconceptions
- **Written reasoning is not necessarily the real reason.** The text of a chain of thought can be a plausible story that does not faithfully reflect what drove the answer (verify with current faithfulness research). Do not treat it as an audit trail.
- **Voting needs independence.** Samples from the same model share its biases; N wrong-in-the-same-way samples still win the vote.
- **More thinking is not always better.** Extra reasoning adds latency and cost, and can reduce quality on simple tasks (overthinking). Match effort to difficulty.
- **Reasoning models change the advice.** For models with built-in extended reasoning, explicit "think step by step" prompts may be unnecessary or counterproductive; follow the vendor guidance (verify).
- **A judge model is a verifier only as good as its calibration.** Validate it on labelled cases first.
- **ToT is rarely worth it for ordinary agents.** Its call count grows quickly; most production agents use CoT, ReAct, plan-and-execute and a verified retry loop instead.

## Interview questions
1. **How does self-consistency differ from reflection?** Self-consistency samples several independent answers and votes. Reflection refines one answer through critique and revision. The first is parallel search, the second is a sequential loop.
2. **When does chain-of-thought help, and when not?** It helps on multi-step reasoning. It adds little on simple lookups or classification, adds cost, and its visible reasoning may not be faithful.
3. **What is test-time compute?** Spending more inference computation (longer reasoning, more samples, search, verification) to improve an answer for a given model.
4. **Why does a verifier matter?** Best-of-N and reflection are only as good as the signal that selects or critiques. Executable checks (tests, schema validation) are far more reliable than a model judging itself.
5. **How would you bound the cost of a reasoning-heavy agent?** Cap samples, tree depth, loop iterations and tokens; use cheap paths for easy inputs and escalate on low agreement or failed checks.

## Recap
- CoT writes out intermediate steps; it is the baseline technique.
- Self-consistency = sample many CoT paths, majority vote on comparable answers.
- Tree of thoughts = scored search over partial solutions with backtracking; expensive.
- Reflection iterates on one answer; search explores many; they combine well with an external checker.
- Test-time compute trades tokens and latency for accuracy; always set a budget.
- Verifiers (tests, rules) beat model self-judgement; evaluate the whole thing with [19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md).
- Visible reasoning is not a guaranteed explanation.

## Sources
- Not in the source book (no Chapter 17 file exists). Background from general knowledge; primary papers to verify against: Wei et al. 2022 (chain-of-thought prompting), Kojima et al. 2022 (zero-shot CoT), Wang et al. 2022 (self-consistency), Yao et al. 2022 (ReAct), Yao et al. 2023 (tree of thoughts). Titles and details are from memory; verify.
- Related docs: [04-reflection.md](04-reflection.md), [06-planning.md](06-planning.md), [19-evaluation-and-monitoring.md](19-evaluation-and-monitoring.md), [app-f-agent-reasoning-engines.md](app-f-agent-reasoning-engines.md).
