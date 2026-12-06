# Prioritization

## Why it matters
An agent often has more candidate tasks, goals or actions than it can handle at once, under limited time, budget and tools. Without a ranking rule it works on whatever is first or most recent, so urgent items starve. Prioritization defines how the agent decides what to do next and when to change its mind.

## Core ideas
- **Criteria** (source): urgency, importance (impact on the main objective), dependencies, resource availability, cost/benefit, user preferences.
- **Task evaluation**: scoring each item against the criteria using rules, a scoring function, or LLM reasoning.
- **Selection / scheduling logic**: picks the next item, typically from a priority queue or planner.
- **Dynamic re-prioritisation**: priorities change when new events arrive or deadlines approach.
- **Levels** (source): high-level goal selection, sub-task ordering within a plan, immediate action selection.
- **Starvation** [added background]: low-priority work never runs unless aging raises its priority over time.

## How it works
The source's summary figure is the generic prompt -> agent -> output loop with the agent consulting an ordered list "Priority 1 ... Priority n" (decorative, not copied).

```mermaid
flowchart TD
    N[New / changed tasks and events] --> E[Evaluate against criteria]
    E --> D{Dependencies met?}
    D -- no --> W[Hold in waiting set]
    D -- yes --> Q[(Priority queue)]
    Q --> X[Execute top task]
    X --> U[Update state, spawn subtasks]
    U --> N
    EV[Event: outage, deadline, user change] --> N
```

1. Collect candidates (from the user, a plan, or the environment).
2. Filter out items whose prerequisites are not done (order by the dependency graph).
3. Score the rest. A common deterministic form is a weighted sum, for example `score = w1*urgency + w2*impact - w3*cost`, with hard overrides (safety or outage items always first).
4. Execute the top item, observe, and re-score because the world changed.
5. Apply aging so waiting items eventually run.

Keep ranking in code where it must be predictable and auditable. Use an LLM to extract the inputs (map "ASAP, customer is angry" to urgency=high) rather than to be the scheduler for safety-critical decisions [added background].

## Example
A priority queue with dependencies and aging (plain Python, runnable):

```python
import heapq, itertools, time

class Scheduler:
    def __init__(self, aging_per_sec=0.01):
        self.heap, self.counter, self.done = [], itertools.count(), set()
        self.aging = aging_per_sec

    def add(self, task_id, base_priority, deps=()):
        # lower number = more urgent (P0 < P1 < P2)
        heapq.heappush(self.heap, [base_priority, next(self.counter), task_id,
                                   set(deps), time.time()])

    def next(self):
        now, deferred, pick = time.time(), [], None
        while self.heap:
            item = heapq.heappop(self.heap)
            prio, _, tid, deps, born = item
            if not deps <= self.done:          # dependency not satisfied
                deferred.append(item); continue
            pick = item; break
        for d in deferred: heapq.heappush(self.heap, d)
        return pick[2] if pick else None

    def complete(self, task_id): self.done.add(task_id)

s = Scheduler()
s.add("deploy", 1, deps={"tests"})
s.add("tests", 1)
s.add("fix-outage", 0)
s.add("tidy-docs", 2)
order = []
while (t := s.next()):
    order.append(t); s.complete(t)
print(order)   # ['fix-outage', 'tests', 'deploy', 'tidy-docs']
```

(The `aging` field is a stub here; to implement aging, subtract `aging * waited_seconds` from priority when re-pushing waiting items.)

The source's example is a LangChain ReAct "project manager" agent with an in-memory `SuperSimpleTaskManager` and tools `create_new_task`, `assign_priority_to_task` (P0/P1/P2), `assign_task_to_worker`, `list_all_tasks`. Its prompt maps "urgent/ASAP/critical" to P0 and defaults to P1 and "Worker A" when information is missing. Note that this example only labels tasks; it does not schedule or re-prioritise, and the LLM decides priority from wording. Its imports (`AgentExecutor`, `create_react_agent`, `ConversationBufferMemory`) come from older LangChain APIs; check current docs.

## Figure

![Agent with a two-way link to a list Priority 1 to Priority n](assets/prioritization-agent-priority-list.png)

The diagram shows the agent reading and updating a ranked list of priorities (1 to n) while producing its Output. Learning point: prioritization needs an explicit, mutable ordered store that the agent consults and re-ranks as conditions change, not a fixed order baked into the prompt.

## Pitfalls and misconceptions
- **Priority inflation.** If everything is P0, nothing is. Limit P0 and audit assignments.
- **Starvation.** Pure strict priority never runs low items; add aging or quotas.
- **Priority inversion** [added background]: a high-priority task waits on a low-priority dependency; boost the dependency.
- **LLM-assigned priority is inconsistent.** The same request can score differently run to run; normalise with rules and test on a labelled set.
- **Thrashing.** Re-prioritising on every event causes constant context switching; use thresholds and hysteresis.
- **Prioritisation without information.** Dependencies, deadlines and costs must be known or estimated.
- **Confusing with planning.** Planning decides which steps achieve a goal ([06-planning.md](06-planning.md)); prioritisation decides which of many pending goals or steps to do first.

## Interview questions
1. **Prioritization vs planning?** Planning produces the steps to reach a goal; prioritisation orders competing tasks or goals by urgency, importance and constraints. They interact: plans create tasks that need ordering.
2. **How do dependencies affect priority?** A task is not runnable until prerequisites are done; ordering follows the dependency graph, and blocking dependencies of high-priority tasks should inherit priority.
3. **How would you make LLM-based priorities reliable?** Fixed rubric with examples, structured output, rule-based overrides for critical categories, regression tests against labelled cases.
4. **How do you avoid starvation?** Aging or per-class quotas.
5. **Give an example of dynamic re-prioritisation.** A support agent drops a password-reset when an outage report arrives; a cloud scheduler preempts batch jobs at peak demand.

## Recap
- Prioritization ranks goals, sub-tasks and actions under constraints.
- Criteria: urgency, importance, dependencies, resources, cost/benefit, preferences.
- Components: criteria, evaluation, selection logic, dynamic re-prioritisation.
- Keep the scheduler deterministic; use LLMs for extracting signals.
- Guard against inflation, starvation, inversion and thrashing.
- Related: [06-planning.md](06-planning.md), [11-goal-setting-and-monitoring.md](11-goal-setting-and-monitoring.md), [16-resource-aware-optimization.md](16-resource-aware-optimization.md), [07-multi-agent-collaboration.md](07-multi-agent-collaboration.md).

## Sources
- AIDesign/Chapter 20_ Prioritization.docx (sections "Prioritization Pattern Overview", "Practical Applications", "Hands-On Code Example", "At a Glance")
- Scheduler code, starvation and inversion notes are [added background].
