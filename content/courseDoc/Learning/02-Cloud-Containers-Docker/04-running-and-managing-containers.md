# Running and managing containers

## Why it matters
Day-to-day Docker work is a small set of commands: run, list, exec, copy, inspect, commit, publish ports, and the management command groups. Knowing their precise behaviour avoids confusion such as "why did my container vanish?"

## Core ideas
- **`docker run`**: create **and** start a new container from an image. If the image is not local, it is pulled (from Docker Hub by default).
- **Foreground process lifetime**: a container lives as long as its main process. A container running a shell with no terminal attached, or `sleep 5`, exits when that process ends.
- **`-i`**: keep STDIN open. **`-t`**: allocate a pseudo-TTY (prompt). **`-d`**: detached (background). **`--rm`**: delete the container when it exits. **`--name`**: give it a name. **`--restart`**: restart policy.
- **`docker exec`**: run a command in an *already running* container.
- **`docker cp`**: copy files between container and host.
- **`docker inspect`**: full JSON configuration (IP, mounts, state).
- **`docker commit`**: save a container's filesystem as a new image.
- **Management command groups** (from the slide): builder, config, container, engine, image, network, node, plugin, secret, service, stack, swarm, system, trust, volume.

## How it works
![docker run flags: -it, -d, --restart, --rm, --name](assets/docker-run-flags.png)

The cheat-sheet slide lists: `docker run <image>`; `-it` (interactive plus tty, drops to a shell); `-d` (background); `--restart (always|no|on-failure[:maxretries]|unless-stopped)`; `--rm`; `--name <name>`.

- `docker run ubuntu` with no command exits immediately, so it does not appear in `docker container ls` (running only). `docker container ls -a` shows all containers in any state.
- `-dt --restart always` keeps an alpine container running in the background and restarts it if it stops (or when the daemon starts).

![A detached alpine container with restart always](assets/docker-run-detached-restart-always.png)

The terminal capture shows `docker run -dt --restart always --name bg-container alpine`, then `docker container ls` listing `bg-container` with command `/bin/sh` and status "Up 16 seconds".

- `docker exec -it <name> sh` gives a shell inside a running container. Use `bash` on Ubuntu images and `ash`/`sh` on Alpine.

![docker exec -it a-container ash gives a prompt](assets/docker-exec-interactive-shell.png)

- Copy a file out: `docker cp a-container:/etc/nginx/conf.d/default.conf .`; copy in by reversing the arguments.

![docker cp pulls default.conf from the container](assets/docker-cp-from-container.png)

- `docker inspect web02 | grep IP` finds the container's address (the capture shows 172.17.0.3 on the default bridge network).

![docker inspect showing the container IP](assets/docker-inspect-ip-address.png)

- `docker commit web01 web-base` stores the container as an image; then `docker run -p 80:80 -dt --name web02 web-base` starts a new container from it and maps host port 80 to container port 80.

![docker commit then run with port publishing](assets/docker-commit-and-run-port-map.png)

- Port publishing syntax: `-p <host-port>:<container-port>`.

![Management command groups from docker --help](assets/docker-management-commands.png)

### Figure: lifecycle and exec/cp wrap-up

![Wrap-up of docker start, exec, exec -it and cp](assets/docker-lifecycle-exec-cp-wrap-up.png)

The wrap-up slide gives five forms: `docker start <container>` starts an existing container; `docker exec <container> <command>` runs a command in a running container; `docker exec -it <container> <shell>` opens an interactive shell; `docker cp <source> <container>:<destination>` copies a host file into a container; `docker cp <container>:<source> <destination>` copies a file out to the host. Take from it: `start`/`exec`/`cp` act on existing containers, `run` creates a new one.

### Terminal captures from the same lab (text only)

Four lab terminal captures (p051 img01, img02, img04; p052 img01, img04) are not embedded because their shell prompt shows a lab user and hostname. What they show, as visible in them:

| Command | Visible result | Meaning |
|---|---|---|
| `docker run -i alpine`, then typing `ls` | Directory names listed (bin, dev, etc, home, lib, media, mnt ...) with no shell prompt | `-i` keeps stdin open so the command runs, but without `-t` there is no TTY and no prompt |
| `docker run -it --name a-container alpine`, then `ls` | A `/ #` prompt, then bin, dev, etc, home, lib, media, mnt, opt, proc, root, run, sbin, srv, sys, tmp, usr, var | `-it` gives an interactive shell with a prompt in the alpine root filesystem |
| `docker run -it --name rm-test --rm alpine`, then `apk upgrade`, `exit` | Fetches APKINDEX from the Alpine v3.12 repositories, upgrades 4 packages (busybox, alpine-baselayout, ca-certificates-bundle, ssl_client), ends `OK: 6 MiB in 14 packages`, then back at the host prompt | `--rm` deletes the container when the shell exits, so the upgrade is lost |
| `docker exec a-container apk add nginx` | Installs pcre 8.44-r0 and nginx 1.18.0-r0, ends `OK: 7 MiB in 16 packages` | Installs into the running container's writable layer only, not the image |
| `docker cp default.conf a-container:/etc/nginx/conf.d/default.conf`, then `docker exec a-container cat /etc/nginx/conf.d/default.conf` | Prints a `server` block: `listen 80 default_server;`, `listen [::]:80 default_server;`, `root /var/www/;` | The host file is now inside the container; `exec cat` proves it |

Take from it: package installs and file copies change one container's writable layer; bake them into an image (Dockerfile or `docker commit`) to keep them.

## Example
```bash
docker run -dt --name web --restart unless-stopped -p 8080:80 nginx   # start in background
docker exec -it web bash                                              # shell inside
#   apt-get update && apt-get install -y curl   # tools installed here vanish with the container
docker cp web:/etc/nginx/conf.d/default.conf ./default.conf           # copy out
docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' web
docker stop web && docker rm web
```

For one-off commands: `docker run --rm alpine echo hello` runs, prints, and removes itself.

## Pitfalls and misconceptions
- `docker run` always creates a **new** container; use `docker start <name>` to restart an existing one.
- `-d` means detached, not "daemon" in the usual sense.
- Installing packages with `exec` changes only that container's writable layer. Put installs in a Dockerfile for reproducibility (see [05-dockerfile-and-building-images.md](05-dockerfile-and-building-images.md)). `docker commit` captures changes but is not a repeatable build.
- Published ports (`-p`) are for access from outside the container; container-to-container traffic on the same user network does not need them.
- Without `-t`, you may not get a prompt; without `-i`, input is ignored.

> **Note (source conflict):** the source says "the only difference in accessing it using run or exec is about the shell type accessible". That is wrong. `run` creates a new container from an image; `exec` runs a command inside an existing running container. The shell type depends on what is installed in the image.

## Interview questions
1. **Why does my container not appear in `docker ps`?** Its main process exited; list with `docker ps -a`.
2. **`run` vs `start` vs `exec`?** run creates and starts; start restarts a stopped container; exec runs an extra command in a running one.
3. **What do `-i` and `-t` do?** Keep stdin open and allocate a terminal.
4. **How do you publish a port?** `-p hostPort:containerPort`.
5. **What does `--rm` do?** Auto-removes the container when it exits.

## Recap
- Containers live as long as their main process.
- `-it` for interactive, `-d` for background, `--rm` for throwaway.
- `exec` enters a running container; `cp` moves files; `inspect` reveals config.
- `commit` snapshots; Dockerfiles are the repeatable way.
- `-p host:container` publishes ports.

## Sources
- LearnRevisit p.050 "Working with conatiners" (image p050_img01; img02 not viewed).
- LearnRevisit p.051 "Commands", p.052 "Access and work", p.053 "Publishing" (images p051_img03, p052_img02/img03, p053_img01/img02; other screenshots not viewed).
- LearnRevisit p.064 "Docker command" (management commands image p064_img01; img02 and img03 not viewed).
- LearnRevisit p.063 "Creating container".
