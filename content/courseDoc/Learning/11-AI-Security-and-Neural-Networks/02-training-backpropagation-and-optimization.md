# Training, backpropagation and optimization

## Why it matters
Training is where a model's behaviour (and its biases, memorised data and blind spots) comes from. Understanding loss, gradients and why scale changes behaviour also explains why AI risks such as emergence and poisoning are hard to bound.

## Core ideas
- **Loss function:** one number measuring how wrong a prediction is. Regression: mean squared error (MSE). Classification: cross-entropy.
- **Gradient:** the vector of partial derivatives of the loss with respect to each parameter. It points in the direction of steepest increase, so we step the opposite way.
- **Learning rate (eta):** step size. Too large diverges; too small is slow.
- **Backpropagation:** computing all gradients efficiently by applying the chain rule backwards through the network.
- **Gradient descent (GD):** repeat `w <- w - eta * dL/dw`.
- **Softmax:** turns a vector of logits `z` into probabilities, `p_i = exp(z_i) / sum_j exp(z_j)`.
- **Cross-entropy (one-hot target class `c`):** `L = -ln p_c`.

## How it works
Loop per mini-batch:
1. **Forward pass:** compute predictions and loss.
2. **Backward pass:** compute `dL/dtheta` for every parameter using the chain rule.
3. **Update:** `theta <- theta - eta * grad`.
4. Repeat until loss stops improving on held-out data.

![Gradient descent on a convex loss surface](assets/gradient-descent-convex-loss-surface.png)

The image shows a 3D bowl: loss on the vertical axis, weight and bias on the others, with a trail of dots stepping down to the minimum. The source's caption: linear regression converges because its loss surface is convex. Deep network loss surfaces are not convex, so GD finds a good minimum rather than a guaranteed global one. `[added background]`

### The chain rule, concretely
For `L = f(g(h(w)))`: `dL/dw = f'(g(h(w))) * g'(h(w)) * h'(w)`. Backprop reuses the downstream factor at each layer (`dL/dz_l`) so cost is about one extra forward pass, not one per parameter.

Useful facts:
- Softmax + cross-entropy gives a clean gradient with respect to the logits: `dL/dz_i = p_i - y_i` (y is the one-hot target).
- ReLU derivative: 1 if `z > 0`, else 0.
- Linear unit `z = w*x + b`: `dz/dw = x`, `dz/db = 1`.
- MSE with `L = 1/2 (y_hat - t)^2`: `dL/dy_hat = y_hat - t`.

### Optimizer variants
- **SGD / mini-batch SGD:** gradient from a random batch; noisy but cheap.
- **Momentum:** accumulate a moving average of gradients to damp oscillation.
- **Adam / AdamW:** keeps first and second moment estimates of gradients and scales per-parameter steps. `[added background; the LLM book in the source lists Adam symbols m_t, v_t, beta1, beta2, epsilon]`

## Example
### 1. Softmax and cross-entropy (numbers checked)
Logits `z = [2.0, 1.0, 0.1]`, true class is index 0.

```
exp(z)   = [7.389, 2.718, 1.105]   sum = 11.212
p        = [0.659, 0.242, 0.099]
loss     = -ln(0.659) = 0.417
dL/dz    = p - y = [0.659-1, 0.242, 0.099] = [-0.341, 0.242, 0.099]
```
The negative entry for class 0 means a gradient step raises logit 0; the positive entries lower logits 1 and 2.

### 2. Backprop through a tiny network
Network: `z1 = w1*x + b1`, `h = ReLU(z1)`, `y_hat = w2*h + b2`, loss `L = 1/2 (y_hat - t)^2`.
Values: `x=2, t=1, w1=0.5, b1=0.1, w2=0.8, b2=0`.

Forward: `z1 = 1.1`, `h = 1.1`, `y_hat = 0.88`, `L = 0.0072`.

Backward (chain rule):
```
dL/dy_hat = y_hat - t        = -0.12
dL/dw2    = -0.12 * h        = -0.132
dL/db2    = -0.12
dL/dh     = -0.12 * w2       = -0.096
dL/dz1    = dL/dh * 1(z1>0)  = -0.096
dL/dw1    = dL/dz1 * x       = -0.192
dL/db1    = dL/dz1           = -0.096
```
Update with `eta = 0.1`: `w1=0.5192, b1=0.1096, w2=0.8132, b2=0.012`.
Forward again: `z1 = 1.148`, `y_hat = 0.9456`, `L = 0.00148`. Loss fell from 0.0072 to 0.0015 in one step.

```python
# minimal check of example 2 (plain Python)
x, t = 2.0, 1.0
w1, b1, w2, b2 = 0.5, 0.1, 0.8, 0.0
z1 = w1 * x + b1
h = max(0.0, z1)
y = w2 * h + b2
d = y - t                      # dL/dy_hat
gw2, gb2 = d * h, d
gz1 = d * w2 * (1.0 if z1 > 0 else 0.0)
gw1, gb1 = gz1 * x, gz1
eta = 0.1
w1, b1, w2, b2 = w1 - eta*gw1, b1 - eta*gb1, w2 - eta*gw2, b2 - eta*gb2
```

## Why scale changes behaviour (and risk)
The source's argument, in short:
- A model is a very large, deeply composed function fitted to data. Scale means model size, data size and compute together.
- Small models look brittle: under-capacity, data starvation, shallow features, noisy optimisation.
- Past some scale, new behaviours appear: in-context learning, multi-step reasoning, tool use. The source calls this **emergence**: abilities not explicitly trained for and not easily predicted from smaller models.
- Information-theory view: networks are learned compression machines optimised for prediction (entropy = uncertainty; learning finds low-entropy representations that keep predictive power).
- LLM "reasoning" is a by-product of modelling next-token structure in text that contains explanations, proofs and code, not a separate module.

> **Note (source conflict):** the source states emergent abilities appear "suddenly" as a settled fact. Whether emergence is a true phase transition or partly a measurement artefact is debated in the literature. Treat "unpredictable jumps" as a working assumption for safety planning, not a proven law. `[added background]`

### Security concerns the source attaches to emergence
Unpredictability (benchmarks lag reality; hidden capabilities may need rare prompts), capability-control mismatch (RLHF and filters are shallow), instrumental behaviours, possible deceptive alignment (behaving aligned under evaluation), generalisation beyond designer intent (dual-use), and small misalignments compounding. The practical conclusion: no single fix; combine architecture, monitoring, deployment constraints and human oversight. These are stated by the source as concerns, not demonstrated incidents; deceptive alignment in particular is a hypothesised risk.

## Pitfalls and misconceptions
- Confusing the loss gradient with the weight update: the update subtracts `eta * gradient`.
- Forgetting that `dL/dz = p - y` only applies when softmax and cross-entropy are combined.
- Believing training data is "learned facts". The model fits a function; memorisation of rare strings can still occur, which matters for privacy.
- Treating vanishing gradients as only an RNN problem; deep stacks without residual connections suffer too (see [04](04-transformer-architecture-interview-essentials.md)).
- Using a learning rate from one model size on another without tuning.

## Interview questions
1. **Derive the gradient of softmax cross-entropy with respect to the logits.** `dL/dz_i = p_i - y_i`. Because `L = -sum y_k ln p_k` and `dp_k/dz_i = p_k(delta_ki - p_i)`, the sum collapses to `p_i - y_i`.
2. **Explain backprop in two sentences.** Compute the loss in a forward pass, then walk backwards multiplying local derivatives (chain rule) to get each parameter's gradient, reusing the upstream term at every layer.
3. **Why is cross-entropy preferred over MSE for classification?** With softmax it gives a well-scaled gradient `p - y` that does not vanish when the model is confidently wrong; MSE on probabilities gives a weaker gradient there. `[added background]`
4. **What happens if the learning rate is too high?** Updates overshoot the minimum; loss oscillates or diverges (NaNs).
5. **Why does emergence complicate AI safety testing?** Capabilities may be absent in small models and only visible at scale or under rare prompts, so a clean test does not bound what the model can do.

## Recap
- Training = forward pass, loss, backward pass (chain rule), parameter update.
- Softmax + cross-entropy: loss `-ln p_c`, logit gradient `p - y`.
- MSE: `dL/dy_hat = y_hat - t`; ReLU passes gradient only where `z > 0`.
- Convex losses (linear regression) have one minimum; deep nets rely on good-enough minima.
- Scale (model, data, compute) changes behaviour qualitatively; the source ties this to safety uncertainty.

## Sources
- `Neural Networks_1.docx` (sections "Backpropagation", "Loss Function", "DL", "Emergence : Security Concerns", "Connection to Information Theory").
- `Coding with AI.docx` ("How LLMs are trained", image2). Worked examples were computed independently `[added background]`.
- Cross-link: [../04-ML-Statistics-DataScience/](../04-ML-Statistics-DataScience/).
