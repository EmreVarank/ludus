import { people } from './people.ts';
import { limit } from './ties.ts';
import { terms } from './terms.ts';
import { sound } from './paths.ts';
import { featureOptions, normalizeFeatures } from './appearance.ts';
import type { Features, GameSave } from './model';

export function newGame(): GameSave {
  return {
    created: false,
    features: normalizeFeatures(),
    origin: null,
    look: 0,
    jobs: [0, 0, 0, 0],
    shift: null,
    name: 'Cassius',
    day: 1,
    hp: 100,
    energy: 6,
    gold: 120,
    fame: 0,
    rank: 0,
    loss: 0,
    level: 1,
    xp: 0,
    points: 6,
    edition: 3,
    late: false,
    love: 0,
    stat: [0, 0, 0, 0, 0, 0, 0, 0],
    hair: 0,
    owned: [[0], [0], [0], [0], [0], [0]],
    gear: [0, 0, 0, 0, 0, 0],
    bonds: [0, 0, 0],
    chats: [0, 0, 0],
    favor: [0, 0, 0],
    salve: 1,
    meal: false,
    style: false,
    log: ['Kente geldin. İlk rakibin arenada seni bekliyor.'],
    fight: null,
    result: null,
    calm: false,
  };
}

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Geçersiz kayıt alanı: ' + field);
}
function object(value: unknown, key: string): asserts value is Record<string, unknown> {
  check(value !== null && typeof value === 'object' && !Array.isArray(value), key);
}
function integer(n: unknown, key: string, min = 0, max = Number.MAX_SAFE_INTEGER): asserts n is number {
  check(typeof n === 'number' && Number.isSafeInteger(n) && n >= min && n <= max, key);
}
function plain(value: unknown, field: string) {
  // These fields also appear inside the game's HTML templates.
  check(typeof value === 'string' && value.length <= 2048 && !value.includes('<'), field);
}
function list(value: unknown, length: number, field: string): asserts value is unknown[] {
  check(Array.isArray(value) && value.length === length, field);
}

function validateShift(j: GameSave['shift']) {
  if (j === null) return;
  object(j, 'shift');
  integer(j.type, 'shift.type', 0, 3);
  integer(j.round, 'shift.round', 0, j.type === 0 || j.type === 3 ? 4 : 2);
  integer(j.score, 'shift.score', 0, j.round);
  integer(j.errors, 'shift.errors');
  integer(j.total, 'shift.total');
  plain(j.feedback, 'shift.feedback');
  list(j.orders, 3, 'shift.orders');
  j.orders.forEach((order, i) => {
    list(order, i + 2, 'shift.orders');
    order.forEach((n) => integer(n, 'shift.orders', 0, 3));
  });
  list(j.sizes, 3, 'shift.sizes');
  for (const row of j.sizes) {
    list(row, 3, 'shift.sizes');
    row.forEach((n) => integer(n, 'shift.sizes', 1));
    check(row[0] <= row[2] && row[1] <= row[2], 'shift.sizes');
  }
  if (j.plate !== undefined || j.type === 1) {
    const plate = j.plate === undefined ? [] : j.plate;
    check(j.type === 1 && j.total < j.orders[j.round].length, 'shift.total');
    list(plate, j.total, 'shift.plate');
    const remaining = j.orders[j.round].slice();
    for (const item of plate) {
      const i = remaining.indexOf(item);
      check(i >= 0, 'shift.plate');
      remaining.splice(i, 1);
    }
  }
  if (j.type === 2) check(j.total < j.sizes[j.round][2], 'shift.total');
}
function validateProgress(g: GameSave) {
  const { fight: f, result: r, follow, news, tavern } = g;
  if (f !== null) {
    object(f, 'fight');
    check(r === null, 'result');
    integer(f.turn, 'fight.turn', 1);
    integer(f.hp, 'fight.hp', 1);
    integer(f.focus, 'fight.focus', 0, 5);
    plain(f.words, 'fight.words');
    check(typeof f.used === 'boolean' && typeof f.cast === 'boolean', 'fight');
    if (f.poise !== undefined) {
      list(f.poise, 2, 'fight.poise');
      integer(f.poise[0], 'fight.poise', 1, 3);
      integer(f.poise[1], 'fight.poise', 0, 3);
    }
    // A rival is off balance exactly when nothing is left.
    check((f.poise?.[1] === 0) === !!f.stagger, 'fight.stagger');
    if (f.bare !== undefined) {
      list(f.bare, 2, 'fight.bare');
      check(f.bare.every((b) => typeof b === 'boolean'), 'fight.bare');
    }
    if (f.stagger !== undefined) check(typeof f.stagger === 'boolean', 'fight.stagger');
    if (f.crowd !== undefined) integer(f.crowd, 'fight.crowd', 0, 5);
    if (f.plate !== undefined) integer(f.plate, 'fight.plate');
    if (f.last !== undefined) integer(f.last, 'fight.last', 0, 7);
    for (const flag of [f.sand, f.stood]) check(flag === undefined || typeof flag === 'boolean', 'fight.flag');
    if (f.tired !== undefined) integer(f.tired, 'fight.tired', 0, 3);
    if (f.term !== undefined) integer(f.term, 'fight.term', 0, terms.length - 1);
    if (f.cracks !== undefined) integer(f.cracks, 'fight.cracks', 0, 2);
    check(f.boon === undefined || f.boon === 'focus' || f.boon === 'gold', 'fight.boon');
    for (const plan of [f.plan, f.next, f.previous]) {
      check(plan === undefined || ['l', 'g', 'h', 'p'].includes(plan), 'fight.plan');
    }
  }
  if (r !== null) {
    object(r, 'result');
    object(r.r, 'result.r');
    plain(r.r.name, 'result.r.name');
    plain(r.msg, 'result.msg');
    check(typeof r.win === 'boolean' && typeof r.boss === 'boolean', 'result');
    integer(r.turn, 'result.turn', 1);
    for (const n of [r.gold, r.xp, r.fame, r.levels]) integer(n, 'result');
    if (r.term !== undefined) integer(r.term, 'result.term', 0, terms.length - 1);
    check(r.dull === undefined || typeof r.dull === 'boolean', 'result.dull');
    check(r.fate === undefined || ['ask', 'spare', 'show'].includes(r.fate), 'result.fate');
    check(r.wish === undefined || ['spare', 'show'].includes(r.wish), 'result.wish');
    // The rival of the last win is read from the rank.
    if (r.fate !== undefined) check(r.win && g.rank > 0 && r.wish !== undefined, 'result.fate');
  }
  if (follow !== undefined && follow !== null) {
    object(follow, 'follow');
    integer(follow.day, 'follow.day', 1);
    check([1, 2, 5, 9, 17, 18, 23, 24, 26, 27].includes(follow.id), 'follow.id');
  }
  if (news !== undefined) {
    object(news, 'news');
    plain(news.outcome, 'news.outcome');
    plain(news.change, 'news.change');
    if (news.felt !== undefined) plain(news.felt, 'news.felt');
    check(typeof news.leveled === 'boolean', 'news.leveled');
  }
  if (tavern !== undefined) {
    object(tavern, 'tavern');
    const { picks, days } = tavern;
    check(Array.isArray(picks) && Array.isArray(days) && picks.length <= 64, 'tavern');
    list(days, picks.length, 'tavern.days');
    picks.forEach((made, i) => {
      check(Array.isArray(made) && made.length <= 2, 'tavern.picks');
      made.forEach((n) => integer(n, 'tavern.picks', 0, 1));
      integer(days[i], 'tavern.days', made.length ? 1 : 0, made.length ? g.day : 0);
    });
  }
  if (g.ties !== undefined) {
    object(g.ties, 'ties');
    for (const [key, n] of Object.entries(g.ties)) {
      check(Object.hasOwn(people, key), 'ties');
      integer(n, 'ties', -limit, limit);
    }
  }
  if (g.amends !== undefined) integer(g.amends, 'amends', 1, g.day);
  for (const key of ['known', 'fates'] as const) {
    const values = g[key];
    if (values === undefined) continue;
    list(values, 6, key);
    values.forEach((n) => integer(n, key, 0, 2));
  }
  validateShift(g.shift);
}

// Migrate known older layouts only. Do not turn a random JSON object into a new save.
function migrate(raw: Record<string, unknown>): GameSave {
  const defaults = newGame();
  const version = raw.edition === undefined ? 0 : raw.edition;
  integer(version, 'edition', 0, defaults.edition);
  for (const key of ['name', 'day', 'stat', 'gear']) check(Object.hasOwn(raw, key), key);
  const legacy = version < defaults.edition;
  if (!legacy)
    for (const key of Object.keys(defaults)) {
      // Early edition 3 predates the appearance editor.
      if (key !== 'features') check(Object.hasOwn(raw, key), key);
    }
  const g = { ...defaults, created: true, points: 0, ...raw, edition: defaults.edition } as GameSave;
  if (legacy) {
    if (version === 0) {
      integer(g.points, 'points');
      g.points += 6;
    }
    for (const key of ['stat', 'gear', 'owned', 'jobs', 'bonds', 'chats', 'favor'] as const) {
      const values = g[key];
      check(Array.isArray(values) && values.length > 0, key);
      (values as unknown[]).push(...defaults[key].slice(values.length));
    }
    if (raw.owned === undefined) g.owned = g.gear.map((i) => (i ? [0, i] : [0]));
  }
  integer(g.look, 'look', 0, 3);
  integer(g.hair, 'hair', 0, 3);
  if (raw.features !== undefined) {
    object(raw.features, 'features');
    for (const key of Object.keys(featureOptions) as (keyof Features)[])
      integer(raw.features[key], 'features.' + key, 0, featureOptions[key].length - 1);
  }
  g.features = normalizeFeatures(raw.features as Features, g.look, g.hair);
  return g;
}

export function decodeSave(text: string, slots: readonly number[]): GameSave {
  const raw: unknown = JSON.parse(text);
  object(raw, 'kayıt');
  const g = migrate(raw);
  check(typeof g.name === 'string' && /^[\p{L} ]{1,14}$/u.test(g.name) && g.name.trim(), 'name');
  if (g.origin !== null) integer(g.origin, 'origin', 0, 2);
  for (const key of ['created', 'late', 'meal', 'style', 'calm'] as const)
    check(typeof g[key] === 'boolean', key);
  if (g.cut !== undefined) check(typeof g.cut === 'boolean', 'cut');
  for (const key of ['day', 'level', 'hp'] as const) integer(g[key], key, 1);
  for (const key of ['energy', 'gold', 'fame', 'rank', 'loss', 'points', 'salve'] as const)
    integer(g[key], key);
  integer(g.love, 'love', Number.MIN_SAFE_INTEGER);
  integer(g.xp, 'xp', 0, 59 + 10 * (g.level - 1));
  if (g.met !== undefined) integer(g.met, 'met');
  if (g.storyCount !== undefined) integer(g.storyCount, 'storyCount');
  if (g.plunge !== undefined) {
    check(!!g.plunge && typeof g.plunge === 'object', 'plunge');
    integer(g.plunge.day, 'plunge', 1, g.day);
    integer(g.plunge.energy, 'plunge', 1, 3);
  }
  if (g.perks !== undefined) check(Array.isArray(g.perks) && sound(g.perks, g.level), 'perks');
  list(g.stat, 8, 'stat');
  list(g.jobs, 4, 'jobs');
  list(g.bonds, 3, 'bonds');
  list(g.chats, 3, 'chats');
  list(g.favor, 3, 'favor');
  g.stat.forEach((n) => integer(n, 'stat'));
  g.jobs.forEach((n) => integer(n, 'jobs'));
  g.bonds.forEach((n) => integer(n, 'bonds', 0, 3));
  g.chats.forEach((n) => integer(n, 'chats', 0, g.day));
  g.favor.forEach((n) => integer(n, 'favor', 0, 1));
  list(g.gear, slots.length, 'gear');
  list(g.owned, slots.length, 'owned');
  slots.forEach((count, i) => {
    const items = g.owned[i];
    integer(g.gear[i], 'gear', 0, count - 1);
    check(
      Array.isArray(items) && items.length <= count && items.includes(0) && items.includes(g.gear[i]),
      'owned',
    );
    items.forEach((n) => integer(n, 'owned', 0, count - 1));
  });
  check(Array.isArray(g.log) && g.log.length <= 40, 'log');
  g.log.forEach((entry) => plain(entry, 'log'));
  validateProgress(g);
  return g;
}
