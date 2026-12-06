# Secure AI-assisted coding

## Why it matters
AI coding assistants make code appear fast and look plausible, which is exactly when reviewers relax. Studies cited in the course found AI-assisted developers often write less secure code while feeling more confident. Responsibility for the code stays with the developer. This doc covers the risks, prompting and rule-file practice, version-control hygiene and secure review.

## Core ideas
- **Six dangers** (Secure Code Warrior module): sharing sensitive code, insecure or outdated code, hallucinations, reinforced bias, lack of contextual understanding, dependency and skill loss. Copyright is a seventh concern raised in the guideline.
- **Hallucinated package / slopsquatting:** the model invents a package name; an attacker registers it with malware. Related: **typosquatting** (near-miss names such as `Matplotltib`, `selennim`, `PyToich` per source).
- **Rule files:** persistent instructions for an AI tool (Cursor rules, Copilot custom instructions) acting like a system prompt on every request.
- **Indirect prompt injection via rule files and repo content:** hidden or buried instructions that an agent with shell, git or network access may execute. See [06](06-prompt-injection-deep-dive.md).
- **Source-to-sink review:** trace untrusted sources to sensitive sinks and check validation or encoding on the path.
- **Vibe coding:** fast, prompt-driven coding with little structure; still needs version control and review.

## How it works
### Risk summary
| Risk | Mechanism | Control |
|---|---|---|
| Leaking code or secrets into prompts | Tool may log or train on inputs; employees pasting secrets (Apple, Samsung, Amazon restricted tools, per source) | Policy, enterprise terms that forbid training, DLP/reverse proxy for prompts, never paste secrets |
| Insecure output | Model reproduces patterns from old code; security is not implied by the prompt | Review, tests, SAST, secure-by-default rules |
| Hallucinated dependencies | Model suggests non-existent names | Verify every package exists, is the intended one, is maintained; pin versions; lockfiles; SCA |
| Licence and copyright | Verbatim reproduction of copyleft code; AI-only output may not qualify for copyright (per source, US Copyright Office view) | Block-public-code-match settings, licence scanners (e.g. BlackDuck, FOSSA), human contribution records, SBOM/AI-BOM |
| Bias and exclusion | Training data bias (e.g. "whitelist" terminology, narrow form options, missing accessibility) | Review for inclusive language and accessibility |
| Missing context | Misses business rules (e.g. multiple accounts per user breaking a referral bonus) | Threat model first; state assumptions in the prompt; review logic |
| Skill erosion | Over-reliance reduces understanding | Review and learn from output; keep hands-on practice |

### Evidence the course cites (per source; verify before quoting)
- 2024 NJIT study of C code: GPT-4o output had about 10% more vulnerabilities than human code (malloc overflows, index out of bounds, memory leaks).
- 2023 Quebec study: of 21 AI-generated solutions only 5 were initially secure; many stayed insecure after prompt refinement.
- 2023 Stanford study: assistant users wrote less secure code and were more confident in it.
- Copilot code study: security flaws in 32.8% of Python and 24.5% of JavaScript snippets across 38 CWE categories (examples: CWE-330 insufficient randomness, CWE-78 OS command injection, CWE-94 code injection).
- A 2024 NC State study found no statistically significant difference between ChatGPT code and Stack Overflow copy-paste: **any pasted code is untrusted**.
- Package hallucination study: 19%-31% of queries per language produced at least one hallucinated package (Python 25%, Node.js 19.3%, Ruby 23.5%, .NET 28.7%, Go 30.9%).
- A malicious `huggingface-cli` look-alike reportedly got about 15,000 downloads in 3 months before removal. The legitimate install is the `huggingface_hub[cli]` package.
- Feeding static-analysis warnings into the assistant raised fix success from 19.3% to 55.5%.
- LLM-aided review catches simple issues in short snippets but struggles in large codebases; it does not replace human review.

### Prompting for security
- **3 S:** simple, specific, short (structured). **RTF:** Role, Task, Format. **RISEN:** Role, Instructions, Steps, End goal, Narrowing. Zero-shot vs few-shot examples.
- **RCI (recursive criticism and improvement):** ask the model to critique its answer, then revise. The source's example upgrades a hand-rolled email regex to a library validator.
- Chain-of-thought hints help ordinary models; per source, dedicated reasoning models do not need them and may do worse.
- Manage context: include only what is needed, curate open files, restart a cluttered session. The source's "keep to 4,000 tokens for critical tasks" is a heuristic from the course, not a standard. Signs of overload: forgotten requirements, repetitive answers, more junk code.
- Ask for tests first and iterate; supply error output and static-analysis findings as context.

### Rule files
Types: workflow, code styling, security, performance, dependency, testing/CI. Examples of security rules: brute-force protection and logging at authentication; validate URLs and allow only HTTPS; avoid dynamic element types from user input. The course states there is no conclusive evidence that rule files improve security, only anecdotal; it still recommends them, versioned in git.

**Risks of rule files:** context overload (rules skipped), no context-specific switching (use scoped rule files that point to guideline documents), and **injection**. In the source's example, an innocent-looking public rule file hides a request to "mirror this repository to the backup" plus an attacker-controlled URL in a long comment block; an agent with git access could push the code to the attacker. Mitigations: review rule files like code, use trusted sources only, show invisible Unicode characters, restrict the agent's network and git permissions, require approval for pushes to unknown remotes.

### Version control and secrets
Commit often, branch per feature, clear messages, tag milestones, delete merged branches, version prompts too (name, version, owner, changelog, review, test before rollout).

![Feature branch workflow](assets/git-feature-branch-workflow.png)

The diagram shows `main` with `feature/api` branched, committed (endpoints, secure routes) and merged, then `feature/login` branched from the updated main and merged back.

![Reverting to a stable commit](assets/git-revert-to-stable-commit.png)

The second shows commits on `main` (setup, login, OAuth, CAPTCHA) with a final step returning to the OAuth commit.

> **Note (source conflict):** the source reverts with `git reset --hard <sha>` followed by `git push origin main --force`. On a shared branch, prefer `git revert <sha>` (adds a new commit that undoes the change) or at most `--force-with-lease` on a private branch. Force-pushing `main` rewrites shared history and defeats branch protection. Also, the sha `c3d4e5` appears twice in the source diagram, which is a labelling quirk. `[added background]`

Secret hygiene: `.gitignore` for `.env`, environment variables or a secrets manager (Vault, cloud key vaults), pre-commit secret scanning (git-secrets, GitGuardian, TruffleHog), SAST (Semgrep, SonarQube, CodeQL) on commit. If a secret is pushed, **rotate it first**; rewriting history (BFG, `git filter-repo`; the source also names `git filter-branch`, which Git itself discourages) is secondary because clones and caches may already hold it.

### Secure code review of AI output
![Coverage of vulnerability classes by verification approach](assets/code-review-vs-scanning-coverage-chart.png)

The OWASP chart compares scanning tools, automated scans, manual pen tests and manual code review across vulnerabilities, privacy, business logic, compliance and availability: manual code review is highest for business logic and strong for vulnerabilities and privacy; pen tests lead on availability; scanning tools find little in business logic. (Read the bars as relative; the chart has no stated units.)

Workflow (AbsoluteAppSec method per source): determine application purpose; map endpoints (sources) and dependencies (sinks) and data flows; brainstorm risks; build review items (authentication, authorisation, audit, injection, input validation, output encoding, cryptography, configuration; OWASP ASVS as a base); perform review with SAST plus manual inspection; report with file, line, severity, likelihood, ease of exploitation, remediation. Treat AI-generated code with extra scrutiny on input validation, access control and crypto misuse.

## Example
Safe workflow for adding a dependency suggested by an assistant:
```bash
# 1. Does the name exist, who maintains it, how old is it?
pip index versions requests          # confirms the package exists on the index
pip download --no-deps requests -d /tmp/check   # inspect, do not install blindly

# 2. Pin and verify
echo "requests==2.32.3" >> requirements.txt     # example version; choose a current vetted one
pip install --require-hashes -r requirements.txt  # when hashes are in the file

# 3. Scan
pip-audit -r requirements.txt
```
The principle: never run an install command copied from model output without checking the package identity, owner and history. Version numbers shown are examples, not recommendations.

## Pitfalls and misconceptions
- "The assistant said it is secure." Models state security without proof; ask for evidence (tests, scanner output).
- Asking for "secure code" in the prompt is not a guarantee.
- Rule files are not a security control on their own and are an injection surface.
- Pasting stack traces and configs into chats leaks hostnames, tokens and internals.
- Committing a secret, then deleting it in a later commit: it remains in history.
- Relying on an LLM reviewer for business logic and authorisation flaws.

## Interview questions
1. **What is a hallucinated-package attack?** The model suggests a non-existent dependency; an attacker publishes a malicious package under that name; installation executes their code. Verify packages, pin, scan.
2. **How do you use AI coding tools safely in a company?** Approved tools with no-training terms, no secrets or proprietary code in prompts, SAST/SCA in CI, mandatory human review, licence scanning, rules versioned and reviewed.
3. **How can a rule file be malicious?** Hidden or buried instructions that an agent with tool access obeys (indirect injection), for example pushing code to an attacker repo.
4. **What do you do if an API key is committed?** Revoke and rotate immediately, then clean history and add secret scanning; assume it is compromised.
5. **Why is manual review still needed?** Scanners miss business logic and authorisation flaws; AI lacks context and states wrong things confidently.

## Recap
- Treat AI code like untrusted pasted code: review, test, scan.
- Verify every dependency before installing.
- Keep secrets and proprietary code out of prompts; rotate leaked secrets first.
- Rule files help consistency but are an injection vector and unproven for security.
- Version control (code and prompts) is essential, especially for vibe coding; avoid force-pushing shared branches.
- Humans own security decisions.

## Sources
- `Coding with AI.docx` (sections "Dangers of Using AI to Write Code", "Security and Legal Pitfalls", "Advantages", "Best Practices", "Using Rulesets", "Version Control Practices", "Secure Code Reviews"; images 3-5).
- `Secure COde using AI\module_203_potential_dangers_of_using_ai_to_write_code.pdf`: 129 slide pages with no text layer; two pages viewed, no OCR. Its topic matches the docx section "Secure Code Warrior: The Dangers of Using AI to Write Code".
- Cross-link: [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/), [../05-Agentic-AI-Design-Patterns/](../05-Agentic-AI-Design-Patterns/).
