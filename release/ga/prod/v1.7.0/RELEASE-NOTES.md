# GG-CMS Release Archive — v1.7.0 (prod)

- **Target Environment**: prod
- **Release Version**: v1.7.0
- **Build Timestamp**: 2026-11-02T03:06:40Z
- **Git Commit**: 305a5c64

## Component Version Matrix
- **React UI**: v1.9.0
- **Go Backend**: v1.9.0
- **DB Migrations**: v1.9.0

## Deployment Contract & Security Signature
- **API Contract Version**: v1
- **Deployment Contract**: [deployment-contract.json](./deployment-contract.json)
- **Version Manifest**: [version-manifest.json](./version-manifest.json)

## Recent Change Log (Git Commits)
```
305a5c64 fix: ensure VITE_API_BASE_URL fallback to prevent blank screen in production UI
fe956a29 release: deploy v1.8.0 to production and sync release artifacts
a88ec377 fix(backup,api): decommission content factory endpoints and fix mongodb backup
c9026a2e feat(ui,release): completely remove Content Factory from UI navigation, routing, and deployment manifests
1c099641 chore(release): GA release package v1.8.0 with migrations 001-006
365e1eb9 chore(memory): update codebase-memory graph index after merge
38f39024 feat(gcp): add free-tier database consolidation and billing circuit breaker
00d3c4b8 Merge branch 'feat/platform-hardening-learning-loop-ai' into main
7dbcbcd2 docs(product-review): syntax, inline-editing, market and code-execution reviews; open gaps register
6d41a767 feat(frontend): live learning loop, analytics, AI, search and SEO UI
```
