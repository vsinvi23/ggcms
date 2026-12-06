# AI risks and controls overview

## Why it matters
Organisations adopt AI faster than they govern it. A security engineer needs one coherent way to describe AI risk (beyond impact and likelihood), map where AI is used, pick preventive, detective and corrective controls, and point to the frameworks auditors expect. This doc condenses the "Overview of AI and Security" course.

## Core ideas
- **AI safety vs AI security.** Safety: the AI's own behaviour should not harm people (alignment, corrigibility). Security: protect AI systems from external threats (attacks, breaches, manipulation). You need both.
- **Alignment:** goals and behaviour consistent with human values and intent. **Corrigibility:** the system can be safely interrupted, modified or shut down (fail-safes, overrides, human-in-the-loop).
- **AI risk dimensions** (source): impact, likelihood, transparency/explainability, bias and fairness, data privacy and security, robustness and security, compliance, ethics, dependency and integration, adaptability and evolution, tolerance, strategic agility. The source consolidates these into two axes: **Operational Integrity** (likelihood: reliability, robustness, security, explainability, data protection) and **Ethical and Regulatory Trust** (impact: bias, legal, reputational harm).
- **Shared accountability** (AI-as-a-Service): unlike cloud shared responsibility, both you and the provider answer for outcomes, but the burden of proof sits with you. If your chatbot gives a discriminatory answer, your organisation takes the backlash.
- **Resilient AI systems** (withstand disruption) vs **organisations resilient to AI disruption** (integrate AI risk into broader resilience, backups, training, monitoring).

## How it works
### Risk process
```mermaid
flowchart LR
  M[Map AI landscape: data, algorithms, decision points] --> I[Identify risks]
  I --> E[Evaluate impact and likelihood]
  E --> P[Prioritise]
  P --> C[Controls: prevent, detect, correct]
  C --> V[Monitor and review]
  V --> M
```
- **Landscape mapping:** where AI is used; data sources, quality and privacy; algorithms and their explainability; decision points and the level of human oversight.
- **Identification techniques:** data audits, access reviews, penetration testing and vulnerability scanning, bias audits, scenario analysis and stress testing, stakeholder consultation, compliance checks, ethics review boards, continuous monitoring, incident reporting.
- **Impact:** quantitative (financial, operational, KPIs) and qualitative (ethical and regulatory trust, reputation, stakeholders). **Likelihood:** driven by model complexity and interpretability, data quality and diversity, integration and exposure, human factors. Techniques: historical data, expert judgement, statistical modelling (e.g. Monte Carlo), scenario analysis, monitoring.
- **Prioritisation:** risk matrix (source table: high likelihood and high impact = critical; low and low = low), risk score = impact x likelihood on a 1-5 scale, cost-benefit analysis, expert panels (Delphi), scenario analysis.

### Controls (source taxonomy)
| Type | Examples |
|---|---|
| Preventative | Encryption at rest and in transit; RBAC, MFA, least privilege; adversarial training and robust design; ethical guidelines |
| Detective | Continuous monitoring, anomaly detection, audit logs, SIEM, behavioural monitoring, periodic audits |
| Corrective | Incident response plans, patching, root cause analysis, restoration and recovery, backups |

Incident response plan parts: roles, communication protocols, incident classification, containment, eradication and recovery, documentation, drills.

### Data, model and privacy security
- **Data:** secure data lifecycle (minimisation, secure transfer, quality, disposal); encryption with proper key management; anonymisation (k-anonymity: each record indistinguishable from at least k-1 others; differential privacy: controlled noise so one record barely changes results); RBAC and MFA; integrity via checksums and signatures.
- **Model:** encrypt models at rest and in transit, access control, secure deployment (containers, secure APIs), versioning and audit, adversarial defence, secure updates, monitoring for unusual access (extraction attempts), IP protection.
- **Privacy-enhancing technologies:** differential privacy, federated learning (data stays local, only updates are shared), homomorphic encryption (compute on ciphertext), secure multi-party computation, synthetic data, data minimisation.
- **Robustness:** adversarial training, resilience and fault-tolerance testing, patch management, redundancy and failover, validation (cross-validation, A/B testing, monitoring), explainable AI.

### AI as target and AI as tool
- **Targets:** model poisoning, data poisoning, adversarial examples, privacy extraction, model theft (source also lists prompt injection among incidents from 2022 on). Prompt injection detail: [06](06-prompt-injection-deep-dive.md).
- **Tools:** threat detection, automated response, predictive security, user and entity behaviour analytics. See [08](08-ai-in-cybersecurity-practice.md).
- **Supply chain:** provenance and authenticity of datasets, models and hardware; vendor assessment and SLAs; dependency and contingency planning; data sovereignty.

### Governance and standards (named in the source)
NIST AI RMF (functions: Govern, Map, Measure, Manage; the source lists Map, Measure, Manage, Govern), ISO/IEC 42001, ISO/IEC JTC 1/SC 42 standards, ISO/IEC 22989 (AI terminology; the source cites its AI definition), EU AI Act, GDPR, CCPA, MITRE ATLAS (adversarial threat knowledge base), AIGA, AI-RMM (five maturity levels: Initial, Managed, Defined, Quantitatively Managed, Optimizing), BSA framework, COSO ERM for AI. Typical roles: AI governance board, ethics committee, CAIO, data governance officer, DPO, model developers, legal and compliance, risk management, external auditors.

> **Note (source conflict):** the source defines AI via the October 2023 US Executive Order. Executive orders can be revoked or replaced; confirm current US federal status before citing it. `[added background]` Regulatory items such as the "Algorithmic Accountability Act" are described by the source as proposed legislation.

### Trustworthy AI and assessment
Principles: transparency, fairness, privacy, safety and security, accountability, human oversight, technical robustness, explainability, sustainability, ethical purpose. Assessment steps (source): scope risks and attack surface; choose a framework (NIST AI RMF, MITRE ATLAS); security self-assessment and threat modelling; technical evaluation (robustness, data pipeline, crypto, access control); compliance analysis; external audit and red team; risk register; mitigation plan and secure MLOps pipeline; continuous monitoring.
Transparency measures: model documentation, XAI (LIME for local explanations, SHAP for game-theoretic feature contributions, partial dependence plots, counterfactuals), algorithmic impact assessments, data provenance, decision logging (input, model version, output).

### Incidents the source cites
Microsoft Tay (2016, shut down within 24 hours after learning offensive content), adversarial images (2017-2018), deepfakes, AI-enhanced phishing and voice cloning, large-scale misinformation, copyright disputes over generated images, model theft and reverse engineering, prompt injection. Dates are per source.

## Example
A bank uses an LLM assistant to draft credit decisions. Mapping reveals: customer PII as input (privacy), a third-party model API (supply chain, shared accountability), a human approving each decision (oversight). Risk scoring: bias in outcomes = impact 5, likelihood 3 -> 15 (high). Controls: preventive (data minimisation, RBAC on the prompt store, contract terms on data use), detective (decision logging with model version, disaggregated fairness metrics monthly), corrective (rollback to previous model version, incident playbook, regulator notification path). Reviewed by a monthly governance board, per the source's suggestion.

## Pitfalls and misconceptions
- Treating AI risk as ordinary IT risk: opacity, bias and drift are additional dimensions.
- Assuming the vendor owns the risk; accountability is shared and you must prove compliance.
- Explainability tools (LIME, SHAP) do not capture full model behaviour, as the source notes.
- Anonymisation is not absolute; k-anonymity and differential privacy have limits. `[added background]`
- Conflating safety and security, or governance paperwork with technical controls.
- Using a risk matrix once. Models change, data drifts and new attack classes appear; monitoring and periodic review are required.

## Interview questions
1. **AI safety vs AI security?** Safety: the system's own behaviour harms nobody (alignment, corrigibility). Security: protect the system and data from adversaries.
2. **Which attacks target ML systems?** Data and model poisoning, adversarial examples, model extraction/theft, privacy extraction, and prompt injection for LLM apps.
3. **How do you prioritise AI risks?** Impact x likelihood scoring and a risk matrix, plus cost-benefit and scenario analysis; revisit as models and threats change.
4. **Which frameworks do you cite?** NIST AI RMF, ISO/IEC 42001, MITRE ATLAS for threats, EU AI Act where applicable.
5. **What does shared accountability mean for an AI API vendor?** The provider secures its infrastructure and model; you remain accountable for outcomes, your data, your application and proving compliance.

## Recap
- Safety (internal behaviour) and security (external threat) are separate and both required.
- Describe AI risk with Operational Integrity (likelihood) and Ethical/Regulatory Trust (impact).
- Map the AI landscape first; you cannot control what you have not inventoried.
- Use preventive, detective and corrective controls; logging and monitoring tie them together.
- Data, model and supply-chain security plus privacy-enhancing technologies are the technical core.
- Accountability is shared; proof of compliance is yours.

## Sources
- `Overview of AI and Security.docx` (sections "Overview", "AI Landscape Mapping", "Risk Impact Evaluation", "Developing Mitigation Strategies", "Governance Frameworks", "Data Security in AI", "Trustworthy AI Principles"; key sections read, lines 1-548).
- Cross-link: [../10-Application-Security-and-Governance/](../10-Application-Security-and-Governance/), [../03-AI-LLM-GenAI-Foundations/](../03-AI-LLM-GenAI-Foundations/).
