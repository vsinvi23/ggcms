# Index fragment: 11-AI-Security-and-Neural-Networks

## Documents (recommended reading order)
1. [01-neural-network-foundations.md](11-AI-Security-and-Neural-Networks/01-neural-network-foundations.md) - ML vs DL vs LLM, the neuron, layers, activations, architectures, when to use each.
2. [02-training-backpropagation-and-optimization.md](11-AI-Security-and-Neural-Networks/02-training-backpropagation-and-optimization.md) - loss, softmax, cross-entropy, chain-rule backprop with worked numbers, scale and emergence.
3. [03-transformers-and-llm-basics.md](11-AI-Security-and-Neural-Networks/03-transformers-and-llm-basics.md) - tokens, attention, next-token generation, pre-training, SFT, RLHF, why injection is possible.
4. [04-transformer-architecture-interview-essentials.md](11-AI-Security-and-Neural-Networks/04-transformer-architecture-interview-essentials.md) - residual stream, pre-norm, RMSNorm, SwiGLU, RoPE, parameter counting.
5. [05-llm-system-design-interview.md](11-AI-Security-and-Neural-Networks/05-llm-system-design-interview.md) - prefill vs decode, KV-cache arithmetic, 45-minute answer structure, source figure errors.
6. [06-prompt-injection-deep-dive.md](11-AI-Security-and-Neural-Networks/06-prompt-injection-deep-dive.md) - direct vs indirect, agent blast radius, multi-hop, defences and what each does not stop.
7. [07-ai-risks-and-controls-overview.md](11-AI-Security-and-Neural-Networks/07-ai-risks-and-controls-overview.md) - AI safety vs security, risk scoring, controls, privacy, governance frameworks.
8. [08-ai-in-cybersecurity-practice.md](11-AI-Security-and-Neural-Networks/08-ai-in-cybersecurity-practice.md) - what AI changes for attackers and defenders, roles, hiring, culture.
9. [09-secure-ai-assisted-coding.md](11-AI-Security-and-Neural-Networks/09-secure-ai-assisted-coding.md) - dangers of AI code, hallucinated packages, rule files, git and secret hygiene, secure review.
10. [10-ai-security-interview-cheatsheet.md](11-AI-Security-and-Neural-Networks/10-ai-security-interview-cheatsheet.md) - one-page recall across the module.

## Suggested study path
- Foundations first: 01 then 02, and redo the softmax and backprop examples by hand.
- Move to LLM mechanics: 03, then 04 and 05 if targeting an LLM systems or ML infra interview (derive, do not memorise).
- For security roles: 06 next, then 07 and 08; pair 06 with `../05-Agentic-AI-Design-Patterns/` guardrails and tool-use docs.
- For engineering practice: 09, then cross-check with `../10-Application-Security-and-Governance/`.
- Finish with 10 as a timed self-quiz.
