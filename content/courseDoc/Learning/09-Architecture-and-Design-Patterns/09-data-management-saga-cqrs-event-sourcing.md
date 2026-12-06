# Data management in distributed systems: saga, CQRS, event sourcing

## Why it matters
Once each service owns its database, one business operation (place an order, charge, reserve stock, ship) spans several local transactions with no shared ACID boundary. These patterns are how you keep the data consistent enough, and how you expose it efficiently. Language: Java.

## Core ideas
- **Database per service:** each service owns its data store; others access it only through its API or events. A shared database brings back coupling.
- **Eventual consistency:** after a change, replicas or read models converge over time rather than instantly. During the window, reads may be stale.
- **Saga:** a sequence of local transactions; each publishes an event or triggers the next step; if a step fails, **compensating transactions** undo the earlier ones.
  - **Choreography:** services react to each other's events; no central coordinator.
  - **Orchestration:** a saga orchestrator tells each service what to do and handles failures.
- **CQRS (Command Query Responsibility Segregation):** separate models for writes (commands, enforce invariants) and reads (queries, denormalized and fast).
- **Event Sourcing:** store the sequence of state-changing events as the system of record; current state is derived by replaying events.

## How it works

### Saga
Order flow: create order (pending), reserve inventory, charge payment, confirm order. If payment fails: release inventory, cancel order.

```mermaid
sequenceDiagram
  participant O as Orchestrator
  participant I as Inventory
  participant P as Payment
  O->>I: reserve(order)
  I-->>O: reserved
  O->>P: charge(order)
  P-->>O: failed
  O->>I: release(order) (compensation)
  O->>O: mark order CANCELLED
```

Choreography vs orchestration:

| | Choreography | Orchestration |
|---|---|---|
| Coupling | loose, via events | services coupled to orchestrator's commands |
| Visibility | flow is implicit, harder to trace and debug | flow explicit in one place |
| Failure handling | spread across services | centralised |
| Single point | none | orchestrator (must be durable and HA) |
| Fits | few steps, simple flows | complex flows, many steps |

A minimal orchestrator with compensations run in reverse order:

```java
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;

interface SagaStep {
    void execute();      // local transaction in one service
    void compensate();   // must be idempotent and safe to retry
}

final class SagaOrchestrator {
    boolean run(List<SagaStep> steps) {
        Deque<SagaStep> done = new ArrayDeque<>();
        for (SagaStep s : steps) {
            try { s.execute(); done.push(s); }
            catch (RuntimeException e) {
                while (!done.isEmpty()) done.pop().compensate();   // reverse order
                return false;
            }
        }
        return true;
    }
}
```

A real orchestrator persists saga state after every step so it can resume after a crash, uses messaging with retries, and treats `compensate()` failures as alertable events.

**Properties and limits:** a saga gives atomicity (via compensation), consistency and durability, but **not isolation**: other transactions can see intermediate state (an order "pending" with stock reserved). Countermeasures: semantic locks (a PENDING status), commutative updates, re-reading before acting. [added background] Use when compensation is feasible and business-meaningful; avoid when you need strict isolation or when steps are irreversible (for example a shipped physical item); consider reordering so the least reversible step comes last.

**Reliable messaging helpers** [added background]:
- **Transactional outbox:** write the business change and the outgoing event in the same local transaction, then a relay publishes from the outbox table. Avoids "committed but event lost" and "event sent but commit failed".
- **Idempotent consumers:** assume at-least-once delivery; record processed message ids or use natural idempotency so replays do nothing.

### CQRS
Command side: validates and changes state, optimised for invariants (often a normalised relational store). Query side: read models shaped for each screen or API (denormalized, search index, cache), updated asynchronously by events.

- **Use when:** read and write loads or shapes differ greatly; complex write rules; many different read representations (product page, search, admin report).
- **Do not use when:** simple CRUD with symmetric loads; the team is unfamiliar with eventual consistency; strong consistency is mandatory on all paths; no measured need.
- **Eventual consistency in CQRS:** the command is acknowledged, then the read model updates in the background. Mitigations: show the user the new state from the command response, read-your-writes routing, versioned reads, or accepting staleness.

> **Note (source conflict):** the source says CQRS "embraces eventual consistency" and uses separate stores. CQRS only requires separate *models*; both can share one database and be updated synchronously. Eventual consistency appears when you add separate stores and asynchronous projections. [added background]

```java
// Command side
record PlaceOrder(String orderId, String customerId, long amountMinor) {}
interface OrderCommandHandler { void handle(PlaceOrder cmd); }   // validates, persists, publishes OrderPlaced

// Query side: denormalized view kept by an event projector
record OrderSummaryView(String orderId, String customerName, long amountMinor, String status) {}
interface OrderQueries { java.util.Optional<OrderSummaryView> byId(String orderId); }
```

### Event Sourcing
Instead of updating a row, append immutable events (`AccountOpened`, `MoneyDeposited`, `MoneyWithdrawn`). State = fold over events. Benefits: full audit trail, temporal queries ("state last Tuesday"), debugging by replay, natural fit with CQRS projections, optimistic concurrency by expected version.

```java
import java.util.List;

sealed interface AccountEvent permits Deposited, Withdrawn {}
record Deposited(long amount) implements AccountEvent {}
record Withdrawn(long amount) implements AccountEvent {}

final class Account {
    private long balance;
    static Account replay(List<AccountEvent> events) {
        Account a = new Account();
        for (AccountEvent e : events) a.apply(e);
        return a;
    }
    private void apply(AccountEvent e) {
        switch (e) {
            case Deposited d -> balance += d.amount();
            case Withdrawn w -> balance -= w.amount();
        }
    }
    long balance() { return balance; }
}
```

(Pattern-matching `switch` over a sealed interface needs Java 21.)

Costs and techniques:
- **Replay cost:** use **snapshots** (periodic state checkpoints).
- **Schema evolution:** events are immutable and live forever. Use version numbers, **upcasters** that transform old versions on read, prefer adding fields over changing them.
- **Eventual consistency** between the event store and projections.
- **Learning curve** and harder ad-hoc querying.
- **Privacy:** immutable events conflict with deletion duties (for example GDPR erasure); design with crypto-shredding or keep personal data out of events. [added background]

> **Note (source conflict):** the source says Amazon "famously uses Event Sourcing for the shopping cart" and lists Kafka or RabbitMQ as typical event stores. I could not verify the Amazon claim from the source; the Dynamo paper describes the cart as a highly available key-value use case, not event sourcing. Treat it as unverified. A message broker is not automatically an event store: a purpose-built event store (or a log with retention, ordering per aggregate and optimistic concurrency) is needed, and queues like RabbitMQ delete consumed messages. Git as "event sourcing" is an analogy (commits are snapshots of trees with deltas), not a strict instance.

## Example
E-commerce checkout, combined as the source suggests (Saga plus Event Sourcing plus CQRS): the Order service is event-sourced (`OrderPlaced`, `PaymentConfirmed`, `OrderCancelled`); an orchestrated saga coordinates Inventory and Payment; projections build the "my orders" read model and an admin dashboard model. Ensure every handler is idempotent and every state change publishes through an outbox.

Consistency approach summary: no distributed ACID; use sagas with compensations, idempotency, and designed-in "undo" for every step (source's closing guidance).

## Pitfalls and misconceptions
- Believing a saga is a distributed transaction; it has no isolation and compensations are business actions, not rollbacks.
- Non-idempotent compensations or handlers; retries then corrupt data.
- Orchestrator that keeps state in memory only.
- CQRS everywhere; apply it to the bounded contexts that benefit.
- Event sourcing as a general audit log feature without committing to the full model.
- Changing published event schemas in place.
- Two-phase commit across microservices as the default; it couples availability and is poorly supported by many stores and brokers.

## Interview questions
1. **How do you maintain consistency across services without 2PC?** Sagas with compensating transactions, idempotency and eventual consistency.
2. **Choreography or orchestration?** Choreography for simple flows with few services; orchestration for complex flows needing visibility and centralised error handling.
3. **What does a saga lack compared with ACID?** Isolation; intermediate states are visible.
4. **What is the transactional outbox?** Write state and outgoing event atomically in one local transaction; a separate relay publishes events.
5. **How do you handle event schema evolution?** Version events, upcast on read, add rather than change fields, keep old events unchanged.
6. **When not to use CQRS?** Simple CRUD, symmetric loads, strong consistency everywhere, or no demonstrated need.

## Recap
- Database per service means no cross-service ACID.
- Saga: local transactions plus compensations; orchestrated or choreographed.
- Sagas lack isolation; design for visible intermediate states.
- CQRS separates models; separate stores bring eventual consistency.
- Event sourcing stores events as truth; snapshots and upcasting manage cost and change.
- Outbox and idempotent consumers make messaging reliable.

## Sources
- `Microservices Architecture Design Patterns.docx` (sections 2.4 Event Sourcing, 2.5 CQRS, 2.6 Saga, 3.2 Pattern Combination Guidelines, 4.3 data consistency question)
- `Distributed Architecture.docx` ("Messaging and Communication": delivery guarantees, acknowledgments)
- Java sketches, outbox, isolation and privacy points `[added background]`.
