# Top machine learning algorithms: a corrected reference

## Why it matters
A 2016 article (ProjectPro/Dezyre) lists ten algorithms "every engineer should know": Naive Bayes, k-means, SVM, Apriori, linear regression, logistic regression, neural networks, random forests, decision trees and nearest neighbours. The source is useful but contains several claims that are wrong or dated. This doc keeps the useful content, corrects the rest, and gives a fast comparison table.

## Core ideas
- **Naive Bayes**: classifier based on Bayes' theorem with a (naive) assumption that features are conditionally independent given the class. Used for spam filtering, document and news classification and sentiment.
- **k-means**: clustering into k groups ([unsupervised doc](03-unsupervised-learning-clustering-and-dimensionality-reduction.md)).
- **SVM**: finds the hyperplane that maximises the margin between classes; kernels handle nonlinear boundaries.
- **Apriori**: mines frequent itemsets and association rules ([market basket](16-market-basket-analysis-and-association-rules.md)).
- **Linear regression**: models a continuous target as a linear combination of predictors.
- **Logistic regression**: binary (or multinomial, ordinal) classification with a logit link ([logistic doc](15-logistic-regression-and-roc.md)).
- **Decision tree**: nodes test attributes, branches are outcomes, leaves are classes or values. Information gain (entropy) or Gini impurity drives splits.
- **Random forest**: bagging of many decorrelated trees; prediction by majority vote (classification) or average (regression).
- **Nearest neighbours (k-NN)**: predict from the k closest training points.
- **Neural networks**: layered, differentiable function approximators trained with backpropagation.

## How it works
Quick comparison:

| Algorithm | Type | Strengths | Watch out for |
|---|---|---|---|
| Naive Bayes | classification | fast, works with little data and many features, good for text | independence assumption; poorly calibrated probabilities |
| Logistic regression | classification | explainable (odds ratios), strong baseline | linear in the logit; needs regularisation with many features |
| Decision tree | both | explainable, handles mixed types, no scaling | overfits and is unstable |
| Random forest | both | strong default, resists overfitting, feature importance | slower, less explainable; importance biased to high-cardinality features |
| SVM | both | strong in high dimensions, margin idea | needs scaling and kernel tuning, can be slow on huge data |
| k-NN | both | no training, simple | slow at prediction, needs scaling, hurt by many dimensions |
| Linear regression | regression | interpretable | assumes linearity, sensitive to outliers |
| k-means | clustering | simple, scalable | needs k, scaled data, spherical clusters |
| Apriori | association | transparent rules | combinatorial blow-up at low support |
| Neural network | both | learns complex patterns | data hungry, hard to interpret |

The article's decision-tree story (a friend who asks yes/no questions about restaurants to maximise information gain) and random-forest story (ask several friends, each given slightly different data, and take the majority vote) are good intuition: a forest is many trees, each trained on a bootstrap sample and a random subset of features, with votes combined.

Library pointers in the source: scikit-learn (Python) and `e1071`, `arules`, `randomForest`, `caret`, `glm` in R.

> **Note (source conflict):** several claims in the article need correcting.
> - "SVM does not over-fit the data" and "offers the best classification performance on the training data": SVMs can overfit (large C, wrong kernel), and training accuracy is not the goal; margin maximisation tends to help generalisation, no more.
> - Naive Bayes is said to be used by Google to compute PageRank by classifying documents. PageRank is a link-analysis algorithm, not a Naive Bayes document classifier.
> - Logistic regression is said to "not assume a linear relationship". It assumes the log-odds are linear in the predictors. The rule "at least 50 data points per predictor" is not standard; common rules of thumb quote about 10 events per predictor variable.
> - Decision trees are said to be "robust to outliers and missing values". Trees are robust to outliers in predictors (splits depend on order), but how missing values are handled depends on the implementation; scikit-learn needs imputation (recent versions support missing values in some tree models).
> - "Random forests need no pruning and overfit less": broadly true compared with a single tree, but deep forests can still overfit noisy data.
> - "Machine learning will replace 25% of jobs in 10 years" is an unsupported statistic and is dropped.

## Example
A random forest with feature importance, which is the implicit feature selection the article mentions:

```python
from sklearn.datasets import load_wine
from sklearn.ensemble import RandomForestClassifier

X, y = load_wine(return_X_y=True)
rf = RandomForestClassifier(n_estimators=300, random_state=0).fit(X, y)
top = sorted(zip(rf.feature_importances_, load_wine().feature_names), reverse=True)[:3]
for score, name in top:
    print(f"{name}: {score:.2f}")
```

![Applications of Naive Bayes classifier](assets/naive-bayes-applications.jpg)

Figure: an infographic listing three typical Naive Bayes uses: document categorization, email spam filtering and sentiment analysis. The learning point: Naive Bayes is a fast, text-friendly probabilistic classifier, which is why it is the usual baseline for these tasks.

![Applications of linear regression](assets/linear-regression-applications.jpg)

Figure: an infographic naming two linear regression uses: estimating sales and risk assessment. The learning point: linear regression predicts a continuous target from numeric inputs.

![Decision tree algorithm overview infographic](assets/decision-tree-algorithm-overview-infographic.jpg)

Figure: a DeZyre infographic summarising decision trees. Per source, trees help decisions under uncertainty, suit data with errors, missing values and discrete targets, are easy to explain and need little data preparation, but handle continuous variables poorly and split on one attribute at a time. [added background] Single trees also overfit easily without pruning.

![Applications of decision trees](assets/decision-tree-applications.jpg)

Figure: examples of decision-tree use cited by the source: option pricing in finance, loan-default classification by banks, remote sensing pattern recognition, and product-related decisions. The learning point: trees fit rule-like, explainable decisions.

![Random forest algorithm overview infographic](assets/random-forest-algorithm-overview-infographic.jpg)

Figure: a DeZyre infographic on random forests. The forest builds many decision trees on random subsets of the data (bagging) and combines them by voting. Per source, strengths are robustness to missing data, outliers and noise, implicit feature-importance estimates, parallel training and less overfitting; drawbacks are slower prediction with many trees, bias toward categorical variables with many levels, and no extrapolation beyond the training range in regression.

![Top 10 machine learning algorithms infographic](assets/top-10-ml-algorithms-infographic.jpg)

Figure: an infographic that groups ML into supervised, unsupervised and reinforcement learning and lists ten algorithms: Naive Bayes, K-means, SVM, Apriori, linear regression, logistic regression, neural networks, random forests, decision trees and nearest neighbours. Its claim that ML will replace 25% of jobs in ten years is per source and unverified.

![When to use which decision tree](assets/decision-tree-when-to-use-flowchart.jpg)

Figure: a flowchart for choosing a tree type. To classify, use a standard classification tree for two categories and a C4.5 implementation for multiple categories. To predict a continuous response, use a standard regression tree if the relationship is linear and C4.5 if it is non-linear (per source; [added background] C4.5 is a classification algorithm, so this branch is questionable).

## Pitfalls and misconceptions
- Feature importance from forests is biased toward continuous or high-cardinality features; use permutation importance for a fairer view.
- Naive Bayes probabilities are rarely calibrated; use it for ranking and decisions, not as true probabilities.
- Majority vote does not need all trees to be strong, only reasonably accurate and not too correlated.
- k-NN and SVM are scale-sensitive; always standardise.
- The article's Kaggle and company anecdotes (Facebook, Google, Amazon use cases) are illustrative, not verified.

## Interview questions
1. **Why is Naive Bayes "naive"?** It assumes features are independent given the class.
2. **How does a random forest reduce variance?** It averages many trees trained on bootstrap samples with random feature subsets, so errors partly cancel.
3. **What is the margin in SVM?** The distance between the separating hyperplane and the closest points of each class; SVM maximises it.
4. **Decision tree split criteria?** Information gain (entropy) or Gini impurity.
5. **Which algorithm for a quick, explainable binary baseline?** Logistic regression.

## Recap
- Ten classics: NB, k-means, SVM, Apriori, linear and logistic regression, neural nets, RF, trees, k-NN.
- Trees and forests need no scaling; SVM, k-NN and neural nets do.
- Forests trade interpretability for accuracy.
- The source contains errors on SVM overfitting, PageRank and logistic assumptions.
- Pick by data size, interpretability and error costs.

## Sources
- `ML/ALL.md` p.036 "Top 10 Machine Learning Algorithms" (Dezyre article; infographic images not viewed), p.035 "From GFG", p.029 "Plan" (links only)
