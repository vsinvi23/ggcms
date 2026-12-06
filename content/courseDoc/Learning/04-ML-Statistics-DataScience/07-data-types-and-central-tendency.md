# Types of data and measures of central tendency

## Why it matters
The first question about any variable is what kind it is, because that decides which summary is valid. The mean of a categorical code or the average of a skewed income column are classic errors. This doc combines the Day 1 course notes with the Laerd Statistics guide on mean, median and mode.

## Core ideas
- **Quantitative data**: numeric measures (how many, how much, how often). **Qualitative data**: types or categories, which may be named, symbolised or numerically coded.
- **Measurement scales** (the notes call them nominal, ordinal, interval, ratio):
  - **Nominal**: named categories without order (eye colour, gender, transport type).
  - **Ordinal**: ordered categories with no standard gap (happiness on a 1-10 scale, finishing position in a race).
  - **Interval**: ordered numbers with equal, meaningful gaps but no true zero (temperature in Celsius).
  - **Ratio**: interval plus a true zero, so ratios make sense (height, weight; no negative values).
- **Measure of central tendency**: one value describing the centre of a data set.
  - **Mean** = sum of values / number of values. Sample mean x-bar = (x1 + ... + xn) / n.
  - **Median**: the middle value of the sorted data; for an even count, the average of the two middle values.
  - **Mode**: the most frequent value; may be non-unique, or absent for continuous data.

## How it works
Properties and when to use each:
- The mean uses every value, and the deviations from the mean always sum to zero. It is pulled by outliers and by skew.
- The median is robust to outliers and skew. Prefer it for skewed data (income is the classic example), ordinal data and when outliers exist.
- The mode is the only valid measure for nominal data, and is rarely used for continuous data. It can mislead when the most common value lies far from the bulk of the data.
- For symmetric (for example normal) distributions the mean, median and mode coincide and the mean is preferred because it uses all the data.

| Data type | Best centre |
|---|---|
| Nominal | mode |
| Ordinal | median (and mode) |
| Interval or ratio, symmetric | mean |
| Interval or ratio, skewed or with outliers | median |

Statisticians disagree on whether a mean is legitimate for ordinal data; means of Likert scores are common in research.

Relation to skew: if the mean is greater than the median, the distribution is typically right-skewed (positive skew); mean less than median suggests left (negative) skew; equal suggests symmetry. See [shape and skew](09-shape-skewness-kurtosis-and-distributions.md). The Day 2 course note on the bike-share data applies this: mean above median means right-skewed data, and the mode (5 riders most often) describes the typical case.

Course rule of thumb from Day 2: mean for continuous data without outliers, median when outliers are present (values that distort the mean), mode for categorical data.

## Example
Salaries (thousands) with one outlier: 2, 3, 3, 5, 7, 9, 30.

```python
import statistics as st
x = [2, 3, 3, 5, 7, 9, 30]
print(st.mean(x), st.median(x), st.mode(x))   # 8.428571428571429  5  3
```

The mean (8.4) is dragged up by 30; the median (5) describes the typical value. Even-count median: for [1, 2, 3, 4], median = (2 + 3) / 2 = 2.5. The notes' ten-score example gives 55.5 the same way (average of the 5th and 6th values).

Day 1 puzzle in the notes: marks of 90 in physics and 95 in chemistry do not prove the student is better at chemistry, because the class distributions (centre and spread) may differ; compare z-scores ([spread](08-measures-of-spread-variance-and-standard-deviation.md)).

## Pitfalls and misconceptions
- Averaging categories coded as numbers (1 = male, 2 = female) is meaningless.
- The notes say "the mean is best as it is impacted most by any change in data or outlier". That sensitivity is a strength only when you want every value to count; for skewed data it is a weakness.
- The median and mean always exist for numeric data and are unique; the mode may be several values (bimodal data).
- Mean of means is only the overall mean when group sizes are equal.
- A mean can be a value no observation has (for example 2.4 children).

## Interview questions
1. **When is the median better than the mean?** Skewed data, outliers or ordinal data.
2. **Which centre for nominal data?** Mode.
3. **Distinguish interval and ratio scales.** Both have equal gaps; only ratio has a true zero.
4. **What does mean > median suggest?** Right (positive) skew.
5. **Can a data set have more than one mode?** Yes, multimodal data.

## Recap
- Know the scale: nominal, ordinal, interval, ratio.
- Mean for symmetric numeric data; median for skewed; mode for nominal.
- Mean greater than median indicates right skew.
- Outliers move the mean, not the median.
- Compare across groups with standardised scores, not raw marks.

## Sources
- `ML/ALL.md` p.044 "Day1", p.045 "Measure of Central tendency : Mean median mode" (Laerd Statistics; small formula images not embedded), p.047 "Skew Distribution" (quantitative vs qualitative, ABS), p.049 "Day2", p.078 "Stats"
