# Evaluation metrics: confusion matrix, precision, recall, F1 and ROC/AUC

## Why it matters
A model with 97% accuracy can be useless. The notes pose the question "F1 score or recall is used to measure, but are they sufficient?" and discuss ROC, AUC and cutoffs in the logistic regression lesson. This doc gives the exact definitions, a worked example and an answer to the question.

## Core ideas
For a binary problem with a positive class:

| | Predicted positive | Predicted negative |
|---|---|---|
| Actual positive | TP (true positive) | FN (false negative) |
| Actual negative | FP (false positive) | TN (true negative) |

- **Accuracy** = (TP + TN) / (TP + TN + FP + FN). **Error rate** = 1 - accuracy.
- **Precision** = TP / (TP + FP): of the items flagged positive, how many are right.
- **Recall** (sensitivity, true positive rate, TPR) = TP / (TP + FN): of the real positives, how many were found.
- **Specificity** (true negative rate) = TN / (TN + FP). **False positive rate (FPR)** = FP / (FP + TN) = 1 - specificity.
- **F1 score** = 2 * P * R / (P + R), the harmonic mean of precision and recall. Equivalent form: 2TP / (2TP + FP + FN). General **F-beta** = (1 + beta^2) * P * R / (beta^2 * P + R); beta greater than 1 weights recall more.
- **ROC curve**: plots TPR against FPR as the classification threshold varies. **AUC**: area under it; 0.5 is chance, 1.0 is perfect. It equals the probability that a random positive is scored above a random negative.
- **RMSE** (regression and rating prediction): square root of the mean squared error.

## How it works
Many classifiers output a score or probability. A **threshold** (cutoff) turns it into a class. Lowering the threshold raises recall and lowers precision; raising it does the opposite. The lesson's approach: compute accuracy from the confusion matrix for several cutoffs, then use the ROC plot to pick a threshold that improves TPR while holding FPR down. Different models can be compared on the same ROC plot. The notes state that AUC above 0.75 is "good"; that is a rule of thumb, not a universal standard (acceptable AUC depends on the domain).

Choose the metric from the cost of errors: fraud and disease screening emphasise recall (missing a case is costly); spam filtering and alerts emphasise precision (false alarms are costly).

## Example
A rare-event dataset: 1,000 cases, 60 positive. The model finds 40 of them and raises 10 false alarms.

- TP = 40, FN = 20, FP = 10, TN = 930.
- Accuracy = 970 / 1000 = 0.97.
- Precision = 40 / 50 = 0.80. Recall = 40 / 60 = 0.667.
- F1 = 2 * 0.80 * 0.667 / (0.80 + 0.667) = 0.727 (also 80 / 110 = 0.727).

```python
import numpy as np
from sklearn.metrics import (confusion_matrix, precision_score, recall_score,
                             f1_score, roc_auc_score, matthews_corrcoef)

y = np.array([1]*60 + [0]*940)
p = np.array([1]*40 + [0]*20 + [1]*10 + [0]*930)
print(confusion_matrix(y, p).ravel())          # TN FP FN TP -> [930 10 20 40]
print(precision_score(y, p), recall_score(y, p), round(f1_score(y, p), 4))   # 0.8 0.666... 0.7273
print(round(matthews_corrcoef(y, p), 3))       # 0.715
print(roc_auc_score([0, 0, 1, 1], [0.1, 0.4, 0.35, 0.8]))                    # 0.75
```

A model that predicts "negative" for everyone scores 94% accuracy here and zero recall.

## Are F1 or recall enough?
No, for these reasons (this answers the note's question):
- **Recall alone** can be gamed by flagging everything positive. Always report it with precision.
- **F1** ignores true negatives, so it says nothing about how well the negative class is handled; it also treats precision and recall as equally important, which rarely matches real costs.
- Neither measures **calibration** (are predicted probabilities honest) or **subgroup performance** (fairness).
- Neither captures **cost** directly; use a cost matrix or expected cost at the chosen threshold.
- For imbalanced data also look at the **precision-recall curve** (PR-AUC), **balanced accuracy** or **Matthews correlation coefficient**, and always check the confusion matrix. For ranking and thresholds use ROC-AUC, but note it can look optimistic when negatives vastly outnumber positives.
- For software-engineering use cases (the note's context) also validate on a test set that matches production data and review the errors by hand.

## Pitfalls and misconceptions
- Accuracy on imbalanced data is misleading (see [class imbalance](06-class-imbalance-problem.md)).
- Macro versus micro versus weighted averaging in multi-class F1 gives different numbers; state which one you use.
- Choosing the threshold on the test set leaks information; choose it on validation data.
- AUC measures ranking, not whether 0.5 is a good cutoff.
- The note's one-line "classification results will have false results for sure" is true but means you must choose which errors to minimise, not that the model is bad.

## Interview questions
1. **Define precision and recall.** Precision = TP/(TP+FP); recall = TP/(TP+FN).
2. **Why harmonic mean for F1?** It is dominated by the smaller of the two, so a model cannot hide poor recall behind high precision.
3. **What does ROC AUC of 0.5 mean?** No better than random ranking.
4. **How do you pick a threshold?** Evaluate cost or metric across thresholds on validation data; use ROC or PR curves.
5. **When prefer PR-AUC to ROC-AUC?** Highly imbalanced data where the positive class is what matters.

## Recap
- Everything starts from the confusion matrix.
- F1 = 2TP / (2TP + FP + FN).
- ROC plots TPR vs FPR across thresholds; AUC summarises it.
- No single metric is sufficient; match metrics to costs.
- Report threshold-dependent and threshold-free metrics together.

## Sources
- `ML/ALL.md` p.041 "Supervised - f1 score or recall ... sufficient?" (question only; screenshots), p.059 "Day 9 Classification - logistic regression" (ROC, AUC, cutoff), p.033 "ML Syllabus" (metric list), p.035 "From GFG"
