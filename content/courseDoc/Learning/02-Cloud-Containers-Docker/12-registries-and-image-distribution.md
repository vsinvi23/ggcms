# Registries and image distribution

## Why it matters
Images only help if they can be shared. A registry is the server that stores and serves them. Knowing the naming scheme, public versus private registries, and how to run your own explains `docker pull` and `docker push` behaviour and the difference between Docker Hub, a "registry", and cloud services like ECR.

## Core ideas
- **Registry**: a service that stores Docker images.
- **Repository**: a named collection of related images (versions distinguished by tags).
- **Image name format** (from the note): `<registry>/<user-account>/<image-repository>`, e.g. `docker.io/nginx/nginx`. When the registry is omitted, Docker Hub (`docker.io`) is assumed.
- **Public registry**: such as `docker.io` (Docker Hub) or Google's; pulls need no login.
- **Private registry**: requires login before access.
- **Self-hosted registry**: the registry itself runs as a container (image `registry`).
- **Tag**: label for an image version, e.g. `nginx:1.27`.

## How it works
Pulling `nginx` resolves to `docker.io/library/nginx:latest` (official images live under `library`) [added background].

**Deploy a private registry** (slide):

![Commands to deploy and use a private registry](assets/private-registry-commands.png)

The slide lists:
1. `docker run -d -p 5000:5000 --name registry registry:2` starts the registry on port 5000.
2. `docker image tag my-image localhost:5000/my-image` retags the image with the registry address.
3. `docker push localhost:5000/my-image` uploads it.
4. `docker pull localhost:5000/my-image` downloads it on the same host.
5. `docker pull <host-ip>:5000/my-image` pulls it from another machine, using the host's IP address (the note shows a private address, kept out here).

```mermaid
flowchart LR
    B[docker build] --> T[docker tag]
    T --> P[docker push]
    P --> R[(Registry)]
    R --> L[docker pull]
    L --> RUN[docker run]
```

**Docker Hub vs registry vs ECR vs ECS** (open questions in the AWS note, answered with [added background]):
- *Registry* is the generic concept (and the open-source `registry` server). *Docker Hub* is one hosted public registry.
- *Amazon ECR* (Elastic Container Registry) is AWS's managed private registry, integrated with IAM.
- *Amazon ECS* (Elastic Container Service) is AWS's container orchestrator that **runs** containers; ECR only stores images. See [14-aws-serverless-containers-and-storage.md](14-aws-serverless-containers-and-storage.md).

## Example
```bash
# local registry on port 5000
docker run -d -p 5000:5000 --restart=always --name registry registry:2

docker pull alpine:3.20
docker tag alpine:3.20 localhost:5000/team/alpine:3.20
docker push localhost:5000/team/alpine:3.20
curl http://localhost:5000/v2/_catalog        # {"repositories":["team/alpine"]}

docker rmi localhost:5000/team/alpine:3.20
docker pull localhost:5000/team/alpine:3.20   # fetched from the local registry

# private registry with login (credentials not shown)
docker login registry.example.com
```

## Pitfalls and misconceptions
- `docker pull`/`push` to a non-localhost registry over plain HTTP is refused unless the registry is TLS-secured or listed as an insecure registry. Use TLS and authentication in anything shared [added background].
- The plain `registry:2` container has no authentication by default; do not expose it to the network as is.
- `latest` is just a tag, not "newest"; pin versions or digests.
- Pushing needs the image tagged with the registry host first.
- Do not bake credentials into images; they can be pulled by anyone with registry access.

## Interview questions
1. **What is the format of a full image name?** registry/account-or-namespace/repository:tag.
2. **How do you run a private registry?** Run the `registry` image and tag/push images to `host:5000/name`.
3. **Public vs private registry?** Private requires authentication.
4. **ECR vs ECS?** ECR stores images; ECS runs containers.
5. **Why use digests?** They identify immutable content, unlike mutable tags.

## Recap
- Registry stores images; names include registry, account, repository, tag.
- Default registry is Docker Hub.
- Tag, push, pull to move images.
- A registry can run as a container.
- Secure registries with TLS and auth.

## Sources
- LearnRevisit p.047 "Docker" (registry naming and private registry slide p047_img01).
- LearnRevisit p.046 "AWS -IAM /EC2" (question lines "Docker hub and registry diff?", "ECR and ECS diff?").
- LearnRevisit p.034 "Container" (links on Docker images and registry, reference only).
