# Copy constructor and the copy-and-swap idiom

## Why it matters
Any class that owns a resource (heap memory, file handle, socket) needs correct copy behaviour. Getting the copy constructor and assignment operator wrong causes double frees, leaks, and self-assignment bugs. This is the classic "Rule of Three" topic.

## Core ideas
- **Copy constructor**: creates a new object from an existing object of the same class. The new object has its own address in memory.
- **Copy assignment operator** (`operator=`): overwrites an *existing* object with another's state.
- **Rule of Three**: if you need a custom destructor, copy constructor or copy assignment, you almost certainly need all three. With C++11, think Rule of Five (add move constructor and move assignment) [added background].
- **Copy-and-swap idiom**: implement assignment using the copy constructor plus a no-throw `swap`.

When the copy constructor runs (from the notes):
- an object is constructed from another object of the same class;
- an object is passed to a function by value;
- an object is returned by value;
- the compiler generates a temporary object.

## How it works
**Why the parameter is a reference.** `MyString(MyString obj)` would need a copy of the argument to initialise the parameter, which would call the copy constructor again, forever. So the parameter must be a reference, normally `const MyString&`. The compiler rejects the by-value form [added background]; the source describes the result as an infinite loop and "deadlock", which is better described as infinite recursion.

**Two ways to share code between copy constructor and `operator=`:**
1. Call `operator=` from the copy constructor. Generally discouraged: members and bases are default-initialised first, which may be invalid or wasteful, and writing a correct `operator=` that handles old state and self-assignment is hard.
2. Implement `operator=` using the copy constructor and `swap` (copy-and-swap). Advantages: automatically self-assignment safe, and strongly exception safe provided `swap` does not throw.

```mermaid
flowchart LR
    A["operator=(other)"] --> B["tmp = copy of other (may throw, *this untouched)"]
    B --> C["swap(*this, tmp) (no-throw)"]
    C --> D["tmp destroyed, releases old state"]
```

Make sure `swap` is a true member-wise swap, not the default `std::swap`, which itself uses the copy constructor and assignment and would recurse. Swapping basic types and pointers is no-throw, and most smart pointers can be swapped without throwing.

## Example
```cpp
#include <algorithm>
#include <cstddef>
#include <cstring>
#include <utility>

class Buffer {
    char*       data_;
    std::size_t size_;
public:
    explicit Buffer(std::size_t n = 0) : data_(n ? new char[n]() : nullptr), size_(n) {}
    Buffer(const Buffer& o) : data_(o.size_ ? new char[o.size_] : nullptr), size_(o.size_) {
        if (size_) std::memcpy(data_, o.data_, size_);
    }
    ~Buffer() { delete[] data_; }

    friend void swap(Buffer& a, Buffer& b) noexcept {
        std::swap(a.data_, b.data_);
        std::swap(a.size_, b.size_);
    }
    Buffer& operator=(Buffer other) {   // by value: copy happens at the call
        swap(*this, other);
        return *this;                   // `other` now holds old state and is destroyed
    }
};
```

Trace `a = b`: the parameter `other` is a copy of `b`; its allocation may throw before `a` is touched. `swap` exchanges pointers; `other`'s destructor frees `a`'s old array. `a = a` works: it copies `a`, swaps, frees the old copy.

## Pitfalls and misconceptions
- Shallow copy of a raw pointer member causes double delete. Deep copy or use smart pointers/containers (the Rule of Zero) [added background].
- Return by value does not always call the copy constructor: since C++17, returning a prvalue is guaranteed copy elision, and NRVO is common [added background].
- The `operator=(MyClass other)` by-value form combines copy and move assignment in one function.
- `std::swap` unspecialised uses move/copy; define your own `swap` for the class.
- Assignment and construction are different: assignment must clean up the old state.

> **Note (source conflict):** one source line says a copy constructor is used "to return a reference to a private variable to prevent privacy violation". That is not a standard use case; returning a reference does not invoke a copy constructor. The source also says the by-value parameter leads to a "deadlock"; it is infinite recursion (and ill-formed).

## Interview questions
1. **Why must the copy constructor take a reference?** By-value would call itself recursively to copy the argument.
2. **Shallow vs deep copy?** Shallow copies pointer values (shared target); deep copies the pointed-to data.
3. **Rule of Three/Five?** If a class manages a resource, define destructor, copy constructor, copy assignment, and (C++11) move constructor and move assignment.
4. **What does copy-and-swap give you?** Self-assignment safety and the strong exception guarantee.
5. **Can you call `operator=` from the copy constructor?** Possible but discouraged; construct members properly in the initialiser list.

## Recap
- Copy constructor builds a new object from an existing one; parameter is `const T&`.
- Resource owners need destructor + copy ops (+ move ops).
- Prefer copy-and-swap for assignment.
- `swap` must be no-throw and truly member-wise.
- Copy elision means fewer copies than the naive rules suggest.

## Sources
- LearnRevisit p.021 "Copy constructor" (Quora, TutorialCup, Stack Overflow "Copy constructor and operator= overload in C++: is a common function possible?").
- Related: [12-operator-overloading.md](12-operator-overloading.md).
