import type { TurnEffect } from '../model';
import { drills, type Drill } from './motion.ts';

export type Beat = {
  at: number;
  target: 0 | 1;
  amount: number;
  critical: boolean;
  type: 'heal' | 'magic' | 'blade' | 'block' | 'sand';
  /** The blow of a heavy move. A riposte is never one. */
  heavy?: boolean;
};
export type Shot = {
  move: Drill;
  start: number;
  length: number;
  flip: boolean;
  exposed: boolean;
  action?: 'salve' | 'moon' | 'brace';
  /** Kind of the incoming blow. Salve, moon and brace shots have none. */
  strike?: 'quick' | 'heavy' | 'pierce';
  /** What the defender's guard did. In a moon shot `missed` means the magic passed the guard. */
  guard: 'none' | 'held' | 'broken' | 'missed';
  beats: Beat[];
  /** Sand flies instead of moonlight. */
  dust?: boolean;
};

// The rules already resolved and saved this turn. Only schedule its presentation here.
export function exchange(index: number, plan: string, fx: TurnEffect, won: boolean) {
  const shots: Shot[] = [];
  let duration = 0;
  function append(shot: Omit<Shot, 'start' | 'beats'>) {
    const added: Shot = { ...shot, start: duration, beats: [] };
    shots.push(added);
    duration += added.length;
    return added;
  }
  function gesture(action: NonNullable<Shot['action']>, length: number, guard: Shot['guard']) {
    return append({ move: 'quick', length, flip: false, exposed: false, action, guard });
  }
  // Only a held guard stops the blow. A broken or mistimed one leaves the defender exposed.
  function strike(move: Drill, kind: Shot['strike'], flip: boolean, guard: Shot['guard']) {
    const held = guard === 'held';
    const length = move === 'heavy' ? 1.37 : move === 'quick' ? 0.94 : 1.87;
    const shot = append({ move, length, flip, exposed: !held, strike: kind, guard });
    const seq = drills[move];
    for (const e of seq.strikes) {
      const target = (e.side === Number(flip) ? 1 : 0) as 0 | 1;
      shot.beats.push({
        at: shot.start + (e.hit * shot.length) / seq.duration,
        target,
        amount: target ? fx.hit : fx.damage,
        critical: !!target && fx.critical,
        type: held && e.kind !== 'riposte' ? 'block' : 'blade',
        heavy: kind === 'heavy' && e.kind !== 'riposte',
      });
    }
  }
  const guarding = plan === 'g',
    // A staggered rival neither guards nor strikes.
    idle = guarding || plan === 's';
  const enemy = plan === 'h' ? 'heavy' : 'quick';
  const blow = plan === 'p' ? 'pierce' : enemy;
  if (index === 5) {
    // The shield catches the blow and shoves back in one motion.
    if (idle) strike('quick', 'quick', false, 'none');
    else strike('parry', blow, false, 'held');
  } else if (index === 2) {
    if (idle) gesture('brace', 0.57, guarding ? 'held' : 'none');
    else if (fx.hit) strike('parry', blow, false, 'held');
    else strike(enemy, blow, true, 'missed');
  } else {
    if (index === 3) {
      const shot = gesture('salve', 0.68, guarding ? 'held' : 'none');
      if (fx.healed)
        shot.beats.push({ at: 0.24, target: 0, amount: fx.healed, type: 'heal', critical: false });
    } else if (index === 4) {
      const shot = gesture('moon', 1.04, guarding ? 'missed' : 'none');
      if (fx.healed)
        shot.beats.push({ at: 0.24, target: 0, amount: fx.healed, type: 'heal', critical: false });
      shot.beats.push({ at: 0.64, target: 1, amount: fx.hit, type: 'magic', critical: fx.critical });
    } else if (index === 7) {
      const shot = gesture('moon', 1.04, guarding ? 'missed' : 'none');
      shot.dust = true;
      shot.beats.push({ at: 0.64, target: 1, amount: 0, type: 'sand', critical: false });
    } else if (index === 1 || index === 6) strike('heavy', 'heavy', false, guarding ? 'broken' : 'none');
    else strike('quick', 'quick', false, guarding ? 'held' : 'none');
    if (!idle && !won) strike(enemy, blow, true, 'none');
  }
  return { shots, duration, beats: shots.flatMap((s) => s.beats) };
}
