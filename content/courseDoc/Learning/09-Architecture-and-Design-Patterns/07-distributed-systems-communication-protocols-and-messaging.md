# Distributed communication: HTTP/1.1 to HTTP/3, API styles, real-time and messaging

## Why it matters
Every distributed design is a set of choices about how components talk: which transport, which API style, synchronous or asynchronous. Latency, head-of-line blocking, coupling and delivery guarantees all follow from these choices.

## Core ideas

### HTTP evolution
| Version | Key idea | Remaining problem |
|---|---|---|
| HTTP/1.0 (1996) | headers, status codes, POST/HEAD; one connection per request | connection setup overhead per resource |
| HTTP/1.1 (1997) | persistent connections, chunked transfer, `Cache-Control`/`ETag`, optional pipelining | HTTP-level head-of-line (HOL) blocking; browsers largely did not use pipelining; hacks like domain sharding and asset bundling |
| HTTP/2 (2015) | binary framing, multiplexed streams on one TCP connection, stream prioritization, HPACK header compression, server push | TCP-level HOL blocking: one lost packet stalls all streams |
| HTTP/3 (standardised 2022) | runs over QUIC on UDP; independent streams; TLS 1.3 integrated in the handshake; connection IDs | UDP may be blocked or throttled on some networks; implementation maturity |

> **Note (source conflict):** the source lists server push as an HTTP/2 key feature. It is rarely used in practice and major browsers have removed or disabled support, so do not rely on it for performance work (use preload hints or 103 Early Hints instead). [added background] Also, the source says HTTP/1.0 needed "TCP and TLS handshake" per request; TLS was not the defining factor in 1996, the per-request TCP connection was. The source's "HTTP/2 handles over 60% of requests as of 2023" is a point-in-time claim, kept per source.

![HTTP version evolution from HTTP/1 to HTTP/3](assets/http-version-evolution.png)

The diagram shows request/response sequences for HTTP/1 (serial), HTTP/1.1 (parallel connections), HTTP/2 (many streams in one connection) and HTTP/3 (independent streams).

![HTTP/1.1 without and with pipelining](assets/http11-pipelining.png)

Without pipelining the client waits for each response; with pipelining it sends several requests at once but responses must come back in order, which is why a slow first response blocks the rest.

![HTTP/1.1 multiple TCP connections versus HTTP/2 single connection with streams](assets/http2-multiplexing-single-connection.png)

Top: three requests on three TCP connections. Bottom: one connection, a binary framing layer interleaving header and body frames from streams 1, 3 and 5.

**Figure: cost of setting up an HTTP/1 connection over TLS 1.2.**

![HTTP/1 client and server: TCP handshake, TLS 1.2 certificate check, key exchange, then encrypted data](assets/http1-tcp-tls12-handshake.png)

The sequence has four phases: TCP SYN, SYN+ACK, ACK; Client Hello, Server Hello, Certificate, Server Hello Done; Client Key Exchange, Change Cipher Spec and Finished in both directions; then encrypted data under the session key. The learning point is latency: before the first byte of application data, the client pays one TCP round trip plus about two TLS 1.2 round trips, which is what connection reuse (HTTP/1.1 keep-alive, HTTP/2) and QUIC with TLS 1.3 try to avoid. The figure is TLS 1.2 specific; the shorter TLS 1.3 handshake is explained in [../06-Cryptography-Engineering/06-tls-13-handshake-and-records.md](../06-Cryptography-Engineering/06-tls-13-handshake-and-records.md), so the message-by-message detail is not repeated here.

**Figure: HTTP/2 binary framing layer.**

![HTTP/2 stack with a binary framing layer, and an HTTP/1.1 POST split into HEADERS and DATA frames](assets/http2-binary-framing-layer.png)

HTTP/2 keeps HTTP semantics (methods, headers, status codes) but changes the wire format. The framing layer sits between the application and TLS/TCP and turns a text message such as `POST /upload` with a JSON body into binary frames: a HEADERS frame for the header block and a DATA frame for the body. Because every frame carries a stream id, frames of different messages can be interleaved on one connection, which is the basis of multiplexing.

![One HTTP/2 stream: request HEADERS frame, response HEADERS and DATA frames, with more streams below](assets/http2-stream-headers-data-frames.png)

Inside stream 1 the request is one HEADERS frame carrying pseudo-headers (`:method`, `:path`, `:scheme`) and the response is a HEADERS frame (`:status`, `server`, `vary`) followed by a DATA frame with the payload. Stream N below shows other streams sharing the same connection. The figure shows a `:version` pseudo-header; in real HTTP/2 the request pseudo-headers are `:method`, `:scheme`, `:authority` and `:path`, and there is no `:version`, so treat the figure as illustrative. [added background]

**Figure: HTTP/2 server push.**

![Without server push the browser requests index.html then styles.css; with push the server sends styles.css after index.html unprompted](assets/http2-server-push.png)

Top: the browser requests index.html, parses it, then requests styles.css (two round trips). Bottom: with push the server answers the index.html request and also sends styles.css unasked, saving a round trip. Kept for history only: push has been removed or disabled in major browsers (Chrome announced removal and others followed), and servers and CDNs moved to `Link: rel=preload` and 103 Early Hints. Verify the current status for your target browsers before relying on it. [added background]

![HPACK header compression across two requests](assets/http2-hpack-header-compression.png)

HPACK (RFC 7541) remembers headers from earlier requests; the second request sends only the changed `path`.

![TCP plus TLS 1.3 handshake compared with QUIC handshake](assets/quic-vs-tcp-tls-handshake.png)

TCP needs SYN, SYN/ACK before TLS hello messages; QUIC combines transport and TLS 1.3 into INITIAL/HELLO exchanges, reducing latency. Returning clients can use 0-RTT, but 0-RTT data is replayable and should carry only idempotent requests. [added background]

![QUIC connection migration from WiFi to 5G using a connection ID](assets/quic-connection-migration.png)

**Figure: QUIC streams.**

![HTTP/3 over QUIC: one UDP connection carrying three independent streams of numbered packets](assets/quic-independent-streams-over-udp.png)

QUIC runs over UDP and makes streams first-class: the figure shows one UDP connection with three lanes of packets (1-3, 4-5, 6-7). Loss on one stream stalls only that stream, because QUIC recovers loss per stream. In HTTP/2 over TCP a single lost segment blocks every stream, so this removes TCP-level head-of-line blocking, the main reason HTTP/3 exists.

A QUIC connection ID, rather than the IP and port tuple, identifies the session, so a client moving from Wi-Fi to cellular keeps its connection. See [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/) and the TLS material for handshake details.

### API styles

**REST:** architectural style around resources identified by URLs with a fixed set of verbs (GET, POST, PUT/PATCH, DELETE); stateless; leverages HTTP caching. Drawbacks per source: over-fetching, under-fetching (multiple round trips), versioned URLs, rigid response shape.

**Figure: REST request and response.**

![Client sends GET /api/users/123 to a Users Service and receives a JSON user object](assets/rest-request-response-example.jpeg)

The client names a resource with a URL and a verb (`GET /api/users/123`); the Users Service returns a representation as JSON (id, name fields, email). The verb carries the intent and the URL identifies the resource, so intermediaries such as caches can reason about the call without reading the body. It also shows over-fetching: the client gets every field even if it needs only the email.

**GraphQL** (Facebook, 2015): single endpoint, client-specified fields, strongly typed schema; queries, mutations, subscriptions. Costs: caching is harder than with REST (typically POST to one endpoint), server complexity, and query cost control (depth limits, cost analysis, rate limiting) to avoid denial of service.

![GraphQL server aggregating Users, Profile and Posts services for one client query](assets/graphql-gateway-over-services.jpeg)

The client sends one query for user, profile and posts; the GraphQL server fans out to three backing services and returns a single shaped response.

> **Note (source conflict):** the source says GraphQL "solves REST's n+1 query problem". It removes client round trips, but a naive resolver implementation reintroduces N+1 queries on the server side; batching tools (the DataLoader pattern) are needed. The source also says subscriptions avoid WebSockets; in practice subscriptions are commonly transported over WebSockets (or SSE). [added background]

**gRPC:** the source has an empty "gRPC" heading. [added background] gRPC uses HTTP/2 with Protocol Buffers, supports unary and streaming calls, and fits low-latency internal service-to-service calls; browser support needs a proxy layer (gRPC-Web).

Source guidance: REST for simple, cache-friendly, third-party-facing APIs; GraphQL for multi-client, deeply nested data with flexible queries; hybrid is fine (GraphQL for client-facing, REST/gRPC for internal and admin).

### Real-time options

| Option | Direction | Notes |
|---|---|---|
| Short polling | client asks repeatedly | simple, wasteful, delayed |
| Long polling | server holds request until data or timeout | fewer requests, still a new request per message |
| Server-Sent Events | server to client over HTTP | simple one-way push (feeds, notifications) |
| WebSocket (RFC 6455) | full duplex over one TCP connection | needs proxy support, reconnect and heartbeat logic |
| MQTT | pub-sub, lightweight | IoT |

![Short polling sequence](assets/short-polling.jpeg)

![Long polling sequence](assets/long-polling.jpeg)

![WebSocket lifecycle: handshake, connection open, bidirectional messages](assets/websocket-lifecycle.jpeg)

WebSocket starts as an HTTP GET with `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Key` and `Sec-WebSocket-Version: 13`. The server answers `101 Switching Protocols` with `Sec-WebSocket-Accept`; after that both sides exchange small frames until a close frame.

![Websockets sequence: handshake opens the connection, then bidirectional messages over a persistent connection](assets/websocket-handshake-and-messages.jpeg)

**Figure: WebSocket handshake and messages.** A second view of the same lifecycle: one request/response handshake (the HTTP Upgrade), after which the connection stays open and either side sends messages at any time. The handshake is a normal HTTP exchange, so it passes through HTTP infrastructure and can be authenticated with the usual cookies or headers; every later message is a WebSocket frame, not an HTTP request.

![WebSocket upgrade request](assets/websocket-upgrade-request.png)

![WebSocket 101 Switching Protocols response](assets/websocket-101-response.png)

WebSocket security items from the source: use `wss://`, authenticate, validate input, watch for cross-site WebSocket hijacking (validate the `Origin` header) and DDoS. Scaling needs sticky routing or a shared backplane for fan-out. [added background]

### Messaging: broker, queue, pub-sub
- **Message broker:** middleware that receives, stores, routes and acknowledges messages (RabbitMQ, Kafka, ActiveMQ). It is infrastructure; queue and pub-sub are patterns it implements.
- **Queue:** each message goes to exactly one consumer; competing consumers share load; ack, retry and dead-letter handling.
- **Pub-sub:** a message is delivered to every subscriber of a topic; publishers do not know subscribers; natural fan-out.

![Message broker between producers and consumers](assets/message-broker-overview.jpeg)

![Queue with one consumer; message removed after consumption](assets/queue-single-consumer.jpeg)

![Queue with competing consumers A, B, C each receiving different messages](assets/queue-competing-consumers.jpeg)

![Pub-sub topic with three subscribers](assets/pubsub-topic-fanout.jpeg)

![order.completed topic fanning out to Ship, Bill and Email](assets/pubsub-order-completed-example.jpeg)

The last diagram is the canonical fan-out: `Order Service` publishes to topic `order.completed`; Ship, Bill and Email each receive a copy.

> **Note (source conflict):** the source maps queues to SQS/RabbitMQ and pub-sub to SNS/Redis Pub/Sub, which is fine, but Kafka does not fit either box cleanly: it is a replicated log where a consumer *group* shares a topic's partitions (queue-like within a group) and different groups each get every message (pub-sub-like across groups). Redis Pub/Sub is fire-and-forget with no persistence. Delivery guarantees are at-most-once, at-least-once or (in limited configurations) effectively-once; assume at-least-once and make consumers idempotent. [added background]

## How it works
Choosing synchronous versus asynchronous:

```mermaid
flowchart TD
  A[Caller needs the answer now?] -->|yes| B[Sync request/response: REST or gRPC]
  A -->|no| C[Async via broker]
  C --> D{One worker or many recipients?}
  D -->|one worker| E[Queue]
  D -->|many| F[Pub-sub topic]
  B --> G[Add timeout, retry, circuit breaker]
```

## Example
Order completed: the Order Service writes the order and publishes `order.completed` (pub-sub). Shipping, Billing and Email subscribe independently, so adding an Analytics subscriber needs no change to Order Service. The mobile app reads order status through a GraphQL gateway; internal services call each other with gRPC or REST.

## Pitfalls and misconceptions
- "HTTP/2 fixes head-of-line blocking" is true only at HTTP level; TCP loss still stalls all streams.
- Assuming HTTP/3 is always faster; the gain is largest on lossy, mobile, high-latency paths.
- GraphQL as a security boundary: needs depth, cost and field-level authorization checks.
- WebSocket without reconnection and heartbeat logic, or behind proxies that drop idle connections.
- Treating "exactly-once" delivery as free; use idempotent consumers.
- Using pub-sub where one worker must process each job (use a queue), or a queue where several services each need the event.

## Interview questions
1. **How does HTTP/2 improve on HTTP/1.1, and what does HTTP/3 improve on HTTP/2?** HTTP/2 multiplexes frames from many streams on one connection and compresses headers; HTTP/3 moves to QUIC so packet loss only affects one stream and the handshake is faster.
2. **When REST, when GraphQL?** REST for simple, cacheable, public APIs; GraphQL for multiple clients with varied, nested data needs; protect GraphQL with query depth and cost limits.
3. **WebSocket vs SSE vs long polling?** WebSocket is bidirectional; SSE is simple server-to-client over HTTP; long polling is the fallback when neither is available.
4. **Queue vs pub-sub?** Queue delivers each message to one consumer; pub-sub delivers to all subscribers of a topic.
5. **What is a message broker?** The infrastructure that receives, stores, routes and acknowledges messages between producers and consumers.

## Recap
- HTTP/1.1 persistent but HOL-blocked; HTTP/2 multiplexed over TCP; HTTP/3 uses QUIC over UDP.
- REST is resource-oriented and cacheable; GraphQL is client-shaped and needs cost controls; gRPC suits internal low-latency calls.
- WebSocket gives duplex real-time; polling and SSE are simpler alternatives.
- A broker is infrastructure; queue and pub-sub are patterns.
- Assume at-least-once delivery and design idempotent consumers.

## Sources
- `Distributed Architecture.docx` (sections "HTTP1/HTTP2/HTTP3", "API Framework", "Websocket", "GRPC" (empty heading), "Messaging and Communication"; images image1-image13, image15-image25 reviewed; image14 decorative, skipped)
- Skipped: image14 (decorative arrow) only. Embedded after review: image1 (HTTP/1 TCP+TLS 1.2 handshake), image3, image4, image6, image12, image20 (WebSocket lifecycle, second view); the other images were embedded earlier (see review files).
- Corrections and gRPC paragraph `[added background]`.
