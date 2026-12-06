# std::thread versus std::async and std::future

## Why it matters
Choosing between a raw thread and an asynchronous task decides how you get results, how exceptions propagate, and who is responsible for joining. Using `std::async` with `std::future` removes whole classes of bugs for the common "run this, get a value" case.

## Core ideas
- **`std::thread`**: explicit thread creation at construction. You must call `join()` or `detach()` before destruction, otherwise `std::terminate` is called (the notes call it undefined behaviour; the standard says terminate).
- **`std::async`**: runs a callable possibly on another thread and returns a `std::future<T>`.
- **`std::future<T>`**: read-only handle to a result that will be available later. `get()` blocks until ready, returns the value or rethrows the stored exception.
- **Launch policy**: `std::launch::async` (new thread), `std::launch::deferred` (run lazily in the calling thread on `get()`/`wait()`), or both (default; the implementation chooses).

## How it works
`std::thread` gives direct control: you start it, you join or detach it. Return values need shared state, plus a mutex or condition variable. An exception that escapes the thread function terminates the program.

`std::async` hides thread management:
- Result delivery: `future.get()` returns the function's return value.
- Exceptions: stored in the future and rethrown in the caller of `get()`, so a normal `try/catch` works.
- Lifetime: if the future came from `std::async` with the async policy, its destructor waits for the task, so no explicit join is needed.
- Composability: futures can be combined with promises and shared futures (see [16-promise-future-and-stdref.md](16-promise-future-and-stdref.md)).

When to use `std::thread` directly (from the notes): fine-grained control (priorities, affinity, thread pools), detached threads, and true fire-and-forget work with no result or error handling.

| Need | thread | async + future |
|---|---|---|
| Return value | manual | `get()` |
| Exceptions | terminate unless caught inside | propagated by `get()` |
| Join/detach | you must | automatic wait in future destructor |
| Detach | yes | no |
| Policy control | n/a | `launch::async` / `deferred` |

## Example
```cpp
#include <future>
#include <iostream>
#include <stdexcept>
#include <thread>

int task() { return 42; }
int risky() { throw std::runtime_error("boom"); }

int main() {
    // thread: explicit lifecycle
    std::thread t([] { std::cout << "Running in a thread\n"; });
    t.join();

    // async: value out, exceptions captured
    std::future<int> f = std::async(std::launch::async, task);
    std::cout << "Result: " << f.get() << "\n";        // 42

    auto g = std::async(std::launch::async, risky);
    try { g.get(); }
    catch (const std::exception& e) { std::cout << "caught: " << e.what() << "\n"; }
}
```

Build with `-pthread` on Linux (for example `g++ -std=c++17 -pthread a.cpp`) [added background].

## Pitfalls and misconceptions
- Ignoring the future from `std::async(std::launch::async, ...)` makes the temporary's destructor block immediately, so the call is effectively synchronous. Assign it to a variable.
- With the default policy, the task may be deferred and never run in parallel; request `std::launch::async` when you need concurrency.
- A destroyed unjoined `std::thread` calls `std::terminate`.
- `get()` can be called only once on a `std::future`; use `std::shared_future` for multiple consumers.
- Data races still exist: futures protect the result handoff, not shared data you access elsewhere.

> **Note (source conflict):** the source states that the `std::async` future's destructor joins automatically "once the future is destructed, the associated thread is joined". This is true only for futures obtained from `std::async` (not those from `std::promise` or `std::packaged_task`) and not when the task is deferred and never started. Also, the source says forgetting `join`/`detach` is "undefined behavior"; the standard specifies `std::terminate`.

## Interview questions
1. **Why prefer `std::async` over `std::thread` for tasks with results?** Built-in result and exception transport, and automatic waiting.
2. **What does `std::launch::deferred` do?** Postpones execution until `get()` or `wait()`, running in the calling thread.
3. **What happens when a thread function throws?** `std::terminate`, unless caught inside the thread.
4. **When must you use `std::thread`?** Detached threads, thread-specific control, custom pools.
5. **What happens if a joinable thread is destroyed?** `std::terminate`.

## Recap
- `thread` = control, `async` = convenience.
- `future::get` returns the value or rethrows the exception.
- Choose launch policy explicitly if you need parallelism.
- Always join or detach a thread.
- Keep the returned future alive.

## Sources
- LearnRevisit p.025 "Threads" (rationale for futures over threads; derived from an AI assistant answer).
- LearnRevisit p.026 "async, promise and future" (thread vs async sections; derived from an AI assistant answer).
- LearnRevisit p.035 "System Design" (thread pool links, reference only).
