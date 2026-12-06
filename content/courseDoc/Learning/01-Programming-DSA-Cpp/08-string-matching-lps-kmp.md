# String matching: the LPS array and KMP

## Why it matters
The longest-prefix-suffix (LPS) array is the heart of the Knuth-Morris-Pratt (KMP) algorithm, which finds a pattern in a text in linear time instead of O(n*m). Computing LPS in O(n) is a classic interview question, and the trick behind it (amortised pointer fallback) is easy to forget.

## Core ideas
- **Prefix** of a string: a leading part. **Suffix**: a trailing part.
- **Proper** prefix or suffix: not the whole string.
- **LPS[i]**: the length of the longest proper prefix of `s[0..i]` that is also a suffix of `s[0..i]`.
- Z-algorithm is an alternative linear-time approach (listed in the competitive course syllabus) [added background].

## How it works
The source notes (from a Scaler class) record one key fact: **LPS[i+1] <= LPS[i] + 1**. The value can grow by at most one per character.

Reasoning in the handwritten notes: if the border of `s[0..i+1]` has length x, then dropping the last character from both the prefix and the suffix leaves a border of `s[0..i]` of length x-1. So `LPS[i] >= x - 1`, i.e. `LPS[i+1] <= LPS[i] + 1`.

![Handwritten derivation that LPS[i+1] is at most LPS[i]+1](assets/kmp-lps-recurrence-notes.png)

The image shows the derivation with symbols S0..S4 matching S(i-3)..S(i+1), the example "c a c y c a c" with partial LPS values, and the highlighted inequality LPS[i+1] <= LPS[i] + 1 labelled as a "50% solution".

To compute `LPS[i]`:
1. Let `x = LPS[i-1]`, the current candidate border length.
2. While `s[x] != s[i]`, fall back: `x = LPS[x-1]`; if `x == 0`, stop (the notes break at zero).
3. If `s[x] == s[i]`, extend: `LPS[i] = x + 1`; otherwise `LPS[i] = 0`.

![Loop that sets LPS[i], with a long worked example](assets/kmp-lps-computation-loop.png)

The image traces `abcabdabcabeabcabdabcab...` (indices up to 23): the candidate length falls 11, then 5, then 2, and matches at 2, so LPS[23] = 3. Each fallback shortens the candidate along the chain of borders.

Complexity is O(n): `x` rises by at most one per character, and each fallback decreases it, so total fallbacks are at most n (amortised) [added background].

### Figure: why LPS grows by at most one per step

![Handwritten notes: lps[i+1] <= lps[i] + 1](assets/kmp-lps-increase-by-at-most-one.png)

Handwritten notes derive the bound: if `lps[i+1] = x`, then `lps[i] >= x - 1` (drop the last character of the matched border), so `lps[i+1] <= lps[i] + 1`. The page labels this a "50% solution" and adds that the LPS value can rise by at most 1 per position; a small `a a a a c` example sits below with a row of numbers 0 to 4 (my reading: values that climb by one). Take from it: the LPS value either grows by exactly 1 or falls back, which is what makes the construction O(n) amortised.

### Figure: the fallback while-loop

![Handwritten fallback trace and the for/while loop for LPS](assets/kmp-lps-fallback-while-loop.png)

The right half is the loop: `for i = 1..N-1`: set `x = lps[i-1]`; `while (str[x] != str[i]) x = lps[x-1]`; then `lps[i] = x + 1`. The left half traces one case: start from a long border (x = 11), the next character does not match, so jump to `x = lps[x-1]` (5), then again (2), and stop at a match giving `lps[i] = 3` (numbers as I read them from the handwriting). Take from it: a mismatch never restarts from 0; it hops down the chain of shorter borders.

> **Note (source clarification):** the sketched loop omits the guard `x > 0`. A correct implementation must stop falling back at `x == 0` (if `str[0] != str[i]` then `lps[i] = 0`) and add 1 only on a real match. [added background]

## Example
```cpp
#include <string>
#include <vector>

std::vector<int> buildLps(const std::string& s) {
    std::vector<int> lps(s.size(), 0);
    for (size_t i = 1; i < s.size(); ++i) {
        int x = lps[i - 1];
        while (x > 0 && s[x] != s[i]) x = lps[x - 1];   // fall back along borders
        if (s[x] == s[i]) ++x;
        lps[i] = x;
    }
    return lps;
}

// All start indices of pattern p in text t
std::vector<int> kmpSearch(const std::string& t, const std::string& p) {
    std::vector<int> res;
    if (p.empty()) return res;
    std::vector<int> lps = buildLps(p);
    int x = 0;
    for (size_t i = 0; i < t.size(); ++i) {
        while (x > 0 && p[x] != t[i]) x = lps[x - 1];
        if (p[x] == t[i]) ++x;
        if (x == (int)p.size()) { res.push_back(int(i + 1 - p.size())); x = lps[x - 1]; }
    }
    return res;
}
```

`buildLps("cacycac")` returns `[0,0,1,0,1,2,3]`. (The handwritten example shows 0 0 1 0 under the first four letters and 2, 3 under the last two; the value 1 for the fifth letter is simply not written.)

## Pitfalls and misconceptions
- Resetting `x` to 0 on a mismatch instead of falling back along the LPS chain makes it O(n*m).
- Indexing: the fallback is `lps[x - 1]`, not `lps[x]`.
- LPS is a property of the **pattern**, computed once.
- A border must be proper; do not count the whole string.
- Overlapping matches must be reported: after a match set `x = lps[x-1]`.

## Interview questions
1. **What does LPS[i] mean?** Length of the longest proper prefix of `s[0..i]` that is also its suffix.
2. **Why is building LPS linear?** The candidate length grows by at most one per character and each fallback shrinks it.
3. **Why does KMP never move backwards in the text?** On mismatch it reuses the border information to shift the pattern instead of rescanning.
4. **Worst-case complexity of KMP?** O(n + m) time, O(m) space.
5. **Another application of LPS?** Smallest period of a string: `n - LPS[n-1]` if it divides `n`.

## Recap
- LPS = longest proper border per prefix.
- `LPS[i+1] <= LPS[i] + 1`.
- Fall back with `x = LPS[x-1]` until a match or zero.
- Total time O(n + m) for KMP.
- Same idea is used for periodicity and repeated-pattern checks.

## Sources
- LearnRevisit p.033 "Scaler training" (images p033_img01, img03, img05 used; img02 and img04 are further handwritten steps, not viewed in detail). Credentials present in the page were not copied.
- LearnRevisit p.032 "Course for competitive programming" (KMP, Z-algorithm in syllabus).
