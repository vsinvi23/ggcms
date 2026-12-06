# Choosing an STL container

## Why it matters
"Which container?" is a daily C++ decision and a frequent interview question. The right pick changes complexity from O(n) to O(1) or O(log n) and affects memory and ordering guarantees.

## Core ideas
- **Sequence container**: elements kept in insertion order (`vector`, `deque`, `list`).
- **Ordered associative container**: sorted by key, usually a balanced tree (`set`, `multiset`, `map`, `multimap`). Operations O(log n).
- **Unordered associative container**: hash table (`unordered_set`, `unordered_multiset`, `unordered_map`, `unordered_multimap`). Average O(1), worst case O(n).
- **Container adaptors**: `queue`, `stack`, `priority_queue` wrap another container to give FIFO, LIFO, or priority access.

## How it works
Summary decision rules from the notes:

| Need | Pick |
|---|---|
| Fastest lookup, order irrelevant | `unordered_set` / `unordered_map` |
| Sorted order, unique keys | `set` / `map` |
| Sorted order with duplicates | `multiset` / `multimap` |
| Index access | `vector` (O(1) random access) |
| FIFO / LIFO | `queue` / `stack` |
| Always get the highest priority next | `priority_queue` |
| Count occurrences | `multiset` or `unordered_multiset` per source (see note) |

Use cases and limits from the source for each:

- **vector**: fast indexing, dynamic size, large data. Mid insert/delete is O(n); growth reallocates and copies.
- **set**: sorted and unique; leaderboards, ranking, event scheduling. O(log n); tree overhead.
- **unordered_set**: fast membership, duplicate detection, visited-node tracking. No order; no duplicates; O(n) worst case on collisions.
- **unordered_multiset**: hash set with duplicates; word frequency. No order.
- **multiset**: sorted with duplicates; counts matter. Slower than the hash version.
- **unordered_map**: key-value with fast lookup; caches, LRU cache, frequency counting. Higher memory; no order.

## Example
Word frequency and sorted unique output:

```cpp
#include <iostream>
#include <map>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

int main() {
    std::vector<std::string> words{"b", "a", "b", "c", "a", "b"};

    std::unordered_map<std::string, int> freq;           // O(1) average per update
    for (auto& w : words) ++freq[w];

    std::map<std::string, int> sorted(freq.begin(), freq.end()); // order by key
    for (auto& [w, n] : sorted) std::cout << w << ":" << n << " ";   // a:2 b:3 c:1

    std::unordered_set<std::string> seen;                // duplicate check
    bool hasDup = false;
    for (auto& w : words) if (!seen.insert(w).second) { hasDup = true; break; }
    std::cout << "\nduplicate? " << hasDup << "\n";        // 1
}
```

## Pitfalls and misconceptions
- `unordered_*` are not always faster; hash cost and cache misses can make small `vector` scans or sorted vectors competitive [added background].
- `operator[]` on a `map` or `unordered_map` inserts a default value when the key is missing.
- Rehashing invalidates iterators of unordered containers; vector reallocation invalidates all iterators.
- `set` elements are const; you cannot modify a key in place.

> **Note (source conflict):** the source says `multiset` is used to "find the k-th smallest element efficiently". `std::multiset` has no O(log n) rank query; reaching the k-th element by iterator takes O(k). Use an order-statistic tree (non-standard) or a heap/quickselect. The source's "count occurrences with multiset or unordered_multiset" is also unusual: a `map<T,int>` or `unordered_map<T,int>` is the normal counting idiom, and `count(key)` on a multiset is O(log n + count).

## Interview questions
1. **`map` vs `unordered_map`?** Sorted tree O(log n) versus hash O(1) average. Pick `map` for ordered iteration or range queries.
2. **Why can unordered containers be O(n)?** Hash collisions put many keys in one bucket.
3. **vector vs list?** Vector has contiguous storage and O(1) index; list has O(1) insert/erase at a known position but poor locality.
4. **What backs `priority_queue`?** A heap over a `vector` by default; max-heap unless a comparator is given.
5. **Which container for an LRU cache?** `unordered_map` plus `list` (iterators stored in the map).

## Recap
- Speed: unordered. Order: set/map. Index: vector.
- Adaptors give queue, stack, and priority queue behaviour.
- Tree-based = O(log n); hash-based = O(1) average, O(n) worst.
- Know the invalidation rules.
- Measure before micro-optimising.

## Sources
- LearnRevisit p.007 "STL summary sheet" (selection rules).
- LearnRevisit p.008 "Use case and limitation" (use cases and limitations per container).
- Related: [02-complexity-and-core-data-structures.md](02-complexity-and-core-data-structures.md).
