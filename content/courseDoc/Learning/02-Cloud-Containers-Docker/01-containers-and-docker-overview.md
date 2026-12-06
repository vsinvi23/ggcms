# Containers and Docker overview

## Why it matters
Containers package an application with its dependencies so it runs the same on a laptop, CI, and production. Docker is the tool most teams use to build, ship and run them. Everything else in this module builds on a clear picture of the pieces: image, container, registry, daemon, client.

## Core ideas
- **Container**: an isolated process (or group of processes) on a shared host kernel, started from an image. It is a runnable instance of an image.
- **Image**: a read-only template with instructions for creating a container, built from layers and usually based on another image.
- **Dockerfile**: text file of build instructions for an image.
- **Registry**: where images are stored (public: Docker Hub; private: your own).
- **Docker daemon (`dockerd`)**: listens for API requests and manages images, containers, networks and volumes.
- **Docker client (`docker`)**: the CLI users type; it sends commands to the daemon.
- **Virtual machine vs container** (topic named in the notes): a VM virtualises hardware and runs its own guest OS kernel; a container shares the host kernel and isolates processes. Containers start faster and are lighter, but isolation is weaker than a VM's [added background].

## How it works
Docker uses a client-server architecture. The client and the daemon talk over a REST API, through UNIX sockets or a network interface. The daemon builds, runs and distributes containers.

![Docker architecture: client, daemon on the Docker host, registry](assets/docker-architecture-client-daemon-registry.png)

The diagram shows a "Docker client" sending commands to a "Docker daemon" inside a "Docker Host" that holds "Containers" and "Images" boxes; the daemon pulls images (Ubuntu and CentOS icons) from a "Registry", and an image is turned into a running container.

Image naming: `<registry>/<account>/<repository>`, for example `docker.io/nginx/nginx`. If no registry is given the default is Docker Hub. A public registry such as docker.io needs no login for pulls; a private registry requires login first.

Swarm services (from the architecture lesson): a **service** scales containers across multiple Docker daemons; Swarm lets you define a desired state and load-balances the service. Swarm needs Docker 1.12 or higher (per source). See [11-orchestration-swarm-and-kubernetes.md](11-orchestration-swarm-and-kubernetes.md).

## Example
Pull an image and run a container from it:

```bash
docker pull nginx:1.27          # client asks daemon; daemon fetches from registry
docker image ls                 # image is now local
docker run -d --name web -p 8080:80 nginx:1.27
docker container ls             # container running
curl http://localhost:8080      # nginx welcome page
docker stop web && docker rm web
```

Flow: client sends `run` to the daemon; the daemon finds the image locally (or pulls it), creates a container, attaches networking, and starts the process.

## Pitfalls and misconceptions
- A container is not a VM: it has no separate kernel. A Linux container cannot run a different OS kernel.
- "Docker" can mean the company, the CLI, the daemon, or the engine; be specific.
- Containers are ephemeral by default; data written to the container layer is lost when it is removed (see [06-image-layers-and-copy-on-write.md](06-image-layers-and-copy-on-write.md)).
- The daemon usually runs as root; access to the Docker socket is effectively root on the host [added background].
- Tags such as `latest` move; pin versions for reproducible builds.

## Interview questions
1. **Container vs VM?** Container shares the host kernel and isolates processes; VM includes a guest OS and virtualised hardware.
2. **Image vs container?** Image is the read-only template; container is a running (or stopped) instance with a writable layer.
3. **What does the Docker daemon do?** Builds, runs and distributes containers and manages images, networks and volumes through the API.
4. **Where do images come from?** A registry (Docker Hub, private) or local build from a Dockerfile.
5. **How do the client and daemon talk?** REST API over a UNIX socket or TCP.

## Recap
- Image = template; container = running instance.
- Client sends commands; daemon does the work.
- Registries store images; names include registry, account, repository.
- Containers share the host kernel.
- Services and Swarm scale across multiple daemons.

## Sources
- LearnRevisit p.034 "Container" (LinkedIn short links to introductory articles on containers, VM vs container, Docker, Docker Engine, Dockerfile, images, registry; reference only, the linked articles were not available).
- LearnRevisit p.047 "Docker" (registry naming).
- LearnRevisit p.062 "Digdown docker" (Docker Architecture lesson text and diagram; attached "Docker Architecture.txt" and "The Docker Engine.txt" were not available as files; only the pasted lesson text was used).
