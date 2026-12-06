# Architecture styles: monolith vs microservices, and securing microservices

## Why it matters
"Should we split this into microservices?" is one of the most common design-review questions, and the honest answer is usually "not yet". Microservices trade in-process simplicity for independent deployability, and they pay for it in network failure, data consistency and operations. Security also changes shape because there are many more entry points.

## Core ideas
- **Monolith:** all functionality in one deployable unit. Simple to develop, test and deploy; scaling and technology choice are all-or-nothing; one bad deploy affects everything.
- **Modular monolith:** one deployable with strict internal module boundaries (often following the hexagonal/onion rules in [05](05-hexagonal-onion-and-clean-architecture.md)). Source advice: start here and extract services when clear boundaries emerge. [Consistent with common practice; the source states it as an interview answer.]
- **Microservices:** small, autonomous services each owning a business capability and its data, deployed independently and communicating over the network (HTTP/gRPC or a broker). The security paper defines a microservice as a unit that can be created, initialized, duplicated and destroyed independently of the others.
- **Service-Oriented Architecture (SOA):** the ancestor style; the security paper distinguishes microservices from monoliths and SOA mainly by smaller size, scalability and independence of each unit.
- **Decomposition strategies (source categories):** by business capability, by subdomain (DDD bounded contexts). Service boundaries should follow cohesive business capabilities, not technical layers or class counts.
- **Conway's law:** system structure mirrors the organization's communication structure. Team boundaries and service boundaries should be aligned on purpose.

> **Note (source conflict):** the source's opening claim that "microservices architecture is nothing more than classic GoF design patterns applied at system scale across network boundaries" is a useful analogy (Facade is the API Gateway, Proxy/Decorator is the sidecar, Adapter is the Anti-Corruption Layer, Observer is pub-sub). It is not literally true: the network introduces partial failure, latency and data ownership problems that in-process patterns never face.

| Concern | Monolith | Microservices |
|---|---|---|
| Deployment | Single unit, coupled releases | Independent per service |
| Scaling | Whole app | Per service |
| Data | One schema, ACID transactions | Database per service, eventual consistency ([09](09-data-management-saga-cqrs-event-sourcing.md)) |
| Failure | In-process, all-or-nothing | Partial failures, cascades ([08](08-microservice-resilience-and-integration-patterns.md)) |
| Tech choice | One stack | Polyglot possible |
| Testing | Simpler | Contract and integration testing across services |
| Operations | One thing to run | Discovery, tracing, many pipelines |

## How it works

**Deciding to split** (source indicators): multiple teams stepping on each other, need to deploy independently at different cadences, different scaling profiles per feature, technology diversity needs, fault-isolation requirements. If none apply, stay modular.

**Typical microservice reference architecture**

```mermaid
flowchart LR
  C[Clients] --> G[API Gateway]
  G --> S1[Order service]
  G --> S2[Catalog service]
  G --> S3[Payment service]
  S1 --> D1[(Order DB)]
  S2 --> D2[(Catalog DB)]
  S3 --> D3[(Payment DB)]
  S1 -. events .-> B{{Message broker}}
  B -.-> S3
  B -.-> S2
```

Each service owns its store; synchronous calls go through well-defined APIs; asynchronous events travel through a broker. The security mapping study's Figure 1 has the same elements: a UI and gateway, microservices written in different languages (Java, C#, Python, and so on), SQL, document and storage databases, a message broker, and containers or VMs as hosts.

**Migration from a monolith:** the Strangler Fig pattern ([08](08-microservice-resilience-and-integration-patterns.md)).

### Security of microservice architectures (mapping study, key findings)
The paper (Hannousse and Yahiouche, arXiv preprint dated 24 June 2020, folder name `owasp` notwithstanding it is an academic study, not an OWASP publication) systematically mapped literature: 1067 studies found, 46 selected as primary.

- **Why it is harder:** many more entry points, heavy east-west traffic, and trust that cannot simply be established between services that may come from different providers.
- **Threat source:** 63% of primary studies address external attacks, 13% internal, 24% both. The paper notes an imbalance, citing an IBM X-Force figure (per source) that insiders caused 60% of attacks.
- **Threat categories (by target):** user-based, data, infrastructure, software (code transformation or injection). Most addressed: unauthorized access, sensitive data exposure, compromised individual microservices.
- **Mechanism categories:** access control (authentication, authorization), auditing, mitigation, prevention. Reported shares: auditing 43.48%, authentication and/or authorization 39.13%, prevention 34.78%, mitigation 10.87% (categories overlap, so they do not sum to 100%). Mitigation proposals are mostly Moving Target Defense (rotating, restarting or migrating services).
- **Layers where measures apply:** individual microservice, composition (connections between services), API (gateway), communication (event bus, inter-service channels). The paper finds most solutions sit at the soft-infrastructure and API gateway level, with less on communication and deployment.
- **Validation:** performance analysis and case studies dominate.
- **Limits:** the paper itself says most addressed threats are well known from other styles and that more research is needed on internal attackers and mitigation.

Practical measures commonly paired with these findings `[added background]`: authenticate and authorize at the edge and again at each service (do not rely on the network perimeter); mutual TLS between services, often provided by a service mesh; short-lived tokens with audience restriction and token exchange rather than passing the user's token everywhere; secrets in a vault; least-privilege service identities; rate limiting and schema validation at the gateway; audit logging with correlation ids; image scanning and signed images. Cross-links: token and identity mechanics in [../08-Identity-OAuth-OIDC/](../08-Identity-OAuth-OIDC/); API threats, secrets management and governance in [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/).

## Example
E-commerce (source): User, Catalog, Inventory, Order, Payment, Shipping and Notification services. API Gateway at the front, service discovery between services, a saga for order fulfilment, event sourcing where an audit trail matters, CQRS where search and admin reporting need different read models.

Sanity check before adopting it: do we have one team of eight? Then a modular monolith with two or three extracted services (for example a notification worker) is typically enough. `[added background]`

## Pitfalls and misconceptions
- **Distributed monolith:** services that must be deployed together or share a database. All the cost, none of the benefit.
- **Nano-services:** splitting by class or entity instead of by business capability.
- **Synchronous call chains:** A calls B calls C; availability multiplies down and latency adds up.
- **Shared database between services**, bypassing ownership.
- **Treating the internal network as trusted:** the security study stresses internal threats and compromised services.
- **Assuming microservices are required for scale:** a well-built monolith scales horizontally behind a load balancer.

## Interview questions
1. **Key differences monolith vs microservices?** Single deployable vs independently deployable services; microservices give independent scaling and tech choice but add distributed-systems complexity and data consistency problems.
2. **How do you decide when to split?** Team scalability, deployment frequency, differing scaling needs, fault isolation. Start with a modular monolith and extract when boundaries are clear.
3. **What are the biggest challenges?** Network latency and partial failures, data consistency, operational complexity, service discovery, cross-service testing, organizational alignment (Conway's law).
4. **Security implications?** More entry points and east-west traffic: use token-based authentication, mutual TLS between services, secrets management, authorization at each boundary, and a mesh for transparent mTLS if appropriate.
5. **What is a distributed monolith?** Services coupled so tightly (shared DB, lockstep releases) that independence is lost.

## Recap
- Default to a modular monolith; extract services for concrete reasons.
- Boundaries follow business capabilities and team ownership.
- Each service owns its data; cross-service consistency is eventual.
- Security surface grows: edge, service-to-service, data, and supply chain all need controls.
- The mapping study shows research and practice skew toward external threats and access control; do not neglect internal threats and mitigation.

## Sources
- `Microservices Architecture Design Patterns.docx` (sections "1. Introduction", "4. Common Interview Questions: 4.1 Architecture and Design", 4.3 scenario questions)
- `secImg\owasp\SECURING+MICROSERVICES+AND+MICROSERVICE+ARCHITECTURES-+A+SYSTEMATIC+MAPPING+STUDY.pdf` (abstract, sections 1, 2.1, 5.2, 5.3, 5.3.1; Figure 1; Table 7 percentages; key sections only)
- Reference architecture diagram and practical security measures are `[added background]`.
