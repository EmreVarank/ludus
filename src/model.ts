import type { Touch } from './people';
import type { Ties } from './ties';
import type { Kit } from './sound/blows';
/** Hours of the day that have their own light. */
export type Hour = 'day' | 'evening' | 'night';
export type Move = [name: string, cost: number, hit: number, gain: number, damage: number, icon: number];
export type Reward = Partial<Record<'love' | 'energy' | 'gold' | 'fame' | 'xp' | 'salve', number>>;
/** The last part names the people who will remember the choice. */
export type StoryChoice = [label: string, reward: Reward, consequence: string, touch?: Touch];
interface Shift {
  type: number;
  round: number;
  score: number;
  errors: number;
  total: number;
  feedback: string;
  orders: number[][];
  plate?: number[];
  sizes: number[][];
}
interface Fight {
  hp: number;
  turn: number;
  cast: boolean;
  focus: number;
  words: string;
  used: boolean;
  plan?: string;
  next?: string;
  previous?: string;
  /** Balance left: player, rival. */
  poise?: number[];
  /** The rival lost its balance and skips the coming turn. */
  stagger?: boolean;
  crowd?: number;
  /** The player's last move. */
  last?: number;
  /** Heavy blows since the last guard. */
  tired?: number;
  /** Heavy blows taken on a raised shield. */
  cracks?: number;
  boon?: 'focus' | 'gold';
  /** Armour points left. Full at the start of every fight. */
  plate?: number;
  /** Sand was thrown, and the last stand was used. Both once a fight. */
  sand?: boolean;
  stood?: boolean;
  /** Terms of the match, an index into `terms`. Missing means the plain one. */
  term?: number;
  /** Helmets knocked off: player, rival. */
  bare?: boolean[];
}
interface Result {
  win: boolean;
  xp: number;
  gold: number;
  fame: number;
  levels: number;
  boss: boolean;
  r: { name: string };
  turn: number;
  msg: string;
  /** Terms of the match and whether a dull show cost half the purse. */
  term?: number;
  dull?: boolean;
  /** What the stands want for the beaten rival, and what the player chose. */
  wish?: 'spare' | 'show';
  fate?: 'ask' | 'spare' | 'show';
}
export interface Features {
  face: number;
  tone: number;
  tint: number;
  height: number;
  build: number;
  beard: number;
}
export interface GameSave {
  features: Features;
  created: boolean;
  origin: number | null;
  look: number;
  jobs: number[];
  shift: Shift | null;
  name: string;
  day: number;
  hp: number;
  energy: number;
  gold: number;
  fame: number;
  rank: number;
  loss: number;
  level: number;
  xp: number;
  points: number;
  edition: number;
  late: boolean;
  love: number;
  stat: number[];
  hair: number;
  owned: number[][];
  gear: number[];
  bonds: number[];
  chats: number[];
  favor: number[];
  salve: number;
  meal: boolean;
  style: boolean;
  log: string[];
  fight: Fight | null;
  result: Result | null;
  calm: boolean;
  met?: number;
  storyCount?: number;
  follow?: { day: number; id: number } | null;
  cut?: boolean;
  news?: { outcome: string; change: string; leveled: boolean; felt?: string };
  /** Answers given to each tavern guest and the day of the last one. */
  tavern?: { picks: number[][]; days: number[] };
  /** How well each rival's habits are known, 0–2. */
  known?: number[];
  /** How each rival was treated after the last defeat: 0 never, 1 spared, 2 shown off. */
  fates?: number[];
  /** What single people think of the player, and the day somebody was last made up with. */
  ties?: Ties;
  amends?: number;
  /** Learned steps of the three paths. */
  perks?: number[];
  /** The last cold plunge: its day and the energy it gave. */
  plunge?: { day: number; energy: number };
}
export interface Pose {
  casting: number;
  step: number;
  swing: number;
  walk: number;
  hurt: number;
  guard: number;
  prep: number;
  wind: number;
  breath: number;
  advance: number;
  heavy?: boolean;
  pierce?: number;
}
export interface TurnEffect {
  damage: number;
  /** The part of the damage that the armour took. */
  soaked?: number;
  hit: number;
  healed: number;
  critical: boolean;
  /** Side that lost its balance: 0 player, 1 rival. */
  broke?: number;
  finisher?: boolean;
  /** What the roaring stands just gave. */
  cheer?: string;
  /** The last stand kept the player up. */
  stood?: boolean;
  /** Sides whose helmet flies off in this turn. */
  bared?: number[];
}
export interface Strike {
  side: number;
  kind: string;
  t: number;
  amount: number;
  guard: boolean;
  critical: boolean;
  done?: boolean;
  heard?: boolean;
}
export interface Scene {
  el: HTMLCanvasElement;
  c: CanvasRenderingContext2D;
  enemy: number;
  hero: number;
  hp: number[];
  caps: number[];
  bars: NodeListOf<HTMLElement>;
  actions: Element;
  tip: Element;
  calm: boolean;
  plate: number;
  plateCap: number;
  plateBar: HTMLElement | null;
  kits: Kit[];
  /** The rival's shield is broken. */
  split?: boolean;
  ob?: ResizeObserver;
  tick?: number;
  w?: number;
  h?: number;
  floor?: number;
  size?: number;
  turn?: { start: number; events: Strike[]; i: number; plan: string; duration: number };
}
