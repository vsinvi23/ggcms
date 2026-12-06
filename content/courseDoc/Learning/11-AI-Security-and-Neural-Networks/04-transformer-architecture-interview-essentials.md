# Transformer architecture interview essentials

## Why it matters
Senior LLM interviews open with "walk me through a decoder-only forward pass" and then change constraints to test whether you derived the answer or memorised it. The source (an LLM systems interview book, chapter 3) teaches the baseline architecture and the modern defaults: pre-norm, RMSNorm, SwiGLU, RoPE.

## Core ideas
- **Residual stream:** the per-token d-dimensional vector flowing from embedding to output. Each sub-block reads from it and adds its output back; nothing overwrites it.
- **Decoder-only layer:** `a = x + Attn(Norm(x))`, then `x' = a + MLP(Norm(a))` (pre-norm form).
- **Multi-head attention (MHA):** `head_i = softmax(Q_i K_i^T / sqrt(d_h)) V_i`, heads concatenated and multiplied by `W_O`. `d_h = d / h`.
- **MLP (SwiGLU form):** `MLP(x) = (Swish(x W1) elementwise* (x W3)) W2`. Three matrices; the `x W3` term is a gate.
- **Pre-norm vs post-norm:** pre-norm normalises the input to each sub-block (inside the branch); post-norm (original 2017) normalises after the residual addition.
- **RMSNorm:** `x_i / RMS(x) * gamma_i`, `RMS(x) = sqrt(mean(x_j^2))`. No mean-centering, no shift `beta`.
- **RoPE:** rotary position embedding; rotates Q and K by position-dependent angles so their dot product depends on relative distance.

## How it works
### Why residuals matter
Without a skip path, the gradient to layer l is a product of `L - l` Jacobians that tends to collapse at depth. With `x' = x + f(x)`, each layer contributes `I + df/dx`, so there is always a direct identity path for gradients. This is why 32-96 layer stacks train.

### Why pre-norm
In post-norm the gradient must pass through a LayerNorm at every layer, and LayerNorm rescales by a data-dependent standard deviation that is volatile early in training. That forces learning-rate warmup. In pre-norm the residual path is never normalised, so gradient norms stay stable from step one. Per source, nearly all modern frontier models use pre-norm; double-norm (extra norm after the sub-block, used in Gemma 2 and Grok-1 per source) is an optional extra for very large models. Rule: never put a norm on the residual stream itself.

### Attention vs MLP roles
Attention mixes information across positions; the MLP mixes across features within each position. Stacked, the network alternates "gather context" and "refine representation". Per source, most parameters sit in the MLP: for SwiGLU, roughly 2/3 of each layer.

### RMSNorm: a memory argument
Normalisation is under 0.2% of FLOPs but about 25% of runtime per the source's cited profiling, because it is memory-bandwidth-bound. RMSNorm loads half the parameters (no `beta`), giving roughly 5% throughput gain at equal quality (source: 3.68 vs 3.50 steps/s).

### Stability: QK-norm and z-loss
Instability concentrates at the two softmaxes. **QK-norm** normalises Q and K before the dot product, bounding attention logits. **Z-loss** adds `alpha * (log Z)^2` to the objective (`Z` = softmax normaliser, `alpha ~ 1e-4` per source), keeping output logits from drifting in scale. Gradient clipping is a backstop, not a primary fix.

> **Note (source conflict):** the source writes that z-loss "encourages z -> 1 (equivalently log z -> 0)". With `z = log sum exp(u)` as defined there, the penalty pushes `z -> 0`, i.e. the normaliser `Z = e^z -> 1`.

### Activations
SwiGLU/GeGLU add a learned multiplicative gate and consistently improve pre-training loss at equal parameter count; multiple labs converged on them (per source). To keep parameters matched to a 4d ReLU MLP use `d_ff = floor(8d/3)`, rounded to a hardware-friendly multiple (e.g. 11008 for d = 4096).

### Position: why RoPE
Self-attention is permutation-invariant, so order must be injected. RoPE rotates each 2D pair of dimensions `k` at position `m` by angle `m * theta_k`, `theta_k = 10000^(-2k/d)`. Because rotations preserve inner products, `<R_m q, R_n k> = <R_{m-n} q, k>`: relative position only. It adds zero parameters and no O(n^2) bias table. Extending context beyond training length: position interpolation, NTK-aware base scaling or YaRN, usually followed by fine-tuning on long documents.

## Example
Parameter budget of a 7B model: `d = 4096`, `h = 32`, `d_h = 128`, `L = 32`, `d_ff = 11008`, vocabulary 32,000.

```
Attention per layer : 4 * d^2         = 4 * 4096^2     ~ 67.1 M   (W_Q, W_K, W_V, W_O)
MLP per layer       : 3 * d * d_ff    = 3*4096*11008   ~ 135.3 M  (W1, W3, W2)
Layer total                           ~ 202 M
32 layers                             ~ 6.46 B
Embedding 32000*4096                  ~ 131 M
Total                                 ~ 6.6 B   (source compares to ~6.7B)
Weights in bf16 = 2 bytes/param       ~ 13.4 GB (6.7B * 2)
```
MLP:attention is about 2:1. If you wrongly use `d_ff = 4d` with three matrices you inflate the model by roughly 50% (a "7B" becomes closer to 10B, per source).

## Pitfalls and misconceptions
- Saying "attention and feed-forward" without naming the four projection matrices or counting parameters.
- Placing LayerNorm after the residual add in a new model and then needing warmup to survive.
- Quantising the residual accumulation: error compounds across layers.
- Believing parallel attention+MLP layers are free speed. Per source the ~15% gain needs fused kernels, and most post-2023 models went back to serial.
- Assuming sinusoidal or learned absolute embeddings extrapolate to longer context; learned absolute embeddings fail beyond the declared maximum.
- Taking the source's training-diagnostic numbers (e.g. grad norms 450 vs 1.8) as universal; they are illustrative, per source.

## Interview questions
1. **Why are residual connections important?** They give gradients an identity path, preventing vanishing at depth.
2. **Pre-norm or post-norm, and why?** Pre-norm: the residual path stays unnormalised, so training is stable without warmup.
3. **Why RMSNorm over LayerNorm?** Same quality, fewer memory loads (no `beta`, no mean); normalisation is bandwidth-bound so the saving shows up in wall time.
4. **Why does RoPE give relative position?** Rotating q and k by position-dependent angles makes `<R_m q, R_n k>` depend only on `m - n`.
5. **Split a 7B model's per-layer parameters between attention and MLP.** About 67M vs 135M (roughly 1:2).

## Recap
- Layer = `x + Attn(Norm(x))`, then `+ MLP(Norm(.))`; residual stream is the gradient highway.
- Defaults: pre-norm, RMSNorm, SwiGLU with `d_ff ~ 8d/3`, RoPE, no biases.
- Attention aggregates across positions; MLP holds most parameters.
- QK-norm and z-loss tame the two softmaxes; clipping is a backstop.
- Be able to derive parameter counts and memory, not recite them.

## Sources
- `llm-system-interview-chapter-3.pdf` ("Chapter 3 Transformer Architecture Interview Essentials", sections 3.1-3.4; PDF pages 24-46).
- `Neural Networks_1.docx` image1 (original transformer diagram).
- Cross-link: [../03-AI-LLM-GenAI-Foundations/](../03-AI-LLM-GenAI-Foundations/).
