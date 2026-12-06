# AI in cybersecurity: practice and mindset

## Why it matters
Most AI-security material covers attacks on models. This doc covers the other half: what AI changes for attackers and defenders in practice, and how engineering roles, hiring and culture shift when the technical barrier to building falls. It is based on a practitioner talk (a CTPO of a threat-intelligence vendor, "10 months in, no filter", dated September 2026 on the slides). All figures below are the speaker's, per source, and are not independently verified.

## Core ideas
- **AI shortens idea-to-market for everyone; it does not give differentiation.** Differentiation comes from expertise, judgement and culture.
- **Attackers industrialise steps, not the whole chain.** The speaker's claim: no AI harvests the internet and exploits an attack surface autonomously end to end.
- **Specialised models beat a generic LLM for large-scale detection.** An LLM does not replace modelling a process; it demands it.
- **Expertise, not technique, defines roles** once non-engineers can prototype.
- **Verification is the skill.** Hiring tests look at framing, decomposition, verification and honesty about limits.

## How it works
### Attacker side: what changed, what did not (per source)
- **More code, more secrets:** "vibe-coded" apps published by non-developers ship API keys and connection strings; the speaker cites about +40% code-share reports since January (vendor datasheet, 2026).
- **Time to exploit:** the source describes four steps: vulnerability announced, patch published (for open source the diff describes the flaw), AI tooling generates an exploit from the diff in hours, used at scale on unpatched systems. Quoted figures: median time to exploit about 80 days in early 2026 (about 120 in 2025); 1 in 4 vulnerabilities exploited at or before disclosure.
- **Leaks come from exposure, not intrusion:** supplier open servers and misconfigured uploads; the speaker cites 21M detections analysed since January, 9,845 major or critical. Lesson: a perimeter can be intact while a supplier leaks your data.
- **Cost reality:** the speaker states that running 24 hours of internet data through an LLM would cost EUR 3-4M and over a month of compute, so exhaustive LLM harvesting is not the realistic threat.

### Defender side
- **What worked:** specialised models that scan broadly and triage detections; AI as a pivot tool (fingerprinting vibe-coded apps; a prototype built in days with a coding agent).
- **Mistake #1, overestimating LLMs:** a single LLM asked to both triage and write reports did not scale. Fix: ML for relevance, LLMs for writing. Split the process and put each model where it fits.

### Roles and teams
- Code management, deployment and dev practice are no longer prerequisites to contribute. Product managers contribute to the codebase; designers prototype real user journeys; "test and show rather than over-specify". p95 cycle time reportedly fell by a factor of 3 (not fully attributable to AI).
- **Mistake #2:** underestimating cross-team contributions; developers felt their perimeter was invaded. Fix: a written contribution guide.
- Context helps but is expensive and does not replace the expert; AI-made slides look clean but average.

### Hiring and development
- An AI test in every hire since January 2026: real case, AI allowed and expected; observe problem framing, decomposition, verification, honesty about limits; seniors also judged on when not to use AI.
- Unverified AI output disqualifies; explaining what you delegated and what you redid scores.
- Levels: junior turns an idea into a project; mid decomposes and quality-controls; senior brings domain expertise and systems thinking.

### Leadership and culture
- Executives prototype themselves: credibility from practice, not instruction. Prototypes are conversations, not production tools.
- Top-down sets the frame, bottom-up makes the uses. Reset after a closed-circle start: open tools to all, rewrite the usage policy from legal text into a usage guide with security guardrails, commit via a company OKR, host an innovation platform. Reported: 90% adoption in 3 months, 39 projects.
- **Mistake #3:** underestimating absorption time; sales and customer success missed new features despite release sessions. The bottleneck moves from building to absorbing change.

## Example
Report automation for security findings:
```text
Before : one LLM  -> triage + write report          (worked for few customers, did not scale)
After  : ML model -> relevance / severity triage
         LLM      -> draft the narrative from the triaged, structured findings
         Human    -> verify before sending
```
The split mirrors the general design rule that a process must be modelled before an LLM is placed in it.

## Pitfalls and misconceptions
- "AI will find and exploit everything autonomously." The source argues steps are automated, not the chain, and cost limits exhaustive scanning. Do not over- or under-state either way.
- "Vibe coding means no security work." It increases leaked secrets; scanning and secret hygiene matter more ([09](09-secure-ai-assisted-coding.md)).
- Judging AI skill by prompt tricks rather than verification.
- Adopting AI for dashboards instead of product-related change; the speaker's remedy is to talk about disruptive innovation rather than "AI".
- Treating numbers from a vendor talk as industry benchmarks.

## Interview questions
1. **How does AI change the exploit timeline?** Patches and advisories let tooling generate exploits faster from the diff, compressing the window; patching speed matters more.
2. **Why combine ML and LLMs in a security pipeline?** Specialised ML is cheaper and more reliable for classification and relevance; LLMs fit language generation. One LLM doing everything did not scale in the source's case.
3. **How would you assess a candidate's AI skills?** Give a real task with AI allowed; score decomposition, verification, honesty about limits and what was delegated.
4. **What new risks do non-developers shipping AI-built apps create?** Hardcoded secrets, missing auth and input validation, unreviewed dependencies.
5. **What stays human?** Judgement, domain expertise, accountability for outputs.

## Recap
- AI speeds everyone to market; expertise and culture differentiate.
- Attackers automate steps (exploit generation from diffs, code and secret sprawl), not a fully autonomous chain.
- Use specialised ML for scale detection and LLMs where language is the task.
- Roles blur; written contribution rules and verification skills matter.
- Adoption is limited by absorption, not tooling.

## Sources
- `AI in Cybersecurity Transforming Roles, Practices & Mindsets at CyberAngel 1.pdf` (12 slides, read in full; all figures per source).
- Cross-link: [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/).
