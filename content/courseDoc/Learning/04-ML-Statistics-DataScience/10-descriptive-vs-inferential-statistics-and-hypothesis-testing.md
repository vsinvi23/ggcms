# Descriptive vs inferential statistics and hypothesis testing

## Why it matters
Every A/B test, model coefficient and "is this change real?" question rests on hypothesis testing. The classic mistakes (misreading the p-value, confusing statistical with practical significance, picking the wrong test) are standard interview traps.

## Core ideas
- **Descriptive statistics**: summarise the data you have (centre, spread, shape, tables and charts). They make no claims beyond the data analysed.
- **Population**: all the data you are interested in. A property of a population is a **parameter** (mu, sigma).
- **Sample**: a subset used to represent the population. A property of a sample is a **statistic** (x-bar, s).
- **Inferential statistics**: use samples to generalise about populations. Two methods: **estimation of parameters** (point and interval estimates) and **testing of statistical hypotheses**. Sampling always has **sampling error**, so conclusions are uncertain.
- **Null hypothesis (H0)**: "nothing changed", no effect or no difference (the notes: the state of zero force). **Alternative hypothesis (H1)**: there is an effect or difference.
- **Significance level alpha**: the cut-off, chosen beforehand (commonly 0.05; 0.01 or 0.001 for stricter work). The confidence level is 1 - alpha.
- **p-value**: the probability, assuming H0 is true, of seeing a result at least as extreme as the one observed. It is a number between 0 and 1.
- **Z test**: population variance known (or large sample). **T test**: population variance unknown, estimated from the sample (the notes' "Stats to study").
- **Type I error**: reject a true H0 (probability alpha). **Type II error**: fail to reject a false H0 (probability beta; power = 1 - beta).

## How it works
The course's seven-step recipe:
1. State H0 (sample and population are the same) and H1 (they differ).
2. Choose the confidence level (95%, 99%, 99.9%).
3. Set alpha accordingly (0.05, 0.01, 0.001).
4. Run the experiment and obtain the test statistic and p-value.
5. Compare p with alpha.
6. If p < alpha, reject H0; otherwise fail to reject it.
7. Interpret in context. Mnemonic in the notes: "P low, null go".

Example from the notes: airline average delay is 8 minutes for the whole population, a sample shows 10 minutes; a test yields p = 0.03, below 0.05, so reject H0 at the 5% level.

> **Note (source conflict):** the notes read p = 0.03 as "95% confident the population is different from the sample". A p-value is not the probability that H0 is false, and it does not give a "95% confidence" that the difference is real. Correct reading: if H0 were true, results this extreme would occur about 3% of the time, so H0 is rejected at alpha = 0.05. Failing to reject H0 is also not proof that H0 is true.

**Which test to use** (Day 2 checklist): variable type (numeric or categorical), goal (comparison of means or medians, association, prediction), number of groups (one, two, more), design (paired or unpaired), and distribution (normal, non-normal, binomial). Examples [added background]:

| Situation | Test |
|---|---|
| One sample mean vs a known value | one-sample t test (z if sigma known) |
| Two independent group means, normal | two-sample (Welch) t test |
| Two paired measurements | paired t test |
| Non-normal, two groups | Mann-Whitney U (unpaired) or Wilcoxon signed-rank (paired) |
| More than two group means | ANOVA (Kruskal-Wallis if non-normal) |
| Two categorical variables | chi-square test of independence |
| Relationship of numeric variables | correlation, regression |

The notes ask how to test for normality and how to convert non-normal data; answers: Q-Q plot, Shapiro-Wilk, and transformations (log, square root) in [shape](09-shape-skewness-kurtosis-and-distributions.md).

One-sided and two-sided (left and right tail) tests: use a two-sided test unless you decided in advance that only one direction matters.

## Example
```python
from scipy import stats

before = [5.1, 4.9, 5.6, 5.8, 6.0, 5.5, 5.3, 5.7]
after  = [6.1, 5.9, 6.4, 6.6, 6.2, 6.8, 6.0, 6.3]

t, p = stats.ttest_1samp(before, 5.0)          # is the mean different from 5.0?
print(round(t, 2), round(p, 3))                # 3.75 0.007  -> reject H0 at 0.05

t, p = stats.ttest_ind(before, after, equal_var=False)   # Welch two-sample
print(round(t, 2), round(p, 4))                # -4.74 0.0003 -> groups differ
```

Reporting: "The mean differs from 5.0 (t(7) = 3.75, p = 0.007)". Add the effect size and a confidence interval, not only the p-value.

## Pitfalls and misconceptions
- p-value is not the probability that the hypothesis is true.
- Statistical significance is not practical importance; large samples make tiny effects significant.
- Testing many hypotheses inflates false positives; correct (Bonferroni, false discovery rate).
- Choosing alpha after seeing the data is p-hacking.
- Inferential results always carry uncertainty (the notes' main limitation), and some tests need assumptions (normality, equal variance) that must be checked.
- Descriptive statistics apply with certainty only to the data measured; they cannot be generalised alone (a drug that worked in your patients is not shown to work in others).

## Interview questions
1. **Population vs sample; parameter vs statistic?** Whole group versus subset; a parameter describes the population, a statistic the sample.
2. **Define p-value.** Probability of data at least this extreme if H0 is true.
3. **Z test or t test?** Z for known population variance or large samples; t when variance is estimated, especially with small n.
4. **Type I vs Type II error?** False positive (alpha) versus false negative (beta).
5. **What does "fail to reject H0" mean?** Not enough evidence against it; not proof of it.

## Recap
- Descriptive = describe data; inferential = generalise from a sample.
- Steps: hypotheses, alpha, test statistic, p-value, decision.
- p < alpha means reject H0; p is not P(H0 is true).
- Choose the test by variable type, groups, pairing and distribution.
- Always report effect size and uncertainty.

## Sources
- `ML/ALL.md` p.049 "Day2", p.050 "Descriptive Statistics", p.051 "Inferential Statistics and FAQ", p.052 "Hypothesis Testing" (a stub; one intro paragraph), p.065 "Stats to study", p.078 "Stats" (Laerd Statistics guides)
