# Learn Page & Plain-Words Game Screen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A beginner-friendly `learn.html` course (Part 1 no-repeat, Part 2 secret-can-repeat) with checked numbers and figures, a plain-words game screen, and no "Guesses can repeat" switch.

**Architecture:** One static page whose figures are rendered by a small inline script from `data-*` attributes, so lessons stay short markup. Every number on the page sits in a `data-claim` span that a Node checker recomputes against all 720 / 7,776 secrets. `index.html` keeps its engine; only wording, the Guide entry point and the guess switch change.

**Tech Stack:** Static HTML, Tailwind Play CDN, vanilla JS, Node (checker only, no dependencies).

**Spec:** `docs/superpowers/specs/2026-12-11-learn-page-design.md`

## Global Constraints

- No build step; Tailwind via `https://cdn.tailwindcss.com`; same CSS variables, peg colors (P #ec4899, Y #facc15, G #22c55e, R #ef4444, T #14b8a6, B #1d4ed8) and pin styles as `index.html`.
- Theme shared through `localStorage` key `mm_theme`, as in `resources.html`.
- English only. Plain words first; a science name may follow only in small secondary text.
- Every number, percentage, pin result and suggested move on `learn.html` is inside a `data-claim` span or a checked figure.
- Part 1 never mentions repeating secrets except one pointer to Part 2.
- Game behavior and numbers on `index.html` do not change except removing the guess switch.
- Do not commit; the owner decides when to commit.

## Review Focus

- Phone width 375 px: peg rows, 6×6 grids and tables must not overflow sideways (wide tables scroll inside their own box).
- Dark theme: black and white pins and grid marks stay visible on both themes.
- Jump links land with the heading visible (not hidden under the sticky contents bar).
- "Secret can repeat" turned off mid-draft: the draft must not keep repeated colors, and the tray must block repeats again.
- Mirror mode in both secret modes still accepts every legal reply and rejects 4B 1W.

---

### Task 1: Number checker

**Files:**
- Create: `scripts/check_learn.js`

**Interfaces:**
- Produces: CLI `node scripts/check_learn.js [path=learn.html]` → exit 0 and `OK: <n> claims, <m> figures` or exit 1 listing each failure as `FAIL <claim> expected <x> got <y>`. `node scripts/check_learn.js --self-test` runs built-in fixtures.
- Claim grammar (inside `data-claim="..."`, element text is the claimed value, trimmed):
  - `pins | GUESS vs SECRET` → text like `1B 3W`
  - `count POOL | HISTORY` → integer, thousands separator `,` allowed
  - `pct POOL | HISTORY` → share of the pool, one decimal + `%` (pool total = 720 or 7776)
  - `bits POOL | HISTORY | GUESS` → expected bits of GUESS over the codes left, two decimals
  - `best POOL | HISTORY` → the max-bits guess among all guesses of that pool (ties: any guess with equal bits within 0.005 passes)
  - POOL = `norep` (720) or `rep` (7776); HISTORY = `;`-separated `GUESS = xB yW`, empty for none; GUESS/SECRET = five letters from `P Y G R T B` separated by spaces.
- Figure checks: an element with `data-row`, `data-pins` and `data-secret` must have `data-pins` equal the real pins; an element with `data-grid` and `data-grid-of="POOL | HISTORY"` must be sound: every `x` cell has 0% and every `v` cell 100% among the codes left (`.` and `*` unchecked). Grid string = 6 rows (P Y G R T B) joined by `|`, each 6 chars for H1–H5, OUT. An element with `data-bars` and `data-bars-of="POOL | HISTORY | GUESS"` must list exactly the real replies and counts of GUESS over the codes left (order free).

- [ ] **Step 1: Write `--self-test` fixtures** as an inline HTML string with these claims and their expected verdicts: `pins | P Y G R T vs G R B P T` = `1B 3W` passes; `count norep | P Y G R T = 0B 4W` = `265` passes; `pct norep | P Y G R T = 0B 4W` = `36.8%` passes; `bits norep | P Y G R T = 0B 4W | Y G R T B` = `2.57` passes; `bits rep | | P P Y Y G` = `3.44` passes; `best norep | P Y G R T = 2B 2W` = `P Y R T B` passes; `count rep | P P Y Y G = 1B 0W` = `580` passes; `count norep | P Y G R T = 0B 4W` = `264` FAILS; a `data-grid-of="norep | P Y G R T = 0B 4W"` grid with `x` on the diagonal passes and one with `v` at (P,H1) FAILS; `data-bars-of="norep | | P Y G R T"` with the ten Turn-1 counts passes and with `0B 4W:266` FAILS.
- [ ] **Step 2: Run** `node scripts/check_learn.js --self-test` → fails (file has no logic yet).
- [ ] **Step 3: Implement** parsing with regexes over the raw HTML (no DOM library), scoring with the same rule as `scoreGeneral` in `index.html`, pools generated like `ALL_NO_REPEAT` / `ALL_WITH_REPEAT`.
- [ ] **Step 4: Run** `node scripts/check_learn.js --self-test` → `self-test OK` with every fixture verdict matching.

### Task 2: Learn page shell and figure renderer

**Files:**
- Create: `learn.html`

**Interfaces:**
- Consumes: claim grammar from Task 1.
- Produces (markup contract for Tasks 3–5):
  - `<section id="p1-1" class="lesson">` … ids `p1-1`…`p1-10`, `p2-1`…`p2-6`; each lesson ends with `<a class="next" href="#…">Next lesson →</a>`.
  - Peg row: `<div data-row="P Y G R T" data-pins="1B 3W" data-label="Turn 1" [data-secret="…"]></div>`; `data-pins` optional; label optional.
  - Grid: `<div data-grid="ROW|…" [data-grid-of="…"] [data-caption="…"]></div>` using `.` blank, `x` ×, `v` ✓, `*` ★.
  - Bars: `<div data-bars="0B 4W:265,1B 3W:220" data-bars-of="norep | | P Y G R T" [data-caption]></div>`; `data-bars-of` is required unless the bars are a made-up teaching example, which must then say so in its caption.
  - Feedback footer (same text on both pages): "Spotted a mistake, a logic bug, or have feedback on the theory? Email kabaca.xyz@gmail.com" with a `mailto:kabaca.xyz@gmail.com` link.
  - Boxes: `<div class="remember">`, `<details class="try"><summary>Try it: …</summary>answer</details>`.

- [ ] **Step 1: Build the page**: head copied from `resources.html` (meta, icon, Tailwind, CSS variables, theme script with `mm_theme`), header with title "📖 Learn Mastermind", theme button, "← Back to Game"; sticky contents bar linking Part 1 and Part 2 lessons; `scroll-margin-top` on `.lesson` so headings clear the bar; pin styles copied from `index.html` (`feedback-black`, `feedback-white`, `feedback-empty`, `peg-3d`).
- [ ] **Step 2: Implement `renderFigures()`** run on load: renders every `data-row`, `data-grid`, `data-bars` element; grids wrap in an `overflow-x-auto` box. Add the feedback footer at the end of the page.
- [ ] **Step 3: Add one demo of each figure type** in a temporary `<section id="demo">` and open the page in the browser at 375 px and desktop, in dark and light: all three render, nothing overflows the page, pins and marks are visible in both themes.
- [ ] **Step 4: Remove the demo section**; run `node scripts/check_learn.js` → `OK: 0 claims, 0 figures`.

### Task 3: Part 1, lessons 1–5

**Files:**
- Modify: `learn.html` (Part 1 sections `p1-1`…`p1-5`)

**Interfaces:**
- Consumes: markup contract (Task 2), claim grammar (Task 1).

- [ ] **Step 1: Write lessons 1–5** per the spec outline (game in 2 minutes; reading pins incl. why `4B 1W` is impossible; the missing color and totals 4 vs 5; the 6×6 grid with a step-by-step filled example using `data-grid-of`; first move `P Y G R T` with the reply table: counts and percentages as `count`/`pct` claims, bars figure). Each lesson: goal line, short paragraphs, ≥1 figure, one Remember box, 1–2 Try-it questions. Source facts from `docs/mastermind_science_guide.md` Parts 1–3 and 6.
- [ ] **Step 2: Run** `node scripts/check_learn.js` → OK with all lesson 1–5 claims and figures counted; fix any FAIL by correcting the text, never the checker.
- [ ] **Step 3: Read lessons 1–5 in the browser at 375 px**: no math word (entropy, Bayes, stochastic, minimax, pigeonhole) appears before its idea is explained in plain words.

### Task 4: Part 1, lessons 6–10

**Files:**
- Modify: `learn.html` (`p1-6`…`p1-10`)

- [ ] **Step 1: Write lessons 6–10**: Turn-2 table (each suggested move as a `bits` claim; moves from the guide's table, which Task-1 checks confirmed: `Y G R T B` 2.57, `P G R T B` 2.47, `P Y R T B` 2.63, `Y G R T P` 2.02, `P G R T Y` 1.82, `P Y R T G` 1.79, `Y P R G T` 1.52, `P Y R T B` after 4B 0W 1.92, `P G R T B` after 3B 1W 2.36); even-piles idea with a bars figure comparing a lopsided and an even split; bits as halving; the one-by-one trap and the test guess (`4B 0W` example with the five suspects as peg rows with `data-secret` pins); missing color as filler; full walkthrough of secret `G R B P T` (four turns, pins via `data-secret`, a sound grid after each turn via `data-grid-of`); practicing in the app (grades S/A/B/C in plain words, what each coach tab shows, using the new tab names from Task 7).
- [ ] **Step 2: Run** `node scripts/check_learn.js` → OK.
- [ ] **Step 3: Browser read at 375 px** of lessons 6–10; every "Next lesson →" link lands on the right heading, visible below the contents bar.

### Task 5: Part 2, lessons 1–6

**Files:**
- Modify: `learn.html` (`p2-1`…`p2-6`)

- [ ] **Step 1: Write Part 2** with an opening note "Read Part 1 first": how pins count doubles (peg-row pictures with `data-secret`, e.g. guess `P P Y Y G` vs secrets with two, one and zero Pinks); what stops working (no single missing color; totals 0–5; never `4B 1W`); first move `P P Y Y G` (`bits rep | | P P Y Y G` = 3.44, five different colors 3.32); count-then-place with a 0-count color as filler; grid with repeats (several ✓ per row, ✓ in OUT = absent) with a sound `rep` grid; a full game walkthrough whose every turn is pins-checked and whose counts are `count rep` claims (pick a secret with a repeated color, play the coach's suggested moves from the game in repeat mode).
- [ ] **Step 2: Run** `node scripts/check_learn.js` → OK.
- [ ] **Step 3: Browser read at 375 px** of Part 2 in dark and light.

### Task 6: Remove "Guesses can repeat"

**Files:**
- Modify: `index.html` (header switch, `state`, `computeRecommendations`, tray/placeColor/load-from-sheet, both switch handlers, guide content)
- Modify: `README.md`

**Interfaces:**
- Produces: guesses may repeat iff `state.repeatSecret`; `computeRecommendations(cands)` loses its `allowRepeats` parameter; `state.allowRepeatGuesses` and `guessChoiceBeforeRepeatSecret` no longer exist.

- [ ] **Step 1: Remove** the checkbox, its listener, `allowRepeatGuesses`, the restore logic and the 720-mode repeat-guess branch; replace remaining reads with `state.repeatSecret`. When "Secret can repeat" is turned off, the new game starts with an empty draft.
- [ ] **Step 2: README**: drop "and optional repeat guesses".
- [ ] **Step 3: Verify in the browser**: `grep -n "allowRepeatGuesses\|allow-repeat-guesses" index.html` → no hits; 720 mode: tray blocks a second Pink, coach opener 2.36 bits, three coach games solve with the 4.80 alert; repeat mode: tray allows repeats, coach opener `P P Y Y G` 3.44; place `P P` in repeat mode, turn the switch off → draft empty and Pink can be placed only once; Mirror mode in both modes: `4B 1W` cannot be submitted and every other reply with Black + White ≤ 5 can; no console errors.

### Task 7: Plain words on the game screen, Guide → Learn page

**Files:**
- Modify: `index.html` (header, stats, tabs, coach cards, grade guide, advice/insight strings, partitions/progress panels, guide modal and its script)

**Interfaces:**
- Consumes: `learn.html` lesson ids for links.
- Produces: tab labels `Coach`, `Odds per hole`, `How guesses split`, `Progress`; card titles `Most information`, `Safest worst case`, `Could be the secret`, `Most different replies`; tags `Could win` / `Test guess`.

- [ ] **Step 1: Replace the 📖 Guide button** with a link `learn.html` (`target="_blank" rel="noopener"`), delete the guide modal markup and its JS (`openGuide`, `closeGuide`, `selectGuideTab`, Escape handling for it), keeping the keyboard shortcuts.
- [ ] **Step 2: Rewrite visible text** per the spec's table: header line, stat labels (`Possible secrets left`, `Still unknown` with title "1 bit = the possibilities cut in half"), tab names, card titles with science names as small grey text (`max entropy`, `minimax`, `most parts`), grade guide (plain meaning first, percentages second), Bayes/partition/progress headings, all strings in `generateMoveInsights` and `generateHumanAdvice` and the repeat-mode texts (same logic, short plain sentences; "corridor trap" → "one-by-one trap", "diagnostic probe" → "test guess", "dead-color masking" → "missing color as filler").
- [ ] **Step 3: Add the feedback footer** (text and link from the Task 2 contract) at the bottom of `index.html`, below the main layout.
- [ ] **Step 4: Verify**: `grep -n -i "doubly\|stochastic\|shannon\|bayes\|kooi\|diagnostic\|corridor\|dead-color\|probe\|guide-modal" index.html` → hits only inside the small grey science-name spans; browser at 375 px and desktop: every tab opens, 📖 Guide opens `learn.html` in a new tab, the footer's email link is a `mailto:`, a full game in each mode shows the rewritten advice with no console errors.

### Task 8: Final pass

- [ ] **Step 1: Run** `node scripts/check_learn.js` → OK; `node scripts/check_learn.js --self-test` → OK.
- [ ] **Step 2: Browser**: `learn.html` contents links, every Next link, theme toggle shared with the game (toggle on one page, reload the other), 375 px no sideways scroll on any lesson; `index.html` both modes one game each.
- [ ] **Step 3: Report** to the owner what changed and what was checked; offer to commit.
