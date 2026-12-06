# Docker networking model

## Why it matters
Container networking decides which containers can talk to each other, which ports the outside world can reach, and how names resolve. Most "my containers cannot connect" problems come down to which network they are on.

## Core ideas
- **Container Network Model (CNM)**: Docker's open, pluggable networking design. It defines three building blocks:
  - **Sandbox**: a container's isolated network stack (interfaces, routing table, DNS settings).
  - **Endpoint**: a virtual network interface joining a sandbox to a network.
  - **Network**: a group of endpoints that can communicate directly.
- **libnetwork**: the Go library that implements CNM.
- **Network drivers**: `bridge`, `host`, `overlay`, `macvlan`, `none`, plus third-party network plugins.
- **Network namespaces**: Docker creates a separate network namespace per container, and connects containers with virtual Ethernet (veth) pairs (per source).
- **Embedded DNS**: containers on a user-defined network resolve each other by name through Docker's DNS.

## How it works
![Container Network Model: sandboxes, endpoints, networks](assets/container-network-model.png)

The diagram shows a Docker host with Container A (one sandbox, one endpoint on Network A) and Container B (a sandbox with two endpoints, on Network A and Network B).

**Default networks** created on every host:

![Bridge, none and host default networks](assets/default-networks-bridge-none-host.png)

- **bridge** (the default when you run `docker run ubuntu`): a private virtual switch, `docker0`, with gateway 172.17.0.1; containers get addresses like 172.17.0.2, .3, .4, .5 and can reach each other by IP. Access from outside needs published ports.
- **none**: `--network=none`; no network except loopback; fully isolated.
- **host**: `--network=host`; the container shares the host's network stack. There is no port mapping, and two containers cannot both listen on the same port (the slide shows two web containers both on 5000, the second would conflict).

Inspecting a container shows its network settings: network name `bridge`, gateway 172.17.0.1, IP address 172.17.0.6, and a MAC address derived from the IP (02:42:ac:11:00:06).

![docker inspect network settings](assets/docker-inspect-network-settings.png)

Driver summary:

| Driver | Scope | Use |
|---|---|---|
| bridge | single host | default; isolate groups of containers |
| host | single host | maximum performance, no isolation |
| none | single host | no networking |
| overlay | multi-host (Swarm) | cross-host container networks [added background] |
| macvlan | single host | container gets its own MAC and LAN address [added background] |

### Figure: embedded DNS

![Embedded DNS: web and mysql containers resolved by a DNS server at 127.0.0.11](assets/docker-embedded-dns.png)

Two containers, `web` (172.17.0.2) and `mysql` (172.17.0.3), sit on the `docker0` bridge. Application code just calls `mysql.connect("mysql")`; the Docker host's built-in DNS server, shown at 127.0.0.11, keeps a host-to-IP table (web to 172.17.0.2, mysql to 172.17.0.3) and resolves the name. Take from it: connect by container name, not IP, since IPs change on restart. Note: Docker's embedded DNS is available on user-defined networks; on the default `bridge` network name resolution is not provided (use `--link` or a user-defined network). [added background]

### Figure: user-defined bridge networks

![A second bridge network 182.18.0.0/16 created with docker network create and listed with docker network ls](assets/user-defined-bridge-network.png)

The left diagram has two isolated bridges on one host: the default one on 172.17.0.x and a custom one on 182.18.0.x, each with its own web containers. The command shown is `docker network create --driver bridge --subnet 182.18.0.0/16 custom-isolated-network`. The `docker network ls` output beneath it lists columns NETWORK ID, NAME, DRIVER, SCOPE, with entries such as bridge, custom-isolated-network, host, ingress (overlay, swarm scope) and none (null). Take from it: create separate networks to isolate groups of containers; containers on different bridges cannot reach each other by default. (The slide's 182.18.0.0 is as shown; it is a public-range address, whereas private ranges such as 172.18.0.0/16 or 10.x are normally chosen.) [added background]

## Example
```bash
docker network create appnet
docker run -d --name api --network appnet nginx
docker run --rm --network appnet alpine ping -c 1 api     # name resolution works
docker run --rm --network none alpine ip addr             # only lo
```

On the default `bridge` network, `ping api` would fail by name, because automatic DNS is only provided on user-defined networks [added background].

Publish a port to the outside:

```bash
docker run -d --name web -p 8080:80 nginx    # host 8080 -> container 80
```

## Pitfalls and misconceptions
- Using IP addresses between containers is fragile; they change on restart. Use names on a user-defined network.
- `-p` publishes onto the host; it has no effect with `--network=host`.
- Publishing a port exposes it on all host interfaces unless you bind an address (`-p 127.0.0.1:8080:80`) [added background].
- Container IPs such as 172.17.0.x may conflict with corporate subnets; set a custom `--subnet`.
- The `--link` option is legacy; use networks.

> **Note (source conflict):** the source says "Docker has DNS that helps containers resolve names". This holds for user-defined networks only; the default bridge network does not provide name resolution between containers (it historically relied on `--link`).

## Interview questions
1. **What are the default Docker networks?** bridge, host, none.
2. **What are the three CNM building blocks?** Sandbox, endpoint, network.
3. **Bridge vs host?** Bridge isolates and uses NAT with published ports; host shares the host stack with no isolation.
4. **How do containers find each other by name?** A user-defined network with Docker's embedded DNS.
5. **What connects a container to the bridge?** A veth pair: one end in the container's namespace, one on the bridge.

## Recap
- CNM = sandbox, endpoint, network; libnetwork implements it.
- Drivers: bridge, host, overlay, macvlan, none.
- Default bridge: private IPs, publish ports to reach out.
- User-defined networks add DNS by name.
- Host mode removes isolation.

## Sources
- LearnRevisit p.058 "Docker network" (images p058_img01, img03; img02, img04 not viewed).
- LearnRevisit p.065 "Docker Network" (Networking Overview lesson text; attached "Networking Overview.txt" not available; images p065_img01 and img02).
- Related: [09-network-commands-and-custom-networks.md](09-network-commands-and-custom-networks.md).
