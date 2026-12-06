# Creational patterns: Singleton, Factory Method, Abstract Factory, Builder

## Why it matters
Calling `new` everywhere ties client code to concrete classes and scatters construction rules. Creational patterns put creation behind a seam so you can vary what is created, how it is assembled, or how many instances exist. Language: Java.

## Core ideas

| Pattern | Intent (GoF wording, paraphrased) | Mechanism |
|---|---|---|
| Singleton | Ensure a class has exactly one instance and give global access to it | private constructor + static accessor |
| Factory Method | Define an interface for creating an object, but let subclasses decide which class to instantiate | inheritance: subclass overrides `create...()` |
| Abstract Factory | Provide an interface for creating *families* of related objects without naming their concrete classes | an object (factory) passed to the client; composition |
| Builder | Separate construction of a complex object from its representation so the same process can build different representations | step-by-step builder, final `build()` |

The source also mentions Prototype only in passing; it is not covered here beyond the relations list.

> **Note (source conflict):** the source presents Factory Method as preventing "class explosion" by *parameterizing* a factory (one `Asteroid` class with size and velocity computed from a level number) and as "shifting from inheritance to composition". That describes a **simple (parameterized) factory**, which is a useful idiom but is not the GoF Factory Method. GoF Factory Method is inheritance-based (a creator subclass overrides the factory method). The source's own comparison table says as much ("Uses Inheritance"). Likewise "factory of factories" for Abstract Factory is loose wording; the GoF definition is a factory interface that produces a family of products (often implemented using several factory methods).

![UML of Factory Method: Dialog with createButton, WindowsDialog and WebDialog, Button interface with WindowsButton and HTMLButton](assets/factory-method-dialog-button.png)

The diagram: abstract `Dialog` calls its own abstract `createButton()`; `WindowsDialog` returns a `WindowsButton`, `WebDialog` an `HTMLButton`. `Dialog.render()` works against the `Button` interface only.

## How it works

### Singleton
- **Structure:** private constructor, static field, static accessor.
- **Use when:** exactly one instance is a real invariant (a hardware gateway, a process-wide registry). Source examples: configuration manager, logger, cache, connection pool.
- **Do not use when:** you just want convenient global access. It hides dependencies, makes tests order-dependent and fights DI. Prefer a single instance managed by the container (singleton *scope*) over the pattern itself.

```java
public enum AppConfig {          // thread-safe, serialization-safe in Java
    INSTANCE;
    private final java.util.Properties props = new java.util.Properties();
    public String get(String key) { return props.getProperty(key); }
}
```

A lazy holder idiom is the other correct choice. Avoid double-checked locking unless the field is `volatile`.

### Factory Method
- **Use when:** a framework class cannot anticipate the concrete type, or subclasses should choose the product (plugin points, multi-database drivers, client selection per environment).
- **Do not use when:** a single concrete class will ever exist, or a plain `switch` over an enum in one place is clearer. Do not create a creator hierarchy only to vary one value; use a parameterized factory or a lambda.

```java
interface Button { String render(); }
final class WindowsButton implements Button { public String render() { return "[win]"; } }
final class HtmlButton    implements Button { public String render() { return "<button>"; } }

abstract class Dialog {
    protected abstract Button createButton();          // the factory method
    public String render() { return createButton().render(); }
}
final class WindowsDialog extends Dialog { protected Button createButton() { return new WindowsButton(); } }
final class WebDialog     extends Dialog { protected Button createButton() { return new HtmlButton(); } }
```

### Abstract Factory
- **Use when:** products must be used together consistently (Windows vs Mac button, menu and scrollbar; one cloud vendor's queue, storage and secrets clients).
- **Do not use when:** there is a single product type (Factory Method is enough) or the family rarely varies. Adding a new product *kind* means changing every factory, which is its main cost.

```java
interface Button { String render(); }
interface Menu   { String render(); }

interface UiFactory { Button button(); Menu menu(); }

final class DarkFactory implements UiFactory {
    public Button button() { return () -> "dark-button"; }
    public Menu   menu()   { return () -> "dark-menu"; }
}
final class App {
    private final UiFactory ui;                // injected, client never names a concrete class
    App(UiFactory ui) { this.ui = ui; }
    String draw() { return ui.button().render() + ui.menu().render(); }
}
```

### Builder
Problems it removes (per source): telescoping constructors, objects usable before they are fully configured, forced mutability (setters), validation scattered around call sites.

Variants named in the source:
1. **Classic builder:** fluent methods return `this`; `build()` validates and returns an immutable object.
2. **Builder with Director:** a director offers recipes such as `createJsonPostRequest(url, body)`.
3. **Step builder:** each mandatory step returns the interface for the next step, so the compiler forbids `build()` until required fields are set.

```java
public final class HttpRequest {
    private final String url, method; private final int timeoutMs;
    private HttpRequest(Builder b) { url = b.url; method = b.method; timeoutMs = b.timeoutMs; }

    public static Builder builder() { return new Builder(); }

    public static final class Builder {
        private String url, method = "GET"; private int timeoutMs = 30_000;
        public Builder url(String u)      { this.url = u; return this; }
        public Builder method(String m)   { this.method = m; return this; }
        public Builder timeoutMs(int t)   { this.timeoutMs = t; return this; }
        public HttpRequest build() {
            if (url == null || url.isBlank()) throw new IllegalStateException("url required");
            if (timeoutMs <= 0) throw new IllegalStateException("timeout");
            return new HttpRequest(this);   // fields are final: immutable
        }
    }
}
// HttpRequest r = HttpRequest.builder().url("https://example.org").method("POST").build();
```

- **Use when:** many optional parameters, immutable value objects, API clients, config-heavy objects.
- **Do not use when:** the type has two or three fields (a constructor or a Java `record` is simpler).

![Comparison table of Factory Method, Abstract Factory, Builder, Adapter, Decorator and Proxy](assets/creational-structural-patterns-comparison.png)

This summary infographic compares six patterns by intent, "class explosion" handling and typical use. `secImg\Design Pattern.png` and `secImg\unnamed.png` are the same figure (see review file); the structural half is discussed in [03](03-structural-patterns.md).

## Example
Choosing among them for an HTTP client library:
- Which transport (HTTP/1.1 vs HTTP/2 stack)? Factory Method or Abstract Factory.
- A matching set of transport, encoder and retry policy per environment? Abstract Factory.
- A request with optional headers, body, timeout? Builder.
- One shared connection pool? A container-managed singleton scope.

Relations from the source: designs often start with Factory Method and evolve toward Abstract Factory or Builder as flexibility needs grow; Builder can construct Composite trees; factories and builders can themselves be singletons.

## Pitfalls and misconceptions
- Calling a static `create(type)` method "Factory Method". It is a simple factory.
- Double-checked locking without `volatile`, or a Singleton that holds mutable shared state without synchronization.
- Singleton as a hidden global that tests cannot reset.
- Builder that exposes the half-built target or leaves setters on the product.
- A builder whose `build()` skips validation, losing the main benefit.
- Abstract Factory with factories that each return partial families, breaking consistency.

## Interview questions
1. **Factory Method vs Abstract Factory?** Factory Method creates one product via a subclass override. Abstract Factory is an object that creates a consistent family of products.
2. **How do you make a Singleton thread-safe in Java?** Enum singleton, or initialization-on-demand holder, or eager static initialization. Double-checked locking needs a `volatile` field.
3. **Why is Singleton often called an anti-pattern?** Global mutable state, hidden coupling, hard to test and to scale across processes.
4. **When choose Builder over constructors?** Many optional fields, immutability required, validation must be centralized.
5. **What does a step builder add?** Compile-time enforcement of mandatory field order via a chain of interfaces.

## Recap
- Creational patterns hide `new` behind a seam.
- Factory Method is inheritance-based; a parameterized factory is a different, common idiom.
- Abstract Factory guarantees product families stay consistent.
- Builder gives readable, validated, immutable construction.
- Singleton is the most overused; prefer container-managed scope.
- Do not apply any of them to trivially simple construction.

## Sources
- `Design Pattern.docx` (sections "CREATIONAL PATTERNS" 1-3, "Handbook: Architectural Synthesis", Singleton/Factory/Builder summaries; Factory Method UML image1; comparison infographic image14 and `secImg\Design Pattern.png`)
- GoF definitions and Java idioms are `[added background]`.
