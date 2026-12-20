// Power -> minigame perk. Pure (no DOM). The host computes it from derived(p) and sends it inside the minigame page args;
// a minigame only ever READS it through perkOf() in minigames/paper_canvas.js. Every effect is small on purpose:
// skill must still decide the tier, power only softens the edges (design: docs/DESIGN-V13.md section 3).
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const norm = (stat) => clamp(((Number(stat) || 0) - 6) / 34, 0, 1);   // 6 -> 0, 40 -> 1

export const NEUTRAL_PERK = Object.freeze({ life: 0, slow: 1, grace: 0, gain: 1, luck: 0, edge: 0 });

/**
 * d = derived(p) from core.js; expected = Combat.expectedPower(progress) for the same moment (optional).
 * life  0..2   extra mistakes allowed (vit)           slow  0.88..1  hazard speed multiplier (dex)
 * grace 0..0.18 hitbox forgiveness fraction (int)      gain  1..1.12  score multiplier before tier cuts (str)
 * luck  0..0.15 chance of a bonus pickup (luk)         edge  0..0.15  host-only chance to lift the tier by one
 */
export function perkFrom(d, expected = 0) {
  if (!d || !d.stats) return { ...NEUTRAL_PERK };
  const s = d.stats;
  const vit = norm(s.vit), dex = norm(s.dex), int = norm(s.int), str = norm(s.str), luk = norm(s.luk);
  const edge = expected > 0 ? clamp((d.power / expected - 1) * 0.15, 0, 0.15) : 0;
  return {
    life: vit >= 0.8 ? 2 : vit >= 0.35 ? 1 : 0,
    slow: +(1 - 0.12 * dex).toFixed(3),
    grace: +(0.18 * int).toFixed(3),
    gain: +(1 + 0.12 * str).toFixed(3),
    luck: +(0.15 * luk).toFixed(3),
    edge: +edge.toFixed(3),
  };
}

/** Clean a perk that came over the wire or from a page: numbers only, clamped, unknown keys dropped. */
export function cleanPerk(v) {
  if (!v || typeof v !== 'object') return { ...NEUTRAL_PERK };
  const n = (x, a, b, d) => (Number.isFinite(+x) ? clamp(+x, a, b) : d);
  return {
    life: Math.round(n(v.life, 0, 2, 0)), slow: n(v.slow, 0.85, 1, 1), grace: n(v.grace, 0, 0.2, 0),
    gain: n(v.gain, 1, 1.15, 1), luck: n(v.luck, 0, 0.15, 0), edge: n(v.edge, 0, 0.15, 0),
  };
}

/** Lift a tier by one step (never into krillion: the top rank stays pure skill, and a miss stays a miss). */
export function liftTier(tier) {
  return tier === 'schooler' ? 'rare' : tier === 'rare' ? 'deep' : tier;
}
