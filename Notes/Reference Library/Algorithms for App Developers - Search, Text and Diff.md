---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [algorithms, text, search, diff, editors, reference-library]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "The text algorithms app developers actually ship: fzf/VS Code-style fuzzy scoring for command palettes, tries and autocomplete, Levenshtein vs Damerau (OSA), Myers and patience diff, LCS, ropes and piece tables (VS Code's piece tree), KMP/Boyer-Moore and why you call the library, Unicode-aware comparison and collation, TF-IDF/BM25 ranking, and TextMate vs tree-sitter highlighting. Compact C# and TypeScript with the original papers."
use-when: ["building a command palette, quick-open or fuzzy file finder", "adding autocomplete, 'did you mean' or typo-tolerant search", "showing a diff between two versions of a file or document", "writing a text editor buffer or a big-text control", "sorting, comparing or searching user-visible text in any language", "ranking search results or picking a syntax highlighter"]
stack: [csharp, dotnet, typescript, web]
level: intermediate
---

# Algorithms for App Developers - Search, Text and Diff

> [!summary] TL;DR
> - **Command palette search** = subsequence match + bonuses (word start, camelCase, consecutive run) − gap penalties, then sort by score, then by length. Copy fzf's constants; don't invent your own.
> - **Typos** → Levenshtein for "did you mean" on small sets; use **OSA (restricted Damerau)** when swapped letters ("teh") are common. For big dictionaries use a library (SymSpell, a BK-tree), not a loop over every word.
> - **Diffs** → Myers (what Git uses by default) gives the *shortest* edit script; **patience** (or Git's histogram) gives the *most readable* one for code. Diff lines first, then words inside changed lines.
> - **Editor buffers** → a plain `string` or `StringBuilder` is fine to a few MB. Past that, use a **piece table** (VS Code) or **rope** (Zed, Xi, Helix). Don't build either for a settings textbox.
> - **String search and comparison** → call the library (`IndexOf(..., StringComparison.Ordinal)`, `Intl.Collator`). Decide *ordinal vs culture* on purpose for every comparison.
> - **Search ranking** → BM25 (`k1 = 1.2`, `b = 0.75`) beats raw TF-IDF and is built into SQLite FTS5, Lucene and Elasticsearch. Write your own only for small in-memory indexes.

## Use this note when

- You are building a quick-open box, command palette, launcher, file picker or any "type a few letters, see matches" list.
- You need autocomplete, spell suggestions or typo-tolerant matching.
- You need to show what changed between two texts (version history, sync conflicts, code review, "compare files").
- You are choosing or writing a text buffer for an editor, log viewer or large-document control.
- You sort, compare, search or deduplicate text a human typed, in any language.
- You need simple relevance ranking or must choose between TextMate grammars and tree-sitter.

Read something else when:
- You only need patterns (`Regex`, validation, extraction) → [[Regex and Text Processing Cheat Sheet]].
- You need search across millions of documents, a server, facets or analytics → [[Search and Analytics at Scale]].
- You need semantic / meaning-based search → [[RAG - Embeddings, Chunking and Vector Stores]].
- You need undo for the editor you are building → [[Undo Redo and Command History]] and the undo-tree section of [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]].

## How an AI should use this note

- **Open it when a feature searches, matches, compares, diffs, highlights or edits text:** command palettes, autocomplete, "did you mean", history diffs, a notes editor, syntax colouring, local search ranking.
- **Start at the Decision guide,** pick the section, and read its "use the library" advice before writing an algorithm by hand. Most sections end in "use X"; writing your own is the exception.
- **Check text handling first.** Section 9 (Unicode-aware comparison and collation) applies to almost every other section: normalise and case-fold before fuzzy matching, edit distance or search.
- **Verify any code here against the section's tests and the original paper** linked in Sources before shipping; some sections are sketches. Mark new code "not run" until it is tested.
- **Check library status and licence** (date of last release, MIT/Apache vs GPL) for any library the note recommends, on the day you add it.
- **Cite like this:** "Myers diff (Myers 1986), via Algorithms - Search, Text and Diff, section 5".

## Contents

1. [[#1. Fuzzy matching and scoring for command palettes]]
2. [[#2. Prefix tries and autocomplete]]
3. [[#3. Edit distance - Levenshtein and Damerau]]
4. [[#4. LCS - the idea under every diff]]
5. [[#5. Myers diff]]
6. [[#6. Patience diff]]
7. [[#7. Text buffers - rope and piece table]]
8. [[#8. String search - KMP, Boyer-Moore and why you use the library]]
9. [[#9. Unicode-aware comparison and collation]]
10. [[#10. Search ranking - TF-IDF and BM25]]
11. [[#11. Syntax highlighting - TextMate grammars vs tree-sitter]]
12. [[#Decision guide]]

---

## 1. Fuzzy matching and scoring for command palettes

**What it solves.** The user types `gco` and expects `git checkout` near the top, `GitCommitOptions.cs` close behind, and `big cookie` low or absent. Substring search ("contains") fails because the letters are not next to each other. You need a *subsequence* match (the pattern letters appear in order, gaps allowed) plus a *score* that rewards matches a human would mean.

**How tools do it.**
- **fzf** (junegunn/fzf, `src/algo/algo.go`) has two algorithms. `FuzzyMatchV1` finds the first match going forward, then scans backward from the end to find the tightest window, then scores it. It is fast but not optimal. `FuzzyMatchV2` is described in the source as a modified Smith-Waterman alignment: dynamic programming that finds the highest-scoring placement. Cost is O(pattern × text) per candidate.
- **Scoring constants in fzf** (from `algo.go`): match = 16, gap start = −3, gap extension = −1, boundary bonus = match/2 = 8, camelCase / letter-to-digit bonus = boundary + gap extension = 7, consecutive bonus = −(gap start + gap extension) = 4, and the first pattern character's bonus is doubled. Newer fzf versions tune boundary bonuses per "scheme" (`default`, `path`, `history`); whitespace boundaries get +2 in the default scheme.
- **VS Code** has its own fuzzy scorer for quick open and the command palette. It also rewards word starts, separators and consecutive runs, and sorts ties by label length and path. The exact weights change between versions; do not copy them from memory.
- **Smart case** (fzf, VS Code, many editors): case-insensitive unless the pattern contains an uppercase letter.

**When to use vs simpler options.**

| Situation | Use |
|---|---|
| Fewer than ~200 items, users type whole words | `Contains` with `OrdinalIgnoreCase` or a prefix match. Ship it. |
| Command palette, file finder, settings search | Subsequence + scoring (below). |
| Tens of thousands of candidates | Same scorer, but filter first with a cheap "all characters present in order" check, and re-score only the previous result set when the user types one more letter. |
| Typos in what the user typed ("chekout") | Fuzzy subsequence will not catch it. Add edit distance (section 3) as a fallback when there are no matches. |

**Complexity.** The greedy scorer below is O(text length) per candidate. A V2-style DP is O(pattern × text). For 50,000 file paths with a 4-letter pattern either is fine in a background thread; on the UI thread, debounce input (see [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]]) and cap work per keystroke.

**Code (TypeScript, a V1-style scorer with fzf's constants).** Returns a score and the matched positions so you can bold them in the list.

Not run — check before use.
```typescript
// Fuzzy subsequence matcher in the style of fzf's FuzzyMatchV1.
// Constants borrowed from fzf src/algo/algo.go.
const SCORE_MATCH = 16;
const SCORE_GAP_START = -3;
const SCORE_GAP_EXTENSION = -1;
const BONUS_BOUNDARY = SCORE_MATCH / 2;                               // 8
const BONUS_CAMEL = BONUS_BOUNDARY + SCORE_GAP_EXTENSION;             // 7
const BONUS_CONSECUTIVE = -(SCORE_GAP_START + SCORE_GAP_EXTENSION);   // 4
const BONUS_FIRST_CHAR_MULTIPLIER = 2;

type CharClass = "nonword" | "lower" | "upper" | "digit";

function charClass(c: string): CharClass {
  if (c >= "a" && c <= "z") return "lower";
  if (c >= "A" && c <= "Z") return "upper";
  if (c >= "0" && c <= "9") return "digit";
  if (/\p{L}/u.test(c)) return c !== c.toLowerCase() ? "upper" : "lower";
  return "nonword"; // space, / \ - _ . : etc.
}

function bonusAt(text: string, i: number): number {
  if (i === 0) return BONUS_BOUNDARY;
  const prev = charClass(text[i - 1]);
  const cur = charClass(text[i]);
  if (prev === "nonword" && cur !== "nonword") return BONUS_BOUNDARY;   // start of a word
  if (prev === "lower" && cur === "upper") return BONUS_CAMEL;          // camelCase hump
  if (prev !== "digit" && cur === "digit") return BONUS_CAMEL;          // letter -> digit
  return 0;
}

export interface FuzzyResult { score: number; positions: number[] }

export function fuzzyMatch(pattern: string, text: string): FuzzyResult | null {
  if (pattern.length === 0) return { score: 0, positions: [] };
  const caseSensitive = pattern !== pattern.toLowerCase();             // smart case
  const eq = (a: string, b: string) =>
    caseSensitive ? a === b : a === b || a.toLowerCase() === b.toLowerCase();

  // 1. Forward scan: earliest index where the whole pattern has appeared in order.
  let pi = 0, end = -1;
  for (let i = 0; i < text.length; i++) {
    if (eq(text[i], pattern[pi]) && ++pi === pattern.length) { end = i; break; }
  }
  if (end < 0) return null;

  // 2. Backward scan from `end`: latest start, i.e. the tightest window.
  pi = pattern.length - 1;
  let start = end;
  for (let i = end; i >= 0; i--) {
    if (eq(text[i], pattern[pi]) && --pi < 0) { start = i; break; }
  }

  // 3. Score the window left to right.
  let score = 0, run = 0, inGap = false, runBonus = 0;
  const positions: number[] = [];
  pi = 0;
  for (let i = start; i <= end && pi < pattern.length; i++) {
    if (eq(text[i], pattern[pi])) {
      let bonus = bonusAt(text, i);
      if (run === 0) runBonus = bonus;
      else {
        if (bonus >= BONUS_BOUNDARY && bonus > runBonus) runBonus = bonus;
        bonus = Math.max(bonus, runBonus, BONUS_CONSECUTIVE);           // consecutive chars keep the run's bonus
      }
      score += SCORE_MATCH + (pi === 0 ? bonus * BONUS_FIRST_CHAR_MULTIPLIER : bonus);
      positions.push(i);
      run++; inGap = false; pi++;
    } else {
      score += inGap ? SCORE_GAP_EXTENSION : SCORE_GAP_START;
      inGap = true; run = 0;
    }
  }
  return { score, positions };
}

// Rank: score desc, then shorter text first, then original order (stable sort).
export function rank(pattern: string, items: string[]): { item: string; r: FuzzyResult }[] {
  return items
    .map(item => ({ item, r: fuzzyMatch(pattern, item) }))
    .filter((x): x is { item: string; r: FuzzyResult } => x.r !== null)
    .sort((a, b) => b.r.score - a.r.score || a.item.length - b.item.length);
}

// Tiny check: "FooBar.ts" scores 32 - 3 - 1 + 23 = 51, "afterburner" scores 16 - 3 - 1 - 1 + 16 = 27.
console.assert(fuzzyMatch("fb", "FooBar.ts")!.score > fuzzyMatch("fb", "afterburner")!.score);
console.assert(fuzzyMatch("xyz", "FooBar.ts") === null);
```

**Pitfalls.**
- Lowercasing a whole string can change its length (`"İ".toLowerCase()` is two UTF-16 units), which breaks highlight positions. Compare per character, as above.
- JavaScript indexes UTF-16 code units, so an emoji is two "characters". For highlight positions on emoji-heavy text, segment with `Intl.Segmenter` first.
- A score alone is not a ranking. Add recency ("recently used commands first") and tie-break by length; that is what makes VS Code feel right.
- Path search: give the file *name* a much higher weight than the directory part, or `src/components/Button.tsx` loses to a long directory that happens to match.

**References.** fzf source, `src/algo/algo.go` (comments describe V1, V2 and the Smith-Waterman link) — <https://github.com/junegunn/fzf/blob/master/src/algo/algo.go>. Smith & Waterman, "Identification of common molecular subsequences", *Journal of Molecular Biology* 147 (1981), the alignment DP that V2 adapts.

---

## 2. Prefix tries and autocomplete

**What it solves.** Given a prefix ("con"), return the best completions ("console", "const", "continue") fast, often weighted by popularity or recency.

**When to use vs simpler options.**
- **Under ~100,000 words: a sorted array plus binary search is usually simpler and faster.** Sort once with `StringComparer.Ordinal`, binary-search the prefix, then walk forward while `StartsWith(prefix, StringComparison.Ordinal)`. Contiguous memory beats a pointer-heavy tree.
- **Trie** when you add words often, need per-node data (top-k completions cached on every node), or do prefix-walks character by character as the user types.
- **Compressed tries / radix trees** (edges hold strings, not single chars) when memory matters. **DAWG / FST** (Lucene's FST, Rust's `fst` crate) for huge static dictionaries.
- **Typo-tolerant completion** → fuzzy (section 1) or edit distance (section 3), not a trie on its own.

**Complexity.** Insert and prefix lookup are O(length of word). Collecting completions is O(size of the subtree) unless you cache the top k per node (then O(k)).

**Code (C#, trie with weighted top-k completion).**

Not run — check before use.
```csharp
using System.Text;

public sealed class Trie
{
    private sealed class Node
    {
        public readonly Dictionary<char, Node> Next = new();
        public int Weight = -1; // -1 = not the end of a word
    }

    private readonly Node _root = new();

    public void Add(string word, int weight = 0)
    {
        var n = _root;
        foreach (var c in word)
        {
            if (!n.Next.TryGetValue(c, out var child)) n.Next[c] = child = new Node();
            n = child;
        }
        n.Weight = Math.Max(n.Weight, weight);
    }

    /// <summary>Top completions by weight (highest first).</summary>
    public IReadOnlyList<string> Complete(string prefix, int limit = 10)
    {
        var n = _root;
        foreach (var c in prefix)
        {
            if (!n.Next.TryGetValue(c, out var child)) return [];
            n = child;
        }
        var best = new PriorityQueue<string, int>(); // min-heap on weight: holds the current top `limit`
        Walk(n, new StringBuilder(prefix), best, limit);
        var result = new List<string>(best.Count);
        while (best.TryDequeue(out var word, out _)) result.Add(word);
        result.Reverse();
        return result;
    }

    private static void Walk(Node n, StringBuilder sb, PriorityQueue<string, int> best, int limit)
    {
        if (n.Weight >= 0)
        {
            if (best.Count < limit) best.Enqueue(sb.ToString(), n.Weight);
            else if (best.TryPeek(out _, out var min) && n.Weight > min) best.EnqueueDequeue(sb.ToString(), n.Weight);
        }
        foreach (var (c, child) in n.Next)
        {
            sb.Append(c);
            Walk(child, sb, best, limit);
            sb.Length--;
        }
    }
}

// Example
// var t = new Trie();
// t.Add("console", 90); t.Add("const", 70); t.Add("continue", 40); t.Add("cat", 99);
// t.Complete("con", 2)  -> ["console", "const"]
// t.Complete("x")       -> []
```

**Pitfalls.**
- `Dictionary<char, Node>` per node is memory-hungry (hundreds of bytes per node). For ASCII-only identifiers, a sorted `char[]` + `Node[]` per node, or a radix tree, is far smaller.
- Decide case and normalisation *before* inserting: store a folded key (section 9) and keep the display form separately.
- Recursion depth equals word length; fine for words, not for inserting whole documents as "words".
- Recompute weights from usage on a timer, not on every keystroke.

**References.** Fredkin, "Trie memory", *Communications of the ACM* 3(9), 1960 (origin of the name). Knuth, *The Art of Computer Programming* Vol. 3, *Sorting and Searching*, section 6.3 "Digital Searching".

---

## 3. Edit distance - Levenshtein and Damerau

**What it solves.** "How many single-character edits turn A into B?" Used for "did you mean", fuzzy deduplication of names, typo-tolerant lookup of commands and config keys.

**The variants.**

| Distance | Edits allowed | Typical use |
|---|---|---|
| **Levenshtein** (1965/1966) | insert, delete, substitute | general "did you mean" |
| **OSA / restricted Damerau** | + swap two *adjacent* chars, each substring edited once | typing errors ("teh" → "the") |
| **True Damerau-Levenshtein** (Damerau 1964 counted the four error types) | + transpositions with further edits between | rarely needed; OSA is what most libraries call "Damerau" |
| **Hamming** | substitute only, equal lengths | fixed-length codes, hashes |
| **Jaro-Winkler** | similarity 0..1, rewards shared prefix | short names (people, places) |

The classic difference: OSA("CA", "ABC") = 3, true Damerau-Levenshtein("CA", "ABC") = 2 (CA → AC → ABC). OSA does not satisfy the triangle inequality, which matters if you put it in a BK-tree.

**When to use vs simpler options.**
- Matching a typed command against 50 commands → Levenshtein loop, suggest if distance ≤ max(1, length / 4).
- Against 100,000 dictionary words → do not loop. Use **SymSpell** (Wolf Garbe's symmetric delete algorithm, ports exist for .NET and JS) or a **BK-tree** (Burkhard & Keller 1973) with a true metric.
- Long texts (paragraphs) → use diff (sections 4 to 6), not edit distance.
- You only care "within k edits?" → use a **bounded** version that only fills a diagonal band of width 2k+1 and stops early once every cell in a row exceeds k. That is O(k × n) instead of O(n × m).

**Complexity.** O(n × m) time. The two-row Levenshtein is O(min(n, m)) memory. OSA needs three rows (the code below uses a full matrix for clarity).

**Code (C#).**

Not run — check before use.
```csharp
public static class EditDistance
{
    /// <summary>Levenshtein distance, two rows, O(min(n,m)) memory.</summary>
    public static int Levenshtein(string a, string b)
    {
        if (a.Length < b.Length) (a, b) = (b, a);          // make b the shorter one
        var prev = new int[b.Length + 1];
        var cur = new int[b.Length + 1];
        for (int j = 0; j <= b.Length; j++) prev[j] = j;
        for (int i = 1; i <= a.Length; i++)
        {
            cur[0] = i;
            for (int j = 1; j <= b.Length; j++)
            {
                int cost = a[i - 1] == b[j - 1] ? 0 : 1;
                cur[j] = Math.Min(Math.Min(cur[j - 1] + 1,      // insert
                                           prev[j] + 1),        // delete
                                  prev[j - 1] + cost);          // substitute
            }
            (prev, cur) = (cur, prev);
        }
        return prev[b.Length];
    }

    /// <summary>Optimal string alignment (restricted Damerau-Levenshtein).</summary>
    public static int Osa(string a, string b)
    {
        var d = new int[a.Length + 1, b.Length + 1];
        for (int i = 0; i <= a.Length; i++) d[i, 0] = i;
        for (int j = 0; j <= b.Length; j++) d[0, j] = j;
        for (int i = 1; i <= a.Length; i++)
        for (int j = 1; j <= b.Length; j++)
        {
            int cost = a[i - 1] == b[j - 1] ? 0 : 1;
            d[i, j] = Math.Min(Math.Min(d[i - 1, j] + 1, d[i, j - 1] + 1), d[i - 1, j - 1] + cost);
            if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1])
                d[i, j] = Math.Min(d[i, j], d[i - 2, j - 2] + 1);   // adjacent transposition
        }
        return d[a.Length, b.Length];
    }

    /// <summary>Best suggestion within a threshold, or null.</summary>
    public static string? DidYouMean(string input, IEnumerable<string> options)
    {
        string? best = null; int bestD = int.MaxValue;
        int max = Math.Max(1, input.Length / 4);
        foreach (var o in options)
        {
            int d = Osa(input.ToLowerInvariant(), o.ToLowerInvariant());
            if (d < bestD) (best, bestD) = (o, d);
        }
        return bestD <= max ? best : null;
    }
}

// Checks
// EditDistance.Levenshtein("kitten", "sitting") == 3
// EditDistance.Levenshtein("ca", "ac") == 2;  EditDistance.Osa("ca", "ac") == 1
// EditDistance.Osa("ca", "abc") == 3          (true Damerau-Levenshtein gives 2)
// EditDistance.DidYouMean("comit", new[] { "commit", "checkout", "push" }) == "commit"
```

**Pitfalls.**
- These work on UTF-16 `char`s. "é" written as `e` + combining accent is two chars; normalise to NFC first (section 9). Emoji are surrogate pairs.
- Distance alone is a bad similarity for strings of different lengths. Normalise: `1 - d / max(len)`.
- Keyboard-aware costs (substituting neighbouring keys costs less) help phone keyboards; they are a weighting tweak, not a new algorithm.

**References.** Levenshtein, "Binary codes capable of correcting deletions, insertions, and reversals", *Soviet Physics Doklady* 10(8), 1966 (Russian original 1965). Damerau, "A technique for computer detection and correction of spelling errors", *Communications of the ACM* 7(3), 1964. Wagner & Fischer, "The string-to-string correction problem", *Journal of the ACM* 21(1), 1974 (the DP table). Burkhard & Keller, "Some approaches to best-match file searching", *CACM* 16(4), 1973 (BK-tree).

---

## 4. LCS - the idea under every diff

**What it solves.** The longest common subsequence of two sequences is the largest set of items that appear in both in the same order. Everything not in the LCS is a deletion (from A) or an insertion (from B). So "compute a diff" and "compute an LCS" are the same problem (with insert/delete only, no substitutions).

**When to use.** Directly: almost never in production, because the textbook DP is O(n × m) time *and* memory: two 10,000-line files is 100 million cells. Use Myers (section 5). Write the DP when the inputs are tiny (a few hundred items, for example diffing two lists of tags or menu items), or as a test oracle for your faster diff.

**Complexity.** O(n × m) time and memory; Hirschberg (1975) brings memory to O(n + m) with divide and conquer. Hunt & Szymanski (1977) is fast when few lines match; Hunt & McIlroy's 1976 Bell Labs report describes the original Unix `diff`.

**Code (C#).**

Not run — check before use.
```csharp
public static List<T> Lcs<T>(IReadOnlyList<T> a, IReadOnlyList<T> b, IEqualityComparer<T>? eq = null)
{
    eq ??= EqualityComparer<T>.Default;
    int n = a.Count, m = b.Count;
    var L = new int[n + 1, m + 1];                 // L[i,j] = LCS length of a[i..] and b[j..]
    for (int i = n - 1; i >= 0; i--)
    for (int j = m - 1; j >= 0; j--)
        L[i, j] = eq.Equals(a[i], b[j]) ? L[i + 1, j + 1] + 1 : Math.Max(L[i + 1, j], L[i, j + 1]);

    var result = new List<T>(L[0, 0]);
    for (int i = 0, j = 0; i < n && j < m;)
    {
        if (eq.Equals(a[i], b[j])) { result.Add(a[i]); i++; j++; }
        else if (L[i + 1, j] >= L[i, j + 1]) i++;
        else j++;
    }
    return result;
}

// Lcs("ABCBDAB".ToCharArray(), "BDCABA".ToCharArray()) has length 4 (for example "BCBA").
```

**Pitfalls.** Many LCSs can exist; which one you get decides how the diff *looks*. That is the whole motivation for patience diff. The 2D array is allocated on the large object heap past ~85 KB; for anything bigger than a toy, use Myers.

**References.** Hirschberg, "A linear space algorithm for computing maximal common subsequences", *CACM* 18(6), 1975. Hunt & Szymanski, "A fast algorithm for computing longest common subsequences", *CACM* 20(5), 1977. Hunt & McIlroy, "An algorithm for differential file comparison", Bell Labs Computing Science Technical Report 41, 1976. Cormen, Leiserson, Rivest & Stein, *Introduction to Algorithms* (CLRS), chapter "Dynamic Programming", section on LCS.

---

## 5. Myers diff

**What it solves.** Find the shortest edit script (fewest inserts + deletes) between two sequences, fast when they are similar. It is the default in GNU diff and in Git (via the xdiff library), and the base that patience and histogram diffs fall back to.

**The idea.** Picture a grid: moving right deletes a line of A, moving down inserts a line of B, moving diagonally is a free match ("snake"). Myers explores in rounds `d = 0, 1, 2…`; in round `d` it records, for each diagonal `k = x − y`, the furthest `x` reachable with exactly `d` edits, always following snakes as far as they go. The first round that reaches the bottom-right corner gives the minimum `D`. Backtrack through the saved rounds to recover the script.

**When to use vs simpler options.** Any time you diff more than a few hundred items. For display, diff by **lines** first, then run a second, character- or word-level diff on each pair of changed lines to highlight the exact change (what GitHub and VS Code do).

**Complexity.** O((N + M) × D) time, where D is the edit distance: near-linear for similar files, quadratic in the worst case (completely different files). The simple version below keeps every round's array (O(D × (N + M)) memory); the paper's linear-space refinement (middle snake, divide and conquer) is what xdiff uses. Real tools also cap the cost and accept a non-minimal diff on pathological inputs (Git's xdiff has such heuristics; `git diff --minimal` turns extra effort on).

**Code (C#, greedy forward Myers with backtracking).** Lines are compared with ordinal string equality.

Not run — check before use.
```csharp
public enum DiffOp { Equal, Insert, Delete }
public readonly record struct DiffLine(DiffOp Op, string Text);

public static class Myers
{
    public static List<DiffLine> Diff(IReadOnlyList<string> a, IReadOnlyList<string> b)
    {
        int n = a.Count, m = b.Count, max = n + m;
        if (max == 0) return new List<DiffLine>();
        var v = new int[2 * max + 1];        // v[k + max] = furthest x on diagonal k
        var trace = new List<int[]>();

        for (int d = 0; d <= max; d++)
        {
            trace.Add((int[])v.Clone());     // state at the start of round d
            for (int k = -d; k <= d; k += 2)
            {
                bool down = k == -d || (k != d && v[k - 1 + max] < v[k + 1 + max]);
                int x = down ? v[k + 1 + max]        // move down: insert b[y]
                             : v[k - 1 + max] + 1;   // move right: delete a[x]
                int y = x - k;
                while (x < n && y < m && a[x] == b[y]) { x++; y++; }   // follow the snake
                v[k + max] = x;
                if (x >= n && y >= m) return Backtrack(a, b, trace, n, m, max);
            }
        }
        throw new InvalidOperationException("unreachable");
    }

    private static List<DiffLine> Backtrack(IReadOnlyList<string> a, IReadOnlyList<string> b,
                                            List<int[]> trace, int x, int y, int max)
    {
        var edits = new List<DiffLine>();
        for (int d = trace.Count - 1; d >= 0; d--)
        {
            var v = trace[d];
            int k = x - y;
            bool down = k == -d || (k != d && v[k - 1 + max] < v[k + 1 + max]);
            int prevK = down ? k + 1 : k - 1;
            int prevX = v[prevK + max];
            int prevY = prevX - prevK;
            while (x > prevX && y > prevY) { edits.Add(new(DiffOp.Equal, a[x - 1])); x--; y--; }
            if (d > 0)
                edits.Add(x == prevX ? new(DiffOp.Insert, b[y - 1]) : new(DiffOp.Delete, a[x - 1]));
            x = prevX; y = prevY;
        }
        edits.Reverse();
        return edits;
    }
}

// Example from the paper: A = "ABCABBA", B = "CBABAC" -> D = 5.
// var ops = Myers.Diff("A B C A B B A".Split(' '), "C B A B A C".Split(' '));
// ops.Count(o => o.Op != DiffOp.Equal) == 5
// Printing: foreach (var o in ops) Console.WriteLine((o.Op switch { DiffOp.Insert => "+", DiffOp.Delete => "-", _ => " " }) + o.Text);
```

**Pitfalls.**
- Comparing strings line by line is slow for big files. Intern lines to integer ids first (a `Dictionary<string, int>`), then diff `int[]`s.
- Normalise line endings (`\r\n` vs `\n`) and decide about trailing whitespace before diffing, or every line looks changed.
- Minimal is not the same as readable: Myers happily matches a lone `}` or blank line and produces "sliding" hunks. Post-process (Git slides hunks to line up with blank lines; `--indent-heuristic` is on by default in modern Git) or use patience/histogram.
- For a ready-made .NET library, DiffPlex (NuGet `DiffPlex`) implements Myers with line, word and character chunkers plus a WPF/WinForms diff viewer. On the web, `jsdiff` (npm `diff`) does the same. **Unverified:** check current maintenance status before adopting either.

**References.** Myers, "An O(ND) difference algorithm and its variations", *Algorithmica* 1(2): 251–266, 1986, doi:10.1007/BF01840446. James Coglan's walkthrough series "The Myers diff algorithm" (blog.jcoglan.com, 2017), which this code follows.

---

## 6. Patience diff

**What it solves.** Myers gives a minimal script, but in code the minimal script often matches the wrong braces and blank lines, giving confusing hunks. Patience diff (Bram Cohen, of BitTorrent and Bazaar fame) anchors the diff on lines that are **unique in both files**, which are usually meaningful (function signatures, distinctive statements), and only then diffs the gaps between them.

**Algorithm.**
1. Strip the common prefix and suffix.
2. Find lines that occur exactly once in A *and* exactly once in B (within the current range).
3. Of those pairs, take the longest subsequence that is increasing in both files (longest increasing subsequence, solved with "patience sorting", hence the name).
4. Those pairs are fixed matches. Recurse on each gap between consecutive anchors.
5. If a range has no unique common lines, fall back to Myers for that range.

**When to use.** Showing diffs of source code, config files and Markdown to humans. Git offers `--patience` and the related `--histogram` (a JGit-originated extension that also handles low-occurrence lines rather than only unique ones). For prose, a word-level Myers diff usually reads better.

**Complexity.** O(n log n) for the LIS step per level, plus the Myers fallbacks; in practice similar to Myers.

**Code (C#, uses the `Myers` class above as fallback).**

Not run — check before use.
```csharp
public static class Patience
{
    public static List<DiffLine> Diff(string[] a, string[] b)
    {
        var output = new List<DiffLine>();
        Recurse(a, 0, a.Length, b, 0, b.Length, output);
        return output;
    }

    private static void Recurse(string[] a, int aLo, int aHi, string[] b, int bLo, int bHi, List<DiffLine> output)
    {
        // 1. Common prefix
        while (aLo < aHi && bLo < bHi && a[aLo] == b[bLo]) { output.Add(new(DiffOp.Equal, a[aLo])); aLo++; bLo++; }
        // 2. Common suffix (emitted at the end)
        int suffix = 0;
        while (aLo < aHi - suffix && bLo < bHi - suffix && a[aHi - 1 - suffix] == b[bHi - 1 - suffix]) suffix++;
        aHi -= suffix; bHi -= suffix;

        var anchors = UniqueCommonLis(a, aLo, aHi, b, bLo, bHi);
        if (anchors.Count == 0)
        {
            output.AddRange(Myers.Diff(a[aLo..aHi], b[bLo..bHi]));
        }
        else
        {
            int ai = aLo, bi = bLo;
            foreach (var (ia, ib) in anchors)
            {
                Recurse(a, ai, ia, b, bi, ib, output);
                output.Add(new(DiffOp.Equal, a[ia]));
                ai = ia + 1; bi = ib + 1;
            }
            Recurse(a, ai, aHi, b, bi, bHi, output);
        }
        for (int s = 0; s < suffix; s++) output.Add(new(DiffOp.Equal, a[aHi + s]));
    }

    /// <summary>Lines unique in both ranges, then the longest run increasing in both (patience sorting).</summary>
    private static List<(int A, int B)> UniqueCommonLis(string[] a, int aLo, int aHi, string[] b, int bLo, int bHi)
    {
        var seen = new Dictionary<string, (int CountA, int IndexA, int CountB, int IndexB)>();
        for (int i = aLo; i < aHi; i++) { seen.TryGetValue(a[i], out var c); seen[a[i]] = (c.CountA + 1, i, c.CountB, c.IndexB); }
        for (int j = bLo; j < bHi; j++) { seen.TryGetValue(b[j], out var c); seen[b[j]] = (c.CountA, c.IndexA, c.CountB + 1, j); }

        var pairs = seen.Values.Where(c => c.CountA == 1 && c.CountB == 1)
                               .Select(c => (A: c.IndexA, B: c.IndexB))
                               .OrderBy(p => p.A).ToList();

        var tops = new List<int>();            // pile i -> index (into pairs) of its top card
        var back = new int[pairs.Count];       // link to the top of the previous pile
        for (int i = 0; i < pairs.Count; i++)
        {
            int lo = 0, hi = tops.Count;       // leftmost pile whose top B >= this B
            while (lo < hi) { int mid = (lo + hi) / 2; if (pairs[tops[mid]].B < pairs[i].B) lo = mid + 1; else hi = mid; }
            back[i] = lo > 0 ? tops[lo - 1] : -1;
            if (lo == tops.Count) tops.Add(i); else tops[lo] = i;
        }
        var lis = new List<(int A, int B)>();
        for (int i = tops.Count > 0 ? tops[^1] : -1; i >= 0; i = back[i]) lis.Add(pairs[i]);
        lis.Reverse();
        return lis;
    }
}

// Example: moving a function. Myers may match the "}" lines of different functions;
// patience anchors on the unique "void Save()" / "void Load()" lines instead.
```

**Pitfalls.** Files with almost no unique lines (minified JS, data files, generated code) degrade to plain Myers, which is fine. Recursion depth follows the nesting of anchors; on very long files with thousands of anchors in one level, there is no deep recursion, only a loop.

**References.** Bram Cohen's original description (LiveJournal post, 2008, linked from many places; often criticised as brief). James Coglan, "The patience diff algorithm", 2017-09-19 — <https://blog.jcoglan.com/2017/09/19/the-patience-diff-algorithm/> (confirmed: unique lines → LIS → recurse → Myers fallback).

---

## 7. Text buffers - rope and piece table

**What it solves.** A `string` makes every insert O(n): typing in the middle of a 50 MB log file copies 50 MB per keystroke. Editors need cheap insert/delete anywhere, fast "go to line", cheap snapshots (for background tokenising, saving, undo), and low memory for huge files.

**The two designs.**

| | Piece table | Rope |
|---|---|---|
| Idea | Two buffers: the original file (read-only) and an append-only "add" buffer. The document is a list of *pieces* `(buffer, start, length)`. | A balanced binary tree whose leaves hold short strings (say 1–4 KB); each node stores the length (and often the line count) of its left subtree. |
| Insert / delete | Split one piece, add a piece; text is never moved. | Split + concatenate subtrees, then rebalance. |
| Memory | Original file can stay memory-mapped; edits only grow the add buffer. | Copies the text into leaves. |
| Undo | Pieces reference immutable buffers, so old piece lists are cheap snapshots. | Persistent (immutable) ropes give snapshots for free. |
| Used by | Bravo and Microsoft Word (historically), AbiWord, **VS Code** (a piece *tree*). | Xi editor, **Zed** (its rope is built on a B-tree "SumTree"), Helix and others via the Rust `ropey` crate. |

**VS Code's piece tree.** In March 2018 (VS Code 1.21) VS Code replaced its array-of-lines model with a piece table whose pieces live in a **red-black tree**, so finding the piece at an offset or line is O(log n). Each node caches the length and line-feed count of its left subtree, and each buffer keeps an array of line-start offsets. The original file is loaded as several chunk buffers rather than one huge string. The blog post reports large memory and load-time wins on big files; the implementation is published separately as `vscode-textbuffer`.

**When to use vs simpler options.**
- Documents under a few MB, normal typing → `string` + `StringBuilder`, or the editor control's own buffer (AvalonEdit already uses a rope internally; Monaco and CodeMirror 6 have their own). **Do not write a buffer if you can embed an editor.**
- Log viewer for multi-GB files (read-mostly) → memory-map the file and index line starts; no editable buffer needed.
- Writing your own editor component → piece table if you want the original file untouched and memory low; rope if you want simple persistent snapshots and concurrency.

**Complexity.** Simple list-of-pieces table (below): O(number of pieces) per edit. Piece tree or rope: O(log n) per edit and per offset lookup.

**Code 1 (TypeScript, a simple piece table).** A flat array of pieces is fine up to a few thousand edits; swap in a balanced tree past that.

Not run — check before use.
```typescript
type Piece = { buf: 0 | 1; start: number; length: number };   // 0 = original, 1 = add buffer

export class PieceTable {
  private readonly original: string;
  private add = "";
  private pieces: Piece[];

  constructor(original: string) {
    this.original = original;
    this.pieces = original.length ? [{ buf: 0, start: 0, length: original.length }] : [];
  }

  get length(): number { return this.pieces.reduce((s, p) => s + p.length, 0); }

  insert(offset: number, text: string): void {
    if (offset < 0 || offset > this.length) throw new RangeError("offset");
    if (!text) return;
    const start = this.add.length;
    this.add += text;
    const piece: Piece = { buf: 1, start, length: text.length };

    let pos = 0;
    for (let i = 0; i < this.pieces.length; i++) {
      const p = this.pieces[i];
      if (offset <= pos + p.length) {
        const inner = offset - pos;
        if (inner === p.length && p.buf === 1 && p.start + p.length === start) {
          p.length += text.length;                     // typing at the end of the last insert: extend it
        } else if (inner === 0) {
          this.pieces.splice(i, 0, piece);
        } else if (inner === p.length) {
          this.pieces.splice(i + 1, 0, piece);
        } else {                                       // split p around the new piece
          this.pieces.splice(i, 1,
            { buf: p.buf, start: p.start, length: inner },
            piece,
            { buf: p.buf, start: p.start + inner, length: p.length - inner });
        }
        return;
      }
      pos += p.length;
    }
    this.pieces.push(piece);                           // empty document
  }

  delete(offset: number, count: number): void {
    if (count <= 0) return;
    const end = offset + count;
    const out: Piece[] = [];
    let pos = 0;
    for (const p of this.pieces) {
      const pStart = pos, pEnd = pos + p.length;
      pos = pEnd;
      if (pEnd <= offset || pStart >= end) { out.push(p); continue; }          // untouched
      if (pStart < offset) out.push({ buf: p.buf, start: p.start, length: offset - pStart });           // keep left
      if (pEnd > end) out.push({ buf: p.buf, start: p.start + (end - pStart), length: pEnd - end });   // keep right
    }
    this.pieces = out;
  }

  getText(): string {
    return this.pieces.map(p => (p.buf === 0 ? this.original : this.add).substr(p.start, p.length)).join("");
  }
}

// const pt = new PieceTable("Hello world");
// pt.insert(5, ",");   // "Hello, world"
// pt.delete(0, 7);     // "world"
// pt.insert(5, "!");   // "world!"
// console.assert(pt.getText() === "world!");
```

**Code 2 (C#, a minimal immutable rope).** No rebalancing: fine for a demo, but a real rope must rebalance (or be a B-tree) or repeated edits make it a linked list.

Not run — check before use.
```csharp
using System.Text;

public abstract class Rope
{
    public abstract int Length { get; }
    public abstract char this[int index] { get; }
    public abstract (Rope Left, Rope Right) Split(int index);
    public abstract void AppendTo(StringBuilder sb);

    public static readonly Rope Empty = new Leaf("");
    public static Rope From(string s) => new Leaf(s);
    public static Rope Concat(Rope a, Rope b) => a.Length == 0 ? b : b.Length == 0 ? a : new Node(a, b);

    public Rope Insert(int index, string text) { var (l, r) = Split(index); return Concat(Concat(l, From(text)), r); }
    public Rope Delete(int index, int count) { var (l, rest) = Split(index); var (_, r) = rest.Split(count); return Concat(l, r); }
    public override string ToString() { var sb = new StringBuilder(Length); AppendTo(sb); return sb.ToString(); }

    private sealed class Leaf(string text) : Rope
    {
        public override int Length => text.Length;
        public override char this[int i] => text[i];
        public override (Rope Left, Rope Right) Split(int i) => (new Leaf(text[..i]), new Leaf(text[i..]));
        public override void AppendTo(StringBuilder sb) => sb.Append(text);
    }

    private sealed class Node(Rope left, Rope right) : Rope
    {
        private readonly int _length = left.Length + right.Length;
        public override int Length => _length;
        public override char this[int i] => i < left.Length ? left[i] : right[i - left.Length];
        public override (Rope Left, Rope Right) Split(int i)
        {
            if (i < left.Length) { var (a, b) = left.Split(i); return (a, Concat(b, right)); }
            if (i > left.Length) { var (a, b) = right.Split(i - left.Length); return (Concat(left, a), b); }
            return (left, right);
        }
        public override void AppendTo(StringBuilder sb) { left.AppendTo(sb); right.AppendTo(sb); }
    }
}

// var r = Rope.From("Hello world").Insert(5, ",").Delete(0, 7);   // "world"
// Old versions stay valid: each edit returns a new rope sharing unchanged subtrees (cheap undo snapshots).
```

**Pitfalls.**
- Offsets: decide once whether your API speaks UTF-16 units (JS, .NET), UTF-8 bytes (tree-sitter, Rust), or Unicode scalars, and convert at the boundary. Mixing them is the classic editor bug.
- Line lookups: store line-break counts in nodes, or "go to line 50,000" scans the whole document.
- `\r\n` split across two pieces/leaves breaks line counting. VS Code's post discusses exactly this edge case.
- The add buffer only grows. Compact it on save (rewrite the file, reset buffers) if sessions are long.

**References.** Peng Lyu, "Text Buffer Reimplementation", VS Code blog, 2018-03-23 — <https://code.visualstudio.com/blogs/2018/03/23/text-buffer-reimplementation> (confirmed: piece table with original + added buffers, shipped in 1.21). Boehm, Atkinson & Plass, "Ropes: an alternative to strings", *Software: Practice and Experience* 25(12), 1995. Charles Crowley, "Data Structures for Text Sequences", University of New Mexico, 1998 (the classic comparison of gap buffers, piece tables and others).

---

## 8. String search - KMP, Boyer-Moore and why you use the library

**What it solves.** Find a pattern inside a text faster than "try every start position" (O(n × m) worst case).

**The classics.**
- **Knuth-Morris-Pratt** (1977): precompute, for each pattern prefix, the longest proper prefix that is also a suffix; the text pointer never moves backward. O(n + m) worst case.
- **Boyer-Moore** (1977): compare from the *end* of the pattern and use "bad character" and "good suffix" tables to skip ahead; sub-linear on average for long patterns. **Horspool** (1980) is the simplified, commonly used variant.
- **Rabin-Karp** (1987): rolling hash; good for many patterns of the same length or plagiarism-style fingerprinting (and it is the ancestor of the rolling hashes used for chunking in the sync note).
- **Aho-Corasick** (1975): many patterns at once in one pass (keyword highlighting, profanity filters, log scanners).

**Why you use the library.** .NET's `string.IndexOf(value, StringComparison.Ordinal)` and `MemoryExtensions.IndexOf(ReadOnlySpan<char>, ...)` are vectorised (SIMD) in modern .NET and beat a hand-written KMP for typical inputs. .NET 8 added `SearchValues<char>` / `SearchValues<byte>` for fast "any of these characters" scans, and .NET 9 added `SearchValues<string>` for multi-substring search (internally Aho-Corasick or a SIMD "Teddy" approach depending on input). JavaScript's `indexOf`/`includes` are native code. Write KMP only for streams you cannot buffer, or as a learning exercise.

**The biggest real-world trap is not the algorithm, it is the comparison.** `"abc".IndexOf("b")` with no `StringComparison` uses the *current culture* in .NET; that is slower and can match differently (ignorable characters, for example). Always pass `StringComparison.Ordinal` or `OrdinalIgnoreCase` for non-linguistic text.

**Complexity.** KMP O(n + m). Boyer-Moore worst case O(n × m) for the simple version, O(n + m) with the Galil rule; best case O(n / m).

**Code (C#, KMP for a stream-friendly search).**

Not run — check before use.
```csharp
public static class Kmp
{
    public static int[] PrefixFunction(string p)
    {
        var pi = new int[p.Length];
        for (int i = 1, k = 0; i < p.Length; i++)
        {
            while (k > 0 && p[i] != p[k]) k = pi[k - 1];
            if (p[i] == p[k]) k++;
            pi[i] = k;
        }
        return pi;
    }

    /// <summary>All match start indexes; works on any IEnumerable&lt;char&gt; (e.g. a streamed file).</summary>
    public static IEnumerable<long> Search(IEnumerable<char> text, string p)
    {
        if (p.Length == 0) yield break;
        var pi = PrefixFunction(p);
        long i = 0; int k = 0;
        foreach (var c in text)
        {
            while (k > 0 && c != p[k]) k = pi[k - 1];
            if (c == p[k]) k++;
            if (k == p.Length) { yield return i - k + 1; k = pi[k - 1]; }
            i++;
        }
    }
}

// Kmp.Search("abababca", "abab") -> 0, 2   (overlapping matches)
// In normal code:   text.IndexOf("needle", StringComparison.Ordinal)
// Many needles (.NET 9+): var sv = SearchValues.Create(["error", "fatal"], StringComparison.OrdinalIgnoreCase);
//                         int at = text.AsSpan().IndexOfAny(sv);
```

**Pitfalls.** Culture-sensitive default `IndexOf`/`StartsWith`/`EndsWith(string)` in .NET (analyzer CA1310 flags it). In JS, `toLowerCase()` for case-insensitive search breaks on Turkish dotless i; prefer `localeCompare`/`Intl.Collator` with `sensitivity: "base"` for user text, or regex with the `i` and `u` flags for patterns.

**References.** Knuth, Morris & Pratt, "Fast pattern matching in strings", *SIAM Journal on Computing* 6(2), 1977. Boyer & Moore, "A fast string searching algorithm", *CACM* 20(10), 1977. Horspool, "Practical fast searching in strings", *Software: Practice and Experience* 10(6), 1980. Aho & Corasick, "Efficient string matching: an aid to bibliographic search", *CACM* 18(6), 1975. Karp & Rabin, "Efficient randomized pattern-matching algorithms", *IBM Journal of Research and Development* 31(2), 1987.

---

## 9. Unicode-aware comparison and collation

**What it solves.** "Are these two strings the same?" and "which comes first?" have several right answers, and picking the wrong one causes bugs: duplicate usernames that look identical, files sorted "file10, file2", accent-insensitive search that does not find "café", security checks bypassed by case tricks.

**The four decisions for every comparison.**
1. **Ordinal or linguistic?** Identifiers, keys, file extensions, protocol tokens, JSON property names, hashes → **ordinal** (byte/char-wise). Anything a human reads in a sorted list → **linguistic** with an explicit culture.
2. **Normalisation.** "é" can be one code point (U+00E9, NFC) or `e` + U+0301 (NFD). macOS file names arrive decomposed. Normalise to **NFC** before storing, hashing or comparing. **NFKC** also folds compatibility forms (full-width letters, ligatures, superscripts); use it for usernames and search keys, not for preserving what the user typed.
3. **Case.** Upper/lowercasing is locale-dependent (Turkish `i`/`İ`, German `ß`). For identifiers use `OrdinalIgnoreCase` (simple case folding). For display, use culture-aware casing.
4. **What is a "character"?** Users see **grapheme clusters** (UAX 29): 👍🏽 is two code points, four UTF-16 units, one grapheme. Use grapheme counts for "max 20 characters" limits and cursor movement.

**Collation** is the Unicode Collation Algorithm (UTS 10): multi-level comparison (base letter, then accents, then case, then punctuation), tailored per language (Swedish sorts "ö" after "z"; German does not). Both .NET (via ICU on Windows 10 1903+ and on Linux/macOS since .NET 5) and browsers (`Intl.Collator`) implement it. "Natural" or numeric sorting (`file2` before `file10`) is a collation option, not part of the default.

**Code (C#).**

Not run — check before use.
```csharp
using System.Globalization;
using System.Text;

// 1. Machine text: ordinal.
bool sameKey = string.Equals(a, b, StringComparison.OrdinalIgnoreCase);
var lookup = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);

// 2. Human-sorted list: explicit culture.
var gb = CultureInfo.GetCultureInfo("en-GB");
names.Sort(StringComparer.Create(gb, ignoreCase: true));

// 3. Accent- and case-insensitive "contains" for a search box ("cafe" finds "Café").
bool hit = gb.CompareInfo.IndexOf(haystack, needle,
    CompareOptions.IgnoreCase | CompareOptions.IgnoreNonSpace) >= 0;

// 4. Normalise before storing or hashing.
string stored = input.Normalize(NormalizationForm.FormC);

// 5. Lossy search key: strip diacritics, fold compatibility forms and case.
static string SearchKey(string s)
{
    var d = s.Normalize(NormalizationForm.FormKD);
    var sb = new StringBuilder(d.Length);
    foreach (var c in d)
        if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark) sb.Append(c);
    return sb.ToString().Normalize(NormalizationForm.FormC).ToLowerInvariant();
}

// 6. User-perceived length.
int graphemes = new StringInfo("👍🏽ok").LengthInTextElements;   // 3

// 7. Natural sort like Explorer: P/Invoke StrCmpLogicalW (shlwapi.dll), or on .NET 10+
//    CompareOptions.NumericOrdering (see Unverified).
```

**Code (TypeScript).**

Not run — check before use.
```typescript
const collator = new Intl.Collator("en-GB", { numeric: true, sensitivity: "base" });
["file10.txt", "File2.txt", "file1.txt"].sort(collator.compare);   // file1, File2, file10
collator.compare("café", "CAFE") === 0;                              // base sensitivity ignores accents and case

const key = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const graphemes = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment("👍🏽ok")].length; // 3
```

**When to use vs simpler options.** If text never leaves your code (enum names, keys), ordinal is both correct and simplest. Reach for culture and normalisation only at the human boundary: display sorting, search boxes, usernames, file names from other OSes.

**Complexity.** Linguistic comparison is several times slower than ordinal; build sort keys (`CompareInfo.GetSortKey`) once if you sort huge lists repeatedly.

**Pitfalls.**
- Culture-sensitive comparison of security-relevant strings ("is this path under C:\Allowed?"). Use ordinal on fully resolved paths.
- `ToUpper()`/`ToLower()` without a culture in .NET uses the current culture: a Turkish user turns "file" into "FİLE". Use `ToUpperInvariant()` for machine text.
- Usernames: normalise with NFKC and case-fold before uniqueness checks, or "ｓａｍ" and "sam" become two accounts. See the PRECIS framework (RFC 8264/8265) for the formal rules.
- `.Length` is UTF-16 units. Truncating at `.Length` can cut a surrogate pair or a combining accent in half.
- .NET on Windows before ICU (NLS mode) and with ICU can give slightly different sort orders. Don't persist sort order as data.

**References.** Unicode Standard Annex 15, "Unicode Normalization Forms" (<https://unicode.org/reports/tr15/>). Unicode Technical Standard 10, "Unicode Collation Algorithm" (<https://unicode.org/reports/tr10/>). UAX 29, "Unicode Text Segmentation" (<https://unicode.org/reports/tr29/>). Microsoft Learn, "Best practices for comparing strings in .NET" and "Globalization and ICU" (.NET docs). More traps: [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]].

---

## 10. Search ranking - TF-IDF and BM25

**What it solves.** Several documents match "invoice export"; which first? Rank by how much each matching term says about the document.

**TF-IDF.** Weight = term frequency in the document × log(N / document frequency). Rare terms count more; common words count little. Problems: long documents win just by being long, and repeating a word 50 times scores 50 times as high.

**BM25** (Okapi BM25, Robertson and colleagues, 1990s) fixes both:

`score(D, Q) = Σ over terms q in Q of IDF(q) × tf × (k1 + 1) / (tf + k1 × (1 − b + b × |D| / avgdl))`

- `tf` saturates: the 10th occurrence adds far less than the 2nd (controlled by `k1`, typically 1.2–2.0).
- `b` (typically 0.75) normalises for document length relative to the average `avgdl`.
- `IDF(q) = ln(1 + (N − n(q) + 0.5) / (n(q) + 0.5))` is the Lucene form, which never goes negative.

BM25 is the default similarity in Lucene (and so Elasticsearch and OpenSearch), and SQLite FTS5 has a built-in `bm25()` ranking function (it returns *more negative* numbers for better matches, so `ORDER BY bm25(t)` ascending). BM25F extends it to weighted fields (title counts more than body).

**When to use vs simpler options.**
- Searching your own app's data on disk → **SQLite FTS5** with `bm25()`; nothing to write. Postgres has `ts_rank`; for a real BM25 server, Elasticsearch/OpenSearch/Meilisearch/Typesense (see [[Search and Analytics at Scale]]).
- A few thousand in-memory items (help articles, settings, notes) → the class below.
- Users search by *meaning* ("how do I make it faster") → embeddings, often combined with BM25 ("hybrid search"); see [[RAG - Embeddings, Chunking and Vector Stores]].

**Complexity.** Indexing O(total tokens). Query O(sum of posting-list lengths of the query terms).

**Code (C#, a tiny in-memory BM25 index).**

Not run — check before use.
```csharp
using System.Text.RegularExpressions;

public sealed class Bm25Index
{
    private readonly List<int> _docLengths = new();
    private readonly Dictionary<string, Dictionary<int, int>> _postings = new(); // term -> docId -> tf
    public double K1 { get; init; } = 1.2;
    public double B { get; init; } = 0.75;

    public static IEnumerable<string> Tokenize(string text) =>
        Regex.Split(text.ToLowerInvariant(), @"[^\p{L}\p{N}]+").Where(t => t.Length > 0);

    public int Add(string text)
    {
        int id = _docLengths.Count, len = 0;
        foreach (var t in Tokenize(text))
        {
            len++;
            if (!_postings.TryGetValue(t, out var p)) _postings[t] = p = new Dictionary<int, int>();
            p[id] = p.GetValueOrDefault(id) + 1;
        }
        _docLengths.Add(len);
        return id;
    }

    public List<(int DocId, double Score)> Search(string query, int top = 10)
    {
        int n = _docLengths.Count;
        if (n == 0) return [];
        double avgdl = Math.Max(1.0, _docLengths.Average());
        var scores = new Dictionary<int, double>();
        foreach (var term in Tokenize(query).Distinct())
        {
            if (!_postings.TryGetValue(term, out var p)) continue;
            double idf = Math.Log(1 + (n - p.Count + 0.5) / (p.Count + 0.5));
            foreach (var (doc, tf) in p)
            {
                double denom = tf + K1 * (1 - B + B * _docLengths[doc] / avgdl);
                scores[doc] = scores.GetValueOrDefault(doc) + idf * tf * (K1 + 1) / denom;
            }
        }
        return scores.OrderByDescending(kv => kv.Value).Take(top).Select(kv => (kv.Key, kv.Value)).ToList();
    }
}

// var ix = new Bm25Index();
// ix.Add("Export invoices to CSV");                       // 0
// ix.Add("Invoice settings and tax rates");               // 1
// ix.Add("Export your data. Export, export, export.");    // 2
// ix.Search("export invoice")  -> doc 0 first (matches both terms, short)
```

**Pitfalls.**
- Tokenising is half the quality: stemming ("invoices" vs "invoice"), stop words, splitting camelCase and paths, and languages without spaces (Chinese, Japanese need a segmenter). The toy tokenizer above does none of that, so "invoices" and "invoice" are different terms.
- Combine with prefix matching for search-as-you-type, or the last half-typed word matches nothing.
- Tune `k1` and `b` with real queries, not guesses; defaults are a good start.

**References.** Robertson & Zaragoza, "The Probabilistic Relevance Framework: BM25 and Beyond", *Foundations and Trends in Information Retrieval* 3(4): 333–389, 2009, doi:10.1561/1500000019 (confirmed). Manning, Raghavan & Schütze, *Introduction to Information Retrieval* (Cambridge, 2008), chapters 6 (tf-idf) and 11 (probabilistic IR, BM25), free online at nlp.stanford.edu/IR-book. SQLite FTS5 docs, "The bm25() function" (sqlite.org/fts5.html).

---

## 11. Syntax highlighting - TextMate grammars vs tree-sitter

**What it solves.** Colour code by meaning (keywords, strings, comments, functions) fast enough to re-highlight on every keystroke.

**The approaches.**

| Approach | How it works | Strengths | Weaknesses | Used by |
|---|---|---|---|---|
| **Regex highlighters** | Ordered regexes over the text | Tiny, easy | No nesting awareness | Prism, highlight.js, AvalonEdit `.xshd` |
| **TextMate grammars** | Per-line regex rules with `begin`/`end` scopes; a state stack carries across lines; Oniguruma regex dialect | Huge ecosystem (every language has one), VS Code themes map onto scopes | Not a real parser: ambiguous constructs mis-colour; regex-heavy grammars can be slow; state machine per line | VS Code (`vscode-textmate` + `vscode-oniguruma` WASM), Sublime (its own `.sublime-syntax` variant), **Shiki** on the web, GitHub's Linguist grammars |
| **tree-sitter** | Generated incremental GLR parser producing a concrete syntax tree; highlighting via `.scm` queries over the tree | Real structure (knows a call from a declaration), incremental re-parse in milliseconds, also gives folding, selection, code navigation | Need a grammar compiled per language (C/WASM); queries per editor; offsets in bytes | Neovim, Helix, Zed, GitHub code navigation, Emacs 29+ (`treesit`) |
| **Lezer** | CodeMirror 6's incremental LR parser, tree-sitter-like but JS-native | Pure JS, small | CodeMirror-centric | CodeMirror 6 |
| **Semantic tokens (LSP)** | The language server classifies tokens using full type info | Correct for meaning (this identifier is a type, that one a parameter) | Needs a language server; slower; layered on top of a syntactic highlighter | VS Code, Visual Studio, Rider |

**Decision.**
- Static code blocks on a website or docs → **Shiki** (build-time, TextMate grammars, VS Code themes, zero client JS).
- Code editor in a web app → **Monaco** (TextMate-like Monarch tokenizer built in) or **CodeMirror 6** (Lezer).
- WPF/WinUI code editor → AvalonEdit (regex `.xshd` definitions) for simple needs; for accurate highlighting, host tree-sitter via its C API or a WebView2 + Monaco.
- Building your own editor → tree-sitter for structure, optionally LSP semantic tokens on top.

**Complexity.** TextMate: roughly O(lines × rules) on first pass, re-tokenise from the edited line until the state stack matches the previous run. tree-sitter: initial parse O(n), edits re-parse only changed subtrees.

**Code (a tree-sitter highlight query, and a tiny TextMate grammar).**

Not run — check before use.
```scheme
; highlights.scm for a C-like grammar (node names depend on the grammar)
(function_declaration name: (identifier) @function)
(call_expression function: (identifier) @function.call)
(string_literal) @string
(comment) @comment
["if" "else" "return" "while"] @keyword
```

Not run — check before use.
```json
{
  "scopeName": "source.todo",
  "patterns": [
    { "match": "\\b(TODO|FIXME)\\b", "name": "keyword.other.todo" },
    { "begin": "\"", "end": "\"", "name": "string.quoted.double.todo",
      "patterns": [ { "match": "\\\\.", "name": "constant.character.escape.todo" } ] }
  ]
}
```

**Pitfalls.**
- Highlighting on the UI thread for big files freezes typing; tokenise visible lines first, the rest in the background.
- tree-sitter positions are UTF-8 byte offsets plus row/column; convert to UTF-16 for .NET/JS strings.
- Do not invent your own scope names; use the TextMate conventions (`keyword.control`, `string.quoted`, `comment.line`) so existing themes work.

**References.** TextMate manual, "Language Grammars" (macromates.com/manual/en/language_grammars). tree-sitter documentation (tree-sitter.github.io), including "Syntax Highlighting" and the query syntax. Max Brunsfeld's talk "Tree-sitter: a new parsing system for programming tools" (Strange Loop 2018). VS Code docs, "Syntax Highlight Guide" and "Semantic Highlight Guide" (code.visualstudio.com/api/language-extensions).

---

## Decision guide

| If you need… | Then use… | Not… |
|---|---|---|
| Quick-open / command palette | Subsequence + fzf-style bonuses, rank by score then length, add recency | `Contains` (misses `gco`), Levenshtein (wrong question) |
| "Did you mean" over < 1,000 options | OSA distance with a length-based threshold | A trie |
| Spell-check over a big dictionary | SymSpell or a BK-tree library | Looping Levenshtein over every word |
| Autocomplete over a static list | Sorted array + binary search | A hand-made trie (unless you need per-node data) |
| Diff for code review / version history | Line diff with patience or histogram, then word diff in changed lines | Raw LCS DP |
| Diff for sync / patching (minimal size) | Myers | Patience (bigger scripts) |
| Editor buffer | The editor control's own buffer (Monaco, CodeMirror, AvalonEdit) | Writing a piece tree in week one |
| Find text | `IndexOf(..., StringComparison.Ordinal)` / `SearchValues` | Hand-written KMP |
| Sort names for display | Culture collator (`StringComparer.Create`, `Intl.Collator` with `numeric`) | `string.CompareOrdinal` |
| Compare keys / paths for security | Ordinal on normalised, fully resolved values | Culture-aware compare |
| Rank local search results | SQLite FTS5 `bm25()` | Counting matches |
| Highlight code on a website | Shiki | Shipping a full editor |

## Worked example

**Task:** add a command palette and recipe search to a notes-and-recipes web app: type "chk cry" and find "Chicken curry (weeknight)"; also show what changed between two versions of a recipe in its history view.

1. **Normalise first (section 9):** fold case and normalise Unicode (NFKC plus case folding) for both the query and recipe titles, so "Café" and "cafe" behave as the user expects. Do this once when the recipe list loads, not per keystroke.
2. **Fuzzy match the palette (section 1):** score subsequence matches with bonuses for word starts and consecutive characters (the approach the section describes for command palettes), and rank by score, then by recent use. For a few thousand recipes a linear scan per keystroke is fast enough; no index needed.
3. **Typos (section 3):** if fuzzy matching finds nothing, offer "did you mean" using Damerau-Levenshtein distance ≤ 2 against titles only.
4. **Full-text search when titles are not enough:** to search ingredients and method text, use SQLite FTS5 (or the database's own full-text index) and rank with `bm25()`; keep the fuzzy palette for titles and commands only.
5. **History diff (sections 4–6):** diff the method field line by line with a library implementation of Myers diff (or patience diff for long recipes, so moved steps read better). Show ingredient-list changes as whole added/removed lines rather than character edits.
6. **Test:** a fixed list of 50 titles and 20 queries with expected top results, kept as a unit test so ranking changes are noticed ([[Unit Testing in .NET]]).

Deep notes: [[Search and Analytics at Scale]] (for when local search is not enough), [[Undo Redo and Command History]].

## Pitfalls

- **Default culture comparisons in .NET.** `IndexOf(string)`, `StartsWith(string)`, `CompareTo` and `ToLower()` without arguments use the current culture. Fix: always pass `StringComparison` / `CultureInfo`; enable CA1307/CA1309/CA1310 analyzers.
- **Mixing offset units.** UTF-16 (JS, .NET), UTF-8 bytes (tree-sitter, Rust, files), code points (Python), graphemes (what users see). Fix: pick one per layer and convert at the edges with tests that include emoji and combining accents.
- **Not normalising.** Two visually identical strings compare unequal. Fix: NFC on input; NFKC + case fold for identity checks (usernames).
- **Diffing without normalising line endings**, making every line differ. Fix: normalise `\r\n` → `\n` (and optionally trailing whitespace) for comparison, keep originals for output.
- **Running expensive matching on the UI thread** on every keystroke. Fix: debounce 50–150 ms, cancel stale searches (`CancellationToken` / `AbortController`), narrow from the previous result set.
- **Writing your own when a library exists**: DiffPlex/jsdiff (diff), SQLite FTS5 (ranking), Shiki/Monaco/CodeMirror (highlighting/editing), ICU via the platform (collation).
- **Quadratic surprises.** LCS DP on two big files, Levenshtein over a whole dictionary, string concatenation in a loop as a "buffer". Fix: Myers, SymSpell/BK-tree, `StringBuilder`/rope.

## FAQ

**Do I need a search engine for an app with a few thousand items?**
No. An in-memory fuzzy scan per keystroke is fast enough at that size. Reach for BM25 (section 10) or a search server only for large text collections.

**Fuzzy matching or edit distance for a command palette?**
Fuzzy subsequence matching (section 1). Edit distance is for typo correction, not for "type a few letters of each word".

**Should I write my own diff?**
No. Use a well-tested library implementing Myers or patience diff. The sections explain the ideas so you can pick options and read output.

**Why do my string comparisons break on accented names?**
Unicode normalisation and culture rules. Section 9 covers ordinal vs culture-aware comparison; in .NET, be explicit with `StringComparison`.

**Rope or piece table for a text editor?**
Piece table for a simple editor with undo (VS Code uses one); ropes suit very large documents with many edits. Most apps should use an existing editor control.

**TextMate grammars or tree-sitter for highlighting?**
TextMate grammars are simple and widely available; tree-sitter gives a real syntax tree and better accuracy. Pick by what your editor component supports.

**Is Boyer-Moore worth implementing?**
No. Built-in string search in .NET and JavaScript is already optimised. Section 8 explains why.

## Unverified / changes fast

- VS Code's current fuzzy-scorer weights and file-search ranking (they change between releases).
- fzf's exact constants per version and scheme (checked against the source mirror on 2026-11-28; constant names differ slightly between commits).
- `CompareOptions.NumericOrdering` arriving in .NET 10 — **unverified**; check the .NET 10 API docs before relying on it. `StrCmpLogicalW` works on all supported Windows versions.
- `SearchValues<string>` being .NET 9+ and its internal algorithm choice — from memory of .NET 9 release notes; **unverified** in this session.
- DiffPlex, jsdiff, SymSpell port maintenance status — check NuGet/npm dates before adopting.
- Git's current default diff heuristics (indent heuristic on by default since Git 2.14-ish) — **unverified** version number.
- Bram Cohen's original patience-diff post URL (cited second-hand via a Subversion mailing-list link to bramcohen.livejournal.com).

## Sources

- fzf `src/algo/algo.go` (via source mirror of junegunn/fzf) — confirmed V1/V2 description, Smith-Waterman basis and scoring constants. Checked 2026-11.
- Myers 1986, *Algorithmica* 1(2):251–266, doi:10.1007/BF01840446 — confirmed citation, O(ND) time/space and linear-space variant. Checked 2026-11.
- James Coglan, "The patience diff algorithm" (2017-09-19), blog.jcoglan.com — confirmed unique-line anchoring, LIS and Myers fallback. Checked 2026-11.
- Peng Lyu, "Text Buffer Reimplementation", VS Code blog 2018-03-23 — confirmed piece table with original and added buffers, VS Code 1.21. Checked 2026-11.
- Robertson & Zaragoza 2009, *FnTIR* 3(4):333–389, doi:10.1561/1500000019 — confirmed citation. Checked 2026-11.
- Unicode UAX 15, UTS 10, UAX 29 (unicode.org/reports) — normalisation, collation and grapheme definitions. Not re-fetched this session; long-stable standards.
- Classic papers (Levenshtein 1966, Damerau 1964, Wagner-Fischer 1974, KMP 1977, Boyer-Moore 1977, Horspool 1980, Aho-Corasick 1975, Karp-Rabin 1987, Hirschberg 1975, Hunt-Szymanski 1977, Boehm-Atkinson-Plass 1995, Fredkin 1960, Burkhard-Keller 1973, Smith-Waterman 1981) — cited from standard bibliographies; not re-fetched this session.
- Manning, Raghavan & Schütze, *Introduction to Information Retrieval*, 2008 — tf-idf and BM25 chapters.

## Related

- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — debounce for search boxes, hashing, CRDT text and undo trees
- [[Algorithms for Games - Movement, Space and AI]]
- [[Regex and Text Processing Cheat Sheet]]
- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]
- [[Search and Analytics at Scale]]
- [[RAG - Embeddings, Chunking and Vector Stores]]
- [[Undo Redo and Command History]]
- [[Raycast and PowerToys Command Palette Extensions]]
- [[Cookbook - CSharp Everyday Tasks]]
- [[Cookbook - TypeScript and Node Everyday Tasks]]
- [[Cookbook - React and Frontend Recipes]]
- [[Property-Based Testing and Fuzzing]] — great for testing diff and buffer code against a naive oracle
- [[Benchmarks and Performance Tests]]
- [[Algorithms for Images, Audio and Media]] — colour, resampling, dithering, perceptual hashing, FFT, loudness (added 2026-12-01)
