# AWS serverless, container services and storage

## Why it matters
Choosing between EC2, containers on ECS/EKS, Fargate and Lambda, and between S3, EFS and FSx, shapes cost, operations and scaling. The notes sketch these services in short bullets; this doc turns them into a coherent comparison.

## Core ideas
- **Serverless**: you provision and manage no servers; the service scales with usage, you pay for use, and availability is built in (per source).
- **AWS Fargate**: serverless compute engine for containers. You do not manage the underlying instances.
- **AWS Lambda**: run functions by supplying code only. Limits recorded in the note: not more than 15 minutes of execution and up to 10 GB of space.
- **ECS and EKS**: container orchestration managed by AWS. ECS is Amazon's own orchestrator; EKS is managed Kubernetes. Both can run containers on EC2 instances or on Fargate. "Management or orchestration is already managed, you do not need to create it" (the control plane is provided).
- **EFS (Elastic File System)**: shared file system for Linux workloads. **FSx**: managed file systems; the note says "windows specific".
- **S3 (Simple Storage Service)**: URL-based object storage. A bucket gets a generated URL. Concepts: **bucket**, **keys**, **objects**, **regions**.
- **S3 security** (list in the note): IAM policy, bucket policy, public access settings, S3 encryption.

## How it works
```mermaid
flowchart TB
    IMG[(ECR image)] --> ECS[ECS / EKS control plane]
    ECS --> EC2[EC2 instances you manage]
    ECS --> FG[Fargate: no servers to manage]
    L[Lambda: code only, <= 15 min] --> EV[event-driven work]
```

Decision guide [added background]:

| Need | Choice |
|---|---|
| Full control of servers, custom OS | EC2 |
| Containers, minimal ops | ECS or EKS on Fargate |
| Containers, host-level control or GPUs | ECS or EKS on EC2 |
| Short event-driven functions | Lambda |
| Shared POSIX file system for many instances | EFS |
| Object storage, static assets, backups | S3 |

**S3 model.** Objects are stored in a bucket under a key (like a path name); the bucket lives in a region. Access is governed by:
- IAM policies attached to identities;
- bucket policies attached to the bucket (can grant cross-account access);
- public access settings (Block Public Access should normally be on);
- encryption at rest (SSE) and in transit (HTTPS).

Lambda limits [added background]: the 15 minute maximum duration is current; "10 GB" matches the maximum memory and the maximum ephemeral storage configurable per function, and container images up to 10 GB.

## Example
Run a container image from a private repository on Fargate, using AWS CLI sketches:

```bash
# 1. Push the image to ECR (login uses a temporary token, no static password)
aws ecr get-login-password --region <region> | \
  docker login --username AWS --password-stdin <account-id>.dkr.ecr.<region>.amazonaws.com
docker tag app:1.0 <account-id>.dkr.ecr.<region>.amazonaws.com/app:1.0
docker push <account-id>.dkr.ecr.<region>.amazonaws.com/app:1.0

# 2. Create the cluster, then register a task definition and run it on Fargate
aws ecs create-cluster --cluster-name demo
# aws ecs register-task-definition --cli-input-json file://taskdef.json
# aws ecs run-task --cluster demo --launch-type FARGATE --task-definition app ...
```

Block public access on a bucket:

```bash
aws s3api put-public-access-block --bucket example-bucket \
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```

## Pitfalls and misconceptions
- Serverless does not mean no servers; it means you do not manage them.
- Lambda cold starts add latency to the first invocation after idle periods [added background].
- Fargate removes node management but costs more per vCPU-hour than well-utilised EC2 [added background].
- S3 buckets are private by default, but misconfigured policies or ACLs have caused many data leaks.
- EFS is for Linux (NFS); not a block device.

> **Note (source conflict):** "FSX (windows specific)" is incomplete. FSx is a family: FSx for Windows File Server, Lustre, NetApp ONTAP and OpenZFS. Also, "Max space 10gb" for Lambda is ambiguous; see above.

## Interview questions
1. **Fargate vs EC2 launch type?** Fargate: AWS manages hosts, you size tasks; EC2: you manage the instances.
2. **ECS vs EKS?** ECS is AWS-native; EKS is managed Kubernetes.
3. **Lambda limits?** 15-minute maximum duration, memory and ephemeral storage up to 10 GB.
4. **How do you secure an S3 bucket?** Block public access, least-privilege IAM and bucket policies, encryption, logging.
5. **S3 vs EFS?** Object store accessed via API/URL versus a mounted shared file system.

## Recap
- Fargate and Lambda are serverless; ECS/EKS orchestrate containers.
- Containers can run on EC2 or Fargate.
- Lambda: code only, 15-minute cap.
- S3: bucket, key, object, region; secure with policies, public-access block, encryption.
- EFS (Linux) and FSx (several engines) provide shared file systems.

## Sources
- LearnRevisit p.046 "AWS -IAM /EC2" (serverless, Lambda, file systems, S3 sections).
- Related: [12-registries-and-image-distribution.md](12-registries-and-image-distribution.md), [13-aws-iam-and-ec2-purchasing.md](13-aws-iam-and-ec2-purchasing.md), [11-orchestration-swarm-and-kubernetes.md](11-orchestration-swarm-and-kubernetes.md).
