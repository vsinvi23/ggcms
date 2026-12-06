# Math foundations for ML: vectors, matrices, calculus, probability and distance measures

## Why it matters
The notes keep scattered math reminders: linear algebra, calculus, probability, the logistic sigmoid, the Gaussian, and distance measures from a statistics course. These are the pieces behind PCA, gradient descent, Naive Bayes, k-means and k-NN. This doc ties them together with small numeric checks.

## Core ideas
### Linear algebra
- Equations can be written as vectors and data as matrices; solving linear equations with matrices is the core task. A **tensor** is a multidimensional generalisation of a matrix.
- **Norm**: size of a vector. The **Euclidean (L2) norm** is sqrt(x1^2 + ... + xn^2); the L1 norm is the sum of absolute values. (The notes write "Euclidean norm - L square", meaning L2.) Norms underlie regularisation (ridge uses L2, lasso uses L1).
- **Dot (scalar) product** a . b = |a||b|cos(theta). The notes say it is the "projection of one vector over the other": the scalar projection of a on b is (a . b) / |b|.
- **Eigenvalues and eigenvectors**: for a matrix A, a non-zero vector v with A v = lambda v. They drive PCA (eigenvectors of the covariance matrix are the principal directions) and SVD.
### Calculus
- **Derivative (differentiation)**: slope of the tangent at a point, dy/dx; the limit of the change in y over the change in x as the change shrinks to zero. **Integral (integration)**: the area under a curve. The notes' summary matches these.
- **Implicit curves**: relations with variables mixed together, such as x^2 + y^2 = R^2 (a circle; the notes' "x-2 + y-2 = R-2" lost its superscripts). You differentiate implicitly: 2x + 2y dy/dx = 0, so dy/dx = -x/y.
- **Gradient descent** uses derivatives to move parameters downhill on the loss; see the syllabus' batch versus stochastic gradients ([foundations](01-ml-foundations-types-and-workflow.md)).
### Probability
- **Conditional probability**: P(A | B) = P(A and B) / P(B). **Chain rule**: P(A, B, C) = P(A) P(B | A) P(C | A, B). **Bayes rule**: P(A | B) = P(B | A) P(A) / P(B) (Naive Bayes).
- **Logistic sigmoid**: sigma(z) = 1 / (1 + e^-z), mapping any real number into (0, 1); used by [logistic regression](15-logistic-regression-and-roc.md) and neural nets.
- **Gaussian (normal) distribution**: univariate (mean, variance) or multivariate (mean vector, covariance matrix); used where the true distribution is unknown ([shape](09-shape-skewness-kurtosis-and-distributions.md)).
- **Moments and quantiles**: sample mean and sample variance (n - 1 denominator) are moments. The p-quantile (0 < p < 1) is the value below which a fraction p of the data lies; the median is the quantile of order 1/2.
### Distance and similarity measures
Distance quantifies how far apart objects are and is central to classification, clustering and anomaly detection. Similarity ranges 0 to 1, dissimilarity from 0 to infinity, correlation from -1 to +1.
- **Euclidean distance**: straight-line distance, sqrt(sum (xi - yi)^2), in any number of dimensions.
- **Manhattan distance**: sum of |xi - yi|, moving along axes (vertical and horizontal steps).
- **Minkowski distance** of order p: (sum |xi - yi|^p)^(1/p). It generalises both: p = 1 is Manhattan, p = 2 is Euclidean.
- Course table of similarity by attribute type: nominal data uses equality (similarity 1 if equal, else 0); ordinal uses rank differences scaled by n - 1; interval or ratio uses a scaled absolute difference.
- **Coefficient of variation** and **correlation coefficient** (0 means no linear relation; near +1 or -1 means strong) are in [spread](08-measures-of-spread-variance-and-standard-deviation.md).

## How it works
Calculus-plus-linear-algebra in ML: write the loss as a function of parameters, take its gradient (a vector of partial derivatives), and step in the opposite direction. PCA centres the data, forms the covariance matrix, finds its eigenvectors (directions) and eigenvalues (variance along each), and keeps the top components. Naive Bayes applies Bayes rule and the independence assumption to the chain rule. k-NN and k-means choose a distance and rely on it, so scaling features first is essential.

Other inferential reminders from "Stats to study": z test uses a known population variance; t test an estimated one; z and t tables give critical values; the F statistic tests overall regression significance ([regression](11-linear-regression-r-squared-and-model-statistics.md)); one-tailed versus two-tailed tests depend on the direction of the alternative hypothesis; the chi-square distribution underlies tests on categorical data.

## Example
```python
import numpy as np
a, b = np.array([3, 4]), np.array([1, 0])
print(np.linalg.norm(a), np.linalg.norm(a, 1))   # 5.0  7.0  (L2 and L1 norms)
print(a @ b / np.linalg.norm(b))                 # 3.0  scalar projection of a on b

A = np.array([[2, 0], [0, 3]])
print(np.linalg.eig(A)[0])                       # [2. 3.]  eigenvalues

from scipy.spatial.distance import euclidean, cityblock, minkowski
print(euclidean([0, 0], [3, 4]), cityblock([0, 0], [3, 4]), minkowski([0, 0], [3, 4], 3))
# 5.0  7  4.497941445275415

sigmoid = lambda z: 1 / (1 + np.exp(-z))
print(sigmoid(0), round(sigmoid(2), 3))          # 0.5 0.881
```

Check of the implicit derivative: on x^2 + y^2 = 25 at the point (3, 4), dy/dx = -3/4 = -0.75.

## Pitfalls and misconceptions
- The dot product is symmetric but "projection" needs division by the length of the vector projected onto.
- Different norms give different regularised solutions: L1 yields sparse weights, L2 shrinks all.
- Euclidean distance degrades in very high dimensions (distance concentration).
- Correlation is not covariance and not causation.
- Integration as "area under the graph" is for definite integrals; the antiderivative is the indefinite integral.

## Interview questions
1. **What is an eigenvector?** A direction the matrix only scales; A v = lambda v.
2. **L1 vs L2 norm in regularisation?** L1 promotes sparsity (lasso); L2 shrinks coefficients smoothly (ridge).
3. **State Bayes' rule.** P(A | B) = P(B | A) P(A) / P(B).
4. **Euclidean vs Manhattan distance?** Straight-line versus axis-aligned path length; both are Minkowski special cases.
5. **Why is the derivative central to training?** Gradients tell how to change parameters to reduce the loss.

## Recap
- Vectors, norms, dot products, eigen decomposition support PCA and regularisation.
- Derivative = slope; gradient descent follows it.
- Bayes rule and the chain rule underlie Naive Bayes.
- Sigmoid and Gaussian are the workhorse functions.
- Euclidean, Manhattan, Minkowski distances power clustering and k-NN; scale features first.

## Sources
- `ML/ALL.md` p.079 "Maths", p.080 "Maths" (empty), p.081 "Essence", p.082 "Linear Algebra", p.032 "Essense" (calculus notes; links dropped), p.078 "Stats" (distance measures; slide image not embedded), p.065 "Stats to study", p.033 "ML Syllabus" (math sections)
