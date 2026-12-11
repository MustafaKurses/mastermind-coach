#!/usr/bin/env node
// Checks every number and figure on learn.html against all 720 / 7,776 secrets.
// Usage: node scripts/check_learn.js [path=learn.html]   |   node scripts/check_learn.js --self-test
const fs = require('fs');
const path = require('path');

const LETTERS = 'PYGRTB';
const POOLS = { norep: [], rep: [] };
(function gen(cur, used) {
  if (cur.length === 5) { POOLS.norep.push(cur.slice()); return; }
  for (let c = 0; c < 6; c++) if (!used[c]) { used[c] = true; cur.push(c); gen(cur, used); cur.pop(); used[c] = false; }
})([], [false, false, false, false, false, false]);
for (let i = 0; i < 7776; i++) { const c = []; let x = i; for (let p = 0; p < 5; p++) { c.unshift(x % 6); x = Math.floor(x / 6); } POOLS.rep.push(c); }

// Same scoring rule as scoreGeneral() in index.html: black*10 + white.
function score(g, s) {
  let b = 0, tot = 0;
  const gc = [0, 0, 0, 0, 0, 0], sc = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 5; i++) { if (g[i] === s[i]) b++; gc[g[i]]++; sc[s[i]]++; }
  for (let c = 0; c < 6; c++) tot += Math.min(gc[c], sc[c]);
  return b * 10 + (tot - b);
}
const fmtPins = sc => `${Math.floor(sc / 10)}B ${sc % 10}W`;
function parseCode(str) {
  const parts = str.trim().split(/\s+/);
  if (parts.length !== 5 || parts.some(p => p.length !== 1 || !LETTERS.includes(p))) throw new Error(`bad code "${str}"`);
  return parts.map(p => LETTERS.indexOf(p));
}
function parsePins(str) {
  const m = str.trim().match(/^(\d)B (\d)W$/);
  if (!m) throw new Error(`bad pins "${str}"`);
  return Number(m[1]) * 10 + Number(m[2]);
}
function parsePool(str) {
  const p = str.trim();
  if (!POOLS[p]) throw new Error(`bad pool "${str}"`);
  return p;
}

const candCache = new Map();
function codesLeft(pool, historyStr) {
  const key = pool + '|' + historyStr.trim();
  if (candCache.has(key)) return candCache.get(key);
  let cands = POOLS[pool];
  for (const step of historyStr.split(';').map(s => s.trim()).filter(Boolean)) {
    const [g, pins] = step.split('=');
    const guess = parseCode(g), target = parsePins(pins);
    cands = cands.filter(s => score(guess, s) === target);
  }
  candCache.set(key, cands);
  return cands;
}
function split(guess, cands) {
  const m = new Map();
  for (const s of cands) { const k = score(guess, s); m.set(k, (m.get(k) || 0) + 1); }
  return m;
}
function bits(guess, cands) {
  let h = 0;
  for (const n of split(guess, cands).values()) { const p = n / cands.length; h -= p * Math.log2(p); }
  return h;
}
const bestCache = new Map();
function bestBits(pool, historyStr, cands) {
  const key = pool + '|' + historyStr.trim();
  if (!bestCache.has(key)) { let best = 0; for (const g of POOLS[pool]) best = Math.max(best, bits(g, cands)); bestCache.set(key, best); }
  return bestCache.get(key);
}
// Share of codes left where color c sits in hole j (j = 5 means "c is absent").
function cellOdds(cands, c, j) {
  let n = 0;
  for (const s of cands) if (j === 5 ? !s.includes(c) : s[j] === c) n++;
  return n / cands.length;
}

function checkClaim(spec, text) {
  const [head, ...rest] = spec.split('|');
  const [type, poolStr] = head.trim().split(/\s+/);
  if (type === 'pins') {
    const [g, s] = rest.join('|').split(' vs ');
    const want = fmtPins(score(parseCode(g), parseCode(s)));
    return want === text ? null : want;
  }
  const pool = parsePool(poolStr);
  const cands = codesLeft(pool, rest[0] || '');
  if (type === 'count') return Number(text.replace(/,/g, '')) === cands.length ? null : String(cands.length);
  if (type === 'odds') {
    const [color, spot] = rest[1].trim().split(/\s+/);
    const j = spot === 'OUT' ? 5 : Number(spot.replace('H', '')) - 1;
    const want = Math.round(cellOdds(cands, LETTERS.indexOf(color), j) * 100) + '%';
    return want === text ? null : want;
  }
  if (type === 'info') { const want = Math.log2(cands.length).toFixed(2); return want === text ? null : want; }
  if (type === 'pct') { const want = (cands.length / POOLS[pool].length * 100).toFixed(1) + '%'; return want === text ? null : want; }
  if (type === 'bits') { const want = bits(parseCode(rest[1]), cands).toFixed(2); return want === text ? null : want; }
  if (type === 'best') {
    const best = bestBits(pool, rest[0] || '', cands), got = bits(parseCode(text), cands);
    return got >= best - 0.005 ? null : `a guess with ${best.toFixed(2)} bits (this one has ${got.toFixed(2)})`;
  }
  throw new Error(`unknown claim type "${type}"`);
}

function attrsOf(tag) {
  const a = {};
  for (const m of tag.matchAll(/([\w-]+)="([^"]*)"/g)) a[m[1]] = m[2];
  return a;
}
function checkFigure(a) {
  if (a['data-row'] !== undefined && a['data-pins'] && a['data-secret']) {
    const want = fmtPins(score(parseCode(a['data-row']), parseCode(a['data-secret'])));
    return want === a['data-pins'] ? null : `row ${a['data-row']} vs ${a['data-secret']} expected ${want} got ${a['data-pins']}`;
  }
  if (a['data-grid'] !== undefined && a['data-grid-of']) {
    const [poolStr, hist] = a['data-grid-of'].split('|');
    const cands = codesLeft(parsePool(poolStr), hist || '');
    const rows = a['data-grid'].split('|');
    if (rows.length !== 6 || rows.some(r => r.length !== 6)) return `grid "${a['data-grid']}" must be 6 rows of 6 marks`;
    const wrong = [];
    rows.forEach((row, c) => [...row].forEach((mark, j) => {
      const p = cellOdds(cands, c, j);
      if ((mark === 'x' && p !== 0) || (mark === 'v' && p !== 1)) wrong.push(`${LETTERS[c]}/${j === 5 ? 'OUT' : 'H' + (j + 1)} marked ${mark} but odds ${(p * 100).toFixed(1)}%`);
    }));
    return wrong.length ? `grid of "${a['data-grid-of']}": ${wrong.join('; ')}` : null;
  }
  if (a['data-bars'] !== undefined && a['data-bars-of']) {
    const [poolStr, hist, g] = a['data-bars-of'].split('|');
    const real = split(parseCode(g), codesLeft(parsePool(poolStr), hist || ''));
    const want = [...real.entries()].map(([k, n]) => `${fmtPins(k)}:${n}`).sort().join(',');
    const got = a['data-bars'].split(',').map(s => s.trim()).sort().join(',');
    return want === got ? null : `bars of "${a['data-bars-of']}" expected ${want}`;
  }
  if (a['data-board'] !== undefined && a['data-secret']) {
    const secret = parseCode(a['data-secret']), wrong = [];
    for (const entry of a['data-board'].split(';')) {
      const [code, pinStr] = entry.replace(/^[^:]*:/, '').split('=');
      if (!pinStr) continue;
      const want = fmtPins(score(parseCode(code), secret));
      if (want !== pinStr.trim()) wrong.push(`${code.trim()} expected ${want} got ${pinStr.trim()}`);
    }
    return wrong.length ? `board vs ${a['data-secret']}: ${wrong.join('; ')}` : null;
  }
  return undefined; // not a checkable figure
}

function checkHtml(html) {
  const failures = [];
  let claims = 0, figures = 0;
  for (const m of html.matchAll(/data-claim="([^"]+)"[^>]*>([^<]*)</g)) {
    claims++;
    const text = m[2].trim();
    try { const want = checkClaim(m[1], text); if (want !== null) failures.push(`FAIL ${m[1]} expected ${want} got ${text}`); }
    catch (e) { failures.push(`FAIL ${m[1]}: ${e.message}`); }
  }
  for (const m of html.matchAll(/<[a-z]+\s[^>]*data-(?:row|grid|bars|board)="[^"]*"[^>]*>/g)) {
    let r;
    try { r = checkFigure(attrsOf(m[0])); } catch (e) { r = e.message; }
    if (r === undefined) continue;
    figures++;
    if (r !== null) failures.push(`FAIL figure: ${r}`);
  }
  return { failures, claims, figures };
}

// === SELF-TEST ===
const SELF_TESTS = [
  { name: 'pins claim', expectFail: false, html: '<span data-claim="pins | P Y G R T vs G R B P T">1B 3W</span>' },
  { name: 'count claim', expectFail: false, html: '<span data-claim="count norep | P Y G R T = 0B 4W">265</span>' },
  { name: 'pct claim', expectFail: false, html: '<span data-claim="pct norep | P Y G R T = 0B 4W">36.8%</span>' },
  { name: 'bits claim', expectFail: false, html: '<span data-claim="bits norep | P Y G R T = 0B 4W | Y G R T B">2.57</span>' },
  { name: 'bits claim, repeat pool, no history', expectFail: false, html: '<span data-claim="bits rep | | P P Y Y G">3.44</span>' },
  { name: 'best claim', expectFail: false, html: '<span data-claim="best norep | P Y G R T = 2B 2W">P Y R T B</span>' },
  { name: 'count claim, repeat pool', expectFail: false, html: '<span data-claim="count rep | P P Y Y G = 1B 0W">580</span>' },
  { name: 'wrong count', expectFail: true, html: '<span data-claim="count norep | P Y G R T = 0B 4W">264</span>' },
  { name: 'sound grid (diagonal crosses after 0B 4W)', expectFail: false, html: '<div data-grid="x.....|.x....|..x...|...x..|....x.|.....x" data-grid-of="norep | P Y G R T = 0B 4W"></div>' },
  { name: 'unsound grid (tick on Pink H1 after 0B 4W)', expectFail: true, html: '<div data-grid="v.....|......|......|......|......|......" data-grid-of="norep | P Y G R T = 0B 4W"></div>' },
  { name: 'true bars', expectFail: false, html: '<div data-bars="0B 4W:265,1B 3W:220,2B 2W:90,1B 4W:45,0B 5W:44,3B 1W:20,2B 3W:20,3B 2W:10,4B 0W:5,5B 0W:1" data-bars-of="norep | | P Y G R T"></div>' },
  { name: 'wrong bars', expectFail: true, html: '<div data-bars="0B 4W:266,1B 3W:220,2B 2W:90,1B 4W:45,0B 5W:44,3B 1W:20,2B 3W:20,3B 2W:10,4B 0W:5,5B 0W:1" data-bars-of="norep | | P Y G R T"></div>' },
  { name: 'wrong pins on a figure row', expectFail: true, html: '<div data-row="P Y G R T" data-pins="2B 3W" data-secret="G R B P T"></div>' },
  { name: 'info claim (bits of uncertainty in the codes left)', expectFail: false, html: '<span data-claim="info norep |">9.49</span>' },
  { name: 'wrong info claim', expectFail: true, html: '<span data-claim="info rep | P P Y Y G = 1B 0W">9.00</span>' },
  { name: 'odds claim (share of codes left with a color in a spot)', expectFail: false, html: '<span data-claim="odds norep | P Y G R T = 2B 2W | P H1">40%</span>' },
  { name: 'odds claim for OUT', expectFail: false, html: '<span data-claim="odds norep | P Y G R T = 2B 2W | B OUT">0%</span>' },
  { name: 'wrong odds claim', expectFail: true, html: '<span data-claim="odds norep | P Y G R T = 2B 2W | P H2">20%</span>' },
  { name: 'true board against its secret', expectFail: false, html: '<div data-board="Turn 1: P Y G R T = 1B 3W; Turn 2: P G R T B = 0B 5W; Turn 3: R P B G T" data-secret="G R B P T"></div>' },
  { name: 'board with a wrong row', expectFail: true, html: '<div data-board="Turn 1: P Y G R T = 1B 3W; Turn 2: P G R T B = 1B 4W" data-secret="G R B P T"></div>' },
];

function selfTest() {
  let bad = 0;
  for (const t of SELF_TESTS) {
    const r = checkHtml(t.html);
    const failed = r.failures.length > 0;
    const counted = r.claims + r.figures;
    if (failed !== t.expectFail || counted !== 1) {
      bad++;
      console.log(`SELF-TEST MISMATCH: ${t.name} (expected ${t.expectFail ? 'FAIL' : 'PASS'}, got ${failed ? 'FAIL' : 'PASS'}, checked ${counted})`);
      r.failures.forEach(f => console.log('   ' + f));
    }
  }
  if (bad) { console.log(`self-test FAILED: ${bad}/${SELF_TESTS.length}`); process.exit(1); }
  console.log(`self-test OK (${SELF_TESTS.length} fixtures)`);
}

if (process.argv[2] === '--self-test') selfTest();
else {
  // Default: every page with checked numbers.
  const files = process.argv.length > 2 ? process.argv.slice(2) : ['learn.html', 'theory.html'].map(f => path.join(__dirname, '..', f));
  let failed = 0;
  for (const file of files) {
    const r = checkHtml(fs.readFileSync(path.resolve(file), 'utf8'));
    r.failures.forEach(f => console.log(`${path.basename(file)}: ${f}`));
    failed += r.failures.length;
    console.log(`${r.failures.length ? 'FAILED' : 'OK'}: ${path.basename(file)} — ${r.claims} claims, ${r.figures} figures`);
  }
  if (failed) process.exit(1);
}
