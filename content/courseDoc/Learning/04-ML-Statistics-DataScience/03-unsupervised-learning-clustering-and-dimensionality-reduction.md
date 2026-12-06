# Unsupervised learning: clustering and dimensionality reduction

## Why it matters
When you have no labels, you still need segments (customers, machines, documents) and compact features. Clustering and dimensionality reduction cover most such tasks and also appear in anomaly detection and exploratory analysis.

## Core ideas
- **Unsupervised learning**: finds patterns in data without labelled responses. Use it to explore data without a specific goal, to segment, or to reduce dimension.
- **Cluster analysis**: grouping by shared characteristics.
- **Hard clustering**: each point belongs to exactly one cluster (k-means). **Soft clustering**: a point can belong to several clusters with degrees of membership (fuzzy c-means, Gaussian mixtures).
- **k-means**: iterative algorithm for a pre-chosen number k of clusters. Each observation is a point in space; it finds cluster centres (means) that minimise the total squared distance from points to their centre.
- **Dimensionality reduction**: reducing the number of features to cut complexity and focus on important ones.
  - **PCA**: linear transform so the first few principal components capture most of the variance.
  - **Factor analysis**: finds underlying correlations and latent (unobserved) common factors.
  - **Non-negative matrix factorisation (NMF)**: when parts must be non-negative, such as word counts in documents.
- **z-score standardisation**: `(x - mean) / sd`, putting variables on the same scale.

## How it works
Examples from the Matlab course. Hard clustering: where to build cell towers; a phone talks to one tower at a time, so each person is assigned to one tower; compare three versus four towers by how well each serves the clusters. Soft clustering: genes involved in normal versus abnormal cell division; one gene can take part in several processes, so fuzzy c-means is used.

**k-means loop**:
1. Choose k and initial centres (random or k-means++).
2. Assign each point to the nearest centre.
3. Recompute each centre as the mean of its points.
4. Repeat until assignments stop changing.

k-means is non-deterministic because of random initialisation (run several starts) and works best on roughly spherical clusters. Choosing k: the **elbow method** (plot within-cluster sum of squares against k) and the **silhouette coefficient**. Other algorithms in the syllabus: k-medoids, Ward's hierarchical clustering, DBSCAN (density-based, finds arbitrary shapes and noise), BIRCH. Evaluation: with ground truth, adjusted Rand index and mutual information; without, silhouette and the Calinski-Harabasz index.

Day 7 practical steps for segmentation: check data completeness, standardise (z-score) so units do not dominate, optionally weight a variable you want to emphasise by multiplying its column by a constant (the notes suggest 3, or 5 for more emphasis, and raising the weight if the clusters look dissimilar), then cluster.

> **Note (source conflict):** the notes say the weighting constant "should be odd". Any positive constant works the same way; there is no property of odd numbers that matters. The effect is simply a larger contribution of that variable to the distance.
>
> The syllabus also lists "K Nearest Neighbours" under clustering. k-NN is a supervised classification and regression method; k-means is the clustering algorithm. Association rule learning is unsupervised but is a pattern-mining task, see [market basket](16-market-basket-analysis-and-association-rules.md).

## Example
```python
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.decomposition import PCA

# customers: [visits per month, spend]
X = np.array([[1, 200], [2, 220], [1.5, 210], [8, 900], [9, 950], [8.5, 920]])
Z = StandardScaler().fit_transform(X)

for k in (2, 3):
    labels = KMeans(n_clusters=k, n_init=10, random_state=0).fit_predict(Z)
    print(k, labels, round(silhouette_score(Z, labels), 2))
# k=2 separates the three low-spend from the three high-spend customers

pca = PCA(n_components=1).fit(Z)
print(pca.explained_variance_ratio_)   # share of variance captured by component 1
```

## Pitfalls and misconceptions
- Without standardising, the variable with the largest scale (spend in dollars) dominates distances.
- k-means finds clusters even if none exist; check silhouette and domain sense.
- Choosing k by elbow is subjective.
- PCA components are linear mixes, hard to explain; they maximise variance, not predictive power.
- Outliers pull k-means centres; consider k-medoids or DBSCAN.

## Interview questions
1. **Hard vs soft clustering?** Exclusive membership versus graded membership in several clusters.
2. **How does k-means work?** Assign to the nearest centre, recompute means, repeat until stable.
3. **Why scale before k-means?** It uses Euclidean distance, so large-scale features dominate.
4. **How do you pick k?** Elbow, silhouette, stability, business constraints.
5. **What does PCA do?** Projects data onto orthogonal directions of maximum variance, keeping the first few.

## Recap
- Unsupervised: no labels; explore, segment, reduce.
- k-means is hard clustering, needs k and scaled data.
- Fuzzy c-means and mixtures give soft clusters.
- PCA, factor analysis and NMF reduce dimension.
- Evaluate without labels using silhouette-type scores.

## Sources
- `ML/ALL.md` p.039 "Unsupervised Learning" (Matlab video), p.057 "Day7 - Clustering and Segmentation - K Means", p.033 "ML Syllabus" (clustering and dimension reduction sections), p.036 (k-means section)
