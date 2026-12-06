# Shape of data: skewness, kurtosis and common distributions

## Why it matters
Mean and SD describe centre and spread, but not shape. Shape decides whether the mean is a good summary, whether a normal-theory test is valid and whether you should transform a variable before modelling.

## Core ideas
- **Skewness**: asymmetry of the distribution. **Positive (right) skew**: a long tail to the right, with the bulk on the left. **Negative (left) skew**: a long tail to the left. A skewness near 0 means roughly symmetric.
- **Kurtosis**: how heavy the tails are relative to a normal distribution (and so how prone to extreme values). It is often loosely called "peakedness" but is mainly about tails.
  - **Mesokurtic**: normal-like tails. The normal distribution has kurtosis 3, i.e. **excess kurtosis** 0 (most software reports excess kurtosis).
  - **Leptokurtic**: heavier tails (positive excess kurtosis), more outliers.
  - **Platykurtic**: lighter tails (negative excess kurtosis).
- **Normal (Gaussian) distribution**: symmetric bell curve, defined by mean and SD; mean = median = mode. Widely used for real-valued variables of unknown distribution because sums of many small effects tend towards it (central limit theorem).
- **Student's t distribution**: like the normal but with fatter tails; approaches the normal as the sample grows.

## How it works
Mean versus median as a skew detector (from the course notes):
- Mean greater than median: positive skew; the mean is pulled toward the long right tail (outliers on the right). Example: income.
- Mean less than median: negative skew.
- Mean equal to median: symmetric.
- For a single-peaked distribution the ordering mean > median > mode is typical of right skew and mean < median < mode of left skew. It is a rule of thumb that can fail for multimodal or discrete data.

The notes' bike-share analysis: mean above median means right-skewed data; with skewness 1.2 (positive) many large values pull the tail, and kurtosis 1.4 indicates heavier tails than a normal. Positive skew is often reduced by a log or square-root transform before modelling [added background].

> **Note (source conflict):** the notes describe leptokurtic as "no observation in 99.7%" and add "pleukurtic" without a definition, and the Stats notes describe kurtosis as steepness of the peak. The standard definitions are those above: leptokurtic = heavier tails than normal, platykurtic = lighter tails, mesokurtic = normal. Peak height is a side effect, tail weight is the defining property.

Other useful shapes to recognise [added background]: uniform, exponential (right-skewed waiting times), Poisson (counts), binomial (successes in n trials), log-normal (multiplicative effects such as income), and power law (heavy tails).

Checking normality: histogram and Q-Q plot, skewness and kurtosis near 0 (excess), and tests such as Shapiro-Wilk. Which statistical test to use (parametric or non-parametric) depends on normality, per the Day 2 test-selection notes ([hypothesis testing](10-descriptive-vs-inferential-statistics-and-hypothesis-testing.md)).

## Example
```python
import numpy as np
from scipy import stats

x = np.array([2, 3, 3, 5, 7, 9, 30])
print(round(stats.skew(x, bias=False), 2))    # 2.31  strongly right-skewed
print(round(stats.kurtosis(x), 2))            # 1.58  excess kurtosis (heavier tails)
print(x.mean() > np.median(x))                # True: mean 8.43 > median 5

y = np.log(x)                                 # log transform tames the tail
print(round(stats.skew(y, bias=False), 2))
```

In R: `library(e1071); skewness(x); kurtosis(x)` (e1071 reports excess kurtosis); `moments::skewness` and `moments::kurtosis` report raw kurtosis. Check which one you have.

## Pitfalls and misconceptions
- Different packages define skewness and kurtosis slightly differently (population versus sample-corrected; raw versus excess). Compare like with like.
- A single outlier can create large skewness and kurtosis; look at a plot.
- Skewed data is not "wrong"; it may need the median, a transform or a model that suits it.
- "Peaked means high kurtosis" is only roughly true.
- Normality matters for small samples in t-tests and for regression residuals, not for the raw predictors.

## Interview questions
1. **What does positive skew look like and what does it do to the mean?** Long right tail; the mean exceeds the median.
2. **Excess kurtosis of a normal distribution?** 0 (raw kurtosis 3).
3. **Leptokurtic vs platykurtic?** Heavier versus lighter tails than normal.
4. **How would you reduce right skew?** Log, square root or Box-Cox transform.
5. **How do you check normality?** Q-Q plot, histogram, skewness and kurtosis, Shapiro-Wilk test.

## Recap
- Skew = asymmetry; kurtosis = tail weight.
- Mean above median signals right skew.
- Excess kurtosis 0 is normal-like.
- Transform skewed variables before parametric modelling.
- Library definitions of skew and kurtosis differ.

## Sources
- `ML/ALL.md` p.047 "Skew Distribution" (Laerd; chart images small, not embedded), p.049 "Day2" (shape of data, kurtosis), p.078 "Stats" (skewness, kurtosis), p.048 (t versus normal distribution)
