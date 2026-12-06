# Supervised learning: classification and regression

## Why it matters
Most business ML is supervised: predict churn, price, default or a fault. Choosing between a simple linear model and an ensemble, and knowing the levers that improve any model, is routine interview ground.

## Core ideas
- **Supervised learning**: train on known inputs and outputs so the model can predict the output for new inputs.
- **Classification**: predicts discrete responses (medical imaging, speech recognition, credit scoring, spam).
- **Regression**: predicts continuous responses (stock prices, acoustic signals, demand).
- **Logistic regression**: a simple binary classifier, a good baseline when classes are separable by a roughly linear boundary.
- **Bagged and boosted trees**: ensembles of many weak trees; stronger predictive power, suited to discrete or nonlinear predictors, at the cost of training time.
- **Linear regression**: interpretable, fast to fit; the baseline for regression. **Nonlinear regression**: for strong nonlinear trends that cannot be transformed to linear.
- **Hyperparameters**: settings chosen before training (tree depth, learning rate, regularisation strength).
- **Classifier families listed in the notes**: linear (logistic regression), tree-based (decision tree), SVM, neural networks, Bayesian/Naive Bayes, SGD classifier, and ensembles (random forest, AdaBoost, bagging, voting, ExtraTrees).

## How it works
The supervised loop: pick a model, predict, compare with the known labels, measure the error, adjust the parameters to reduce it. The lecture notes call it a classic optimisation problem.

Three levers to improve a model (Matlab course):
1. **Feature selection**: find the most relevant inputs (independent variables). A model is only as good as its features.
2. **Feature transformation / dimensionality reduction**: reduce complexity while keeping information (for example PCA).
3. **Hyperparameter tuning**: iteratively retrain with different settings and keep the best-performing combination (grid or random search).

Worked scenario from the course: a plant wants to predict machine failure from sensor data. The team trains several classifiers and finds an ensemble of bagged decision trees most accurate, so that is used.

A literature snippet in the notes compared six classifiers (Naive Bayes, Bayesian network, J48, random forest, multilayer perceptron, logistic regression) in WEKA on a credit default dataset using RMSE, ROC area, accuracy, precision, F-measure and recall; logistic regression won and was then used to read risk factors from odds ratios. The lesson: when accuracy is similar, choose by interpretability and by the metrics that match the cost of errors.

## Example
Baseline versus ensemble on a standard dataset:

```python
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import cross_val_score
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = load_breast_cancer(return_X_y=True)
logit = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))
forest = RandomForestClassifier(n_estimators=200, random_state=0)
for name, m in [("logistic", logit), ("forest", forest)]:
    print(name, cross_val_score(m, X, y, cv=5, scoring="f1").mean().round(3))
```

Run both and compare; if they are close, prefer the simpler, more explainable one.

## Pitfalls and misconceptions
- "Logistic regression is regression". It is a classifier; the name comes from the logistic function applied to a linear combination ([logistic doc](15-logistic-regression-and-roc.md)).
- Accuracy can mislead on imbalanced data ([metrics](05-evaluation-metrics-confusion-matrix-f1-roc.md), [imbalance](06-class-imbalance-problem.md)).
- Boosted trees can overfit noisy labels; tune depth and learning rate.
- Feature scaling matters for SVM, k-NN, regularised linear models; trees ignore it.
- Comparing models on different splits is unfair; use identical cross-validation folds.

## Interview questions
1. **When would you use logistic regression over a random forest?** When you need a fast, explainable baseline and the boundary is roughly linear.
2. **Bagging vs boosting?** Bagging trains trees independently on bootstrap samples and averages; boosting trains sequentially, each correcting the previous errors.
3. **How do you improve a model beyond trying algorithms?** Better features, dimensionality reduction, hyperparameter tuning.
4. **Linear vs nonlinear regression?** Linear for interpretability and linear trends; nonlinear for strong curvature that cannot be transformed.
5. **Why compare models with several metrics?** Accuracy alone may hide error types that matter.

## Recap
- Classification = discrete outputs; regression = continuous outputs.
- Start with a simple baseline, then try ensembles.
- Improve with features, transformation and tuning.
- Choose metrics by error cost, not habit.
- Ensembles win accuracy contests; linear models win explainability.

## Sources
- `ML/ALL.md` p.040 "Supervised Learning" (Matlab video notes; slides 01-02 not viewed, 03 viewed), p.038 "ML - type and algo", p.035 "From GFG" (six-classifier comparison)
