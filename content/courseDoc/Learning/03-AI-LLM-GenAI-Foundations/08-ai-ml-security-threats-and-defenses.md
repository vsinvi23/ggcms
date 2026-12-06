# AI/ML security: threats, attacks and defences

## Why it matters
ML systems add attack surface that classic AppSec does not cover: poisoned training data, malicious model files, adversarial inputs and model theft. The notes capture an internal training deck on this topic; this doc keeps the technical content and drops internal links and product plans.

## Core ideas
- **AI for cybersecurity vs cybersecurity for AI**: using AI/ML to defend (data protection, threat hunting), to attack (AI-generated malware, vulnerability scanning), to investigate (forensics) and to report (metrics); versus securing AI/ML use cases themselves (trusted AI, securing LLMs).

![AI for cybersecurity versus cybersecurity for AI](assets/ai-and-cybersecurity-relationship.png)

The slide splits the topic in two boxes: four ways AI helps or hurts security (defend, attack, resolve, report) and one box, "Cybersecurity for AI", about securing AI/ML business use cases.

- **Malwared ML**: using ML data or models as a channel to attack corporate systems, data or people (for example malware embedded in a model file).
- **Adversarial ML**: attacking the ML data, model or system itself.

![Venn of malwared ML and adversarial ML](assets/malwared-vs-adversarial-ml-venn.png)

The Venn diagram shows the two overlapping sets; the overlap is using ML data or models as channels to attack other ML data or models.

- **Four adversarial attack classes** (slide): **evasion** (manipulate inputs to fool the model), **poisoning** (inject malicious data into training), **inference** (extract sensitive information about training data by querying), **extraction** (steal architecture, parameters or training data through outputs).

![Table of evasion, poisoning, inference and extraction with examples](assets/adversarial-attack-types-table.png)

The slide's examples: a stop sign with subtle noise read as a yield sign (evasion); legitimate emails injected as "spam" to weaken a filter (poisoning); repeated queries with modified patient records to infer facts about patients (inference); a crafted series of API queries to learn decision boundaries (extraction).

## How it works
### Malicious models in the supply chain
General concerns on the slides: open-source models can execute malicious code, poisoned data creates backdoors, third-party model behaviour cannot be trusted, sensitive data can be extracted, models become an attack vector against employees, and model outputs create compliance risk.

![Lifecycle where malware is embedded in a model and executed by the receiver](assets/malicious-model-lifecycle-risk.png)

The diagram runs: design or download a model, train or fine-tune, embed malware, evaluate performance, publish; then the victim receives the model, the malware is extracted, integrity is checked and the malware executes.

A slide on Hugging Face states that external scans of 400,000+ models found 3,354 models executing arbitrary code on load or inference, and 1,347 of those were not flagged unsafe by the platform's own scans (per source, from a vendor report; verify before quoting). The underlying cause is largely Python pickle-based formats, which run code on deserialisation. [added background] Prefer `safetensors`, which stores tensors only, and scan untrusted files with a tool such as ModelScan.

![ML pipeline with scan points](assets/ml-pipeline-scanning.png)

The ML pipeline slide marks three scan points: scan pre-trained models in the data-prep stage, scan the model before publishing to the registry (training stage), and scan before deployment to an endpoint.

### Evasion in practice
The evasion slide uses an MNIST digit "7" perturbed by increasing epsilon. Accuracy falls from 98.87% at epsilon 0.01 through 81.81% at 0.1 and 34.81% at 0.175 to 10.00% at 0.25; the predicted class flips from 7 to 3 at epsilon 0.175. Lesson: small perturbations can degrade accuracy sharply; attackers search for the smallest epsilon that causes failure while staying unnoticed.

![Evasion attack on a digit with increasing epsilon](assets/evasion-attack-digit-example.png)

### Defences
Slide taxonomy: **detector** (spot adversarial samples), **transformer** (perturb input to reveal adversarial samples), **trainer** (adversarial training on clean plus adversarial samples), **preprocessor** (smooth perturbations), **postprocessor** (perturb outputs to avoid leaking information).

![Defence types mapped to the attack classes they cover](assets/ai-security-defense-layers.png)

Coverage per the slide's tick table: detector, transformer and preprocessor cover evasion and poisoning (preprocessor also extraction and inference); trainer covers evasion; postprocessor covers extraction.

### Risk by model openness
Two slides rate risk by model type (open-source, closed but publicly available, proprietary). Evasion is rated high for open and closed-public models and low for proprietary; extraction is high for open models; inference and poisoning are medium for open and closed-public and low for proprietary. A disclaimer notes that actual risk depends on the controls in place.

![Risk matrix by attack type and model type](assets/ai-risk-matrix.png)
![Reasoning table for attacks against open, closed and proprietary models](assets/attacks-by-model-type.png)

### OWASP lists
The slide lists the OWASP Machine Learning Top 10 (2023): input manipulation, data poisoning, model inversion, membership inference, model theft, AI supply chain, transfer learning, model skewing, output integrity, model poisoning. It also lists the OWASP LLM Top 10 (v1 numbering): prompt injection, insecure output handling, training data poisoning, model denial of service, supply chain vulnerabilities, sensitive information disclosure, insecure plugin design, excessive agency, overreliance, model theft.

![OWASP ML and LLM Top 10 slide](assets/owasp-llm-top10-slide.png)

> **Note (source conflict):** the LLM list is the 2023 edition. OWASP later published a 2025 edition with a revised order and new entries (for example system prompt leakage, vector and embedding weaknesses), and merged or renamed several items. Use the current edition for new work.

## Example
Safe loading of third-party weights:

```python
# Prefer safetensors: no code execution on load
from safetensors.torch import load_file
state = load_file("model.safetensors")

# If you must use PyTorch checkpoints, restrict unpickling (recent PyTorch)
import torch
state = torch.load("model.pt", weights_only=True, map_location="cpu")
```

Scan before use: `modelscan -p ./downloaded_model/`.

## Figures from the course material

![Slide: ML model file formats](assets/ml-model-file-formats.png)

Figure: a table of common model file formats: TensorFlow SavedModel (.pb), TensorFlow Lite (.tflite), ONNX (.onnx), PyTorch (.pt), Keras (.h5), Caffe (.caffemodel), Apache MXNet (.params), PMML (.pmml), CoreML (.mlmodel) and scikit-learn (.pkl). Security relevance: these are files that get downloaded and loaded, so they are a supply-chain surface. [added background] Pickle-based formats (.pkl, and PyTorch .pt when saved with pickle) can execute arbitrary code on load, so scan them and prefer safer formats such as safetensors or ONNX where possible.

## Pitfalls and misconceptions
- A model "scanned by the hub" is not proof of safety; scanners miss some payloads.
- The slide classifies GANs and autoencoders as clustering; they are not (see [landscape doc](01-ai-ml-dl-genai-landscape.md)).
- Proprietary does not mean safe: it only raises attacker effort; insiders and API abuse remain.
- Adversarial training helps one threat model; it does not protect against extraction.
- Prompt injection is not solved by output filters alone.

## Interview questions
1. **Name the four classic attacks on ML.** Evasion, poisoning, inference (privacy), extraction (model stealing).
2. **Why can loading a model file be dangerous?** Pickle-based formats execute code on deserialisation; use safetensors and scan.
3. **What is an evasion attack?** Crafting an input with small perturbations that causes misclassification at inference time.
4. **How do you reduce data poisoning risk?** Control data provenance, validate and sample training data, detect outliers, limit who can write to the training set.
5. **Open vs proprietary model risk?** Open weights ease white-box evasion and extraction; proprietary models limit access but are not immune.

## Recap
- Malwared ML: models as carriers. Adversarial ML: models as targets.
- Evasion, poisoning, inference, extraction.
- Scan models at three pipeline points; prefer safetensors.
- Defences: detect, transform, adversarially train, preprocess, postprocess.
- OWASP ML and LLM Top 10 are the reference lists; check the latest LLM edition.

## Sources
- `ML/ALL.md` p.014 "Security AI/ML", p.017 "Intro2 and Security", p.018 "Security", p.019 "Security 2" (slide images viewed; internal wiki links and tool-repo URLs not reproduced; an internal-only watermarking tool dropped), p.015
