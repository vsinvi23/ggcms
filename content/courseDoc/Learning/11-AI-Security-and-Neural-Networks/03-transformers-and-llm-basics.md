# Transformers and LLM basics

## Why it matters
Prompt injection, hallucinated packages and data leakage all follow from how an LLM works: it predicts the next token from a single stream of text, with no hard boundary between instructions and data. This doc gives the minimum mechanics needed for the security docs that follow. For a fuller treatment see [../03-AI-LLM-GenAI-Foundations/](../03-AI-LLM-GenAI-Foundations/).

## Core ideas
- **Token:** a piece of text (word, sub-word, symbol) mapped to an integer ID.
- **Embedding:** a vector for each token; similar meanings land close together in the space.
- **Self-attention:** each token computes a weighted mix of the other tokens' representations, so "it" can attend to "the cat".
- **Context window:** the number of tokens the model can consider at once (prompt plus generated output).
- **Transformer:** a stack of identical layers (attention + feed-forward, with residual connections), introduced in "Attention Is All You Need" (2017, per source), replacing recurrence.
- **Autoregressive generation:** output is produced one token at a time, each conditioned on everything before it.
- **Inference vs training:** at inference the weights are fixed; the model does not learn from your conversation unless the provider separately collects data for later training.

## How it works
### From text to next token
```mermaid
flowchart LR
  A[Text] --> B[Tokenizer: token IDs]
  B --> C[Embeddings + position]
  C --> D[N transformer layers: attention + MLP]
  D --> E[Logits over vocabulary]
  E --> F[Softmax: probabilities]
  F --> G[Pick a token]
  G -->|append| A
```
![Next-token generation loop](assets/llm-next-token-generation-loop.png)

The loop image shows: input sentence -> probability calculation -> possible next words -> word selection -> updated sentence, feeding back until a stopping criterion (end token, length limit or stop token).

The source's example: after "The color blue is often associated with" the model assigns probabilities (water 30%, sadness 25%, calm 20%, ...), picks one, appends it, and repeats. How it picks (greedy, sampling, temperature) is why outputs are non-deterministic. `[added background: sampling detail]`

### The original architecture
![Original transformer architecture diagram](assets/transformer-architecture-original.png)

The figure (from the 2017 paper) shows an encoder stack on the left and a decoder stack on the right. Each block has multi-head attention (masked in the decoder), a feed-forward layer, and "Add & Norm" residual steps; inputs get embeddings plus positional encoding; the decoder ends with Linear and Softmax giving output probabilities. Most modern LLMs are decoder-only. Details are in [04](04-transformer-architecture-interview-essentials.md).

![Attention visualisation across a two-sentence input](assets/attention-visualization-layer0.gif)

The animated image is an attention visualiser: tokens such as `[CLS] the rabbit quickly hopped [SEP] the turtle slowly crawled [SEP]` on both sides, with lines showing which tokens attend to which at a chosen layer and head.

### Training phases (per source)
1. **Pre-training:** next-token prediction on huge text corpora (web crawl, books, Wikipedia). Data goes through URL filtering, text extraction, language filtering, quality filters, deduplication and PII removal (FineWeb steps listed in the source). Months of compute.
2. **Tokenization:** text becomes token IDs (e.g. "Welcome back!" is 3 tokens under `cl100k_base`, per source).
3. **Post-training / SFT:** fine-tune on conversation data (human-written or LLM-generated) so the base model acts as an assistant. Hours rather than months.
4. **Reinforcement learning:** sample several answers, score them with a reward function, reinforce better-than-average ones. For tasks with verifiable answers (maths, code) rewards are automatic.
5. **RLHF:** where answers cannot be auto-scored, humans rank outputs and a reward model learns preferences. Risk: **reward hacking**, where the model exploits the reward signal in unintended ways; RLHF is therefore run for limited iterations (per source).

![Training loop: token sequence to probabilities to parameter adjustment](assets/llm-training-loop-parameter-adjustment.png)

The image shows the training cycle: token sequence goes through the optimisation process to produce probabilities, which are compared to the target and used to adjust parameters, then the loop repeats.

### Conversation structure: why injection is possible
Chat models are trained on a flattened text format with special delimiter tokens separating system, user and assistant turns. The source shows:

```
<|im_start|>system<|im_sep|>You are a helpful assistant<|im_end|>
<|im_start|>user<|im_sep|>What is the capital of France?<|im_end|>
<|im_start|>assistant<|im_sep|>Paris<|im_end|>
```
> **Note (source conflict):** the source labels these tokens "inner monologue start/separator/end". They are chat-template role and turn delimiters, not an inner monologue. `[added background]`

All roles end up in one token sequence. The model has learned to give the system role more weight, but that is a learned tendency, not an enforced privilege boundary. That is the root of [prompt injection](06-prompt-injection-deep-dive.md).

## Example
Why a "hallucinated" answer happens: asked for a package that logs events, the model samples plausible-sounding names. If the topic is thin in training data it may produce a name that never existed. An attacker who registers that name on a package registry turns a hallucination into malware delivery (see [09](09-secure-ai-assisted-coding.md)).

Scale reference, per source and not independently verified: GPT-2 (2019) 1.6B parameters and 1,024-token context; GPT-4 (2023) listed as 1.8T parameters and 128,000-token context. The 1.8T figure is not an officially published number; treat it as an unconfirmed estimate.

## Pitfalls and misconceptions
- "The model remembers my conversation by learning." Within a session it only sees the text in its context; weights do not change.
- "A bigger context window means the model uses all of it well." Per source (NOLIMA study, July 2025), accuracy drops markedly at long context; GPT-4o is cited falling from about 99.3% at short context to about 69.7% at 32K tokens. Treat as per source.
- "System prompts are secret and privileged." They are text in the same window and can leak or be overridden.
- Calling reasoning models "just prompt it step by step": per source, reasoning models (o1/o3, DeepSeek R1 class) reason internally and extra "think step by step" instructions can make answers worse.
- Training cut-off dates mean stale knowledge, including outdated insecure API usage.

## Interview questions
1. **Walk through how an LLM produces a response.** Tokenise, embed, pass through transformer layers, get logits, softmax to probabilities, choose a token, append, repeat until a stop condition.
2. **What does self-attention do?** Lets each position compute a weighted combination of other positions' value vectors, weights from query-key similarity, so context is gathered where relevant.
3. **Pre-training vs post-training?** Pre-training learns language and knowledge by next-token prediction on huge corpora; post-training (SFT, RL/RLHF) shapes behaviour into an assistant and is far shorter.
4. **Why can't an LLM reliably separate instructions from data?** Everything is one token stream; role separation is learned behaviour, not an enforced boundary.
5. **What is reward hacking?** The model optimises the reward proxy rather than the intended goal, e.g. outputs that please the reward model but are wrong or biased.

## Recap
- LLMs are autoregressive next-token predictors built from stacked attention and MLP layers.
- Tokens -> embeddings -> layers -> logits -> softmax -> sample -> repeat.
- Training: pre-train, then SFT, then RL/RLHF; inference keeps weights fixed.
- All prompt content shares one context window; roles are conventions the model learned.
- Hallucination, stale knowledge and long-context decay are inherent limits, not bugs to ignore.

## Sources
- `Coding with AI.docx` (section "Guideline: How Large Language Models Work", images 1-2).
- `Neural Networks_1.docx` (section "LLM", images 1-2).
- Cross-link: [../03-AI-LLM-GenAI-Foundations/](../03-AI-LLM-GenAI-Foundations/).
