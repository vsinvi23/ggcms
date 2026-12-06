# Review: agent ARCH (Architecture and design patterns, module 09)

- Agent key: ARCH
- Date: 2026-11-04
- Output: `C:\Vivek\Personal\courseDoc\Learning\09-Architecture-and-Design-Patterns\` (10 concept docs, 38 assets)

## Source table

| Source file | Type | Size | Coverage (Full/Key sections/Headings only) | Disposition | Notes |
|---|---|---|---|---|---|
| `Design Pattern.docx` | docx | 6,259,525 B (72 KB text, 14 images) | Full | Consolidated into 02, 03, 04, 10 | Structural patterns section is NotebookLM-style notes; "Would you like a quiz" chatbot residue removed. Source conflicts listed below. |
| `Design Principles and Architecture.docx` | docx | 994,233 B (17 KB text, 7 images) | Full | Consolidated into 01, 05 | "Clean Architecture" heading has no body text; content taken from image7 and comparison table. Single copy found. |
| `Distributed Architecture.docx` | docx | 3,566,293 B (28 KB text, 25 images) | Full (text) | Consolidated into 07 | "GRPC" heading is empty; added short `[added background]` paragraph. Text ends in the pub-sub section (no ending summary). |
| `Microservices Architecture Design Patterns.docx` | docx | 48,882 B (74 KB text) | Full | Consolidated into 06, 08, 09, 10 | UML diagram placeholders ("Diagram / Code / Download") are empty in the text extract; no images in the docx. |
| `secImg\Adapter.png` | png | 6,018,539 B | n/a | Consolidated into 03 (used instead of docx image2) | Higher-resolution version of docx `Design Pattern\image2.png`. |
| `secImg\Decorator.png` | png | 7,053,453 B | n/a | Consolidated into 03 (used instead of docx image3) | Higher-resolution version of docx `Design Pattern\image3.jpeg`. |
| `secImg\Design Pattern.png` | png | 6,115,823 B | n/a | Consolidated into 02, 10 | Same figure as docx `Design Pattern\image14.jpeg` (higher resolution). |
| `secImg\unnamed.png` | png | 6,115,824 B | n/a | Duplicate of `secImg\Design Pattern.png` | Identical content (comparison of 6 design patterns: Factory Method, Abstract Factory, Builder, Adapter, Decorator, Proxy). Differs by bytes only (md5 differs, `cmp` differs at byte 7529). It IS architecture-related, so not left for another module. |
| `secImg\owasp\SECURING+MICROSERVICES...MAPPING+STUDY.pdf` | pdf (21 pages, text extractable) | 78 KB text | Key sections | Consolidated into 06 | Read abstract, sections 1, 2.1, 5.2, 5.3, 5.3.1, Table 7 figures. Not an OWASP document: arXiv:2003.07262 preprint (June 2020). Related PDFs in same folder (`AUTHENTICATION+AND+AUTHORIZATION...`, `microservices+API+security`, `Underprotected+APIs`) were out of scope; likely belong to the identity/AppSec modules. |
| `~$...docx` lock files, `~WRL*.tmp` | Word lock/temp | 162 B+ | n/a | Low value - not used | Ignored per instruction. |

## Image table

| Image | What it shows (1 line) | Used in doc | Action (copied/skipped - reason) |
|---|---|---|---|
| Design Pattern/image1.png | Factory Method UML (Dialog, Button) | 02 | copied: factory-method-dialog-button.png |
| Design Pattern/image2.png | Adapter infographic | 03 | skipped - lower-res duplicate of secImg\Adapter.png (copied that instead) |
| secImg/Adapter.png | Adapter infographic, XML to JSON bridge | 03 | copied: adapter-xml-json-bridge.png |
| Design Pattern/image3.jpeg | Decorator infographic (Mario) | 03 | skipped - lower-res duplicate of secImg\Decorator.png |
| secImg/Decorator.png | Decorator infographic | 03 | copied: decorator-mario-powerups.png |
| Design Pattern/image4.png | Proxy pattern UML | 03 | copied: proxy-pattern-structure.png |
| Design Pattern/image5.png | Handwritten Law of Demeter rules | 01 | copied: law-of-demeter-principle-of-least-knowledge.png |
| Design Pattern/image6.png | Handwritten Facade computer startup example | 03 | copied: facade-computer-startup-example.png |
| Design Pattern/image7.png | Handwritten standard Facade UML (cropped at right edge) | 03 | copied: facade-standard-uml.png |
| Design Pattern/image8.png | Composite GoF UML | 03 | copied: composite-gof-uml.png |
| Design Pattern/image9.png | Composite file system example (footer text clipped) | 03 | copied: composite-filesystem-example.png |
| Design Pattern/image10.png | Strategy pattern, Robot fly behaviours | 04 | copied: strategy-robot-fly-behaviors.png |
| Design Pattern/image11.png | Observer pattern, YouTube channel | 04 | copied: observer-youtube-channel.png |
| Design Pattern/image12.png | Command pattern, light remote | 04 | copied: command-light-remote.png |
| Design Pattern/image13.png | Template Method, ModelTrainer | 04 | copied: template-method-model-trainer.png |
| Design Pattern/image14.jpeg | Six-pattern comparison infographic | 02, 10 | skipped - lower-res duplicate of secImg\Design Pattern.png |
| secImg/Design Pattern.png | Six-pattern comparison infographic | 02, 10 | copied: creational-structural-patterns-comparison.png |
| secImg/unnamed.png | Same infographic | none | skipped - duplicate of Design Pattern.png |
| Design Principles/image1.png | Bookstore class diagram | 01 | copied: oo-bookstore-class-diagram.png |
| Design Principles/image2.png | Domain-driven hexagon (detailed) | 05 | copied: domain-driven-hexagon.png |
| Design Principles/image3.png | Hexagonal architecture layers | 05 | copied: hexagonal-architecture-layers.png |
| Design Principles/image4.png | Hexagonal order service (PlantUML) | 05 | copied: hexagonal-order-service-ports-adapters.png |
| Design Principles/image5.png | Onion rings | 05 | copied: onion-architecture-rings.png |
| Design Principles/image6.png | Onion order service (PlantUML) | 05 | copied: onion-order-service.png |
| Design Principles/image7.jpeg | Clean Architecture circles | 05 | copied: clean-architecture-circles.jpeg |
| Distributed/image1.png | HTTP/1 TCP + TLS 1.2 handshake sequence | none | skipped - TLS handshake detail belongs in the TLS/crypto module; HTTP evolution covered by other images |
| Distributed/image2.png | HTTP/1.1 pipelining | 07 | copied: http11-pipelining.png |
| Distributed/image3.png | HTTP/2 binary framing layer | none | skipped - covered in text; image5 conveys the same multiplexing point |
| Distributed/image4.png | HTTP/2 stream with HEADERS and DATA frames | none | skipped - detail covered in text |
| Distributed/image5.png | HTTP/1.1 multi-connection vs HTTP/2 single connection | 07 | copied: http2-multiplexing-single-connection.png |
| Distributed/image6.png | HTTP/2 server push | none | skipped - feature is effectively obsolete; flagged in text instead |
| Distributed/image7.png | HPACK compression | 07 | copied: http2-hpack-header-compression.png |
| Distributed/image8.png | QUIC streams over UDP | none | skipped - covered by image11 and text |
| Distributed/image9.png | TCP+TLS1.3 vs QUIC handshake | 07 | copied: quic-vs-tcp-tls-handshake.png |
| Distributed/image10.png | QUIC connection migration | 07 | copied: quic-connection-migration.png |
| Distributed/image11.png | HTTP/1 to HTTP/3 evolution | 07 | copied: http-version-evolution.png |
| Distributed/image12.jpeg | REST request/response (GET /api/users/123) | none | skipped - trivial; described in text |
| Distributed/image13.jpeg | GraphQL server over three services | 07 | copied: graphql-gateway-over-services.jpeg |
| Distributed/image14.png | Client/server double arrow | none | skipped - decorative |
| Distributed/image15.jpeg | WebSocket lifecycle | 07 | copied: websocket-lifecycle.jpeg |
| Distributed/image16.png | WebSocket upgrade request headers | 07 | copied: websocket-upgrade-request.png |
| Distributed/image17.png | WebSocket 101 response headers | 07 | copied: websocket-101-response.png |
| Distributed/image18.jpeg | Short polling | 07 | copied: short-polling.jpeg |
| Distributed/image19.jpeg | Long polling | 07 | copied: long-polling.jpeg |
| Distributed/image20.jpeg | WebSocket handshake and messages | none | skipped - duplicate of image15 |
| Distributed/image21.jpeg | Message broker overview | 07 | copied: message-broker-overview.jpeg |
| Distributed/image22.jpeg | Queue, single consumer | 07 | copied: queue-single-consumer.jpeg |
| Distributed/image23.jpeg | Queue, competing consumers | 07 | copied: queue-competing-consumers.jpeg |
| Distributed/image24.jpeg | Pub-sub topic | 07 | copied: pubsub-topic-fanout.jpeg |
| Distributed/image25.jpeg | order.completed fan-out | 07 | copied: pubsub-order-completed-example.jpeg |

(Design Principles image6 is a PNG.) All 38 copied assets are embedded in at least one doc; all 50 images were viewed.

## Duplicates found
- `secImg\unnamed.png` = `secImg\Design Pattern.png` (same figure; hashes differ, content identical) = docx image14 at lower resolution.
- `secImg\Adapter.png` and `secImg\Decorator.png` = docx image2 and image3 at higher resolution.
- Distributed image20 duplicates image15.
- Only one `Design Principles and Architecture.docx` exists in the folder; the "two copies" were the document and its `~$` lock file. No second Design Pattern copy exists either.

## Source conflicts (corrected in docs)
1. Factory Method described as parameterization and composition; that is a simple factory. GoF Factory Method is inheritance-based (02).
2. Abstract Factory called "factory of factories" (02, loose wording).
3. Infographic says Adapter "handles class explosion"; that is Decorator's problem (03).
4. Decorator form-validation example (SQL injection/CSS or CSRF checkers) is weak security guidance and closer to CoR (03; docx text says CSSInjectionChecker, image says CSRFChecker).
5. Relationship strength ordering places Realization after Inheritance (01).
6. "Microservices are just GoF at system scale" is an analogy only (06).
7. HTTP/2 server push listed as a key feature; effectively abandoned (07). HTTP/1.0 "TLS handshake per request" imprecise (07).
8. GraphQL "solves n+1" and subscriptions vs WebSockets (07).
9. Hystrix parameters conflate sleep window with metrics window; breaker vs bulkhead "protects downstream vs own system" oversimplified (08).
10. Netflix Zuul 1, Ribbon, Eureka, Hystrix tool references are dated (08).
11. CQRS said to imply eventual consistency/separate stores (09).
12. Amazon cart "event sourcing" claim unverified; Kafka/RabbitMQ as event store oversimplified (09).
13. Source Strangler/Walmart/Shopify/Uber real-world claims kept only as source claims; not verified.

## Open questions
- The "Clean Architecture" and "gRPC" headings in the source are empty; the owner may want to supply content.
- `Design Pattern.docx` mentions "Prototype" only in relations; no coverage in source.
- Other PDFs in `secImg\owasp\` (authentication/authorization survey, microservices API security) were not read by this agent; they fit modules 08/10.
- No dedicated source for Service Mesh, Event-driven choreography details, Outbox, CAP; added as `[added background]` or omitted.
- Mermaid blocks used in docs 06, 07, 09; confirm the rendering viewer supports Mermaid.
