# Data science tooling, courses and datasets: Dataiku, INSAID, resource lists

## Why it matters
Choosing a platform and a learning path, and knowing where to get practice data, saves months. The notes collect a Dataiku DSS hackathon, the INSAID programme outline, a long personal link list and several dataset pages. This doc keeps the structure and the most useful pointers (5-10 per topic) and drops the rest.

## Core ideas
- **Dataiku DSS** (Data Science Studio): a collaborative platform for visual data pipelines. Key objects [added background]: **datasets** (connections to data), **recipes** (visual or code steps that produce new datasets), **visual analysis and ML** (AutoML model training) and **notebooks** (Python, R). Code recipes can use libraries such as spaCy. The hackathon used it for text classification with: stop-word removal, stemming and lemmatisation (NLTK), corpus building, downloading pre-trained embeddings (fastText, trained by Facebook on a large corpus), named entity recognition, sentiment analysis as a recipe, and comparing CNN, RNN and Hierarchical Attention Network text classifiers. See [NLP tooling](../03-AI-LLM-GenAI-Foundations/12-nlp-ner-and-text-tooling.md) and [text classification](17-text-classification-tfidf-naive-bayes.md).
- **INSAID programme** (outline in the notes): ten terms: (1) Python and statistics, (2) data visualisation and EDA, (3) ML foundation plus minor project, (4) ML intermediate, (5) ML basics for AI recap, (6) capstone and industry immersion, (7) TensorFlow and Keras, (8) deep learning foundation plus minor project, (9) NLP I, (10) computer vision I. The tooling summary: collect, clean, transform, analyse, predict; Pandas for cleaning, Matplotlib, Seaborn and Bokeh for visualisation, scikit-learn for prediction.
- **Data scientist skill triangle** (course slide, as typed in the notes): computer science (programming and non-programming), mathematics (calculus, statistics) and domain expertise. Two rules from the session: the goal of data science is to solve a business problem (not to build a software application), and be a jack of all tools but master of one (the course recommends Python).
- **Other tools listed**: R, Python, Tableau, Cognos, Power BI, Weka, Jupyter, Matlab (a "From Matlab" page is empty).

## How it works
Typical platform workflow: connect data, build recipes (clean, join, feature-engineer), train and compare models, deploy as a scenario or API. For learning, combine: one structured course (the notes list Coursera ML by Andrew Ng, the IBM Data Science certificate, fast.ai and a deep learning specialisation), one hands-on practice source (Kaggle) and books or handbooks (Python Data Science Handbook, free online).

### Links kept (by topic)
| Topic | Pointer | Use |
|---|---|---|
| Roadmaps | Machine Learning Mastery "start here" and statistics mini-course | structured self-study |
| Python data science | Python Data Science Handbook (free online), Analytics Vidhya Python tutorials | NumPy, Pandas, Matplotlib, scikit-learn |
| Math | MIT 18.06 Linear Algebra, Khan Academy statistics, Essence of Linear Algebra videos | foundations |
| Deep learning | fast.ai practical course, d2l.ai (Dive into Deep Learning), deeplearning.ai specialisation | neural networks |
| University ML courses | Stanford CS229 and CS109, Berkeley CS294 | rigorous theory |
| Projects | curated beginner project lists (Dezyre, EliteDataScience), awesome-project-ideas | portfolio |
| Visual storytelling | storytellingwithdata.com | communicating results |

Dropped from the notes: affiliate-tagged course URLs, an expired corporate video portal, internal Dataiku hostnames and the shared training login (the page contained usernames and passwords, which are [redacted] and should be rotated if still in use), and a long list of legal, finance and economics PDFs.

### Datasets
- **UCI Machine Learning Repository**: classic tabular datasets (one UCI folder was noted). Used for the regression exercise in the Day 8 notes.
- **Built-in R data**: `mtcars`, `iris`, `airquality` (see the R docs).
- **Text**: Reuters collection, DMOZ Open Directory, 20 Newsgroups ([text classification](17-text-classification-tfidf-naive-bayes.md)).
- **Document corpora for NLP and PII experiments**: the hackathon gathered public legal documents (credit card agreements, terms and conditions, court judgements, retainer agreements) and public financial and economic reports. Useful for entity and PII detection practice when the data is public.
- **Kaggle** and Hugging Face Datasets for competitions and modern corpora.

## Example
A scikit-learn version of the INSAID tool chain (Pandas to clean, scikit-learn to predict):

```python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression

df = pd.DataFrame({"size": [50, 60, None, 80, 100, 120],
                   "rooms": [1, 2, 2, 3, 3, 4],
                   "price": [150, 180, 200, 240, 290, 350]})
X, y = df[["size", "rooms"]], df["price"]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.33, random_state=0)
model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LinearRegression())
model.fit(Xtr, ytr)
print(model.score(Xte, yte))
```

Pipelines keep imputation and scaling inside cross-validation, avoiding leakage.

## Pitfalls and misconceptions
- A visual platform does not remove the need to understand the model; always inspect the generated settings.
- The notes' view that online courses alone are insufficient has merit: build projects.
- Public datasets may include personal data or licence limits; check before reuse.
- Shared training accounts and passwords in notes are a security risk; never store them in documents.
- Course outlines are not curricula quality guarantees; verify content against the syllabus you need.

## Interview questions
1. **What is a recipe in Dataiku?** A step (visual or code) that transforms input datasets into output datasets.
2. **Why use pipelines in scikit-learn?** To apply preprocessing consistently inside cross-validation and avoid leakage.
3. **Name tools for visualisation in Python.** Matplotlib, Seaborn, Bokeh.
4. **Where do you find practice datasets?** UCI, Kaggle, Hugging Face, built-in R datasets.
5. **How would you plan self-study for ML?** Maths and statistics foundations, Python, supervised and unsupervised ML, projects, then deep learning.

## Recap
- Dataiku: datasets, recipes, models, notebooks.
- INSAID: ten terms from Python and statistics to NLP and vision.
- Keep a short curated list: one roadmap, one handbook, one math course, one deep learning course.
- Use public data for practice; never keep credentials in notes.
- Build projects; courses alone are not enough.

## Sources
- `ML/ALL.md` p.061 "DataIku", p.067 "Dataiku" (credentials, redacted), p.063 "INSAID", p.062 "My Links", p.064 "Data set Link", p.072 "Data Sets", p.070 "More Links and info to learn", p.042 "ML Tools" (screenshots), p.074 "Edureka" and p.077 "SimpliLearn" (course screenshots, mostly not viewed)
