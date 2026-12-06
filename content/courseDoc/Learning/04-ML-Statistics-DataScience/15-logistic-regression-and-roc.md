# Logistic regression: odds, log-odds, cutoffs and ROC

## Why it matters
Logistic regression is the default classifier for yes/no outcomes (churn, default, pass/fail, intrusion) and the model whose coefficients business users can actually read. The Day 9 notes derive it from linear regression through odds and the logit; this doc fixes the notation and adds a verified worked example.

## Core ideas
- **Classification target types** (Day 9): **binary** (win/loss, pass/fail, approve/deny, churn/no churn, normal/abnormal traffic), **ordinal** (more than two ordered categories: unhappy, happy, extremely happy) and **nominal** (more than two unordered categories: reason for loan rejection, sunny/rainy/windy).
- **Probability p** of the positive class (the notes write Y for the 0/1 outcome and use it for the probability).
- **Odds** = p / (1 - p). It is 0 when p = 0 and goes to infinity as p approaches 1.
- **Log-odds (logit)** = ln(p / (1 - p)); it runs from minus infinity to plus infinity, so it can be modelled by a linear function.
- **Model**: ln(p / (1 - p)) = A + B*X + C*Y + D*Z + ... Equivalent: p = 1 / (1 + e^-(A + B*X + ...)), an S-shaped (sigmoid) curve.
- **Interpretation**: a one-unit increase in X raises the **log-odds** by B (linear regression: raises the outcome itself by B). Equivalently it multiplies the **odds** by e^B (the **odds ratio**). The notes' example: log-odds of winning = 0.2 + 0.9 * runs scored; each extra run adds 0.9 to the log-odds, i.e. multiplies the odds of winning by e^0.9 = about 2.46.
- **Residual deviance**: a goodness-of-fit measure with no absolute meaning, used to compare models (lower is better) as predictors are added; also the null deviance for the intercept-only model.
- **Cutoff (threshold)**: probability above which the class is predicted positive.
- **ROC curve and AUC**: see [metrics](05-evaluation-metrics-confusion-matrix-f1-roc.md).

## How it works
1. Fit the model by **maximum likelihood** (not least squares). Predictors with p-value below 0.05 are considered significant (as in linear regression).
2. `predict` gives probabilities. Misclassifications are inevitable; the best model minimises the kind of error you care about.
3. **Choose the cutoff**: compute the confusion matrix and accuracy at several cutoffs, then use the ROC plot (TPR against FPR). You want higher TPR for lower FPR. Plot several models on the same axes and choose the one with the larger area for production. The notes' rule: AUC above 0.75 is a good classifier (a rule of thumb).
4. The decision depends on what you want to reduce: missed positives (raise recall, lower cutoff) or false alarms (raise precision, higher cutoff).

```mermaid
flowchart LR
  X[Predictors] --> L[Linear score A + BX + ...]
  L --> S[Sigmoid -> probability p]
  S --> T{p >= cutoff?}
  T -- yes --> P[Class 1]
  T -- no --> N[Class 0]
```

> **Note (source conflict):** the notes write the transformation as `Y/(1-Y)` with Y a 0/1 outcome, which gives 0 or infinity. The odds transformation applies to the **probability** that Y = 1, not to the 0/1 label itself. Also the notes' "log(Y/(1-Y)) = A + B*X + C*Y" reuses Y as a predictor name; the predictors should have different names. Finally, the "S curve is mathematically proven" statement means the logistic function is S-shaped by definition.

## Example
Simulated data with true intercept 0.5 and slope 1.5 (verified with scikit-learn on this seed):

```python
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score, confusion_matrix

rng = np.random.default_rng(1); n = 400
x = rng.normal(0, 1, n)
p = 1 / (1 + np.exp(-(0.5 + 1.5 * x)))
y = (rng.random(n) < p).astype(int)

m = LogisticRegression(C=1e6).fit(x.reshape(-1, 1), y)   # large C ~ no regularisation
print(m.intercept_.round(2), m.coef_.round(2), np.exp(m.coef_).round(2))
# [0.32] [[1.34]] [[3.8]]   estimates near the true values; odds ratio about 3.8 per unit of x
pr = m.predict_proba(x.reshape(-1, 1))[:, 1]
print(round(roc_auc_score(y, pr), 3))                    # 0.772
for t in (0.3, 0.5, 0.7):
    print(t, confusion_matrix(y, pr >= t).ravel())       # TN FP FN TP
# 0.3 [ 64 120  13 203]   low cutoff: few misses, many false alarms
# 0.5 [116  68  52 164]
# 0.7 [161  23 119  97]   high cutoff: few false alarms, many misses
```

R equivalent:

```r
fit  <- glm(win ~ runs + age, data = train, family = binomial)
summary(fit)                         # coefficients, p-values, null/residual deviance
exp(coef(fit))                       # odds ratios
prob <- predict(fit, newdata = test, type = "response")
pred <- ifelse(prob >= 0.5, 1, 0)
table(actual = test$win, predicted = pred)
# ROC / AUC with the pROC package: pROC::roc(test$win, prob)
```

## Pitfalls and misconceptions
- The coefficient is a change in log-odds, not in probability; the effect on probability depends on the starting point.
- Perfectly separable data makes the maximum likelihood estimates diverge; regularise.
- Do not use 0.5 by default for imbalanced data ([class imbalance](06-class-imbalance-problem.md)).
- Odds ratios are not risk ratios; they differ when the outcome is common.
- Predictors still need to be non-collinear and correctly specified; wrong IDVs give a model with "minimal or no predictive value" (the notes).

## Interview questions
1. **Why is it called regression if it classifies?** It regresses the log-odds on the predictors; the classification step is the cutoff.
2. **Interpret a coefficient.** One unit increase in X changes the log-odds by B, multiplying the odds by e^B.
3. **How is it fitted?** Maximum likelihood.
4. **How do you choose the cutoff?** From the confusion matrix and ROC/PR curves for the business cost, on validation data.
5. **What does AUC measure?** The chance that a random positive scores higher than a random negative.

## Recap
- Odds = p/(1-p); logit = ln(odds); the model is linear in the logit.
- e^B is the odds ratio per unit of the predictor.
- Fit by maximum likelihood; judge by deviance, AUC and the confusion matrix.
- Tune the cutoff to the cost of errors.
- It is an explainable baseline for binary outcomes.

## Sources
- `ML/ALL.md` p.059 "Day 9 Classification - logistic regression", p.036 (logistic regression section), p.035 "From GFG"
