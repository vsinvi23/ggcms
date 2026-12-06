# Linear regression: fitting, R-squared, F-statistic and reading the output

## Why it matters
Linear regression is the baseline for any numeric prediction and the main tool for "driver analysis" (which factors move the outcome). Reading the summary table correctly (coefficients, p-values, R-squared, adjusted R-squared, F) is a core skill. The notes combine a Day 8 R lesson with a Udemy statistics course.

## Core ideas
- **Regression problem**: predict a continuous variable (price, demand, temperature, vibration, ticket counts, visitors next week).
- **Model**: Price = A + B * Size + C * Crime + D * Pollution + ... + error. **Dependent variable (DV)** = target; **independent variables (IDVs)** = predictors. **A** is the intercept (base value when predictors are zero); **B, C, D** are coefficients (change in the DV for a one-unit change in that predictor, holding the others fixed).
- **Fitted (predicted) value** and **residual** = actual - predicted.
- **OLS (ordinary least squares)**: choose coefficients that minimise the sum of squared residuals.
- **SST** (total sum of squares) = sum of (y - mean(y))^2; **SSR** (regression or explained) = sum of (fitted - mean(y))^2; **SSE** (error or residual) = sum of residual^2. Identity: **SST = SSR + SSE**. (Other names in the notes: ESS and TSS and RSS, and naming conventions differ between textbooks; ESS often means explained, RSS residual.)
- **R-squared** = SSR / SST = 1 - SSE / SST: share of the variation in the DV explained by the model. It never decreases when you add a predictor.
- **Adjusted R-squared** = 1 - (1 - R^2) * (n - 1) / (n - k - 1), with n observations and k predictors. It penalises useless predictors and rises only if a new variable improves the fit more than chance would. It is almost always smaller than R-squared.
- **F-statistic**: tests H0 that all slope coefficients are zero; F = (SSR / k) / (SSE / (n - k - 1)).
- **RMSE** = sqrt(mean squared error): error in the units of the DV.
- **Omitted variable bias**: leaving out a relevant variable pushes its effect into the error term, which then has a systematic (non-random) part and biases the other coefficients.

## How it works
Workflow from the Day 8 notes:
1. Choose predictors using the correlation matrix: a high absolute correlation with the DV suggests a useful predictor (sign shows direction). Very high correlation **between predictors** (multicollinearity) is a problem: they carry the same information, so drop one.
2. Split into train and test (70/30), with `set.seed()` so the split is reproducible.
3. Fit with all variables, then read the coefficient table: the p-value for each predictor tests H0 "this predictor has no effect". Low p (below alpha 0.05) means reject H0, so the variable is significant ("P low, null go"). Remove insignificant variables and refit.
4. Check R-squared, adjusted R-squared, and RMSE or MSE on the test set.

Assumptions [added background]: linear relationship, independent errors, normally distributed residuals (important for small-sample inference), homoscedasticity (constant error variance, the Udemy course's "normality and homoscedasticity"), and no strong multicollinearity. Diagnose with residual plots, Q-Q plots and variance inflation factors (VIF).

> **Note (source conflict):** two statements in the notes need care. (1) "Estimate term shows the highest impact: largest magnitude" holds only if predictors are on comparable scales; use standardised coefficients to compare. (2) "More than 70% R-squared is considered good for production" is a rule of thumb; acceptable R-squared depends on the domain (and a high R-squared does not prove correct specification). Also the notes call R-squared and adjusted R-squared "not sensitive to the number of IDVs"; only the adjusted version corrects for it.

## Example
Least squares from scratch on synthetic data (price depends on size and crime, age is noise); output computed with NumPy 2.x:

```python
import numpy as np
rng = np.random.default_rng(0); n = 100
size  = rng.uniform(40, 120, n)
crime = rng.uniform(0, 10, n)
age   = rng.uniform(0, 30, n)
y = 20 + 3*size - 5*crime + rng.normal(0, 15, n)

X = np.column_stack([np.ones(n), size, crime, age])
b, *_ = np.linalg.lstsq(X, y, rcond=None)
res = y - X @ b
sse = (res**2).sum(); sst = ((y - y.mean())**2).sum(); ssr = sst - sse
k = 3
r2  = 1 - sse/sst
adj = 1 - (1 - r2) * (n - 1) / (n - k - 1)
F   = (ssr/k) / (sse/(n - k - 1))
print(b.round(2))                       # [15.02  2.96 -4.77  0.41]  true: 20, 3, -5, 0
print(round(r2, 3), round(adj, 3), round(F, 1))   # 0.965 0.964 890.0
```

The age coefficient is near zero; a significance test would show it is not different from zero, so it would be dropped. In R the same workflow is:

```r
set.seed(123)
idx   <- sample(nrow(df), 0.7 * nrow(df))
train <- df[idx, ];  test <- df[-idx, ]
fit   <- lm(price ~ ., data = train)
summary(fit)                      # coefficients, p-values, R-squared, adjusted R-squared, F
pred  <- predict(fit, newdata = test)
sqrt(mean((test$price - pred)^2)) # RMSE on test data
```

## Pitfalls and misconceptions
- Adding variables always raises R-squared; judge by adjusted R-squared and test error.
- A significant coefficient is not proof of causation.
- Extrapolating beyond the range of the data is unreliable.
- Highly correlated predictors make coefficients unstable and p-values misleading.
- Using the correlation matrix only for selection misses interactions and nonlinear effects.

## Interview questions
1. **What does OLS minimise?** The sum of squared residuals.
2. **R-squared vs adjusted R-squared?** The first never falls when predictors are added; the second penalises irrelevant predictors.
3. **State SST = SSR + SSE.** Total variation equals explained plus unexplained variation.
4. **What does a high p-value for a predictor mean?** Fail to reject H0 of zero effect; the variable adds no detectable explanatory value.
5. **What is multicollinearity?** Strong correlation between predictors, which inflates coefficient variance.

## Recap
- Fit by least squares; read coefficients, p-values, R-squared, adjusted R-squared, F.
- R-squared = SSR / SST; adjusted R-squared corrects for the number of predictors.
- Remove collinear and insignificant predictors, validate on test data.
- Check residual assumptions.
- Beware omitted variables and over-reading R-squared.

## Sources
- `ML/ALL.md` p.058 "Day-8 Linear regression", p.065 "Stats to study" (R-squared, F statistic, omitted variable bias, normality and homoscedasticity; Udemy screenshots, two viewed, not embedded)
