import type { TurnEffect } from '../model';
import { drills, type Drill } from './motion.ts';

export type Beat = {
  at: number;
  target: 0 | 1;
  amount: number;
  critical: boolean;
  type: 'heal' | 'magic' | 'blade' | 'block';
};
export type Shot = {
  move: Drill;
  start: number;
  length: number;
  flip: boolean;
  exposed: boolean;
  action?: 'salve' | 'moon' | 'brace';
  beats: Beat[];
};

// The rules already resolved and saved this turn. Only schedule its presentation here.
export function exchange(index: number, plan: string, fx: TurnEffect, won: boolean) {
  const shots: Shot[] = [];
  let duration = 0;
  function append(move: Drill, length: number, flip = false, exposed = false, action?: Shot['action']) {
    const shot: Shot = { move, start: duration, length, flip, exposed, action, beats: [] };
    shots.push(shot);
    duration += length;
    return shot;
  }
  // `held` means the guard stopped the blow. A broken or mistimed guard leaves the defender exposed.
  function strike(move: Drill, flip: boolean, held: boolean) {
    const shot = append(move, move === 'heavy' ? 1.37 : move === 'quick' ? 0.94 : 1.87, flip, !held);
    const seq = drills[move];
    for (const e of seq.strikes) {
      const target = (e.side === Number(flip) ? 1 : 0) as 0 | 1;
      shot.beats.push({
        at: shot.start + (e.hit * shot.length) / seq.duration,
        target,
        amount: target ? fx.hit : fx.damage,
        critical: !!target && fx.critical,
        type: held && e.kind !== 'riposte' ? 'block' : 'blade',
      });
    }
  }
  const enemy = plan === 'h' ? 'heavy' : 'quick';
  if (index === 2) {
    if (plan === 'g') append('quick', 0.57, false, false, 'brace');
    else if (fx.hit) strike('parry', false, true);
    else strike(enemy, true, false);
  } else {
    if (index === 3 || index === 4) {
      const moon = index === 4;
      const shot = append('quick', moon ? 1.04 : 0.68, false, false, moon ? 'moon' : 'salve');
      if (fx.healed)
        shot.beats.push({ at: 0.24, target: 0, amount: fx.healed, type: 'heal', critical: false });
      if (moon)
        shot.beats.push({ at: 0.64, target: 1, amount: fx.hit, type: 'magic', critical: fx.critical });
    } else strike(index === 1 ? 'heavy' : 'quick', false, plan === 'g' && index === 0);
    if (plan !== 'g' && !won) strike(enemy, true, false);
  }
  return { shots, duration, beats: shots.flatMap((s) => s.beats) };
}
