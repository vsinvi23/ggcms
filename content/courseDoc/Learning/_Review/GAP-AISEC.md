# GAP-AISEC review

Agent key: GAP-AISEC. Date: 2026-11-04.
Sources: `Prompt Injection Deep Dive By Vis.pdf` (Task A). `Secure COde using AI\module_203_potential_dangers_of_using_ai_to_write_code.pdf` (Task B) was excluded by user request.

Renders: slides 1-30 at 150 dpi in `c:\tmp\pi_slides\` (script `c:\tmp\render_gap.py`; the script also rendered ~27 module 203 pages to a scratch folder before the scope change; that folder was deleted unused).

## Prompt injection slides

| Slide | Viewed? | Used? | Decision |
|---|---|---|---|
| 5 Agentic AI key components | Yes | Yes | Figure added, image copied (`pi-agentic-ai-key-components.png`) |
| 6 Single agent on Google Cloud | Yes | Yes | Figure added, image copied |
| 7 Multi-agent on Google Cloud | Yes | Yes | Figure added, image copied |
| 8 Multi-agent multiplies attack surface | Yes | Yes | Figure added, image copied |
| 9 One vector, many impacts | Yes | Text only | Plain list, already in Core ideas; no image |
| 10 Direct injection card | Yes | Yes | Comparison table + image copied |
| 11 Indirect injection card | Yes | Yes | Comparison table + image copied |
| 19 Four direct patterns by skill | Yes | Yes | Concept summary only; example strings not reproduced; image copied |
| 20 Payload names list | Yes | Text only | Family names summarised, no payloads, no image |
| 14, 15, 16, 17, 22, 27, 29 (already embedded) | Yes (re-rendered, matched by image comparison; 16 viewed) | Yes | Captions match. One fix: blast-radius image (slide 16) sat under the "Multi-hop" heading; moved to a new "Blast radius" subsection with a description |
| 1-4, 12, 13, 18, 21, 23-26, 28, 30 | Not re-viewed here | No | Outside this gap; 12, 18, 21, 23-26, 28 were read by AISEC, 1-4, 13, 30 title/agenda-type slides not checked |

Source conflicts: none found. Note slide 9 and 19 content is consistent with existing doc text.

## Module 203 PDF (Task B)

Excluded by user request. 0 pages OCR'd, 0 pages viewed (beyond the 2 viewed by AISEC), 129 pages not covered. `tesseract`/`pytesseract` are not installed (checked; nothing installed). `09-secure-ai-assisted-coding.md` was not modified.
