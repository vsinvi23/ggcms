# Mobile and IoT cryptography: hardware keys, attestation, secure boot

## Why it matters
On a phone or a device, the attacker may hold the hardware. Keys must live in hardware-backed stores, identity must be provable, and firmware must be signed with rollback protection. The platform APIs are easy to misuse in ways that silently drop you back to software keys.

## Core ideas
- **Android Keystore / StrongBox**: Keystore keys can be backed by the TEE; StrongBox is a separate secure element where available. Keys are non-exportable; apps ask the hardware to sign or decrypt.
- **iOS Keychain / Secure Enclave**: the Secure Enclave holds P-256 keys only (sign and ECDH). AES and HMAC run in app memory, typically with keys derived from an SE-held key via ECDH then HKDF.
- **Key attestation**: a certificate chain proving a key lives in hardware, with an extension (OID `1.3.6.1.4.1.11129.2.1.17`) listing properties including `attestationSecurityLevel` (0 Software, 1 TEE, 2 StrongBox).
- **App attestation**: Play Integrity (Android), App Attest / DeviceCheck (Apple). They tell the server the request came from a genuine app on a genuine device. They are signals, not proof.
- **Pinning**: restricting which server keys the app accepts. Pin the SPKI hash, always include a backup pin, and have a remote rotation plan.
- **IDevID / LDevID (IEEE 802.1AR)**: factory identity versus operator-issued identity of a device. **BRSKI (RFC 8995)** onboards a device using a vendor-signed voucher.
- **SUIT (RFC 9019 architecture, RFC 9124 information model)**: signed firmware manifests for constrained devices.

## How it works
### Mobile
1. Generate the key inside the Keystore or Secure Enclave with usage restrictions (purpose, digest, user authentication).
2. For sensitive actions, bind use to biometrics via a `CryptoObject` (Android `BiometricPrompt`) or access-control flags (iOS). Android: `setUserAuthenticationParameters(0, AUTH_BIOMETRIC_STRONG)` means authentication per use.
3. Optionally fetch attestation, and have the backend verify the full chain to a pinned Google/Apple root **before** parsing the extension.
4. Network: Android Network Security Config and iOS ATS block cleartext; consider dropping user-installed CAs in production builds.

### IoT
```mermaid
flowchart LR
    ROM[Immutable boot ROM<br/>root public key or hash] --> BL[Bootloader verifies<br/>signature + version]
    BL --> FW[Firmware image<br/>signed, anti-rollback counter]
    FW --> APP[Application<br/>device cert + TLS/DTLS]
    MASA[Vendor MASA<br/>voucher] -.BRSKI.-> REG[Operator registrar]
    REG -.LDevID.-> APP
```
The ROM verifies the bootloader, which verifies the firmware. A monotonic counter or A/B partitions stop an attacker reinstalling old signed firmware. Constrained devices use Ed25519 or ECDSA P-256 for signatures, ChaCha20-Poly1305 where there is no AES hardware, and DTLS 1.3 (RFC 9147), OSCORE (RFC 8613) or EDHOC for transport. Library choices include mbedTLS, wolfSSL and BearSSL.

## Example
Android key generation that falls back from StrongBox correctly (Kotlin). Requesting StrongBox on a device without it throws; do not assume a silent fallback.

```kotlin
fun generateSigningKey(alias: String, strongBox: Boolean): KeyPair {
    val builder = KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_SIGN)
        .setDigests(KeyProperties.DIGEST_SHA256)
        .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1"))
        .setUserAuthenticationRequired(true)
        .setIsStrongBoxBacked(strongBox)
    val kpg = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, "AndroidKeyStore")
    kpg.initialize(builder.build())
    return kpg.generateKeyPair()
}

val key = try { generateSigningKey("tx-sign", true) }
          catch (e: StrongBoxUnavailableException) { generateSigningKey("tx-sign", false) }
// Afterwards check KeyInfo.isInsideSecureHardware via KeyFactory to learn what you actually got.
```

## Pitfalls and misconceptions
- Parsing the attestation extension without validating the chain to the pinned root gives no assurance. Also check revocation status of the attestation certs.
- Play Integrity tokens are encrypted then signed; you must decode them server-side with Google's API or decrypt with your configured keys. Verifying them like a plain OIDC ID token is wrong.
- Root or jailbreak detection is a speed bump, not a control. Never store a secret in the app on the theory that detection protects it.
- Pinning without a backup pin and a rotation channel is a self-inflicted outage. HPKP is withdrawn; use app-level pinning only.
- `ExtKeyUsageAny` in an attestation or enrollment verifier is too permissive; require the specific EKUs your manufacturer uses.
- Weak randomness on embedded devices at first boot (no entropy yet) produces duplicate keys across a fleet.

> **Note (source conflict):** Source A5.5 and the review notes disagree on RFC 9148. As I understand it, RFC 9148 is EST over CoAP (EST-coaps) and the enrollment request is still a PKCS#10 CSR. The reviewer suggests "RFC 9482" for CBOR-encoded enrolment; I cannot confirm that number. Verify before relying on this.

> **Note (source conflict):** Source text that StrongBox "falls back to TEE if unavailable" is wrong; see the code above. The reviewer is correct.

## Interview questions
1. **What can the iOS Secure Enclave do?** Hold P-256 private keys and perform ECDSA and ECDH with them. Symmetric crypto happens outside, with derived keys.
2. **Difference between key attestation and app attestation?** Key attestation proves a key is hardware-bound and what its properties are. App attestation proves app and device integrity, probabilistically.
3. **How do you stop firmware rollback?** Authenticated version counters in a monotonic store, or A/B slots with version checks in the signed manifest.
4. **What is a BRSKI voucher for?** A vendor (MASA) signed assertion that a given registrar owns a device, so zero-touch onboarding is trusted.
5. **Why pin two keys?** One backup lets you rotate without bricking clients.

## Recap
- Generate keys in hardware, restrict usage, bind to user authentication when sensitive.
- Validate attestation chains before trusting any extension data.
- Treat app attestation as a risk signal.
- Pins need backups and a rotation plan.
- Secure boot chain plus anti-rollback plus signed updates is the IoT baseline.
- Provision identity at the factory or through a vendor-signed bootstrap, then rotate operational certs.

## Sources
- `Cryptography_Engineering_Handbook/05_platform_and_secdev.md` sections A4 (Mobile), A5 (IoT/Embedded)
- `Cryptography_Engineering_Handbook/REVIEW_part3.md` Section 5 issues for A4.1, A4.6, A4.7, A5.5, A5.13
- `Developer-centric cryptography bible request.docx` ("Environment-Specific Guidance / Mobile, IoT")
