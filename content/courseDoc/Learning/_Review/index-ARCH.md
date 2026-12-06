# Module 09: Architecture and design patterns (index fragment)

Reading order:

1. [01-design-principles-solid-and-friends.md](../09-Architecture-and-Design-Patterns/01-design-principles-solid-and-friends.md) - class relationships, SOLID, DRY/KISS/YAGNI, composition over inheritance, Law of Demeter.
2. [02-creational-patterns.md](../09-Architecture-and-Design-Patterns/02-creational-patterns.md) - Singleton, Factory Method, Abstract Factory, Builder, with GoF corrections and Java examples.
3. [03-structural-patterns.md](../09-Architecture-and-Design-Patterns/03-structural-patterns.md) - Adapter, Decorator, Proxy, Facade, Composite; how to tell the wrappers apart.
4. [04-behavioral-patterns.md](../09-Architecture-and-Design-Patterns/04-behavioral-patterns.md) - Strategy, Observer, Command, Chain of Responsibility, Template Method.
5. [05-hexagonal-onion-and-clean-architecture.md](../09-Architecture-and-Design-Patterns/05-hexagonal-onion-and-clean-architecture.md) - dependency rule, ports and adapters, order-service examples.
6. [06-architecture-styles-monolith-vs-microservices.md](../09-Architecture-and-Design-Patterns/06-architecture-styles-monolith-vs-microservices.md) - when to split, decomposition, and the microservice security mapping study.
7. [07-distributed-systems-communication-protocols-and-messaging.md](../09-Architecture-and-Design-Patterns/07-distributed-systems-communication-protocols-and-messaging.md) - HTTP/1.1 to HTTP/3, REST/GraphQL/gRPC, WebSocket and polling, brokers, queues, pub-sub.
8. [08-microservice-resilience-and-integration-patterns.md](../09-Architecture-and-Design-Patterns/08-microservice-resilience-and-integration-patterns.md) - gateway, discovery, circuit breaker, retry, bulkhead, sidecar, ACL, strangler.
9. [09-data-management-saga-cqrs-event-sourcing.md](../09-Architecture-and-Design-Patterns/09-data-management-saga-cqrs-event-sourcing.md) - sagas, CQRS, event sourcing, outbox and idempotency.
10. [10-architecture-review-checklist.md](../09-Architecture-and-Design-Patterns/10-architecture-review-checklist.md) - pattern selection table and design-review questions including security cross-links.

## Suggested study path
- Start with 01, then 02-04 as a block; practise explaining Adapter vs Decorator vs Proxy vs Facade out loud.
- Read 05 and redraw the order-service diagram from memory to internalise the dependency rule.
- Read 06 then 08; for each pattern state the problem, the cost and the simpler alternative.
- Read 07 and 09 together: protocol and delivery guarantees feed directly into saga and idempotency design.
- Finish with 10 as a mock design review of a system you know, then follow its security links into modules 08 and 10.
