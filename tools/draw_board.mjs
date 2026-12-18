// Flat map of a board as SVG, to compare with the hand-drawn reference (docs/INTEGRATION-board3.md).
// node tools/draw_board.mjs <out.svg> [--d 1|2|3] [--seed N] [--n regions] [--from r0 --to r1] [--keys a,b,c]
import fs from 'node:fs';
import * as B from '../src/board.js';
import { pickRegions } from '../src/bestiary.js';
const a = process.argv.slice(2);
const out = a[0] || 'map.svg';
const opt = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const d = +opt('d', 2), seed = +opt('seed', 1), n = +opt('n', 5);
const keys = opt('keys', null)?.split(',') || pickRegions(seed, { min: n, max: n });
const b = B.buildBoard(keys, seed, { difficulty: d });
const r0 = +opt('from', 0), r1 = +opt('to', keys.length - 1);
const rs = b.REGIONS.slice(r0, r1 + 1);
const zTop = rs[0].zTop + 6, zBot = rs[rs.length - 1].zEnd - 6, S = 5.2, W = 200;
const X = (x) => (x + W / 2) * S, Z = (z) => (zTop - z) * S;
const COL = { path: '#999', start: '#2a2', trial: '#c93', nazgul: '#639', trap: '#c63', peril: '#d33', haven: '#3a9', boon: '#39d', deadly: '#900', gate: '#000', doom: '#f0f', loop: '#e0a000' };
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${(zTop - zBot) * S}" style="background:#f7f1e3"><rect width="100%" height="100%" fill="#f7f1e3"/>`;
for (const r of rs) {
  s += `<line x1="0" x2="${W * S}" y1="${Z(r.zTop + 1.8)}" y2="${Z(r.zTop + 1.8)}" stroke="#bbb" stroke-dasharray="6 6"/><text x="8" y="${Z(r.zTop) + 14}" font-size="16" fill="#666">${r.index}: ${r.key} (${r.nodes.length})</text>`;
}
const inR = (id) => b.NODES[id].region >= r0 && b.NODES[id].region <= r1;
for (const e of b.EDGES) if (inR(e.from) && inR(e.to)) s += `<polyline fill="none" stroke="#222" stroke-width="2.4" points="${e.points.map((p) => X(p[0]).toFixed(1) + ',' + Z(p[1]).toFixed(1)).join(' ')}"/>`;
for (const l of b.LOOPS) if (inR(l.from)) s += `<polyline fill="none" stroke="#e00" stroke-width="2" stroke-dasharray="5 5" points="${l.points.map((p) => X(p[0]).toFixed(1) + ',' + Z(p[1]).toFixed(1)).join(' ')}"/>`;
for (const nd of b.NODES) if (nd.region >= r0 && nd.region <= r1) s += `<circle cx="${X(nd.x).toFixed(1)}" cy="${Z(nd.z).toFixed(1)}" r="${nd.next.length > 1 || nd.prev.length > 1 ? 6 : 4.6}" fill="${COL[nd.type] || '#999'}" stroke="#fff" stroke-width="1"/>`;
for (const br of b.BRIDGES) if (br.region >= r0 && br.region <= r1) s += `<circle cx="${X(br.x).toFixed(1)}" cy="${Z(br.z).toFixed(1)}" r="9" fill="none" stroke="#e00" stroke-width="3"/>`;
s += '</svg>';
fs.mkdirSync(out.replace(/[\\/][^\\/]*$/, '') || '.', { recursive: true });
fs.writeFileSync(out, s);
console.log(`${out}: difficulty ${d}, seed ${seed}, ${keys.length} regions, ${b.TOTAL} nodes, ${b.FORKS.length} forks, ${b.BRIDGES.length} bridges, ${b.LOOPS.length} loops`);
