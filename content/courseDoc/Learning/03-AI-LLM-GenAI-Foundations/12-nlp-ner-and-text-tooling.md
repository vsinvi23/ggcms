# NLP tooling: NER, text preprocessing, embeddings and PII detection

## Why it matters
Before LLMs, most text work used a toolkit of preprocessing, named entity recognition (NER), embeddings and regexes. These are still used for data cleaning, redaction and cheap classification features. The notes cover spaCy, NLTK, Flair and TextBlob, a Dataiku text-classification workshop, and a set of PII regexes from a hackathon.

## Core ideas
- **Tokenisation, stop words, stemming, lemmatisation**: split text into tokens; drop very common words ("is", "are", "to", "for") that add little meaning; reduce words to a root. Stemming chops suffixes ("taken" is a derived form of "take"); lemmatisation maps to the dictionary form using vocabulary and grammar (NLTK offers a lemmatiser). [added background] Stemming is crude and can produce non-words; lemmatisation is slower but linguistically correct.
- **Corpus**: the collection of documents or words used.
- **Named entity recognition (NER)**: finding and typing spans such as people, organisations, places, dates and amounts. The notes: spaCy's NER was trained on the OntoNotes 5 corpus. [added background] Its labels include PERSON, ORG, GPE, LOC, DATE, TIME, MONEY, PERCENT, QUANTITY, CARDINAL and others.
- **BILUO tagging**: the scheme the notes use to describe entity boundaries token by token: B (begin), I (inside), L (last), U (unit, single-token entity), O (outside).
- **Embeddings**: dense vectors per word or text capturing meaning. The notes mention fastText embeddings (trained by Facebook on a large corpus). Different embeddings differ mainly in the corpus they were trained on.
- **Bag of words vs embeddings**: count vectors (CountVectorizer) and TF-IDF treat each word independently and take lots of space; two sentences with similar meaning but different words look unrelated. Embeddings capture semantic relations.
- **Sentiment analysis**: classifying text as positive or negative; usable as a feature for another classifier.

## How it works
Typical pipeline from the workshop notes: clean text, extract features (entity counts, sentiment, TF-IDF or embeddings), train a classifier. Sequence models named in the notes: CNN, RNN and Hierarchical Attention Network (HAN) for text classification; recurrent models can improve performance because they use word order. Adding entity features from spaCy to a platform recipe was done by calling the library in code when the platform did not support the needed entity types. TF-IDF "works better than CV (count vectoriser) as it gives weight to words"; see [text classification](../04-ML-Statistics-DataScience/17-text-classification-tfidf-naive-bayes.md).

Tools compared:

| Tool | Role |
|---|---|
| spaCy | fast production NLP; pretrained pipelines with NER |
| NLTK | teaching toolkit; tokenisers, stemmers, lemmatiser, corpora |
| Flair | contextual-embedding based sequence tagging (high NER accuracy) |
| TextBlob | simple API for sentiment and POS tagging |
| scrubadub | detects and removes PII in text |
| Faker | generates realistic fake data for anonymisation tests |

## Example
NER with spaCy (install `spacy` and run `python -m spacy download en_core_web_sm` first):

```python
import spacy
nlp = spacy.load("en_core_web_sm")
doc = nlp("Apple opened an office in Pune on 5 March 2019 for 20 million dollars.")
for ent in doc.ents:
    print(ent.text, ent.label_)
# typical output: Apple ORG, Pune GPE, 5 March 2019 DATE, 20 million dollars MONEY
```

PII patterns the hackathon collected (email, IPv4, PAN card, credit card, SSN, phone, dates and others, as Python regexes) are a good way to see rule-based detection. Three that are easy to get right:

```python
import re
email = re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')
ipv4  = re.compile(r'\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b')
pan   = re.compile(r'\b[A-Z]{5}[0-9]{4}[A-Z]\b')       # Indian PAN format

text = "mail a.b@ex.com from 192.168.1.10 and 300.1.1.1; PAN ABCDE1234F"
print(email.findall(text), ipv4.findall(text), pan.findall(text))
# ['a.b@ex.com'] ['192.168.1.10'] ['ABCDE1234F']  (300.1.1.1 is rejected)

def luhn_ok(number: str) -> bool:                      # filter credit-card false positives
    d = [int(c) for c in number if c.isdigit()][::-1]
    return (sum(d[0::2]) + sum(sum(divmod(2 * x, 10)) for x in d[1::2])) % 10 == 0
print(luhn_ok("4111 1111 1111 1111"))                  # True (standard test number)
```

## Figures from the course material

These slides come from a machine learning video course (OneNote p.076). The screenshots also showed an unrelated work log on the right; only the slide area is used.

![Slide: text mining definition](assets/text-mining-and-nlp-definition.png)

Figure: text mining is deriving high-quality information from text. The overall goal is turning text into data for analysis using natural language processing.

![Slide: NLP as the overlap of computer science, AI and human language](assets/what-is-nlp-venn.png)

Figure: NLP sits where computer science, artificial intelligence and human language overlap. The word cloud (text, mining, analysis, tool) hints at its link to text mining.

![Slide: autocomplete and spam detection](assets/text-mining-autocomplete-spam.png)

Figure: examples of text mining in daily products: search autocomplete and spam detection.

![Slide: predictive typing and spell checker](assets/text-mining-predictive-typing-spellcheck.png)

Figure: predictive typing suggests the next word on a phone keyboard and a spell checker flags a misspelt word; both predict from text statistics.

![Slide: sentiment analysis, chatbot, speech recognition, machine translation](assets/applications-of-nlp.png)

Figure: four classic NLP applications: sentiment analysis, chatbots, speech recognition and machine translation.

## Pitfalls and misconceptions
- Regexes find format, not meaning: 16 digits are not necessarily a card number. Validate with a checksum (Luhn) and context.
- NER models trained on news text perform poorly on logs, tickets and informal text; fine-tune or add rules.
- Removing stop words can hurt tasks like sentiment ("not good").
- Stemming before embedding is unnecessary; embeddings handle word forms.
- Do not paste real personal data into online tools while testing PII detectors; use Faker.

## Interview questions
1. **Stemming vs lemmatisation?** Stemming truncates by rule; lemmatisation returns the dictionary form using vocabulary and part of speech.
2. **What is NER and how are boundaries encoded?** Typed span detection; BIO or BILUO tags mark begin, inside, last, unit and outside tokens.
3. **Why are embeddings better than bag of words?** They capture semantic similarity and are compact, unlike sparse independent word counts.
4. **How would you detect PII in text?** Combine regexes, checksums, dictionaries and an NER model, then review false positives.
5. **TF-IDF intuition?** Words frequent in a document but rare across the corpus get higher weight.

## Recap
- Clean, tokenise, normalise, then featurise.
- NER finds typed entities; BILUO marks boundaries.
- Embeddings beat bag-of-words for meaning.
- PII detection needs regex plus validation plus NER.
- spaCy for production, NLTK for teaching, Flair for accuracy, TextBlob for quick sentiment.

## Sources
- `ML/ALL.md` p.030 "NER - Spacy, NLTK, FLAIR, textblob" (images not viewable), p.061 "DataIku" (text part), p.070 "More Links and info to learn", p.071 (stray regex dump, see review), p.076 "NLP" (screenshots; one typed question about Naive Bayes for movie reviews)
