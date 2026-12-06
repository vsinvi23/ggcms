# Cloud security essentials

## Why it matters
In the cloud, infrastructure is code and every interaction is an API call, so one misconfiguration can expose everything instantly. The source deck for security champions argues that most cloud failures are simple configuration mistakes, not zero-days. Coverage note: the source is a scanned slide deck with no text layer; the content below comes from reading the rendered slides (all 16 pages were viewed).

## Core ideas
- **The fundamental shift** (slide 2): physical to logical, hardware to API, edge to identity. "Mistakes scale instantly."
- **Shared responsibility** (slide 3): the provider secures infrastructure and physical hardware; the customer secures architecture and configuration. "Misconfiguration is the ultimate threat."
- **Three pillars of defence** (slide 4): identity (the new perimeter), networking (private by default), data (encryption and vaults).
- **Identity is the new perimeter** (slide 5): authenticate, evaluate role, grant access; every interaction routes through an API.
- **IAM principles** (slide 6): least privilege; role-based access with permissions attached dynamically; short-lived credentials via temporary federation; separate human and machine identities. Warning: wildcards (`*:*`) are a critical failure point.

![Shared responsibility: provider secures infrastructure and hardware, customer secures architecture and configuration](assets/cloud-shared-responsibility.png)

The slide splits into "Provider secures: infrastructure, physical hardware" and "Customer secures: architecture, configuration", with the banner "Misconfiguration is the ultimate threat."

## How it works

**Private-by-default architecture** (slide 7): concentric layers. Outer: load balancer filters external traffic. Middle: application services in private subnets. Core: database, fully isolated. "Exposure is a deliberate decision, never a default."

![Private-by-default architecture with load balancer, private app subnets and isolated database](assets/cloud-private-by-default-architecture.png)

**Network vulnerabilities** (slide 8): open security groups (`0.0.0.0/0`), public databases, unrestricted egress, direct internet access. "A single checkbox can expose an entire VPC."

**Protect the data** (slide 9), five steps: encrypt at rest, encrypt in transit, bind access control, classify data, log and monitor.

**Secrets management** (slide 10): never store secrets in Git history, config files, CI/CD variables or Dockerfiles. Required patterns: managed vaults, runtime injection, IAM roles (least privilege).

**Cloud-native defences** (slide 11): favour managed services, infrastructure as code, identity-based authentication, private endpoints.

**Top 5 exposures** (slide 12), counted down: 5 missing logging, 4 public databases, 3 secrets in repos, 2 public storage buckets, 1 over-permissive IAM. "Simple failures, not zero-days."

![Top five cloud exposures](assets/cloud-top-5-cloud-exposures.png)

**Security champion role** (slide 13): value is shifting left: ask early, challenge roles, verify privacy, hunt secrets.

**Champion's playbook** (slide 14): identity is the perimeter; enforce least privilege; default to private; vault all secrets; log everything. "Mitigate risk at the configuration layer."

## Example

A least-privilege policy instead of a wildcard (AWS IAM syntax):
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Action": ["s3:GetObject"],
    "Resource": "arn:aws:s3:::example-reports-bucket/reports/*"
  }]
}
```
Versus the flagged anti-pattern `"Action": "*", "Resource": "*"`.

A security-group rule reviewed against the "private by default" model: allow the load balancer's security group to reach app instances on the app port; allow only the app tier's security group to reach the database port; no `0.0.0.0/0` ingress except on the public load balancer for 443.

## Pitfalls and misconceptions
- "The cloud provider secures it." The provider secures the platform; you secure what you configure and deploy.
- Using long-lived access keys for workloads when roles with temporary credentials are available.
- Using CI/CD variables as a secrets vault; they leak through logs and forks and are not rotated.
- Granting `*` permissions "temporarily".
- Missing logging is the top-ranked exposure in the deck: without it you cannot detect or investigate.
- SSRF to the instance metadata service turns an app bug into credential theft; see [OWASP API7](04-owasp-api-top-10-part2.md) and prefer IMDSv2.
- Shared-responsibility boundaries shift between IaaS, PaaS and SaaS; the slide shows the basic two-way split only.

## Interview questions
1. **What does shared responsibility mean?** The provider secures the underlying infrastructure; the customer secures configuration, identities, data and applications.
2. **What is "identity is the new perimeter"?** Without a trusted network edge, access decisions rest on authenticated identity and evaluated roles for every API call.
3. **How do you design for private by default?** Only the load balancer is public; app services in private subnets; databases isolated; exposure is explicit.
4. **Where should secrets live?** In a managed vault, injected at runtime, or obtained through IAM roles; never in Git, config files, CI variables or images.
5. **Top cloud misconfigurations?** Over-permissive IAM, public storage buckets, secrets in repos, public databases, missing logging.

## Recap
- Cloud shifts security from hardware to configuration and identity.
- Customer owns architecture and configuration.
- Identity, network and data are the three pillars.
- Least privilege; short-lived credentials; separate human and machine identities.
- Private by default; no `0.0.0.0/0` on internal services.
- Vault secrets; log everything.

## Sources
- `Security Spotlight Cloud Security Essentials.pdf` (16 slides, scanned; read from rendered page images, pages 1-16; no OCR text layer). Images used: pages 3, 7, 12 rendered to PNG.
- Cross-links: [Identity, OAuth and OIDC](../08-Identity-OAuth-OIDC/), [Security fundamentals](01-security-fundamentals.md)
