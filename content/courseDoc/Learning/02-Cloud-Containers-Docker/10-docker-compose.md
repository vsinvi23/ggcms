# Docker Compose

## Why it matters
Real applications run several containers (web, database, cache, worker). Starting them with separate `docker run` commands is error-prone. Compose describes the whole stack in one YAML file and starts it with a single command.

## Core ideas
- **Compose file** (`docker-compose.yml`): declares `services`, each with an image (or build instructions), ports, environment, networks, and dependencies.
- **Service**: one container definition (name, image, config); Compose may run several replicas of it.
- **`docker-compose up`** (or `docker compose up` with the v2 plugin): create networks and containers and start them.
- **`build:`**: tells Compose to build the image from a Dockerfile if no image exists.
- **Networks**: Compose creates a default network so services can reach each other by service name; you can declare extra networks, e.g. `front-end` and `back-end`.
- **Compose file versions** in the notes: version 1, 2, 3.

## How it works
Without Compose, the sample voting application needs five `docker run` commands: redis, a postgres database (9.4), the voting app on 5000, the result app on 5001, and a worker.

![docker run commands for the voting app](assets/voting-app-docker-run-commands.png)

The slide shows `docker run -d --name=redis redis`, `... --name=db postgres:9.4`, `... --name=vote -p 5000:80 voting-app`, `... --name=result -p 5001:80`, `... --name=worker worker` and a picture with voting-app, result-app, in-memory DB (redis), db (postgres) and worker.

The same stack as a Compose file:

![Compose basic example with services](assets/compose-basic-services.png)

The slide maps four `docker run` lines (web app, mongodb, redis:alpine, ansible) to a `services:` block with `web`, `database`, `messaging`, `orchestration` and the single command `docker-compose up`.

**Versions:**

![Compose file versions 1, 2 and 3](assets/compose-file-versions.png)

- Version 1: flat list of services; uses `links:` to connect (the vote service links to redis, which adds a hosts entry in the vote container). Links are not the preferred approach.
- Version 2: adds the top-level `version: 2` and `services:` keys, `depends_on` for start order, and automatic network creation so services reach each other by name.
- Version 3: like 2 with the same structure for Swarm deployments (`deploy` options) [added background].

**Front-end and back-end networks.** Services can be placed on separate networks: `vote` and `result` on `front-end` and `back-end`; `redis` and `db` on `back-end` only. Users reach the front end; databases stay private.

![Compose with front-end and back-end networks](assets/compose-front-end-back-end-networks.png)

```mermaid
flowchart LR
    U[User] --> V[vote] & R[result]
    V --> RE[(redis)]
    W[worker] --> RE
    W --> DB[(db)]
    R --> DB
```

## Example
```yaml
services:
  redis:
    image: redis:7-alpine
    networks: [back-end]
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD}        # from .env or shell; never hard-code
    volumes:
      - dbdata:/var/lib/postgresql/data
    networks: [back-end]
  vote:
    build: ./vote
    ports: ["5000:80"]
    depends_on: [redis]
    networks: [front-end, back-end]
  result:
    build: ./result
    ports: ["5001:80"]
    depends_on: [db]
    networks: [front-end, back-end]
  worker:
    build: ./worker
    depends_on: [redis, db]
    networks: [back-end]
networks:
  front-end:
  back-end:
volumes:
  dbdata:
```

```bash
docker compose up -d
docker compose ps
docker compose logs -f vote
docker compose down        # add -v to remove volumes
```

Inside `vote`, the host name `redis` resolves to the redis container.

## Pitfalls and misconceptions
- `depends_on` controls start order, not readiness. A database may still be starting; use health checks or retry logic [added background].
- `links:` is legacy. User-defined networks give name resolution.
- Environment values in the Compose file land in plain text in source control; use `.env` files or secrets.
- `docker compose down` removes containers and networks but keeps named volumes unless `-v`.
- The ports `5000:80` map host to container; the left side is the host.

> **Note (source conflict):** the notes describe three file "versions". In the current Compose Specification, the top-level `version:` key is obsolete and ignored; `docker compose` (v2, a CLI plugin) has replaced the standalone `docker-compose` binary [added background].

## Interview questions
1. **Why Compose?** One declarative file to define and start multi-container apps, with networks and volumes.
2. **`depends_on` guarantees?** Start order only, not readiness.
3. **How do services find each other?** By service name through the project's network DNS.
4. **How isolate the database from users?** Put it on a back-end network without published ports.
5. **Compose vs Swarm/Kubernetes?** Compose targets a single host; the others schedule across a cluster.

## Recap
- `services:` define containers; `docker compose up` runs them.
- Service names are DNS names.
- Separate front-end and back-end networks for isolation.
- `depends_on` is ordering, not health.
- Avoid `links` and hard-coded secrets.

## Sources
- LearnRevisit p.059 "Docker compose" (images p059_img03, img04, img05; img01, img02, img06 not viewed).
- LearnRevisit p.060 "Compose networking" (image p060_img01).
