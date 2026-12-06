# Docker network commands and custom networks

## Why it matters
Hands-on skills: create networks with chosen subnets, attach and detach running containers, fix a container's IP, and build an internal network so that a database is reachable by one container but not from outside.

## Core ideas
- **`docker network` subcommands**: `connect`, `create`, `disconnect`, `inspect`, `ls`, `prune`, `rm`.
- **Subnet and gateway**: the IP range of the network and its router address, set with `--subnet` and `--gateway`.
- **IP range**: `--ip-range` restricts automatic address allocation to a smaller block inside the subnet.
- **Internal network**: created with `--internal`; containers on it cannot reach (or be reached from) outside the Docker host network.
- **Multi-homed container**: a container attached to more than one network.

![docker network ls, inspect, create](assets/docker-network-basic-commands.png)

## How it works
Basic commands from the lesson:

```bash
docker network ls                 # list; add --no-trunc for full IDs
docker network inspect <NAME>     # JSON detail: subnet, gateway, attached containers
docker network create br00        # default driver bridge
docker network rm <NAME>
docker network prune              # remove all unused networks
```

Attach and detach a running container:

```bash
docker container run -d --name network-test03 -p 8081:80 nginx
docker network create br01
docker network connect br01 network-test03        # now on bridge AND br01
docker container inspect network-test03           # lists both networks
docker network disconnect br01 network-test03
```

Custom addressing:

```bash
docker network create --subnet 10.1.0.0/24 --gateway 10.1.0.1 br02
docker network create --subnet 10.1.0.0/16 --gateway 10.1.0.1 \
  --ip-range=10.1.4.0/24 --driver=bridge --label=host4network br04
docker container run --name network-test01 -it --network br04 centos /bin/bash
docker container run -d --name network-test02 --ip 10.1.4.102 --network br04 nginx
```

On the host, `ifconfig` shows a bridge interface for each user-defined network. Inside a CentOS container you can install `net-tools` to see the container's IP (`ifconfig`), gateway (`netstat -rn`) and DNS settings (`cat /etc/resolv.conf`). `--ip` must be inside the network's subnet; here 10.1.4.102 is within the 10.1.4.0/24 ip-range.

**Two containers on an internal network** (private database pattern):

```mermaid
flowchart LR
    subgraph internal["internal network (no outside access)"]
      DB[(MySQL)]
      P[ping-mysql]
    end
    P --- B[default bridge]
    X[cant-ping-mysql] -. no route .- DB
```

Steps from the lesson:
1. Create an internal bridge network: `docker network create -d bridge --internal localhost`. (The source names it `localhost`; that is a confusing name, use something descriptive such as `private-net`.)
2. Start MySQL on it: `docker container run -d --name test_mysql -e MYSQL_ROOT_PASSWORD=[redacted] --network localhost mysql:5.7`.
3. Start `ping-mysql` on the default bridge and also connect it to the internal network: `docker network connect localhost ping-mysql`. It can now ping `test_mysql`, while still being publicly reachable through its other network.
4. A container `cant-ping-mysql` started only on the default network cannot reach the database.
5. `private-nginx` on the internal network with `-p 8081:80` is not reachable from outside, because internal networks do not route to the outside world.

## Example
A cleaner version of the private-database pattern:

```bash
docker network create --internal backend
docker network create frontend
docker run -d --name db --network backend -e MYSQL_ROOT_PASSWORD=[redacted] mysql:8
docker run -d --name app --network frontend -p 8080:80 nginx
docker network connect backend app          # app sees both; db is unreachable from outside
docker exec app getent hosts db             # resolves db via Docker DNS
```

## Pitfalls and misconceptions
- You cannot remove a network that has containers attached; disconnect or stop them first.
- `--internal` networks block outbound traffic too, so images cannot be pulled by containers from inside them.
- `docker network prune` deletes every unused network, including ones you will need shortly.
- Connecting a container to a network does not restart it; the new interface appears live. A process listening on a specific IP will not auto-bind to the new one.
- Overlapping subnets across networks cause routing conflicts.

> **Note (source conflict):** the source describes `docker container run -d --name network-test03 -p 8081:80 nginx` as "create a container with no network". It is attached to the default bridge network. For no network use `--network none`. The lesson later inspects `network-test04`, which is never created in the notes; this is a transcription slip.

## Interview questions
1. **How do you attach a running container to another network?** `docker network connect <net> <container>`.
2. **What does `--internal` do?** Blocks external connectivity for the network.
3. **How do you fix a container's IP?** `--ip` with a user-defined network that has a subnet.
4. **What is `--ip-range` for?** Limits automatic allocation to a sub-block of the subnet.
5. **Why can't you remove a network?** Containers are still attached.

## Recap
- `create`, `ls`, `inspect`, `connect`, `disconnect`, `rm`, `prune`.
- Choose subnet, gateway and ip-range explicitly when avoiding conflicts.
- `--ip` fixes an address inside the subnet.
- Internal networks isolate backends.
- Use descriptive network names.

## Sources
- LearnRevisit p.066 "Networking Commands" and p.067 "Networking Containers" (A Cloud Guru lessons; the attached "Networking Commands.txt" and "Networking Containers.txt" were not available). The MySQL password in the notes is redacted.
- LearnRevisit p.065 "Docker Network" (image p065_img02).
- Related: [08-docker-networking-model.md](08-docker-networking-model.md).
