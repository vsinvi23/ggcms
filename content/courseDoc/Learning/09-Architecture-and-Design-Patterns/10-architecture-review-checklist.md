# Architecture review checklist and pattern selection guide

## Why it matters
This is the condensed, question-driven version of the module: use it in design reviews, system design interviews and when challenging your own proposal. Every item points to the doc that explains it. Most "pattern" mistakes are really missing-problem mistakes: a pattern was applied with no concrete force behind it.

## Core ideas
- A pattern is a named solution to a recurring problem *in a context*, with trade-offs. Ask "what problem does this solve here, what does it cost, and what is the simpler alternative?"
- Prefer the simplest design that meets measured needs (KISS, YAGNI), and make the cost of change low where change is expected (OCP, DIP).
- Scale shifts the form, not the idea: Facade becomes API Gateway, Adapter becomes Anti-Corruption Layer, Proxy/Decorator becomes sidecar or mesh, Observer becomes pub-sub, Command becomes a queued message.

## How it works

### 1. Code-level design review
| Question | If "no", look at |
|---|---|
| Does each class have one reason to change? | SRP, [01](01-design-principles-solid-and-friends.md) |
| Do business rules depend on frameworks, DB or SDK types? | Dependency rule, [05](05-hexagonal-onion-and-clean-architecture.md) |
| Are variation points behind interfaces (payment type, storage)? | Strategy, Factory, [02](02-creational-patterns.md), [04](04-behavioral-patterns.md) |
| Can subtypes replace base types without surprises? | LSP |
| Is inheritance used only for true "is-a"? | Composition over inheritance |
| Is object construction validated in one place and immutable? | Builder |
| Is there hidden global state (singletons)? | Singleton pitfalls |
| Are wrappers named for their intent (adapter, decorator, proxy, facade)? | [03](03-structural-patterns.md) |

### 2. Pattern selection cheat sheet
| Need | Pattern |
|---|---|
| Choose algorithm at runtime | Strategy |
| Add features in combinable layers | Decorator |
| Fit an incompatible interface | Adapter |
| Control or defer access to an object | Proxy |
| Hide a complex subsystem | Facade |
| Uniform handling of tree structures | Composite |
| React to state changes | Observer |
| Undo, queue or log requests | Command |
| Pick a handler dynamically | Chain of Responsibility |
| Fixed pipeline, variable steps | Template Method |
| Create families of related objects | Abstract Factory |
| Complex, optional-parameter construction | Builder |

![Overview infographic comparing six creational and structural patterns](assets/creational-structural-patterns-comparison.png)

The infographic (Factory Method, Abstract Factory, Builder, Adapter, Decorator, Proxy) is a useful one-page comparison; it is discussed in [02](02-creational-patterns.md).

### 3. System-level design review (microservices)
| Area | Questions | Patterns and docs |
|---|---|---|
| Boundaries | Are services aligned to business capabilities and owned by one team each? Does each own its data? | [06](06-architecture-styles-monolith-vs-microservices.md) |
| Need | What concrete forces justify microservices over a modular monolith? | [06](06-architecture-styles-monolith-vs-microservices.md) |
| Edge | One entry point? Auth, rate limiting, schema validation there? | API Gateway, [08](08-microservice-resilience-and-integration-patterns.md) |
| Discovery | Are addresses dynamic? Health checks tuned? Registry protected? | Service Discovery |
| Failure | Timeouts on every remote call? Retries bounded, backed off, jittered, idempotent? Breaker plus fallback? Resource isolation? | Retry, Circuit Breaker, Bulkhead |
| Transport | Is sync justified? What is async via broker? HOL-blocking or mobile latency concerns? | [07](07-distributed-systems-communication-protocols-and-messaging.md) |
| API style | REST, GraphQL or gRPC chosen per client and use case? Query cost limits? | [07](07-distributed-systems-communication-protocols-and-messaging.md) |
| Messaging | Queue or topic? At-least-once assumed? Consumers idempotent? Dead-letter handling? | [07](07-distributed-systems-communication-protocols-and-messaging.md), [09](09-data-management-saga-cqrs-event-sourcing.md) |
| Consistency | Where is eventual consistency acceptable? Sagas with compensations? Outbox? | [09](09-data-management-saga-cqrs-event-sourcing.md) |
| Reads | Do read and write shapes differ enough to justify CQRS? | [09](09-data-management-saga-cqrs-event-sourcing.md) |
| Audit | Is event sourcing really needed, or is an audit table enough? | [09](09-data-management-saga-cqrs-event-sourcing.md) |
| Legacy | Strangler Fig route with an end date? ACL to isolate legacy models? | [08](08-microservice-resilience-and-integration-patterns.md) |
| Operations | Sidecars or mesh for logging, metrics, mTLS? Tracing with correlation ids? | Sidecar, Ambassador |

### 4. Security checks (system level)
| Question | Where to go deeper |
|---|---|
| Are users authenticated at the edge and authorization re-checked in each service? | [../08-Identity-OAuth-OIDC/](../08-Identity-OAuth-OIDC/) |
| Are service-to-service calls authenticated (mTLS, short-lived tokens with audience restriction)? | [06](06-architecture-styles-monolith-vs-microservices.md), [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/) |
| Is the internal network treated as untrusted, with insider and compromised-service threats modelled? | mapping-study findings in [06](06-architecture-styles-monolith-vs-microservices.md) |
| Are secrets in a vault, not in images or config repos? | [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/) |
| Are WebSocket origins validated, GraphQL depth and cost limited, rate limits at the gateway? | [07](07-distributed-systems-communication-protocols-and-messaging.md) |
| Are audit logs, event stores and message payloads free of sensitive data, or protected? | [09](09-data-management-saga-cqrs-event-sourcing.md) |
| Are images and dependencies scanned and signed? | [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/) |

### 5. Smells that should stop a review
- Services that must deploy together or share a database (distributed monolith).
- Synchronous call chains three or more deep with no timeouts or breakers.
- A pattern with no named problem ("we might need it").
- Gateway or orchestrator containing business logic.
- Retries on non-idempotent operations.
- An interface per class with no variation point.

## Example
Proposal: "Split checkout into Order, Payment, Inventory microservices with Kafka, CQRS and event sourcing for everything."

Review walkthrough:
1. Boundaries: Payment has a distinct vendor integration and compliance scope, so a service is justified (with an ACL for the processor). Inventory and Order share rules and data heavily, so keep together for now.
2. Consistency: charging then reserving needs a saga; start with orchestration for visibility.
3. CQRS only for the order-history screen, where read volume dwarfs writes. Not for the rest.
4. Event sourcing: no regulatory replay requirement, so use an audit table.
5. Failure: timeouts, bounded retries with idempotency keys on the payment call, breaker with "payment pending" fallback.
6. Security: mTLS between services, scoped tokens, secrets vault.
Outcome: two services plus a modular monolith core, one saga, one read model, rather than a full event-sourced estate.

## Pitfalls and misconceptions
- Using this checklist as a scoring rubric instead of a conversation guide.
- Adopting every pattern in the source's "pattern combinations" up front; the source itself says start simple and add patterns as needed, measure impact, monitor and document them.
- Citing real-world logos (Netflix, Amazon, Uber, Walmart, Shopify) as proof; the source's examples are mostly unsourced and some are dated or unverified.
- Assuming a pattern is safe because it is named; each one has failure modes.

## Interview questions
1. **How do you decide a pattern is justified?** Name the force it addresses, its cost, and the simpler alternative you rejected.
2. **How do GoF patterns relate to microservice patterns?** Same ideas at a different scale, but the network adds partial failure and data ownership issues that in-process patterns do not face.
3. **What is your first step in reviewing a microservices design?** Check boundaries and data ownership; most downstream problems trace back to them.
4. **What would make you reject event sourcing?** No need for replay or temporal queries, privacy deletion duties, a team without experience, no schema evolution plan.
5. **Which three controls matter most for resilience?** Timeouts, bounded retries with idempotency, and isolation (breaker and bulkhead).

## Recap
- Start from the problem and measured need, not from the pattern.
- Check boundaries, data ownership and failure handling first.
- Use the selection table to map needs to patterns, and the cross-links to dig in.
- Security belongs in every layer: edge, service-to-service, data and supply chain.
- Remove patterns that have no named force.

## Sources
- Synthesis of docs 01-09 of this module.
- `Microservices Architecture Design Patterns.docx` (sections 3.1 Pattern Selection Matrix, 3.2 Combination Guidelines, 3.3 Implementation Considerations)
- `Design Pattern.docx`, `secImg\Design Pattern.png` (comparison infographic).
- Review walkthrough and security questions `[added background]`.
