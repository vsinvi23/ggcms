# Appendix E: AI agents on the CLI

## Why it matters
The terminal is a natural place for coding agents: it is text-based, scriptable, close to git and the build system, and easy to sandbox. Knowing what these tools share and how they differ helps you choose one and use it safely.

## Core ideas
- **CLI coding agent**: a terminal tool where a model reads files, runs commands and edits code in a loop, with the developer reviewing.
- **Built-in tools**: file read/write, shell execution, web fetch/search, multi-file reading, a memory facility.
- **Extensibility via MCP**: custom tools such as private APIs or database queries connect through the Model Context Protocol ([10-model-context-protocol-mcp.md](10-model-context-protocol-mcp.md)).
- **Sandboxing**: confining the agent's actions (for example in a container or restricted environment).
- **Terminal-Bench**: a benchmark for agents on command-line tasks.

The four tools profiled (descriptions per source):

| Tool | Stated focus | Notable traits (per source) |
|---|---|---|
| Claude CLI (Claude Code) | Large-scale, architecture-aware work | Conversational, explains its plan; git integration; MCP for custom tools |
| Gemini CLI | Versatile open-source all-rounder | Gemini 2.5 Pro, large context, multimodal input, Reason-and-Act loop, built-in tools, sandboxing, MCP |
| Aider | Git-centric pair programming | Model-agnostic; edits files directly, runs tests, commits each successful change |
| GitHub Copilot CLI | GitHub ecosystem integration | Assign an issue, agent branches and opens a pull request; repository Q&A; shell command help |

## How it works
Common loop:

```mermaid
flowchart LR
    T[Task in natural language] --> C[Gather context: read files, git state]
    C --> P[Plan]
    P --> E[Act: edit files / run commands / call MCP tools]
    E --> V[Verify: run tests, linters]
    V -->|fail| P
    V -->|pass| R[Developer review, commit / PR]
```

Typical tasks from the source: refactor authentication from session cookies to stateless JWTs across a codebase; integrate an API from an OpenAPI spec; generate docs for a module; convert a screenshot to a React component (Gemini, multimodal); replace a deprecated logging library; write a failing test then the implementation (Aider, TDD); update a dependency and requirements; resolve GitHub issue #123 by opening a PR (Copilot).

Terminal-Bench (per source): Terminal-Bench-Core-v0 has 80 manually curated tasks (scientific workflows, data analysis); a minimal agent, Terminus, gives a standard testbed so models can be compared; agents can be integrated through containers or direct connections.

## Example
A safe scripted use of any CLI agent is a gated loop: agent proposes, tests verify, human merges. Control flow (agent invocation is tool-specific, shown as a placeholder):

```bash
#!/usr/bin/env bash
set -euo pipefail
git switch -c agent/refactor-logging
run_agent "Replace org.apache.log4j with org.slf4j in src/main/java. Keep behaviour."   # placeholder
mvn -q test                      # verification the agent cannot talk its way past
git diff --stat                  # human reviews the diff
read -p "Merge? [y/N] " a; [[ $a == y ]] && git switch main && git merge --no-ff agent/refactor-logging
```

## Pitfalls and misconceptions
> **Note (source conflict):** the source expands MCP as "Multi-tool Control Protocol" in the Claude CLI paragraph. MCP is the **Model Context Protocol**.

- **Auto-approve modes.** Letting the agent run shell commands unattended can delete files, leak secrets or run injected instructions from repository content. Use sandboxing, allow-lists and review ([18-guardrails-safety-patterns.md](18-guardrails-safety-patterns.md)).
- **The tool comparison is a vendor-feature snapshot** and likely out of date; the source itself says most use cases work in any of the tools and the difference is quality and efficiency.
- **Tool "strength" claims are not benchmarked** in the source; Terminal-Bench is described but no scores are given.
- **Context quality drives results** ([app-g-coding-agents.md](app-g-coding-agents.md)).
- **Passing tests is not correctness.** Agents can edit tests to pass; review test diffs separately.
- **Committing every change automatically** (Aider's default per source) is great for audit and rollback but pollutes history if you do not squash.
- **Credentials in the environment** are visible to the agent's shell; scope them.

## Interview questions
1. **What do CLI coding agents have that chat assistants lack?** Direct access to the repo and shell, an act-and-verify loop, and git integration.
2. **How do you extend them with private tools?** Through MCP servers exposing custom tools and data.
3. **What are the main risks?** Unreviewed command execution, prompt injection via repository files or web content, secret exposure, and silent test manipulation.
4. **Why is the git-centric workflow useful?** Every change is a commit: auditable, revertible, reviewable.
5. **What does Terminal-Bench measure?** Agent proficiency on real command-line tasks, using a standard minimal agent for fair model comparison.

## Recap
- CLI agents run read-plan-act-verify loops in the terminal.
- Claude CLI: architecture-level; Gemini CLI: multimodal and open source; Aider: git-first; Copilot CLI: issue-to-PR in GitHub.
- MCP is the extension mechanism (Model Context Protocol, not "Multi-tool Control Protocol").
- Verification (tests) and human review are the real safety net.
- Sandbox and scope permissions; do not auto-approve blindly.
- Benchmarks like Terminal-Bench exist, but feature lists date quickly.
- Related: [05-tool-use.md](05-tool-use.md), [10-model-context-protocol-mcp.md](10-model-context-protocol-mcp.md), [13-human-in-the-loop.md](13-human-in-the-loop.md), [app-g-coding-agents.md](app-g-coding-agents.md).

## Sources
- AIDesign/Appendix E - AI Agents on the CLI.docx (sections "Claude CLI", "Gemini CLI", "Aider", "GitHub Copilot CLI", "Terminal-Bench", "Conclusion")
- The gated-loop script and risk notes are [added background].
