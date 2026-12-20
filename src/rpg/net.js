import { STATS, SLOTS } from './data.js';

const OPS = new Set(['equip', 'unequip', 'use', 'drop', 'sell', 'buy', 'enhance', 'stat', 'auto']);
const UID_OPS = new Set(['equip', 'use', 'drop', 'sell', 'enhance']);
const BAD_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function isPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function invalid(error) {
  return { ok: false, error };
}

export function validateRpgAct(m, { from, seats, limiter, now } = {}) {
  if (typeof from !== 'string' || !from) return invalid('invalid_source');
  if (!limiter?.take || !limiter.take(from, now)) return invalid('rate_limited');
  if (!isPlainObject(m) || Object.keys(m).some((key) => BAD_KEYS.has(key)) ||
      Object.keys(m).some((key) => !['t', 'seat', 'op', 'a'].includes(key))) return invalid('invalid_message');
  if (m.t !== 'rpgAct' || !Number.isSafeInteger(m.seat) || m.seat < 0 ||
      !Array.isArray(seats) || !seats.includes(m.seat)) return invalid('invalid_seat');
  if (typeof m.op !== 'string' || !OPS.has(m.op)) return invalid('invalid_op');
  if (!isPlainObject(m.a) || Object.keys(m.a).some((key) => BAD_KEYS.has(key))) return invalid('invalid_args');
  const keys = Object.keys(m.a);
  let a;
  if (UID_OPS.has(m.op) || m.op === 'buy') {
    const field = UID_OPS.has(m.op) ? 'uid' : 'key';
    if (keys.length !== 1 || typeof m.a[field] !== 'string' || !m.a[field].length || m.a[field].length > 24) return invalid('invalid_args');
    a = { [field]: m.a[field] };
  } else if (m.op === 'unequip') {
    if (keys.length !== 1 || typeof m.a.slot !== 'string' || !SLOTS.includes(m.a.slot)) return invalid('invalid_args');
    a = { slot: m.a.slot };
  } else if (m.op === 'stat') {
    if (keys.length !== 1 || !STATS.includes(m.a.stat)) return invalid('invalid_stat');
    a = { stat: m.a.stat };
  } else {
    if (keys.length !== 0) return invalid('invalid_args');
    a = {};
  }
  return { ok: true, value: { t: 'rpgAct', seat: m.seat, op: m.op, a } };
}
