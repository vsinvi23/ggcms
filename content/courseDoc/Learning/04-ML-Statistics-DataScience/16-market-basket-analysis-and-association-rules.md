# Market basket analysis and association rules (Apriori)

## Why it matters
"People who buy X also buy Y" drives combo offers, shelf placement and recommendations. Association rule mining is the classic unsupervised technique for it, and the metrics (support, confidence, lift) are a frequent interview question.

## Core ideas
- **Transaction**: the set of items in one purchase (one basket).
- **Itemset**: a set of items. **Rule** A => B: if the basket contains A, it tends to contain B.
- **Support(A => B)** = (transactions containing both A and B) / (all transactions). How common the combination is.
- **Confidence(A => B)** = (transactions containing both A and B) / (transactions containing A). Conditional probability P(B | A).
- **Lift(A => B)** = support(A and B) / (support(A) * support(B)) = confidence / support(B). Compares the observed co-occurrence with what independence would give. Lift greater than 1 means a positive association (buying A makes B more likely); equal to 1 means independent; less than 1 means a negative association. The notes: higher lift is more interesting, and lift below 1 means "not interesting".
- **Co-occurrence matrix**: counts of how often each pair of products appears together.
- **Apriori principle**: every subset of a frequent itemset is frequent; conversely, any superset of an infrequent itemset is infrequent. This lets the algorithm prune candidates level by level.
- Retail context in the notes: combo offers, impulse purchases near the billing counter, and shelf position (lower, middle, top shelf each have a return on investment; premium items placed accordingly). Item placement is itself a recommendation.

## How it works
Apriori:
1. Choose a minimum support threshold.
2. Find all frequent single items.
3. Join frequent k-itemsets to form candidate (k+1)-itemsets, prune any with an infrequent subset, and count support.
4. Repeat until no new frequent itemsets appear.
5. For each frequent itemset generate rules and keep those above a minimum confidence; rank by lift.

The course worked example (Excel) uses five customers: 1 {Orange Juice, Soda}; 2 {Milk, Orange Juice, Window Cleaner}; 3 {Orange Juice, Detergent}; 4 {Orange Juice, Detergent, Soda}; 5 {Window Cleaner, Soda}. Counts: OJ 4, Soda 3, both 2.
- Rule {Soda} => {Orange Juice}: support 2/5 = 0.4; confidence 2/3 = 0.667; lift = 0.4 / (3/5 * 4/5) = 0.4 / 0.48 = 0.833.
- Rule {Orange Juice} => {Soda}: support 0.4; confidence 2/4 = 0.5; lift 0.833.
- Rule {Orange Juice, Detergent} => {Soda}: support 1/5 = 0.2; confidence 1/2 = 0.5; lift 0.833.
All three have lift below 1, so despite a decent confidence, soda and orange juice appear together less than independence would predict; the rule is not interesting.

> **Note (source conflict):** the notes define confidence as "number of transactions in which all items are present / total number of transactions containing" and then compute it as 2/3 for soda. The correct wording: confidence = transactions containing both / transactions containing the **antecedent** (soda is in 3 baskets). The numbers in the notes (0.667) are right.

Applications in the source article: adverse drug reaction detection from patient data, market basket analysis, and auto-complete suggestions. [added background] Modern alternatives to Apriori are FP-Growth and Eclat, which avoid generating many candidates.

## Example
```python
T = [{"OJ", "Soda"}, {"Milk", "OJ", "WC"}, {"OJ", "Det"},
     {"OJ", "Det", "Soda"}, {"WC", "Soda"}]
N = len(T)
support = lambda s: sum(set(s) <= t for t in T) / N

def rule(a, b):
    s = support(set(a) | set(b))
    conf = s / support(a)
    lift = conf / support(b)
    return round(s, 2), round(conf, 3), round(lift, 3)

print(rule({"Soda"}, {"OJ"}))      # (0.4, 0.667, 0.833)
print(rule({"OJ"}, {"Soda"}))      # (0.4, 0.5, 0.833)
```

In R: `library(arules); rules <- apriori(trans, parameter = list(supp = 0.2, conf = 0.5)); inspect(sort(rules, by = "lift"))` (not run here). In Python the `mlxtend` package offers `apriori` and `association_rules`.

![Applications of the Apriori algorithm](assets/apriori-algorithm-applications.jpg)

Figure: an infographic naming three Apriori applications: detecting adverse drug reactions, auto-complete applications and market basket analysis. The learning point: Apriori finds items that frequently occur together, so it applies wherever co-occurrence in transactions matters, not just retail.

![Search box auto-complete suggestions](assets/search-autocomplete-example.jpg)

Figure: a search box suggests completions after the user types a partial word. The source cites this as an auto-complete application of frequent-pattern mining: the suggestions reflect terms that commonly follow the typed prefix.

## Pitfalls and misconceptions
- High confidence can be meaningless if B is simply very common; check lift.
- Low minimum support yields a combinatorial explosion of itemsets.
- Rules show association, not causation; "bread and butter" may share a shelf or promotion.
- Support depends on basket count; tiny samples (five baskets) give unstable rules.
- Rare but valuable items need low support thresholds or targeted analysis.

## Interview questions
1. **Define support, confidence and lift.** Joint frequency; conditional probability of B given A; confidence divided by the base rate of B.
2. **What does lift = 1 mean?** A and B are independent.
3. **What is the Apriori property?** Subsets of frequent itemsets are frequent; supersets of infrequent ones are infrequent.
4. **Why is Apriori slow on large data?** It generates and counts many candidates over multiple passes; FP-Growth avoids this.
5. **Is association rule mining supervised?** No; it discovers patterns without labels.

## Recap
- Support = how often; confidence = P(B | A); lift = confidence / P(B).
- Lift > 1 positive, < 1 negative association.
- Apriori prunes with the downward-closure property.
- Always rank by lift, not confidence alone.
- Uses: combo offers, shelf layout, recommendations, drug-reaction mining.

## Sources
- `ML/ALL.md` p.060 "10 - Recommendation - Market basket analysis" (Excel screenshot viewed, not embedded because it shows the user's desktop), p.036 (Apriori section)
