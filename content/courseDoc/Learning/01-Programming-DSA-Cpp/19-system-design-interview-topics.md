# System design interview topics and building blocks

## Why it matters
System design interviews test whether you can pick sensible components and justify trade-offs. The notes keep a syllabus outline from two courses plus a few decisions recorded from a class. This doc turns those into a short revision sheet with explanations added.

## Core ideas
- **Performance KPIs**: define latency, throughput, availability and consistency targets first.
- **CAP theorem**: a distributed store cannot guarantee consistency, availability and partition tolerance together; during a partition you choose consistency or availability.
- **Monolith vs microservices**: one deployable unit versus many independently deployable services.
- **Load balancer**: spreads requests across servers. Source algorithms: **round robin** and **consistent hashing**.
- **API gateway**: single entry point that forwards each request to the right microservice (the source names nginx as an example).
- **Caching**: centralized vs distributed.
- **Partitioning and sharding**, **indexes**, **queues**, communication protocols (TCP/IP, REST, message queues, UDP, request-response).
- **Scalability**: horizontal (more machines) versus vertical (bigger machine).

## How it works
Decisions recorded in the notes:
- Payment modules should prefer a **SQL** database because of ACID properties and transactions.
- Product catalogues often have uncommon or undefined columns, so a **NoSQL** store suits them.
- An API gateway forwards the request to the corresponding microservice.

How these fit together:

```mermaid
flowchart LR
    C[Client] --> LB[Load balancer]
    LB --> G1[API gateway]
    G1 --> S1[Orders service]
    G1 --> S2[Catalog service]
    S1 --> DB1[(SQL: payments)]
    S2 --> DB2[(NoSQL: products)]
    S1 --> Q[[Queue]]
    S2 --> CA[(Cache)]
```

[added background] Round robin cycles through servers in order, which is simple and works for stateless requests. **Consistent hashing** maps both servers and keys onto a ring; each key goes to the next server clockwise, so adding or removing a server moves only a small fraction of keys. That is why it is used for caches and sharded stores.

Case studies listed in the syllabus: online chess game, centralised logging, a Google Photos style service, BookMyShow, YouTube/Netflix, Uber/Ola, Twitter timeline, URL shortener.

## Example
Design a URL shortener in outline (one of the listed case studies) [added background]:

1. Requirements: create short URL, redirect, high read-to-write ratio, low latency.
2. API: `POST /shorten {url}` returns a code; `GET /{code}` returns a 301/302 redirect.
3. Code generation: base62-encode an auto-increment id or a distributed id generator.
4. Storage: key-value store keyed by code (NoSQL fits: simple access pattern, high volume).
5. Caching: put hot codes in a distributed cache; reads dominate.
6. Scale: shard by code hash using consistent hashing; place a load balancer in front of stateless app servers.

Back-of-envelope: 100 million new URLs a month is about 40 writes per second on average, with reads perhaps 100 times that [added background; illustrative numbers].

## Pitfalls and misconceptions
- CAP is about behaviour during a network partition, not a permanent "pick two" menu.
- Consistent hashing alone does not give load balance; virtual nodes help.
- Microservices bring operational overhead; do not split too early.
- SQL is not "unscalable" and NoSQL is not "always faster"; choose by access patterns and consistency needs.
- Caching adds invalidation complexity.

## Interview questions
1. **When choose SQL over NoSQL?** Transactions and strong consistency (payments), relational queries.
2. **What does consistent hashing solve?** Minimal key remapping when nodes join or leave.
3. **API gateway vs load balancer?** Gateway routes by API path and handles cross-cutting concerns such as auth and rate limits; load balancer spreads traffic across identical instances.
4. **Horizontal vs vertical scaling?** Add machines versus enlarge one; horizontal needs statelessness or partitioning.
5. **What is sharding?** Splitting data across nodes by a key to scale storage and writes.

## Recap
- Start with requirements and KPIs.
- CAP: choose C or A under partition.
- SQL for transactions, NoSQL for flexible schemas and scale.
- Load balancing: round robin, consistent hashing.
- Use gateways, caches and queues deliberately.

## Sources
- LearnRevisit p.035 "System Design" (ritambhara.in system-design syllabus; links to system-design-primer and thread-pool articles).
- LearnRevisit p.033 "Scaler training" (text notes on load balancing, SQL vs NoSQL, API gateway; credentials on that page were not copied; video links on scaling, caching, CAP, schema design are references only).
