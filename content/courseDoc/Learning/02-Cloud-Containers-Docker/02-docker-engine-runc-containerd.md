# Docker Engine internals: dockerd, containerd and runc

## Why it matters
"Docker Engine" is not one program. Knowing the layers explains why containers survive a daemon restart, what Kubernetes talks to, and what actually creates the isolated process.

## Core ideas
- **Docker Engine** (per the notes): the host with Docker installed, made of three components: the **CLI**, the **REST API** and the **Docker daemon**.
- **containerd**: manages the container lifecycle (start, stop, pause, delete) and image management. Introduced as part of the 1.11 release (per source).
- **runc**: an implementation of the OCI container-runtime specification, a lightweight CLI wrapper for `libcontainer`, which creates containers.
- **OCI bundle**: the root filesystem plus a config that runc uses to start a container.
- **gRPC**: the API style the daemon uses to talk to containerd.

## How it works
![Docker Engine: CLI, REST API, Docker daemon](assets/docker-engine-components.png)

The image stacks three boxes inside "Docker Engine": Docker CLI, REST API, Docker Daemon, with arrows between them.

Creating a container with `docker container run -it --name <NAME> <IMAGE>:<TAG>` (from the lesson):

![Container creation flow](assets/container-creation-flow.png)

1. The CLI executes the command.
2. The Docker client builds the appropriate API payload.
3. It POSTs to the correct API endpoint.
4. The daemon receives the instructions.
5. The daemon calls `containerd` to start a new container, using gRPC.
6. `containerd` creates an OCI bundle from the Docker image.
7. `containerd` tells `runc` to create a container from that bundle.
8. `runc` interfaces with the OS kernel to obtain the constructs it needs (namespaces, cgroups) and starts the container process.

![runc and containerd responsibilities](assets/runc-and-containerd.png)

The slide "Refactoring of the Docker Engine (cont.)" lists runc as the OCI runtime-spec implementation that creates containers, and containerd as the lifecycle and image manager.

```mermaid
flowchart LR
    CLI[docker CLI] -->|REST| D[dockerd]
    D -->|gRPC| C[containerd]
    C --> R[runc]
    R --> K[Linux kernel: namespaces + cgroups]
```

[added background] After runc starts the container process it exits; a per-container shim (containerd-shim) stays as the parent, which is why containers can keep running while `dockerd` restarts if live-restore is enabled.

### Figure: remote Docker engine with `-H`

![Docker CLI on a laptop talking to a remote Docker Engine REST API](assets/docker-cli-remote-engine-h-flag.png)

The CLI is only a client of the engine's REST API, so it can run on a laptop while the daemon runs elsewhere. The slide shows `docker -H=remote-docker-engine:2375` and `docker -H=10.123.2.1:2375 run nginx`, where `-H` points the CLI at the remote engine's host and port. Take from it: the CLI/daemon split is real. Port 2375 is the conventional unencrypted Docker API port; exposing it without TLS gives anyone remote control of the host, so use TLS (2376) or SSH in practice. [added background]

## Example
Observe the layers on a Linux Docker host:

```bash
docker version          # shows Client and Server (Engine) sections, plus containerd and runc versions
docker info | grep -i runtime   # default runtime is runc
ps -ef | grep -E 'dockerd|containerd'
```

Calling the API directly over the UNIX socket shows the REST layer:

```bash
curl --unix-socket /var/run/docker.sock http://localhost/version
```

## Pitfalls and misconceptions
- The CLI is just a client; stopping `dockerd` does not remove the CLI.
- Docker is not the only runtime. Kubernetes can use containerd or CRI-O directly [added background].
- OCI standardises image and runtime formats; `runc` is the reference runtime, not the only one.
- Exposing `/var/run/docker.sock` to a container gives it control of the host.
- Version claims in the slide (for example 1.11) are about Docker history; check current docs for today's component layout.

## Interview questions
1. **What are the three components of the Docker Engine?** CLI, REST API, daemon.
2. **What does `runc` do?** Creates and starts containers per the OCI runtime spec using kernel features.
3. **What does `containerd` do?** Manages container lifecycle and images; the daemon calls it over gRPC.
4. **Why split the engine into components?** Standardisation (OCI) and modularity: other tools can reuse containerd and runc.
5. **How does the CLI reach the daemon?** REST over a UNIX socket by default, or TCP.

## Recap
- Engine = CLI + REST API + daemon.
- dockerd delegates to containerd, which delegates to runc.
- runc uses kernel namespaces and cgroups to build the container.
- OCI specs make runtimes interchangeable.
- The docker socket is a high-privilege interface.

## Sources
- LearnRevisit p.048 "Docker Engine" (engine components image p048_img03).
- LearnRevisit p.062 "Digdown docker" (runc and containerd slide, container creation flow; the referenced "The Docker Engine.txt" attachment was not available).
- LearnRevisit p.063 "Creating container" (images p063_img02 and img03 not viewed).
- Related: [03-linux-isolation-namespaces-cgroups-security.md](03-linux-isolation-namespaces-cgroups-security.md).
