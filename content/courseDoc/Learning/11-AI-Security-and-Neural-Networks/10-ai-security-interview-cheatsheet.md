# AI security interview cheatsheet

## Why it matters
A one-page recall aid across the module: neural network maths, LLM mechanics, serving arithmetic, prompt injection, risk governance and secure AI-assisted coding. Use it the night before an interview; the linked docs hold the reasoning.

## Core ideas
| Topic | Must-know line | Doc |
|---|---|---|
| Neuron | `a = f(w.x + b)`; activation gives non-linearity | [01](01-neural-network-foundations.md) |
| Softmax / CE | `p_i = e^z_i / sum e^z_j`; `L = -ln p_c`; `dL/dz = p - y` | [02](02-training-backpropagation-and-optimization.md) |
| Backprop | Chain rule backwards; `w <- w - eta * dL/dw` | [02](02-training-backpropagation-and-optimization.md) |
| LLM loop | tokens -> embeddings -> layers -> logits -> softmax -> sample -> append | [03](03-transformers-and-llm-basics.md) |
| Layer | `x + Attn(Norm(x))` then `+ MLP(Norm(.))`; pre-norm, RMSNorm, SwiGLU, RoPE | [04](04-transformer-architecture-interview-essentials.md) |
| Params (7B) | attention `4d^2`, SwiGLU MLP `3*d*d_ff`, `d_ff ~ 8d/3` | [04](04-transformer-architecture-interview-essentials.md) |
| Serving | weights `2P` bytes; `C_kv = 2*L*N_kv*H*S*2`; prefill compute-bound, decode bandwidth-bound | [05](05-llm-system-design-interview.md) |
| Injection | Instructions and data share one stream; indirect needs only write access to content | [06](06-prompt-injection-deep-dive.md) |
| Risk | Safety vs security; Operational Integrity x Ethical/Regulatory Trust; prevent/detect/correct | [07](07-ai-risks-and-controls-overview.md) |
| Practice | AI speeds steps not chains; specialised ML plus LLM; verification is the skill | [08](08-ai-in-cybersecurity-practice.md) |
| Coding | Verify packages, no secrets in prompts, rotate leaked keys, human review | [09](09-secure-ai-assisted-coding.md) |

## How it works
### Rapid-fire answers
- **Why activations?** Without them, stacked layers are one linear map.
- **Why residuals?** Identity path for gradients; enables deep stacks.
- **Pre-norm?** Residual path stays unnormalised, stable training without warmup.
- **KV cache grows with?** Layers, KV heads, head dim, sequence length, batch.
- **Decode is slow because?** Every token re-reads weights and KV cache from HBM.
- **Direct vs indirect injection?** Attacker types it vs attacker plants it in content the agent reads.
- **Jailbreak vs injection?** Bypass model policy vs hijack application task or tools.
- **Best injection mitigation?** Cap blast radius: least privilege, approval for irreversible actions, sandbox, validate and encode outputs.
- **What filters do not stop?** Indirect payloads that look like normal content; adversarial paraphrase; misuse inside permitted scope.
- **AI safety vs security?** Own behaviour harms vs external attackers.
- **Hallucinated package?** Model invents a name; attacker registers it; install runs malware.
- **Leaked key in git?** Rotate first, clean history second.

### Defence table (what each does not stop)
| Control | Does not stop |
|---|---|
| Keyword or classifier filters | Novel, encoded or indirect payloads |
| System prompt hardening | Override, leakage, indirect content |
| Least privilege | Abuse within granted scope |
| Human approval | Fatigue, misleading summaries |
| Sandbox | Legitimate data the agent may read and send |
| Output encoding | The model choosing a harmful allowed action |
| Monitoring | Prevention; only detects |

## Example
Whiteboard answer, "secure an email-summarising agent": read-only inbox tool, no send/forward, content segregated and labelled as untrusted, output rendered as encoded plain text, tool calls and document IDs logged, any future send action goes through a deterministic allowlist check plus human approval. State the residual risk: a poisoned email can still produce a misleading summary.

## Pitfalls and misconceptions
- Quoting benchmark or parameter numbers from memory without a source; say "per the source" or derive them.
- Naming optimisations before naming the bottleneck.
- Claiming a guardrail "prevents" injection.
- Confusing training (weights change) with inference (weights fixed).
- Treating the module's example figures (0.17 GB KV cache, 8 ms decode step) as correct; derived values are about 0.54 GB and 4 ms (see [05](05-llm-system-design-interview.md)).

## Interview questions
1. **Derive the gradient of softmax cross-entropy at the logits.** `p - y`.
2. **Estimate KV cache for a 7B GQA model at 4,096 tokens.** `2*32*8*128*4096*2 B ~ 0.54 GB` per sequence in bf16.
3. **Design an agent that reads untrusted documents and can act.** Separate read and write privileges, per-agent allowlists, approval gates, sandboxing, output validation, logging; accept residual risk.
4. **How do you govern AI use in an organisation?** Inventory AI use, score risks, apply NIST AI RMF or ISO/IEC 42001 mapping, define roles (governance board, DPO), monitor and audit.
5. **How do you allow AI coding tools safely?** Approved tools, no secrets in prompts, SAST/SCA/licence scans, verified dependencies, reviewed rule files, human review.

## Recap
- Know the maths: softmax, cross-entropy, chain rule, parameter counts.
- Know the serving arithmetic and name the binding constraint first.
- Injection is structural; design for containment, not perfect detection.
- Governance needs inventory, scoring, three control types and continuous monitoring.
- AI-written code is untrusted input.

## Sources
- Synthesis of docs 01-09 of this module; underlying sources are listed in each doc.
- Cross-link: [../05-Agentic-AI-Design-Patterns/](../05-Agentic-AI-Design-Patterns/), [../03-AI-LLM-GenAI-Foundations/](../03-AI-LLM-GenAI-Foundations/), [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/).
