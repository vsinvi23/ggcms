# The class imbalance problem

## Why it matters
Fraud, failures, intrusions and rare diseases are rare events. A classifier trained on 97% negatives can score 97% accuracy by predicting "no" every time. The notes keep a short checklist of fixes; this doc keeps it (the page is a Quora-style tip list, not a stray fragment) and adds the missing precautions.

## Core ideas
- **Class imbalance**: one class (the rare or minority class) has far fewer examples than the other (majority).
- **Undersampling**: drop majority examples. **Oversampling**: duplicate minority examples. **SMOTE** (Synthetic Minority Over-sampling Technique): create new synthetic minority points by interpolating between a minority example and its nearest minority neighbours.
- **Class weights**: penalise errors on the minority class more in the loss.
- **Better metrics**: precision, recall, F1, sensitivity, AUC, PR-AUC instead of accuracy ([metrics doc](05-evaluation-metrics-confusion-matrix-f1-roc.md)).
- **Ensembles**: boosted and bagged models, with variants designed for imbalance.

## How it works
The notes' five suggestions, with comments:
1. **Data level**: synthesise more rare observations or rebalance by under/over-sampling. SMOTE exists for R and Python (in Python via the `imbalanced-learn` package).
2. **Metric level**: use precision, F1, sensitivity or AUC to judge the model.
3. **Different ratios**: train models on different rare:normal mixes such as 1:1, 1:2 or 1:4 and compare.
4. **Cluster the majority class**: cluster the majority and measure distance from rare events to the cluster centres (an anomaly-detection view).
5. **Model level**: ensembles. The note argues boosting is the natural choice because gradient boosting penalises each bad classification in successive models, with bagging (bootstrap samples) "not as good".

Practical order of attack [added background]: first fix the metric and threshold; then try class weights (cheap); then resampling; then specialised models or anomaly detection. Often adjusting the decision threshold on predicted probabilities gives most of the gain.

> **Note (source conflict):** the note says boosting is the better choice and bagging is not as good. That is a tendency, not a rule; balanced random forests (bagging with per-tree balanced samples) and cost-sensitive boosting both work, and results depend on the data. Also, 1:1 undersampling discards information, and synthetic oversampling can create unrealistic points near class overlap.

Critical rule: resample only the training data, and inside each cross-validation fold. If you oversample before splitting, copies of the same example land in both train and test and the score is inflated. The test set must keep the real class ratio.

## Example
Class weights in scikit-learn (no extra package):

```python
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import recall_score, f1_score

X, y = make_classification(n_samples=5000, weights=[0.97, 0.03],
                           n_informative=4, random_state=0)
Xt, Xe, yt, ye = train_test_split(X, y, stratify=y, random_state=0)

for cw in (None, "balanced"):
    pred = LogisticRegression(class_weight=cw, max_iter=1000).fit(Xt, yt).predict(Xe)
    print(cw, round(recall_score(ye, pred), 2), round(f1_score(ye, pred), 2))
# with scikit-learn 1.7 this printed: None 0.0 0.0 and balanced 0.58 0.11
# (exact numbers vary by version; the point is that recall rises from zero)
```

SMOTE inside a pipeline so it is applied only to training folds (needs `pip install imbalanced-learn`):

```python
from imblearn.pipeline import make_pipeline
from imblearn.over_sampling import SMOTE
pipe = make_pipeline(SMOTE(random_state=0), LogisticRegression(max_iter=1000))
```

## Pitfalls and misconceptions
- Oversampling before the train/test split leaks data.
- Resampled probabilities are no longer calibrated to real prevalence; recalibrate if you need true probabilities.
- Balanced accuracy and F1 can still hide poor performance on important subgroups.
- More data from the rare class beats any trick; collect it if you can.
- Unusual events may be better handled as anomaly detection than as classification.

## Interview questions
1. **Why is accuracy bad for imbalanced data?** Predicting the majority class gets high accuracy with zero recall.
2. **What is SMOTE?** Interpolating between minority points and their neighbours to create synthetic minority samples.
3. **Name three ways to handle imbalance.** Resampling, class weights, threshold adjustment, anomaly detection, ensembles.
4. **Where in the pipeline do you resample?** Only on training folds.
5. **Which metrics help?** Precision, recall, F1, PR-AUC, MCC.

## Recap
- Do not trust accuracy.
- Try class weights and thresholds before heavy resampling.
- Resample inside the training fold only.
- Boosting and balanced ensembles often help.
- Consider anomaly detection for very rare events.

## Sources
- `ML/ALL.md` p.066 "Class-imbalance problem, very common data problem for machine learning." (short tip list), p.029 "Plan" (a link on imbalanced classification)
