# Measures of spread: range, IQR, variance, standard deviation and covariance

## Why it matters
Two data sets can share a mean and still behave very differently. Spread tells you how much the mean represents the data, feeds confidence intervals, and underlies scaling, outlier rules and regression. The most common slip is using the wrong denominator for variance.

## Core ideas
- **Range** = max - min. Simple but dominated by extremes.
- **Quartiles**: Q1 (25th percentile), Q2 (median, 50th), Q3 (75th). **Interquartile range** IQR = Q3 - Q1, the spread of the middle 50%; not affected by outliers. Quintiles divide into five parts, deciles into ten.
- **Population variance**: sigma squared = sum of (xi - mu)^2 / N, where mu is the population mean and N the population size.
- **Sample variance**: s squared = sum of (xi - x-bar)^2 / (n - 1), where x-bar is the sample mean and n the sample size. Dividing by n - 1 (Bessel's correction) corrects the downward bias that arises because the sample mean is fitted from the same data.
- **Standard deviation (SD)**: square root of the variance (sigma for a population, s for a sample). It is in the same units as the data; variance is in squared units.
- **Coefficient of variation (CV)** = SD / mean, often times 100 to give percent. Compares spread across variables with different units or scales.
- **Standard error of the mean** = s / sqrt(n); the SD of the sampling distribution of the mean, used in estimates and tests.
- **Covariance**: how two variables vary together: positive (move in the same direction), negative (opposite), near zero (no linear relation). Sample covariance = sum of (xi - x-bar)(yi - y-bar) / (n - 1). **Correlation** = covariance / (sd_x * sd_y), scaled to between -1 and +1.
- **Normal distribution rule (68-95-99.7)**: about 68% of values lie within 1 SD of the mean, 95% within 2 SD, 99.7% within 3 SD.

## How it works
Variance measures the average squared distance from the mean. If all values are equal, variance and SD are zero. A small SD means values cluster near the mean, so the mean is representative; a large SD means they are scattered. Course note (corrected): "small SD means data points are moving away fast" in the notes is reversed.

> **Note (source conflict):** the Day 2 notes say a small standard deviation means points are "moving fast" from the average and a large one "slowly". It is the opposite: a small SD means points stay close to the mean, a large SD means they are spread far from it.

SD is preferred over variance for reporting because it is in the data's own units. A z-score `(x - mean) / SD` expresses how many SDs a value is from the mean and allows comparison across scales (the physics versus chemistry puzzle).

The Student's t distribution looks like the normal but has fatter tails, so values far from the mean are more probable; for large samples it converges to the normal. It is used when the population SD is unknown and estimated from a small sample ([hypothesis testing](10-descriptive-vs-inferential-statistics-and-hypothesis-testing.md)).

The Udemy course example computes population versus sample variance on 1, 2, 3, 4, 5: the mean is 3, the sum of squared deviations is 10, so population variance = 10/5 = 2.00 and sample variance = 10/4 = 2.50. A second example uses housing data (size in square feet against price): the two variables rise together, giving positive covariance.

## Example
```python
import numpy as np
d = [1, 2, 3, 4, 5]
print(np.var(d), np.var(d, ddof=1))           # 2.0 (population)  2.5 (sample)
print(np.std(d), np.std(d, ddof=1))           # 1.414...  1.581...

e = [2, 4, 4, 4, 5, 5, 7, 9]
print(np.var(e), np.var(e, ddof=1))           # 4.0  4.571...
print(np.std(e) / np.mean(e) * 100)           # CV = 40.0 %
print(np.std(e, ddof=1) / np.sqrt(len(e)))    # standard error 0.756

size  = np.array([650, 785, 1200, 720, 975])
price = np.array([772000, 998000, 1200000, 800000, 895000])
print(np.cov(size, price)[0, 1])              # 33491250.0  (sample covariance, n-1)
print(round(np.corrcoef(size, price)[0, 1], 3))   # 0.867
```

In NumPy the default is the population formula (`ddof=0`); in Pandas `Series.var()` and `std()` default to the sample formula (`ddof=1`); in R `var()` and `sd()` use n - 1. Knowing the default avoids silent errors.

## Pitfalls and misconceptions
- Using the population formula on a sample underestimates the variance.
- Covariance depends on units; use correlation to compare strengths.
- Correlation does not imply causation.
- The 68-95-99.7 rule is for approximately normal data only.
- The notes list "moments" as data averages. More exactly, moments are expectations of powers of the variable: the mean is the first moment, variance the second central moment, skewness the third, kurtosis the fourth.

## Interview questions
1. **Why n - 1 for sample variance?** The sample mean is estimated from the same data, which shrinks deviations; n - 1 gives an unbiased variance estimate.
2. **Why SD over variance?** Same units as the data.
3. **What is the IQR good for?** A robust spread measure and the basis of the 1.5 x IQR outlier rule ([R day 5](14-r-strings-missing-values-and-outliers.md)).
4. **CV use?** Compare variability of variables with different units or means.
5. **Covariance vs correlation?** Correlation is covariance standardised by both SDs, bounded in [-1, 1].

## Recap
- Spread measures: range, IQR, variance, SD, CV.
- Population divides by N; sample divides by n - 1.
- Small SD means values are close to the mean.
- Correlation = scaled covariance.
- Check library defaults for `ddof`.

## Sources
- `ML/ALL.md` p.046 "Measure of Spread" (ABS guide; formula images not viewed), p.048 "Udemy - Variability" (28 course screenshots; two viewed, not embedded), p.049 "Day2", p.078 "Stats"
