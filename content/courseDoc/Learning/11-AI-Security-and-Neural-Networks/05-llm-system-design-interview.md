# LLM system design interview

## Why it matters
LLM systems interviews reward candidates who derive numbers from hardware limits instead of reciting architectures. The source book frames three signals: precise vocabulary, constraint-driven reasoning (name the binding constraint first), and adaptability when the interviewer changes a constraint. The same arithmetic is used on the job to size serving fleets.

## Core ideas
- **Prefill:** processes the whole prompt in one parallel pass; compute-bound; determines time to first token (TTFT).
- **Decode:** generates tokens one at a time; memory-bandwidth-bound; determines time between tokens (TBT/TPOT/ITL).
- **KV cache:** stored keys and values of past tokens, reused each decode step. Per sequence: `C_kv = 2 * L * N_kv * H * S * bytes_per_value` (2 for K and V; bf16 = 2 bytes).
- **GQA / MQA / MLA:** attention variants that reduce KV heads (`N_kv < N`) to shrink the cache. GQA with `N_kv = N/8` cuts KV memory 8x.
- **Weight memory:** `M_weights = 2P` bytes in bf16.
- **Max batch:** `B_max = floor((M_GPU - M_weights) / C_kv)` (ignores activation overhead).
- **Decode step time:** `t_step ~ (M_weights + B * C_kv) / BW`, where BW is HBM bandwidth.
- **KV-crossover batch:** `B* = M_weights / C_kv`; beyond it KV traffic dominates weight traffic.
- **FLOPs:** forward `~ 2 * N_T * P`; training step `~ 6 * N_T * P` (`N_T` = tokens in batch). Training memory with AdamW in fp32 is about `16P` bytes (per source).
- **Latency vs throughput:** small batches minimise TTFT; large batches maximise aggregate tokens/s. One configuration cannot optimise both.

## How it works
### A 45-minute answer (source pacing)
| Phase | Minutes | What to do |
|---|---|---|
| Requirements | 3-5 | Name TTFT, throughput, quality, cost; ask which binds |
| Pipeline sketch | 5-8 | tokenise -> prefill -> decode -> scheduler; label bottlenecks |
| Binding constraint | 5-7 | Derive KV footprint / memory budget |
| Optimisations | 10-15 | GQA, speculative decoding, quantisation, each tied to a constraint |
| Trade-offs | 5-8 | Handle "what if context doubles?" |
| Wrap-up | 2-3 | Summarise, invite feedback |

Skipping requirements clarification is the most damaging mistake, per source.

```mermaid
flowchart LR
  R[Requests] --> G[Gateway: auth, rate limit, guardrails]
  G --> S[Scheduler: continuous batching]
  S --> P[Prefill: compute-bound]
  P --> D[Decode loop: memory-bound, KV cache]
  D --> O[Output filters + logging]
  O --> R
```
The diagram shows requests entering a gateway, a scheduler batching them, a prefill stage, a decode loop reading the KV cache, then output checks. The gateway and output-filter boxes are `[added background]`; see [06](06-prompt-injection-deep-dive.md) and [07](07-ai-risks-and-controls-overview.md) for what they must and cannot do.

### Source's reading paths
- Inference/serving: framework, transformer essentials, formulas, GPU roofline, prefill vs decode, KV-cache reduction, speculative decoding and continuous batching, quantisation, serving drill.
- Training/infra: hyperparameters, stability, collectives, parallelism (TP, PP, DP, ZeRO/FSDP), scaling laws, Chinchilla.
- Applied/product: serving economics, data quality, evaluation and contamination, SFT, RLHF, fine-tuning pipeline.

## Example
7B decoder, GQA with 8 KV heads, `L = 32`, `H = 128`, context `S = 4096`, bf16, one 80 GB GPU (80 GB and 3.35 TB/s HBM are the source's H100 figures).

```
M_weights = 2 * 6.7e9                    = 13.4 GB
C_kv      = 2 * 32 * 8 * 128 * 4096 * 2  = 536,870,912 B ~ 0.54 GB per sequence
B_max     = floor((80 - 13.4) / 0.537)   ~ 124 sequences (upper bound)
B*        = 13.4 / 0.537                 ~ 25
t_step(B=1) = (13.4 + 0.54) GB / 3.35 TB/s ~ 4.2 ms
```
Follow-up "context doubles to 8192": `C_kv` doubles to ~1.07 GB, `B_max` drops to ~62. If KV heads were 32 (plain MHA) instead of 8, `C_kv` is 4x larger (~2.15 GB) and `B_max` ~ 31.

Weight sizing for a 70B model: `2 * 70e9 = 140 GB`, so at least 2 x 80 GB GPUs for weights alone; KV cache at real batch and context adds more.

> **Note (source conflict):** the source's preface says a 4,096-token sequence in a 7B GQA model with 8 KV heads and head dim 128 costs "about 0.17 GB" in bf16, and a single H100 decode step at batch 1 is "roughly 8 ms". Using its own formula with `L = 32` gives about 0.54 GB, and `13.4 GB / 3.35 TB/s` is about 4 ms. The 0.17 GB figure would need about 10 layers; the 8 ms figure would need about half that bandwidth. Use the derived values and state your assumptions.

## Pitfalls and misconceptions
- Listing optimisations (FlashAttention, quantisation, speculative decoding) before identifying whether the system is KV-cache-, compute- or communication-bound.
- Treating TTFT and tokens/s as one metric.
- Treating batch size as free: it is bounded by VRAM.
- Ignoring inference cost while designing training (serving cost is a first-class constraint).
- Quoting "Chinchilla: 20 tokens per parameter" without knowing it assumes compute-optimal training and shifts when inference cost is amortised over many queries (per source, `D* ~ 20P`).
- Forgetting security in the design: prompt injection, data leakage, tool permissions and logging belong in the requirements.

## Interview questions
1. **Size hardware for a 70B model.** Weights `2P = 140 GB` in bf16 -> at least 2 x 80 GB; then add KV cache `B * C_kv` for target batch and context, and decide parallelism (tensor parallel within a node).
2. **Why is decode memory-bound?** Each step must read all weights (and the KV cache) from HBM to produce one token per sequence; arithmetic per byte is low.
3. **How does GQA help serving?** It shrinks `C_kv` by `N/N_kv`, raising the maximum batch and throughput.
4. **What do you do first in a design question?** Clarify requirements (TTFT, throughput, quality, cost) and name the binding constraint.
5. **Where do safety controls sit in a serving stack?** Gateway (authN, rate limits, input checks), tool layer (least privilege), output filters, logging/monitoring. They reduce risk, they do not eliminate it.

## Recap
- Prefill is compute-bound (TTFT); decode is bandwidth-bound (TPOT).
- Memorise formulas: `2P` bytes, `C_kv`, `B_max`, `t_step`, `~2NP` / `~6NP` FLOPs.
- Name the bottleneck, then pick the optimisation that addresses it and say what it trades away.
- Practise constraint changes (context length, model size, QPS) by re-deriving.
- Treat the source's example figures cautiously; its 0.17 GB and 8 ms do not match its own formulas.

## Sources
- `llm-system-interview-chapter-3.pdf` (Preface, "How to Use This Book", "For Candidates Preparing for Interviews", "For Engineers Building LLM Systems", "Notation and Symbols"; PDF pages 7-21). Appendices and chapters 1, 2, 4-31 are only present as table-of-contents entries in this PDF.
- Cross-link: [../05-Agentic-AI-Design-Patterns/](../05-Agentic-AI-Design-Patterns/), [../03-AI-LLM-GenAI-Foundations/](../03-AI-LLM-GenAI-Foundations/).
