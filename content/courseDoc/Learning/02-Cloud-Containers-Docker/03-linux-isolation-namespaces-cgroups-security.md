# Linux isolation for containers: namespaces, cgroups, seccomp, capabilities

## Why it matters
Containers are not a kernel feature by themselves; they are ordinary Linux processes constrained by namespaces (what they can see), cgroups (what they can use), and security filters (what they may do). Understanding these explains both container isolation and its limits.

## Core ideas
- **Namespace**: gives a process its own view of a global resource. Types shown in the notes: process ID (PID), network, mount, inter-process communication (IPC), Unix time-sharing (UTS, i.e. hostname), and (in the security slide) hostname.
- **cgroups (control groups)**: limit and account resource use (CPU, memory) for a group of processes.
- **Seccomp**: Linux kernel feature that restricts the system calls a process can make. Modes: strict (`SECCOMP_SET_MODE_STRICT`) and filter (`SECCOMP_SET_MODE_FILTER`).
- **Linux capabilities**: split root's powers into units so a process gets only what it needs.

## How it works
**PID namespace.** On the host, the container's main process has an ordinary PID (for example 5), but inside the container it is PID 1; its child appears as PID 2 (host PID 6).

![PID namespace: host PIDs 1-6, container sees PID 1 and 2](assets/namespace-pid-isolation.png)

The slide shows a Linux system box with PIDs 1 to 6, and a "Child System (Container)" box where host PID 5 appears as PID 1 and host PID 6 as PID 2.

**Other namespaces.** The "containerization" slide shows a central Namespace linked to Process ID, Unix Timesharing, Mount, InterProcess, and Network.

![Namespace types](assets/namespace-types-containerization.png)
![Nested namespace layers around an nginx process](assets/namespace-isolation-layers.png)

The second image nests IPC, Network, PID, Hostname and Mount rings around an nginx process, showing that each namespace is a separate isolation layer.

**cgroups.** Docker uses cgroups to cap resources, e.g. `docker run --cpus=.5 ubuntu` (half a CPU) and `docker run --memory=100m ubuntu`.

![cgroups limit CPU and memory per container](assets/cgroups-cpu-memory-limits.png)

The slide shows three Docker containers on one Linux system sharing CPU and Memory boxes, with the two example commands.

**Seccomp.** A process runs system calls (e.g. `execve`) through the kernel. In strict mode only a minimal set of calls is allowed. In filter mode a BPF program decides per syscall. The slide explains BPF (Berkeley Packet Filter) as technology to sandbox programs in a privileged context such as the kernel.

![Seccomp profiles and BPF](assets/seccomp-profiles.png)

**Capabilities.** Example entries shown: `CAP_NET_ADMIN` (network configuration), `CAP_SYS_ADMIN` (wide range of admin tasks), `CAP_DAC_OVERRIDE` (bypass file permission checks).

![Linux capabilities](assets/linux-capabilities.png)

## Example
```bash
# Limit resources (cgroups)
docker run -d --name limited --cpus=0.5 --memory=100m nginx
docker stats --no-stream limited

# See PID namespace effect
docker run --rm alpine ps          # PID 1 is the container's own process
docker run --rm --pid=host alpine ps | head   # shares host PID namespace (breaks isolation)

# Drop capabilities and apply the default seccomp profile
docker run --rm --cap-drop=ALL --cap-add=NET_BIND_SERVICE nginx
```

`--cap-drop=ALL` then adding back only what is needed is the least-privilege pattern [added background]. Docker applies a default seccomp profile unless you disable it with `--security-opt seccomp=unconfined`, which you should avoid.

## Pitfalls and misconceptions
- Containers share the host kernel; a kernel bug can break isolation. Namespaces are not a security boundary as strong as a hypervisor.
- `--privileged` grants nearly all capabilities and device access; avoid it.
- cgroup limits must be set explicitly; the default is no limit.
- PIDs are translated: killing "PID 1" inside a container is not killing PID 1 on the host.
- Seccomp strict mode is rarely what Docker uses; Docker's default is a filter profile [added background].

## Interview questions
1. **What provides isolation, and what provides limits?** Namespaces isolate views; cgroups limit usage.
2. **Which namespaces do containers use?** PID, network, mount, IPC, UTS (hostname), and user namespaces optionally.
3. **What does seccomp do?** Filters which system calls a process may invoke.
4. **Why drop capabilities?** Reduce what a compromised process can do even as root in the container.
5. **Is a container as isolated as a VM?** No; it shares the host kernel.

## Recap
- Namespaces = what you see; cgroups = what you can use.
- Seccomp restricts syscalls; capabilities split root privileges.
- Set `--cpus` and `--memory` explicitly.
- Drop capabilities and avoid `--privileged`.
- Kernel is shared, so patch the host.

## Sources
- LearnRevisit p.048 "Docker Engine" (namespace and cgroups slides p048_img01, img02, img05).
- LearnRevisit p.061 "Docker Next" (security mechanisms slides p061_img01, img03, img05; img02 and img04 not viewed).
