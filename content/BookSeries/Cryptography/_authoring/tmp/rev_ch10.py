import sys, io
P = r"C:/Vivek/Personal/Serenya/Project/CMS/gocms/content/BookSeries/Cryptography/book1/ch10.html"
s = io.open(P, encoding="utf-8").read()
R = []
def r(old, new, n=1):
    R.append((old, new, n))

# 1 epigraph
r('''<p class="epigraph">"A certificate is a promise with a date on it. The date is the part everybody forgets." — Diego Alvarez, 00:33, Black Friday</p>''',
  '''<p class="epigraph">"Reminder 4 of 4: *.nexashop.example expires in 1 day. Renew now to avoid service interruption." <br>— subject line, shared mailbox, 25 November. Unopened.</p>''')

# 2 opening dialogue
r('''  <div class="line"><div class="who diego">DA</div><div class="say"><b class="name">Diego</b>Clients are getting <code>certificate_expired</code>. That can't be right. Renewal is automated.</div></div>
  <div class="line"><div class="who marcus">MO</div><div class="say"><b class="name">Marcus</b>Everything is, except this one. It was bought by hand''',
  '''  <div class="line"><div class="who marcus">MO</div><div class="say"><b class="name">Marcus</b>Automated for everything except this one. It was bought by hand''')

# 3 swear joke
r('''said a word that does not belong in a book, and changed one line''', '''muttered something in Spanish, and changed one line''')
r('''TLS 1.3 had done exactly what Chapter 9 said it would do''', '''TLS 1.3 had done what Chapter 9 said it would do''')

# 4 fig discussion opener
r('''<p class="fig-discussion">Look at the officer's checklist, because it is the same checklist your TLS library runs, in roughly the same order.''',
  '''<p class="fig-discussion">The officer's checklist is the same one your TLS library runs, in roughly the same order.''')

# 5 Priya smile
r('''<p>Priya smiled the smile of someone who has been waiting for a question. "The CA's most important key''',
  '''<p>Priya capped the marker. "'On a server' is the one answer I was hoping you wouldn't give. The CA's most important key''')

# RA sentence after intermediate paragraph
r('''If the intermediate is compromised, the root revokes it and signs a new one, and the root itself never had to come out of the safe."</p>''',
  '''If the intermediate is compromised, the root revokes it and signs a new one, and the root itself never had to come out of the safe."</p>
<p>"And who checks that the person asking for a certificate really runs the domain?" Kabir asked. "Sometimes the CA itself, sometimes a separate <strong>registration authority</strong>, an RA," Priya said. "The RA vets the request and tells the CA to sign. It holds no signing key, which is the point: the people talking to customers are not the people holding the stamp."</p>''')

# 6 fig 10.2 title / caption
r('''<title id="t10-2">Chain of trust as three nested wax seals</title>''', '''<title id="t10-2">Chain of trust: a root in a safe, an issuing desk, and the leaves it signs</title>''')
r('''<span class="fig-num">Figure 10.2</span> Three seals, two signatures.''', '''<span class="fig-num">Figure 10.2</span> Three certificates, two signatures.''')
r('''Browsers on laptops quietly fetched the missing intermediate''', '''Browsers on laptops fetched the missing intermediate''')

# 7 AIA row
r('''("CA Issuers") and, historically, the OCSP responder URL''', '''("CA Issuers") and, where the CA still runs one, the OCSP responder URL''')
r('''but the shape is exactly what you will see''', '''but the shape is what you will see''')

# Java fix in hostname tab
r('''several older HTTP clients validate the chain and then leave the name check to you.</p>''',
  '''several older HTTP clients validate the chain and then leave the name check to you. In Java the fix is one line before the handshake: <code>SSLParameters p = socket.getSSLParameters(); p.setEndpointIdentificationAlgorithm("HTTPS"); socket.setSSLParameters(p);</code></p>''')
r('''which is exactly why it gets forgotten''', '''which is why it gets forgotten''')

# 8 chain doctor
r('''runs the checks in one plausible order (roughly Go's).''', '''runs the checks in one plausible order (the order of the stepper above, which follows RFC 5280's description rather than any one library).''')
r('''fixing the first error often reveals a second one hiding behind it, exactly as the missing intermediate''', '''fixing the first error often reveals a second one hiding behind it, as the missing intermediate''')

# 9 fig 10.4 attack label
r('''<text x="590" y="62" class="d-attack-text">no path to anchor ✗</text>''', '''<text x="606" y="53" text-anchor="end" class="d-attack-text">no path to anchor ✗</text>''')

# 10 fig 10.5 short-lived label
r('''<text x="40" y="350" class="d-label">Short-lived</text>''', '''<text x="40" y="350" class="d-label">Short-</text><text x="40" y="366" class="d-label">lived</text>''')

# 11 Must-Staple
r('''Let's Encrypt stopped honouring Must-Staple in 2025.''', '''Let's Encrypt stopped issuing Must-Staple certificates in 2025, months before it switched off OCSP altogether.''')

# 12 397-day
r('''The NexaShop wildcard was one of the last 397-day certificates anybody could buy.''', '''The NexaShop wildcard was one of the last generation of 397-day certificates.''')

# Merkle tree definition
r('''The logs are built as Merkle trees, so anyone can verify that a log hasn't quietly removed or rewritten an entry.''',
  '''The logs are built as <strong>Merkle trees</strong>: every entry is hashed, pairs of hashes are hashed together, and so on up to a single root hash that the log signs. Change or remove one entry and the root changes, so anyone holding an old signed root can check that a log hasn't removed or rewritten anything.''')
r('''a CA cannot mis-issue quietly''', '''a CA cannot mis-issue in secret''')
r('''The third tells a CA where to report a request it refused. CAA limits who may issue; CT shows who did. You want both.</p>''',
  '''The third tells a CA where to report a request it refused. CAA limits who may issue, and CT shows who did.</p>''')

# 21 two-tier
r('''<h3 id="mini-ca" class="toc">Cutting a key: a three-tier PKI in sixty lines</h3>''', '''<h3 id="mini-ca" class="toc">Cutting a key: a two-tier PKI in sixty lines</h3>''')
r('''<p>The code below builds a miniature version of NexaSphere's internal hierarchy: a root, an issuing CA''',
  '''<p>The code below builds a miniature two-tier version of NexaSphere's internal hierarchy (two CA levels, three certificates): a root, an issuing CA''')

# 15 mTLS sentence + SPIFFE
r('''if you trusted public roots for client authentication, anyone with a free DV certificate for any domain could connect.''',
  '''if you trusted public roots for client authentication, anyone who could get a publicly trusted certificate for any domain could have connected. Public CAs have since been removing <code>clientAuth</code> from TLS certificates (see the Expert corner), but that was never the protection to rely on.''')
r('''it is usually a URI SAN holding a SPIFFE ID such as''', '''it is usually a URI SAN holding a <strong>SPIFFE ID</strong>, a standard URI naming format for workloads (trust domain, then a path), such as''')

# 26 Go internalClient
r('''	return &amp;http.Client{
		Timeout: 10 * time.Second,
		Transport: &amp;http.Transport{TLSClientConfig: &amp;tls.Config{
			RootCAs:    pool,             // only the internal root
			MinVersion: tls.VersionTLS13, // hostname comes from the request URL
		}},
	}, nil''',
  '''	tr := http.DefaultTransport.(*http.Transport).Clone() // keep proxy, HTTP/2, timeouts
	tr.TLSClientConfig = &amp;tls.Config{
		RootCAs:    pool,             // only the internal root
		MinVersion: tls.VersionTLS13, // hostname comes from the request URL
	}
	return &amp;http.Client{Timeout: 10 * time.Second, Transport: tr}, nil''')

# 17 cert-manager definition at first use
r('''are usually driven through their own APIs or cert-manager issuer plugins rather than ACME.</p>''',
  '''are usually driven through their own APIs or cert-manager issuer plugins rather than ACME. (<strong>cert-manager</strong> is the Kubernetes add-on that requests and renews certificates and stores them as Secrets; NexaSphere's setup comes below.)</p>''')

# enrollment protocols
r('''<h3 id="acme" class="toc">ACME: how a robot proves it owns a domain</h3>''',
  '''<h3 id="acme" class="toc">ACME: how a robot proves it owns a domain</h3>
<p>Several enrollment protocols exist for asking a CA for a certificate automatically: ACME for web servers, EST (RFC 7030) and SCEP (RFC 8894) mostly for devices and enterprise endpoints, and CMP (RFC 9810) in telecom and industrial PKIs. For anything that speaks HTTPS, ACME is the one to know.</p>''')

# 22 fig 10.8
r('''data-tip="cert-manager in the NexaEdge cluster. Holds the ACME account key."''', '''data-tip="cert-manager in the NexaEdge cluster, after Black Friday. Holds the ACME account key."''')
r('''<text x="313" y="90" text-anchor="middle" class="d-key-text">1 newOrder *.nexashop.example (JWS)</text>''', '''<text x="313" y="90" text-anchor="middle" class="d-key-text">1 newOrder api.nexashop.example (JWS)</text>''')
r('''3 TXT _acme-challenge.nexashop.example = b64url(SHA-256(keyAuthorization))''', '''3 TXT _acme-challenge.api.nexashop.example = b64url(SHA-256(keyAuthorization))''')
r('''<span class="fig-num">Figure 10.8</span> An ACME dns-01 issuance for the NexaShop wildcard.''', '''<span class="fig-num">Figure 10.8</span> An ACME dns-01 issuance for <code>api.nexashop.example</code>, as cert-manager runs it after Black Friday.''')
r('''and quietly throws away half the benefit''', '''and throws away half the benefit''')
r('''Step 9 is where the Black Friday deploy went wrong. The client downloaded the full chain, and a human copied only the leaf.''',
  '''On Black Friday night step 9 was a human running <code>scp</code>, who copied <code>cert.pem</code> instead of <code>fullchain.pem</code>. cert-manager writes <code>tls.crt</code> with the full chain.''')

# 27 ARI
r('''new key per renewal, ARI honoured;''', '''new key per renewal, ARI honoured where the ACME client supports it;''')

# 23 monitoring
r('''Alerts are tiered (warn at 21 days, page at 7) because a dashboard that shouts about certificates a year out teaches people to ignore it.</p>''',
  '''Alerts are tiered (warn at 21 days, page at 7) because a dashboard that shouts about certificates a year out teaches people to ignore it.</p>
<p>Chapter 9's CADR-B1-09 had already promised expiry alerts, and they did exist. But they read cert-manager's inventory, and a certificate bought by hand and copied onto NexaEdge was never in it. So this monitor looks at what endpoints actually serve, whatever issued it. Kabir also dropped the 30-day tier: a 90-day certificate renewed at two thirds of its life sits at exactly 30 days on its renewal day, so a 30-day alert fires on every healthy certificate.</p>''')

# 24 python certmon
r('''import datetime as dt
import socket
import ssl
import sys
from cryptography import x509

WARN_DAYS = 21

def check_endpoint(host: str, port: int = 443) -&gt; int:
    ctx = ssl.create_default_context()        # system roots, hostname check ON''',
  '''import argparse
import datetime as dt
import socket
import ssl
import sys
from cryptography import x509

WARN_DAYS, PAGE_DAYS = 21, 7

def check_endpoint(host: str, port: int = 443, cafile: str | None = None) -&gt; int:
    # cafile=None: system roots. cafile=path: ONLY that CA (internal or lab endpoints).
    ctx = ssl.create_default_context(cafile=cafile)   # hostname check stays ON''')
r('''    status = "WARN" if left.days &lt; WARN_DAYS else "OK"
    print(f"{status} {host}: expires {leaf.not_valid_after_utc:%Y-%m-%d %H:%M} UTC "
          f"({left.days} days)")
    return 1 if status == "WARN" else 0

if __name__ == "__main__":
    sys.exit(max((check_endpoint(h) for h in sys.argv[1:]), default=0))''',
  '''    status = ("CRITICAL" if left.days &lt; PAGE_DAYS
              else "WARN" if left.days &lt; WARN_DAYS else "OK")
    print(f"{status} {host}: expires {leaf.not_valid_after_utc:%Y-%m-%d %H:%M} UTC "
          f"({left.days} days)")
    return {"OK": 0, "WARN": 1, "CRITICAL": 2}[status]

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="TLS certificate expiry monitor")
    ap.add_argument("hosts", nargs="+")
    ap.add_argument("--port", type=int, default=443)
    ap.add_argument("--cafile", help="trust only this CA bundle instead of system roots")
    args = ap.parse_args()
    sys.exit(max(check_endpoint(h, args.port, args.cafile) for h in args.hosts))''')

# Go checkEndpoint
r('''// imports: crypto/tls, crypto/x509, errors, fmt, net, time
const warnAfter = 21 * 24 * time.Hour

func checkEndpoint(host string) error {
	dialer := &amp;net.Dialer{Timeout: 5 * time.Second}
	conn, err := tls.DialWithDialer(dialer, "tcp", net.JoinHostPort(host, "443"),
		&amp;tls.Config{ServerName: host, MinVersion: tls.VersionTLS12})''',
  '''// imports: crypto/tls, crypto/x509, errors, fmt, net, os, time
const warnAfter = 21 * 24 * time.Hour

// rootsPath "" means system roots; otherwise trust only the CAs in that PEM file.
func checkEndpoint(host, port, rootsPath string) error {
	cfg := &amp;tls.Config{ServerName: host, MinVersion: tls.VersionTLS12}
	if rootsPath != "" {
		pemBytes, err := os.ReadFile(rootsPath)
		if err != nil {
			return fmt.Errorf("CRITICAL cannot read %s: %w", rootsPath, err)
		}
		pool := x509.NewCertPool()
		if !pool.AppendCertsFromPEM(pemBytes) {
			return fmt.Errorf("CRITICAL no certificates in %s", rootsPath)
		}
		cfg.RootCAs = pool
	}
	dialer := &amp;net.Dialer{Timeout: 5 * time.Second}
	conn, err := tls.DialWithDialer(dialer, "tcp", net.JoinHostPort(host, port), cfg)''')

# 25 rust comment
r('''// None means already expired''', '''// None: expired or not yet valid''')

# 19 pinning
r('''<li>Pre-generate the next key before you need it. The app already trusts it, so when the endpoint rotates, installed copies keep working. Then ship a release that trusts {next, backup}, generate a new "next", and repeat. Each step waits until most of the installed base has updated.</li>''',
  '''<li>Pre-generate the next key before you need it. The app already trusts it, so when the endpoint rotates, installed copies keep working. Then ship a release that trusts {next, backup}, generate a new "next", and repeat. Each step waits until about 95% of the installed base runs a release that knows the new key; app-store adoption curves have long tails.</li>''')
r('''<li>Keep normal validation on. A pin is an extra check, not a replacement.</li>
</ul>''',
  '''<li>Keep normal validation on. A pin is an extra check, not a replacement.</li>
</ul>
<p>In Go the check fits in <code>VerifyConnection</code>, which runs only after normal chain and hostname verification have passed:</p>
<div class="callout edu"><span class="ct">Educational code — pin set shown as placeholders</span><p>Load real pins from configuration you ship with the app, and keep the backup pin's private key offline.</p></div>
<pre><code class="language-go">// imports: crypto/sha256, crypto/tls, encoding/base64, errors
var spkiPins = map[string]bool{ // base64(SHA-256(SubjectPublicKeyInfo))
	"CURRENT_PIN_BASE64=": true, "NEXT_PIN_BASE64=": true, "BACKUP_PIN_BASE64=": true,
}

func checkPins(cs tls.ConnectionState) error {
	sum := sha256.Sum256(cs.PeerCertificates[0].RawSubjectPublicKeyInfo)
	if spkiPins[base64.StdEncoding.EncodeToString(sum[:])] {
		return nil
	}
	return errors.New("server key does not match any pinned SPKI")
}
// cfg := &amp;tls.Config{VerifyConnection: checkPins}   // chain + name already verified</code></pre>''')

# 14 root programs: Entrust + clientAuth
r('''Chrome stopped trusting new certificates from Entrust's roots issued after 31 October 2024, citing compliance failures.''',
  '''Chrome 131 and later stopped trusting TLS certificates chaining to Entrust's roots whose earliest SCT is dated after 11 November 2024, citing a long pattern of compliance failures.''')
r('''Root programs also keep tightening what a public TLS certificate may be used for. At the time of writing, policy is pushing public CAs toward hierarchies dedicated to server authentication, and several have stopped including the <code>clientAuth</code> EKU in TLS certificates. If any partner integration uses a publicly issued server certificate as a client certificate, it is living on borrowed time.''',
  '''Root programs also keep tightening what a public TLS certificate may be used for. The Chrome Root Program now requires hierarchies dedicated to server authentication, with new subordinate CAs held to that rule from 15 June 2026. Let's Encrypt removed <code>clientAuth</code> from its default profile on 11 February 2026 and retired its last profile that offered it on 8 July 2026, and other public CAs have done the same. If any partner integration still uses a publicly issued server certificate as a client certificate, it will stop working at its next renewal.''')

# 30 calendar punchline
r('''The striking thing about the NexaShop outage is how ordinary the broken link was. It wasn't an exotic attack. It was a calendar. The robot''',
  '''The striking thing about the NexaShop outage is how ordinary the broken link was: a calendar reminder sent to an inbox nobody read. The robot''')

# 28 lab
r('''<h2 id="lab">Lab LAB-B1-10: build, break and monitor a mini PKI</h2>
<p><span class="tag est">Established practice</span> <strong>Type:</strong> Build / Attack / Defend · <strong>Languages:</strong> Python, Go, Rust (optional) · <strong>Environment:</strong> your laptop plus the CryptoRange-lite containers from Appendix C · <strong>Time:</strong> about two hours.</p>
<p><strong>Goal.</strong> Create a three-tier PKI,''',
  '''<h2 id="lab">Lab LAB-B1-10: private CA, broken chains and ACME automation</h2>
<p><span class="tag est">Established practice</span> <strong>Type:</strong> Build / Attack / Defend · <strong>Languages:</strong> Python, Go, Bash (Rust optional) · <strong>Environment:</strong> your laptop plus the CryptoRange-lite containers from Appendix C, started with <code>docker compose --profile ch09 --profile ch10 up -d --build</code> (this lab reuses Chapter 9's <code>b1-09-edge</code> server and <code>mitm</code> proxy alongside <code>step-ca</code>) · <strong>Time:</strong> about two hours.</p>
<p><strong>Goal.</strong> Create a two-tier PKI,''')
r('''  <li><label><input type="checkbox"> Serve <code>leaf.pem</code> (only) from the CryptoRange <code>edge-lite</code> container, connect with <code>curl --cacert root.pem</code>, then switch to <code>fullchain.pem</code> and connect again. Explain the difference in one sentence.</label></li>
  <li><label><input type="checkbox"> In CryptoRange, start the interception proxy between <code>partner-client-lite</code> and <code>edge-lite</code>. Run the client with verification on (expect a failure naming an unknown issuer), then with the lab's <code>VERIFY=false</code> flag (expect success and readable traffic in the proxy). Write down what an attacker would have seen.</label></li>
  <li><label><input type="checkbox"> Replace the lab client's <code>VERIFY=false</code> path with a client that trusts only <code>root.pem</code>, in Python or Go. Show the interception now fails and the real server works.</label></li>
  <li><label><input type="checkbox"> Run the expiry monitor (any language) against <code>edge-lite</code> and against <code>fullchain.pem</code> on disk; reissue the leaf with 10 days' validity and confirm it prints WARN.</label></li>''',
  '''  <li><label><input type="checkbox"> Mount <code>leaf.pem</code> (only) and its key in place of the lab certificate in <code>b1-09-edge</code> (Appendix C shows where it reads them), restart it, and connect with <code>curl --cacert root.pem --resolve api.nexashop.example:8443:127.0.0.1 https://api.nexashop.example:8443/</code>. Switch to <code>fullchain.pem</code> and connect again. Explain the difference in one sentence.</label></li>
  <li><label><input type="checkbox"> Send the same request through the <code>mitm</code> proxy: add <code>--proxy http://127.0.0.1:8080</code>. With <code>--cacert root.pem</code> curl refuses mitmproxy's certificate (unknown issuer). Repeat with <code>-k</code>, which turns verification off, and watch the request appear in clear in the mitmweb UI at <code>http://127.0.0.1:8081</code>. Write down what an attacker would have seen.</label></li>
  <li><label><input type="checkbox"> Write the same request in Python or Go, first with verification off (<code>verify=False</code> / <code>InsecureSkipVerify</code>), then with a client that trusts only <code>root.pem</code>. Show that the interception now fails and the real server works.</label></li>
  <li><label><input type="checkbox"> Run the expiry monitor against the edge with <code>--cafile root.pem --port 8443</code> and against <code>fullchain.pem</code> on disk. Your seven-day leaf prints CRITICAL, because it starts inside the paging window; note in one sentence why 7-day internal certificates need a different alert (renewal failed) rather than days left. Reissue the leaf with 15 days' validity and confirm it prints WARN.</label></li>
  <li><label><input type="checkbox"> Bootstrap the <code>step</code> CLI against <code>step-ca</code> (<code>step ca bootstrap --ca-url https://localhost:9000 --fingerprint &lt;fp&gt;</code>, fingerprint from <code>docker compose logs step-ca</code>), issue a two-hour certificate with <code>step ca certificate localhost lab.crt lab.key --not-after 2h</code>, and run the file monitor on it every ten minutes. Then renew it with <code>step ca renew lab.crt lab.key</code> and watch the days-left value reset.</label></li>''')
r('''$ python certmon.py edge-lite.cryptorange.local
WARN edge-lite.cryptorange.local: expires 2026-12-15 09:12 UTC (9 days)''',
  '''$ python certmon.py --cafile root.pem --port 8443 api.nexashop.example   # hosts entry -&gt; 127.0.0.1
WARN api.nexashop.example: expires 2026-12-19 09:12 UTC (14 days)''')

# 29 closing scene
r('''Priya opened the partner-reports repository on the big screen, looking for something else, and scrolled. She stopped on a file called <code>nexa_jwt.py</code>,''',
  '''Priya opened partner-integration-svc on the big screen, looking for something else, and scrolled. She stopped on a file called <code>nexa_jwt.py</code>, the token verifier that partner-reports and the carrier refund endpoints both call,''')
r('''I saw what Priya was looking at. <code>nexa_jwt.py</code>, in partner-reports. Git blame says your second month.''',
  '''I saw what Priya was looking at. <code>nexa_jwt.py</code>, in partner-integration-svc. The thing partner-reports calls. Git blame says your second month.''')

for old, new, n in R:
    c = s.count(old)
    if c != n:
        print("COUNT", c, "FOR:", old[:90]); sys.exit(1)
    s = s.replace(old, new)
io.open(P, "w", encoding="utf-8", newline="\n").write(s)
print("ok", len(R))
