# Sorting algorithms compared

## Why it matters
Sorting is a staple interview topic and a building block for binary search, two pointers and many greedy solutions. You should be able to state complexity, stability and space for each algorithm and justify a choice.

## Core ideas
- **In-place**: uses O(1) extra space (not counting recursion stack).
- **Stable**: equal keys keep their original relative order.
- **Adaptive**: runs faster when the input is already nearly sorted.
- **Comparison sort lower bound**: no comparison-based sort beats O(n log n) in the worst case [added background].

## How it works
| Algorithm | Best | Average | Worst | Space | Stable | Notes |
|---|---|---|---|---|---|---|
| Insertion | O(n) | O(n^2) | O(n^2) | O(1) | Yes | Adaptive; great for small or nearly sorted data |
| Selection | O(n^2) | O(n^2) | O(n^2) | O(1) | No | Few swaps (at most n-1) |
| Bubble | O(n) with early exit | O(n^2) | O(n^2) | O(1) | Yes [added background] | Teaching only |
| Merge | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes | Good for linked lists and external sort |
| Quick | O(n log n) | O(n log n) | O(n^2) | O(log n) stack | No | Fast in practice, cache friendly |

- **Insertion sort** builds a sorted prefix, inserting each next element into its place.
- **Selection sort** repeatedly picks the minimum of the unsorted part and swaps it to the front. It is useful when writes are expensive, because it does at most n-1 swaps.
- **Bubble sort** swaps adjacent out-of-order pairs repeatedly; an early-exit flag gives O(n) on sorted input.
- **Merge sort** splits in halves, sorts each, merges. Predictable and stable but needs O(n) extra memory.
- **Quick sort** partitions around a pivot and recurses. Improvements named in the source: median-of-three pivot, tail recursion, switching to insertion sort for small subarrays.

The LeetCode plan also asks you to know heap sort (in place, O(1) extra space, O(n log n)), the meaning of stability, and external sort (concept only). See [17-leetcode-study-plan.md](17-leetcode-study-plan.md).

## Example
Insertion sort, stable and adaptive:

```cpp
#include <vector>

void insertionSort(std::vector<int>& a) {
    for (size_t i = 1; i < a.size(); ++i) {
        int key = a[i];
        size_t j = i;
        while (j > 0 && a[j - 1] > key) {   // strict > keeps equal keys in order (stable)
            a[j] = a[j - 1];
            --j;
        }
        a[j] = key;
    }
}
```

Trace `[4,3,2]`: insert 3, giving `[3,4,2]`; insert 2, giving `[2,3,4]`. Already-sorted input does n-1 comparisons and no shifts, hence O(n).

In production C++ use `std::sort` (not stable; typically introsort) or `std::stable_sort` [added background].

## Pitfalls and misconceptions
- "Quicksort is O(n log n)" is only the average. A fixed pivot on sorted input degrades to O(n^2).
- Quicksort stack space is O(log n) only if you recurse into the smaller partition first; otherwise worst-case stack depth is O(n) [added background].
- Selection sort is **not** stable in its usual swap-based form.
- Stability matters when sorting records by one key after another (for example sort by name, then by city).
- Merge sort is "slower for small arrays" because of recursion and merge overhead, which is why hybrids switch to insertion sort.

> **Note (source conflict):** the source labels quicksort space as "O(log n) (in-place)". It is in-place for the array but the O(log n) is recursion stack and holds only with smaller-side-first recursion; worst case can be O(n). The source also says "Insertion Sort is typically the best out of the three", which is a fair statement for small or nearly sorted data only.

## Interview questions
1. **Which of insertion, selection, bubble is best?** Insertion in most practical cases: adaptive, stable, minimal overhead.
2. **Why is quicksort faster than merge sort in practice?** In-place partitioning, better cache behaviour, lower constants; merge sort needs an auxiliary buffer.
3. **When choose merge sort?** Need stability, guaranteed O(n log n), linked lists, or data too large for memory (external merge).
4. **What is a stable sort and why care?** Preserves the order of equal keys, needed for multi-key sorts.
5. **How avoid quicksort worst case?** Random or median-of-three pivot; introsort falls back to heap sort on deep recursion.

## Recap
- Know complexity, space and stability of the five basics.
- Insertion sort for small or nearly sorted data.
- Merge sort for stability and guarantees; quicksort for speed.
- Quicksort worst case is O(n^2) with poor pivots.
- Hybrids (insertion for small partitions) are the real-world answer.

## Sources
- LearnRevisit p.031 "Sorting Algo" (Q and A style notes comparing insertion, selection, bubble, then merge and quick).
- LearnRevisit p.028 "LeetCode Plan" (stability, heapsort, selection).
- Related: [05-algorithm-paradigms-brute-force-divide-conquer.md](05-algorithm-paradigms-brute-force-divide-conquer.md).
