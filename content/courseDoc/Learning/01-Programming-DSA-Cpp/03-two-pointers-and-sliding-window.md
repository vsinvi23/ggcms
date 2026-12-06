# Two pointers and sliding window

## Why it matters
Both techniques replace a nested loop with a single pass, cutting O(n^2) or O(n^3) brute force to O(n). They are among the most common patterns in coding interviews on arrays and strings.

## Core ideas
- **Two pointers**: two indexes move over a sequence, and you compare the elements they point at. Typical shapes: opposite ends moving inward (usually on a sorted array), or a slow and a fast pointer moving the same way.
- **Sliding window**: a special two-pointer form in which the pointers `left` and `right` bound a contiguous sub-range (the window). The window expands and shrinks while you maintain some summary (sum, count, set of characters).
- Per the source, a sliding window is an extension of the two-pointer approach in which the window is actively adjusted.

## How it works
**Opposite-end two pointers** (sorted input): compare `a[l] + a[r]` to the target. If too small, `l++`; if too big, `r--`. Each step discards at least one candidate, so O(n).

**Fixed-size window**: sum the first k elements, then slide: add the new right element, subtract the element leaving on the left.

**Variable-size window**: grow `right` each step; while the window violates the rule, grow `left` to repair it. Each index enters and leaves the window at most once, so O(n) overall.

```mermaid
flowchart LR
    A[add a right] --> B{window valid?}
    B -- yes --> C[record best answer]
    B -- no --> D[advance left, update summary]
    D --> B
    C --> A
```

## Example
Maximum sum of a subarray of size k (the source's example scenario), and longest substring without repeats (one of its listed use cases).

```cpp
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>

long long maxSumSizeK(const std::vector<int>& a, size_t k) {
    if (k == 0 || a.size() < k) return 0;
    long long sum = 0;
    for (size_t i = 0; i < k; ++i) sum += a[i];
    long long best = sum;
    for (size_t i = k; i < a.size(); ++i) {
        sum += a[i] - a[i - k];           // slide window by one
        best = std::max(best, sum);
    }
    return best;
}

int longestUniqueSubstring(const std::string& s) {
    std::unordered_map<char, int> last;   // last seen index
    int best = 0, left = 0;
    for (int right = 0; right < (int)s.size(); ++right) {
        auto it = last.find(s[right]);
        if (it != last.end() && it->second >= left) left = it->second + 1;
        last[s[right]] = right;
        best = std::max(best, right - left + 1);
    }
    return best;
}
```

Trace `maxSumSizeK({2,1,5,1,3,2}, 3)`: windows sum to 8, 7, 9, 6; answer 9.

## Pitfalls and misconceptions
- Sliding window needs a **contiguous** range. For subsequences use DP.
- Variable windows with negative numbers can break monotonic "shrink when too big" logic (for example, subarray-sum problems with negatives need prefix sums and a hash map) [added background].
- Off-by-one in window length: it is `right - left + 1`.
- Opposite-end two pointers usually require **sorted** input.

> **Note (source conflict):** the source lists "finding the longest increasing subsequence" as a two-pointer use case. LIS is normally solved by dynamic programming (O(n^2)) or patience sorting with binary search (O(n log n)), not by two pointers. The source's "Two Pointers" version of max subarray sum of size k is also vague; the standard solution is the fixed sliding window above. The source also says two pointers "usually move in the same direction"; the classic pair-sum form moves them toward each other.

## Interview questions
1. **How does a sliding window get O(n)?** Each element is added once and removed at most once.
2. **Two pointers vs sliding window?** Two pointers compares elements at two positions to find a pair or relation; sliding window tracks the aggregate of the range between pointers.
3. **Remove duplicates from a sorted array in place?** Slow pointer marks the write position, fast pointer scans; copy when `a[fast] != a[slow]`.
4. **Minimum window substring approach?** Variable window with a need-count map; expand until valid, then shrink to minimize.
5. **Why sort first for pair-sum with two pointers?** Ordering lets you decide which pointer to move.

## Recap
- Two nested loops over a range often collapse to one pass.
- Fixed window: add new, drop old.
- Variable window: expand right, repair with left.
- Maintain the window summary incrementally.
- Check for sorted input and non-negative values before choosing the technique.

## Sources
- LearnRevisit p.006 "2 pointer and Sliding window" (excerpts from a web search summary and a Medium article "Two Pointers technique / Sliding Window", wizzywooz).
