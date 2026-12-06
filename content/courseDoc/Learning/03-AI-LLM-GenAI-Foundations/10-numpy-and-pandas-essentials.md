# NumPy and Pandas essentials

## Why it matters
Nearly every ML pipeline starts with arrays and data frames. The notes follow Jake VanderPlas's Python Data Science Handbook: why NumPy is fast, how boolean masks and fancy indexing work, what a Pandas Series and DataFrame are, and `loc` versus `iloc`.

## Core ideas
- **ndarray**: NumPy's efficient storage for dense, typed arrays. Operations run in compiled code, so they are much faster than Python loops.
- **ufunc (universal function)**: a vectorised function (`np.add`, `np.sqrt`) applied element-wise. The notes: ufuncs enhance efficiency of mathematical operations.
- **Boolean mask**: array of True/False used to select elements. The notes record the difference: `and` / `or` test the truth of a whole object, while `&` / `|` operate on bits (element-wise) inside each object. Use `&` and `|` with parentheses on arrays.
- **Fancy indexing**: index with arrays of integers to pick arbitrary elements.
- **axis**: the dimension an operation collapses. `axis=0` runs down rows (one result per column); `axis=1` runs across columns (one result per row).
- **Series**: a one-dimensional labelled array, "a specialised dictionary" mapping typed keys to typed values.
- **DataFrame**: a two-dimensional table of aligned Series sharing one index; columns can have different types and missing data.
- **`loc` vs `iloc`**: `loc` selects by label (`df.loc[2]` means the row labelled 2); `iloc` selects by integer position from the start.
- **MultiIndex**: hierarchical index for higher-dimensional data in a 2-D table.

## How it works
Vectorisation pushes the loop into C. Broadcasting stretches a smaller array across a larger one when shapes are compatible (trailing dimensions equal or 1). Pandas builds on NumPy arrays and adds labels and alignment: arithmetic aligns on index labels, producing NaN where labels do not match.

Notes on index handling: `reset_index()` turns the index into a column and creates a new default index; running it again on the same frame would insert another index column unless you pass `drop=True`. Other operations the notes list to study: filtering, `stack` / `unstack`, `concat`, `merge`, `pivot`. For loops over rows the notes mention `iteritems()` (Series items) and `itertuples()`.

> **Note (source conflict):** `iteritems()` was removed in Pandas 2.0. Use `items()` (also on DataFrame for column-wise iteration). `itertuples()` is current and much faster than `iterrows()`. Prefer vectorised operations over any row loop.

## Example
```python
import numpy as np
import pandas as pd

a = np.arange(12).reshape(3, 4)
print(a.sum(axis=0))          # column sums: [12 15 18 21]
print(a.sum(axis=1))          # row sums:    [ 6 22 38]
mask = (a > 3) & (a % 2 == 0) # parentheses needed with &
print(a[mask])                # [ 4  6  8 10]
print(a[[0, 2], [1, 3]])      # fancy indexing: elements (0,1) and (2,3) -> [ 1 11]

pop = pd.Series({"California": 38332521, "Texas": 26448193, "New York": 19651127})
print(pop["Texas"], pop.iloc[0])

df = pd.DataFrame({"state": ["TX", "NY", "CA"], "pop": [26.4, 19.7, 38.3]},
                  index=[10, 20, 30])
print(df.loc[10, "pop"])     # label 10 -> 26.4
print(df.iloc[0, 1])         # position 0 -> 26.4
df2 = df.reset_index(drop=True)   # new 0..n-1 index, old index discarded
print(df2.index.tolist())    # [0, 1, 2]

left = pd.DataFrame({"k": [1, 2], "x": ["a", "b"]})
right = pd.DataFrame({"k": [2, 3], "y": ["c", "d"]})
print(left.merge(right, on="k", how="outer"))
```

## Pitfalls and misconceptions
- `df.loc[2]` with an integer index looks up the label 2, not the second row.
- Chained indexing (`df[df.a > 1]["b"] = 0`) may assign to a copy; use `df.loc[df.a > 1, "b"] = 0`.
- `a and b` on arrays raises a ValueError; use `&`.
- Slicing a NumPy array returns a view; modifying it changes the original. Use `.copy()`.
- Mixed dtypes make Pandas columns `object`, which is slow.

## Interview questions
1. **Why is NumPy faster than lists?** Contiguous typed storage and compiled vectorised loops.
2. **`loc` vs `iloc`?** Label-based versus position-based.
3. **What does `axis=0` mean?** Operate along rows, producing one result per column.
4. **What is broadcasting?** Implicit expansion of compatible shapes so arrays of different shapes can be combined.
5. **How do you join two frames?** `merge` on keys with `how` = inner, left, right or outer; `concat` to stack.

## Recap
- Use vectorised ufuncs, not loops.
- Masks combine with `&`, `|`, `~` and parentheses.
- `axis` names the dimension that disappears.
- `loc` by label, `iloc` by position.
- `reset_index(drop=True)` discards the old index.
- Avoid deprecated `iteritems()`.

## Sources
- `ML/ALL.md` p.026 "Numpy - basic operations on Array", p.027 "Pandas" (links to Python Data Science Handbook chapters and a Towards Data Science index article; one index screenshot not embedded)
