# Container orchestration: Docker Swarm and Kubernetes

## Why it matters
`docker run` manages one container on one host. Production needs many copies spread across many machines, with restarts, rolling updates, load balancing and scaling. Orchestrators automate this. Swarm is Docker's built-in option; Kubernetes is the industry standard.

## Core ideas
- **Orchestration**: automating deployment, scaling, networking and recovery of containers across a cluster.
- **Cluster**: a set of nodes (machines) working together.
- **Docker Swarm**: Docker's native clustering. A **manager** node plus **worker** nodes; multiple daemons communicate through the Docker API. Requires Docker 1.12 or higher (per source).
- **Service (Swarm)**: the desired state for a group of containers, e.g. 3 replicas of a web server, load-balanced.
- **Kubernetes**: open-source orchestrator. A cluster has a **master** (control plane) that manages **nodes** (workers). `kubectl` is the command-line tool to manage it.
- **Desired state**: you declare what you want; the orchestrator keeps reality matching it.

## How it works
**Kubernetes.** The first slide contrasts one container with `docker run my-web-server` on a Docker host and a Kubernetes cluster with many nodes running many replicas, plus scaling and rolling-update commands. It also lists cluster-wide concerns: security, network (Weave, Flannel, NSX), storage, pod autoscalers and cluster autoscalers, and managed offerings on the cloud (GKE, EKS, AKS icons).

![Kubernetes versus a single Docker host](assets/kubernetes-vs-docker-run-scaling.png)
![A Kubernetes cluster of nodes](assets/kubernetes-cluster-nodes.png)
![Master node controlling worker nodes](assets/kubernetes-master-node.png)

Per the slides: a **cluster** is a set of nodes, each running containers; the **master** is a node with the control components that watches and manages the worker nodes.

**Swarm.** Initialise on the manager, join the workers with a token:

![Swarm setup: manager init, workers join](assets/docker-swarm-setup.png)

The slide shows a "Swarm Manager" Docker host running `docker swarm init` and two worker hosts running `docker swarm join --token <token>`.

**Docker service** replaces `docker run` with a cluster-aware command:

![docker service create with replicas](assets/docker-service-create.png)

The slide shows `docker service create --replicas=3 my-web-server`, the same with `-p 8080:80`, and with `--network frontend`, producing three web server containers on worker nodes.

```mermaid
flowchart LR
    M[Swarm manager] -->|schedules tasks| W1[Worker 1: web]
    M --> W2[Worker 2: web]
    M --> W3[Worker 3: web]
    U[User :8080] --> M
```

### Figure: Kubernetes components and kubectl

![Kubernetes components: API server, etcd, scheduler, controller, kubelet, container runtime](assets/kubernetes-control-plane-components.png)

Six components on the slide: API Server, etcd, Scheduler, Controller, kubelet and Container Runtime. The API server is the front door, etcd is the key-value store for cluster state, the scheduler places pods on nodes, controllers drive actual state to desired state, the kubelet is the per-node agent, and the container runtime actually runs the containers. [added background for the one-line roles; the slide shows only names]

![kubectl run, cluster-info, get nodes](assets/kubectl-basic-commands.png)

The kubectl slide shows `kubectl run hello-minikube` (deploy an application), `kubectl cluster-info` (cluster details) and `kubectl get nodes` (list nodes), plus a longer `kubectl run my-web-app --image=my-web-app --repl...` line that is cut off in the image (the rest is not visible, so it is not reproduced). Take from it: kubectl is the CLI client for the API server, just as `docker` is for the Docker daemon.

## Example
Swarm on three hosts:

```bash
# on the manager
docker swarm init --advertise-addr <manager-ip>
# on each worker (token is printed by the previous command)
docker swarm join --token <token> <manager-ip>:2377

docker service create --name web --replicas 3 -p 8080:80 nginx
docker service ls
docker service scale web=5
docker service update --image nginx:1.27 web      # rolling update
docker node ls
```

Kubernetes equivalent:

```bash
kubectl create deployment web --image=nginx:1.27 --replicas=3
kubectl expose deployment web --port=80 --type=NodePort
kubectl scale deployment web --replicas=5
kubectl set image deployment/web nginx=nginx:1.28    # rolling update
kubectl rollout undo deployment/web                   # roll back
```

## Pitfalls and misconceptions
- A single manager is a single point of failure; production Swarm uses an odd number of managers (3 or 5) for Raft quorum [added background].
- Swarm is simpler but has a smaller ecosystem; Kubernetes dominates for large deployments.
- A service is not a container; it is a desired state that spawns tasks (containers).
- Published ports in Swarm use the routing mesh: any node accepts the port and forwards [added background].
- Orchestrators do not fix application design issues such as stateful data stored in containers.

> **Note (source conflict):** the Kubernetes slide shows `kubectl rolling-update` and `kubectl run --replicas=1000 my-web-server`. `kubectl rolling-update` was removed in Kubernetes 1.18, and `kubectl run --replicas` was dropped; use Deployments with `kubectl set image`, `kubectl rollout`, and `kubectl scale` as above [added background].

## Interview questions
1. **Why orchestration?** Scaling, self-healing, rolling updates, service discovery across many hosts.
2. **Swarm vs Kubernetes?** Swarm is Docker-native and simpler; Kubernetes is richer and widely adopted.
3. **How does a worker join a Swarm?** `docker swarm join --token <token> <manager>:2377`.
4. **What is a master/control plane node?** The node(s) running the cluster brain that schedules and manages workers.
5. **What does `docker service create --replicas=3` do?** Declares three tasks (containers) to be kept running and balanced.

## Recap
- Orchestrators manage containers across nodes.
- Swarm: manager and workers, `docker swarm init/join`, `docker service`.
- Kubernetes: master and nodes, driven by `kubectl`.
- Declare desired state; the system reconciles.
- Use Deployments in Kubernetes rather than removed commands.

## Sources
- LearnRevisit p.049 "Orchastration" (images p049_img01, img02, img03, img06, img07; img04 and img05 not viewed).
- LearnRevisit p.062 "Digdown docker" (Swarm and service text).
- LearnRevisit p.046 "AWS -IAM /EC2" (ECS/EKS mention).
