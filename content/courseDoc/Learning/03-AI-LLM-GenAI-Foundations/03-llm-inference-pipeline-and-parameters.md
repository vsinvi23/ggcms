# What happens when you send a prompt to an LLM

## Why it matters
"Parameters", "tokens", "embeddings" and "attention" get used loosely. Knowing the inference pipeline end to end lets you reason about cost, latency, context limits and where security controls (input filters, output filters) belong.

## Core ideas
- **Token**: a unit of text (word piece) the model actually reads. Tokenisation maps text to token ids. [added background] Modern LLMs use sub-word schemes (BPE and similar), not whole words.
- **Embedding**: a vector of numbers representing a token (or a whole text). Similar meaning gives nearby vectors. GloVe, Word2Vec and BERT embeddings are examples named in the notes.
- **Parameters**: the learned numbers (weights and biases) inside the model. Training means computing them. A model with N billion parameters stores N billion such numbers.
- **Hyperparameters**: settings chosen before training (number of layers, learning rate, batch size). Not learned from data.
- **Attention**: the mechanism by which each token weighs other tokens in the context to build its representation.
- **Logits / probabilities**: the raw scores and normalised probabilities over the vocabulary for the next token.

## How it works
The training workshop slide walks through "What is the capital of France?":

![Flowchart from input through tokenisation, embeddings, attention, decode, postprocessing and output selection](assets/llm-prompt-processing-flow.png)

The slide shows, left to right: input text, tokenisation into words, normalisation (lower-casing), embeddings (a vector of floats), model processing (maths on embeddings per the architecture), attention picking out the relevant tokens, decode and predict giving candidates (Paris, Marseille, Lyon), post-processing that filters the candidates, confidence scoring (Paris 0.90, Marseille 0.05, Lyon 0.05) and output selection (Paris).

Steps in words:
1. Tokenise and normalise the prompt.
2. Look up an embedding vector per token.
3. Run the vector sequence through the model layers (attention plus feed-forward blocks).
4. Compute a probability distribution over the next token.
5. Optionally filter or refine candidates (safety filters, constraints).
6. Choose the output token (greedy, or sampling with temperature / top-p) and append it.
7. Repeat from step 3 until a stop token or length limit.

> **Note (source conflict):** the slide shows a single "Output selection" and a loop, which is right, but its tokeniser output ("What", "is", ...) uses whole words and a "?" token. Real LLM tokenisers split into sub-words and keep case and whitespace; the lower-casing "normalisation" step is typical of older NLP pipelines, not of current LLMs.

The slide's embedding example averages per-word vectors into one sentence vector:

![Example word embeddings calculation with a mean aggregation](assets/embedding-similarity-example.png)

It shows each token mapped to a short vector (for example [0.2, -0.1, ..., 0.3]) and the final vector being their mean. This is valid for building a simple sentence embedding, though modern models use contextual embeddings (the vector depends on the surrounding words), not a plain average of static word vectors.

Tools suggested per step:

![Table of example libraries per pipeline step](assets/llm-processing-steps-table.png)

The table lists Hugging Face tokenisers (BertTokenizer, T5Tokenizer) for tokenisation; Word2Vec, GloVe and BERT embeddings; Transformers or the OpenAI API for model processing; NLTK, spaCy, TextBlob and Perspective API for post-processing and safety filtering; and web frameworks (Flask, Django) or text-to-speech for output handling.

### What "1.76 trillion parameters" means
A slide explains parameters with the linear analogy y = 2x (one parameter, "2") and generalises to Y = W1X1 + W2X2 + ... + WnXn + B with a huge number of coefficients, split loosely into word embeddings, attention, decoder weights and bias terms.

![Slide on what GPT-4 having 1.76 trillion parameters means](assets/gpt4-parameter-breakdown-slide.png)

> **Note (source conflict):** OpenAI has not published GPT-4's parameter count. The 1.76 trillion figure is a widely repeated rumour, so treat it as unverified. The slide's split (embeddings in millions, attention in billions, "decoder weights" in trillions, bias in millions) is also not how parameters are really distributed: in a transformer most parameters sit in the attention projections and feed-forward (MLP) layers of every block, embeddings are a smaller share, and biases are negligible.

## Example
Cosine similarity between two embedding vectors, the basis of semantic search:

```python
import numpy as np

def cosine(a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))

pet1 = [0.9, 0.1, 0.0]   # "my dog is sleeping"
pet2 = [0.8, 0.2, 0.1]   # "the cat naps"
car  = [0.0, 0.2, 0.9]   # "the engine overheated"
print(round(cosine(pet1, pet2), 3), round(cosine(pet1, car), 3))  # high, low
```

Parameter count of a dense layer, as in a small Keras model from the notes (784 inputs, 128, 64, 10): 784*128+128 = 100,480; 128*64+64 = 8,256; 64*10+10 = 650; total 109,386.

## Pitfalls and misconceptions
- Parameters are not "stored facts"; knowledge is distributed across weights.
- More parameters do not guarantee a better answer, and cost grows with parameters and context length.
- Confidence scores from the softmax are not calibrated truth probabilities.
- Post-processing filters are not a substitute for input-side defences; see [AI/ML security threats](08-ai-ml-security-threats-and-defenses.md).
- Mixing up hyperparameters (set by you) and parameters (learned).

## Interview questions
1. **What are the stages of LLM inference?** Tokenise, embed, transformer layers with attention, next-token distribution, selection, loop.
2. **Parameter vs hyperparameter?** Parameters are learned weights; hyperparameters (layers, learning rate) are set before training.
3. **What does temperature do?** Rescales logits before sampling; higher gives more varied output, near zero approaches greedy decoding. [added background]
4. **How is semantic similarity computed?** Compare embedding vectors with cosine similarity or dot product.
5. **Why can context length be a limit?** Attention cost and memory grow with sequence length, so models cap the window.

## Recap
- Prompt -> tokens -> embeddings -> attention layers -> next-token probabilities -> chosen token, repeated.
- Parameters are learned; hyperparameters are chosen.
- Embeddings place meaning in vector space.
- Parameter counts of closed models are often unverified.
- Filters can sit before and after the model.

## Sources
- `ML/ALL.md` p.016 "intro" (slide images 06-08 viewed; images 01-05 not viewable, only the typed notes about hyperparameters, GloVe and RAG used)
- p.017 "Intro2 and Security" (slides on training and parameters)
- p.083 "LLM KB" (tokeniser and visualiser resources, see [doc 06](06-genai-learning-path-and-prompting.md))
