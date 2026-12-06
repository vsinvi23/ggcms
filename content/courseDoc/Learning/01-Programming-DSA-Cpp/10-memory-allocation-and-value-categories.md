# Memory allocation, extern globals and value categories

## Why it matters
Three small C/C++ details from the notes come up repeatedly in systems interviews: how `free` knows how much to release, why globals must not be defined in headers, and the C++11 value category taxonomy (lvalue, xvalue, prvalue) that underlies move semantics.

## Core ideas
- **malloc chunk header**: allocators store a small header just before the pointer they return. It records the chunk size.
- **Declaration vs definition**: a declaration (`extern int i;`) names the variable; a definition allocates storage.
- **Value category**: every C++ expression has a type and a value category: lvalue, xvalue, prvalue (and the groupings glvalue and rvalue).

## How it works
**How `free` knows the size.** In glibc (`malloc/malloc.c`), user memory begins `2 * SIZE_SZ` bytes after the chunk start, where `SIZE_SZ = sizeof(INTERNAL_SIZE_T)`:

```c
#define chunk2mem(p)   ((void*)((char*)(p) + 2*SIZE_SZ))
#define mem2chunk(mem) ((mchunkptr)((char*)(mem) - 2*SIZE_SZ))

void free(void* mem) {
    mchunkptr p = mem2chunk(mem);   // step back to the header; it holds the size
    /* release chunk p */
}
```

So `free(ptr)` steps back by the header size, reads the size, and returns the chunk to the allocator's free structures. This is a description of glibc's design; other allocators (tcmalloc, jemalloc) organise metadata differently, for example by size class and page maps [added background].

**Globals in headers.** Do not define globals in a header. Included in several translation units, each gets its own definition, causing multiple-definition link errors. Declare `extern int g;` in the header and define `int g = 0;` in exactly one `.c`/`.cpp` file. In C, `int i;` at file scope is a *tentative definition* that allocates storage if no other definition is found (per the Stack Overflow answer in the note). In C++ prefer `inline` variables (C++17) for header-defined globals [added background].

**Value categories.** The taxonomy diagram: an expression is a **glvalue** or an **rvalue**. A glvalue is an **lvalue** or **xvalue**; an rvalue is an **xvalue** or **prvalue**.

![Value category taxonomy: expression, glvalue, rvalue, lvalue, xvalue, prvalue](assets/cpp-value-categories-taxonomy.png)

The image is a tree: "expression" splits to "glvalue" and "rvalue"; glvalue splits to "lvalue" and "xvalue"; rvalue splits to "xvalue" and "prvalue" (xvalue is shared).

- lvalue: has identity, cannot be moved from implicitly (`x`, `*p`).
- prvalue: pure temporary value (`42`, `a + b`, function call returning by value).
- xvalue: "expiring" value with identity that may be moved from (`std::move(x)`).

## Example
```cpp
#include <utility>

int g_count;                  // definition: exactly one .cpp
// in a header:  extern int g_count;

void sink(int&&)      {}      // binds rvalues
void sink(const int&) {}      // binds anything else

int main() {
    int x = 5;
    sink(x);                  // x is an lvalue -> const int&
    sink(x + 1);              // prvalue        -> int&&
    sink(std::move(x));       // xvalue         -> int&&
}
```

The source also links Stack Overflow questions on whether an xvalue's lifetime is extended when bound to a const lvalue reference: binding a temporary (prvalue) to a `const T&` extends its lifetime; the notes cite this question without recording an answer, so verify with the C++ standard before relying on xvalue cases.

## Pitfalls and misconceptions
- Writing before the returned pointer corrupts the header and crashes at `free`.
- `free` on a pointer not returned by `malloc` is undefined behaviour.
- A named rvalue reference (`int&& r`) is itself an lvalue when used in an expression.
- `std::move` does not move; it casts to an xvalue.
- Defining `static` globals in headers silently creates one copy per translation unit.

## Interview questions
1. **How does `free` know the block size?** Allocator metadata stored in a header before the returned pointer (in glibc, found via `mem2chunk`).
2. **Why `extern` for header globals?** To avoid multiple definitions across translation units.
3. **What is an xvalue?** An expiring object with identity, typically produced by `std::move` or a cast to `T&&`.
4. **lvalue vs prvalue?** An lvalue names an object with an address; a prvalue is a temporary result.
5. **Does `int i;` in a C header cause problems?** It is a tentative definition in every file that includes it; behaviour relies on common symbols and is not portable. Use `extern`.

## Recap
- `free` finds the size from a header before the pointer.
- Declare with `extern` in headers, define once in a source file.
- glvalue = lvalue or xvalue; rvalue = xvalue or prvalue.
- `std::move` produces an xvalue.
- Allocator internals differ between implementations.

## Sources
- LearnRevisit p.004 "C" (links to "Implementing malloc and free", a Quora answer on `free`, Stack Overflow on rvalues/xvalues and on globals in headers; image p004_img01 value category tree).
- See also [11-copy-constructor-and-copy-swap.md](11-copy-constructor-and-copy-swap.md).
