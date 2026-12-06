# AWS IAM and EC2 purchasing options

## Why it matters
IAM controls who can do what in an AWS account, and EC2 purchasing options decide cost and availability of virtual servers. Both come up in every cloud interview and every cost review.

## Core ideas
- **IAM (Identity and Access Management)**: global service (not tied to a region), free to use, integrates with MFA and identity federation.
- **Root user**: the account owner identity. Create an IAM admin and do not use root for daily work (per source).
- **IAM user**: an identity representing a person or application, with long-term credentials.
- **IAM group**: a set of users sharing permissions [added background].
- **IAM role**: an identity with temporary permissions, assumed by users, AWS services or federated identities. The notes pair it as "IAM user + AWS service + resource": a role lets a service act on a resource without static keys.
- **Federation**: external identities (corporate directory, social login) get access by assuming roles, which grant temporary permissions.
- **EC2 (Elastic Compute Cloud)**: virtual servers (instances).

## How it works
**Purchasing options** (from the notes, with corrections below):

| Option | Idea | Notes |
|---|---|---|
| On-demand | Pay per use, no commitment | Baseline pricing |
| Reserved instance | Commit to a term (1 or 3 years) for a discount | Steady workloads [added background] |
| Spot instance | Spare capacity at a discount (source: up to 90%) | AWS can take it back at any time; for additional or interruptible compute |
| Dedicated host | A physical server for your use | Used for tenancy, licensing or compliance needing dedicated hardware |

**Spot**: suitable for fault-tolerant, flexible work such as batch jobs and CI workers. AWS can reclaim capacity with a short interruption notice (about two minutes) [added background].

**IAM policy evaluation** [added background]: requests are denied by default; an explicit Allow grants access; an explicit Deny always wins.

```mermaid
flowchart LR
    U[IAM user] -->|assumes| R[IAM role]
    S[EC2 / Lambda service] -->|assumes| R
    F[Federated identity] -->|assumes| R
    R -->|temporary credentials, policy| X[(AWS resource)]
```

## Example
A role that lets an EC2 instance read one S3 bucket (no access keys on the instance):

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject", "s3:ListBucket"],
    "Resource": ["arn:aws:s3:::example-bucket", "arn:aws:s3:::example-bucket/*"]
  }]
}
```

Attach the policy to a role, set the role's trust policy to allow `ec2.amazonaws.com`, and attach the role to the instance through an instance profile. Applications using the AWS SDK on that instance then receive temporary credentials automatically.

Create an admin user in the console or CLI, enable MFA, and sign in as that user rather than root. Keep the root user for the few tasks that require it.

## Pitfalls and misconceptions
- Long-lived access keys in code or on instances leak easily; prefer roles.
- Wildcard permissions (`"Action": "*"`, `"Resource": "*"`) defeat least privilege.
- Spot instances can disappear; do not run stateful production services on them without a fallback.
- Reserved instances and savings plans are billing commitments, not capacity guarantees unless a zonal reservation is used [added background].
- IAM is global, but resources are regional.

> **Note (source conflicts):**
> 1. The source says "Permissions given to user not to group". AWS best practice is to attach permissions to **groups** or roles and add users to them.
> 2. The source says dedicated host "hardware is shared - if its compliance for dedicated hardware don't use". A Dedicated Host is a physical server fully dedicated to you; shared hardware is the default (multi-tenant) model. Use a Dedicated Host when you need dedicated hardware (compliance, per-socket licences).
> 3. "Spot: No production" is too strong. Spot is not suited to uninterruptible production workloads but is used in production for fault-tolerant parts.
> 4. The note's "IAM User: identity that presents" is incomplete; a user is an identity with credentials and permissions.

## Interview questions
1. **Why avoid the root user?** It has unrestricted access and cannot be limited by IAM policies; use it only for account-level tasks, protect it with MFA.
2. **User vs role?** Users have long-term credentials; roles give temporary credentials to whoever assumes them.
3. **On-demand vs reserved vs spot vs dedicated host?** Flexible pay-as-you-go; discounted commitment; cheap interruptible spare capacity; physical server dedicated to you.
4. **How should an application on EC2 get AWS credentials?** Instance profile with an IAM role.
5. **What wins in IAM policy conflicts?** Explicit deny.

## Recap
- Do not use root; create admin identities with MFA.
- Prefer roles and groups over per-user permissions.
- Roles give temporary credentials and enable federation.
- Match EC2 purchase option to workload tolerance.
- Dedicated Hosts mean dedicated hardware.

## Sources
- LearnRevisit p.046 "AWS -IAM /EC2" (computing, key points, IAM roles; handwritten-style bullets, partly garbled).
- LearnRevisit p.045 "AWS" (empty page, nothing used).
- Related: [14-aws-serverless-containers-and-storage.md](14-aws-serverless-containers-and-storage.md).
