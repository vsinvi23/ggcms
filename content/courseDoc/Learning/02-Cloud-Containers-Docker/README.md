# Cloud Containers Docker: module guide

## Purpose and audience

Notes on Docker internals, image building, networking, Compose, orchestration and core AWS services, from a personal OneNote notebook. Written for an engineer who needs to explain how containers actually work and run them confidently.

## Suggested study path

Read in this order. The link text is each document's title.

1. [Containers and Docker overview](01-containers-and-docker-overview.md)
2. [Docker Engine internals: dockerd, containerd and runc](02-docker-engine-runc-containerd.md)
3. [Linux isolation for containers: namespaces, cgroups, seccomp, capabilities](03-linux-isolation-namespaces-cgroups-security.md)
4. [Running and managing containers](04-running-and-managing-containers.md)
5. [Dockerfile instructions and CMD versus ENTRYPOINT](05-dockerfile-and-building-images.md)
6. [Image layers and copy-on-write](06-image-layers-and-copy-on-write.md)
7. [Volumes and bind mounts](07-volumes-and-bind-mounts.md)
8. [Docker networking model](08-docker-networking-model.md)
9. [Docker network commands and custom networks](09-network-commands-and-custom-networks.md)
10. [Docker Compose](10-docker-compose.md)
11. [Container orchestration: Docker Swarm and Kubernetes](11-orchestration-swarm-and-kubernetes.md)
12. [Registries and image distribution](12-registries-and-image-distribution.md)
13. [AWS IAM and EC2 purchasing options](13-aws-iam-and-ec2-purchasing.md)
14. [AWS serverless, container services and storage](14-aws-serverless-containers-and-storage.md)

## Prerequisites

Linux command-line basics and a working idea of processes and networking. Module 01 is not required.

## Coverage and limits

Levels used in the review files: Full, Key sections, Headings only.

- Source: OneNote notebook LearnRevisit (pages 034 and 045-067 feed this module), shared with module 01. Text of all pages was read in full.
- Images: many slides and screenshots were viewed, some were not (for example parts of pages 059, 061-064); see `_Review/LRV.md` and `_Review/GAP-LRV.md`.
- Not available: attachments `Docker Architecture.txt`, `The Docker Engine.txt`, `Networking Overview.txt`, `Networking Commands.txt`, `Networking Containers.txt`. A MySQL root password on page 067 was redacted.
- AWS content (IAM, EC2 purchasing, serverless, storage) is thin and has several flagged errors in the source. Commands were not executed.

## Source conflicts

Part of the 13 conflict groups recorded for LearnRevisit (items marked B/04 to B/14 in `_Review/LRV.md`, section "Conflicts between source and standard practice"), for example `docker run` versus `exec`, obsolete Compose `version`, removed `kubectl rolling-update`.

## Review files

Review files are in `_Review/`:

- [LRV.md](../_Review/LRV.md)
- [GAP-LRV.md](../_Review/GAP-LRV.md)
- [index-LRV.md](../_Review/index-LRV.md)
- [Start here: all modules](../00-START-HERE.md)
