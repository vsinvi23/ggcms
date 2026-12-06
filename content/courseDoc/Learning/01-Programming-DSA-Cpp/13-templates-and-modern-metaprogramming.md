# Templates and modern replacements for template metaprogramming

## Why it matters
Templates give C++ generic code, but classic template metaprogramming (recursive templates, `enable_if`, SFINAE tricks) is hard to read. Since C++11/17/20 many of those tricks have simpler alternatives. Knowing both lets you read old code and write clean new code.

## Core ideas
- **Template**: code parameterised by types or values, instantiated by the compiler.
- **Template metaprogramming (TMP)**: computing at compile time using template instantiation.
- **Variadic template**: a template with a parameter pack (`template<class... Ts>`).
- **SFINAE / `enable_if`**: removing overloads from consideration when substitution fails [added background].
- Modern alternatives named in the source:
  - `constexpr` functions replace template calculations; they support loops, so they often replace template recursion.
  - **Fold expressions** (C++17) reduce a parameter pack without recursive templates.
  - `if constexpr` (C++17) selects between implementations like a normal `if`, replacing many `enable_if` uses.
  - `std::apply` (C++17) calls a function with a tuple's elements, so you need not hand-write it.

## How it works
Compile-time factorial, old way versus new way:

```cpp
// Classic TMP: recursion through template instantiation
template<unsigned N> struct Fact { static constexpr unsigned long long value = N * Fact<N - 1>::value; };
template<> struct Fact<0> { static constexpr unsigned long long value = 1; };

// Modern: an ordinary function evaluated at compile time
constexpr unsigned long long fact(unsigned n) {
    unsigned long long r = 1;
    for (unsigned i = 2; i <= n; ++i) r *= i;     // loops allowed in constexpr since C++14
    return r;
}
static_assert(Fact<5>::value == 120);
static_assert(fact(5) == 120);
```

Selecting behaviour by type:

```cpp
#include <type_traits>
#include <string>

template<class T>
std::string describe(const T& v) {
    if constexpr (std::is_integral_v<T>) return "int:" + std::to_string(v);
    else                                  return "other";
}
```

Before C++17 this required two `enable_if`-constrained overloads. In C++20 **concepts** express the same constraint directly [added background].

## Example
Summing a parameter pack with a fold expression, no recursion:

```cpp
#include <iostream>
#include <tuple>

template<class... Ts>
auto sum(Ts... xs) { return (xs + ...); }          // unary right fold over +

int add3(int a, int b, int c) { return a + b + c; }

int main() {
    std::cout << sum(1, 2, 3, 4) << "\n";                     // 10
    std::cout << std::apply(add3, std::make_tuple(1, 2, 3)) << "\n"; // 6
}
```

## Pitfalls and misconceptions
- `constexpr` functions may also run at run time; force compile-time with `constexpr` variables, `static_assert`, or `consteval` (C++20) [added background].
- An empty parameter pack with a fold over `+` is ill-formed; use a binary fold with an initial value: `(0 + ... + xs)`.
- `if constexpr` only discards branches inside templates; outside templates both branches must compile.
- Template code lives in headers, and error messages are long; concepts improve them.
- Heavy TMP slows compile times.

## Interview questions
1. **What replaces template recursion for numeric calculation?** `constexpr` functions with loops.
2. **What replaces `enable_if` for choosing an implementation?** `if constexpr` (C++17) or concepts (C++20).
3. **How do you reduce a variadic pack without recursion?** Fold expressions.
4. **What is `std::apply`?** Calls a callable with the elements of a tuple as arguments.
5. **SFINAE in one sentence?** A failed substitution in a template signature removes that overload instead of causing an error.

## Recap
- Prefer `constexpr` over struct-recursion for compile-time values.
- Fold expressions for packs.
- `if constexpr` for type-based branching.
- `std::apply` for tuple calls.
- Concepts (C++20) are the clean constraint syntax.

## Sources
- LearnRevisit p.022 "Template" (Reddit r/cpp thread on learning template metaprogramming; a metaprogramming resources link).
- LearnRevisit p.020 "C++" and p.010 "Links from Tabs" (reference links only: templates articles, C++ links).
- Related: [14-modern-cpp-feature-timeline.md](14-modern-cpp-feature-timeline.md).
