# Review: GAP-PKI-B

- Agent key: GAP-PKI-B
- Scope: gap pass over docs 09-17 in `Learning/07-PKI-and-Certificates/` (follow-up to `_Review/PKI-B.md`)
- Date: 2026-11-04
- Method: read the previously unread source sections, then edited the docs in place (added sections, replaced composed answers, added source-conflict notes). No docs renamed or rewritten.

## Per chapter

| Ch | Sections now read (gap pass) | Still unread / skimmed | Doc edits | Rough coverage before -> after |
|---|---|---|---|---|
| 09 Zero trust | 9.1 (full), 9.3 (full), Q1-Q7 answers (all) | 9.2, 9.4-9.6, hands-on, threat table were already read earlier; 9.8 threat rows skipped as already folded in | Added perimeter vs Zero Trust table, identity-graph nodes, risk-tier session design (Q4), VPN-migration argument (Q7) | 60% -> 90% |
| 10 mTLS brokerage | 10.5.1, 10.5.2 (worked architectures), 10.7 hands-on (full) | 10.6 Q1-Q5 and Q7-Q8 answers not re-compared (existing doc answers match the chapter's section content; unverified against the source answers); 10.4 product detail kept "per source" | Added worked architectures A/B with comparison table, Envoy hands-on summary, notes on `header_to_metadata`, inline JWT signing, CN-only gateway cert, exact-string DN match | 65% -> 90% |
| 11 HSM | 11.1 (full), 11.12 hands-on (full) | 11 Q1-Q4 answers not re-compared; 11.6 and 11.10 vendor tables unverified (already flagged) | Added "why a file is not enough" section and design exercise | 80% -> 92% |
| 12 Enterprise challenges | 12.1, 12.3, 12.4, 12.5, 12.6, 12.8 (full), 12.11 (full) | Q1, Q2, Q4-Q6 source answers not re-compared (doc answers are short and consistent with the playbooks) | Added millions-of-certs playbook, per-scenario detail (air-gap, M&A, legacy, jurisdiction, throughput), 90-day roadmap exercise | 55% -> 90% |
| 13 Threat modelling | 13.2 (full STRIDE table), 13.6, 13.8, 13.12 Q1-Q3 answers, 13.13 | None material | Rebuilt the source STRIDE table in full (kept the earlier condensed table, labelled), added MITM-by-stage, insider threats, ACME STRIDE points, five-layer RA defence, whiteboard exercise | 75% -> 97% |
| 14 PKI operations | 14.1 discovery table, Q1-Q8 answers (all), hands-on exercise (full) | 14.2-14.5 body had been read earlier; Summary tail not read | Replaced Q4 (issuance spike) and Q6 (revoke intermediate) answers with source answers, expanded Q3 and Q5, added Q7 (PCI) and Q8 (compliant vs secure), discovery table, alert thresholds | 65% -> 95% |
| 15 Interview masterclass | 15.3 (full STAR), 15.7 (full mock transcript and debrief) | 15.1-15.2, 15.4-15.6, 15.8 were already read | Added STAR detail and mock-round walkthrough with debrief | 75% -> 95% |
| 16 Case studies | 16.3-16.7 (full), 16.8 Q1-Q5 (all source answers), 16.9, 16.10 | None | Corrected Q1; aligned Q2, Q3, Q4 to source; added per-case trade-offs, hybrid exercise, IoT threat table | 55% -> 95% |
| 17 Future of PKI | 17.13, 17.14 Q1-Q5 (full) | Summary and Closing only skimmed (content duplicates 17.1-17.12) | Added forward-looking threat table with HNDL/signature precision note, five-year positioning | 85% -> 97% |

## Composed answers replaced or corrected

| Doc | Question | Result |
|---|---|---|
| 14 | Q4 issuance spike | Replaced with source answer (adds check for legitimate cause first, "alert gap" finding) |
| 14 | Q6 revoke intermediate now vs wait 6 h | Replaced. Composed answer said always contain now; source decides on evidence of active abuse and uses the wait to pre-stage reissuance |
| 14 | Q3 discovery, Q5 escrow | Expanded with source points (due diligence, root cause; legal discovery) |
| 16 | Q1 ADCS autoenrolment | Corrected. Source risk is silent mass issuance from a weak template; the earlier AD/GPO coupling kept as a secondary risk |
| 16 | Q2, Q3, Q4 | Aligned to source wording (stale-device default tier; automate mechanics but keep governance under change control; prevention-first for IoT) |
| 16 | Q5 | Already matched |
| 17 | Q1-Q5 | Checked; composed answers consistent, no replacement |
| 13 | Q1 and Q3 | Doc had condensed versions; source model-answer points added alongside |

Counts: 2 replaced outright (14 Q4, 14 Q6), 1 corrected (16 Q1), 3 aligned (16 Q2-Q4), 2 added (14 Q7, Q8).

## New source conflicts and cautions (all noted in the docs)
1. Ch10 Envoy lab: `header_to_metadata` on `:path` irrelevant; inline Lua JWT minting (source itself says use a signing service); CN-only self-signed gateway cert fails modern hostname checks; exact subject-string allow-list is brittle.
2. Ch15: Istio "Citadel" is the old name, istiod is current.
3. Ch17.13: first threat row ties HNDL to signatures; HNDL is a confidentiality attack, signature risk is post-Q-Day forgery.
4. Ch11 11.1: claim that the CA/B Forum BRs mandate HSM use is kept "per source; verify exact wording".
5. Ch9: "Istio Citadel" naming, same as above.

## Skipped or unverified, with reasons
- Ch10 Q1-Q5, Q7-Q8; Ch11 Q1-Q4; Ch12 Q1, Q2, Q4-Q6: source answers not compared line by line; these docs' answers were short, were consistent with the sections now read, and the brief named docs 14 and 16 for comparison. A reviewer could still diff them.
- Ch13 14-row source risk register: only 7 rows are in doc 13 (earlier decision, unchanged).
- Config in ch10 and ch11 examples not executed.
- No images in these chapters; none added.
