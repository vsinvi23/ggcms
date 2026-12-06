# Cloud-native PKI: SPIFFE/SPIRE, service mesh and cert-manager

## Why it matters
Classic PKI assumes a human or a long-lived record vouches for the subject before a certificate is signed. A Kubernetes pod may live for 30 seconds, is created by a scheduler, and has a random name. Identity has to be issued automatically, in milliseconds, thousands of times a day. The mechanism that replaces the human RA is **attestation**: machine-verifiable evidence checked against the orchestrator's own ground truth.

## Core ideas
- **SPIFFE** (Secure Production Identity Framework For Everyone) is a specification: ID format, document types, and the Workload API contract. **SPIRE** is the reference implementation that attests and issues. Spec vs product, like X.509 vs a CA.
- **SPIFFE ID.** `spiffe://<trust-domain>/<workload-path>`, for example `spiffe://prod.acmecorp.internal/ns/payments/sa/payments-service`. The trust domain is a security boundary (one root of trust, one policy owner), not a DNS decision. The path is implementation-defined; the Kubernetes convention encodes namespace and ServiceAccount. It is not a pod name or IP.
- **SVID** (SPIFFE Verifiable Identity Document):
  - **X.509-SVID:** an ordinary X.509 certificate with the SPIFFE ID in a URI SAN. Used for mTLS (proof of possession). Short-lived; SPIRE's default TTL is one hour.
  - **JWT-SVID:** a JWT whose `sub` is the SPIFFE ID, with an audience. A bearer token for paths where a live TLS connection is impossible (gateways, queues). Prefer X.509-SVID.
- **Workload API.** A local (Unix socket) API through which a workload fetches and receives rotated SVIDs and trust bundles. No CSR, and no private key written to disk by default.
- **Node attestation then workload attestation.** Two stages: prove the node/agent is legitimate, then prove which workload is asking.
- **Registration entry.** Maps selectors (namespace, ServiceAccount, and so on) to a SPIFFE ID.
- **Sidecar proxy / service mesh.** Infrastructure that terminates and originates mTLS on behalf of apps (Istio with Envoy, Consul, Linkerd).
- **cert-manager.** A Kubernetes controller that reconciles `Certificate` resources into Kubernetes Secrets using an `Issuer` or `ClusterIssuer` backend.

## How it works
**Two-stage attestation.**

```mermaid
sequenceDiagram
    participant N as Node
    participant A as SPIRE Agent
    participant S as SPIRE Server
    participant W as Workload pod
    N->>A: Agent starts
    A->>S: Node attestation evidence (cloud instance identity, TPM, or PSAT)
    S->>S: Validate against attestor policy
    S-->>A: Agent SVID
    W->>A: Fetch SVID over Workload API
    A->>A: Inspect pid, cgroup, container ID, namespace and ServiceAccount
    A->>S: Workload evidence and request
    S->>S: Match registration entry selectors
    S-->>A: X.509-SVID or JWT-SVID
    A-->>W: SVID delivered, re-delivered before each expiry
```

Both stages are needed. Workload attestation alone trusts a node that might be rogue. Node attestation alone cannot tell which of many workloads on the node is asking. Together they form a chain of custody: server root, agent (node-attested), workload (attested from evidence it cannot forge from inside its container).

**Service mesh enforcement.** The sidecar originates and terminates mTLS; the app speaks plaintext to localhost. Certificates are pushed to the proxy via Envoy SDS, so rotation needs no restart.

| Mesh | Issuer | Enforcement point | Notes |
|---|---|---|---|
| Istio | `istiod` built-in CA, or an external CA (Vault, cert-manager `istio-csr`, SPIRE) | Envoy sidecar, or per-node proxy in ambient mode | SPIFFE-shaped SAN URIs |
| Consul | Built-in CA or Vault backend | Envoy sidecar | Short TTLs, SPIFFE-compatible |
| Linkerd | `linkerd-identity` | Rust micro-proxy sidecar | mTLS on by default for meshed traffic |
| Envoy alone | None; consumes certs via xDS/SDS | Data plane | Mechanism, not policy |

Sidecars cost CPU and memory per pod, so some designs enforce at node level (Istio ambient, some eBPF-based meshes). Trade-off: lower overhead and simpler injection, but a compromised node-level proxy affects every workload on the node.

> **Note (source conflict):** the source says Linkerd issues certificates valid "as low as minutes". As I know the Linkerd docs, workload proxy certificates default to a 24-hour lifetime [added background; verify against your version]. SPIRE's one-hour default is per source and consistent with SPIRE documentation.

**cert-manager vs SPIFFE/SPIRE.**

| Dimension | cert-manager | SPIFFE/SPIRE |
|---|---|---|
| Automates | Request, issue, renew (lifecycle); output to a Kubernetes Secret | Attested workload identity; delivered live over Workload API |
| Identity | Declared in the `Certificate` spec | Attested at runtime |
| Delivery | Secret mounted as files; pod must reload | Pushed in memory over local socket |
| Backends | ACME, internal CA, Vault, Venafi, and others | SPIRE Server per trust domain (can use an upstream CA) |
| Best fit | Ingress and gateway certificates, non-workload endpoints | Service-to-service mTLS identity at high churn |

Most mature platforms use both: cert-manager for ingress and general certificates (and to drive Istio via `istio-csr`), SPIRE for workload identity and federation.

**Cloud-native identity properties.**
1. **Ephemeral by default.** Credentials expire before a leak is meaningfully exploitable; security shifts from only preventing leakage to bounding its window.
2. **mTLS everywhere.** No trusted internal network. Every hop is authenticated and encrypted.
3. **Identity propagation.** mTLS gives you the direct caller; propagating the original end-user needs an explicit mechanism, such as a signed token forwarded alongside.
4. **Federation.** Trust domains exchange bundles deliberately and narrowly. SPIRE bundle federation: server A fetches and trusts B's bundle and vice versa, authenticated out of band, with authorization policy scoping which SPIFFE IDs are accepted.

> **Note (source conflict):** the source compares federation to the "Bridge CA pattern from Chapter 5/16 (Part 5, Hybrid PKI)". The correct references are Chapters 3 and 7 (bridge CA in [07-hybrid-pki.md](07-hybrid-pki.md)), and the analogy is loose: SPIFFE federation exchanges trust bundles between trust domains rather than issuing cross-certificates.

**Enterprise design: 10,000 pods, 5 clusters, per-team boundaries (the book's reference answer, condensed).**
1. Decide the trust domain boundary on ownership and blast radius, not on cluster topology.
2. Run SPIRE Server HA (3 or more replicas, shared datastore) per trust domain; SPIRE Agent as a DaemonSet, so agent count scales with nodes, not pods.
3. Node attestation by cloud identity documents or PSAT where possible; TPM or join tokens on-prem; mixed attestors per cluster.
4. Workload attestation by namespace plus ServiceAccount. Registration entries scope who can obtain which ID, and mesh authorization policy (for example Istio `AuthorizationPolicy`) enforces who may call whom. Two independent layers.
5. Rotation must be push-based and not require restarts. At hourly TTL, 10,000 pods means on the order of 10,000 rotations per hour, plus autoscaling bursts.
6. Cross-domain calls use explicit federation; when many domains need pairwise federation, introduce a broker or hub rather than a full mesh.

## Example
Fetch an auto-rotated X.509-SVID in Go with `go-spiffe` and use it for mTLS. The client authorizes the server by SPIFFE ID, not by IP:

```go
source, err := workloadapi.NewX509Source(ctx,
    workloadapi.WithClientOptions(workloadapi.WithAddr("unix:///spiffe-workload-api.sock")))
if err != nil { log.Fatal(err) }
defer source.Close()

serverID := spiffeid.RequireFromString("spiffe://prod.acmecorp.internal/ns/payments/sa/payments-service")
tlsConfig := tlsconfig.MTLSClientConfig(source, source, tlsconfig.AuthorizeID(serverID))
client := &http.Client{Transport: &http.Transport{TLSClientConfig: tlsConfig}}
```

A cert-manager `Certificate` using a Vault-backed `ClusterIssuer`:

```yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: payments-tls
  namespace: payments
spec:
  secretName: payments-tls
  duration: 24h
  renewBefore: 8h
  dnsNames: ["payments.payments.svc.cluster.local"]
  issuerRef:
    name: vault-pki
    kind: ClusterIssuer
```

## Pitfalls and misconceptions
- Saying SPIFFE and SPIRE are the same thing.
- Equating a SPIFFE ID with the pod name or IP. The stable authorization-relevant unit is the ServiceAccount (role).
- Running node attestation only, or workload attestation only.
- One trust domain per cluster by reflex. Choose by ownership and blast radius.
- Over-broad registration entries (a wildcard on a namespace) issue the same powerful ID to too many workloads.
- Believing short TTL equals no blast radius. During the TTL an attacker with the key still passes mTLS and mesh authorization. Add anomaly detection and protect the workload itself.
- Treating JWT-SVID as equivalent to X.509-SVID. It is a bearer token.
- cert-manager Secrets holding private keys are a theft target; restrict RBAC.
- Claiming "cert-manager replaces SPIRE" or the reverse.
- Federation bundle exchange is a poisoning target; authenticate and scope it.

## Interview questions
1. **SPIFFE vs SPIRE?** SPIFFE is the spec (ID, SVIDs, Workload API); SPIRE is the implementation that attests and issues.
2. **SPIFFE ID structure and mapping to Kubernetes?** `spiffe://trust-domain/path`; on Kubernetes typically `/ns/<namespace>/sa/<serviceaccount>`. It names a role that survives pod restarts, not a pod.
3. **Node vs workload attestation?** Node: is this agent on a legitimate machine (cloud IID, TPM, PSAT)? Workload: which process on that node is asking (pid, cgroup, container, pod metadata)? Together they form a chain of custody.
4. **cert-manager or SPIRE?** cert-manager for Secret-based certificates, ingress, ACME and Vault integration; SPIRE for attested, in-memory workload identity and federation. Often both.
5. **Why enforce mTLS in a sidecar?** It moves TLS correctness, rotation and policy out of every application team's code into centrally owned infrastructure, and the app needs no changes.
6. **Design identity for 10,000 pods across 5 clusters.** See the six-step design above: trust domain by ownership, HA SPIRE, per-team registration entries plus mesh authorization, push-based rotation, explicit federation.
7. **SVID private key stolen from memory. Blast radius?** Bounded by remaining TTL and policy, not zero. Mitigate with short TTLs, anomaly detection on call patterns, keys kept in memory by the Workload API, and hardening the workload.
8. **Acquired company with its own Istio mesh and SPIRE trust domain; one month to connect.** Federate bundles between the two trust domains with narrowly scoped authorization, rather than merging domains.

## Additional material (8.1.5, 8.2.5b, 8.2.6, 8.7, Q1-Q8 detail; read in gap pass)

### SPIRE architecture (8.1.5)
Inside one trust domain: the **SPIRE Server** is the root of trust (signing key, often HSM or Vault backed) and signs Agent SVIDs and workload SVIDs. A **SPIRE Agent** runs on every node (DaemonSet on Kubernetes). Step 1, node attestation (cloud instance identity document, TPM, or Kubernetes PSAT) gives the agent its Agent SVID. Step 2, workload attestation: the agent inspects the calling process (PID, cgroup, container ID, Kubernetes namespace and ServiceAccount from the kubelet) and obtains an X.509 or JWT SVID for the matching registration entry. The workload retrieves it over the **Workload API** (local Unix socket), never creates a CSR, never writes the key to disk, and receives replacements pushed before expiry, so rotation is invisible to the application rather than a cron job that can fail silently.

> **Note (source conflict, clarification):** the source's ASCII diagram labels the Agent as the component that "mints" the SVID. The Server's CA signs workload SVIDs; the Agent performs the local attestation, requests issuance for the matched entry, and caches and serves the result. The source's Mermaid version (Agent to Server, "mints SVID") is the more accurate one [added background].

### Sidecar injection and the mTLS data path (8.2.5b, 8.2.6)
```mermaid
sequenceDiagram
    participant U as kubectl apply
    participant API as API server
    participant WH as Mesh mutating webhook
    U->>API: Pod (app container only)
    API->>WH: Mutating admission request
    WH-->>API: Pod + sidecar proxy + init container
    API->>API: Schedule mutated Pod
    Note over API: Sidecar fetches its SVID; iptables redirects app traffic through it
```
- Injection is a Kubernetes **mutating admission webhook** (istiod, linkerd injector) at pod creation. The pod runs the unchanged app container, the added proxy container, and an init container that sets iptables rules so traffic is redirected transparently (a CNI plugin can do this instead, avoiding the privileged init container [added background]).
- Data path: app speaks plaintext over loopback to its own sidecar; the sidecars do mTLS across the network presenting SVIDs (`spiffe://.../sa/frontend`); the receiving sidecar validates the peer against the trust bundle and **authorization policy**, then forwards plaintext to its app. Certificates reach the sidecars from the control plane (istiod, linkerd-identity, Consul CA), via SDS in Istio.
- Two points: the app never touches TLS (removing a class of "team implemented TLS wrong" bugs), and policy is identity-based (SPIFFE ID or SAN), not IP-based, because pod IPs churn. Authentication is necessary, not sufficient: "payments accepts only `frontend`" is a policy decision.
- A gRPC client can bypass the sidecar and use the Workload API directly (go-spiffe v2):

```go
source, _ := workloadapi.NewX509Source(ctx)
defer source.Close()
peerID := spiffeid.RequireFromString("spiffe://prod.acmecorp.internal/ns/payments/sa/payments-service")
creds := grpccredentials.MTLSClientCredentials(source, source, tlsconfig.AuthorizeID(peerID))
conn, err := grpc.Dial("payments-service:8443", grpc.WithTransportCredentials(creds))
```

> **Note (source conflict, clarification):** the source diagram shows the app calling `localhost:15001`. In Istio the app does not call that address; it connects to the real destination and the iptables rules redirect the connection to the Envoy outbound listener (15001), transparently [added background]. Node-level modes (Istio ambient, some Cilium eBPF meshes) trade per-pod overhead for a larger blast radius per compromised node proxy; name the trade-off rather than picking a side.

### Hands-on: SPIRE on a local kind cluster (8.7)
The source gives steps and one illustrative output block; it is not a tested transcript, and several settings are incomplete or dated. Nothing below was executed by this review.
1. `kind create cluster --name spire-lab`; `kubectl create namespace spire`.
2. SPIRE Server as StatefulSet plus ConfigMap. Source says to start from the official quickstart manifests. Key fields: `trust_domain = "example.org"`, `ca_ttl = "24h"`, `default_svid_ttl = "1h"`.
3. SPIRE Agent as DaemonSet with the `k8s_psat` node attestor (`cluster = "spire-lab"`) and the `k8s` workload attestor. Check with `spire-server agent list` (each node's Agent SVID proves node attestation).
4. Create a registration entry: `spire-server entry create -spiffeID spiffe://example.org/ns/default/sa/default -parentID <agent id> -selector k8s:ns:default -selector k8s:sa:default`. This defines which identity a workload gets.
5. Deploy a test pod that mounts the Workload API socket (hostPath volume, read-only).
6. In the pod, `spire-agent api fetch x509 -socketPath <socket>`; the output lists SPIFFE ID, SVID valid after and until (one hour apart for a 1h TTL) and CA validity. The dates in the source output are placeholders.
7. Write the SVID out and check `openssl x509 -noout -text`: SAN contains `URI:spiffe://example.org/ns/default/sa/default` (SAN URI, not CN).
8. Lower `default_svid_ttl` to a few minutes and fetch again: a new validity window appears without a pod restart.

> **Note (source conflict, lab gaps):** (a) the agent config uses `kubelet_read_only_port = 10255`; the kubelet read-only port is disabled by default on current Kubernetes and in kind, so use the secure kubelet port (and for a kind lab, `skip_kubelet_verification`) as the SPIRE quickstart does. (b) The server and agent snippets omit required pieces (server-side `NodeAttestor "k8s_psat"` with the cluster and service-account allow list, `KeyManager` and `DataStore` plugins, agent socket path and trust bundle bootstrap); use the official manifests rather than hand-copying. (c) `-write /tmp/svid` makes `spire-agent` write files into a directory named `/tmp/svid`, so the certificate is at `/tmp/svid/svid.0.pem`, not `/tmp/svid.0.pem` [added background, verify with `spire-agent api fetch x509 -h`]. (d) The test image name in the source (`ghcr.io/spiffe/spire-examples/spire-agent:latest`) was not verified; use the published SPIRE agent image or a client image you trust. (e) A workload registration entry for the `default` ServiceAccount in the `default` namespace is a lab shortcut; production entries should be per-service.

### Extra detail from the Q&A (8.6)
- **Identity for 10,000 pods across 5 clusters with per-team boundaries (Q6).** Trust domain follows ownership of the root of trust, not the cluster: one platform team running 5 clusters as a fleet usually means one trust domain; independent security owners get separate domains even on shared clusters. SPIRE Server is HA with a shared datastore; agents track nodes, not pods, which keeps scale tractable. Autoscaled nodes attest automatically through cloud instance identity. Two independent control layers: registration entries scope which SPIFFE IDs each team can receive, and mesh authorization scopes who may call whom. Cross-domain calls use explicit bundle federation, with a federation broker if pairwise federation grows (the same O(N^2) argument that motivates PKI).
- **Stolen SVID key (Q7).** Window equals remaining TTL (an hour versus a year for a classic certificate). Not zero: mesh authorization still accepts the identity. Add per-role call-pattern anomaly detection and protect the attestation and Workload API path (key in memory only).
- **Acquired company's mesh in one month (Q8).** Do not merge trust domains. Name the few services that must talk, federate SPIFFE bundles between the two SPIRE servers, and scope authorization to those SPIFFE IDs. Defer deeper convergence.
- **Why role not pod (Q2).** The ServiceAccount is a durable role that survives restarts; the SPIRE Kubernetes attestor reads it from the kubelet and not from the workload's own claim.

### More interview questions
1. **Why do both attestation stages matter?** Without node attestation a rogue node can lie about everything running on it; without workload attestation a trusted node cannot tell which process is asking and would have to trust self-reported identity.
2. **How does rotation differ from classic PKI here?** Push-based through the Workload API or SDS, hourly or shorter, with no application restart and no Secret file to go stale.
3. **What is the cost of sidecar-per-pod, and what is the alternative?** CPU and memory per pod at scale; node-level proxies (ambient, eBPF) lower overhead but widen the blast radius of a compromised proxy.
4. **Why is the SPIFFE ID path a ServiceAccount and not a pod name?** Pod names and IPs churn and carry no durable authorization meaning; a ServiceAccount is a stable role shared by all replicas.

## Recap
- Attestation replaces the human RA for ephemeral workloads.
- SPIFFE is the spec; SPIRE is the implementation; X.509-SVID for mTLS, JWT-SVID as a fallback.
- Trust domain equals a security boundary; the SPIFFE path names a role, usually namespace and ServiceAccount.
- Two-stage attestation: node, then workload.
- Meshes enforce mTLS in sidecars or node proxies; rotation is push-based and invisible to apps.
- cert-manager and SPIRE solve different problems; mature platforms use both.
- Short TTL bounds, but does not remove, the damage of key theft.

Related: ACME and issuance protocols in [04-certificate-lifecycle.md](04-certificate-lifecycle.md); Vault and cloud CAs in [06-enterprise-pki-platforms.md](06-enterprise-pki-platforms.md). Zero Trust, mTLS brokerage and SPIFFE federation in depth are covered by the second half of this module.

## Sources
- `PKI/chapters/part06-cloud-native-pki/08-cloud-native-pki.md` sections 8.0 "The Reframe", 8.1.1-8.1.4 SPIFFE ID, SVIDs and attestation, 8.2 "Service Mesh Integration", 8.3 cert-manager, 8.4 "Core Cloud-Native Identity Properties", 8.5.1 enterprise design, 8.6 Q7, 8.8 threat table, Summary. Sections 8.1.5, 8.2.5, 8.2.5b-8.2.6, 8.7 kind lab and Q1-Q6, Q8 read in the gap pass (GAP-PKI-A).
