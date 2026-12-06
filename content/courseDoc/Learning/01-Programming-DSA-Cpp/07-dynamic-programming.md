# Dynamic programming: patterns and practice

## Why it matters
Dynamic programming (DP) turns exponential recursion into polynomial time by solving each subproblem once. Interviews group DP problems into a handful of recurring patterns; recognising the pattern is most of the work.

## Core ideas
- **Dynamic programming**: solve a complex problem by breaking it into simpler subproblems, solve each once, store the solution in a memory structure (array, map), and look it up when the subproblem recurs.
- **Memoization**: storing computed subproblem results (top-down). **Tabulation** fills a table bottom-up [added background].
- **Overlapping subproblems** and **optimal substructure** are the two conditions for DP [added background].
- Subproblem solutions are indexed by their input parameters, so lookup is cheap.
- Tagline from the source: "Those who cannot remember the past are condemned to repeat it."

## How it works
Steps [added background]:
1. Define the state: what do the parameters of the subproblem mean?
2. Write the recurrence in terms of smaller states.
3. Set base cases.
4. Choose order: memoized recursion, or loops that fill the table so dependencies are ready.
5. Read the answer from the final state; optionally compress space.

The source records the "Grokking DP" pattern list (Educative) as five patterns:

| Pattern | Typical problems |
|---|---|
| 1. 0/1 knapsack | 0/1 knapsack, equal subset sum partition, subset sum, minimum subset sum difference, count of subset sum, target sum |
| 2. Unbounded knapsack | unbounded knapsack, rod cutting, coin change, minimum coin change, maximum ribbon cut |
| 3. Palindromic subsequence | longest palindromic subsequence/substring, count palindromic substrings, minimum deletions to make palindrome, palindromic partitioning |
| 4. Fibonacci numbers | Fibonacci, staircase, number factors, minimum jumps to reach the end, minimum jumps with fee, house thief |
| 5. Longest common substring family | LCS (substring and subsequence), min deletions/insertions to transform a string, LIS, max sum increasing subsequence, shortest common supersequence, longest repeating subsequence, longest bitonic subsequence, edit distance, string interleaving |

The second source (Medium "Top 50 Dynamic Programming Practice Problems", Coding Freak) lists 50 problems in similar families: LCS and variants, edit distance, matrix chain multiplication, minimum cost path in a grid, knapsack, partition, subset sum, rod cutting, coin change, word break, wildcard matching, Kadane's maximum subarray, Bellman-Ford, Floyd-Warshall, pots of gold, and others. See the full set at the source URL rather than here.

## Example
0/1 knapsack, the first pattern. `dp[w]` is the best value using capacity `w`.

```cpp
#include <algorithm>
#include <vector>

int knapsack01(const std::vector<int>& wt, const std::vector<int>& val, int cap) {
    std::vector<int> dp(cap + 1, 0);
    for (size_t i = 0; i < wt.size(); ++i)
        for (int w = cap; w >= wt[i]; --w)         // reverse: each item used once
            dp[w] = std::max(dp[w], dp[w - wt[i]] + val[i]);
    return dp[cap];
}
```

Trace: weights {1,3,4}, values {15,20,30}, capacity 4. Best is items 1+2 (weight 4, value 35), so `dp[4] = 35`. Looping `w` upward instead of downward would allow reuse and solve the **unbounded** variant (pattern 2).

## Pitfalls and misconceptions
- DP is not "just recursion with a cache"; the hard part is defining the state so that it is small.
- Loop direction matters in knapsack: downward for 0/1, upward for unbounded.
- Substring means contiguous, subsequence does not; the recurrences differ.
- Memory: full 2-D tables can often shrink to a row or two.
- DP is not divide and conquer; D&C subproblems typically do not overlap.

## Interview questions
1. **When does DP apply?** Overlapping subproblems plus optimal substructure.
2. **Memoization vs tabulation?** Top-down on demand with recursion versus bottom-up filling a table; same complexity, different overhead and stack use.
3. **Time and space of LCS?** O(m*n) time; O(m*n) space, reducible to O(min(m,n)) if only the length is needed.
4. **Coin change minimum coins recurrence?** `dp[a] = 1 + min(dp[a - c])` over coins `c <= a`, with `dp[0] = 0`.
5. **Which pattern is "house thief"?** Fibonacci pattern: `dp[i] = max(dp[i-1], dp[i-2] + nums[i])`.

## Recap
- DP stores subproblem answers to avoid recomputation.
- Define state, recurrence, base case, order.
- Learn the five families; most problems are variations.
- Knapsack loop direction separates 0/1 from unbounded.
- Often reduces space by keeping only needed rows.

## Sources
- LearnRevisit p.018 "DP" (Educative "Grokking Dynamic Programming Patterns" outline).
- LearnRevisit p.019 "Homepage" (Medium article "Top 50 Dynamic Programming Practice Problems"; images p019_img02 quote card used only as the tagline, other images are web-page decoration and skipped).
- LearnRevisit p.010 "Links from Tabs" (Medium "Less repetition, more dynamic programming" link, reference only).
- LearnRevisit p.032 "Course for competitive programming" (DP and bitmasking syllabus).
