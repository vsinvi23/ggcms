# 07 - SSL/TLS certificates and certificate validation

## Why it matters
A TLS handshake is only as trustworthy as the certificate check. Encryption to the wrong party is worthless, and disabled or sloppy verification (`InsecureSkipVerify`, trust-all managers) is one of the most common production TLS flaws. This document covers what a server certificate contains, how clients validate it, and the types and validation levels you will see. Deeper PKI topics (CA hierarchy, issuance, lifecycle, revocation operations) are in the PKI module `../07-PKI-and-Certificates/`.

## Core ideas
- **Digital certificate**: an X.509 v3 structure binding a public key to an identity, signed by a Certificate Authority (CA). Distributed as DER or PEM (base64 of DER).
- **"SSL certificate"**: everyday name for a TLS certificate. SSL is obsolete (SSL 3.0 prohibited, RFC 7568); the protocol in use is TLS, but the certificate type is the same.
- **Chain of trust**: leaf (end-entity) certificate, signed by an intermediate CA, signed by a root CA held in the client's trust store.
- **Trust anchor**: a root (or directly trusted) certificate in the trust store.

Main X.509 fields:

| Field | Purpose |
|---|---|
| Version | Format version (v3) |
| Serial number | Unique per CA |
| Signature algorithm | How the CA signed (for example `sha256WithRSAEncryption`, ECDSA-with-SHA256) |
| Issuer | The CA |
| Validity | `notBefore` and `notAfter` |
| Subject | Entity named (do not rely on it for hostnames) |
| Subject Public Key Info | The public key and its algorithm |
| Signature | The CA's signature over the to-be-signed certificate |

Important extensions:

| Extension | Purpose |
|---|---|
| Subject Alternative Name (SAN) | DNS names, IP addresses, emails the certificate is valid for. The only field used for hostname matching |
| Basic Constraints | `CA:TRUE/FALSE`, path-length limit |
| Key Usage | Permitted operations: digitalSignature, keyEncipherment, keyAgreement, keyCertSign, cRLSign |
| Extended Key Usage (EKU) | Application purpose: `serverAuth` (1.3.6.1.5.5.7.3.1), `clientAuth` (...3.2), `codeSigning`, `emailProtection` |
| Authority Information Access (AIA) | Where to fetch the issuer certificate (CA Issuers) and the OCSP responder |
| CRL Distribution Points | Where the CRL is published |
| Name Constraints | Limits names a CA may issue |
| SCTs (embedded) | Certificate Transparency proofs |

**Validation levels** (CA vetting depth):

| Level | What the CA verifies | Typical use |
|---|---|---|
| Domain Validated (DV) | Control of the domain only (minutes, automated, for example ACME) | Most sites, APIs |
| Organization Validated (OV) | Plus the legal existence of the organization | Business sites |
| Extended Validation (EV) | Stricter identity vetting | Regulated or high-trust sites |

**Certificate types by names covered**: single-name; wildcard (`*.example.com`, one DNS label only, does not cover `example.com` itself or `a.b.example.com`); multi-domain/SAN (several unrelated names).

> **Note (source conflict):** `Understanding SSL Certificates for Secure Web Connections.md` says EV is recognisable by a green address bar, "visible only in Internet Explorer". Modern browsers (Chrome, Firefox, Safari) no longer show a distinct EV indicator, so EV gives users no visible signal; its value is in the vetting only. The same page lists Symantec SSL as a popular CA; Symantec's CA business was acquired by DigiCert after browsers distrusted its legacy roots (2018), and GeoTrust, Thawte and RapidSSL are now DigiCert brands. It also says a single-name certificate can cover "a domain or IP"; publicly trusted IP-address certificates are uncommon, so check CA policy.

## How it works
Client-side validation of a server certificate (RFC 5280 path validation plus RFC 9525 name matching):

1. **Build a path** from the leaf through intermediates (sent by the server, or fetched from AIA) to a trusted root. Servers must send the leaf plus intermediates, not the root.
2. **Verify each signature** with the issuer's public key; reject weak algorithms (MD5, SHA-1 signatures).
3. **Check validity** (`notBefore <= now <= notAfter`) for every certificate in the path.
4. **Check constraints**: `CA:TRUE` for every non-leaf, path-length limits, name constraints, Key Usage (`keyCertSign` for CAs; `digitalSignature` for TLS 1.3 server keys) and EKU (`serverAuth` for servers, `clientAuth` for mTLS clients).
5. **Match the hostname** (RFC 9525, which obsoletes RFC 2818): compare the requested name to `subjectAltName` entries. The Common Name is ignored. One `*` is allowed only as the complete leftmost label and matches exactly one label. IP addresses must match `iPAddress` SAN entries, not `dNSName`.
6. **Check revocation** (below).
7. **Verify possession of the private key**: in TLS 1.3 the server's CertificateVerify signature over the transcript must verify with the leaf's public key (see `06-tls-13-handshake-and-records.md`).

**Revocation options**

| Mechanism | How | Notes |
|---|---|---|
| CRL (RFC 5280) | Periodically downloaded list of revoked serials | Can be large; browsers use compressed aggregates (Mozilla CRLite, Chrome CRLSets) |
| OCSP (RFC 6960) | Per-certificate online query | Extra latency and privacy leak; most clients soft-fail when the responder is down, which weakens it |
| OCSP stapling (RFC 6066 section 8) | Server fetches and presents its signed OCSP response in the handshake (`status_request`) | Fixes latency and privacy; clients verify freshness |
| Must-Staple (RFC 7633) | Certificate extension requiring a staple | Hard-fail if absent; rarely deployed |
| Short-lived certificates | Expire in days instead of revoking | Common cloud-native approach |

[added background] Public certificate lifetimes are being reduced by the CA/Browser Forum (maximum 200 days from March 2026, 100 days from March 2027, 47 days from March 2029), which pushes everyone toward ACME automation. Some CAs have also reduced or dropped OCSP in favour of CRLs; check your CA's current policy.

**Mutual TLS (mTLS).** The server sends `CertificateRequest`; the client presents a certificate and proves key possession. The server checks: issuer in a *client* trust store, `clientAuth` EKU, key usage, validity, revocation, and maps the SAN or subject to an identity. Use a private CA for client certificates, not the public WebPKI trust store, otherwise anyone with a DV certificate for any domain could authenticate.

| Purpose | Certificate |
|---|---|
| HTTPS website | Server certificate (`serverAuth`) |
| API client authentication / mutual TLS | Client certificate (`clientAuth`) plus server certificate |

**Pinning.** Pin the SHA-256 of the SubjectPublicKeyInfo (not the whole certificate) so renewals with the same key keep working; always ship a backup pin. HTTP Public Key Pinning (HPKP) is deprecated and removed from browsers; pin only in applications you control (mobile apps, internal clients) [per source]. Certificate Transparency (RFC 6962 / RFC 9162) lets domain owners detect mis-issued certificates by monitoring public logs.

## Example
Inspect and verify with OpenSSL:

```bash
# Chain, negotiated protocol, OCSP staple
openssl s_client -connect example.com:443 -servername example.com -showcerts -status </dev/null

# Dump fields and extensions of a PEM certificate
openssl x509 -in cert.pem -noout -text

# Verify a chain and hostname locally
openssl verify -CAfile root.pem -untrusted intermediates.pem leaf.pem
openssl verify -CAfile root.pem -untrusted intermediates.pem -verify_hostname app.example.com leaf.pem
```

Go client with correct verification (system roots, explicit server name):

```go
pool, err := x509.SystemCertPool()
if err != nil { log.Fatal(err) }
cfg := &tls.Config{
	MinVersion: tls.VersionTLS12,
	RootCAs:    pool,
	ServerName: "api.example.com", // used for SNI and hostname verification
}
conn, err := tls.Dial("tcp", "api.example.com:443", cfg)
```

Go: to trust an internal CA, load its PEM with `pool.AppendCertsFromPEM(...)`. Java: use the default `SSLContext`/`HttpClient` (verifies chain and hostname); for raw `SSLSocket` or `SSLEngine` set `SSLParameters.setEndpointIdentificationAlgorithm("HTTPS")` or hostname checking is not performed.

SPKI pin check (Go), used from `tls.Config.VerifyConnection` in addition to normal verification:

```go
func verifyPin(cs tls.ConnectionState, pinB64 string) error {
	sum := sha256.Sum256(cs.PeerCertificates[0].RawSubjectPublicKeyInfo)
	if base64.StdEncoding.EncodeToString(sum[:]) != pinB64 {
		return errors.New("SPKI pin mismatch")
	}
	return nil
}
```

### mTLS and pin rotation details from handbook 04 sections G and K.1 (added by GAP-CRY)
- **Identity lives in the SAN**, not the subject DN: `DNSName` for DNS-named services, `URI` for SPIFFE IDs (`spiffe://trust-domain/path`), `IPAddress` only if unavoidable. After the chain verifies, the server must compare the peer's SAN to the expected identity.
- **Separate trust per environment.** Use a different client-cert CA for prod, staging and dev. Reusing one client CA across environments turns a leaked dev client certificate into prod access (the source calls this the commonest "low-severity-until-it-isn't" mistake).
- Go server shape: `ClientAuth: tls.RequireAndVerifyClientCert`, `ClientCAs` set to the internal client CA pool, `MinVersion: tls.VersionTLS13`, and a `VerifyConnection` callback that checks the URI SAN. Java: `SSLParameters.setNeedClientAuth(true)` on the server (`setWantClientAuth` only requests one), with a truststore holding only the client CA.

> **Note (source conflict):** the source's Go `VerifyConnection` accepts any `spiffe://corp.example/...` URI (it checks only scheme and host, i.e. trust domain). That admits every workload in the domain; authorise a specific SPIFFE ID or path prefix. The source also says mTLS is "replay-proof" because each handshake binds a fresh key share; more precisely, the handshake signature is bound to the transcript, but the authorisation decision still needs the checks above.

- **Safe pin rotation for apps** (source K.1): pin SPKI hashes for current, next and an offline emergency-backup key. Ship an app version trusting {current, next}; wait for most of the installed base to update (source suggests about 95%, measured by analytics); switch the server key; later ship a version trusting {next, emergency}. The source gives three-month gaps. Without the emergency key, a key compromise plus slow app-store rollout is a fleet-wide outage. Server-side kill switches for pinning weaken the protection; use only with review.

## Pitfalls and misconceptions
- `InsecureSkipVerify: true`, trust-all `X509TrustManager`, `verify=False`: disables authentication, so any attacker certificate is accepted. Fix by trusting a specific CA bundle (create a dev CA for dev/test); fail CI on these patterns.
- Hostname verification skipped for "internal IPs" or in mTLS: a mis-issued or stolen certificate from a trusted CA then impersonates any backend.
- Using the Common Name: ignored by modern clients; always set SAN.
- Server not sending the intermediate: some clients fetch via AIA, many (embedded, Java in some setups) fail.
- Wildcard certificate sprawl: one key on many hosts widens the blast radius.
- Self-signed certificates in production without distributing them as trust anchors; use a private CA with short-lived leaves.
- Same private key in dev, staging and prod.
- OCSP soft-fail with no monitoring: failures go unnoticed.
- Believing the padlock means the site is trustworthy: it means the connection is encrypted to the named domain.

## Interview questions
1. **What does a client check when validating a server certificate?** Chain to a trusted root, signatures, validity, constraints and EKU, hostname against SAN, revocation, plus proof of key possession in the handshake.
2. **Why is the Common Name ignored?** RFC 9525 (and earlier practice) uses SAN only; CN is ambiguous and was abused.
3. **DV vs OV vs EV?** Level of identity vetting: domain control only; plus organisation; plus stricter checks. All give the same encryption.
4. **OCSP vs CRL vs stapling?** CRL is a bulk list, OCSP a per-certificate online query, stapling lets the server attach a fresh signed OCSP response to avoid client latency and privacy leaks.
5. **What does mTLS add and what must the server check?** Client authentication; issuer in the client trust store, `clientAuth` EKU, validity, revocation, identity mapping.

## Recap
- Hostnames come from SAN; CN is ignored; wildcard covers exactly one label.
- Validation = path, signatures, dates, constraints/EKU, name, revocation, proof of key.
- DV/OV/EV differ in vetting, not in cryptographic strength.
- Send leaf plus intermediates; never the root.
- Use a private CA and trust store for client certificates.
- Never disable verification; trust a specific CA bundle instead.
- Short-lived certificates and automation (ACME) replace most revocation pain.

## Sources
- `Understanding SSL Certificates for Secure Web Connections.md` (full; sections "What are SSL certificates", "validation level", "Types of SSL certificates").
- `Certificate.txt` (full; generic study notes on X.509 fields, EKU, SAN, AIA, CRL/OCSP, mTLS; not a personal certificate).
- `Cryptography_Engineering_Handbook/04_tls.md` sections G (mTLS), H (certificate validation, revocation, SPKI pinning), O.3-O.9 (anti-patterns); key sections.
- `TLS13_Deep_Technical_Guide.docx` sections 11-13.
- CA/Browser Forum lifetime schedule, CRLite/CRLSets note, and EV UI note are [added background].
