# GAP-ARCH-IAM review

Agent key: GAP-ARCH-IAM. Date: 2026-11-04.

## Module 09 (Architecture and Design Patterns)

| Image | Viewed? | Decision | Doc | Reason |
|---|---|---|---|---|
| Distributed Architecture/image1.png | Yes | Embedded (http1-tcp-tls12-handshake.png) | 07 | TLS 1.2 handshake cost; links to 06-Cryptography-Engineering/06-tls-13-handshake-and-records.md, no duplication |
| image3.png | Yes | Embedded (http2-binary-framing-layer.png) | 07 | Binary framing, HEADERS/DATA split |
| image4.png | Yes | Embedded (http2-stream-headers-data-frames.png) | 07 | Frames per stream; note added that `:version` pseudo-header in figure is not real HTTP/2 |
| image6.png | Yes | Embedded (http2-server-push.png) | 07 | Kept with explicit deprecated/removed-in-browsers statement and "verify" |
| image8.png | Yes | Embedded (quic-independent-streams-over-udp.png) | 07 | Per-stream loss recovery, no TCP HOL blocking |
| image12.jpeg | Yes | Embedded (rest-request-response-example.jpeg) | 07 | REST verb/URL/representation, over-fetching |
| image14.png | Yes | Skipped | - | Decorative client/server double arrow |
| image20.jpeg | Yes | Embedded (websocket-handshake-and-messages.jpeg) | 07 | Simplified second view of lifecycle; explanation stresses handshake is HTTP, later messages are frames |
| "Clean Architecture" heading | n/a | Left as is | 05 | Already covered by image7 (clean-architecture-circles.jpeg) in doc 05; no further images exist in `Design Pattern\` or `Distributed Architecture\` |
| "gRPC" heading | n/a | Left as is | 07 | No gRPC image exists in either folder; the existing `[added background]` paragraph stays |

## Module 08 (Identity, OAuth, OIDC)

| Image | Viewed? | Decision | Doc | Reason |
|---|---|---|---|---|
| Oauth Security Model/image2.png | Yes | Embedded (oauth-secure-profile-sequence.png) | 09 | Clearer one-label-per-step ordering; note added: "Auth Code (PKCE + JARM)" and "Token Validation (Non-Repudiation)" labels are loose |
| image3.png | Yes | Embedded (oauth-token-request-client-secret-post.png) | 03 | Real request example; each parameter explained; note that it lacks `code_verifier` and that Basic/private_key_jwt is preferable |
| image4.png | Yes | Embedded (oauth-mtls-reverse-proxy-sequence.png) | 09 | mTLS behind TLS-terminating proxy; header-forwarding trust risk explained (RFC 8705, client_id still sent) |
| RefreshTOken_grant.png | Yes | Already embedded | 06 | Consistent with RFC 6749 |
| RefreshTOken_grant_s.png | Yes | Skipped (confirmed) | 06 | Differs in content (not just size): repeated step number "2, 2", authorize request without code_challenge but token request with code_verifier, `revoked_token` is not an RFC 6749 error (`invalid_grant`). Existing conflict note in 06 is accurate |
| OauthIntervie.png vs Oauth_Cheat.png | Hash only | Skipped duplicate | 12 | md5 identical (73e7f51c...), same size 2,038,812 B |

## Edited files
- `09-Architecture-and-Design-Patterns\07-distributed-systems-communication-protocols-and-messaging.md`
- `08-Identity-OAuth-OIDC\09-oauth-threat-model.md`
- `08-Identity-OAuth-OIDC\03-authorization-code-and-pkce.md`
- New assets: 7 in ARCH `assets\`, 3 in IAM `assets\`.
