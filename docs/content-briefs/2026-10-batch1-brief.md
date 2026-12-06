# GeekGully content batch 1: briefs, verification list, import notes

Generated 2026-10-06 with the geekgully-content-engine skill. **Not published, not reviewed.**
Kept outside `content/` because `content/scripts/generate_sql_migration.py` globs `**/*.md`.

## Unset for every article (human action)

- author: TODO real author   · technical_reviewer: TODO   · editor: TODO
- ai_assistance: yes · ai_usage_disclosure: required (decide wording and placement)
- last_reviewed: not reviewed · next_review_date: TODO
- Portal does not import: URL/slug, meta title, author, reviewer, schema, CTA. Set manually.
- Internal links are named in "Next steps" as plain text, not URLs, because the portal's URL scheme
  for these pages does not exist yet. Link them in the portal editor once slugs are final.

## Articles

| # | File | Category | articleType | Intended segment / URL | Primary CTA | Schema |
|---|---|---|---|---|---|---|
| 1 | security-fundamentals/analyze-phishing-email-lab.md | security-fundamentals | HOW_TO | /labs/analyze-phishing-email/ | Next lab | Article + BreadcrumbList |
| 2 | security-fundamentals/windows-event-ids-soc-cheat-sheet.md | security-fundamentals | REFERENCE | /cheatsheets/windows-event-ids-soc/ | Download cheat sheet | Article |
| 3 | security-fundamentals/write-first-sigma-detection-rule.md | security-fundamentals | GUIDE | /learn/soc-blue-team/sigma-rules-beginners/ | Next lab | Article + FAQPage |
| 4 | security-fundamentals/soc-analyst-roadmap-india.md | cybersecurity | GUIDE | /careers/soc-analyst/ | Download roadmap | Article |
| 5 | security-fundamentals/soc-analyst-interview-questions-freshers.md | security-fundamentals | INTERVIEW_PREP | /interview-questions/soc-analyst-freshers/ | Practice quiz | Article (FAQPage only if Q&A rendered visibly) |
| 6 | security-fundamentals/nmap-cheat-sheet-authorized-scanning.md | security-fundamentals | REFERENCE | /cheatsheets/nmap/ | Download cheat sheet | Article + FAQPage |
| 7 | devsecops-supply-chain/scan-container-images-trivy-ci.md | devsecops-supply-chain | HOW_TO | /labs/scan-container-image-trivy/ | Next lab | HowTo only if steps are visible |
| 8 | security-fundamentals/linux-auth-logs-security-beginners.md | security-fundamentals | GUIDE | /learn/cybersecurity-basics/linux-auth-logs/ | Quiz | Article + FAQPage |
| 9 | ai-security/prompt-injection-lab-safe-local-demo.md | ai-llm-security | HOW_TO | /labs/ai-security/prompt-injection-lab/ | AI security checklist | Article |
| 10 | security-fundamentals/oscp-vs-ceh-which-fits-your-path.md | cybersecurity | GUIDE | /certifications/oscp-vs-ceh/ | Compare certifications / study plan | Article + FAQPage |

## Requires human verification (by article)

1. **Phishing lab:** reserved example domains and 203.0.113.0/24 are used on purpose. Confirm
   `email` stdlib header output on your reviewer's OS. SME: confirm SPF/DKIM/DMARC explanations.
2. **Windows Event IDs:** every ID and logon-type meaning must be checked against Microsoft docs
   (4624/4625/4648/4672/4688/4697/4698/4702/4719/4720-4726/4728/4732/4756/4740/4768/4769/4771/4776/
   1102/104/7045/4104, Sysmon 1/3/11/13/22). Audit-policy prerequisites per event need checking.
   The PowerShell query was NOT run (no Windows host in this session).
3. **Sigma:** YAML parses and the logic is sound, but `sigma convert` targets/pipelines and the
   plugin install commands were NOT run. The `id` is a placeholder UUID; generate a fresh one.
   Confirm the ATT&CK tag `attack.t1059.001` against attack.mitre.org.
4. **SOC roadmap:** no salary, timeline or hiring claims are made. Verify tier descriptions,
   certification names (Security+, CySA+, ISC2 CC) and that "Certified in Cybersecurity" is the
   current ISC2 name. India-specific market advice is thin; add a reviewer with SOC hiring experience.
5. **SOC interview:** Q18 incident response phases: NIST SP 800-61 was revised (Rev. 3); the article
   says to check current wording. A SOC practitioner should confirm answer quality.
6. **Nmap:** command flags are standard but were NOT executed here. Confirm scanme.nmap.org usage
   terms before keeping that mention. Sample output is labelled illustrative.
7. **Trivy:** `trivy` flags, `--scanners vuln,secret`, and the GitHub Action inputs were NOT run.
   `aquasecurity/trivy-action@<pinned-version-or-commit>` is an intentional placeholder: pin it.
   Confirm `python:3.9-slim` produces findings today (it may not).
8. **Linux auth logs:** `awk` field positions are distribution/format dependent; verify on
   Ubuntu and RHEL. The `$(NF-5)` username extraction in step 2 is fragile and was NOT run.
9. **Prompt injection lab:** both scripts were run and behave as described (vuln triggers the tool,
   safe blocks it). The "model" is a regex simulation, stated as such. Reviewer: AI-security expert.
   `ALLOWED_DOMAINS` is defined in safe_agent.py but unused. Remove it or use it.
10. **OSCP vs CEH:** all exam-format, difficulty, and fee statements are general and unverified;
    the article says so and links the official pages. Verify current exam names and formats.

## Import / media notes

- All 10 pass the real importer parser (`importer.Parse`): type ARTICLE, valid, 6 tags each,
  description 152-168 chars (target 140-160: #6 Nmap=168, #9 prompt-injection=161 are slightly long;
  trim if the SEO limit matters), no warnings.
- Inline SVG converted to data-URI images in 2 articles (phishing lab, SOC roadmap), none left raw.
  Alt text is the fixed "SVG diagram"; captions are provided under each diagram.
- No raster images, so no zip is needed. No images referenced that do not exist.
- Title lengths: several exceed 60 chars once "| GeekGully" is appended; check the portal title template.
- Each article starts with `# Title` as in existing content; confirm the portal does not also render
  the title (duplicate H1).
- Re-index the code graph is not needed: no code changed. Nothing was committed.

## Self-review (not a substitute for human review)

All ten: no mandatory failure found by me, but each fails "technical reviewer named" and "author
identified" until a human fills them in, so none can be approved to PUBLISH yet. Strongest: #1, #9
(tested code). Weakest on originality: #2, #6 (reference sheets are mostly standard facts); they
need first-hand practitioner notes from your reviewer to clear the "real expertise" check.
