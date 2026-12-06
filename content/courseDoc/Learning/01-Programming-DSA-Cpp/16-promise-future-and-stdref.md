# std::promise, std::future, std::ref and C++17 concurrency helpers

## Why it matters
`std::promise` is the write end of a one-shot channel between threads. `std::ref` is how you pass references through APIs that copy their arguments (`std::thread`, `std::bind`, `std::async`). Together they are the "plumbing" parts of C++ concurrency that trip up beginners.

## Core ideas
- **`std::promise<T>`**: the producer's write-only handle to a shared state. It sets a value (`set_value`) or an exception (`set_exception`).
- **`std::future<T>`**: the consumer's read-only handle, obtained with `promise.get_future()`.
- **`std::shared_future<T>`**: lets several consumers read the same result.
- **`std::reference_wrapper<T>`**: a copyable object holding a reference. `std::ref(x)` creates one; `std::cref(x)` creates a `const` one (header `<functional>`).
- **`std::scoped_lock`** (C++17): locks several mutexes together without deadlock.
- **Execution policies** (C++17): `seq`, `par`, `par_unseq` for parallel standard algorithms.

## How it works
**Promise and future.**
1. The producer owns a `std::promise<int>`.
2. `auto fut = p.get_future();` gives the consumer a future.
3. The producer thread calls `p.set_value(42)` or `p.set_exception(std::current_exception())`.
4. The consumer calls `fut.get()`, which blocks until the value is set, then returns it or rethrows the exception.

A promise is movable but not copyable, so it is passed to a thread with `std::move`.

Use a promise when `std::async` is too high-level: you need explicit control over when and where the result is produced, or you create threads yourself.

**Why `std::ref`.** `std::thread`, `std::bind`, `std::async` copy (decay-copy) their arguments. If the callee takes `T&`, passing `x` fails to compile. Passing `std::ref(x)` stores a reference wrapper, which converts to `T&` when the call is made, so the callee works on the original object.

**C++17 additions relevant to concurrency** (summary from the source): `std::scoped_lock` replaces manual `std::lock()` for multi-mutex locking; parallel algorithms in `<algorithm>` with `<execution>` policies; `std::invoke` for uniform calling; clarified memory-order wording.

## Example
```cpp
#include <chrono>
#include <future>
#include <iostream>
#include <queue>
#include <thread>
#include <mutex>
#include <algorithm>
#include <execution>
#include <vector>

void compute(std::promise<int> p) {
    try {
        std::this_thread::sleep_for(std::chrono::milliseconds(100));
        p.set_value(42);
    } catch (...) {
        p.set_exception(std::current_exception());
    }
}

void drain(std::queue<int>& q) {            // takes a reference
    while (!q.empty()) { std::cout << q.front() << ' '; q.pop(); }
}

int main() {
    std::promise<int> prom;
    std::future<int>  fut = prom.get_future();
    std::thread t(compute, std::move(prom));
    std::cout << "Result: " << fut.get() << "\n";   // 42
    t.join();

    std::queue<int> q; q.push(1); q.push(2); q.push(3);
    std::thread t2(drain, std::ref(q));              // without std::ref this would not compile
    t2.join();
    std::cout << "\nsize after: " << q.size() << "\n"; // 0

    std::mutex m1, m2;
    { std::scoped_lock lock(m1, m2); }              // deadlock-free double lock

    std::vector<int> data(1000, 1);
    std::transform(std::execution::par, data.begin(), data.end(), data.begin(),
                   [](int x) { return x + 1; });
}
```

On GCC/libstdc++, parallel algorithms usually require linking Intel TBB (`-ltbb`) [added background].

## Pitfalls and misconceptions
- Destroying a promise without setting a value makes `fut.get()` throw `std::future_error` (`broken_promise`).
- A `reference_wrapper` is not the object; if the referenced object is destroyed first, you have a dangling reference. Make sure the thread is joined before the object goes away.
- `std::ref` on a temporary is rejected (deleted overload for rvalues).
- `std::future::get()` can be called once; `shared_future` allows repeated reads.
- `std::par` does not make unsafe lambdas safe; they must not race on shared data.

> **Note (source conflict):** the source says `std::queue` is "non-copyable (due to internal mutexes...)". `std::queue` is copyable and has no mutex; the first example in the note works precisely because the thread gets a **copy**. The real reason to use `std::ref` is to share the original rather than a copy, or to pass genuinely non-copyable types (`std::mutex`, `std::unique_ptr`; the latter is moved instead). The note's claim that C++17 "clarified `wait_for`/`wait_until` behavior" is vague and unverified here.

## Interview questions
1. **Promise vs future?** Promise writes (producer), future reads (consumer) over one shared state.
2. **Can a promise carry an exception?** Yes, `set_exception(std::current_exception())`.
3. **What is `std::reference_wrapper`?** A copyable wrapper around a reference, produced by `std::ref`/`std::cref`.
4. **Why does `std::thread t(f, x)` copy `x`?** Arguments are decay-copied into the thread's storage; use `std::ref` to pass by reference.
5. **What does `std::scoped_lock` give you?** RAII locking of several mutexes using a deadlock-avoidance algorithm.

## Recap
- Promise sets, future gets, once.
- Use a promise when you manage threads yourself.
- `std::ref` forwards references through copying APIs.
- `scoped_lock` and parallel algorithms are C++17 conveniences.
- Always keep referenced objects alive longer than the thread.

## Sources
- LearnRevisit p.026 "async, promise and future" (promise section, C++17 concurrency section, `std::ref` Q and A; derived from an AI assistant answer).
- Related: [15-thread-vs-async-and-futures.md](15-thread-vs-async-and-futures.md).
