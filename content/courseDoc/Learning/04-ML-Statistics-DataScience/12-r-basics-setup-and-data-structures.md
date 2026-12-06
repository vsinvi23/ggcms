# R basics: setup, assignment and the six data structures

## Why it matters
R is still common in statistics-heavy teams (and the notes' course used it for the whole data-science sequence). Its idioms differ from Python: vectorised everything, one-based indexing, and a type system built on vectors. Most R bugs for newcomers come from coercion and recycling.

## Core ideas
- **Base R and RStudio**: base R is the language runtime (CRAN hosts it and its packages); RStudio is the IDE.
- **Packages**: `install.packages("pkg")` downloads and installs; `library(pkg)` loads for the session; `.libPaths()` shows where libraries are installed. If an install fails after download, the notes suggest unzipping the package into the `.libPaths()` location (a workaround; fixing the proxy or permission error is better).
- **Case sensitivity**: `Vec` and `vec` are different names.
- **Assignment**: `a = 5`, `a <- 5` (preferred), `5 -> a`. Names should not contain `-`.
- **Six data structures** (notes): vector, matrix, array, data frame, list, factor.
  - **Vector**: one-dimensional, all elements of one type.
  - **Matrix**: two dimensions, one type.
  - **Array**: more than two dimensions, one type.
  - **Data frame**: table whose columns can differ in type (like a spreadsheet or database table).
  - **List**: container of any mix of objects (vectors, matrices, data frames).
  - **Factor**: categorical vector stored as integer codes with labels, like an enum.
- **Vector types**: integer, numeric (double), character, logical, complex.

## How it works
- `c()` combines elements (it is not string concatenation). Mixing types coerces everything to the most general type: `c(10, 20, "x")` becomes a character vector.
- `1:100` makes a sequence; `class(1:100)` is `"integer"`, while `class(c(10, 11, 12))` is `"numeric"`.
- **Vectorised arithmetic**: `1:5 + 6:10` adds element by element. With unequal lengths, the shorter vector is **recycled**; if the longer length is not a multiple of the shorter, R recycles anyway and warns.
- Comparison is element-wise: `c(3, 3, 6, 4, 3) == 3` gives `TRUE TRUE FALSE FALSE TRUE`.
- **Matrix creation**: `dim(x) <- c(2, 4)` reshapes a vector; `matrix(1:40, 4, 10)` fills **column-wise** by default and `byrow = TRUE` fills row-wise. Index `m[row, col]`; `m[2, ]` is the second row and `m[, 4]` the fourth column (each returns a vector). Assigning a character into a numeric matrix converts the whole matrix to character.
- **Array** indexing `a[row, col, layer]`: `a[, , 3]` returns the third matrix.
- **List** indexing needs double brackets: `lst[[3]]` is the third element; `lst[[4]][2, ]` first extracts the matrix, then its second row. Typical use: capturing scraped web content that mixes tables and text.
- **Factor**: `as.factor(c("Male", "Female", ...))` creates levels sorted alphabetically and codes them as integers (`as.integer(f)`). Why: compact storage, and many ML algorithms need numeric representations of categories.

## Example
```r
# vectors and coercion
v <- c(10, 20, 30, "jitendra")
class(v)                    # "character"
1:5 + 6:10                  # 7 9 11 13 15
c(3, 4-1, 5+1, 6-2, 2+1) == 3

# matrix
x <- matrix(1:8, nrow = 2)           # column-wise: 1 3 5 7 / 2 4 6 8
x[2, ]                               # 2 4 6 8
x[, 3:4]                             # last two columns
x[2, 3] <- 100                       # numeric stays numeric
x[2, 3] <- "ABC"; typeof(x)          # "character": whole matrix coerced

# list
lst <- list(1:3, c("a", "b"), x)
lst[[3]][2, ]

# factor
g <- as.factor(c("Male", "Female", "Female", "Male", "Female", "Unknown"))
levels(g)                            # "Female" "Male" "Unknown"
as.integer(g)                        # 2 1 1 2 1 3
```

(R code in this module was not executed in this environment; outputs shown are the standard R behaviour.)

> **Note (source conflict):** in the notes, `1:10 + 16:18` is described as recycling the shorter vector; the actual R result also emits a warning ("longer object length is not a multiple of shorter object length").
## Pitfalls and misconceptions
- `c()` coerces silently; check `class()` after building a vector.
- R indexes from 1, not 0, and negative indices drop elements (`v[-1]`).
- Factors are not strings: `as.numeric(factor)` returns codes, not the labels; convert with `as.character` first.
- `[[ ]]` extracts an element, `[ ]` returns a sub-list.
- Windows paths need `/` or `\\`, not a single `\`.

## Interview questions
1. **Vector vs list?** A vector holds one type; a list holds any mix.
2. **Matrix vs data frame?** A matrix has one type; a data frame has one type per column.
3. **What is recycling?** Reusing the shorter vector in element-wise operations until lengths match.
4. **Why use factors?** Categorical data with fixed levels, compact storage and modelling support.
5. **How do you load a package?** Install once with `install.packages`, then `library()` each session.

## Recap
- Six structures: vector, matrix, array, data frame, list, factor.
- `c()` coerces to the most general type.
- Arithmetic is vectorised, with recycling.
- Matrices fill by column by default.
- Lists need `[[ ]]`.

## Sources
- `ML/ALL.md` p.053 "Day 3 - R DS and Environ Setup" (course exercises; file paths generalised)
