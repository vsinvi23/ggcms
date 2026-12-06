# AI safety, AI security and AI risk fundamentals

## Why it matters
"AI risk" mixes technical attacks, ethics, compliance and business dependency. Interviewers and governance reviewers expect you to separate AI safety from AI security, name the risk dimensions, and describe organisational resilience.

## Core ideas
- **AI safety**: making AI systems behave beneficially and not harmfully. It concerns risks inherent to the system: goals, behaviour, decision-making, alignment, controllability.
- **AI security**: protecting AI systems from external threats: cyber attacks, data breaches, malicious manipulation, unauthorised access.
- **Alignment**: the system's goals and behaviour match human values and intentions, maintained through design, monitoring and iteration.
- **Corrigibility**: the system can be safely interrupted, modified or shut down; implemented with fail-safes, override mechanisms and human-in-the-loop design.
- **Trusted AI** (slide in the security deck): transparency, explainability, fairness, accountability, security, robustness, ethics and privacy.
- **Resilient AI system**: built to withstand disruption (adversarial attacks, data-quality problems, environment change). **Organisation resilient to AI disruption**: has integrated AI risk into wider resilience (backup plans, monitoring, training).

## How it works
**Why security matters** (source list): data protection, system integrity, preventing misuse (deepfakes, cyber attacks), maintaining accuracy, ethics, and economic impact.

**Risk dimensions.** Traditional risk uses impact and likelihood. The source adds: transparency and explainability, bias and fairness, data privacy and security, robustness and security, compliance and regulatory, ethics, dependency and integration, adaptability and evolution, tolerance, and strategic agility. It then collapses them into two axes:
- **Operational integrity (likelihood side)**: performance, reliability, security, robustness against manipulation, explainability, data-protection adherence.
- **Ethical and regulatory trust (impact side)**: compliance, fairness, harm, reputation, legal penalties.

![Trusted AI principles slide](assets/trusted-ai-slide.png)

The slide lists eight principles with one-line definitions: transparency (understandable decisions), explainability (reasons behind outputs), fairness (prevent discriminatory outcomes), accountability (assign responsibility), security (protect against attacks and breaches), robustness (stable performance across conditions), ethical (respect privacy and societal impact), privacy (respect control over data).

**History and incident timeline** (from the source): Turing test 1950, "Artificial Intelligence" coined at Dartmouth 1956, Samuel's checkers 1959, AI winters in the 1970s-80s, Watson on Jeopardy 2011, AlexNet 2012, AlphaGo 2016, transformers 2017 (the source's "Attention Is All You Need"). Incidents: Microsoft Tay (2016) learning abusive content in under a day; adversarial image attacks (2017-18); deepfakes; AI-enhanced phishing and voice cloning; large-model misinformation; image-generator copyright disputes; model theft; prompt injection (2022 onwards).

## Example
Classify a scenario using the two axes. A loan-scoring model is retrained monthly on new data.
- Operational integrity risk: data drift or poisoned data degrades accuracy (likelihood).
- Ethical and regulatory risk: biased outcomes against a group breach fair-lending rules (impact).
- Mitigations: input validation and provenance checks, drift monitoring, fairness testing, a human override path (corrigibility), documented accountability.

## Pitfalls and misconceptions
- Safety and security are often merged. A model that politely refuses harmful requests (safety) can still leak its weights through an exposed API (security).
- "Explainable" and "transparent" are not identical: transparency is about openness of the system, explainability about reasons for a given output.
- Reading "AI winter" dates as exact; they are periods, and the source's 1970s-80s framing is approximate.
- Treating compliance as a one-time check; risk changes as models adapt and data shifts.
- Relying on a single risk number; the source argues for multiple dimensions.

## Interview questions
1. **AI safety vs AI security?** Safety: the system does not harm (alignment, control). Security: the system is protected from attackers.
2. **What is corrigibility?** The ability to interrupt, correct or shut down the system without resistance or side effects.
3. **Name AI risk dimensions beyond impact and likelihood.** Explainability, bias, privacy, robustness, compliance, ethics, dependency, adaptability.
4. **Resilient AI vs resilient organisation?** One is about the system design; the other about the organisation's ability to absorb and recover from AI failures.
5. **Give two incidents that shaped AI security.** Tay (learning from malicious input), adversarial image perturbations, prompt injection.

## Recap
- Safety = system does no harm; security = system is protected.
- Alignment and corrigibility are the two core safety concepts.
- Risk = operational integrity (likelihood) and ethical/regulatory trust (impact).
- Trusted AI has eight principles.
- Resilience covers both the system and the organisation.

## Sources
- `ML/ALL.md` p.015 "Overview of AI and Security" (secure-coding training text; portal link not reproduced); p.019 slide "Trusted AI" (image viewed)
