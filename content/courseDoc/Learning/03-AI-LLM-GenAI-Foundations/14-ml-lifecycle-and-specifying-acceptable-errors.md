# ML lifecycle and engineering for systems that make mistakes

## Why it matters
Software engineers are used to specifications with exact expected outputs. ML systems are wrong some of the time by design. The notes keep slides from an internal AI engineering talk and an AI/ML security deck that address this: what the lifecycle looks like, how data becomes intelligence, and how to characterise "acceptable" mistakes.

## Core ideas
- **Data, information, knowledge, intelligence** (slide): raw input (thermal sensor readings 5, 8, 6, 9 degrees) becomes information when organised (average for a neighbourhood: 6 degrees), knowledge when learned from history (expected 10 degrees), and intelligence when applied to predict or solve problems (current pattern predicts 8 degrees).

![Data, information, knowledge and intelligence example](assets/data-information-knowledge-intelligence.png)

The four boxes run left to right with the same Austin temperature example in each, ending in a prediction.

- **ML lifecycle** (slide): start from a business use case. **Model development**: data collection and preparation, model selection, training, validation and tuning, model delivery. **Model operations**: deployment, inference (predictions), monitoring and governance.

![ML lifecycle split into development and operations](assets/ml-lifecycle-dev-and-ops.png)

The diagram shows two columns under the business use case: development on the left (data, model, delivery) and operations on the right (deployment, inference, monitoring and governance).

- **Acceptable mistakes** (talk slide, paraphrased): in the AI world there will be mistakes, and mistakes are not bugs. To say what is acceptable you can characterise it by metrics (supervised error rates: F1, false positives, true positives; what to use for unsupervised?), by test datasets (representative of production, part of the specification, free of imbalance and bias), or by validation process (adversarial examples, k-fold validation). Warning from the slide: the specification target is the trained model, not the learning algorithm.
- **Roadmap** (slide pointing to a public learning site): foundations (probability, statistics, linear algebra, optimisation, calculus), beginner (Python, algorithms, scikit-learn, R and caret, time series, data preparation), intermediate (XGBoost, imbalanced classification, Keras, PyTorch, OpenCV, ensembles), advanced (LSTM, NLP, computer vision, GANs, attention and transformers).

## How it works
Treat each lifecycle stage as a control point:
1. **Data**: define provenance, quality checks, class balance and privacy. Mistakes here propagate.
2. **Train and validate**: choose metrics tied to the business cost (see [metrics](../04-ML-Statistics-DataScience/05-evaluation-metrics-confusion-matrix-f1-roc.md)), hold out data, use k-fold cross-validation.
3. **Deliver**: version the model with its training data reference, metrics and approved threshold.
4. **Operate**: monitor input drift and live error rates, keep a rollback, record decisions for accountability.
5. **Govern**: periodic review, bias checks, security scans of model files ([security doc](08-ai-ml-security-threats-and-defenses.md)).

A specification for an ML component should therefore read like: "On a test set representative of production, recall for class X is at least 0.90 with precision at least 0.80; test set reviewed for imbalance; robust to defined perturbations", not "the model is always correct".

The talk also described an information-retrieval proof of concept over engineering data (internal product, so not detailed): search, trend analysis, similarity, topic extraction (latent semantic indexing and Latent Dirichlet Allocation), embedding methods (Doc2Vec, BERT, XLNet), label prediction with XGBoost and keyword extraction with TextRank. These are a useful list of classical NLP techniques for ticket and document data.

## Example
A simple acceptance check expressed in code:

```python
from sklearn.metrics import precision_score, recall_score

def accept(y_true, y_pred, min_recall=0.90, min_precision=0.80):
    r = recall_score(y_true, y_pred)
    p = precision_score(y_true, y_pred)
    return r >= min_recall and p >= min_precision, {"recall": r, "precision": p}

y_true = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0]
y_pred = [1, 1, 1, 0, 0, 0, 0, 0, 1, 0]
print(accept(y_true, y_pred))   # (False, {'recall': 0.75, 'precision': 0.75})
```

## Figures from the course material

![Slide: classical ML deployment and functional architecture](assets/classical-ml-architecture-deployment-and-functional.png)

Figure: two flows. Deployment architecture (systems): user, web or mobile interface, REST API service, ML model, output. Functional architecture (development): input, preprocessing, model selection, trained model, prediction, output. Learning point: the model is one box inside a larger service, so lifecycle controls apply to the API and data path as well as to the model.

![Slide: a model is code saved to files](assets/ml-model-code-and-layers.png)

Figure: models are code and are saved to files. The example builds a small Keras network for MNIST digits: an input layer of 784 values, two dense layers of 128 and 64 units with ReLU, and a 10-unit softmax output, compiled with Adam and categorical cross-entropy and trained for 5 epochs. The summary shows 109,386 trainable parameters. Learning point: layers, sizes and parameter counts are all visible in the saved model, which is why model files must be handled like code.

## Pitfalls and misconceptions
- Single-number accuracy hides class-specific errors; one note asks whether F1 or recall alone are sufficient. They are not: they ignore true negatives, calibration, cost asymmetry and subgroup performance.
- A test set that is not representative of production gives false comfort.
- Unsupervised models have no ground truth; use stability, silhouette-type scores and expert review.
- Monitoring only infrastructure, not data drift, misses silent degradation.
- Specifying the algorithm ("use random forest") is not a specification of behaviour.

## Interview questions
1. **How do you define acceptable error for an ML component?** Metrics tied to cost, a representative and reviewed test set, and a validation process, all written down as acceptance criteria.
2. **Why is F1 alone not enough?** It ignores true negatives and different costs of false positives and false negatives, and says nothing about subgroup or calibration.
3. **What belongs in model operations?** Deployment, inference serving, monitoring (drift, errors), governance, rollback.
4. **Difference between data and knowledge in the DIKW chain?** Data is raw readings; knowledge is patterns learned from analysed history.
5. **Why version training data with the model?** To reproduce and audit a model's behaviour.

## Recap
- Raw data becomes intelligence through organising, learning and applying.
- Lifecycle: development then operations, with governance.
- Mistakes are expected; specify acceptable error with metrics, data and process.
- Test datasets are part of the specification.
- One metric is never sufficient.

## Sources
- `ML/ALL.md` p.014 "Security AI/ML" (slides viewed: data-information-knowledge-intelligence, ML lifecycle, learning roadmap), p.031 "Thales PPT" (internal slide images, not viewed; skipped), p.041 "Supervised - f1 score or recall ... sufficient?" (image 02 viewed: acceptable-mistakes slide), p.042 "ML Tools" (image 02 viewed: use-case slide; screenshots show internal systems and names, so no embeds)
