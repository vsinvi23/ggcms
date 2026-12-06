# Complexity and core data structures

## Why it matters
Choosing between a dynamic array, linked list, heap or hash table is a complexity decision. The notes (a Pluralsight "Algorithmics" course) show with timing charts how the right structure turns minutes into fractions of a second.

## Core ideas
- **Ways of measuring** an algorithm: timing with a stopwatch, counting instructions, and looking at the growth curve (best, worst, average case).
- **Asymptotic notation** (the course covers Big Theta, Big O, Big Omega, recursive methods and amortized complexity): Big O is an upper bound, Big Omega a lower bound, Big Theta a tight bound [added background].
- **Amortized cost**: average cost per operation over a sequence, even if single operations are occasionally expensive.
- **Dynamic array** (C++ `std::vector`): contiguous storage that grows by reallocating.
- **Linked list**: nodes joined by pointers.
- **Priority queue**: always gives the highest-priority element next. Usually built on a **heap**.
- **Hash table**: maps keys to buckets using a hash function.

![Pluralsight slide: ways of measuring performance](assets/algorithm-ways-of-measuring.png)

The slide shows four boxes: timing with a stopwatch, counting instructions, looking at the curve, and best/worst/average case.

## How it works
**Dynamic array.** Good for adding and holding data. Per the notes, removing items is O(N) because elements must be shifted or copied, and searching by value is O(N) because there is no index on content. Access by position is O(1) [added background]. When capacity is exceeded, everything is copied to a new block, which is costly but amortized O(1) per append.

**Linked list.** With head and tail pointers, get head/tail, insert and remove (given the node) are O(1); finding an element is O(N). Pros: append two lists in O(1), simplifies queues, no preallocation. Cons: slow element access, large pointer overhead.

![Doubly linked list with head and tail, complexities](assets/doubly-linked-list-complexity.png)
![Linked lists in practice: pros and cons](assets/linked-lists-in-practice.png)

The first slide shows a doubly linked chain of nodes (9, 49, 235, 12, 235, 34) with Head and Tail: get head/tail O(1), find O(N), insert O(1), remove O(1). The second lists pros (O(1) append of lists, queue-friendly, no preallocation) and cons (slow access, pointer overhead).

**Priority queue and heap.** A (double-ended) priority queue may be unordered or ordered; the usual implementation is a heap (min heap, max heap, min-max heap, interval heap). In a min-heap, every element is smaller than its children, so the minimum is the root: O(1). Heaps are stored in an array: node at index k has children at 2k and 2k+1 (1-based, as in the slide). Insert and remove are O(log N) because the tree has log2 N levels.

![Heap variants](assets/priority-queue-heap-variants.png)
![Min-heap tree and its array layout](assets/min-heap-array-layout.png)
![Heap insertion cost](assets/heap-insertion-complexity.png)

The min-heap slide shows a tree with root 3 (children 7 and 6; below them 9, 23, 41, 11) and the matching array `[_,3,7,6,9,23,41,11]` with index relations k, 2k, 2k+1. The insertion slide says: for N elements, log2 N levels; insert O(log2 N); reallocation O(N); amortized O(log2 N).

**Hash table.** A hash function maps all strings to fixed-length values (the slide uses an MD5 hex string as the illustration; a table does not need a cryptographic hash [added background]). Position is `h(key)`. Collisions are chained in the same bucket. Add: O(1) amortized, O(N) worst case. Find and remove: O(1) typical, O(N) theoretical worst case.

![Hash function maps all strings to fixed length](assets/hash-function-mapping.png)
![Dictionary buckets and complexities](assets/hash-table-buckets-complexity.png)

### Figure: hash tables, chaining and complexity

![Hash table buckets with overflow chain and rehash at 75% full](assets/hash-table-chaining-and-rehash.png)

An array of buckets holds elements by hash position. Inserting 25 gives h(25) = 3 on the slide; when several elements land in one bucket (an overflow) they chain off it. The rule of thumb on the slide: when the table is more than about 75% full, rehash into a bigger one.

![Hash table complexity: add, find, remove](assets/hash-table-complexity-analysis.png)

With a chain at one bucket (17, then 23, 8, 79), the slide lists: add O(1) with worst case O(N) but amortised O(1); find O(1) with theoretical worst case O(N); remove O(1) with theoretical worst case O(N); and labels the worst cases "really low probability". Take from it: hash tables are O(1) on average because collisions are rare, and rehashing keeps them that way.

![Data structures by language: dynamic array, hash table, linked list, priority queue](assets/data-structures-language-equivalents.png)

The four core structures with library names: the hash table is HashSet/Dictionary in C#, HashSet/HashMap in Java, set/dict in Python, and `std::unordered_set` / `std::unordered_map` in C++. Take from it: in C++ the hash table is the `unordered_` family, not `set`/`map`, which are ordered trees. [added background]

![HashSet versus List: 36.6 s versus 0.04 s](assets/hashset-vs-list-unique-ip-benchmark.png)

The benchmark counts unique IPs in a log by testing "seen already?" before adding. The list-based C# version took 36.6 s on a Lenovo W540 (2015); switching to a `HashSet` took 0.04 s. An iPhone 4S (2011) using an `NSMutableSet` took 5.0 s, so the right structure on slow hardware beat the wrong one on fast hardware. Take from it: the choice of structure moves cost by orders of magnitude, more than the hardware does.

![Investment analyzer using interval heap, linked list and dictionary cache](assets/investment-analyzer-data-structure-use-case.png)

A use case combining structures: investment queries enter a priority queue (C5 `IntervalHeap`) and are prioritised; the Investment Analyzer consults a dictionary cache and outputs stocks with rating above 80 into a linked list of stocks to trade, which feeds the Stock Trader. Take from it: real systems pick a structure per role (priority, cache lookup, ordered hand-off).

## Example
The course applies the structures to one workload and times it (figures per source, from the course slides):

| Approach | Time (s) |
|---|---|
| Lists everywhere | 117.95 |
| Linked-list queue | 110.74 |
| Priority queue | 6.48 |
| Hash table cache | 0.55 |

![Timing chart for the four approaches](assets/hash-table-cache-timing-chart.png)
![Earlier chart without the hash table](assets/data-structure-choice-timing-chart.png)

The chart shows two bars near 110-118 s, one near 6 s and the last at 0.55 s. Lesson: picking a priority queue where you repeatedly need the "best next" element, and a hash table where you repeat lookups, dominates micro-tuning. The workload itself is not described in the note.

```cpp
#include <queue>
#include <unordered_map>
#include <vector>

std::priority_queue<int, std::vector<int>, std::greater<int>> minHeap; // min-heap
std::unordered_map<int, int> cache;                                    // hash table
```

## Pitfalls and misconceptions
- `std::priority_queue` is a **max**-heap by default; pass `std::greater` for a min-heap.
- A heap is not sorted; only the root is guaranteed.
- Hash table worst case is O(N), not O(1), when many keys collide.
- Linked-list O(1) insert/remove assumes you already hold the node; finding it is O(N).
- Vector reallocation invalidates iterators and pointers.

## Interview questions
1. **Why is heap insert O(log N)?** The new element is placed at the end and sifts up at most the tree height, log2 N.
2. **Vector or list for frequent middle inserts?** In theory the list, but cache locality often makes vector faster for realistic sizes [added background]. Measure.
3. **Hash table worst case?** O(N) when all keys land in one bucket.
4. **What is amortized O(1) append?** Occasional O(N) reallocation spread over many cheap appends.
5. **How is a heap laid out in memory?** In an array, with children at 2k and 2k+1.

## Recap
- Measure with the growth curve, not only a stopwatch.
- Vector: fast index, slow middle remove/search.
- List: O(1) splice, slow access.
- Heap: O(1) peek, O(log N) insert/remove.
- Hash table: O(1) typical, O(N) worst.
- Structure choice can be a 100x or greater effect.

## Sources
- LearnRevisit p.012 "PluralSight" (screenshot of the course table of contents and "Ways of Measuring" slide).
- LearnRevisit p.013 "Data Organization(LL, Vector, Map and DQueue)" (images p013_img01 to img15; images 03, 08, 09, 11, 12, 14 not used because they repeat the same topics).
- See also [09-stl-containers-selection.md](09-stl-containers-selection.md).
