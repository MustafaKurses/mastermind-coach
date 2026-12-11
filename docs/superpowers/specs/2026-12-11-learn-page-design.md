# Learn Page & Plain-Words Game Screen — Design

Date: 2026-12-11 · Status: waiting for approval

## Why

The owner learned Mastermind from this site and found the explanations hard: the in-game 📖 Guide pop-up is a dense cheat sheet, and `docs/mastermind_science_guide.md` is correct but mixes rules, math vocabulary and advanced tricks in the same paragraphs. The goal is a site where **someone with near-zero knowledge can learn to play well**, first the no-repeat game (the owner's real board), then — later and separately — the game where the secret can repeat colors. The owner found the 6×6 grid especially helpful, so it must be central.

## Goals

- A new **Learn page** (`learn.html`) that teaches step by step, with a picture in every lesson.
- **Part 1 (no repeats)** is complete on its own; **Part 2 (secret can repeat)** comes after and builds on Part 1.
- The **game screen uses plain words**; science names appear only as small secondary text.
- Remove the **"Guesses can repeat"** switch (owner: useless).

## Non-goals

- No new game features or new coach math.
- `docs/mastermind_science_guide.md` and `docs/mastermind_resources.md` stay unchanged (the Learn page replaces them as the thing to read).
- `resources.html` stays as it is.
- No translation (site stays English).

## Anti-goals (failure even if it "works")

- Walls of text, or a math word used before the idea is clear.
- Any number or example on the page that is not checked by computer.
- Part 2 ideas leaking into Part 1 and confusing beginners.
- Breaking the game or its two modes.

## Constraints

- Static site on GitHub Pages (`MustafaKurses/mastermind-coach`), no build step; Tailwind from CDN like the other pages.
- Must read well on a phone, in dark and light themes (shared `mm_theme` setting).
- Same peg colors, letters and pin look as the game.

## Approaches considered

1. **Static lesson page + tap-to-reveal practice questions** — *chosen* (owner handed over the how). Simple, fast on phones, pictures generated from the game's own peg/pin styles.
2. Fully interactive lessons (mini boards and grids to tap) — more engaging but 2–3× the code, duplicates the game, risks overwhelming.
3. Generate the page from Markdown — adds tooling, no benefit to the reader.

For the game screen the owner chose **plain words on screen** (science name in small text) over keeping the jargon plus a glossary.

## Design

### Learn page (`learn.html`)

- Header like `resources.html`: title, theme toggle, "← Back to Game".
- One long page with jump links (builder's call: easiest to scroll and search on a phone, no extra files). A table of contents (Part 1 / Part 2) and "Next lesson →" links at the end of each lesson. Part 2 starts with a note: "Read Part 1 first."
- Each lesson: a short goal line ("After this you can…"), 2–5 short paragraphs, at least one picture, an optional "Remember" box with the one rule to keep, and 1–2 "Try it" questions with hidden answers (`<details>`).
- Pictures are drawn by a small script from compact markup, e.g. a guess row `P Y G R T` with `1B 3W` pins, a 6×6 grid with ×/✓/★ marks, and bar charts of how a guess splits the secrets. Same colors as the game.
- Math words appear only after the idea, in plain words first (e.g. "a bit = cutting the possibilities in half"; "entropy" named once, in a side note).

**Part 1 — The no-repeat game (720 secrets)**
1. The game in 2 minutes — board, 6 colors, 5 holes, secret, pins.
2. Reading the pins — Black vs White with worked pictures; Black + White; why `4B 1W` can't happen.
3. The missing color — every secret leaves out exactly one color → the OUT spot; total 5 vs total 4.
4. The 6×6 grid — × / ✓ / ★, one ✓ per row and column, how to fill it after each reply, step by step; how the app's sheet does it.
5. Your first move — why any 5 different colors are equally good; `P Y G R T`; what each reply means and how often it happens.
6. Your second move — the Turn-2 table, one picture per row, plain reason for each.
7. What makes a guess good — split the possible secrets into even piles; bits explained simply.
8. Traps and tricks — the one-by-one trap and the test guess that can't win but finds the answer faster; using the missing color as filler.
9. A full game, turn by turn — the `G R B P T` walkthrough with the grid after each turn.
10. Practicing in the app — what the grades S/A/B/C mean and what each coach tab shows.

**Part 2 — When the secret can repeat (7,776 secrets)**
1. What changes — colors may appear 2+ times; how pins count doubles (worked pictures — the trickiest idea).
2. What stops working — no single missing color; Black + White can be 0–5.
3. First move `P P Y Y G` and why.
4. Count colors first, then place them; a color with 0 count as filler.
5. The grid with repeats — a color can have several ✓; ✓ in OUT means absent.
6. A full game, turn by turn (a real game checked by computer).

**Numbers:** every count, percentage, pin result and suggested move on the page is produced or checked by a Node script against all 720 / 7,776 secrets before it goes in.

### Game screen in plain words

The 📖 Guide button opens `learn.html` in a new tab (game stays open); the Guide pop-up and its script are removed. Text changes, with the science name kept small where it helps:

| Now | Becomes |
|---|---|
| Header line "Bottom-to-top board + … Information-Theory Coach" | One plain sentence about play + grid + grades |
| Remaining Secrets / Uncertainty Left | Possible secrets left / Still unknown (bits, with a "1 bit = half" hint) |
| Tabs: Coach & Grades · Exact Bayes % · Entropy Buckets · Bits & Codes | Coach · Odds per hole · How guesses split · Progress |
| "Next Move — 4 Scientific Thinking Styles" | "Next move — 4 ways to choose" |
| Information Theory (Max Entropy) | Most information · *max entropy* |
| Game Theory (Knuth Minimax) | Safest worst case · *minimax* |
| Best Consistent (Can Win Now) | Could be the secret |
| Most Parts (Kooi) | Most different replies · *most parts* |
| Cons / Probe | Could win / Test guess |
| Doubly stochastic, Shannon entropy, corridor trap, diagnostic probe, dead-color masking | Removed or replaced: "one-by-one trap", "test guess", "missing color as filler" |
| Coach advice and move reviews (Turn-2 rules, insights) | Rewritten in short plain sentences, same logic |
| Grade guide (S/A/B/C) | Plain meaning first ("as good as the best move" …), percentages second |

Behavior and numbers on the game screen do not change.

### Feedback footer (owner request, added during planning)

At the bottom of the game page and the Learn page: "Spotted a mistake, a logic bug, or have feedback on the theory? Email kabaca.xyz@gmail.com" (a `mailto:` link).

### Remove "Guesses can repeat"

- Remove the checkbox and its handler. Guesses may repeat exactly when "Secret can repeat" is on.
- Remove what this makes unused: the repeat-guess branch of the 720-mode coach, the restore-previous-choice logic, the guide's "Wide-Beam Radar" content and the 4.55-turn benchmark row.
- README: drop "optional repeat guesses".

## Left to the builder

- Exact wording, lesson lengths and picture details, within the rules above.
- Which practice questions to ask.
- The real game used for Part 2's walkthrough (must be checked by computer).
