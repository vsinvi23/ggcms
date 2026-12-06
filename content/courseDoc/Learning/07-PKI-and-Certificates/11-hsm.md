# Hardware security modules, key ceremonies and key custody

## Why it matters
A CA's value is its private key. A software key must exist in usable form on a general-purpose host at signing time, so a host compromise exposes the whole CA. An HSM shrinks that exposure to a small, hardened, independently certified device. Most real HSM failures are procedural (lost quorum, no backup, untested DR), so ceremony and operations matter as much as the hardware.

## Core ideas
- **HSM**: tamper-resistant device that generates and stores keys and performs crypto inside its boundary. Keys are used through handles, never exported in clear.
- **FIPS 140-2 / 140-3**: NIST cryptographic-module validation with four levels:

| Level | Adds | Typical use |
|---|---|---|
| 1 | Approved algorithms, no physical protection | Software modules |
| 2 | Tamper-evidence, role-based authentication | Lower-assurance appliances |
| 3 | Tamper-response (active zeroisation), identity-based authentication, interface separation | De facto floor for CA keys |
| 4 | Environmental attack protection (voltage, temperature), full envelope | Highest assurance, some roots |

- **Common Criteria (ISO/IEC 15408)**: evaluation against a Protection Profile, expressed as EAL 1-7. Example profile in the source: EN 419 221-5 for trust-service-provider HSMs (eIDAS). Many HSMs hold both FIPS Level 3 and CC EAL4+.
- **Key ceremony**: scripted, witnessed, recorded procedure for generating, backing up or restoring a CA key.
- **M-of-N quorum**: any M of N custodians must act together. It implements two distinct properties: **split knowledge** (nobody holds the whole secret) and **dual control** (nobody can perform the action alone).
- **PKCS#11 (Cryptoki)**: local C API (shared library) to call crypto on HSM-held keys via opaque handles. **KMIP**: network protocol for key lifecycle management (create, register, get, activate, revoke, destroy) across vendors.

## How it works
**Architecture** (layered, not one control): tamper-evident enclosure; tamper sensors (voltage, temperature, light, mesh); hardware zeroisation on tamper; secure boot with vendor-signed firmware; logical partitions; separate admin and operator roles. Design assumption: the host and network are hostile.

**Root key ceremony** (source describes a public-CA style flow):
1. Pre-ceremony: reviewed line-by-line script, vetted custodians with provisioned cards, independent auditor engaged, inspected air-gapped room with cameras and a safe.
2. Roles on the day: ceremony administrator, M-of-N custodians, internal witnesses, auditor, continuous video, hand-signed log.
3. Execution: unbox and inspect HSMs, initialise in front of witnesses, establish quorum, generate the key pair inside the HSM (the private key never exists outside), sign the self-signed root or CSR inside, export only public artefacts, make an encrypted split backup under the same quorum, read out and record hashes of outputs.
4. Post-ceremony: HSMs and cards into a dual-custody safe, auditor issues a report (evidence for WebTrust/ETSI audits), root goes offline and is used only for scheduled signing (intermediates, CRLs).

**Deployment models** (each moves the trust boundary):

| Model | Trust boundary |
|---|---|
| On-prem dedicated HSM | You own hardware, custody and ceremony. Best for roots. |
| Cloud single-tenant HSM (for example AWS CloudHSM, Azure Dedicated HSM per source) | Provider owns power, network and premises; you keep the crypto boundary and credentials |
| Managed key vault with HSM-backed keys (Azure Managed HSM, AWS KMS, GCP Cloud HSM per source) | You also trust the provider control plane, IAM and multi-tenant isolation |
| HSM-as-a-service | Contractual custody |
| SoftHSM2 / simulators | No hardware root. Dev and test only. |

**HA, backup, cloning**: clusters improve availability but every clone is a full extra copy of the most sensitive secret. Backups are wrapped and need the same M-of-N control. An alternative to cloning for issuing CAs is independent key pairs per site, each with its own intermediate certificate, trading complexity for smaller blast radius. Roots are kept offline with few or no clones.

**Performance**: throughput depends on algorithm and size (RSA-2048 slower than ECDSA P-256 on the same device; RSA-4096 slower still). Network round-trip latency and session concurrency often bottleneck before raw compute does; fix with connection pooling, concurrent PKCS#11 sessions, pipelining, and more HSMs, not just "a faster HSM". Root CAs need assurance, not throughput.

## Example
Dev/test PKCS#11 flow with SoftHSM2 and OpenSC `pkcs11-tool` (a simulator only, never production custody). Module path varies by distro. PINs come from variables, not the command line history:

```bash
export SOFTHSM2_CONF="$PWD/softhsm2.conf"          # points tokendir at a local dir
softhsm2-util --init-token --free --label dev-ca \
  --so-pin "$SO_PIN" --pin "$USER_PIN"
MOD=/usr/lib/softhsm/libsofthsm2.so
pkcs11-tool --module "$MOD" --login --pin "$USER_PIN" \
  --keypairgen --key-type EC:secp384r1 --label ca-key --id 01
pkcs11-tool --module "$MOD" --list-objects --login --pin "$USER_PIN"
# the private key object is listed but its value is not extractable
```
The CA software (OpenSSL provider/engine, EJBCA and similar) is then pointed at the same module and key label. Real HSMs differ only in the vendor library and the quorum-based login.

## Why an encrypted file is not enough (source 11.1)
Five reasons, per source:
- **The unlock secret has to be reachable at signing time.** A human-typed passphrase kills automated issuance; storing it next to the file or in an env var or config secret store just moves the problem to a store never designed as a PKI root of trust.
- **The key must be decrypted into process memory to sign.** Kernel exploit, debugger attach, core dump or swap file can expose it. A purpose-built device has no shell, no arbitrary-code path and no readable filesystem.
- **No proof it was never copied.** With a file, "never exfiltrated" rests on logs and access controls running on a patchable OS. With an HSM it is a hardware property: the device cannot export the private key in plaintext.
- **Tamper response.** A file is copied silently; an HSM detects drilling, voltage or temperature manipulation and zeroises in hardware.
- **Device-level usage audit** of every crypto operation, independent of the host's audit trail.

The precise interview claim: an HSM does not make the key "more secret" through stronger encryption; it changes the trust boundary from the whole host (OS, patching, admins, every process) to a small, certified, tamper-resistant device. A root key is used rarely but its compromise invalidates everything beneath it, which is the profile HSMs and ceremonies exist for. Per source, the CA/Browser Forum Baseline Requirements mandate HSM-class protection for publicly trusted root and issuing CA keys `[source claim; verify exact BR wording]`.

## Hands-on design exercise (source 11.12)
Prompt: first internal issuing CA, about 500 short-lived workload certs per hour at peak, and an external auditor must be able to verify the CA key never left HSM boundaries. A strong answer covers:
1. **Split root and issuing custody.** Root gets the full ceremony and stays offline. The issuing CA is used continuously and needs an HA cluster sized for sustained throughput.
2. **Size for peak, not average.** 500/hour is about one per 7 s on average, but mass reissuance in an incident can be ten times that. Test the vendor's real PKCS#11 client library under load, not spec-sheet numbers.
3. **Choose clone and backup model by blast radius.** Decide how many clones, where, and who holds M-of-N over backup and restore; document the availability versus live-copies trade-off.
4. **Build audit evidence from day one.** Scripted, witnessed (lighter than a root ceremony is fine), logged issuing-key generation, hash-verified artefacts, written report. Evidence must exist, not just be true.
5. **Name the ongoing commitments:** quorum-membership review, DR failover drills, tested firmware-upgrade procedure with a verified backup first.

Saying "buy a Luna cluster" without throughput sizing, custody evidence and operational discipline names a product, not a system.

## Pitfalls and misconceptions
- "Level 4 is always better." It adds environmental-attack protection; most CAs stop at Level 3 because physical extraction is their dominant threat.
- "FIPS-validated means unhackable." Validation covers a specific module version at a point in time; HSM vendors still publish CVEs and patches.
- Conflating split knowledge, dual control and M-of-N. M-of-N is the mechanism that delivers both properties.
- Key in an HSM without a ceremony gives the cryptographic property but not the governance property (auditors ask for ceremony evidence).
- No fresh verified backup before firmware upgrade.
- Quorum decay: custodians leave or lose cards; review membership on a schedule with a witnessed re-provisioning procedure.
- DR never exercised: client config hard-coded to the primary's serial is a classic find.
- Assuming "cloud HSM" means the provider owns backup, quorum and DR. Shared responsibility still leaves those with you.
- Sizing for average load, then hitting the ceiling during an emergency mass reissuance.

> **Note (source conflict, standards status):** source says 140-2 validations "stopped in 2021". More precisely, NIST stopped accepting new 140-2 submissions on 21 September 2021 and 140-2 certificates remain valid up to five years, moving to the historical list from 21 September 2026 [added background]. Check any "FIPS 140-2 Level 3" product claim against the current CMVP list.

> **Note (source conflict, KMIP):** source calls KMIP "originally XML-based". KMIP's primary encoding is binary TTLV; XML and JSON encodings exist as profiles [added background].

> **Note (product claims, per source, unverified):** the source's vendor table says AWS CloudHSM is "Luna-based" hardware and describes GCP Cloud HSM as dedicated in section 11.6 but managed multi-tenant in 11.10 (the latter is the usual description). Treat vendor FIPS levels, hardware lineage and service availability as "per source" and verify with the vendor before relying on them.

## Interview questions
1. **Why not a normal encrypted file for a CA key?** The key must be decrypted into host memory to sign, so a host compromise yields the key. An HSM keeps the key inside tamper-responsive hardware with role-separated admin.
2. **What does a root ceremony look like?** Scripted and witnessed; in-HSM key generation; M-of-N custodians; quorum-controlled encrypted backup; hashes recorded; auditor report; root then offline.
3. **PKCS#11 vs KMIP?** PKCS#11 is the local API for crypto operations on HSM keys (CA signing). KMIP manages key lifecycle across a heterogeneous fleet over the network. They are complementary layers.
4. **M-of-N vs split knowledge vs dual control?** Split knowledge: no one holds the whole secret. Dual control: no one can act alone. M-of-N implements both.
5. **Move from on-prem HSM to cloud HSM with no custody loss?** Use the vendor's wrapped-key backup and clone path under quorum into a dedicated cloud HSM, rehearse failover, run both in parallel, then retire and zeroise the old copies with witnessed decommissioning. Do not use a plaintext export path. Alternative: new issuing key in the cloud and a new intermediate certificate.

## Recap
- HSMs bound where a key can exist; Level 3 with tamper-response is the practical floor for CA keys.
- FIPS 140 and Common Criteria are different, complementary assurances.
- A ceremony turns "trust the operator" into "trust the process".
- Every clone adds availability and blast radius; size to the CA's risk tier.
- PKCS#11 for operations, KMIP for lifecycle.
- Throughput bottlenecks are usually latency and concurrency.
- Procedural failures (quorum, backups, DR drills, firmware upgrades) dominate real incidents.

Primitives behind this (RSA vs ECDSA cost, key wrapping, RNG): [../06-Cryptography-Engineering/](../06-Cryptography-Engineering/).

## Sources
- `PKI/chapters/part09-hsm/11-hsm.md` sections 11.1-11.11 (Q5), 11.13, Summary. 11.1 and 11.12 added in the gap pass. The SoftHSM2 example above is original.
