# Microservice patterns: gateway, discovery, resilience, sidecar, anti-corruption layer, strangler

## Why it matters
When services talk over a network, calls fail, slow down and change address. These patterns are the standard answers. Each maps to a classic object pattern at system scale (Facade, Proxy, Adapter), which helps you remember what it is for. Data patterns (saga, CQRS, event sourcing) are in [09](09-data-management-saga-cqrs-event-sourcing.md). Language: Java.

## Core ideas

| Pattern | Problem | One-line answer |
|---|---|---|
| API Gateway | Clients should not know the service topology | single entry point: routing, auth, rate limiting, aggregation |
| Service Discovery | Instances come and go; addresses change | registry plus health checks; client-side or server-side lookup |
| Circuit Breaker | A failing dependency drags callers down | stop calling it for a while (closed, open, half-open) |
| Retry | Transient faults | repeat with limits, exponential backoff and jitter |
| Bulkhead | One slow dependency exhausts shared resources | separate pools per dependency or workload |
| Sidecar | Cross-cutting ops concerns duplicated per service | helper process alongside the app, same pod |
| Ambassador | Client-side connectivity logic duplicated | local proxy that handles discovery, retries, TLS |
| Anti-Corruption Layer | Legacy or external model leaks into yours | translation layer at the boundary |
| Strangler Fig | Big-bang rewrite is too risky | route traffic gradually from legacy to new services |

## How it works

### API Gateway
A reverse proxy and single entry point (Facade at system scale). Responsibilities: routing by path or header, authentication and token validation, rate limiting, request or response transformation, aggregation, caching, logging.
- **Use when:** multiple client types, centralised cross-cutting concerns, hiding internal topology.
- **Do not use when:** you have a few services and one client, or the gateway would accumulate business logic. It adds a hop and is a single point of failure unless run highly available.
- **Gateway vs service mesh:** gateway handles north-south (client to system) traffic and API concerns (versioning, developer portal); a mesh handles east-west (service to service) traffic: discovery, load balancing, retries, mTLS.
- Products named by source: Kong, AWS API Gateway, Netflix Zuul, NGINX Plus, Apigee.

> **Note (source conflict, currency):** Netflix Zuul 1, Ribbon, Eureka-based Spring Cloud stacks and Hystrix are in maintenance mode; the source itself says Hystrix is. For new Java work, typical choices are Spring Cloud Gateway, Spring Cloud LoadBalancer, Resilience4j, and Kubernetes-native discovery. [added background]

### Service Discovery
Components: provider registers its endpoint; registry stores instances and health; consumer queries.
- **Client-side discovery:** the consumer queries the registry and load balances (Eureka with a client). Fewer hops, but discovery logic in every client.
- **Server-side discovery:** a router or load balancer queries the registry (AWS ELB, Kubernetes Services). Simpler clients, extra component.
- **Kubernetes:** a Service gives a stable virtual IP and DNS name; the control plane tracks pod endpoints (EndpointSlices today; the source says Endpoints objects); CoreDNS resolves the name; kube-proxy routes and balances; a headless Service returns pod addresses directly.
- **Challenges:** registry staleness (eventual consistency), health check tuning, registry security (who may register), registry availability, client-side caching.

### Circuit Breaker
Wraps a remote call in a state machine:
- **Closed:** calls pass; failures are counted.
- **Open:** after the failure threshold, calls fail immediately (fast fail, fallback) for a timeout period.
- **Half-open:** a limited number of trial calls; success closes the circuit, failure reopens it.

```java
import java.util.function.Supplier;

final class CircuitBreaker {
    private enum State { CLOSED, OPEN, HALF_OPEN }
    private final int failureThreshold; private final long openMillis;
    private State state = State.CLOSED; private int failures; private long openedAt;

    CircuitBreaker(int failureThreshold, long openMillis) {
        this.failureThreshold = failureThreshold; this.openMillis = openMillis;
    }

    synchronized <T> T call(Supplier<T> op, Supplier<T> fallback) {
        if (state == State.OPEN) {
            if (System.currentTimeMillis() - openedAt < openMillis) return fallback.get();
            state = State.HALF_OPEN;                       // allow a trial call
        }
        try {
            T result = op.get();
            state = State.CLOSED; failures = 0;            // success closes
            return result;
        } catch (RuntimeException e) {
            failures++;
            if (state == State.HALF_OPEN || failures >= failureThreshold) {
                state = State.OPEN; openedAt = System.currentTimeMillis();
            }
            return fallback.get();
        }
    }
}
```

This sketch holds a lock around the remote call and counts consecutive failures; production libraries (Resilience4j) use sliding windows, failure-rate thresholds and non-blocking permits. It is a Proxy applied to remote calls.
- **Use when:** calls to remote services that may be slow or down; want graceful degradation (cached data, default values).
- **Do not use when:** the operation must succeed and has no acceptable fallback; do not hide failures that need alerting.

> **Note (source conflict):** the source's Hystrix example says "50% of 20 or more requests fail within 5 seconds opens the circuit". In Hystrix `sleepWindowInMilliseconds` (5000) is how long the circuit stays open before a trial, not the measurement window; the statistics window is a separate setting (`metrics.rollingStats.timeInMilliseconds`, default 10 s). Also, the source says the circuit breaker "protects the downstream service" while bulkhead "protects your own system"; a breaker also protects the caller by failing fast and freeing threads. [added background]

### Retry
Handles transient failures. Use bounded attempts, **exponential backoff** (100 ms, 200 ms, 400 ms...) and **jitter** to avoid synchronized retry storms (thundering herd). Retry only idempotent or idempotency-keyed operations and only retryable errors (timeouts, 503); never retry validation, authentication or 404 errors, and honour `Retry-After` on 429.

```java
static <T> T retry(java.util.concurrent.Callable<T> op, int maxAttempts, long baseMillis) throws Exception {
    java.util.Random rnd = new java.util.Random();
    for (int attempt = 1; ; attempt++) {
        try { return op.call(); }
        catch (Exception e) {
            if (attempt >= maxAttempts) throw e;
            long backoff = baseMillis * (1L << (attempt - 1));
            Thread.sleep(backoff / 2 + rnd.nextInt((int) (backoff / 2) + 1)); // jitter
        }
    }
}
```

Retries multiply load on a struggling service; combine with a circuit breaker and per-call timeouts. Layered retries (client, gateway, service) multiply further.

### Bulkhead
Named after ship compartments. Isolate resources per dependency or workload: separate thread pools or semaphores per outbound call, separate DB connection pools, separate processes or deployments for critical versus non-critical work (checkout versus recommendations or analytics).
- **Trade-off:** underused pools waste capacity; sizing needs measurement.

### Sidecar and Ambassador
- **Sidecar:** a helper container in the same pod, sharing network namespace and volumes and lifecycle: log shippers (Fluent Bit), Envoy mTLS proxy in Istio, metrics exporters, config reloaders. Adds ops features without touching app code; useful for polyglot estates and legacy apps. Costs: CPU and memory per pod, extra debugging surface, startup ordering.
- **Ambassador:** a co-located proxy that handles *outbound* connectivity for the client (discovery, retries, circuit breaking, TLS); the app talks to localhost. Typically deployed as a sidecar, so "ambassador" describes the role, "sidecar" the deployment shape.

### Anti-Corruption Layer (ACL)
A translation layer between your domain model and a legacy or third-party model (Adapter and Facade at system scale). Components: adapter for the protocol (SOAP, COBOL/DB2, HL7), translator between models, facade presenting your clean interface. Place at the boundary of the most problematic or most volatile external systems, not everywhere. It differs from a gateway: the gateway fronts *your* services to clients; the ACL protects *your* services from *their* models.

### Strangler Fig
Incremental migration from a monolith:
1. Put a facade (gateway or proxy) in front of the monolith.
2. Build new capabilities as services and route to them.
3. Extract existing capabilities one at a time, repoint the facade.
4. Delete the monolith code when traffic is gone.

Choose first: high-change or high-value modules, loosely coupled ones, low risk to learn on, those aligned to team boundaries. Challenges: dual running cost, shared database and transactions, data synchronisation during transition, a migration that stalls half-way. Combine with an ACL where new services must read legacy data.

## Example
Pattern combinations (source): Full service communication: Gateway plus Discovery plus Circuit Breaker plus Retry. Legacy integration: ACL plus Bulkhead plus Circuit Breaker. Containerised services: Sidecar plus Discovery plus Service Mesh. A call from the gateway to the Payment service with timeout, retry (idempotency key), circuit breaker and a per-dependency thread pool, with failures falling back to a "payment pending" queue, uses four of these at once.

Scenario from source ("one service causes latency for others"): add timeouts everywhere, circuit breakers, bulkheads, rate limiting, scale the culprit, then find the root cause (slow queries, contention).

## Pitfalls and misconceptions
- Retry without backoff, jitter or idempotency; retry storms take down recovering services.
- Missing timeouts: breakers and retries cannot help if calls hang forever.
- Gateway turned into an orchestration monolith with business rules.
- Stale discovery caches routing traffic to dead instances.
- Treating the service mesh as a replacement for application-level resilience; business-level fallback still lives in code.
- ACL that leaks the external model through return types.
- Strangler migration with no end date.

## Interview questions
1. **Circuit Breaker vs Retry?** Retry assumes the failure is transient and tries again; the breaker recognises a persistent failure and stops calling. Use both, retry inside the breaker, with timeouts.
2. **Circuit Breaker vs Bulkhead?** Breaker stops calls to an unhealthy dependency; bulkhead caps the resources any one dependency can consume so others stay healthy.
3. **Gateway vs service mesh?** Gateway: north-south, API-facing. Mesh: east-west, sidecar-based mTLS, retries and discovery.
4. **Client-side vs server-side discovery?** Client queries registry and balances (fewer hops, coupled client); a router does it (simple clients, extra hop).
5. **How do you migrate a monolith safely?** Strangler Fig: facade first, then extract module by module, with an ACL where needed.

## Recap
- Gateway for the edge, discovery for dynamic addresses.
- Breaker plus retry plus timeout plus bulkhead is the resilience set; each solves a different failure mode.
- Sidecar and ambassador move cross-cutting concerns out of application code.
- ACL protects your model from foreign models; Strangler Fig retires legacy gradually.
- Many source tool names are dated; the patterns are not.
- Add patterns when a problem demands them, not up front.

## Sources
- `Microservices Architecture Design Patterns.docx` (sections 2.1 API Gateway, 2.2 Circuit Breaker, 2.3 Service Discovery, 2.7 Strangler Fig, 2.8 Sidecar, 2.9 Ambassador, 2.10 Anti-Corruption Layer, 2.11 Bulkhead, 2.12 Retry, 3 Pattern Selection Guide, 4.3 scenarios)
- Code sketches, library currency notes `[added background]`.
