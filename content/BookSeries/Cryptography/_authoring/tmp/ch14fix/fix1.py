import sys, pathlib
p = pathlib.Path(sys.argv[1])
s = p.read_text(encoding="utf-8")
R = []
def r(old, new):
    R.append((old, new))

# --- voice: first-person asides trimmed ---
r("""<p>I have reviewed crypto wrappers in several companies with excellent coverage numbers and no negative tests at all. Coverage measures""",
  """<p>Plenty of crypto wrappers ship with excellent coverage numbers and no negative tests at all. Coverage measures""")
r("""<p>Good vectors live in documents you can cite in a code comment. These are the ones I reach for first:</p>""",
  """<p>Good vectors live in documents you can cite in a code comment. These are the usual first stops:</p>""")
r("""<p>A small warning from the author's own notes, because I tripped over it while writing this chapter:""",
  """<p>A small warning, because I tripped over it while checking my course notes for this chapter:""")
r("""<tr><td>Argon2id</td>""",
  """<tr><td>JWS ES256</td><td>RFC 7515, Appendix A.3</td><td>Verify-only: ECDSA signing is randomised, so check that the published signature verifies, not that you reproduce it. Links back to Chapter 11.</td></tr>
<tr><td>Argon2id</td>""")
r("""<p>The useful laws for an AEAD wrapper are few, and I would want every one of them in any envelope library I review:</p>""",
  """<p>The useful laws for an AEAD wrapper are few, and an envelope library should have every one of them:</p>""")
r("""The fix was the rule from the author's course notes that I would tattoo on every parser author: <em>treat envelope bytes as hostile and bounds-check every length field before you use it</em>.</p>""",
  """The fix was the rule my course notes put in bold for every parser: <em>treat envelope bytes as hostile and bounds-check every length field before you use it</em>.</p>""")
r("""<p>A checklist is a floor, not a ceiling. Its job is to stop you forgetting the obvious when you are tired, so your attention is free for the thing the checklist does not cover. In every serious crypto bug I have reviewed, the root cause was on a checklist somewhere, and the reviewer had either not used one or had ticked the box without looking.</p>""",
  """<p>Its job is to stop you forgetting the obvious when you are tired, so your attention is free for the thing the checklist does not cover. Post-mortems of serious crypto bugs keep finding the same pattern: the root cause was on a checklist somewhere, and the reviewer had either not used one or had ticked the box without looking.</p>""")
r("""<p>The author's course notes carry a 46-item checklist;""", """<p>My course notes carry a 46-item checklist;""")

# --- aphorism endings ---
r(""" so the "tidy" change would have made last month's data unreadable. A KAT is cheap insurance against your future self.</p>""",
  """ so the "tidy" change would have made last month's data unreadable.</p>""")
r("""The failure message was one line. It is hard to argue with one line.</p>""",
  """The failure message was one line, and it went straight into the PR thread.</p>""")
r("""A crypto gate that makes every build slow will be disabled "temporarily" by somebody under pressure, and temporary has a way of lasting a year.</p>""",
  """A crypto gate that makes every build slow will be disabled "temporarily" by somebody under pressure, usually the week before a launch.</p>""")
r("""Marcus fixed all three in under an hour, partly because there was nothing to argue about. Arguments in code review usually come from comments that state an opinion without a consequence.</p>""",
  """Marcus fixed all three in under an hour, partly because there was nothing to argue about.</p>""")
r("""followed by "good catch". That is the right reaction. The bug was not stupid. It was the kind of bug that every team writes, and the only defence is a test that expects refusal.</p>""",
  """followed by "good catch". Then he asked for the test to be ported to the Rust wrapper as well, before anyone had suggested it.</p>""")

# --- must_fix 1 & 2: ctx threshold, Go test name ---
r("""<p>The original #2187 had a branch in the Go <code>Seal</code> that handled an empty context by calling <code>gcm.Seal(nonce, nonce, plaintext, nil)</code>, and a matching branch in <code>Open</code> that did the same. A later refactor changed the condition to "if the context is short", and both sides kept agreeing with each other. Round trips passed. Context binding was gone for every caller that used a short context, which included the order-link tokens. <code>test_wrong_context_fails</code> fails on the first run against that code. It took Kabir four minutes to write and it found the most serious bug in the PR.</p>""",
  """<p>The original #2187 had a branch in the Go <code>Seal</code> that handled an empty context by calling <code>gcm.Seal(nonce, nonce, plaintext, nil)</code>, and a matching branch in <code>Open</code> that did the same. A later refactor changed the condition to <code>len(ctx) &lt; 32</code>, and both sides kept agreeing with each other. Round trips passed. Context binding was gone for every caller whose context was under 32 bytes, which included the 21-byte order-link context and the 19-byte refund context. The Python wrapper above never had the branch, so its test passes; its Go twin, <code>TestOpenRejectsWrongContext</code>, fails on the first run against that code. It took Kabir four minutes to write and it found the most serious bug in the PR.</p>""")
r("""[BLOCKER] envelope.go:88  Context is not authenticated when len(ctx) &lt; 16.
Impact: an order-link token can be opened under any short context, e.g. reused
as a refund token (both contexts are under 16 bytes today).
Fix: always pass header||ctx as AAD; delete the short-context branch in Seal and Open.
Test: TestEnvelopeLaws fails on main with c1=[] c2=[0x00] (seed in CI log).""",
  """[BLOCKER] envelope.go:88  Context is not authenticated when len(ctx) &lt; 32.
Impact: an order-link token can be opened under any short context, e.g. reused
as a refund token (both contexts are under 32 bytes today).
Fix: always pass header||ctx as AAD; delete the short-context branch in Seal and Open.
Test: TestOpenRejectsWrongContext; TestEnvelopeLaws shrinks to c1=[] c2=[0x00] (seed in CI log).""")

# --- must_fix 3: KATs call wrappers ---
r("""from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

from nexacrypt.webhook import webhook_tag   # our wrapper: HMAC-SHA-256(key, msg)""",
  """from nexacrypt.kdf import derive_key       # our wrapper: HKDF-SHA-256
from nexacrypt.webhook import webhook_tag   # our wrapper: HMAC-SHA-256(key, msg)""")
r("""    okm = HKDF(algorithm=hashes.SHA256(), length=42, salt=salt, info=info).derive(ikm)""",
  """    okm = derive_key(ikm, salt=salt, info=info, length=42)""")
r("""// tests/kat_ed25519.rs   (ed25519-dalek 2.x, hex 0.4)
use ed25519_dalek::{Signature, Signer, SigningKey, Verifier};""",
  """// tests/kat_ed25519.rs   (nexacrypt wraps ed25519-dalek 2.x; hex 0.4)
use ed25519_dalek::{Signature, SigningKey};
use nexacrypt::sign::{sign_refund, verify_refund}; // sign the exact bytes given, no prefix""")
r("""    let sig = signing_key.sign(b"");
    assert_eq!(hex::encode(sig.to_bytes()), SIG);

    let expected: [u8; 64] = hex::decode(SIG).unwrap().try_into().unwrap();
    assert!(signing_key
        .verifying_key()
        .verify(b"", &amp;Signature::from_bytes(&amp;expected))
        .is_ok());""",
  """    let sig: Signature = sign_refund(&amp;signing_key, b"");
    assert_eq!(hex::encode(sig.to_bytes()), SIG);

    let expected: [u8; 64] = hex::decode(SIG).unwrap().try_into().unwrap();
    assert!(verify_refund(&amp;signing_key.verifying_key(), b"", &amp;Signature::from_bytes(&amp;expected)).is_ok());""")
r("""And the tests call <em>our</em> wrapper (<code>webhook_tag</code>, <code>WebhookTag</code>) rather than the library directly, because the library already has its own KATs. What we need to pin down is the forty lines in between.</p>""",
  """And the tests call <em>our</em> wrappers (<code>webhook_tag</code>, <code>derive_key</code>, <code>WebhookTag</code>, <code>sign_refund</code>) rather than the library directly, because the library already has its own KATs. What we need to pin down is the forty lines in between. That is why the Rust wrapper signs the exact bytes it is handed: a wrapper that silently prepended a "refund:" label would no longer match RFC 8032, and the KAT would say so.</p>
<p>Why does the Rust tab use Ed25519 and not ECDSA? Ed25519 signing is deterministic, so the exact signature bytes are a fair thing to test. ECDSA is not. Go's <code>crypto/ecdsa</code> signs with a hedged nonce (random input mixed with the key and message), which is deliberately not byte-exact with RFC 6979, so an ECDSA KAT should check that the published signature <em>verifies</em> and never compare your own signature bytes with the document's.</p>""")

# --- must_fix 4: Wycheproof ivSize ---
r("""        if group["tagSize"] != 128:        # nexacrypt only ever uses 16-byte tags
            continue""",
  """        # nexacrypt only ever uses 12-byte nonces and 16-byte tags
        if group["tagSize"] != 128 or group["ivSize"] != 96:
            continue""")
r("""    except PrimitiveError:
        accepted = False""",
  """    except (PrimitiveError, ValueError):   # ValueError: pyca rejects malformed sizes itself
        accepted = False""")

# --- must_fix 5 & 8: semgrep rules ---
r("""      - pattern: hmac.new(...).digest() == $X
      - pattern: $X == hmac.new(...).digest()
""",
  """      - pattern: hmac.new(...).digest() == $X
      - pattern: $X == hmac.new(...).digest()
      - patterns:                       # digest stored in a variable first (#2187's shape)
          - pattern-either:
              - pattern-inside: |
                  $E = hmac.new(...).hexdigest()
                  ...
              - pattern-inside: |
                  $E = hmac.new(...).digest()
                  ...
          - pattern-either:
              - pattern: $E == $X
              - pattern: $X == $E

  - id: nexa-no-ecb
    languages: [python]
    severity: ERROR
    message: ECB leaks plaintext structure; use nexacrypt
    pattern: modes.ECB(...)
""")
r("""<p>Pattern rules have blind spots. The first rule misses a comparison where the digest was stored in a variable two lines earlier, unless you add a dataflow version of it. The third rule""",
  """<p>Pattern rules have blind spots. The first rule now follows a digest stored in a local variable, which is exactly the shape of the #2187 webhook code, but it still misses a digest returned from a helper function in another module, and it says nothing about <code>!=</code>. The fourth rule""")
r("""What they do not know is <em>your</em> rules: that raw AES calls belong only inside <code>internal/nexacrypt</code>, that partner webhooks must use <code>hmac.compare_digest</code>. Semgrep makes those rules cheap to write.</p>""",
  """What they do not know is <em>your</em> rules: that raw AES calls belong only inside <code>internal/nexacrypt</code>, that partner webhooks must use <code>hmac.compare_digest</code>. Semgrep makes those rules cheap to write. (The ECB rule is there because Chapter 1's order tokens were built with <code>modes.ECB()</code>, and the team wanted that mistake to be impossible to merge again.)</p>""")
r(""""The Semgrep rule would have. And the negative test""", """"The ECB rule in our Semgrep file would have. And the negative test""")

# --- must_fix 6: workflow ---
r("""    paths: ["internal/nexacrypt/**", "services/**/crypto/**", ".semgrep/**"]""",
  """    paths: ["internal/nexacrypt/**", "nexacrypt/**", "tests/**", "services/**/crypto/**", ".semgrep/**"]""")
r("""        with:
          go-version: "1.25.x"
      - name: Static rules
        run: semgrep scan --config .semgrep/crypto.yml --error""",
  """        with:
          go-version: "1.25.x"
      - uses: actions/setup-python@&lt;full-commit-sha&gt;
        with:
          python-version: "3.12"
      - name: Install test tools (pinned)
        run: pip install semgrep==&lt;pinned-version&gt; -r requirements-test.txt
      - name: Static rules
        run: semgrep scan --config .semgrep/crypto.yml --error""")
r("""      - name: Wycheproof (pinned vectors in testdata/)
        run: go test ./internal/nexacrypt/... -run Wycheproof -count=1""",
  """      - name: Wycheproof (pinned vectors in testdata/)
        run: go test ./internal/nexacrypt/... -run Wycheproof -count=1
      - name: Python KAT, negative, property and Wycheproof tests
        run: pytest tests/ -q""")
r("""<p>Note that <code>go test -fuzz</code> runs one target in one package at a time, hence two lines.""",
  """<p>Semgrep is not preinstalled on GitHub's Ubuntu runners, so it is installed at a pinned version alongside the Python test dependencies. Note that <code>go test -fuzz</code> runs one target in one package at a time, hence two lines.""")

# --- must_fix 7: defect count ---
r("""could a gate catch this next time? Two of the six #2187 findings became new automated rules.</p>""",
  """could a gate catch this next time? Two of the six #2187 findings became new static rules (the <code>==</code> comparison, and a rule that flags decrypted values passed to a logger); the other four became permanent tests in the gates.</p>""")
r("""It had not bitten anyone yet only because every production key id happened to be exactly eight characters.""",
  """It had not bitten anyone yet only because every production key id happened to be exactly eight characters. The mismatch predated #2187, so it was filed as its own ticket and is not one of the PR's six findings.""")

# --- must_fix 9: observability ---
r("""  <li><b>Compliance validation</b> is a separate track.""",
  """  <li><b>Production behaviour</b> is out of reach of any test suite. You learn it from telemetry.</li>
  <li><b>Compliance validation</b> is a separate track.""")
r("""<div class="expert"><span class="bt">Expert corner: what senior reviewers look for</span>""",
  """<p>That production point creates a real tension, and reviewers ask about it. Callers must get one generic <code>DecryptError</code>, but the on-call engineer needs to know <em>why</em> opens are failing. The answer is to keep the reason inside the service: increment a counter labelled by reason, such as <code>crypto_op_total{op="open", alg="aes256gcm", result="bad_tag|bad_header|unknown_kid"}</code>, never log plaintext, keys or full tokens, and alert when the failure rate for open or verify jumps (my course notes suggest starting at about 0.1% over five minutes and tuning from there). A sudden spike of <code>bad_tag</code> on one endpoint is what Lena's tampering, or a fuzzing attacker, looks like from the inside.</p>

<div class="expert"><span class="bt">Expert corner: what senior reviewers look for</span>""")
r("""  <li><label><input type="checkbox"> Parsers bounds-check every length field and have a fuzz target.</label></li>""",
  """  <li><label><input type="checkbox"> Decrypt and verify failures increment an internal counter labelled by reason, and an alert fires on a spike; the reason never reaches the caller.</label></li>
  <li><label><input type="checkbox"> The key id is validated against an allowlist or a strict format before any lookup, and an unknown id fails like every other error.</label></li>
  <li><label><input type="checkbox"> Parsers bounds-check every length field and have a fuzz target.</label></li>""")

# --- must_fix 12: fig 14.7 title ---
r("""A glass lantern with six panes, each labelled with a NexaSphere service, one pane cracked, glowing on a night background""",
  """A glass lantern with four panes labelled orders, payments, identity and partner, the payments pane cracked, glowing on a night background""")

# --- nice to have ---
r("""<button>Go (ECDSA P-256, P1363)</button>""", """<button>Go (ECDSA P-256, r||s)</button>""")
r("""In <code>nexacrypt</code> that is <code>aead_open(key, nonce, ct_and_tag, aad)</code> for AEAD and <code>VerifyES256(pub, msg, sig)</code> for partner signatures.</p>""",
  """In <code>nexacrypt</code> that is <code>aead_open(key, nonce, ct_and_tag, aad)</code> for AEAD and <code>VerifyES256(pub, msg, sig)</code> for partner signatures. For ECDSA, pick the Wycheproof file whose signature encoding matches yours. The <code>_p1363_</code> files use IEEE P1363 encoding: <code>r</code> and <code>s</code> as fixed-length big-endian integers, concatenated, which is the same 64-byte <code>r || s</code> layout JWS uses. The other files use DER.</p>""")
r("""<path d="M470 66 H560" class="d-flow dash"/>""", """<path d="M314 66 H560" class="d-flow dash"/>""")
r("""Five of these seven were hiding in #2187.</figcaption>""", """Five of these seven were hiding in #2187.</figcaption>""")
r("""Human review sits at the top because it is the only rung that can ask whether the design was right in the first place. Hover the rungs for one-line definitions.</p>""",
  """Human review sits at the top because it is the only rung that can ask whether the design was right in the first place. Several rungs often catch the same bug (the context bug fell to a negative test before the property test found it); the figure shows the rung built for it. Hover the rungs for one-line definitions.</p>""")
r("""If the version check produced "unsupported version" and the tag check produced "authentication failed", an attacker could tell the two apart, and distinguishable errors are how padding oracles were born.</p>""",
  """If the version check produced "unsupported version" and the tag check produced "authentication failed", an attacker could tell the two apart. For a public header byte that leaks very little, so uniform errors here are cheap hygiene. The dangerous case is an error that depends on a secret or on decrypted data (padding, which key ids exist), and that is how padding oracles were born.</p>""")
r("""If your project is open source, Google's OSS-Fuzz will run your targets continuously for free;""",
  """If your project is open source and widely used, Google's OSS-Fuzz will run your targets continuously for free once the project is accepted;""")
r("""    try:
        received = bytes.fromhex(header_sig)
    except ValueError:
        return False""",
  """    if len(header_sig) != 64:                         # strict: 32 bytes as hex, nothing else
        return False
    try:
        received = binascii.unhexlify(header_sig.encode("ascii"))
    except (ValueError, binascii.Error):              # non-ASCII or non-hex characters
        return False""")
r("""<pre><code class="language-python">import hashlib
import hmac
""", """<pre><code class="language-python">import binascii
import hashlib
import hmac
""")
r("""Python 3.12+ with <code>cryptography</code>, <code>hypothesis</code> and <code>atheris</code>,""",
  """Python 3.12+ with <code>cryptography</code> and <code>hypothesis</code>, plus <code>atheris</code> (pin a release that ships a wheel for your Python version; if none does yet, run the fuzz step in a separate 3.11 virtualenv),""")

# timing section: re-badge L3, expert box for dudect/taint
r("""<h2 id="constant-time">The bug no unit test sees: timing <span class="level l4">Level 4 · Expert</span></h2>""",
  """<h2 id="constant-time">The bug no unit test sees: timing <span class="level l3">Level 3 · Engineering</span></h2>""")
r("""You use the library's comparison function and treat any hand-written comparison loop as a review blocker. And for code that genuinely must be constant-time (inside a crypto library, or firmware for NexaLocker), you use statistical tools in the style of <b>dudect</b> (Reparaz, Balasch and Verbauwhede, 2017), which run the code on two classes of inputs many thousands of times and test whether the timing distributions differ, or taint-tracking tools that flag secret-dependent branches and memory accesses in the compiled binary. Compilers can turn careful constant-time source into branchy machine code, so the check has to look at what actually runs.</p>""",
  """You use the library's comparison function and treat any hand-written comparison loop as a review blocker. And for code that genuinely must be constant-time, you bring in specialist tools (see the Expert corner below).</p>

<div class="expert"><span class="bt">Expert corner: testing code that must be constant-time</span>
<p>Inside a crypto library, or firmware for NexaLocker, there are two families of tool. Statistical tools in the style of <b>dudect</b> (Reparaz, Balasch and Verbauwhede, 2017) run the code on two classes of inputs many thousands of times and test whether the timing distributions differ. Secret-taint tools mark the key as "secret" and flag any branch or memory address that depends on it in the compiled binary: the valgrind-based ctgrind approach, and its successors such as TIMECOP, which the SUPERCOP benchmarking project used. Compilers can turn careful constant-time source into branchy machine code, so the check has to look at what actually runs. The 2023–24 KyberSlash reports are a good reminder: several ML-KEM (Kyber) implementations divided by a constant using a secret-dependent value, and on some CPUs division time varies with its operands.</p>
</div>""")

# sources
r("""  <li>Author's course notes: Cryptography_Engineering_Handbook/06_ops_compliance_cases.md (crypto observability metrics, versioned envelopes, inventory scanning)</li>""",
  """  <li>Author's course notes: Cryptography_Engineering_Handbook/06_ops_compliance_cases.md (A6.1 crypto observability metrics, versioned envelopes, inventory scanning)</li>
  <li>Author's course notes: Cryptography_Engineering_Handbook/01_foundations.md (hedged-deterministic ECDSA in Go and why it rules out byte-exact KATs)</li>""")
r("""  <li>Reparaz, O., Balasch, J. and Verbauwhede, I. "Dude, is my code constant time?", DATE 2017.</li>""",
  """  <li>Reparaz, O., Balasch, J. and Verbauwhede, I. "Dude, is my code constant time?", DATE 2017.</li>
  <li>Jones, M., Bradley, J. and Sakimura, N. <em>RFC 7515: JSON Web Signature (JWS)</em>, IETF, 2015. Appendix A.3 (ES256 example).</li>
  <li>Bleichenbacher, D. Forging RSA PKCS#1 v1.5 signatures with low public exponents, CRYPTO 2006 rump session.</li>
  <li>Cremers, C., Horvat, M., Scott, S. and van der Merwe, T. "Automated Analysis and Verification of TLS 1.3: 0-RTT, Resumption and Delayed Authentication", IEEE S&amp;P 2016; Cremers et al., "A Comprehensive Symbolic Analysis of TLS 1.3", ACM CCS 2017.</li>
  <li>Zinzindohoué, J.-K., Bhargavan, K., Protzenko, J. and Beurdouche, B. "HACL*: A Verified Modern Cryptographic Library", ACM CCS 2017.</li>
  <li>Erbsen, A., Philipoom, J., Gross, J., Sloan, R. and Chlipala, A. "Simple High-Level Code For Cryptographic Arithmetic, With Proofs, Without Compromises" (fiat-crypto), IEEE S&amp;P 2019.</li>
  <li>Bernstein, D. J. et al. KyberSlash: timing issues from secret-dependent division in Kyber implementations, 2023–2024.</li>""")

bad = 0
for old, new in R:
    n = s.count(old)
    if n != 1:
        print("COUNT", n, "::", old[:90].replace("\n", " "))
        bad += 1
        continue
    s = s.replace(old, new)
if bad:
    sys.exit(1)
p.write_text(s, encoding="utf-8", newline="\n")
print("applied", len(R))
