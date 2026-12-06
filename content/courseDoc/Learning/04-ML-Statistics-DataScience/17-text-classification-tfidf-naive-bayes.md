# Text classification: bag of words, TF-IDF, feature reduction and Naive Bayes

## Why it matters
Document and ticket classification is a staple project, and the 2019 hackathon notes record a clear experimental design for it: which preprocessing and feature representation gives the best accuracy. The lessons (stop words, stemming, TF-IDF, smoothing, feature reduction) still apply before you reach for embeddings or LLMs.

## Core ideas
- **Topic (document) classification**: assign one of several topics to a document. Accuracy tends to fall as the number of topics grows.
- **Count vectoriser (bag of words)**: each document becomes a vector of integers, the number of times each vocabulary word occurs. **Binary vectoriser**: 1 if the word occurs, else 0.
- **Term frequency (TF)**: how often a word appears in a document. **Inverse document frequency (IDF)**: how rare the word is across the corpus, measuring how distinguishing it is. **TF-IDF** = TF * IDF. The count vectoriser's flaw (per the notes): it counts frequency irrespective of how common or rare the word is across documents, ignoring how much it distinguishes documents.
- **Stop words**: very common words ("the", "from", "to") that carry little meaning. **Stemming**: map word forms to a root (walk 3, walked 4, walking 6 become walk 13).
- **Naive Bayes** with **smoothing**: Naive Bayes multiplies per-word probabilities given the class; smoothing (such as Laplace, add-alpha) gives unseen words non-zero probability. A paper in the notes reports smoothing improved Naive Bayes on short texts, with absolute discounting and two-stage smoothing best.
- **Feature selection**: keep a subset of the original features. **Feature extraction**: transform to a new, smaller feature space (such as PCA); features may not be human-readable. Both optimise a criterion function. The notes' papers used chi-squared and PCA, and found any reduction beats none, and good extraction can beat selection.
- **Information gain**: reduction in entropy from knowing a feature; used to keep the most informative words.
- **Popularity vs rarity features**: a feature extraction approach combining the most frequent topic-related terms and the rarest topic-related terms.

## How it works
Experiment design from the hackathon project (each step changes one thing and measures accuracy):
- A: remove headers and footers (From, Subject and so on).
- B: remove stop words.
- C: stem words.
- D: replace counts with TF-IDF (the core hypothesis).
- E: train the Naive Bayes classifier on the feature vectors.
- F: add smoothing.

Hypothesis framing used in the notes: H1 says adding IDF to TF improves document classification accuracy by up to 5 percent; H0 says it does not improve it by 5 percent. Compare with a significance test over repeated splits ([hypothesis testing](10-descriptive-vs-inferential-statistics-and-hypothesis-testing.md)). The project's conclusion: TF-IDF outperformed binary and count vectorisers; count beat binary generally but did worse than binary when stop words were not removed.

Reading notes from a related paper: only words occurring more than three times were kept to limit vocabulary (another paper used five); even so, spaces of 10,000 or more dimensions arise, so information gain selects a subset. SVMs cope with high-dimensional text without heavy feature selection; as the number of topics grew, the other algorithms' accuracy dropped more steeply than random forest's. The same notes distinguish word embeddings, which handle semantic relations between words that TF-IDF cannot ([NLP tooling](../03-AI-LLM-GenAI-Foundations/12-nlp-ner-and-text-tooling.md)). Public datasets named: the Reuters collection, DMOZ Open Directory (and 20 Newsgroups, the source of the header/footer experiment).

## Example
```python
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

train = ["the team won the match", "a great goal in the match", "players score goals",
         "the court ruled on the law", "the judge reviewed the law", "lawyers argue the case"]
labels = ["sport", "sport", "sport", "legal", "legal", "legal"]

model = make_pipeline(TfidfVectorizer(stop_words="english"),
                      MultinomialNB(alpha=1.0))      # alpha = Laplace smoothing
model.fit(train, labels)
print(model.predict(["the judge won the case", "goal in the match"]))   # ['legal' 'sport']
```

To compare representations, swap `TfidfVectorizer` for `CountVectorizer` or `CountVectorizer(binary=True)` and score each on a held-out split with the same random seed.

## Pitfalls and misconceptions
- Fit the vectoriser on training data only; fitting on all data leaks vocabulary and IDF.
- Stemming and stop-word removal help some tasks and hurt others (negation in sentiment).
- Accuracy alone on many imbalanced topics hides weak classes; check per-class precision and recall.
- The headers and footers of the newsgroup data identify the group, so leaving them in inflates accuracy.
- The Naive Bayes independence assumption is false for language, but the classifier still ranks well.

## Interview questions
1. **What does IDF capture?** How rare a word is across documents, so common words get low weight.
2. **Why smooth Naive Bayes?** To avoid zero probabilities for unseen words.
3. **Feature selection vs extraction?** Keep a subset of original features versus build new transformed ones.
4. **Why does TF-IDF beat raw counts?** It down-weights uninformative common words and up-weights distinguishing ones.
5. **Why high-dimensional text suits SVM?** Margin-based training copes with many sparse features without much selection.

## Recap
- Pipeline: clean, tokenise, stop words, stem, vectorise (TF-IDF), classify.
- Smoothing handles unseen words.
- Reduce features by information gain, chi-squared or PCA.
- Fit vectorisers on training data only.
- Embeddings handle semantics that bag-of-words cannot.

## Sources
- `ML/ALL.md` p.068 "Hackathon - learning Pointers", p.069 (project report excerpt on Naive Bayes smoothing and the experiments), p.061 "DataIku" (TF-IDF vs count vectoriser notes), p.072 "Data Sets", p.076 "NLP" (images not viewed)
