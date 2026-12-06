# LeetCode study plan and practice list

## Why it matters
Solving problems at random wastes time. The notes combine a prerequisite checklist (what to know before starting), a three-stage "grinding guide" (easy, medium, hard), and a 100-problem list grouped by topic. Together they form a practical interview-prep roadmap.

## Core ideas
- **Prerequisites first**: data structures and algorithms to know before grinding problems.
- **Pattern learning over problem counting**: the number of solved problems is only one indicator; recognising patterns is what transfers.
- **Three checkpoints** (from the Reddit guide): practise basic tricks on easy problems; recognise disguised patterns on medium problems; handle constraints that break standard tricks on hard problems.

## How it works
**Prerequisites** (from the notes):
- Data structures: dynamic array, linked list, stack and queue, hash tables, binary search tree, binary heap and priority queue, graphs, trie.
- Algorithms: bit manipulation (signed vs unsigned), sort stability, merge sort, quicksort, heap sort (in place, O(1) space), binary search, selection (k-th smallest by sorting, QuickSelect, median of medians; implement all three), permutations, subsets, BFS and DFS on graphs, Dijkstra (idea only), tree traversals (BFS and DFS; implement recursive and iterative), external sort (concept only), NP-complete (concept only), topological sort, cycle detection in directed and undirected graphs, connected components, strongly connected components.
- Repeat these exercises 2-3 times until fluent: implement an ArrayList; reverse a linked list; stack and queue on arrays; hash table with a simple hash; graph with adjacency list plus BFS and DFS; binary search recursive and iterative; merge sort; quicksort; print a binary tree via DFS (in-order, pre-order, post-order) and BFS; memorise common time and space complexities; implement a trie; learn bit tricks.
- Time to complete: about 2 weeks to 3 months depending on experience; up to 6 months for a total beginner (per source).

**Grinding guide stages:**

| Stage | Goal | Checkpoint | Method |
|---|---|---|---|
| Easy | Learn basic tricks; improve trivial brute force | Pinpoint optimal solution in minutes for random easy problems | Sort by acceptance rate descending; try without hints; aim for first-submission acceptance; study top solutions |
| Medium | Pattern recognition; problems disguise easy ones | Identify the pattern and write near-optimal code in about 30 minutes | Read each word of the statement for hints (see below); implement a suboptimal solution first; then compare with top solutions |
| Hard | Bridge standard tricks and tough constraints | Improve existing tricks beyond brute force | Get any solution first; drop constraints to find brute force; identify what to optimise (BUD approach from CTCI) |

Hint-to-pattern table from the guide: "number of ways" suggests DP; string transformation with a dictionary suggests BFS, DFS or trie; duplicates or uniqueness suggest hashing or bit manipulation; parsing suggests a stack. The Competitive Programmer's Handbook is recommended for a longer list.

**The 100-question list** (mrcodeswildride.com) is grouped as Array, String, Dictionary, Dynamic Programming, Recursion, Tree. Representative problems: Two Sum, Valid Parentheses, Best Time to Buy and Sell Stock, Maximum Subarray, Longest Substring Without Repeating Characters, Group Anagrams, Top K Frequent Elements, Climbing Stairs, House Robber, Coin Change, Subsets, Permutations, Number of Islands, Generate Parentheses, tree traversals, Maximum Depth of Binary Tree, Symmetric Tree. The note holds the complete ordered list; only representatives are reproduced here.

## Example
Apply the pattern table to "Two Sum": it asks to find a pair, which hints at hashing (one pass storing seen values) or two pointers on sorted input.

```cpp
#include <unordered_map>
#include <vector>

std::vector<int> twoSum(const std::vector<int>& a, int target) {
    std::unordered_map<int, int> idx;                 // value -> index
    for (int i = 0; i < (int)a.size(); ++i) {
        auto it = idx.find(target - a[i]);
        if (it != idx.end()) return {it->second, i};
        idx[a[i]] = i;
    }
    return {};
}
```

`twoSum({2,7,11,15}, 9)` returns `{0,1}`. Time O(n), space O(n).

## Pitfalls and misconceptions
- Grinding without reviewing patterns leads to memorised answers that break under variation.
- Overusing the "Run" button hides missed edge cases; the guide advises aiming for first-submission acceptance.
- Reading top solutions too early robs you of the thinking step. Try a brute force first.
- Spaced repetition matters: redo problems after days, not hours [added background].
- Counting solved problems is a weak metric.

## Interview questions
1. **How do you recognise a DP problem?** Counting ways, optimal value over choices, overlapping subproblems.
2. **Which structure for "visited" checks?** Hash set.
3. **How to approach a hard problem?** Write brute force first, relax constraints, then optimise the bottleneck.
4. **What is QuickSelect and its complexity?** Partition-based selection of the k-th element, O(n) average, O(n^2) worst; median of medians gives O(n) worst case.
5. **What traversals must you implement iteratively?** Pre-, in-, and post-order DFS with an explicit stack, and BFS with a queue.

## Recap
- Learn the DS and algorithms list before grinding.
- Easy, medium, hard each train a different skill.
- Statement keywords hint at the pattern.
- Brute force first, then optimise.
- Review and redo problems.

## Sources
- LearnRevisit p.028 "LeetCode Plan" (Medium "Before you start solving problems on LeetCode: prep work"; Reddit "A LeetCode Grinding Guide").
- LearnRevisit p.029 "List of 100 Question" (mrcodeswildride.com algorithm challenges).
- Related: [06-sorting-algorithms.md](06-sorting-algorithms.md), [04-graph-traversal-bfs-dfs.md](04-graph-traversal-bfs-dfs.md), [07-dynamic-programming.md](07-dynamic-programming.md).
