# Graph traversal: BFS and DFS

## Why it matters
Almost every graph problem (reachability, shortest hops, connected components, cycle detection, topological order) starts with a traversal. BFS and DFS are the two default strategies, and the LeetCode plan in these notes lists both as must-implement.

## Core ideas
- **Graph**: nodes (vertices) joined by edges; edges may be directed, weighted, or both.
- **Adjacency list**: for each node, a list of neighbours. Memory O(V + E). The notes' prep list says to implement a graph this way and write BFS and DFS over it.
- **DFS (depth-first search)**: the "curious" strategy, searching deeper nodes first. Uses a stack, or recursion, which uses the call stack.
- **BFS (breadth-first search)**: the "patient" strategy, searching nearest nodes first. Uses a queue.
- **Pre-order traversal** (trees): handle each node before its children.
- **Visited set**: required on general graphs to avoid revisiting nodes and looping on cycles.

## How it works
**DFS** pushes a start node, then repeatedly takes the newest node and pushes its unvisited neighbours. The slide shows a small graph with nodes A to I and a stack holding pending nodes. It is the typical default traversal and has an easy recursive implementation.

![DFS with a stack on a small directed graph](assets/dfs-stack-traversal.png)

The slide shows a graph A-I with numbered visit order on the right side (A=1, C=2, F=3, I=4, H=5, G=6) and a stack containing B, E, D, E, i.e. pending nodes.

**DFS pre-order on a hierarchy** (printing a menu tree): main, meat, chicken, beef, vegetables, frozen, peas, beans, spinach. Each node is handled before its children, which is how you print an indented hierarchy.

![DFS preorder on a food hierarchy](assets/dfs-preorder-traversal.png)

**BFS** explores all nodes at distance 1, then distance 2, and so on. The slide says: explore all short-distance options before proceeding; find distance to the starting-point node (routing). The queue shows C, D, E waiting.

![BFS with a queue](assets/bfs-queue-traversal.png)

Complexity for both: O(V + E) time with adjacency lists; space O(V) for the visited set plus stack or queue [added background].

### Figure: DFS postorder on an expression tree

![DFS postorder traversal of an expression tree](assets/dfs-postorder-expression-tree.png)

The slide shows (15 - 5) + (-1 * (2 + 4 + 3)) as a tree with operators as internal nodes and numbers as leaves, under the strategy "handle each node after its children" and the tag "for executing a hierarchy". A node can only be computed once its operands are known, so postorder visits 15, 5, then the minus; then 2, 4, 3, the inner plus, negate, and finally the root plus. Take from it: preorder suits copying or listing a hierarchy; postorder suits evaluating or deleting one (children first).

## Example
```cpp
#include <queue>
#include <vector>

using Graph = std::vector<std::vector<int>>;

std::vector<int> bfsDistance(const Graph& g, int start) {
    std::vector<int> dist(g.size(), -1);
    std::queue<int> q;
    dist[start] = 0; q.push(start);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : g[u])
            if (dist[v] == -1) { dist[v] = dist[u] + 1; q.push(v); }
    }
    return dist;          // -1 means unreachable
}

void dfs(const Graph& g, int u, std::vector<bool>& seen) {
    seen[u] = true;
    for (int v : g[u]) if (!seen[v]) dfs(g, v, seen);
}
```

On the unweighted graph `0-1, 0-2, 1-3`, `bfsDistance(g, 0)` gives `[0,1,1,2]`: the number of edges, which is the shortest path length.

## Pitfalls and misconceptions
- BFS gives shortest paths only on **unweighted** graphs. For non-negative weights use Dijkstra (the notes say "just learn the idea").
- Forgetting the visited set loops forever on cycles.
- Mark visited when **enqueuing** in BFS, not when dequeuing, or nodes enter the queue many times.
- Recursive DFS can overflow the stack on deep graphs.
- A disconnected graph needs the traversal started from every unvisited node (the competitive-programming syllabus lists "BFS & DFS for disconnected graph").

## Interview questions
1. **DFS vs BFS: which data structure each?** DFS stack or recursion; BFS queue.
2. **When use BFS?** Shortest path in unweighted graphs, level-order, minimum steps.
3. **How do you detect a cycle in an undirected graph?** DFS that meets a visited node other than its parent.
4. **Topological sort?** DFS finishing order reversed, or Kahn's algorithm with in-degrees (directed acyclic graphs only).
5. **Count connected components?** Launch a traversal from each unvisited node and count the launches.

## Recap
- DFS = stack, deep first; BFS = queue, nearest first.
- Both O(V + E) with adjacency lists.
- Track visited nodes.
- BFS finds fewest-edge paths.
- Use the same skeleton for components, cycle detection and topological sort.

## Sources
- LearnRevisit p.015 "-Graph" (Pluralsight "Algorithmics" slides p015_img01, img03, img05; img02 and img04 not viewed).
- LearnRevisit p.028 "LeetCode Plan" (graph exercises list).
- LearnRevisit p.032 "Course for competitive programming" (graph syllabus).
