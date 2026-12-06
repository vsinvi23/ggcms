# Architecture and Design Patterns: module guide

## Purpose and audience

Design principles, GoF patterns, hexagonal and clean architecture, monolith versus microservices, distributed communication, resilience, and data patterns such as saga, CQRS and event sourcing. Written for an engineer preparing for design reviews and architecture interviews.

## Suggested study path

Read in this order. The link text is each document's title.

1. [Design principles: class relationships, SOLID, DRY, KISS, YAGNI](01-design-principles-solid-and-friends.md)
2. [Creational patterns: Singleton, Factory Method, Abstract Factory, Builder](02-creational-patterns.md)
3. [Structural patterns: Adapter, Decorator, Proxy, Facade, Composite](03-structural-patterns.md)
4. [Behavioral patterns: Strategy, Observer, Command, Chain of Responsibility, Template Method](04-behavioral-patterns.md)
5. [Hexagonal, Onion and Clean architecture](05-hexagonal-onion-and-clean-architecture.md)
6. [Architecture styles: monolith vs microservices, and securing microservices](06-architecture-styles-monolith-vs-microservices.md)
7. [Distributed communication: HTTP/1.1 to HTTP/3, API styles, real-time and messaging](07-distributed-systems-communication-protocols-and-messaging.md)
8. [Microservice patterns: gateway, discovery, resilience, sidecar, anti-corruption layer, strangler](08-microservice-resilience-and-integration-patterns.md)
9. [Data management in distributed systems: saga, CQRS, event sourcing](09-data-management-saga-cqrs-event-sourcing.md)
10. [Architecture review checklist and pattern selection guide](10-architecture-review-checklist.md)

## Prerequisites

Object-oriented programming. Modules 01 and 08 give useful background; module 10 covers the security side.

## Coverage and limits

Levels used in the review files: Full, Key sections, Headings only.

- Sources: Design Pattern.docx, Design Principles and Architecture.docx, Distributed Architecture.docx, Microservices Architecture Design Patterns.docx (all read in full as text) and a microservices security mapping-study PDF (Key sections). Images were viewed and embedded, with a gap pass adding seven more.
- The source headings for "Clean Architecture" and "gRPC" are empty; the gRPC paragraph is `[added background]` and clean architecture rests on one figure and a table.
- There is no dedicated source for service mesh, outbox or CAP; those are added background or omitted. Real-world company examples (Walmart, Uber, Netflix, Amazon) are source claims, not verified.

## Source conflicts

13 flagged conflicts, listed in `_Review/ARCH.md`, section "Source conflicts", for example Factory Method wording, CQRS implying eventual consistency, dated Netflix tooling.

## Review files

Review files are in `_Review/`:

- [ARCH.md](../_Review/ARCH.md)
- [GAP-ARCH-IAM.md](../_Review/GAP-ARCH-IAM.md)
- [index-ARCH.md](../_Review/index-ARCH.md)
- [Start here: all modules](../00-START-HERE.md)
