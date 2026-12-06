# Volumes and bind mounts

## Why it matters
Containers are ephemeral. Databases, uploads and logs need storage that outlives the container. Docker offers two main mechanisms, volumes and bind mounts, and picking the wrong one causes data loss or host-coupling.

## Core ideas
- **Volume (volume mount)**: storage managed by Docker, kept under `/var/lib/docker/volumes/<name>` on the host. Created with `docker volume create`.
- **Bind mount**: maps an arbitrary host path (given as a complete path) into the container.
- **Storage driver**: manages the layered image/container filesystem. A volume bypasses it, which is better for write-heavy data.
- **`-v` flag** (older, compact) versus **`--mount`** (newer, explicit key=value). The notes recommend `--mount`.

## How it works
![Volumes: data_volume and bind mount of /data/mysql into a mysql container](assets/volumes-and-bind-mounts.png)

The slide shows `docker volume create data_volume`, a host directory tree `/var/lib/docker/volumes/data_volume`, and two mysql containers. The left one mounts `data_volume` at `/var/lib/mysql` (volume mount); the right one mounts host path `/data/mysql` at `/var/lib/mysql` (bind mount). Commands shown:

```bash
docker run -v data_volume:/var/lib/mysql mysql          # named volume
docker run -v data_volume2:/var/lib/mysql mysql         # created automatically if absent
docker run -v /data/mysql:/var/lib/mysql mysql          # bind mount (absolute host path)
docker run --mount type=bind,source=/data/mysql,target=/var/lib/mysql mysql
```

Docker decides by the first part of `-v`: a name means a volume; an absolute path means a bind mount [added background].

The container's mount point, `/var/lib/mysql`, is where MySQL stores its data. Anything written there lands in the volume or host directory instead of the container layer, so it survives `docker rm`.

Storage drivers implement the layered architecture and mounting; options listed: AUFS, ZFS, BTRFS, Device Mapper, Overlay, Overlay2. Docker chooses a driver based on the host OS.

![Storage drivers list](assets/storage-drivers-list.png)

### Figure: a named volume under /var/lib/docker/volumes

![docker volume create data_volume mounted at /var/lib/mysql](assets/named-volume-data-volume-mysql.png)

`docker volume create data_volume` creates a directory under `/var/lib/docker/volumes/` on the Docker host. `docker run -v data_volume:/var/lib/mysql mysql` mounts it at `/var/lib/mysql` inside the container, which sits in the read-write container layer above the read-only mysql image layer. Writes to `/var/lib/mysql` land in the volume on the host, so the data survives removal of the container. Take from it: a volume is host-managed storage attached into the container's filesystem; the image layers stay read-only.

## Example
Persist a PostgreSQL database across container recreation:

```bash
docker volume create pgdata
docker run -d --name db -e POSTGRES_PASSWORD=[redacted] \
  --mount type=volume,source=pgdata,target=/var/lib/postgresql/data postgres:16
docker exec db psql -U postgres -c "CREATE TABLE t(x int); INSERT INTO t VALUES (1);"
docker rm -f db
docker run -d --name db2 -e POSTGRES_PASSWORD=[redacted] \
  --mount type=volume,source=pgdata,target=/var/lib/postgresql/data postgres:16
docker exec db2 psql -U postgres -c "SELECT * FROM t;"      # still returns 1
docker volume inspect pgdata                                  # shows the host mountpoint
```

Developer workflow with a bind mount, editing source on the host and seeing it in the container:

```bash
docker run --rm -it --mount type=bind,source="$PWD",target=/app -w /app node:22 bash
```

## Pitfalls and misconceptions
- With `-v /host/path:/c/path`, a missing host directory is created silently (as root-owned) by the daemon; `--mount type=bind` errors instead, which is safer.
- Bind mounts depend on the host's layout and permissions, so they are poor for portability. Use volumes in production.
- Mounting over a non-empty directory in the image hides the image's contents at that path (for bind mounts); named volumes get initialised from the image content the first time [added background].
- `docker volume rm` deletes data permanently; `docker rm -v` removes anonymous volumes with the container.
- SELinux hosts may need `:z` or `:Z` labels on bind mounts [added background].

## Interview questions
1. **Volume vs bind mount?** Volume is Docker-managed storage; bind mount maps an exact host path.
2. **Why not store database files in the container layer?** They vanish when the container is removed and are slower via the storage driver.
3. **`-v` vs `--mount`?** `--mount` is explicit and errors on a missing source; `-v` is shorthand and creates missing directories.
4. **Where do named volumes live?** Under `/var/lib/docker/volumes` on Linux hosts.
5. **How do you share data between containers?** Mount the same named volume in both.

## Recap
- Container layer is ephemeral; volumes persist.
- Volume = Docker-managed; bind mount = host path.
- Prefer `--mount` for clarity.
- Use volumes for databases; bind mounts for local development.
- Storage drivers manage layers, not volumes.

## Sources
- LearnRevisit p.057 "Volume" (images p057_img01 and img02; img03 not viewed).
- Related: [06-image-layers-and-copy-on-write.md](06-image-layers-and-copy-on-write.md).
