# Operator overloading in C++

## Why it matters
Overloaded operators let user-defined types read like built-in ones (`a + b`, `v[i]`, `cout << x`). Interviewers ask which operators cannot be overloaded and how conversion operators and converting constructors work, because misuse causes surprising implicit conversions.

## Core ideas
- **Operator overloading**: defining the meaning of an operator for a user-defined type via a function named `operatorX`.
- Almost all operators can be overloaded. The source lists the exceptions: `.` (dot), `::`, `?:`, and `sizeof`.
- **Conversion operator**: a member function `operator T() const` that converts the class to type `T`.
- **Converting constructor**: any constructor callable with a single argument; it enables implicit conversion *to* the class.
- **Default assignment operator**: compiler-generated memberwise assignment (same behaviour as the default copy constructor).

## How it works
Rules from the notes:
1. At least one operand must be a user-defined type (class object).
2. The compiler supplies a default `operator=` for every class unless suppressed; it assigns all members and is fine for many classes.
3. Conversion operators let an object convert to another type.
4. Any single-argument constructor works as an implicit conversion unless marked `explicit`.

Why `.`, `::`, `?:` and `sizeof` stay fixed: they operate on names, scopes or types rather than on values, and the language needs their meaning to be stable (Stroustrup's FAQ gives the reasons; the note only links it).

Member or non-member? Operators that modify the left operand (`+=`, `=`, `[]`, `()`, `->`) are members (and `=`, `[]`, `()`, `->` must be). Symmetric binary operators (`+`, `==`, `<<` with a stream on the left) are usually non-member (friend) functions [added background].

## Example
```cpp
#include <iostream>

class Money {
    long cents_;
public:
    Money(long cents = 0) : cents_(cents) {}                // converting constructor (implicit)
    Money& operator+=(const Money& o) { cents_ += o.cents_; return *this; }
    friend Money operator+(Money a, const Money& b) { a += b; return a; }
    friend bool operator==(const Money& a, const Money& b) { return a.cents_ == b.cents_; }
    explicit operator double() const { return cents_ / 100.0; }   // explicit conversion operator
    friend std::ostream& operator<<(std::ostream& os, const Money& m) {
        return os << m.cents_ / 100 << '.' << (m.cents_ % 100 < 10 ? "0" : "") << m.cents_ % 100;
    }
};

int main() {
    Money a(250), b(125);
    std::cout << a + b << "\n";                 // 3.75
    std::cout << (a + 50) << "\n";              // 50 implicitly converts to Money(50): 3.00
    std::cout << static_cast<double>(a) << "\n"; // 2.5
}
```

`a + 50` compiles only because the converting constructor is not `explicit`.

## Pitfalls and misconceptions
- Marking single-argument constructors `explicit` avoids accidental conversions (for example from `int` to `Money`).
- Overloading `&&`, `||` or `,` loses short-circuit/sequencing guarantees, so avoid it [added background].
- Keep semantics natural: `operator+` should not modify its operands.
- Do not overload to be clever; readers expect built-in meanings.
- Preserve symmetry: define `==` and `!=` together (C++20 can generate `!=` from `==`) [added background].

> **Note (source conflict):** the source's list of non-overloadable operators is incomplete. The member-access-through-pointer-to-member operator `.*` also cannot be overloaded, and `typeid` and `alignof` are operators that cannot be overloaded either. The source says one operand must be "a user defined class object"; the rule is more precisely "class or enumeration type".

## Interview questions
1. **Which operators cannot be overloaded?** `.`, `.*`, `::`, `?:`, `sizeof` (and `typeid`, `alignof`).
2. **Can you overload an operator for only built-in types?** No; at least one operand must be user-defined.
3. **What does `explicit` do on a constructor or conversion operator?** Prevents implicit conversions; only direct initialisation or a cast works.
4. **Member vs friend operator?** Members need the left operand to be the class; friends allow symmetric implicit conversions on both sides.
5. **What does the default assignment do?** Memberwise copy; deep-copy classes must define their own.

## Recap
- Nearly all operators overload; a few name/scope/type operators do not.
- One operand must be a class or enum type.
- Single-argument constructors are implicit converters unless `explicit`.
- Conversion operators convert out of the class.
- Follow expected semantics.

## Sources
- LearnRevisit p.043 "Can we overload all operators?" (GeeksforGeeks style summary).
- Related: [11-copy-constructor-and-copy-swap.md](11-copy-constructor-and-copy-swap.md).
