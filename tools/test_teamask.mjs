// Offline checks of the team Krillion phase (src/teamask.js): what the host accepts from a device, grouping of devices, hint pieces
// (distinct answers, never the top rank, never the whole name, nothing for muted), duplicates, party rank and bonus, reveal order.
// Fake data only. Run: node tools/test_teamask.mjs
import { cleanAns, validateTeamRes, validateTicks, groupByOwner, facetOf, maskText, makeShards, scoreTeam, teamBonus, revealOrder, phaseComplete, ANS_LEN_MAX } from '../src/teamask.js';
import { keyOf } from '../src/quiz.js';

let n = 0, failed = 0;
const ok = (c, name) => { n++; if (!c) { failed++; console.error('FAIL: ' + name); } };
const eq = (a, b, name) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { failed++; console.error(`FAIL: ${name}\n   got  ${JSON.stringify(a)}\n   want ${JSON.stringify(b)}`); } };
const seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

// ---- text from the network ----
eq(cleanAns('  a\tb\nc  '), 'a b c', 'cleanAns folds whitespace');
eq(cleanAns('x'.repeat(500)).length, ANS_LEN_MAX, 'cleanAns caps the length');
eq(cleanAns(null), '', 'cleanAns null');
eq(cleanAns('a\u202eb'), 'a b', 'cleanAns drops bidi marks');

// ---- validateTeamRes ----
eq(validateTeamRes({ ans: [{ pid: 1, raw: ' Hà Nội ' }] }, [1]), { ans: [{ pid: 1, raw: 'Hà Nội' }], gaveUp: false }, 'one answer');
eq(validateTeamRes({ ans: [{ pid: 2, raw: 'x' }] }, [1]).ans, [], 'a pid the device does not own is dropped');
eq(validateTeamRes({ ans: [{ pid: 1, raw: 'a' }, { pid: 1, raw: 'b' }] }, [1]).ans, [{ pid: 1, raw: 'a' }], 'a pid only once');
eq(validateTeamRes({ ans: [{ pid: 1, raw: 5 }, { pid: '1', raw: 'x' }, null, 'x'] }, [1]).ans, [], 'wrong types dropped');
eq(validateTeamRes('hi', [1]), { ans: [], gaveUp: false }, 'not an object');
eq(validateTeamRes(null, [1]), { ans: [], gaveUp: false }, 'null');
eq(validateTeamRes({ ans: 'x' }, [1]).ans, [], 'ans not an array');
eq(validateTeamRes({ ans: [], gaveUp: true }, [1]).gaveUp, true, 'gaveUp true');
eq(validateTeamRes({ ans: [], gaveUp: 'yes' }, [1]).gaveUp, false, 'gaveUp must be exactly true');
eq(validateTeamRes({ ans: [{ pid: 0, raw: 'a' }, { pid: 1, raw: 'b' }] }, [0, 1]).ans.length, 2, 'a device with two rows');
eq(validateTeamRes({ ans: [{ pid: 1, raw: 'y'.repeat(300) }] }, [1]).ans[0].raw.length, ANS_LEN_MAX, 'long text capped');
eq(validateTeamRes({ ans: Array.from({ length: 50 }, (_, i) => ({ pid: i, raw: 'a' })) }, Array.from({ length: 50 }, (_, i) => i)).ans.length, 8, 'at most 8 rows read');
eq(validateTeamRes({ ans: [{ pid: 1, raw: 'a' }] }, undefined).ans, [], 'no rows allowed');

// ---- ticks ----
eq(validateTicks([0, 2, 2]), [0, 2], 'ticks unique');
eq(validateTicks([0, -1]), null, 'tick negative');
eq(validateTicks([0.5]), null, 'tick float');
eq(validateTicks('x'), null, 'ticks not an array');
eq(validateTicks(Array.from({ length: 20 }, (_, i) => i)), null, 'too many ticks');

// ---- grouping ----
const owners = { 0: 'local', 1: 'local', 2: 'peerA', 3: 'peerB' };
const own = (p) => owners[p];
let g = groupByOwner([0, 1, 2, 3], own, 2);
eq(g.map((d) => [d.owner, d.pids, d.primary, d.rows]), [['peerA', [2], 2, [2]], ['peerB', [3], 3, [3]], ['local', [0, 1], 0, [0]]], 'devices, turn player first, one row each');
g = groupByOwner([0, 1, 2, 3], own, 1);
eq(g[0], { owner: 'local', pids: [1, 0], primary: 1, rows: [1] }, 'the turn player is the primary of a shared device');
g = groupByOwner([0, 1, 2, 3], own, 0, { perPid: true });
eq(g.find((d) => d.owner === 'local').rows, [0, 1], 'perPid: a row per player');
eq(groupByOwner([1, 3], own, 3).map((d) => d.primary), [3, 1], 'fallen players are simply absent');
eq(groupByOwner([], own, 0), [], 'nobody');

// ---- facets ----
eq(facetOf('Hà Nội', 'initials'), { facet: 'initials', n: 2, ini: ['H', 'N'] }, 'initials');
eq(facetOf('Hà Nội', 'shape'), { facet: 'shape', n: 2, lens: [2, 3] }, 'shape');
eq(maskText(facetOf('Hà Nội', 'mask')), 'H_ N__', 'mask text');
eq(facetOf('Hà Nội', 'first'), { facet: 'first', n: 2, ini: ['H'] }, 'first letter only');
eq(facetOf('Mount Fuji', 'initials').ini, ['M', 'F'], 'en initials');
ok(!JSON.stringify(facetOf('Sài Gòn', 'mask')).includes('Sài Gòn'), 'a facet never carries the name');

// ---- shards ----
const mk = (tiers) => { const answers = []; for (const [t, list] of Object.entries(tiers)) for (const nm of list) answers.push({ tier: t, names: [nm] }); return { q: 'x', answers }; };
const prompt = mk({
  plankton: ['Alpha One', 'Beta Two'], schooler: ['Gamma Three', 'Delta Four', 'Eps Five'], rare: ['Zeta Six', 'Eta Seven', 'Theta Eight'],
  deep: ['Iota Nine', 'Kappa Ten', 'Lambda Eleven'], krillion: ['Omega Secret', 'Psi Secret'],
});
const allNames = new Set(prompt.answers.map((a) => a.names[0]));
for (const diff of [1, 2, 3]) for (const nrec of [2, 3, 4]) for (let seed = 1; seed <= 40; seed++) {
  const ids = Array.from({ length: nrec }, (_, i) => i + 10), r = makeShards(prompt, ids, { difficulty: diff, rng: seeded(seed) });
  const tag = `diff ${diff}, ${nrec} receivers, seed ${seed}`;
  ok(r.used.every((nm) => allNames.has(nm)) && r.used.length === new Set(r.used.map(keyOf)).size, 'shards: distinct answers, all from the sheet. ' + tag);
  ok(!r.used.some((nm) => /Secret/.test(nm)), 'shards never use the top rank. ' + tag);
  const all = Object.values(r.shards).flat();
  ok(all.every((s) => s.tier !== 'krillion' && ['rare', 'deep', 'schooler'].includes(s.tier)), 'shard ranks. ' + tag);
  ok(!all.some((s) => r.used.some((nm) => JSON.stringify(s).includes(nm))), 'no shard holds a whole name. ' + tag);
  ok(!JSON.stringify(r.shards).includes('Secret'), 'no krillion text. ' + tag);
  // pairs: partner ids point at each other and share a tier
  for (const id of ids) for (const s of r.shards[id]) if (s.with != null) { const back = r.shards[s.with].find((x) => x.with === id); ok(back && back.tier === s.tier && back.facet !== s.facet, 'pair halves match. ' + tag); }
  if (diff === 3) ok(nrec % 2 === 0 ? true : r.shards[ids[ids.length - 1]].length === 0, 'hard: no piece for the odd one out. ' + tag);
  else ok(r.shards[ids[ids.length - 1]].length >= 1, 'every receiver has a piece (easy, normal). ' + tag);
}
eq(makeShards(prompt, [1, 2, 3], { muted: true }).shards, { 1: [], 2: [], 3: [] }, 'muted: no pieces');
eq(makeShards(prompt, [1, 2, 3], { muted: true }).used, [], 'muted: nothing used');
{
  const r = makeShards(prompt, [1, 2], { difficulty: 2, rng: seeded(3), elf: [2] });
  ok(r.shards[2].some((s) => s.elf) && !r.shards[1].some((s) => s.elf), 'the Elf gets one extra piece');
  const e = r.shards[2].find((s) => s.elf);
  ok(e.facet === 'mask' && ['schooler', 'rare'].includes(e.tier), 'elf piece is a mask of a middle rank');
  ok(new Set(r.used.map(keyOf)).size === r.used.length, 'the elf piece is another answer');
}
{ // a thin sheet: fewer answers than wanted still works and never repeats
  const thin = mk({ schooler: ['Aa Bb'], krillion: ['Zz Yy'] });
  const r = makeShards(thin, [1, 2, 3, 4], { difficulty: 2, rng: seeded(1) });
  ok(r.used.length <= 1 && r.used.every((nm) => nm === 'Aa Bb'), 'thin sheet: one answer used once');
  eq(makeShards({ answers: [] }, [1, 2], { rng: seeded(1) }).used, [], 'no answers: nothing');
  eq(makeShards(null, [1, 2]).shards, { 1: [], 2: [] }, 'null prompt');
}
{ // names with several aliases use the first; one-word and long names
  const odd = { answers: [{ tier: 'rare', names: ['Đà Lạt', 'Dalat'] }, { tier: 'deep', names: ['X'] }, { tier: 'schooler', names: ['a b c d e f g h'] }, { tier: 'deep', names: ['Hồ Chí Minh'] }] };
  const r = makeShards(odd, [5, 6], { difficulty: 2, rng: seeded(2) });
  ok(!r.used.includes('X') && !r.used.includes('a b c d e f g h'), 'too short or too long names are never used');
}
{ // the solo piece comes from a common answer: rank schooler (or rare), never deep
  const r = makeShards(prompt, [1, 2, 3], { difficulty: 2, rng: seeded(7) });
  ok(['schooler', 'rare'].includes(r.shards[3][0].tier), 'solo piece rank');
}

// ---- scoring ----
const e = (pid, text, tier, matched = null) => ({ pid, name: 'P' + pid, text, tier, matched });
{
  const r = scoreTeam([e(0, 'Hà Nội', 'schooler', 'Hà Nội'), e(1, 'ha noi', 'schooler', 'Hà Nội'), e(2, 'Đà Lạt', 'deep', 'Đà Lạt')]);
  eq(r.rows.map((x) => x.state), ['ok', 'dup', 'ok'], 'the same sheet entry counts once');
  eq(r.rows[1].tierEff, 'miss', 'a duplicate is a miss for itself');
  eq(r.tier, 'deep', 'the best distinct answer sets the rank');
  eq(r.best.pid, 2, 'best contributor');
  eq([r.distinct, r.good, r.ranks, r.bonus], [2, 2, 2, false], 'two good distinct answers of three players: no bonus');
}
{
  const r = scoreTeam([e(0, 'a', 'schooler', 'A'), e(1, 'b', 'rare', 'B'), e(2, 'c', 'deep', 'C'), e(3, 'zzz', 'miss')]);
  eq([r.tier, r.distinct, r.good, r.ranks, r.bonus], ['deep', 3, 3, 3, true], 'three good distinct answers over ranks: bonus');
  eq(r.rows[3].state, 'miss', 'a wrong answer is not a duplicate or an empty one');
  const p = scoreTeam([e(0, 'a', 'schooler', 'A'), e(1, 'b', 'rare', 'B'), e(2, 'c', 'plankton', 'C')]);
  eq([p.distinct, p.good, p.bonus], [3, 2, false], 'plankton does not count for the bonus');
  const t2 = scoreTeam([e(0, 'a', 'schooler', 'A'), e(1, 'b', 'rare', 'B')]);
  eq(t2.bonus, true, 'a party of two: both good and of different ranks');
}
{
  const r = scoreTeam([e(0, 'q', 'rare', 'Q'), e(1, 'Q', 'rare', 'Q'), e(2, 'q', 'rare', 'Q')]);
  eq([r.distinct, r.bonus, r.tier], [1, false, 'rare'], 'all the same answer: one, no bonus');
}
{
  const r = scoreTeam([e(0, 'a', 'rare', 'A'), e(1, 'b', 'rare', 'B'), e(2, 'c', 'rare', 'C')]);
  eq(r.bonus, false, 'three valid answers of one rank: no bonus (needs two ranks)');
}
{
  const r = scoreTeam([e(0, '', 'miss'), e(1, '   ', 'miss')]);
  eq([r.tier, r.best, r.distinct, r.bonus, r.rows[0].state], ['miss', null, 0, false, 'empty'], 'nobody answered');
}
{ // no text on a row = empty even if the host found a tier (never trust it)
  const r = scoreTeam([e(0, '', 'deep', 'Z')]);
  eq([r.rows[0].state, r.tier], ['empty', 'miss'], 'empty text is empty');
}
{ // without a sheet match, two typed texts that fold to the same key are one answer
  const r = scoreTeam([e(0, 'Đà Lạt', 'rare'), e(1, 'da lat', 'rare')]);
  eq(r.rows.map((x) => x.state), ['ok', 'dup'], 'same key without a sheet entry');
}
{
  const r = scoreTeam([e(0, 'x', 'bogus', 'X')]);
  eq(r.rows[0].state, 'miss', 'an unknown rank name is a miss');
}
// bonus table
eq([teamBonus(2, 2, 2), teamBonus(1, 1, 2), teamBonus(2, 1, 2), teamBonus(3, 2, 4), teamBonus(2, 2, 4), teamBonus(3, 3, 3), teamBonus(1, 1, 1), teamBonus(0, 0, 0)], [true, false, false, true, false, true, false, false], 'bonus table (good answers, ranks, party size)');

// ---- reveal order ----
{
  const r = scoreTeam([e(0, 'a', 'deep', 'A'), e(1, 'b', 'schooler', 'B'), e(2, 'b', 'schooler', 'B'), e(3, 'zz', 'miss')]);
  eq(revealOrder(r.rows).map((x) => x.pid), [3, 1, 2, 0], 'lowest first, the duplicate follows its answer, the best last');
}

// ---- phase end ----
{
  const devs = [{ key: 1, owner: 'local' }, { key: 2, owner: 'peerA' }, { key: 3, owner: 'peerB' }];
  const up = (set) => (o) => set.has(o);
  ok(!phaseComplete(devs, new Set([1]), up(new Set(['local', 'peerA', 'peerB']))), 'waits for connected devices');
  ok(phaseComplete(devs, new Set([1, 2]), up(new Set(['local', 'peerA']))), 'a disconnected device does not block');
  ok(phaseComplete(devs, new Set([1, 2, 3]), up(new Set(['local', 'peerA', 'peerB']))), 'all done');
  ok(phaseComplete([], new Set(), up(new Set())), 'no devices: done');
}

console.log(failed ? `${failed} FAILED of ${n} checks` : `all ${n} teamask checks passed`);
process.exit(failed ? 1 : 0);
