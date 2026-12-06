# Competitive programming syllabus and maths topics

## Why it matters
Competitive programming widens the standard interview toolkit with range-query structures, number theory and advanced graph and string algorithms. The notes hold a course outline (Coding Ninjas premium course, plus a Scaler curriculum map). It works as a checklist of what exists and in what order to learn it.

## Core ideas
- **Basic DSA** is the prerequisite layer; **advanced DSA** adds trees, tries, BST, backtracking, maps/sets, heaps, basic DP and graphs; **competitive programming** adds segment trees, advanced maths, advanced DP and advanced graphs.
- Course durations recorded in the note: Recursion applications 2.5 h; Bit manipulation and modulo 1.5 h; DP 6.5 h; range queries 4 h; graphs 5 h; strings and tries 2.5 h; maths 8 h; FFT and HLD 3 h.

![Scaler curriculum map: basic DSA, advanced DSA, competitive programming](assets/dsa-curriculum-map.png)

The image shows three columns. Basic DSA (pre-requisite): array, basic maths, bit manipulation, searching, recursion, sorting, hashing, two-pointer/window, string, linked list, queues and stacks. Advanced DSA: trees, tries, BST, backtracking, maps and sets, heaps, basic DP, basic graph. Competitive programming: segment trees, advanced maths, advanced DP, advanced graph.

## How it works
Course outline by block (topics as named in the note):

- **Introduction**: how to approach a contest problem, types of errors.
- **Recursion and complexity**: recursion basics, order analysis, merge sort and Fibonacci complexity, space complexity, Kadane's algorithm.
- **Language tools**: STL data structures and functions.
- **Searching and sorting applications**: aggressive cows (binary search on the answer), inversion count.
- **Advanced recursion and backtracking**: subsequences, keypad, N-Queens, rat in a maze.
- **Bit manipulation and modulo arithmetic**: flip or check the i-th bit, power-of-two check, shifts, modulo properties.
- **Dynamic programming**: Fibonacci, LIS, coin change, LCS, knapsack, subset sum; greedy problems (fractional knapsack, weighted job scheduling); DP with bitmasking.
- **Range queries**: segment tree (build, query, update, lazy propagation), Fenwick tree (coordinate compression).
- **Graphs**: representation, BFS and DFS, Dijkstra, Prim, Kruskal, union-find, cycle detection, strongly connected components, bipartite graphs.
- **Strings and tries**: KMP, Z-algorithm, tries for XOR queries. See [08-string-matching-lps-kmp.md](08-string-matching-lps-kmp.md).
- **Mathematics**: see below.
- **FFT and HLD**: fast Fourier transform for polynomial multiplication; heavy-light decomposition for tree path queries.

**Maths block (from p.030 and p.032):**
- *Number theory*: GCD (Euclid), Diophantine equations, modular multiplicative inverse, sieve of Eratosthenes (and segmented sieve), Euler's totient, Wilson's theorem, Fermat's little theorem, modular exponentiation, matrix exponentiation and Fibonacci in log n.
- *Game theory*: minimax, Nim, Sprague-Grundy theorem and Grundy numbers.
- *Computational geometry*: convex hull, polygon area, line intersection.

## Example
Two building blocks from the maths block: Euclid's GCD and modular exponentiation (fast power).

```cpp
#include <cstdint>

std::uint64_t gcd(std::uint64_t a, std::uint64_t b) {
    return b == 0 ? a : gcd(b, a % b);                  // O(log min(a,b))
}

std::uint64_t modPow(std::uint64_t base, std::uint64_t exp, std::uint64_t mod) {
    std::uint64_t result = 1 % mod;
    base %= mod;
    while (exp) {
        if (exp & 1) result = (__uint128_t)result * base % mod;   // GCC/Clang extension
        base = (__uint128_t)base * base % mod;
        exp >>= 1;
    }
    return result;                                       // O(log exp)
}
```

`modPow(2, 10, 1000)` is 24 (1024 mod 1000). Fermat's little theorem gives the modular inverse as `modPow(a, p-2, p)` for prime `p` [added background].

## Pitfalls and misconceptions
- Overflow: multiply 64-bit values modulo m with a wider type or Montgomery reduction.
- A sieve up to N costs O(N log log N) time and O(N) memory; segmented sieve cuts memory.
- Segment tree size is about 4n for arrays, not 2n, unless you use the bottom-up variant [added background].
- Learning the whole syllabus before solving problems is slow; mix learning with contest practice.
- Fenwick tree needs coordinate compression for large value ranges.

## Interview questions
1. **When use a Fenwick tree versus a segment tree?** Fenwick for prefix sums and point updates with compact code; segment tree for general range queries and lazy updates.
2. **What does "binary search on the answer" mean?** Search a monotonic feasibility function (aggressive cows).
3. **How do you compute `a^b mod m` quickly?** Square-and-multiply in O(log b).
4. **Union-find complexity?** Nearly constant amortised with path compression and union by rank.
5. **Why use Dijkstra over BFS?** Edge weights.

## Recap
- Basic DSA, then advanced DSA, then competitive topics.
- Know range-query structures and number theory building blocks.
- Graph algorithms: shortest path, MST, union-find, SCC.
- String algorithms: KMP, Z, tries.
- Treat the syllabus as a map, not a reading list.

## Sources
- LearnRevisit p.032 "Course for competitive programming" (Coding Ninjas premium competitive course outline).
- LearnRevisit p.030 "Maths" (number theory, game theory, geometry, FFT, HLD topics).
- LearnRevisit p.033 "Scaler training" (curriculum map image p033_img06).
