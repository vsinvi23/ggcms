# Design principles: class relationships, SOLID, DRY, KISS, YAGNI

## Why it matters
Principles are the reasoning behind every pattern in this module. In design reviews and interviews, "why is this a good design" is answered with coupling, cohesion and change impact, not with pattern names. All code in this module is Java unless stated.

## Core ideas

**Class relationships, weakest to strongest coupling**

| Relationship | Meaning | Java shape | UML |
|---|---|---|---|
| Dependency | Uses another type only inside a method (parameter, local, return type) | `void pay(Logger log)` | dashed line, open arrow |
| Association | Holds a reference as a field; independent lifecycles | `class Order { Customer customer; }` | solid line |
| Aggregation | Whole-part, weak ownership; parts can be shared and outlive the whole | `class Team { List<Player> players; }` | hollow diamond |
| Composition | Whole-part, strong ownership; the whole creates and destroys the part | `class House { private final Room room = new Room(); }` | filled diamond |
| Realization | Class implements an interface (a contract, no inherited code) | `class WindowsButton implements Button` | dashed line, hollow triangle |
| Inheritance | "is-a"; subclass inherits state and behaviour | `class Car extends Vehicle` | solid line, hollow triangle |

Rule of thumb from the source: prefer the weakest relationship that does the job. Use inheritance only for a genuine "is-a" with shared state and behaviour, never just to reuse code.

> **Note (source conflict):** the source orders strength as "Dependency, Association, Aggregation, Composition, Inheritance > Realization". Realization (implementing an interface) couples a class to a contract only, so it is looser than inheritance. Treat it as sitting between association and inheritance in practice. The ordering of aggregation versus composition is a convention, not a measured quantity.

![Online bookstore class diagram showing composition, association, dependency, realization and an enum](assets/oo-bookstore-class-diagram.png)

The diagram shows `Customer` places many `Order`; `Order` owns one-or-more `OrderItem` (composition); `OrderItem` references `Book` (association); `Order` uses the `PaymentProcessor` interface only during checkout (dependency); `CreditCardProcessor` and `PayPalProcessor` realize it; `Order` has an `OrderStatus` enum.

**SOLID** (designer's view of each)

- **S, Single Responsibility:** a module should have one reason to change. Think change drivers (pricing rules, persistence, notification), not "one method".
- **O, Open/Closed:** open for extension, closed for modification. Replace `if (type == "card") ... else if (type == "upi")` with a `PaymentStrategy` interface and add implementations.
- **L, Liskov Substitution:** a subtype must be usable wherever the base type is expected without breaking the caller's expectations. Violations: Square extends Rectangle (setting width changes height), or a subclass that throws `UnsupportedOperationException`.
- **I, Interface Segregation:** no client should depend on methods it does not use. Split a 30-method `UserService` into `UserReader`, `UserWriter`, `UserAuthenticator`.
- **D, Dependency Inversion:** high-level modules must not depend on low-level modules; both depend on abstractions, and abstractions do not depend on details.

**Dependency Inversion is not Dependency Injection.** DIP is the design rule about the direction of source-code dependencies. DI is a technique (constructor injection, a container such as Spring or Guice) for supplying the dependency. You can follow DIP with plain constructors and no framework.

**Other principles**
- **DRY:** every piece of *knowledge* has a single source of truth. It is about duplicated knowledge (a validation rule), not similar-looking code. Over-DRY creates "utility monster" classes and couples unrelated callers.
- **KISS:** prefer the simplest design that works. Avoid premature abstraction and deep hierarchies.
- **YAGNI:** do not build features or flexibility until needed.
- **Composition over inheritance** (GoF): most patterns (Strategy, Decorator, Adapter, Proxy, Command, Observer) work by holding a reference to a collaborator and delegating. Template Method is the notable inheritance-based exception.
- **Law of Demeter / principle of least knowledge:** a method should call only methods of: the object itself, its parameters, objects it creates, and objects it holds as fields.

![Handwritten notes of the Principle of Least Knowledge rules](assets/law-of-demeter-principle-of-least-knowledge.png)

The note lists the four allowed call targets above. The Facade pattern in [03-structural-patterns.md](03-structural-patterns.md) is the standard way to enforce it at subsystem level.

## How it works
Principles interact. A typical refactor chain:

1. A class does pricing, persistence and email (SRP violation).
2. Split into collaborators; the orchestrator depends on interfaces (ISP, DIP).
3. Variation points (payment type) become strategies (OCP).
4. Collaborators are passed in via constructor (DI) so tests can substitute fakes.

The source's framing: patterns are "mechanisms to manage change safely" and control "who knows what about whom". Without patterns `OrderService` knows Stripe, logging, retry and metrics; with them it knows a `PaymentStrategy`, and decorators, proxies and observers carry the rest.

## Example
A DIP-compliant payment flow with a strategy (OCP) and constructor injection:

```java
// Domain layer owns the abstraction
public interface PaymentGateway {
    boolean charge(String orderId, long amountMinor);
}

public final class OrderService {
    private final PaymentGateway gateway;          // depends on abstraction

    public OrderService(PaymentGateway gateway) {  // injected
        this.gateway = gateway;
    }

    public boolean checkout(String orderId, long amountMinor) {
        if (amountMinor <= 0) throw new IllegalArgumentException("amount");
        return gateway.charge(orderId, amountMinor);
    }
}

// Infrastructure layer implements it; the domain never imports this class
public final class StripeGateway implements PaymentGateway {
    @Override public boolean charge(String orderId, long amountMinor) {
        // call vendor SDK here
        return true;
    }
}
```

A unit test passes a lambda `(id, amt) -> true` as the gateway. Adding PayPal means a new class, no edit to `OrderService`.

## Pitfalls and misconceptions
- **SRP means one method per class.** No; it means one reason to change (Robert Martin later phrases it as one actor or stakeholder). [added background]
- **SRP decides microservice size.** It is a class/module-level heuristic. Service boundaries come from bounded contexts and team ownership (see [06](06-architecture-styles-monolith-vs-microservices.md)).
- **DIP equals DI**, or an interface per class. An interface with one implementation and no variation point is YAGNI noise.
- **DRY everywhere.** Merging two services' "similar" models into a shared library couples their release cycles.
- **Inheritance for reuse.** It creates the fragile base class problem; delegate instead.
- **Interface for every pattern.** The source claims patterns are "all DIP". It is a useful heuristic, not a literal truth: Template Method and Singleton are not built on dependency inversion.

## Interview questions
1. **Aggregation vs composition?** Both are whole-part. In aggregation the parts have independent lifecycles and can be shared (Team and Player). In composition the whole owns the parts' lifecycle (Order and OrderItem).
2. **Give an LSP violation.** Square extends Rectangle where `setWidth` also changes height breaks code that assumes independent dimensions. A subclass throwing "not supported" for an inherited method is the practical version.
3. **Difference between DIP and DI?** DIP is the design rule (depend on abstractions, abstractions owned by the high-level module). DI is a mechanism for providing dependencies.
4. **When is DRY harmful?** When it merges things that change for different reasons, producing shared code every consumer must coordinate on.
5. **How does OCP show up in architecture?** Plugin systems, rule engines, feature flags, strategy-based workflows.

## Recap
- Prefer the weakest relationship that works: dependency, association, aggregation, composition, then inheritance.
- SOLID is about controlling change impact and coupling.
- DIP is a direction-of-dependency rule; DI is a wiring technique.
- DRY targets duplicated knowledge; KISS and YAGNI counter speculative complexity.
- Composition and delegation power most GoF patterns.
- Law of Demeter limits what a method may call.

## Sources
- `Design Principles and Architecture.docx` (sections "OOD / Relationship", "SOLID", "DRY", "KISS", "YAGNI"; image of bookstore class diagram)
- `Design Pattern.docx` (intro "Is Composition the Brain?", "The Real Core: DIP"; handwritten Principle of Least Knowledge image)
- Added background marked inline `[added background]`.
