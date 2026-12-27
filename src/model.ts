import type { Kit } from './sound/blows';
/** Hours of the day that have their own light. */
export type Hour = 'day' | 'evening' | 'night';
export type Move = [name: string, cost: number, hit: number, gain: number, damage: number, icon: number];
export type Reward = Partial<Record<'love' | 'energy' | 'gold' | 'fame' | 'xp' | 'salve', number>>;
export type StoryChoice = [label: string, reward: Reward, consequence: string];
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
  news?: { outcome: string; change: string; leveled: boolean };
  /** Answers given to each tavern guest and the day of the last one. */
  tavern?: { picks: number[][]; days: number[] };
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
  hit: number;
  healed: number;
  critical: boolean;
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
  bars: NodeListOf<Element>;
  actions: Element;
  tip: Element;
  calm: boolean;
  kits: Kit[];
  ob?: ResizeObserver;
  tick?: number;
  w?: number;
  h?: number;
  floor?: number;
  size?: number;
  turn?: { start: number; events: Strike[]; i: number; plan: string; duration: number };
}
