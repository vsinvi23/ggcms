# Neural network foundations

## Why it matters
Every LLM, guardrail model and AI-powered security tool is a neural network. If you cannot explain a neuron, a layer and why activations matter, you cannot reason about what these systems can and cannot do. This is also the vocabulary interviewers assume.

## Core ideas
- **Machine learning (ML):** learning a mathematical function from data, using statistical and optimisation algorithms, to predict or decide without explicit rules. Traditional programming is rules + data -> output; ML is data + outputs -> rules (the model).
- **Neural network (NN):** one family of ML models. It learns both the features and the decision function. Classical ML (linear/logistic regression, trees, random forests, SVM) does not use NNs and usually needs manual feature engineering.
- **Deep learning (DL):** neural networks with many layers, trained at scale (more layers, data, parameters, GPUs/TPUs). Per source, depth ranges from 1-2 hidden layers (shallow) to 10-1000+ (deep).
- **LLM:** a very large deep network (a transformer) trained to model `P(next token | previous tokens)`. See [03](03-transformers-and-llm-basics.md).
- **Parameters:** weights and biases. Linear regression has 2 (slope and intercept); small NNs have thousands; CNNs millions; LLMs billions.
- **Activation function:** the non-linearity applied after the weighted sum. Without it, any stack of layers collapses into one linear function.

Hierarchy: AI > ML > DL > NN-based models > LLMs. (Source draws NN under DL; strictly, DL is the practice of training deep NNs.)

## How it works
### One neuron
1. Inputs `x1..xn` (numbers: features, pixels, an embedding vector).
2. Weights `w1..wn` (importance; near zero = ignored; negative = suppresses).
3. Weighted sum plus bias: `z = sum(xi*wi) + b`. The bias shifts the decision boundary so the neuron need not pass through the origin.
4. Activation: `a = f(z)`.
5. Output `a` goes to the next layer or is the prediction.

![Biological neuron compared with an artificial neuron](assets/neuron-biological-vs-artificial.png)

The image maps a biological neuron (dendrites, nucleus, axon) to an artificial one: inputs `x1..xn` plus a constant `x0 = 1` (carrying bias `b`) feed a unit that computes a linear function `z`, then an activation `f`, giving output `y`.

### Common activations
| Function | Formula | Why used |
|---|---|---|
| ReLU | `max(0, z)` | Cheap; gradient is 1 for positive inputs, so it avoids vanishing gradients in positive region |
| Sigmoid | `1 / (1 + e^-z)` | Squashes to (0, 1); read as a probability for binary outputs |
| Tanh | `(e^z - e^-z) / (e^z + e^-z)` | Squashes to (-1, 1); zero-centred |

![ReLU plot](assets/relu-activation-plot.png)
![Sigmoid and tanh plots](assets/sigmoid-and-tanh-plot.png)

ReLU is flat at 0 for negative input and the identity line for positive input. Sigmoid is an S-curve from 0 to 1 crossing 0.5 at 0; tanh is the same shape scaled from -1 to 1. Both saturate (flatten) at the extremes, which is why their gradients can vanish. `[added background]`

### Layers and forward propagation
- **Input layer:** holds the data; no computation.
- **Hidden layers:** combine features into abstractions.
- **Output layer:** regression gives a number; classification gives class probabilities (softmax, see [02](02-training-backpropagation-and-optimization.md)).

For a layer in vector form: `a_l = f(W_l a_{l-1} + b_l)`. Forward propagation applies this layer by layer. The whole network is function composition: `f(x) = f_L(f_{L-1}(... f_1(x)))`. A concrete deep example from the source: `y = ReLU(W3 ReLU(W2 ReLU(W1 x)))`.

![Feedforward network with input, hidden and output layers](assets/feedforward-network-input-hidden-output.png)
![Fully connected network showing weights and bias nodes](assets/fully-connected-network-weights-and-bias.png)

The first image shows 4 inputs, one hidden layer of 6 units and 2 outputs, every unit connected to every unit in the next layer. The second shows two hidden layers of 4 units with weight labels (`w11`...`w44`) and a bias node feeding each hidden layer.

### Why depth helps
Layers learn increasing abstraction. Images: edges -> shapes -> objects -> concepts. Text: characters -> words -> grammar -> meaning. Source rule of thumb: width -> memorisation, depth -> abstraction, scale -> emergence.

### Main architectures
| Network | Good for | Memory of sequence | Parallel training |
|---|---|---|---|
| ANN / feedforward | tabular data, simple regression/classification | none | yes |
| CNN | images, spatial data; shared weights (fewer parameters) | none | yes |
| RNN | sequences (time series, text, speech); suffers vanishing gradients | short | no (sequential) |
| LSTM / GRU | long-range dependencies via gates; GRU is simpler and faster | long | no |
| Transformer | text, code, images; self-attention, no recurrence | long (context window) | yes |
| Autoencoder | compression, anomaly detection, denoising | n/a | yes |

### Picking ML, DL or an LLM
- **ML** when data is structured/tabular, explainability and low cost matter (credit scoring, churn, demand forecasting). Rule of thumb: if SQL + statistics can describe it, use ML.
- **DL** when data is unstructured and humans struggle to describe the features (images, audio, sensor streams).
- **LLM** when language is central and the task is open-ended (document Q&A, contract analysis, code assistance).
- Real systems are hybrid, e.g. fraud: ML scores transactions, DL detects anomalies, an LLM drafts investigator explanations. Common mistakes (per source): using an LLM for simple classification, DL on small data, ML on raw text, ignoring LLM governance.

## Example
A spam score for one email with three features `x = [links=3, has_FREE=1, caps_ratio=0.4]`, weights `w = [0.5, 1.2, 2.0]`, bias `b = -2`:

```
z = 3*0.5 + 1*1.2 + 0.4*2.0 + (-2) = 1.5 + 1.2 + 0.8 - 2 = 1.5
a = sigmoid(1.5) = 1 / (1 + e^-1.5) ~ 0.818
```
Read as roughly an 82% spam probability. Training (next doc) is the process of finding `w` and `b` so that such outputs match labelled data.

## Pitfalls and misconceptions
- "Neural networks are modelled on the brain." The brain analogy is loose; they are differentiable function approximators.
- "Deeper is always better." More depth needs more data and compute, and can overfit or train unstably.
- "ML means neural networks." Trees and linear models are ML too, often better on tabular data and far more explainable.
- Forgetting the activation: stacked linear layers are still one linear layer.
- Treating LLMs as thinking or conscious. Per source, they learn statistical structure of language; reasoning-like behaviour is a by-product of modelling that structure.
- The source calls ReLU the fix for vanishing gradients; it mitigates them but ReLU units can "die" (stuck at 0). `[added background]`

## Interview questions
1. **Why do we need activation functions?** They add non-linearity. Without them, composing linear layers yields another linear map and the network cannot model curves or hierarchies.
2. **What does the bias do?** It shifts the activation threshold/decision boundary so the neuron is not forced through the origin.
3. **CNN vs ANN for images?** A fully-connected ANN ignores spatial structure and needs a weight per pixel pair; a CNN uses shared local filters, preserving spatial structure with far fewer parameters.
4. **Why did transformers replace RNNs/LSTMs?** Attention handles long context directly and trains in parallel across positions; RNNs process sequentially and forget over long histories.
5. **When would you pick classical ML over an LLM?** Structured data, strict explainability or audit needs, tight latency and cost.

## Recap
- ML learns a function from data; NNs learn features and the decision function; DL is deep NNs at scale.
- A neuron is `f(w.x + b)`; layers are many neurons; a network is function composition.
- Activations supply non-linearity; ReLU, sigmoid and tanh are the standard three.
- Pick the simplest tool that fits: ML for tabular, DL for perception, LLM for language; hybrids are normal.
- Parameters (weights, biases) define the function; LLMs have billions.

## Sources
- `Neural Networks_1.docx` (sections "Introduction", "Use Scenario", "ML", "DL", "Neural Networks", "Description"); `Neural Networks.docx` is a near-identical duplicate (see review file).
- Images: `courseImg/Neural Networks_1/image3-image7.png`.
- Cross-link: [../03-AI-LLM-GenAI-Foundations/](../03-AI-LLM-GenAI-Foundations/), [../04-ML-Statistics-DataScience/](../04-ML-Statistics-DataScience/).
