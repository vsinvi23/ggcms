# Python basics for data work: mutability, OOP and modules

## Why it matters
Data-science code lives in Python. Most bugs from beginners come from three things: mutable defaults and aliasing, misunderstanding classes, and import or package layout. The notes record the type split, an OOP lesson and a modules lesson; the lesson content was in screenshots that could not be viewed, so this doc teaches the topics from the headings and standard Python behaviour, marked as background.

## Core ideas
- **Immutable types** (per notes): numeric types, strings, tuples. **Mutable types**: lists, dictionaries, sets. [added background] Immutable means the object cannot change in place; rebinding a name creates a new object. Tuples are immutable but can contain mutable objects.
- **Lambda** (the notes flag it to study): an anonymous single-expression function, `lambda x: x * 2`.
- **Class**: a blueprint; **object**: an instance. **Attributes** hold state; **methods** hold behaviour.
- **The four OOP ideas** [added background]: encapsulation (bundle data and methods, convention `_private`), inheritance (reuse via subclasses), polymorphism (same method name, different behaviour), abstraction (expose a simple interface).
- **Module**: a `.py` file you can `import`. **Package**: a directory of modules (with `__init__.py` or as a namespace package). The standard library, NumPy and Pandas are all imported this way.

## How it works
Names are references. `b = a` makes both names point to the same object, so mutating a list through `b` changes `a`. Copy explicitly with `list(a)`, `a.copy()` or `copy.deepcopy(a)` for nested data.

A class defines `__init__` to set up state. Methods take `self`. A subclass calls `super().__init__(...)` to reuse parent setup. `import mod` runs the module once and caches it in `sys.modules`; `from mod import name` binds a name; `if __name__ == "__main__":` runs code only when the file is executed directly.

```mermaid
flowchart LR
  A[import pkg.mod] --> B{in sys.modules?}
  B -- yes --> C[reuse]
  B -- no --> D[find on sys.path, execute, cache]
```

## Example
```python
class Dataset:
    def __init__(self, rows):
        self._rows = list(rows)          # copy: avoids aliasing the caller's list

    def mean(self):
        return sum(self._rows) / len(self._rows)

class CleanDataset(Dataset):
    def __init__(self, rows):
        super().__init__(r for r in rows if r is not None)

print(CleanDataset([1, 2, None, 3]).mean())   # 2.0

# mutable default argument bug
def add(x, bucket=[]):          # the same list is shared across calls
    bucket.append(x)
    return bucket
print(add(1), add(2))           # [1, 2] [1, 2]  (same object)

def add_ok(x, bucket=None):
    bucket = [] if bucket is None else bucket
    bucket.append(x)
    return bucket

sq = sorted([3, 1, 2], key=lambda v: -v)   # lambda as a sort key
```

## Figures from the course material

These are cropped slides from a Python video course (OneNote p.024 and p.025). The browser window around them was cropped out.

![Slide: abstraction with a fan analogy](assets/python-oop-abstraction.png)

Figure: abstraction means modelling classes appropriate to the problem and separating how a class is implemented from how it is used. The fan analogy: you know the fan rotates when switched on but not the mechanism.

![Slide: encapsulation capsule diagram](assets/python-oop-encapsulation.png)

Figure: a capsule wraps class, methods and variables. Encapsulation combines code into a public interface with a private implementation, restricting access so the internal representation cannot be seen from outside. [added background] Python enforces this by convention (a leading underscore, name mangling with a double underscore), not by hard access control.

![Slide: inheritance Vehicle tree](assets/python-oop-inheritance.png)

Figure: a Vehicle base class is specialised into bikes, cars, buses and trucks. Inheritance derives a class from a base class with little or no modification, so shared behaviour is written once.

![Slide: polymorphism Person pay_bill](assets/python-oop-polymorphism.png)

Figure: Student and Millionaire both derive from Person and both define pay_bill(), but each behaves differently. Polymorphism is using one interface for different underlying classes.

![Slide: from math import sqrt](assets/python-from-import-statement.png)

Figure: from math import sqrt brings one named attribute into the current namespace. Note the slide says it imports only the required files; in fact Python still loads the whole module, it just binds only that name. A simplification in the source.

![Slide: sys, os, math, datetime, random and json modules](assets/python-important-modules.png)

Figure: the standard-library modules the course highlights: sys, os, math, datetime, random and json.

![Slide: os module functions](assets/python-os-module.png)

Figure: os.getcwd() returns the working directory, os.chdir() changes it, os.mkdir() creates a directory and os.rmdir() removes an empty one. Be careful with paths that come from untrusted input.

## Pitfalls and misconceptions
- Mutable default arguments are evaluated once at definition time.
- `is` tests identity, `==` tests equality.
- Strings are immutable: `s[0] = "x"` raises `TypeError`; build a new string.
- Circular imports between modules cause partially initialised modules; move shared code to a third module.
- Naming a script `random.py` or `numpy.py` shadows the real module.

## Interview questions
1. **Which built-in types are mutable?** List, dict, set (and bytearray); int, float, str, tuple, frozenset, bytes are immutable.
2. **What does `self` mean?** The instance the method is called on, passed explicitly as the first parameter.
3. **Explain the mutable default argument bug.** Defaults are created once, so a mutable default is shared between calls.
4. **Module vs package?** A module is one file; a package is a directory of modules.
5. **What does `if __name__ == "__main__"` do?** Guards code so it runs only when the file is the entry point, not when imported.

## Recap
- Immutable: numbers, str, tuple. Mutable: list, dict, set.
- Variables are references; copy when you need independence.
- Classes bundle state and behaviour; subclasses reuse via `super()`.
- Imports are cached; avoid shadowing and circular imports.
- Lambdas are fine for short keys, not for complex logic.

## Sources
- `ML/ALL.md` p.023 "Python" (type list, lambda note), p.024 "OOP" (screenshots, viewed none), p.025 "Modules in python" (screenshots of a video; not embedded)
