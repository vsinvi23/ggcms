# Index fragment: LRV (LearnRevisit)

## Module 01-Programming-DSA-Cpp (reading order)

1. [01-recursion-top-down-thinking.md](01-Programming-DSA-Cpp/01-recursion-top-down-thinking.md) - base case, subproblem, top-down vs bottom-up, memoisation.
2. [02-complexity-and-core-data-structures.md](01-Programming-DSA-Cpp/02-complexity-and-core-data-structures.md) - ways of measuring cost; vector, linked list, heap, hash table trade-offs.
3. [03-two-pointers-and-sliding-window.md](01-Programming-DSA-Cpp/03-two-pointers-and-sliding-window.md) - turning nested loops into one pass.
4. [04-graph-traversal-bfs-dfs.md](01-Programming-DSA-Cpp/04-graph-traversal-bfs-dfs.md) - stack vs queue traversals and what they solve.
5. [05-algorithm-paradigms-brute-force-divide-conquer.md](01-Programming-DSA-Cpp/05-algorithm-paradigms-brute-force-divide-conquer.md) - brute force baseline, divide and conquer, quicksort cost.
6. [06-sorting-algorithms.md](01-Programming-DSA-Cpp/06-sorting-algorithms.md) - insertion, selection, bubble, merge, quick compared.
7. [07-dynamic-programming.md](01-Programming-DSA-Cpp/07-dynamic-programming.md) - five DP pattern families with knapsack example.
8. [08-string-matching-lps-kmp.md](01-Programming-DSA-Cpp/08-string-matching-lps-kmp.md) - LPS array and KMP in O(n+m).
9. [09-stl-containers-selection.md](01-Programming-DSA-Cpp/09-stl-containers-selection.md) - picking the right STL container.
10. [10-memory-allocation-and-value-categories.md](01-Programming-DSA-Cpp/10-memory-allocation-and-value-categories.md) - how free knows size, extern globals, lvalue/xvalue/prvalue.
11. [11-copy-constructor-and-copy-swap.md](01-Programming-DSA-Cpp/11-copy-constructor-and-copy-swap.md) - Rule of Three and copy-and-swap.
12. [12-operator-overloading.md](01-Programming-DSA-Cpp/12-operator-overloading.md) - what can be overloaded, conversions.
13. [13-templates-and-modern-metaprogramming.md](01-Programming-DSA-Cpp/13-templates-and-modern-metaprogramming.md) - constexpr, fold, if constexpr instead of TMP tricks.
14. [14-modern-cpp-feature-timeline.md](01-Programming-DSA-Cpp/14-modern-cpp-feature-timeline.md) - C++11 to C++20 features grouped by purpose.
15. [15-thread-vs-async-and-futures.md](01-Programming-DSA-Cpp/15-thread-vs-async-and-futures.md) - thread vs async, launch policies, exceptions.
16. [16-promise-future-and-stdref.md](01-Programming-DSA-Cpp/16-promise-future-and-stdref.md) - promise/future plumbing, std::ref, scoped_lock, parallel algorithms.
17. [17-leetcode-study-plan.md](01-Programming-DSA-Cpp/17-leetcode-study-plan.md) - prerequisites, easy/medium/hard stages, 100-problem list.
18. [18-competitive-programming-syllabus.md](01-Programming-DSA-Cpp/18-competitive-programming-syllabus.md) - course map and number theory building blocks.
19. [19-system-design-interview-topics.md](01-Programming-DSA-Cpp/19-system-design-interview-topics.md) - CAP, load balancing, SQL vs NoSQL, gateways.

### Suggested study path (module 01)
- Foundations: 01, 02, 03, 04, 05, 06 in order.
- Problem patterns: 07, 08, then 17 for a practice plan.
- C++ language: 09, 10, 11, 12, then 13 and 14.
- Concurrency: 15 then 16.
- Breadth for interviews: 18 and 19.

## Module 02-Cloud-Containers-Docker (reading order)

1. [01-containers-and-docker-overview.md](02-Cloud-Containers-Docker/01-containers-and-docker-overview.md) - image, container, daemon, client, registry.
2. [02-docker-engine-runc-containerd.md](02-Cloud-Containers-Docker/02-docker-engine-runc-containerd.md) - engine layers and container creation flow.
3. [03-linux-isolation-namespaces-cgroups-security.md](02-Cloud-Containers-Docker/03-linux-isolation-namespaces-cgroups-security.md) - namespaces, cgroups, seccomp, capabilities.
4. [04-running-and-managing-containers.md](02-Cloud-Containers-Docker/04-running-and-managing-containers.md) - run, exec, cp, inspect, commit, ports.
5. [05-dockerfile-and-building-images.md](02-Cloud-Containers-Docker/05-dockerfile-and-building-images.md) - Dockerfile instructions, CMD vs ENTRYPOINT.
6. [06-image-layers-and-copy-on-write.md](02-Cloud-Containers-Docker/06-image-layers-and-copy-on-write.md) - read-only layers, container layer, CoW.
7. [07-volumes-and-bind-mounts.md](02-Cloud-Containers-Docker/07-volumes-and-bind-mounts.md) - persistent storage.
8. [08-docker-networking-model.md](02-Cloud-Containers-Docker/08-docker-networking-model.md) - CNM, bridge/host/none, DNS.
9. [09-network-commands-and-custom-networks.md](02-Cloud-Containers-Docker/09-network-commands-and-custom-networks.md) - subnets, connect/disconnect, internal networks.
10. [10-docker-compose.md](02-Cloud-Containers-Docker/10-docker-compose.md) - multi-container apps in one YAML file.
11. [11-orchestration-swarm-and-kubernetes.md](02-Cloud-Containers-Docker/11-orchestration-swarm-and-kubernetes.md) - Swarm services, Kubernetes basics.
12. [12-registries-and-image-distribution.md](02-Cloud-Containers-Docker/12-registries-and-image-distribution.md) - registry naming, private registry, ECR vs ECS.
13. [13-aws-iam-and-ec2-purchasing.md](02-Cloud-Containers-Docker/13-aws-iam-and-ec2-purchasing.md) - IAM users/roles, EC2 purchase options.
14. [14-aws-serverless-containers-and-storage.md](02-Cloud-Containers-Docker/14-aws-serverless-containers-and-storage.md) - Fargate, Lambda, ECS/EKS, S3, EFS.

### Suggested study path (module 02)
- Core Docker: 01, 04, 05, 06, 07.
- Under the hood: 02 and 03.
- Networking: 08, 09, then 10 to put it together in Compose.
- Scale and distribution: 12, 11.
- Cloud: 13 then 14.
