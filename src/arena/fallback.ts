import type { Strike, TurnEffect } from '../model';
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
  const retaliate = plan !== 'g' && !won;
  if (i === 2) {
    if (plan !== 'g') add(1, incomingType, plan === 'h' ? 0.43 : 0.29, fx.damage, held);
    if (fx.hit) add(0, 'counter', 0.84, fx.hit);
  } else {
    const t = [0.29, 0.46, 0, 0.28, 0.54][i];
    if (i === 3 || i === 4) add(0, 'heal', 0.26, fx.healed);
    if (i !== 3) add(0, i === 4 ? 'magic' : i === 1 ? 'heavy' : 'quick', t, fx.hit, held);
    if (retaliate) add(1, incomingType, t + (plan === 'h' ? 0.65 : 0.52), fx.damage);
  }
  return events;
}
