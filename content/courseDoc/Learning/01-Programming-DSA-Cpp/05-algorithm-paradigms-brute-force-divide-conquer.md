# Algorithm paradigms: brute force and divide and conquer

## Why it matters
Most interview solutions begin with a brute-force baseline and then improve it with a paradigm. Knowing the shape of brute force and of divide and conquer lets you describe cost clearly and spot when to switch to DP or greedy.

## Core ideas
- **Brute force**: generate all possible solution candidates and check each one.
- **Greedy**: build a solution by always taking the locally best step (the course pairs it with brute force) [added background].
- **Divide and conquer**: split a problem into subproblems, solve the micro-problem, and assemble the parent solution, applying the idea recursively.
- **DP** differs from divide and conquer when subproblems overlap. See [07-dynamic-programming.md](07-dynamic-programming.md).
- Course outline also lists branch and bound, P vs NP, input size in bits, and heuristics/approximation as "very hard problems" topics; the notes only record the headings.

## How it works
**Brute force.** The slide's example is a 5-digit lock: 10 x 10 x 10 x 10 x 10 = 100,000 combinations. Generate every candidate, test each. A routing example in the same slide shows many paths in a graph where all paths would have to be enumerated. Cost grows exponentially, so it only works for small inputs.

![Brute force on a five-digit combination](assets/brute-force-combinations.png)

The image shows a five-digit counter "00002" with the arithmetic 10x10x10x10x10 = 100,000 combinations and a graph below with two highlighted end nodes.

**Divide and conquer** answers three questions:

![Three questions for divide and conquer](assets/divide-and-conquer-three-questions.png)

1. How to divide into sub-problems?
2. How to solve the micro-problem (base case)?
3. How to assemble the parent solution?

For **quicksort** (from the course slide):
- Divide: pick an element, split the rest into a "smaller than" and a "larger than" array.
- Micro-problem: a single element is already sorted.
- Assemble: merge the smaller part, the pivot, and the larger part.
- Cost: worst case N levels with up to N elements each = O(N^2); average case log2 N levels = O(N log2 N).

![Quicksort as divide and conquer, worst and average case](assets/quicksort-divide-and-conquer.png)

```mermaid
flowchart TD
    A["sort [5,2,8,1,9,3]"] --> B[pivot 5]
    B --> C["smaller [2,1,3]"]
    B --> D["larger [8,9]"]
    C --> E[sort recursively]
    D --> F[sort recursively]
    E --> G["concat: sorted smaller + 5 + sorted larger"]
    F --> G
```

### Figure: other divide-and-conquer examples

![Other divide-and-conquer examples: merge sort, binary search, large multiplication, closest pair](assets/divide-and-conquer-other-examples.png)

The slide lists four more problems that fit the same three questions. Merge sort merges two sorted lists (1,4,7,10 and 2,3,8,9 into 1,2,3,4,7,8,9,10). Binary search discards part of a sorted list each step. Multiplication of large numbers and matrices splits the operands into halves. Closest pair of points in a plane splits the points with a vertical line and handles each side. Take from it: recognise the shape (split, solve small, combine); the combine step is where the cost lives.

## Example
Merge sort illustrates all three questions with a guaranteed O(n log n):

```cpp
#include <algorithm>
#include <vector>

void mergeSort(std::vector<int>& a, int lo, int hi) {   // sorts [lo, hi)
    if (hi - lo < 2) return;                            // micro-problem
    int mid = lo + (hi - lo) / 2;
    mergeSort(a, lo, mid);                              // divide
    mergeSort(a, mid, hi);
    std::inplace_merge(a.begin() + lo, a.begin() + mid, a.begin() + hi); // assemble
}
```

Recurrence: T(n) = 2T(n/2) + O(n) which solves to O(n log n) by the master theorem [added background].

## Pitfalls and misconceptions
- Quicksort worst case is not rare with a bad pivot rule on sorted input (first or last element as pivot); use random or median-of-three pivots.
- Brute force is not always wrong. For n <= ~20 subsets, 2^n is fine [added background].
- Divide and conquer with overlapping subproblems (naive Fibonacci) is exponential; memoize.
- Do not confuse "divide and conquer" with "greedy": greedy never revisits a choice.

## Interview questions
1. **What three steps define divide and conquer?** Divide, solve the base case, combine.
2. **Why is merge sort O(n log n)?** log n levels, O(n) merging per level.
3. **When is brute force acceptable?** Small input sizes or as a correctness oracle for testing a faster solution.
4. **DP vs divide and conquer?** DP reuses overlapping subproblem results; plain D&C subproblems are independent.
5. **Quicksort worst case?** O(n^2) when partitions are maximally unbalanced.

## Recap
- Start with brute force, state its cost, then improve.
- D&C = divide, base case, combine.
- Quicksort: O(n log n) average, O(n^2) worst.
- Merge sort: stable, guaranteed O(n log n), O(n) extra space.
- Watch for overlapping subproblems and switch to DP.

## Sources
- LearnRevisit p.016 "-Brute Force" (slide image p016_img01).
- LearnRevisit p.017 "-Divide n conquer" (images 01 and 03 used; 02 and 04 not viewed).
- Pluralsight "Algorithmics" course table of contents seen in p.015 images.
- Related: [06-sorting-algorithms.md](06-sorting-algorithms.md).
