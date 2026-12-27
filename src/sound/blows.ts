import type { Beat } from '../arena/exchange';
import type { Strike } from '../model';

export type Sound = 'kilic' | 'kalkan' | 'isabet' | 'erkek' | 'kadin';
/** What a fighter sounds like: whose voice it is and what meets a blocked blow. */
export type Kit = { woman: boolean; shield: boolean };
export type Cue = { sound: Sound; gain: number; rate: number; pan: number };
export type Blow = Pick<Beat, 'target' | 'amount' | 'type' | 'heavy'>;

export const kitOf = (look: { woman?: boolean; gear?: number[] }): Kit => ({
  woman: !!look.woman,
  shield: !!look.gear?.[5],
});

/** A 2D event names its attacker, a 3D beat its target. */
export function blowOf({ side, kind, amount, guard }: Pick<Strike, 'side' | 'kind' | 'amount' | 'guard'>): Blow {
  if (kind === 'heal') return { target: 0, amount, type: 'heal' };
  const type = kind === 'magic' ? 'magic' : guard ? 'block' : 'blade';
  return { target: side ? 0 : 1, amount, type, heavy: kind === 'heavy' };
}
/** The sounds of one contact. Presentation only: the rules have already settled the turn. */
export function cues({ target, amount, type, heavy }: Blow, kits: readonly Kit[], random = Math.random): Cue[] {
  if (type === 'heal') return [];
  const { woman, shield } = kits[target];
  const pan = target ? 0.3 : -0.3;
  // One recording per kind. A slightly different pitch each time keeps it from sounding stamped.
  const cue = (sound: Sound, gain: number, spread: number, pitch = 1): Cue => ({
    sound,
    gain,
    rate: pitch * (1 + spread * (2 * random() - 1)),
    pan,
  });
  // Levels sit a few decibels above the arena music without clipping at full volume.
  const list: Cue[] = [];
  // The figure without a shield turns the blow with the sword.
  if (type === 'block') list.push(shield ? cue('kalkan', 0.68, 0.06) : cue('kilic', 0.62, 0.05));
  else if (amount > 0) {
    // Only a heavy blow that lands draws a cry. Its hit is deep, a light one is short and thin.
    if (heavy) list.push(cue('isabet', 0.6, 0.04, 0.9), cue(woman ? 'kadin' : 'erkek', 0.5, 0.035));
    else list.push(cue('isabet', 0.42, 0.05, 1.18));
  }
  return list;
}
