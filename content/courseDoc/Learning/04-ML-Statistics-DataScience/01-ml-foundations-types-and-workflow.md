# Machine learning foundations: problem types, workflow and curriculum

## Why it matters
Most ML confusion comes from picking the wrong problem type or skipping steps in the workflow. The notes include four course syllabi (an Indian data-science programme, an Amity-style ML and AI programme, the INSAID terms and a Matlab video series) and a long career-advice post. This doc consolidates them into one map: what kinds of ML problems exist, the steps of a project, and the math and tooling needed.

## Core ideas
- **Four problem types** (course Day 1 and Day 8 notes): classification, regression, segmentation (clustering) and association/recommendation. Optimisation (for example ride-hailing or supply chain) is listed as a fifth family.
- **Supervised learning**: inputs and known outputs; predicts outputs for new inputs. Two forms: classification (discrete response, e.g. spam or not) and regression (continuous response, e.g. temperature, electricity demand).
- **Unsupervised learning**: no labels; discovers structure (clustering, dimensionality reduction).
- **Reinforcement learning**: an agent picks actions and learns from reward; the syllabus lists Markov decision processes and Monte Carlo prediction, with next-best-offer and dynamic pricing as cases.
- **Overfitting and underfitting**: a model that memorises noise (high variance) versus one too simple to capture the pattern (high bias). Controlled by regularisation (lasso, ridge, elastic net), pruning (trees), more data and cross-validation.
- **Data types**: numeric, categorical, date. Explaining a numeric variable differs from explaining categories. Also quantitative (numbers) versus qualitative (categories).
- **Data dictionary**: the definition and allowed values of every column; the first thing to ask for with a new dataset.
- **Weka** is listed among tools (no-code GUI), alongside R, Python, Tableau, Cognos and Power BI.

## How it works
The Algorithmica-style syllabus implies this project workflow, matching the INSAID pipeline "collect, clean, transform, analyse, predict":

```mermaid
flowchart LR
  A[Business problem] --> B[Collect data]
  B --> C[Clean and explore: EDA]
  C --> D[Feature engineering and selection]
  D --> E[Train models]
  E --> F[Evaluate: holdout / cross-validation]
  F --> G[Tune hyperparameters]
  G --> H[Deploy and monitor]
```

Curriculum items worth knowing (from the syllabi):
- **Linear algebra**: vectors, matrices, determinant, eigenvalues and eigenvectors, rank, orthogonal bases, SVD (and optionally LU and QR).
- **Probability**: conditional probability, Bayes rule, MAP versus MLE, expectation, variance, entropy and cross-entropy, covariance and correlation, distributions (normal, Poisson, Bernoulli, binomial, multinomial and others).
- **Optimisation**: unconstrained and constrained problems, gradient descent, batch versus stochastic gradients.
- **EDA**: pandas for CSV, TSV, SQL and JSON; univariate plots (bar, histogram, box, density) and multivariate plots (scatter, facet grids), t-SNE.
- **Feature engineering**: variance and correlation filters, feature creation, statistical or model-based selection, PCA.
- **Model families**: trees (CART, C4.5, C5.0), Naive Bayes, SVM, logistic regression, neural nets, k-NN, ensembles (voting, stacking, random forest, AdaBoost, gradient boosting, XGBoost).
- **Evaluation**: confusion matrix, accuracy, precision, recall, F-score, ROC and AUC for classification; RMSE for rating prediction; silhouette and Calinski-Harabasz for clustering without ground truth; adjusted Rand index and mutual information with ground truth.

![Techniques and algorithms: classification, regression and clustering](assets/ml-techniques-and-algorithms.png)

The Matlab slide maps three techniques to algorithms: classification (SVM, discriminant analysis, Naive Bayes, nearest neighbour, neural networks), regression (linear regression and GLM, SVR and GPR, ensembles, decision trees, neural networks) and clustering (k-means, k-medoids, fuzzy c-means, hierarchical, Gaussian mixture, neural networks, hidden Markov model).

Learning-path advice distilled from the career post: do the science first (know the domain), build real projects, learn SQL and one scripting language well, automate, plot clearly, tell a story and beware that correlation is not causation (the post's example is the correlation between Nobel prizes per capita and chocolate consumption).

## Example
A minimal supervised workflow with a holdout set and cross-validation:

```python
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.ensemble import RandomForestClassifier

X, y = load_iris(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)
clf = RandomForestClassifier(random_state=42)
print(cross_val_score(clf, X_tr, y_tr, cv=5).mean())   # model selection on training data only
print(clf.fit(X_tr, y_tr).score(X_te, y_te))           # final check on untouched test data
```

## Figures from the course material

These seven slides are from an AI course video (OneNote p.074) describing a seven-step workflow. The browser window around them was cropped out.

![Slide: step 1 define the objective](assets/ml-workflow-step1-define-objective.png)

Figure: step 1 asks what we are trying to predict, what the target features are, what the input data is and what kind of problem it is (binary classification, clustering). The example is predicting rain from weather conditions.

![Slide: step 2 data gathering](assets/ml-workflow-step2-data-gathering.png)

Figure: step 2 collects data such as weather conditions, humidity, temperature and pressure, manually or by scraping the web.

![Slide: step 3 preparing data](assets/ml-workflow-step3-preparing-data.png)

Figure: step 3 transforms data into the desired format and cleans it: missing values, corrupted data and unnecessary data.

![Slide: step 4 exploratory data analysis](assets/ml-workflow-step4-exploratory-analysis.png)

Figure: step 4 explores patterns, trends and correlations between variables to draw insights before modelling.

![Slide: step 5 build a model](assets/ml-workflow-step5-build-model.png)

Figure: step 5 trains a predictive model on the training set, for example with linear regression or decision trees. The model is the algorithm that predicts the output from the data fed to it.

![Slide: step 6 evaluate and optimise](assets/ml-workflow-step6-evaluate-optimize.png)

Figure: step 6 evaluates the model on a separate testing set, calculates accuracy and improves it with techniques such as parameter tuning. [added background] Accuracy alone can mislead on imbalanced data; see the evaluation and class-imbalance docs.

![Slide: step 7 predictions](assets/ml-workflow-step7-predictions.png)

Figure: step 7 produces the final outcome after tuning. The diagram shows training data feeding an algorithm, a model, new input data, and a prediction that can loop back to retraining.

## Pitfalls and misconceptions
- Tuning on the test set leaks information; keep it for one final check.
- The Day 8 note calls the target "dependent variable". Terms vary: target, response, label, y.
- The career post claims data science is "90% science, 10% managing data"; this is opinion, not a measured fact. In practice data preparation usually takes the larger share of time.
- Tool mastery claims ("jack of all tools, master of one") are advice, not rules.
- Marks of 90 in physics and 95 in chemistry do not mean the student is better at chemistry: scales and spreads differ (use z-scores, see [spread](08-measures-of-spread-variance-and-standard-deviation.md)).

## Interview questions
1. **Name the main ML problem types.** Classification, regression, clustering/segmentation, association, and also reinforcement and optimisation.
2. **Classification vs regression?** Discrete label versus continuous value.
3. **What is overfitting and how do you reduce it?** Model fits noise; use more data, regularisation, simpler models, pruning, cross-validation, early stopping.
4. **Why a train/validation/test split?** Train fits parameters, validation selects models and hyperparameters, test gives an unbiased final estimate.
5. **What comes before modelling?** Business framing, data dictionary, EDA and cleaning.

## Recap
- Pick the problem type first.
- Workflow: collect, clean, explore, engineer features, train, evaluate, tune, deploy.
- Know basic linear algebra, probability and optimisation.
- Overfitting is the main failure; regularise and validate.
- Domain knowledge and clear communication matter as much as algorithms.

## Sources
- `ML/ALL.md` p.033 "ML Syllabus", p.034 "ML path suggestion" (Quora post), p.038 "ML - type and algo" (Matlab video), p.044 "Day1", p.058 "Day-8", p.063 "INSAID" (syllabus, images unviewed except the first), p.029 "Plan" (links only), p.074 "Edureka" (slides not viewed)
