# R: string manipulation, missing values and outliers

## Why it matters
Real data has messy text, gaps and extreme values. Day 5 of the course covers the three tools you reach for first: regular-expression string functions, NA handling and the boxplot (IQR) outlier rule.

## Core ideas
- **String functions**:
  - `sub(pattern, replacement, x)` replaces the first match in each element; `gsub` replaces all matches. `ignore.case = TRUE` makes matching case-insensitive.
  - `substr(x, start, stop)` extracts by position; `nchar(x)` gives the length of each string (not the vector length).
  - `strsplit(x, sep)` splits and returns a **list**; `unlist()` flattens it to a vector.
  - `paste(a, b, sep = "-")` joins strings (`paste0` has no separator).
  - `grep(pattern, x)` returns the **indices** of matches; `grepl` returns a **logical** vector.
  - `unique`, `table`, `length(unique())` for distinct values and counts.
- **Missing values**: `NA`. Most summaries return `NA` unless told `na.rm = TRUE`. Detect with `is.na()`, locate with `which(is.na(x))`, count per column with `colSums(is.na(df))`, and get the share with that count divided by `nrow(df)`.
- **Five-number summary**: min, Q1, median, Q3, max (`fivenum`, `summary`). **Boxplot rule**: a point is a suspected outlier if it lies above Q3 + 1.5 * IQR or below Q1 - 1.5 * IQR.

## How it works
**Strings.** `gsub("Tutorial", "Examples", x)` changes every occurrence, `sub` only the first per element. To flag products whose description mentions BEDROOM: `df$BEDROOM_YN <- grepl("BEDROOM", df$Description)` then subset on it. To normalise country names, `v[grep("America", v)] <- "USA"` rewrites every element that contains the pattern (including "United States of America").

**Missing values: three options** from the course: impute (replace), ignore (delete rows) or drop the column. Imputation is costly and can distort the data; model building needs enough data. The course heuristic: with 10 million records and 20% missing, ignoring those rows is fine; with 10,000 records and 20% missing, impute. Simple imputation is by the column mean (`mean(x, na.rm = TRUE)`); better methods are the `mice` package (multiple imputation by chained equations) and `randomForest::na.roughfix()`. The `airquality` data set has 37 missing Ozone values out of 153 rows (about 24%).

**Outliers.** For `mtcars$mpg` (32 cars): Q1 = 15.425, median = 19.2, Q3 = 22.8, so IQR = 7.375. Upper fence = 22.8 + 1.5 * 7.375 = 33.8625, lower fence = 15.425 - 11.0625 = 4.3625. The only point beyond a fence is 33.9 (Toyota Corolla). The course notes use 33.85 and 4.37 after rounding the quartiles. Boxplots draw exactly these fences.

## Example
```r
x <- c("R Tutorial Python Tutorial", "PHP Tutorial Python Tutorial", "Python Tutorial Python TUTORIAL")
sub("Tutorial", "Examples", x)               # first match only
gsub("Tutorial", "Examples", x, ignore.case = TRUE)

names <- c("Tarang Karoli", "Rahul Kumar", "Vibhu Gupta")
substr(names, nchar(names) - 3, nchar(names))   # last 4 characters of each
parts <- unlist(strsplit("I like R as an analytical tool", " "))
parts                                           # character vector of words

# missing values
colSums(is.na(airquality))                      # NA count per column
colSums(is.na(airquality)) / nrow(airquality)   # share missing
clean <- na.omit(airquality)                    # drop rows with any NA
airquality$Ozone[is.na(airquality$Ozone)] <- mean(airquality$Ozone, na.rm = TRUE)

# outliers
q <- quantile(mtcars$mpg, c(.25, .75)); iqr <- diff(q)
mtcars$mpg[mtcars$mpg > q[2] + 1.5*iqr | mtcars$mpg < q[1] - 1.5*iqr]   # 33.9
boxplot(mtcars$mpg)
```

Equivalent in Python (verified): `np.percentile(mpg, [25, 75])` gives 15.425 and 22.8 and the same fences; Pandas uses `df.isna().sum()`, `df.dropna()`, `df.fillna(df.mean())`.

## Pitfalls and misconceptions
- `length(x)` is the number of elements, `nchar(x)` the characters per element.
- Mean imputation shrinks variance and ignores relationships; for real work prefer model-based imputation, and add a "was missing" indicator when missingness is informative.
- Never impute using statistics from the test set; compute them on training data.
- Not every outlier is an error: investigate before deleting. The notes' supermarket example (times 5, 20, 7, 8, 10, 130 minutes with ages 18, 21, 17, 18, 19, 67) shows a genuine group that looks like an outlier.
- Regular-expression metacharacters (`.`, `*`, `+`) need escaping or `fixed = TRUE` in `gsub`.

## Interview questions
1. **`sub` vs `gsub`?** First match versus all matches.
2. **`grep` vs `grepl`?** Indices versus a logical vector.
3. **How do you handle missing data?** Delete rows, delete columns, or impute (mean, regression, multiple imputation) depending on how much is missing and why.
4. **State the IQR outlier rule.** Outside Q1 - 1.5 IQR or Q3 + 1.5 IQR.
5. **What is `na.rm`?** Argument telling a summary function to ignore missing values.

## Recap
- `sub`, `gsub`, `substr`, `strsplit`, `paste`, `grep`, `grepl`.
- `colSums(is.na(df))` is the quick missingness report.
- Delete, impute or drop: decide by amount and mechanism.
- Fences: Q1 - 1.5 IQR and Q3 + 1.5 IQR.
- Investigate outliers; do not delete blindly.

## Sources
- `ML/ALL.md` p.055 "Day5 - String Manipulation", p.054 "Day4" (grep, grepl section), p.056 "Day6 - DV and DE" (empty page)
