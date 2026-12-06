# R: reading data and manipulating data frames

## Why it matters
Most analysis time goes into loading, subsetting, sorting, joining and summarising tables. The Day 4 and Day 5 notes work through a retail transactions file (Online Retail), a wholesale customers CSV, built-in datasets (`mtcars`, `iris`, `airquality`) and a SQLite database. This doc consolidates the commands and fixes two mistakes in the notes.

## Core ideas
- **Data sources and readers**:
  - CSV: `read.csv("path.csv")`. Windows paths need `/` or `\\`.
  - Excel: packages such as `openxlsx` (`read.xlsx`), `XLConnect` or `xlsx`.
  - Unstructured text: `readLines(path)` returns a character vector with one element per line.
  - XML: `XML::xmlParse()`. HTML tables: `XML::readHTMLTable()` returns a **list** of data frames.
  - Databases: `DBI` with a driver (`RSQLite`, `RMySQL`, `RODBC` for ODBC sources). `dbConnect`, `dbListTables`, `dbListFields`, `dbReadTable`, `dbGetQuery`, `dbDisconnect`.
  - SAS: `sas7bdat::read.sas7bdat()`. SPSS: `foreign::read.spss()`.
- **Inspect**: `str(df)`, `head(df, n)` (default 6 rows), `tail(df, n)`, `nrow`, `ncol`, `dim`, `names` / `colnames`, `length(df)` (number of columns).
- **Select**: `df[rows, cols]`, negative index drops (`df[, -3]`), `subset(df, condition)`.
- **Modify**: `df$new <- expr`; drop a column with `df$col <- NULL`; rename with `names(df)[1] <- "InvoiceNumber"`; convert type with `as.character`, `as.integer`.
- **Sort**: `sort(v)` returns sorted values; `order(v)` returns the **indices** that sort; `v[order(-v)]` sorts descending.
- **Apply family**: `apply(m, 2, mean)` (column-wise; `1` for rows), `lapply`, `sapply`, `mapply`, `vapply`, and `tapply(x, group, fun)` for grouped summaries.
- **Combine**: `rbind` stacks rows (same column names and count); `cbind` joins columns (same rows); `merge` joins on keys.

## How it works
`merge(A, B)` is an inner join on shared column names; `all = TRUE` gives a full outer join, `all.x = TRUE` a left join, `all.y = TRUE` a right join. `table(x)` counts values; `table(x, y)` is a cross tabulation; `unique(x)` and `length(unique(x))` give distinct values and their count.

Typical flow from the notes: read the file, check `str()` and `head()`, fix types (for example `CustomerID` to character), subset rows and columns, add derived columns (price in INR as price times a rate), handle missing values ([next doc](14-r-strings-missing-values-and-outliers.md)), then aggregate.

## Example
```r
# built-in data: no file needed
head(mtcars, 3)
apply(mtcars, 2, mean)                         # column means
tapply(mtcars$mpg, mtcars$gear, mean)          # mean mpg by number of gears
tapply(mtcars$mpg, list(mtcars$gear, mtcars$cyl), mean)

# subset with AND / OR
cheap4 <- subset(mtcars, mpg > mean(mpg) & cyl == 4)

# sort a data frame by two keys: mpg descending, then hp ascending
mtcars_sorted <- mtcars[order(-mtcars$mpg, mtcars$hp), ]

# joins
A <- data.frame(letter = LETTERS[8:12], a = 1:5)
B <- data.frame(letter = LETTERS[c(8, 10, 12, 14)], b = c(0.1, 0.2, 0.3, 0.4))
merge(A, B)                 # inner: H, J, L
merge(A, B, all.x = TRUE)   # left:  all of A
merge(A, B, all = TRUE)     # outer

# SQLite
library(DBI); library(RSQLite)
con <- dbConnect(SQLite(), "database.sqlite")
dbListTables(con)
dbGetQuery(con, "SELECT * FROM Player WHERE weight > 220")
dbDisconnect(con)
```

(R snippets are standard usage; not executed in this environment.)

> **Note (source conflict):** two things in the Day 4 notes are bugs. (1) `Retail$UnitPrice <- sort(Retail$UnitPrice)` sorts one column on its own, which breaks the alignment between columns; sort rows with `Retail[order(Retail$UnitPrice), ]`. (2) `order(-Retail$Quantity, Retail_BKP$UnitPrice)` mixes the working frame with a backup; use one object. Also, the apply-family list in the notes mentions `ldply` and `ddply`; those belong to the `plyr` package, not base R.

## Pitfalls and misconceptions
- `subset()` is fine interactively; inside functions prefer `df[cond, ]` to avoid evaluation surprises.
- `rm(obj)` frees memory, but R's garbage collector also reclaims unused objects.
- `readHTMLTable` returns a list, even if there is only one table.
- Never embed database host, user or password in scripts; read them from environment variables. The notes' example had a connection string with credentials, which is [redacted] here.
- `read.csv` converts strings to factors only in R before 4.0; check `stringsAsFactors` in old code.

## Interview questions
1. **`sort` vs `order`?** `sort` returns values; `order` returns the positions, so it can reorder a whole data frame.
2. **How do you join two data frames?** `merge` with `all`, `all.x`, `all.y` for outer and left/right joins.
3. **`apply` vs `tapply`?** `apply` runs a function over matrix margins; `tapply` over groups defined by a factor.
4. **rbind vs cbind?** Add rows versus add columns.
5. **How do you read from a database in R?** DBI connection with a driver, then `dbGetQuery`.

## Recap
- Pick the reader for the source: csv, xlsx, readLines, XML, DBI, SAS, SPSS.
- Inspect with `str`, `head`, `dim`.
- Sort data frames with `df[order(...), ]`.
- Join with `merge`; summarise by group with `tapply`.
- Keep credentials out of code.

## Sources
- `ML/ALL.md` p.054 "Day4 - R - Reading and Processing" (credentials and local paths redacted), p.055 "Day5 - String Manipulation" (rbind, cbind, merge, table sections)
