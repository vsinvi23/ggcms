# AI, ML, DL and generative AI: the landscape

## Why it matters
Interviews and design discussions start by placing a technique on the AI map: is it rule-based, classical ML, deep learning or generative? Getting the nesting and the vocabulary right avoids muddled conversations about "AI" that mean four different things.

## Core ideas
- **Artificial intelligence (AI)**: the broad goal of building systems that perform tasks normally needing human intelligence. Definitions differ by source. Per the source notes: the October 2023 US Executive Order says a machine-based system that, for human-defined objectives, makes predictions, recommendations or decisions influencing real or virtual environments; ISO/IEC 22989 says the capability of an engineered system to acquire, process and apply knowledge and skills; the EU AI Act uses a similar objectives-and-outputs definition; Russell and Norvig define AI as the study of agents that receive percepts and take actions.
- **Machine learning (ML)**: a subset of AI. A program trains a model from input data, then predicts on new data from the same distribution, without explicit rules for each case.
- **Deep learning (DL)**: a subset of ML using multi-layer artificial neural networks. CNNs suit images, RNN/LSTM/GRU variants suit sequences and time series, and transformers (attention-based) dominate language.
- **Generative AI**: models that generate new content (text, images, audio, code) learned from training data. Mostly deep learning.
- **Foundation model**: a large model pre-trained on broad data and adapted (prompting, fine-tuning, RAG) for many downstream tasks. Examples named in the source: GPT series, Claude, Llama, Gemini, Gemma.
- **LLM**: a foundation model for text. The source also uses "large image model" for image/video models; this is not a standard term (more usual: diffusion or text-to-image model).
- **Discriminative vs generative**: a discriminative model learns P(y | x), the label given the input. A generative model learns the joint distribution P(x, y) or P(x), so it can sample new x.

## How it works
The nesting is AI > ML > DL > generative AI. A common rule of thumb from the source: if the output `y` of `y = f(x)` is a number, class or probability (spam / not spam, predicted sales), it is predictive ML. If the output is natural language, an image or audio, it is generative.

```mermaid
flowchart TB
  AI[AI: any intelligent behaviour] --> ML[ML: learn from data]
  ML --> DL[Deep learning: multi-layer neural nets]
  DL --> GEN[Generative AI: create new content]
  GEN --> LLM[LLMs: text]
  GEN --> IMG[Image / video / audio models]
```

Supervised learning uses labelled data (features plus known outputs) to predict; unsupervised learning finds structure in unlabelled data; semi-supervised mixes a small labelled set with a large unlabelled one; reinforcement learning learns from rewards. See [ML foundations](../04-ML-Statistics-DataScience/01-ml-foundations-types-and-workflow.md).

Training means computing the model's parameters (weights and biases) so that inputs map to desired outputs. A source slide illustrates it with x = 1, 2, 3 and y = 1, 4, 9: the relation y = x squared is "learned", then used to predict y for x = 10.

![Training illustrated with a table of x and y values](assets/ml-training-concept.png)

The slide shows a table of input X, given output Y and the derived relationship, ending with a prediction row for X = 10 and the caption that training means computing coefficients such as weights and bias.

![Types of machine learning slide](assets/ml-types-overview.png)

The second slide defines supervised learning (features and labels, classification and regression) and unsupervised learning (inputs only, clustering, anomaly detection as a use case).
> **Note (source conflict):** the slide lists GANs and autoencoders under clustering. GANs and autoencoders are generative or representation-learning models, not clustering algorithms; K-means and DBSCAN are.

Where each technique shows up (examples from the source): Netflix recommendations and self-driving cars as AI applications; CNNs for object detection; RNNs for text and time series; foundation models adapted to domain tasks through fine-tuning on custom data.

## Example
Classify four systems:

| System | Output | Class |
|---|---|---|
| Spam filter returning spam / not spam | label | Discriminative ML |
| House-price regressor | number | Predictive ML |
| Image CNN labelling cat / dog | label | Deep learning, discriminative |
| Chatbot answering in prose | text | Generative AI (LLM) |

## Figures from the course material

These images come from generative AI intro slides and AI course videos (OneNote pages p.002, p.003, p.004, p.074).

![Slide: classic ML output types vs generative AI output types](assets/not-gen-ai-vs-gen-ai-output-types.png)

Figure: data goes into an ML system and produces an output y. If y is a number, a discrete value, a class or a probability, the system is classic (predictive) ML. If y is natural language, an image or audio, it is generative AI. The learning point is that the split is about the type of output, not the algorithm: both are trained from data.

![Slide listing LLM properties: large, general purpose, pre-trained and fine-tuned](assets/llm-large-general-purpose-pretrained.png)

Figure: the slide defines an LLM by three ideas. Large means a large training dataset and a large number of parameters. General purpose means one model handles many tasks, because human languages share common structure and few teams can afford a model per task. Pre-trained and fine-tuned means a base model is trained on broad data and then adapted to a task. Compare with [03 LLM inference](03-llm-inference-pipeline-and-parameters.md).

![Slide: evolution from LLM plus prompt to multi-agent systems](assets/ai-agents-evolution.png)

Figure: five stages: LLM plus prompt; LLM plus retrieval (RAG); LLM plus retrieval plus actions (tools); many tools with a reasoning loop; and multi-agent systems. Each stage adds a capability on top of the previous one. It shows where RAG ([04](04-embeddings-vector-stores-and-rag.md)) and frameworks ([05](05-llm-app-frameworks-semantic-kernel-langchain-ollama.md)) fit.

![Slide: a feed-forward network treats each input independently](assets/why-not-feedforward-network-photos.png)

Figure: a trained feed-forward network can be shown any random set of photographs, and the first photo does not change how it classifies the second. The elephant output at time t has no relation to the dog output at t-1. That independence is fine for photos but wrong for sequences.

![Slide: reading a book needs previous words](assets/why-not-feedforward-network-reading.png)

Figure: when you read a book you understand each word using the previous words. A feed-forward network gives independent outputs at t-2, t-1 and t, which is the weakness. Learning point: ordered data (text, speech, time series) needs a model with memory.

![Slide: RNN unrolled over time steps](assets/rnn-unrolled-solution.png)

Figure: the solution is a loop. The same cell A receives the input at time t plus information from the previous step, so the unrolled chain on the left equals one cell with a feedback loop on the right. [added background] Plain RNNs struggle with long-range dependencies; LSTM, GRU and attention-based models address this.

![Slide: RNN definition with a gym schedule analogy](assets/rnn-sequence-data-intro.png)

Figure: recurrent networks are designed to recognise patterns in sequences such as text, genomes, handwriting, speech and numerical time series. The analogy is a gym schedule repeated every third day: knowing where you are in the cycle tells you what comes next.

![Slide: CNN local connectivity diagram](assets/cnn-local-connectivity.png)

Figure: in a CNN each neuron connects to only a small region of the previous layer, not to every neuron as in a fully connected layer. This local connectivity cuts the number of parameters and suits images.

![Slide: digital transformation technical pillars](assets/thales-digital-transformation-technical-pillars.png)

Figure: a corporate slide frames digital transformation as connectivity/IoT feeding big data (data collection), big data feeding AI (knowledge, learning and evolving), and cybersecurity wrapping the loop (security of data, communication, applications and systems). The learning point: AI sits in a pipeline, so it depends on data volume and quality upstream and needs security around it.

![Slide: from classical algorithms to trustable and certifiable AI](assets/trustable-certifiable-ai-hybrid-ai-slide.png)

Figure: the slide argues that not every algorithm is AI, that AI is not only pattern recognition (image and speech perception is different from reasoning, commonsense and human-machine dialogue), and that critical B2B/B2G systems need explainability, validity and responsibility. The learning point: hybrid AI combines data-driven perception with symbolic reasoning.

![Slide: AI 3D strategy cube](assets/ai-3d-strategy-data-hybrid-symbolic-cube.png)

Figure: a cube whose axes are the AI approach (data-driven, hybrid, symbolic), the quality goal (trustable and certifiable AI), and human-AI dialogue, applied to use cases such as predictive life cycle, simulation, smart connectivity, collaborative decision, adaptive security, autonomous mobility and smart sensing. The learning point: choose the AI approach per use case, and treat trust and human interaction as first-class requirements.

![Slide: detecting violent behavior in real-time video](assets/supervised-video-violence-detection-use-case.png)

Figure: a supervised-learning use case that applies spatio-temporal motion analysis to a live video stream, highlighting regions of violent action with heat-map overlays. The stated value is real-time sorting of streams, meaningful alerts and higher supervisor efficiency. The learning point: supervised models can turn raw perception data into alerts, but need labelled examples of the target behaviour.

![Slide: conclusion, AI for critical systems](assets/embedded-hybrid-ai-data-models-engineering.png)

Figure: a triangle of data, models and AI engineering around "embedded hybrid AI". Notes say embedded AI needs hardware/software co-design and validation, classical approaches need qualified (often simulated) data sets, and hybrid AI combines learning with symbolic approaches. "TrUE AI" means transparent, understandable and ethical AI. The learning point: critical systems need validated data, robust model design and explainability together.

## Pitfalls and misconceptions
- "AI means LLM". Most deployed AI is still classical ML or rules.
- "Generative models cannot classify". They can; they are simply defined by the ability to model the data distribution and produce samples.
- The source says transformers "produced a 2018 revolution". The transformer paper ("Attention Is All You Need") is 2017; BERT and GPT-1 arrived in 2018.
- The source says ML's "main aim is to provide stats tools". Better: ML learns predictive functions from data; statistics supplies much of the theory.
- Hallucination is not only "nonsense words"; fluent, confident wrong statements are the real risk.

## Interview questions
1. **How do ML, DL and generative AI relate?** Nested subsets: generative AI is mostly deep learning, deep learning is a branch of ML, ML is a way to build AI.
2. **Discriminative vs generative?** Discriminative models P(y | x) to separate classes; generative models P(x, y) (or P(x)) and can create new samples.
3. **What is a foundation model?** A large pre-trained model adaptable to many tasks by prompting, fine-tuning or retrieval.
4. **What does "training" mean?** Fitting model parameters to data by minimising a loss, typically with gradient descent and backpropagation.
5. **How do you tell whether a task is generative?** If the output is open-ended content (text, image, audio) rather than a label or number.

## Recap
- AI contains ML, which contains DL, which contains most generative AI.
- Discriminative: P(y | x). Generative: P(x, y) or P(x).
- Output type (label/number vs content) is the quick test for "generative".
- Foundation models are pre-trained once, adapted many times.
- Training = learning parameters from data.
- Treat source claims about dates and "main aims" with care; see pitfalls.

## Sources
- `ML/ALL.md` p.005 "AI overview with ML and DL" (NotebookLM summary of a course)
- p.009 "Learn GenAI" (Coursera "Introduction to Generative AI" transcript)
- p.015 "Overview of AI and Security" (definitions)
- p.017 "Intro2 and Security" (slides: training, types of ML; images viewed)
- p.001 "Journey AI" (GPT-4 learning plan, see [doc 06](06-genai-learning-path-and-prompting.md))
