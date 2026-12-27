import type { Scene, Strike, TurnEffect } from '../model';
import { exchange } from './exchange.ts';

export function fallbackEvents(i: number, plan: string, fx: TurnEffect, won: boolean) {
  // The opening shot carries the defensive outcome. Keep the canvas clock
  // independent: a 3D parry has two beats and a 2D parry has two events.
  const { guard } = exchange(i, plan, fx, won).shots[0];
  const held = guard === 'held';
  const events: Strike[] = [];
  const add = (side: number, kind: string, t: number, amount: number, guard = false) =>
    events.push({ side, kind, t, amount, guard, critical: side === 0 && kind !== 'heal' && fx.critical });
  const incomingType = plan === 'h' ? 'heavy' : plan === 'p' ? 'pierce' : 'quick';
  const idle = plan === 'g' || plan === 's';
  const retaliate = !idle && !won;
  if (i === 5) {
    if (!idle) add(1, incomingType, plan === 'h' ? 0.43 : 0.29, fx.damage, true);
    add(0, idle ? 'quick' : 'counter', idle ? 0.29 : 0.84, fx.hit);
  } else if (i === 2) {
    if (!idle) add(1, incomingType, plan === 'h' ? 0.43 : 0.29, fx.damage, held);
    if (fx.hit) add(0, 'counter', 0.84, fx.hit);
  } else {
    const t = [0.29, 0.46, 0, 0.28, 0.54, 0, 0.46, 0.54][i];
    if (i === 3 || i === 4) add(0, 'heal', 0.26, fx.healed);
    if (i !== 3) add(0, i === 4 || i === 7 ? 'magic' : i === 1 || i === 6 ? 'heavy' : 'quick', t, fx.hit, held);
    if (retaliate) add(1, incomingType, t + (plan === 'h' ? 0.65 : 0.52), fx.damage);
  }
  return events;
}

/** Resume presentation only. The game has already resolved and saved the turn. */
export function resumeCanvasTurn(
  i: number,
  plan: string,
  fx: TurnEffect,
  won: boolean,
  sequence: ReturnType<typeof exchange>,
  elapsed: number,
  cursor: number,
  now: number,
): Scene['turn'] {
  // A full-health spell can have a zero-value heal in 2D but no healing beat in 3D.
  const events = fallbackEvents(i, plan, fx, won).filter((e) => e.kind !== 'heal' || e.amount > 0);
  for (const [index, event] of events.entries()) {
    event.t = sequence.beats[index].at;
    event.done = event.heard = index < cursor;
  }
  return { i, plan, events, start: now - elapsed * 1000, duration: sequence.duration };
}
