# INTEGRATION — board2: 10-region decision-tree board

Agent `board2` rebuilt the board from 8 chapters with one fork each into **10 regions, each a decision tree**
(short asymmetric branches, nested splits, branches merging only at the region's single `join`, then a 2-space
`tail`). Rules, story, 3D world and the test pages were updated to match. `src/main.js`, `src/i18n.js`,
`src/autoplay.js` and `test/cinematic.html` were **not** edited (not owned); the edits `main.js`
needs are listed in §7.

Files owned & changed: `src/story.js`, `src/board.js`, `src/rules.js`, `src/world.js`,
`tools/test_board.mjs`, `tools/test_rules.mjs`, `test/board.html`, `docs/INTEGRATION-board2.md`.

## 1. Board shape (from `node tools/test_board.mjs`)

- 336 nodes, 10 regions, 30 forks (27 binary, 3 ternary — one each in `forest` (node 26), `highland`
  (node 152), `volcano` (node 293)), 9 deadly branches (each ends on a `gate` space), 9 `gate` spaces,
  1 `doom` space (`LAST = 335`).
- Leaves per region: hills 3, forest 5, peaks 4, mine 4, goldwood 4, highland 5, marsh 4, glass 4, snow 4, volcano 6.
- Region `hills` is the simple first region: 3 leaves, binary splits only — the root (node 1) splits into
  `safe` (6 spaces, with a nested split on its `haven` space, node 14, into `safe` 2 / `peril` 4) and `boon` (11).
- Space counts per region, measured by `test_board` from the region's first space to the `join` (inclusive; add
  the 2 tail spaces for a full lane): hills 9–14, forest 8–15, peaks 9–15, mine 10–14, goldwood 10–15,
  highland 9–15, marsh 10–15, glass 10–15, snow 10–17, volcano 9–16. (Raw lane lengths with join + tail are
  therefore 10–19: forest 10–17, hills 11–16, snow 12–19, …)
- Kinds: every region has ≥ 1 `peril`/`deadly` branch and ≥ 1 `safe`/`boon` branch; the whole game uses all four
  kinds; long siblings are `safe`/`boon`, short siblings `peril`/`deadly`.
- X layout: every fork owns a horizontal slot `[lo, hi]` inside `TRACK_LO..TRACK_HI` (−74 … +74). Its child
  tracks sit inside that slot at least `TRACK_KEEP` (7) from the slot edges, and the slot is cut at the midpoints
  between sibling tracks, so subtrees of different forks never cross or crowd each other (a branch only fans
  inside its own slot).
  - Binary forks (27): branches leave to **opposite sides**; offsets are the pair closest to short 20–25 / long
    28–35 (difference ≥ 2) that fits the slot, the short branch's side coming from a seeded RNG per fork
    (`rng(4100 + region*97)`), so lanes do not drift one way across the game. Root forks get the full range
    (e.g. hills node 14: −19 / +32); nested forks inherit narrower slots, so the fitting offsets can be smaller
    (down to about 3.5 on the crowded side, e.g. forest node 42: −16 / +3.5). Sibling tracks are always ≥ 18
    apart in x (actual minimum 19.5).
  - Ternary forks (3): far left 26–33, near right 18–22, far right = near + 20–28 → actual offsets
    `[−28, +18, +39]` (forest node 26), `[−28, +19, +41]` (highland 152), `[−28, +19, +43]` (volcano 293).
  - Fan-out: each branch moves from the fork's x to its track over the same depth `FAN_Z = 8.5` units of z,
    `x = fx + off * (1 − (1 − v)²)` with `v = depth / FAN_Z` clamped to 1. `FAN_Z` is smaller than the shortest
    fork-to-last-space depth in the whole game (8.64, peaks fork 58), so every branch reaches its track by its
    own last space and every nested fork node sits exactly on its track x. Branches on the same side of a fork
    therefore leave at clearly different angles (proportional to their offsets) and never crowd or cross.
  - Global x range is −63 … +67, well inside the 196-unit-wide ground sheet (x −98 … 98). Checked offline: no
    two road edges of different branches cross, and the closest two spaces not directly joined by a road are 7.2
    apart in every region (tile footprint is 2.7 × 2.7).

## 2. `src/story.js`

```js
export const CHAPTERS = [ { key, biome, vi:{name,text}, en:{name,text}, tree, tail } × 10 ]
export const DANGER, TEXT   // unchanged (danger cards, intro/win/lose text)
```

`tree` node: `{ len (>=2 spaces), kind:'path'|'safe'|'boon'|'peril'|'deadly', types?:'start path trial ...',
vi:{name,hint}, en:{name,hint}, then:[...] }`.
A segment with `then` splits **after its last space** (that last space is the fork node). Up to 3 children.
Default space types per kind: `path → path`, `safe → path trial path trial`, `boon → haven boon path`,
`peril → trap nazgul trial peril`; `deadly` is built as `[trial, deadly, trap, nazgul, …] + gate` (always ends
on `gate`); `types` overrides. The root's first space is always `start` (region 0) / `path`.
`tail` is a 2-space string (`'path nazgul'` etc.); region 9's tail is `'peril doom'`.

Keys, biomes (`biome` matches `BIOME_KEYS` in `src/biomes.js`), and display names:

| # | key | biome | vi / en name |
|---|-----|-------|--------------|
| 0 | hills | hills | Đồi Xanh / Green Hills |
| 1 | forest | oldwood | Rừng Già / Old Forest |
| 2 | peaks | windpeak | Đỉnh Gió / Windward Peaks |
| 3 | mine | mine | Mỏ Hầm Sâu / Deep Mines |
| 4 | goldwood | goldriver | Rừng Vàng / Golden Woods |
| 5 | highland | sky | Cao Nguyên Gió / Highland Grass |
| 6 | marsh | fen | Đầm Lầy Sương / Misty Marsh |
| 7 | glass | glass | Sa Mạc Thủy Tinh / Glass Desert |
| 8 | snow | ice | Núi Tuyết / Snowbound Peaks |
| 9 | volcano | volcano | Núi Lửa / Fire Mountain |

Hints now read `'An toàn, …'`, `'Có lợi: …'`, `'Có hại: …'`, `'Tử: …'` (en: `'Safe, …'`, `'Good: …'`,
`'Harmful: …'`, `'Deadly: …'`). The fork UI prefix `T.forkTag[kind]` still carries `'Đường dài, an toàn'` /
`'Có lợi, đường dài'` / `'Có hại, nhiều thử thách'` / `'Rất nguy hiểm, ngắn'`, so `autoplay.js`'s `laneKind()`
keeps working **as long as `chooseLane` keeps the `T.forkTag[l.kind] · hint` format** (see §7).

## 3. `src/board.js` — new API

Exports: `NODES, REGIONS, START, LAST, TOTAL, FORKS, EDGES, typeAt, regionAt, nextOf, prevOf, forkAt, distToEnd,
pos2d, edgePoints, isJoint, segOf, regionLeaves`, old aliases `chapterAt` (= `regionAt`), `regionOf`,
`regionKeyAt`, `laneOf`, `kindOf`.

- `START = 0`, `LAST = 335`, `TOTAL = 336`.
- **`NODES[id]`**: `{ id, type, region (0..9), regionKey, kind ('path'|'safe'|'boon'|'peril'|'deadly'),
  lane (null for path/tail/join, else kind), seg (segment id, null for join/tail), idxInSeg, chain
  ([[forkNodeId, optionKey], …] — the choices that lead to this node), branchOf (fork node id or null),
  branchKey, leafEnd (true on a branch's last space), forkId (fork node id if this node splits, else the fork
  that owns the branch, else null), next[], prev[], x, z, dist }`.
  `type` ∈ `start path trial nazgul trap peril haven boon deadly gate doom`.
- **`REGIONS[ri]`**: `{ key, biome, name:{vi,en}, text:{vi,en}, vi, en, index, startId, joinId, tail:[t0,t1],
  nodes:[all node ids of the region incl. join+tail], segs:[flat segment list], leaves:[leaf end node ids],
  forks:[fork entries], zTop, zJoin, zEnd }`.
  Segment: `{ id (number), parent (segment id | null), region, kind, name:{vi,en}, len, children:[seg ids], nodes:[ids],
  def, trackX, forkNode, forkId, startId }` — `forkId` = the fork node that starts this branch.
- **`forkAt(nodeId)`** → `null` unless the node has > 1 next. Fork entry (also in `FORKS`):
  `{ id (fork node id), region, gate (= id, the fork node itself — old name kept for main.js), join (region join
  node id), options:[…], lanes (alias of options) }`.
  Option: `{ key (string — the child segment id, opaque), nextId (first node after the fork), kind, segId,
  len (spaces on the longest path through the branch, join not counted), vi:{name,hint}, en:{name,hint},
  trackX }`.
  Note: `len` is the branch's longest path; a branch may split again (nested fork inside the branch).
- **`distToEnd(id)`**: fewest steps from `id` to `LAST` (BFS over `prev`); `LAST → 0`. Smaller = further ahead.
- **`pos2d(id)`** → `{x, z}`; z decreases in the direction of travel, `STEP_Z = 3.6`.
- **`edgePoints(a, b, n = 14)`** → `[[x,z], …]` from `a` to `b`. A leaf → its region's join edge is a cubic
  Bézier that first goes forward, then bends sideways and merges tangentially into the join; other edges are
  straight runs between consecutive spaces.
- **`EDGES`**: all 368 node→node links `{ from, to, kind:'road'|'join', points }` (join = leaf→join Bézier,
  20 points; road = straight polyline).
- `chapterAt` still works (alias of `regionAt`, returns 0..9), as do `laneOf`, `kindOf`, `regionOf`,
  `regionKeyAt`, `isJoint`, `segOf(id)` (returns the segment id, or `null`), `regionLeaves(ri)` (returns the
  number of leaves in region `ri`).

## 4. `src/rules.js` — changed semantics

Re-exports from board.js: `START, LAST, forkAt, distToEnd, regionAt, chapterAt, typeAt, nextOf, prevOf, pos2d,
laneOf, kindOf, regionOf`. Kept: `OUTCOME, GOOD, createGame, occupied, riderFor, stepsLeft, rnd, rollD8,
addShadow, nextTurn, placeRider, removeRider, fallPlayer, ringCandidates, passRing, SHADOW_MAX (10),
VIEW_AHEAD (1 = reveal only the region the leading pawn is in)`.

- `createGame(...)`: same fields; `revealed = 0` is now a **region index**.
- **`planRoll(st, pid, roll, laneKey)`** — unchanged res shape `{ from, to, path, note, freedRider,
  needChoice, pickedRing, lanes }`. `laneKey` is a picks object `{ [forkNodeId]: optionKey }` (or a single key /
  kind string). If the walk reaches **any** split node (top-level or nested) without a choice for that node, it
  stops and returns `res.needChoice = { nodeId, forkId (= nodeId), options: [optionKeys] }` with `path: []`.
  `p.via[forkNodeId]` is consulted first, then `picks`. `res.lanes` is `{ [forkNodeId]: key }` for every fork
  the path passed. Rider stop / occupant skip / exact overshoot behave as before, now on the tree.
- **`planShift(st, pid, k)`** — `k > 0`: forward `k` nodes along the pawn's recorded choices (`p.via[fork]`,
  default first option), never onto `LAST`/a `doom` space; if the landing node is occupied, it keeps going up
  to 2 more nodes along the lane (never onto LAST), else drops the shift. `k < 0`: back `k` nodes; at a join it
  picks the leaf branch matching `p.via`, then walks back; occupied landing nodes are skipped further back.
  Returns `{ from, to, path }`.
- **`applyMove(st, pid, to, laneKey)`** — `laneKey` optional (`planRoll(...).lanes` or any `{[forkId]: key}`);
  path is routed through the tree respecting `p.via`/`laneKey`; choices are written into `p.via`; picks up the
  ring if passed; `st.revealed = max(st.revealed, min(9, leadRegion + VIEW_AHEAD − 1))`. Returns
  `{ path, pickedRing }`.
- `stepsLeft`, `riderTarget` (leading = smallest `distToEnd`), `ringCandidates` (|ΔdistToEnd| ≤ 3),
  `placeRider` (next node along `p.via`, default option 0), `passRing`, `fallPlayer`, `nextTurn`: same
  contracts, tree-aware.
- **`gateSacrifice(st, pid)`** → `{ moves:[{ pid, from, to, path }] }`. The gate sitter falls (ring never drops
  at the gate: it is handed to the living player closest by `distToEnd` before the fall, else the first living;
  if everyone is fallen it drops on the gate node). Every other living player in the **same region**
  (`regionAt`) that is **not yet past the join** (`distToEnd > distToEnd(join)`) — on any lane, nested or not —
  is moved to the join node (if the join is occupied, the next free tail node). Shadow −2, and a further −1
  (`addShadow(st, -3)`) when any player has effect or race `gateBonus`.
- `gate` fail / pass are main.js logic (see §7).

## 5. `src/world.js` — rewrite notes

Static `import * as BIO from './biomes.js'`; a region's biome is looked up by `REGIONS[ri].biome`
(`BIO.BIOMES.find(b => b.key === biome)`), with small colour fallbacks if a future region names a missing biome.
Public surface kept, plus `tilePos(id)` (module export) now wraps `pos2d(id)`:

| method | notes |
|---|---|
| `constructor(canvas,{lowfx})` | builds printed ground, fog, stage. Tiles/dressing are built lazily per region. |
| `reveal(n, instant=false)` | **`n` is a region index 0..9 (clamped).** Builds all regions 0..n completely (every lane, join, tail, biome dressing), flips their tiles, sets sky/background, key-light colour+intensity, fog tint from the region's biome, moves the fog sheet to `REGIONS[n].zEnd − STEP/2` (behind the join/tail of the last revealed region; last region → `zEnd − 18`). |
| `focusFork(forkId)` | accepts a **fork node id** (or a `FORKS` index as fallback). Frames the fork, every descendant node down to the join, and the join. Sets `cam.want`, `cam.dist` and `this.focus = { ids }`. |
| `setPlayers(players)`, `setActive(k)`, `movePawn(k, path, n)`, `placeRider(target, tile)`, `clearRider(target)` | unchanged signatures. `setActive` / each hop re-aims the camera at `_followTarget(k)`: a point ~4.5 nodes ahead along the pawn's own lane (`p.via` recorded from the path, or option 0 at an unchosen fork), framing ~9 upcoming spaces. |
| `markFallen(pid)`, `setRing(pid, node)`, `heroFigure(race,color,h)`, `makePawn(player)`, `card`, `cross`, `wait` | unchanged. |
| `dive(tile, {kind, sign, color, race})`, `react(good)`, `surface()`, `celebrate()` | stage uses `regionAt(tile)` and region keys for monsters (`TRAP_MON/PERIL_MON/DEADLY_MON`), biome ground (`groundOf`), biome fog/sky tint, 5 biome dress pieces, a friendly hall/tree for boon/haven, and the gap/Readme `.glb` monster or paper fallback as before. `celebrate()` reveals region 9. `dive`/`surface` cancel any running camera tween so overlapping calls cannot hang. |

Visual changes: ground canvas 196 wide × z from 14 to `zEnd−10`, ~4 px/unit (`lowfx`) or 6 px/unit, painted per
region band with `BIO.paintBiomeGround`; roads drawn as layered ribbons along `EDGES` (dark under-edge, lane
tinted ribbon, dashed centre on peril/deadly, pale centre on safe/boon; join Béziers are drawn with the same
function); tiles keep card outlines, extra symbols for `boon` (star), `deadly` (skull), `gate` (arch), fork
signposts with one arrow per option in the option's colour; tiles of the same `(type, lane, region?)` share
materials. 28 biome dress pieces per region (`BIO.pickDress` / `BIO.buildDressPiece`, kept ≥ 4.8 from any node and
≥ 3.5 from sampled road points) plus `PC.doomMount` behind `LAST`.

Debug hooks on `window.__world` (same as before): `cam.target/want`, `camLock`, `tiles` (sparse array indexed by
node id), `reveal`, `setPlayers`, `setRing`, `markFallen`, `setActive`, `focusFork`, plus internal `built` (set
of built region indices), `dressing`, `_via` (per-pawn fork choices).

## 6. Test page `test/board.html`

Views (`?lowfx` also works):

- `?view=region&r=N` (default `region` with `r=1`): whole region N from above with four pawns on different
  lanes (one fallen), ring on pawn 0.
- `?view=fork3&r=N[&fork=nodeId]`: first 3-way fork at or after region N, all three lanes + join, four pawns.
- `?view=follow&r=N`: camera following pawn 0 on a peril/deadly lane after an earlier fork.
- `?view=leaf&r=N`: the most sideways short leaf and the merge curve into the join.
- `?view=start`: same as region 0.

The page logs `BOARD {...}` with node/region/fork counts and view info.

## 7. `src/main.js` — exact places to change

Old API names that were removed/repurposed (grep hits):

1. **Line 7** — `import { FORKS, LAST, typeAt, chapterAt, nextOf } from './board.js';`
   Add `NODES, REGIONS, forkAt, prevOf` (FORKS/chapterAt still exist).
2. **Lines 175 and 184** — hard-coded chapter count `/8`:
   `` `${T.chapter} ${ci + 1}/8 · ${CHAPTERS[ci][lang].name}` `` and
   `` `${T.chapterShort} ${chapterAt(q.pos) + 1}/8 · …` ``
   → use `/${REGIONS.length}` (or `/10`). `chapterAt` now returns 0..9 (`chapterAt === regionAt`).
3. **Line 236** — Orc overshoot probe:
   `if (p.race === 'orc' && R.planRoll(st, pid, roll + 1, null).note !== 'exact') { steps = roll + 1; orc = true; }`
   With the tree, `planRoll(..., null)` returns `needChoice` (and `note: null`) as soon as the probe reaches a
   fork, so the Orc would take the extra step even when it overshoots and then end the turn as "exact". Resolve
   the probe's forks with the first option, e.g.:
   ```js
   function probe(pid, steps) {
     const picks = {}; let pl = R.planRoll(st, pid, steps, picks), g = 0;
     while (pl.needChoice && g++ < 40) { picks[pl.needChoice.forkId] = forkAt(pl.needChoice.nodeId).options[0].key; pl = R.planRoll(st, pid, steps, picks); }
     return pl;
   }
   // line 236: if (p.race === 'orc' && probe(pid, roll + 1).note !== 'exact') { … }
   ```
4. **Lines 244–248** — region story/cutscene trigger:
   ```js
   const ci = chapterAt(plan.to);
   if (ci > (st.chapterSeen ?? 0)) {
     st.chapterSeen = ci;
     if (CHAPTERS[ci].key === 'moria' && !st.cine?.moria) { … }
     await story(CHAPTERS[ci][lang].name, CHAPTERS[ci][lang].text);
   }
   ```
   `chapterAt` works (0..9); `CHAPTERS[ci].key === 'moria'` never matches now — change to `'mine'`
   (region 3, Mỏ Hầm Sâu / Deep Mines) if the Moria cutscene should still play.
5. **Lines 276–282** — `chooseLane(pid, need)`:
   - `need.options` are now option **keys** (strings, child segment ids) — no longer `'safe'`/`'peril'`.
   - `fork.lanes` still exists (alias of `fork.options`), so `lanes.find(l => l.key === k)` works, but rewrite cleanly:
   ```js
   const fork = forkAt(need.nodeId) || FORKS[0];
   const opts = fork.options;
   world.focusFork?.(fork.id);
   const i = await choice(T.forkTitle, opts.map((l) => l[lang].name), {
     actor: pid,
     fallback: Math.max(0, opts.findIndex((l) => l.kind === 'safe')),
     hints: opts.map((l) => `${T.forkTag[l.kind] || ''} · ${l[lang].hint || ''}`) });
   return opts[i]?.key ?? opts[0].key;
   ```
   Keep the `T.forkTag[l.kind] · hint` format: `autoplay.js` line 24 matches those Vietnamese/English tag
   substrings in `.lanehint`; option hints alone start with `'An toàn…'` / `'Tử: …'` and would not match.
   `planMove` (lines 214–218) and `picks[need.forkId] = …` work unchanged (`need.forkId === need.nodeId`).
6. **Lines 444–449** — gate dare failure (`gate()`), currently:
   ```js
   const fork = FORKS.find((f) => f.lanes.some((l) => l.nodes.includes(p.pos)));
   const lane = fork?.lanes.find((l) => l.nodes.includes(p.pos));
   if (fork && lane) {
     const back = [...lane.nodes.slice(0, lane.nodes.indexOf(p.pos)).reverse(), fork.gate];
     await world.movePawn(pid, back, st.players.length); R.applyMove(st, pid, fork.gate);
   }
   ```
   `l.nodes` no longer exists. The fork to return to is the last fork on the gate node's chain; walk `prevOf`
   back to it:
   ```js
   const chain = NODES[p.pos].chain;
   const forkNode = chain.length ? chain[chain.length - 1][0] : null;
   if (forkNode != null) {
     const back = []; let cur = p.pos, ok = true;
     while (cur !== forkNode) { const pv = prevOf(cur)[0]; if (pv == null) { ok = false; break; } cur = pv; back.push(cur); }
     if (ok && back.length) { await world.movePawn(pid, back, st.players.length); R.applyMove(st, pid, forkNode); }
   }
   ```
   (`applyMove` itself routes through the tree, so `R.applyMove(st, pid, forkNode)` is enough for the state;
   `back` is only the animation path and ends on `forkNode`. `chain.at(-1)[0]` is the nearest fork above the
   gate — the fork that owns the deadly branch, even when that fork is itself nested.)
   Gate pass (line 440, `nextOf(p.pos)[0]`) works: from a `gate` node the next node is the region's join.
   `gateSacrifice` (line 422) and the `g.moves` loop (426–429: `world.movePawn(m.pid, m.path, …)` then
   `R.applyMove(st, m.pid, m.to)`) work unchanged — `m.path` is the full node list from `m.from` to `m.to`.
7. **Line 455** — `CHAPTERS[7][lang].name` → `CHAPTERS[REGIONS.length - 1][lang].name` (region 9, Núi Lửa).
8. **Line 709** — `world.reveal(R.VIEW_AHEAD, true)` → `world.reveal(R.VIEW_AHEAD - 1, true)`; `reveal(n)` is
   a region index now, so the old expression would build regions 0 **and** 1 at boot. Line 160
   (`world.reveal(st.revealed, true)`) is already right because `st.revealed` is a region index.
9. **Save version (lines 25–30)** — `main.js` writes `v: 2` and `readSave` requires `s.v === 2`; old saves
   hold node ids of the previous board and chapter indices. Bump both to `v: 3` (or reject saves with
   `pos > 335` / `st.revealed > 9`) so old saves are not resumed on the new graph. Line 122 (`resume`) already
   works with `chapterAt(...) + 1` (1..10).
10. **`test/cinematic.html` line 40** (not owned): `world.reveal(47, true)` now clamps to region 9 and builds the
    whole board (336 tiles + all dress) as the backdrop. It works, but `world.reveal(0, true)` (or
    `R.VIEW_AHEAD - 1`) is lighter.
11. Unchanged and still valid: `world.setPlayers`, `world.setActive`, `world.movePawn(pid, path, n)`,
    `world.placeRider(t, tile)`, `world.clearRider(pid)`, `world.markFallen`, `world.setRing`,
    `world.dive(pos, {kind, sign, color, race})`, `world.react`, `world.surface`, `world.celebrate`,
    `WORLD_METHODS` (line 641), `R.applyMove(st, pid, to, plan.lanes)`, `R.planShift`, `R.placeRider`,
    `R.gateSacrifice`, `R.OUTCOME`, `DANGER`, `TEXT`.

`src/autoplay.js` needs no edit if point 5 is followed (the `.lanehint` text keeps the `T.forkTag` prefix;
`C?ng Hi Sinh` / `Nga ba` titles are unchanged in `i18n.js`).

## 8. Test output (real, captured after the last edit)

`node --check` on `src/board.js src/story.js src/rules.js src/world.js tools/test_board.mjs tools/test_rules.mjs`:
no syntax errors.

`node tools/test_board.mjs`:

```
board: 336 nodes, 10 regions, 30 forks (27 binary, 3 ternary), 9 gates, 9 deadly branches
regions: hills:3L/2F/0D forest:5L/3F/1D peaks:4L/3F/1D mine:4L/3F/1D goldwood:4L/3F/0D highland:5L/3F/1D marsh:4L/3F/1D glass:4L/3F/1D snow:4L/3F/1D volcano:6L/4F/2D
board: all checks passed
```

`node tools/test_rules.mjs 1000`:

```
test_rules: 1000 games on 336 nodes, 10 regions, 30 forks
ends: win 206, shadow 612, all fallen 182, stuck 0, errors 0
turns per game: mean 65.2 (min 6, max 144); rounds mean 29.7
per game: lane choices 37.8, falls 1.1, gate landings 0.7, sacrifices 0.4, rider placements 5.2, quiz shifts 4.9
players: {"2":330,"3":338,"4":332}
turn histogram (bucket: games): 0:2 10:13 20:48 30:95 40:124 50:152 60:166 70:122 80:94 90:83 100:59 110:18 120:19 130:4 140:1
test_rules: all checks passed
```

What `test_board.mjs` checks: edge symmetry (`next`↔`prev`), all leaves wired to the one join, join→tail→next
region, every node reachable from START and able to reach LAST, no orphans, exactly one `start` (START) and one
`doom` (LAST), max tree depth 3, root ≥ 2 spaces before the first split, sibling branch lengths differ by ≥ 2,
sibling tracks ≥ 18 apart in x (binary forks: opposite sides, offsets differ by ≥ 2), leaves per region 3–6,
only 2- or 3-way forks and at most one 3-way per region, deadly leaf ends on `gate` and every `gate` is on a
`deadly` lane, all four kinds present, ≥ 5 deadly branches (9), per-region shortest/longest path counts within
8–10 / 14–18, every region has a peril/deadly leaf and a safe/boon leaf, 10 unique keys and biomes, last region
ends on `doom` and has a deadly branch, `forkAt` on every fork and `null` elsewhere, `distToEnd` is the shortest
BFS distance, `EDGES` covers every link, every edge curve starts/ends on its nodes and never goes backward in
z, join connectors have ≥ 12 points, one join curve per leaf, regions do not overlap in z.

What `test_rules.mjs` checks: deterministic scenarios (needChoice at any fork + empty path until a choice;
gateSacrifice: sitter falls, same-region pre-join living pawns move to join/tail, other regions untouched,
Shadow −2 and −3 with `gateBonus`, ring handed over; `riderTarget` = smallest `distToEnd`; `planShift` never
lands on LAST; overshoot stays), then 1,000 simulated games (2/3/4 players, mixed races/effects, random quiz
tiers, riders, ring passes, shifts, falls, boons, traps, gates, doom) — every game finishes (0 stuck, 0
exceptions), and invariants hold every turn (valid positions, no two living pawns on one node except START/LAST,
ring state consistent, Shadow 0..10, `revealed` a valid region index, every `via` entry is a valid fork + option,
`planRoll.to` = last path node, `applyMove` lands on `to`, `revealed` ≥ leading pawn's region, gate sacrifice
shadow and move rules, gate-fail back-step never onto an occupied node).

## 9. Screenshots (Playwright `tools/shot.mjs`, 1280×800, server `127.0.0.1:8765`)

All in `<thư mục làm việc>/shots/board2/`:

- `region-forest.png` — `?view=region&r=1` whole region from above: 5 leaves clearly separated, merge curves
  into the join, biome ground, forest dress, four pawns on different lanes, tombstone for the fallen one.
- `fork3.png` — `?view=fork3&r=1` the 3-way split at the root of the forest (node 26, x = 0): its three
  options leave to x = −28 / +18 / +39 (`safe` 11, `peril` 7, `boon` 4 spaces on the longest leaf of each
  branch, join excluded); one pawn on the fork and one on the first space of each option, nested splits
  further down every branch in the same frame, all merge curves into the join.
- `follow.png` — `?view=follow&r=2` camera close behind the active pawn (node 74) on its own red peril lane
  (branch of peaks fork 58, leading into its nested deadly branches): lane tiles with symbols, dashed centre
  line, neighbouring lanes far apart in view; `setActive` / `_followTarget` framing.
- `leaf.png` — `?view=leaf&r=1` steep (68°) view of the short safe leaf `Fern Bank` (seg 9, 2 spaces, leaf end
  node 35 at x ≈ −51, z = −102) on the left, its brown merge curve running right into the join (node 53,
  x = 0, z = −108) at the upper right, with the rest of the forest lanes (boon/lane tiles at fork 33, peril
  lane) in view. The steep pitch keeps the curve from being hidden behind the fork tile in front of it.
- `region-volcano.png` — `?view=region&r=9` last region: 6 leaves, 2 deadly branches with gate spaces, the
  volcano biome and the Fire Mountain (`PC.doomMount`) behind `LAST`.
- `region-sky.png` — `?view=region&r=5` highland region (ternary fork, sky biome).
- `stage: dive/surface` was checked at runtime, not kept as an image: `dive(14, {kind:'trial', sign:'eye', …})`
  → `mode:'stage'`, 7 stage items, `react(true/false)`, `surface()` → `mode:'board'`, camera back at dist 62.

Runtime API smoke test on `test/board.html?view=region&r=1` (via `--jsfile`): `movePawn` moved 2 nodes and
recorded `via`; `placeRider`/`clearRider`; `setRing` on node and pawn; `focusFork` by node id and by `FORKS`
index; `celebrate()` built all 10 regions (336 tiles); `dive` on deadly and boon + `react` + `surface` twice;
0 console errors, 0 page errors.

## 10. Not tested / known limits

- **`src/main.js` was not modified or run** (not owned). Until the edits in §7 are applied, the Orc overshoot
  probe, the gate-dare back-track, the chapter count `/8`, the `moria` cutscene key, the boot `reveal` and old
  saves behave wrongly or throw (`l.nodes` in gate fail); the full game flow with the new board has **not** been
  played end-to-end (only rules simulation + world API smoke test + screenshots). `?auto` autoplay, online
  `?net=local`, the single-file build and `test/cinematic.html` were not re-run.
- `world.dive` on every `kind` with the real `index.html` (`#monTag`, `#pageflash`, `.glb` models loaded) was not
  tested in the real page; test page has no `#monTag`, so `world.monster` stays null there.
- Screenshots show console warnings from papercraft (`fromDrawing ... cut`) are harmless; the 404 favicon error
  in the test page was fixed with an empty data-URL icon.
- Biome look was checked visually only for `oldwood` (forest), `sky` (highland) and `volcano`; the other seven
  biome ground/dress rely on `biomes.js` + clearance checks.
- Longest region (snow, 17 spaces) at the far end of the board: fog is placed behind the last revealed region,
  so with only region 8 revealed the tail of region 8 sits right at the fog edge; not inspected visually.
