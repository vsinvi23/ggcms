# Modern C++ feature timeline (C++11 to C++20)

## Why it matters
Interviews and code reviews assume you know which standard introduced which feature, and what the feature fixes. The notes keep a feature list from the "modern-cpp-features" cheat sheet (Anthony Calandra) plus links to C++17 learning repositories. This doc groups the list by theme so it can be revised quickly.

## Core ideas
Each standard adds language features (syntax and semantics) and library features (headers and types). The grouping below is by purpose rather than by release, with the release in brackets.

## How it works
**Resource and value semantics**
- Move semantics, rvalue references, forwarding references, `std::move`, `std::forward` (C++11); special member functions for move semantics.
- Smart pointers, `std::make_shared` (C++11), `std::make_unique` (C++14); `make_shared` supports arrays (C++20).

**Type deduction and syntax**
- `auto`, `decltype`, trailing return types, `nullptr`, strongly typed enums, type aliases (C++11).
- Return type deduction, `decltype(auto)`, generic lambdas, lambda capture initialisers, variable templates (C++14).
- Structured bindings, template argument deduction for class templates, `auto` non-type template parameters, selection statements with initialisers, inline variables, nested namespaces (C++17).
- Designated initialisers, template syntax for lambdas, range-based `for` with initialiser, `using enum` (C++20).

**Compile-time programming**
- `constexpr` (C++11), relaxed `constexpr` (C++14), `constexpr` lambda and `if constexpr` (C++17), `constexpr` virtual functions, immediate functions (`consteval`), `std::is_constant_evaluated` (C++20).
- Variadic templates (C++11), fold expressions (C++17), concepts and the concepts library (C++20).
- Static assertions, type traits (C++11), compile-time integer sequences (C++14).

**Class design control**
- `override`, `final`, `= default`, `= delete`, delegating constructors, converting constructors, explicit conversion functions, ref-qualified member functions, `noexcept` (C++11); `explicit(bool)` (C++20).
- Attributes: general attributes (C++11), `[[deprecated]]` (C++14), `[[fallthrough]]`, `[[nodiscard]]`, `[[maybe_unused]]` (C++17), `[[likely]]` and `[[unlikely]]` (C++20).

**Vocabulary types and library**
- `std::variant`, `std::optional`, `std::any`, `std::string_view`, `std::filesystem`, `std::byte`, `std::invoke`, `std::apply` (C++17).
- `std::span`, `std::to_array`, `std::bit_cast`, `std::midpoint`, bit operations, math constants, `starts_with` and `ends_with` on strings, `contains` on associative containers, `char8_t` (C++20).
- `std::array`, tuples and `std::tie`, unordered containers, `std::chrono`, `std::to_string`, `std::begin/end` (C++11).

**Concurrency**
- `std::thread`, `std::async`, memory model, `std::ref` (C++11); parallel algorithms (C++17); coroutines and synchronised buffered output streams (C++20). See [15-thread-vs-async-and-futures.md](15-thread-vs-async-and-futures.md).

**Other**
- Initialiser lists, user-defined literals, range-based `for`, inline namespaces, non-static data member initialisers, right angle brackets (C++11); binary literals (C++14); UTF-8 character literals (C++17); splicing for maps and sets (C++17).

[added background] C++23 and later add, among others, `std::expected`, `std::print`, `std::mdspan`, and `deducing this`. The source list stops at C++20.

## Example
Several features at once (C++17):

```cpp
#include <iostream>
#include <map>
#include <optional>
#include <string>
#include <string_view>

std::optional<int> parse(std::string_view s) {
    try { return std::stoi(std::string(s)); }
    catch (...) { return std::nullopt; }
}

int main() {
    std::map<std::string, int> m{{"a", 1}, {"b", 2}};
    for (const auto& [key, value] : m)                 // structured bindings
        std::cout << key << "=" << value << " ";
    if (auto v = parse("42"); v)                       // if with initialiser
        std::cout << "\nparsed " << *v << "\n";
}
```

## Pitfalls and misconceptions
- `auto` drops references and top-level const unless you write `auto&` or `const auto&`.
- `std::string_view` does not own its data; do not return one to a temporary string.
- `std::optional` dereference without a value is undefined behaviour; check first.
- `std::async` default policy may defer execution (see doc 15).
- Not every compiler or standard library implements every C++20 feature at once; check the support table [added background].

## Interview questions
1. **What did C++11 change most?** Move semantics, `auto`, lambdas, smart pointers, `constexpr`, threads.
2. **What does `if constexpr` do?** Compile-time branch selection inside templates.
3. **`std::variant` vs `std::any`?** `variant` holds one of a fixed list of types; `any` holds any copyable type with runtime type checks.
4. **`std::span` purpose?** Non-owning view of a contiguous sequence.
5. **Which C++17 feature simplifies map iteration?** Structured bindings.

## Recap
- C++11: the big modernisation (move, `auto`, lambdas, smart pointers, threads).
- C++14: polishing (generic lambdas, `make_unique`).
- C++17: vocabulary types, structured bindings, `if constexpr`, filesystem, parallel algorithms.
- C++20: concepts, ranges-era features, coroutines, `span`.
- Choose features by what problem they solve, not by release number.

## Sources
- LearnRevisit p.023 "Feature list" (from github.com/AnthonyCalandra/modern-cpp-features; GeeksforGeeks "Features of C++17").
- LearnRevisit p.024 "GitRepo Critical" (links to two C++17 / modern C++ repositories, reference only).
