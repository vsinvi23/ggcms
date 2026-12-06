# Generative AI concepts and model types

## Why it matters
Before building with an LLM you need the vocabulary: what the model learned, what a prompt is, why it hallucinates, and which model family fits which input and output. This doc distils the Coursera "Introduction to Generative AI" lecture the notes captured.

## Core ideas
- **Generative AI**: a type of AI that creates new content based on what it learned from existing content. Learning is called **training** and produces a statistical model. Given a prompt, the model predicts a likely response, which is the new content.
- **Generative language model**: given text, predicts what comes next. In the lecture's words, a pattern-matching system. Example: completing "I'm making a sandwich with peanut butter and ..." with "jelly".
- **Transformer**: the architecture behind modern generative AI. At a high level an encoder encodes the input sequence and a decoder produces the output. [added background] Many current LLMs (GPT-style) are decoder-only; BERT is encoder-only; T5 is encoder-decoder.
- **Hallucination**: generated output that is nonsensical, factually wrong or unsupported. The lecture lists causes: too little training data, noisy or dirty data, too little context, too few constraints.
- **Prompt**: the text given to the model. **Prompt design** (prompt engineering) is crafting a prompt that yields the desired output.
- **Foundation model**: pre-trained on very large data and adapted to many tasks (sentiment analysis, captioning, object recognition, fraud detection, customer support).
- **Semi-supervised learning** (per the lecture): train on a small labelled set plus a large unlabelled set. [added background] Modern LLM pre-training is usually called self-supervised: the labels (next token) come from the text itself.

## How it works
Model families by input and output, as listed in the lecture:

| Family | Input -> output | Examples from the source |
|---|---|---|
| Text-to-text | text -> text | translation, question answering, summarisation |
| Text-to-image | text -> image | trained on images with short captions; diffusion is one method |
| Text-to-video / text-to-3D | text (sentence to full script) -> video or 3D object | games, 3D worlds |
| Text-to-task | text -> action | answer a question, search, predict, navigate a web UI or edit a document through the GUI |
| Image-to-text/image/video | image -> text, image or video | visual question answering, image completion, animation |

Code generation is a common text-to-text use: debug code, explain it line by line, write SQL, translate between languages, generate documentation and tutorials.

Google Cloud products the lecture mentions (product names are as of 2023 and may have changed): Vertex AI Model Garden (foundation models such as PaLM API for chat and text, Stable Diffusion for vision), Generative AI Studio (explore, tune and deploy), Generative AI App Builder (no-code apps), and PaLM API with MakerSuite. [added background] PaLM and Bard were later superseded by Gemini branding.

```mermaid
flowchart LR
  D[Large mixed data] --> T[Pre-training]
  T --> F[Foundation model]
  F --> P[Prompting]
  F --> FT[Fine-tuning]
  F --> R[Retrieval / RAG]
  P --> O[New content]
  FT --> O
  R --> O
```

## Example
A discriminative vs generative view in code terms (conceptual, using scikit-learn for the discriminative half):

```python
from sklearn.linear_model import LogisticRegression  # discriminative: P(y|x)
from sklearn.naive_bayes import GaussianNB            # generative: models P(x|y) and P(y)
import numpy as np

X = np.array([[1.0], [1.2], [3.0], [3.3]])
y = np.array([0, 0, 1, 1])

LogisticRegression().fit(X, y)
gnb = GaussianNB().fit(X, y)
print(gnb.theta_)  # per-class feature means: the model has learned how x looks for each class
```

Naive Bayes stores a per-class distribution of x, so it could sample new x values. Logistic regression stores only a decision boundary.

## Figures from the course material

These slides come from a generative AI introduction course (OneNote p.009 to p.012). Product names such as PaLM and GenAI Studio are as shown in the source and may have been renamed or retired [added background].

![Slide defining generative AI as a statistical model that predicts a response to a prompt](assets/what-is-generative-ai.png)

Figure: GenAI creates new content based on what it learned from existing content. Learning from existing content is called training and yields a statistical model. Given a prompt, the model predicts a likely response, and that prediction is the generated content. Key point: generation is statistical prediction, not retrieval of stored answers.

![Slide: many data types train a foundation model that is adapted to many tasks](assets/foundation-model-train-then-adapt.png)

Figure: text, image, speech, structured data and 3D signals are used in training to produce one foundation model. Adaptation then specialises it for tasks such as question answering, sentiment analysis, information extraction, image captioning, object recognition and instruction following. One large model, many downstream tasks.

![Slide: text-to-text applications](assets/model-type-text-to-text.png)

Figure: text-to-text models map an input text to an output text, learned from pairs such as a sentence and its translation. Applications listed: generation, classification, summarization, translation, search, extraction, clustering and content editing or rewriting.

![Slide: text-to-image](assets/model-type-text-to-image.png)

Figure: text-to-image models are trained on large sets of images each captioned with a short description. The slide names diffusion as one method. Applications: image generation and image editing.

![Slide: text-to-video and text-to-3D](assets/model-type-text-to-video-and-3d.png)

Figure: text-to-video models produce a video from anything between a sentence and a full script. Text-to-3D models produce 3D objects, for example game assets. Applications: video generation, video editing and game assets.

![Slide: text-to-task](assets/model-type-text-to-task.png)

Figure: text-to-task models are trained to perform an action from text input, such as answering a question, searching, predicting or operating a GUI. Applications: software agents, virtual assistants and automation. This is the bridge to the agent patterns in [05](05-llm-app-frameworks-semantic-kernel-langchain-ollama.md).

![Slide: GenAI Studio language and vision tools](assets/genai-studio-overview.png)

Figure: a vendor tool for testing, tuning and deploying generative models. The language side exposes the PaLM API for chat, content generation and summarization; the vision side generates or edits images from text prompts. Treat the product names as dated; the concept (a hosted playground plus tuning plus deployment) is general.

## Additional figures

More slides from the same generative AI course (OneNote p.009 to p.012).

![Slide: predictive ML model versus GenAI model](assets/predictive-ml-vs-genai-model.png)

Figure: a predictive ML model learns the relationship between data and labels and outputs a label. A GenAI model learns patterns in unstructured content and outputs new content. The learning point: supervised prediction needs labels; generative models learn from unlabeled content.

![Slide: classical supervised and unsupervised learning](assets/classical-supervised-unsupervised-learning.png)

Figure: training code plus labeled data go into model building, and the result is used to predict, classify or cluster. This is the classical baseline that the next figure contrasts with.

![Slide: GenAI supervised, semi-supervised and unsupervised learning](assets/genai-supervised-semi-unsupervised-learning.png)

Figure: training code with labeled and unlabeled data builds a foundation model, which then generates new content such as text, code or images. The point is that a foundation model can use all three data kinds, and one model feeds several generation tasks.

![Slide: deep learning model types, discriminative and generative](assets/discriminative-vs-generative-model-types.png)

Figure: a discriminative model learns a boundary between labeled classes (a dashed line between two clusters) and is used to classify or predict. A generative model learns the distribution of the data (shaded regions around each cluster), so it can say how likely an example is, generate similar data and predict the next word in a sequence.

![Slide: discriminative technique versus generative technique on a dog image](assets/discriminative-vs-generative-dog-example.png)

Figure: given a dog photo, the discriminative technique classifies it as dog or cat and returns a label. The generative technique takes the same input and produces a new dog image. Same input, different kind of output.

![Slide: generative language models and generative image models](assets/generative-language-and-image-models.png)

Figure: language models learn patterns in language and, given text, predict what comes next. Image models produce new images using techniques like diffusion, transforming random noise into an image or generating images from prompts.

![Slide: types of generative AI based on data, image input](assets/types-of-genai-based-on-data.png)

Figure: with image input, outputs can be text (image captioning, visual question answering, image search), image (super resolution, image completion) or video (animation). This shows that GenAI is not text-only and that the input and output modality can differ.

![Slide: how a generative pre-trained transformer works](assets/genai-how-it-works-transformer.png)

Figure: pre-training uses a large amount of data, billions of parameters and unsupervised learning. The input How's it going? enters a transformer with an encoding component and a decoding component, which forms a generative pre-trained transformer model, and the output is a reply. [added background] The slide draws encoder and decoder; many GPT-style LLMs use only the decoder stack, so treat the picture as a teaching simplification.

![Slide: Model Garden foundation models](assets/model-garden-foundation-models.png)

Figure: a vendor catalogue of foundation models: language (PaLM API for chat and text, BERT) and vision (embeddings extractor, Stable Diffusion, BLIP captioning and VQA, CLIP, OWL-ViT, ViT GPT2). Model names are as shown in the source and are dated.

![Slide: Model Garden task-specific models](assets/model-garden-task-specific-models.png)

Figure: task-specific models are narrower than foundation models. Language: syntax analysis (extraction) and classification (entity analysis, content classification, sentiment, entity sentiment). Vision: object detector, occupancy analytics, person/vehicle and PPE detectors, person blur. Learning point: for a fixed task, a purpose-built model can be simpler and cheaper than a general LLM.

## Pitfalls and misconceptions
- The lecture says hallucinations make text "grammatically incorrect". In practice LLM hallucinations are usually fluent and confident, which is why they are dangerous.
- "Gen AI learns only from labelled data" is wrong; it uses supervised, unsupervised and semi-supervised signals.
- Bigger is not always better for a task; a smaller adapted model can beat a general one on a narrow domain [added background].
- A prompt is not a guarantee. Outputs are sampled and vary.
- Product names in the lecture (PaLM, Bard, LaMDA) are dated; the concepts are stable.

## Interview questions
1. **Define generative AI.** AI that learns the structure of training data and generates new samples (text, images, audio, code) when prompted.
2. **Give causes of hallucination.** Insufficient or noisy training data, missing context, weak constraints; fix with grounding (RAG), better prompts and verification.
3. **What is text-to-task?** A model trained to take an action from text input, such as navigating a UI; today usually called tool use or agents.
4. **Transformer high level?** Attention-based sequence model with encoder and/or decoder stacks that process tokens in parallel.
5. **What is a foundation model good for?** Reusing one pre-trained model across tasks via prompting, fine-tuning or retrieval.

## Recap
- Generative AI: learn a distribution, then sample new content.
- LLMs predict the next token; useful but pattern-based.
- Model families are defined by input and output modality.
- Hallucination comes from data gaps and lack of grounding.
- Prompt design is the cheapest control knob.
- Foundation models are adapted rather than trained from scratch.

## Sources
- `ML/ALL.md` p.009 "Learn GenAI" (Coursera lecture transcript, pasted twice; also a Medium intro link)
- p.011 "Course", p.012 "Prompt", p.002-p.004 (slide images, not viewable in this pass; text of the lecture used instead)
