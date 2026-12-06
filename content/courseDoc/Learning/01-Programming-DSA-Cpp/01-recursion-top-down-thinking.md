# Recursion and top-down thinking

## Why it matters
Recursion is the natural tool when a problem nests to an unknown depth (trees, directories, graphs) or when an answer is defined in terms of smaller copies of the same problem. It is also the only way to write a true top-down solution, which is the foundation of memoized dynamic programming and divide and conquer.

## Core ideas
- **Recursive function**: a function that calls itself on a smaller input until it reaches a base case.
- **Base case**: the input small enough to answer directly. Without it the recursion never ends.
- **Subproblem**: a smaller instance of the same problem whose answer helps build the current answer.
- **Bottom-up**: start from the smallest answers and build up. A loop does this as well as recursion does, so recursion adds little here.
- **Top-down**: start from the full problem and let the function call itself on the subproblem. Recursion is the natural way to write this.
- **"Kick the problem down the road"**: while writing the top-down line you do not need to know *how* the recursive call computes its answer, only *what* it returns.

## How it works
The source gives a three-thought method for top-down recursion:

1. Imagine the function you are writing has already been implemented by someone else.
2. Identify the subproblem of the problem.
3. See what happens when you call the function on the subproblem, and go from there.

Each call gets its own stack frame (parameters, locals, return address). Calls pile up until the base case returns; then frames unwind, each combining the returned value with its own work.

```mermaid
flowchart TD
    A["factorial(4)"] --> B["4 * factorial(3)"]
    B --> C["3 * factorial(2)"]
    C --> D["2 * factorial(1)"]
    D --> E["1 (base case)"]
    E --> D2["2 * 1 = 2"] --> C2["3 * 2 = 6"] --> B2["4 * 6 = 24"]
```

The source's key line is `return number * factorial(number - 1)`. To write it you trust that `factorial(number - 1)` is correct. That trust is the inductive hypothesis [added background].

## Example
Top-down factorial, then a case where top-down needs memoization (Fibonacci).

```cpp
#include <iostream>
#include <unordered_map>

long long factorial(int n) {
    if (n <= 1) return 1;              // base case
    return n * factorial(n - 1);       // trust the subproblem
}

long long fib(int n, std::unordered_map<int, long long>& memo) {
    if (n <= 1) return n;
    auto it = memo.find(n);
    if (it != memo.end()) return it->second;   // already solved
    return memo[n] = fib(n - 1, memo) + fib(n - 2, memo);
}

int main() {
    std::unordered_map<int, long long> memo;
    std::cout << factorial(5) << " " << fib(40, memo) << "\n";  // 120 102334155
}
```

Without the memo, `fib(40)` recomputes the same subproblems an exponential number of times. With it, each `n` is solved once, so the cost is O(n). See [07-dynamic-programming.md](07-dynamic-programming.md).

## Pitfalls and misconceptions
- **Missing or unreachable base case** gives infinite recursion and a stack overflow.
- **Subproblem does not shrink**: the argument must move toward the base case.
- **Using recursion for plain bottom-up loops**: it works, but the source notes it is not elegant and adds little over a loop.
- **Deep recursion on large inputs** can overflow the stack (typical default stack is a few MB, platform dependent) [added background]. Convert to an iterative version with an explicit stack if depth can reach millions.
- **Overlapping subproblems** (Fibonacci) make naive recursion exponential. Add memoization.

## Interview questions
1. **When is recursion a better fit than a loop?** When the structure is nested to arbitrary depth (trees, graphs, directory walks) or when top-down decomposition is clearer, for example divide and conquer and backtracking.
2. **Difference between top-down and bottom-up?** Top-down starts from the whole problem and recurses to smaller ones (often with a memo). Bottom-up fills a table from the smallest subproblems upward. Same answers; different evaluation order.
3. **What does the call stack store?** One frame per active call: arguments, locals, return address.
4. **How do you avoid stack overflow?** Limit depth, use tail-call-friendly loops, use an explicit stack, or switch to bottom-up.
5. **How do you think about writing a recursive function?** Assume it works, define the subproblem, combine its result.

## Recap
- Recursion = base case + smaller subproblem + combine step.
- Top-down is the one style that truly needs recursion.
- Trust the recursive call; do not trace every frame mentally.
- Memoize when subproblems overlap.
- Mind stack depth.

## Sources
- LearnRevisit p.003 "Recursion" (excerpt from a data-structures book chapter on top-down recursion; book title not recorded in the note).
- LearnRevisit p.010 "Links from Tabs" (byte-by-byte recursion link, reference only).
