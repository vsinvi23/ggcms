# Hexagonal, Onion and Clean architecture

## Why it matters
These three styles apply the Dependency Inversion Principle at application scale: business rules sit at the centre and never depend on frameworks, databases or transport. They are how you keep a service testable, make a database or cloud migration survivable, and give a microservice a clean internal shape. Language: Java.

## Core ideas
- **Dependency rule:** source-code dependencies point inward only. Adapters depend on ports; ports and use cases depend on the domain; the domain depends on nothing external.
- **Hexagonal (Ports and Adapters, Alistair Cockburn):** the application core is isolated; it talks to the outside through *ports* (interfaces) and *adapters* (implementations). The hexagon only signals "many sides", not six.
  - **Inbound (driving) ports** define use cases (`CreateOrderUseCase`); inbound adapters are REST controllers, CLI, gRPC endpoints, Kafka consumers.
  - **Outbound (driven) ports** define what the core needs (`OrderRepositoryPort`, `PaymentGatewayPort`); outbound adapters are DB implementations, Kafka publishers, external API clients.
- **Onion (Jeffrey Palermo):** concentric rings: Domain Model (entities, value objects), Domain Services, Application Services (use cases), then Infrastructure/UI on the outside. Stresses domain purity.
- **Clean Architecture (Robert Martin):** rings of Entities (enterprise rules), Use Cases (application rules), Interface Adapters (controllers, presenters, gateways), Frameworks and Drivers (web, DB, devices).

| | Hexagonal | Onion | Clean |
|---|---|---|---|
| Emphasis | Ports and adapters, integrations | Layered rings, domain model | Enterprise vs application rules, use-case interactors |
| Shape | Hexagon | Rings | Concentric circles |
| Shared | Dependency rule, DIP, domain isolation, testability | same | same |

In practice they are very close; pick the vocabulary your team already uses. The source's guideline: Hexagonal suits integration-heavy systems, Onion suits DDD-heavy domains.

## How it works

![Hexagonal architecture: interface layer, business layer, infrastructure layer, dependencies go inward](assets/hexagonal-architecture-layers.png)

The picture shows a hexagon with a Business Model in the middle, Services and Repositories around it, and an outer adapter ring. REST client, event producer and SOAP client attach on the left via interface adapters; message broker, email, REST server, SOAP server and ORM (MySQL, Oracle) attach on the right via infrastructure adapters. Arrows point inward.

![Domain-driven hexagon showing application services, domain services, entities, ports and adapters](assets/domain-driven-hexagon.png)

The detailed "domain-driven hexagon" splits the core into an inner domain layer (entities with identity, value objects without identity, domain services that coordinate several entities) and an outer application layer (application services that implement use cases and access the world through ports). Driving adapters (HTTP controllers, event and CLI controllers, presenters) are on the left; driven adapters (repositories, external API adapters, messaging adapters) on the right. DTOs and mappers sit at the boundary.

### Order service, hexagonal

![Hexagonal order service: inbound adapters, PlaceOrderUseCase, ports, outbound adapters](assets/hexagonal-order-service-ports-adapters.png)

Description: `OrderController` and `KafkaConsumer` (inbound adapters) call `PlaceOrderUseCase` in the application layer. The use case uses the `Order` domain object and the ports `CachePort`, `EventPort`, `OrderRepositoryPort`, `PaymentPort`. Outbound adapters implement them: `RedisAdapter`, `KafkaAdapter`, `MongoAdapter` or `PostgresAdapter`, `StripeAdapter` or `PaypalAdapter`. A `SpringBeanConfig` wires the choices.

### Order service, onion

![Onion architecture rings: presentation, application, domain, persistence, infrastructure](assets/onion-architecture-rings.png)

![Onion order service: API layer, application layer OrderService, domain interfaces, infrastructure implementations](assets/onion-order-service.png)

Description: the ring figure shows Domain at the centre, Application around it, and Presentation, Persistence and Infrastructure outside, arrows inward. In the order service, `OrderController` (API) calls `OrderService` (Application). The Domain core owns `Order` and the interfaces `ICache`, `IEventPublisher`, `IPaymentService`, `IOrderRepository`; infrastructure classes (`RedisCache`, `KafkaPublisher`, `PaypalService`, `StripeService`, `PostgresRepo`, `MongoRepo`) implement them. Compared with the hexagonal diagram the arrows are the same; the interfaces just live in the domain ring.

### Clean architecture

![Clean Architecture concentric circles with entities, use cases, interface adapters, frameworks and drivers; inset shows controller, input port, interactor, output port, presenter](assets/clean-architecture-circles.jpeg)

Description: four rings from centre: Entities (enterprise business rules), Use Cases (application business rules), Interface Adapters (controllers, gateways, presenters), Frameworks and Drivers (web, DB, devices, UI, external interfaces). The inset shows control flow: Controller calls a Use Case Input Port, the Interactor works and calls an Output Port, implemented by a Presenter, so control goes outward while *source dependencies* still point inward.

### Mapping to code (hexagonal)

```java
// domain / application (no framework imports)
public record Order(String id, long amountMinor) {
    public Order { if (amountMinor <= 0) throw new IllegalArgumentException("amount"); }
}
public interface OrderRepositoryPort { void save(Order o); }       // outbound port
public interface PaymentPort { boolean charge(Order o); }           // outbound port
public interface PlaceOrderUseCase { String execute(Order o); }     // inbound port

public final class PlaceOrderService implements PlaceOrderUseCase {
    private final OrderRepositoryPort repo; private final PaymentPort payment;
    public PlaceOrderService(OrderRepositoryPort repo, PaymentPort payment) {
        this.repo = repo; this.payment = payment;
    }
    @Override public String execute(Order o) {
        if (!payment.charge(o)) throw new IllegalStateException("payment failed");
        repo.save(o);
        return o.id();
    }
}

// infrastructure (imports JDBC / Spring / vendor SDKs)
final class PostgresOrderRepository implements OrderRepositoryPort {
    public void save(Order o) { /* INSERT ... */ }
}
// inbound adapter: REST controller maps JSON to Order and calls PlaceOrderUseCase
```

Tests instantiate `PlaceOrderService` with in-memory fakes; no database or container.

## Example
Flow in an onion/hexagonal service: User, then Controller, then Application Service, then Domain, then Repository interface, then Infrastructure implementation, then DB. A cloud migration replaces `PostgresOrderRepository` and `StripeAdapter` while the use case and domain stay untouched.

When to apply (source): enterprise systems, long-lived products, complex business logic, systems with several interfaces (web, mobile, API), many integrations, DDD-heavy services, microservices that must change infrastructure often. When not: simple CRUD apps, short-lived projects, low-complexity MVPs, because of added interfaces and mapping boilerplate.

Questions the source suggests asking: will infrastructure change often, do we integrate with many external systems, is domain complexity high, do we need test isolation, will the technology evolve. Several "yes" answers favour these styles.

## Pitfalls and misconceptions
- **Interface for everything.** One-implementation ports with no variation point add ceremony. Add ports where the boundary is real (persistence, messaging, external APIs).
- **Domain annotated with ORM or JSON annotations**, silently breaking the dependency rule. Use separate persistence models and mappers where the cost is justified.
- **Anemic domain:** all rules in application services, entities are data bags.
- **Applying it to a three-endpoint CRUD service.** Overkill; a layered service is fine.
- **Confusing the styles.** They share one rule; do not spend design review time on which name is "right".
- **Layered architecture is not the same.** Classic layering lets the domain depend on the data layer below it; these styles invert that.

## Interview questions
1. **What is the dependency rule?** Source dependencies point inward; inner circles know nothing about outer ones.
2. **Port vs adapter?** A port is an interface owned by the core; an adapter is a technology-specific implementation or caller of it.
3. **Driving vs driven?** Driving (inbound, primary) adapters call the core (HTTP controller); driven (outbound, secondary) adapters are called by the core (repository, payment client).
4. **How do these relate to DIP?** They are DIP applied to whole modules: the core defines the abstractions, infrastructure implements them.
5. **How would you test the core?** Plain unit tests with fake port implementations; adapters get separate integration tests (contract tests for external APIs).

## Recap
- One rule: dependencies point toward the domain.
- Hexagonal names ports and adapters; Onion names rings; Clean names rules and interactors.
- Inbound ports are use cases; outbound ports are needs of the core.
- Benefits: testability, replaceable infrastructure, framework independence.
- Costs: more interfaces and mapping; skip for simple CRUD.
- A microservice can use this internally while the system uses patterns in [08](08-microservice-resilience-and-integration-patterns.md) externally.

## Sources
- `Design Principles and Architecture.docx` (sections "Hexagonal Architecture", "Onion Architecture", "Clean Architecture", "Architect-Level Perspective"; images image2-image7)
- Attribution to Cockburn, Palermo and Martin and the Java sketch `[added background]`.
