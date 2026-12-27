import { change, firm, rivals, smith } from './ties.ts';
import { people, type PersonKey, type Touch } from './people.ts';
import { deed, feared, infamy, morning, side, standing, withheld } from './karma.ts';
import { newGame } from './save-format.ts';
import { openSave } from './save-store.ts';
import type { Hour, Move, Reward } from './model';
import { rivalOutfit } from './appearance.ts';
import { excitement, finisherCost, fullCrowd, fullPoise, helmetLoss, platesOf, shaken, tendency } from './tactics.ts';
import { bash, breath, darling, earned, eye, forgetCost, headsman, opener, reachable, sand, scent, stand, strap, wall, whirl } from './paths.ts';
import { fury, offers, purse, unarmoured } from './terms.ts';

const gear: [string, number, number][][] = [
  [
    ['Acemi kılıcı', 0, 0],
    ['Bronz pala', 3, 65],
    ['Çelik gladius', 6, 155],
    ['Kartal dişi', 10, 310],
    ['Güneşin öfkesi', 15, 510],
    ['Ay hilali', 21, 680],
    ['Buzul dişi', 28, 900],
    ['Jüpiter’in hükmü', 36, 1250],
  ],
  [
    ['Deri kayış', 0, 0],
    ['Bronz omuzluk', 2, 55],
    ['Zincir gömlek', 4, 140],
    ['Lejyon zırhı', 7, 255],
    ['Aslan zırhı', 10, 425],
    ['Senato zırhı', 13, 620],
    ['Buzul zırhı', 17, 840],
    ['Mars’ın göğsü', 21, 1150],
  ],
];

const friends = [
  {
    name: 'Livia',
    job: 'Hancı',
    bonus: 'Her sabah bir merhem verir.',
    story: [
      [
        'Bu gece bütün masalar dolu. Ellerim yetişmiyor!',
        'Tepsiyi al, masalara servis yap.',
        'Bugün senin sayende erken kapattım.',
      ],
      [
        'Genç bir dövüşçü borcunu ödeyemedi. Onu kapıdan mı çevireyim?',
        'Yarın birlikte çalışırız. Ona bir şans ver.',
        'Sabah erkenden geldi. Artık bir yardımcım var!',
      ],
      [
        'Bana bu kadar yardım ettin. Yaralarını kim sarıyor?',
        'Şu merhemi nasıl yaptığını öğretir misin?',
        'Her sabah bir kavanoz kapında olacak. Söz.',
      ],
    ],
  },
  {
    name: 'Bruno',
    job: 'Usta demirci',
    bonus: 'Silah ve zırhta %20 indirim sağlar.',
    story: [
      [
        'Babamın çekici dün akşam kayboldu.',
        'Ocağın yanındaki kömürleri karıştır.',
        'İşte burada! Sapı biraz yanmış ama hâlâ sağlam.',
      ],
      [
        'Yeni çeliğim sert ama ilk darbede çatlıyor.',
        'Birlikte talim kuklasında deneyelim.',
        'Haklısın, biraz daha esnemesi gerek.',
      ],
      [
        'Senin için bir kılıç döveceğim. Üzerine ne işleyelim?',
        'İkimizin adını. Bu zafer ikimizin.',
        'Bundan böyle hem bende hem zırhçıda indirim senin.',
      ],
    ],
  },
  {
    name: 'Titus',
    job: 'Eski şampiyon',
    bonus: 'Her dövüşe +1 odakla başlarsın.',
    story: [
      [
        'İlk yenilgimi hâlâ hatırlarım. Sebebini biliyor musun?',
        'Anlat usta, dinliyorum.',
        'Rakibin yüzüne baktım. Omuzlarını izlemeliydim.',
      ],
      [
        'Öfkeyle üstüne koşan bir deve ne yaparsın?',
        'Kalkanı kaldırır, açığını beklerim.',
        'Doğru. Ağır darbeyi savuştur ve karşılık ver.',
      ],
      [
        'Bugün eski bir dostum arenaya döndü. Benim yerime izler misin?',
        'Her hamlesini deftere geçir.',
        'Artık nefesini kontrol ediyorsun. İlk hamlede farkı hissedeceksin.',
      ],
    ],
  },
];
const foes: [string, string, number, number, string, string][] = [
  ['Niko', 'Liman faresi', 62, 12, 'lhglh', 'Küçük bir çizik bile bırakmadan döneceğim.'],
  ['Boran', 'Dağ kıran', 135, 21, 'hhllg', 'Çekiç gibi vururum. Kalkanını hazırla.'],
  ['Darius', 'Mavi duvar', 212, 31, 'glghl', 'Kılıcımı çeker çekmez kalkanımın arkasına dönerim.'],
  ['Selene', 'Yel mızrağı', 296, 48, 'llhgl', 'Hızlı bir kesik, ağır bir darbe… Sonra kalkanımı aş da görelim.'],
  ['Umbra', 'Gece gölgesi', 340, 54, 'phglp', 'Zırhını deler, gölgeye çekilirim. Kalkanım inince ağır vururum.'],
  ['Aurelius', 'Altın aslan', 388, 56, 'hplgh', 'Ağır vuruştan sonra gardımı alırım. Hızlı kesiği delici darbe izler.'],
];
// Weighted follow-ups, indexed only by the last *resolved* move. No current input or queued tell.
const followUps: Record<number, Record<string, string>> = {
  2: { g: 'llh', l: 'gggh', h: 'ggl' },
  3: { l: 'hhhlg', h: 'gggl', g: 'lllh' },
  4: { p: 'gggph', l: 'gggph', g: 'hhhp', h: 'ppplg' },
  5: { h: 'ggglp', g: 'llllh', l: 'ppppg', p: 'hhhhl' },
};
// Aurelius fights another way once he is hurt.
const hurtFollowUps: Record<string, string> = { h: 'lllhp', l: 'hhhhg', g: 'ppphl', p: 'gggph' };
const plans: Record<string, string> = {
  s: 'dengesini toplamaya çalıştı',
  l: 'hızlı vurdu',
  h: 'ağır vurdu',
  g: 'savunma yaptı',
  p: 'delici darbe indirdi',
};
const knows = (id: number) => !!s.perks?.includes(id);
const perkPoints = () => earned(s.level) - (s.perks?.length ?? 0);
function study(id: number) {
  if (s.fight || perkPoints() < 1 || !reachable(s.perks ?? [], id)) return false;
  (s.perks ??= []).push(id);
  save();
  return true;
}
/** Titus helps to start over. */
function forget() {
  if (s.fight || !s.perks?.length || s.gold < forgetCost) return false;
  s.gold -= forgetCost;
  s.perks = [];
  save();
  return true;
}
const levelNeed = () => 60 + 10 * (s.level - 1);
const league = () => Math.floor(s.rank / 6) + 1;
const maxHp = () => 100 + val(2) + s.stat[1] * 15 + (s.level - 1) * 5;
const power = () => 14 + val(3) + s.stat[0] * 2 + gear[0][s.gear[0]][1] + (s.meal ? 3 : 0);
const armor = () => val(1) + val(5) + s.stat[4];
/** Armour points soak up damage before health does. Unlike `armor`, they run out. */
const maxPlate = () => Math.round(platesOf(s.gear) * (knows(strap) ? 1.25 : 1));
const plate = () => Math.min(maxPlate(), s.fight?.plate ?? maxPlate());
const crit = () => 5 + s.stat[2] * 5 + val(4);
const tie = (key: PersonKey) => s.ties?.[key] ?? 0;
/** People remember what was done to them. */
export function touch(who?: Touch) {
  if (who) s.ties = change(s.ties ?? {}, who);
}
/** A small fee in a shop follows the owner's feelings, one coin a step. */
export const fee = (key: PersonKey, coins: number) => coins - tie(key);
export const amendsCost = 10;
/** Once a day a gift wins back somebody the player wronged. Rivals settle it in the arena. */
export const canAmend = (key: PersonKey) =>
  tie(key) < 0 && people[key].group !== 'rival' && s.amends !== s.day && s.gold >= amendsCost;
export function amend(key: PersonKey) {
  if (!Object.hasOwn(people, key) || !canAmend(key)) return false;
  s.gold -= amendsCost;
  s.amends = s.day;
  touch({ [key]: 1 });
  record(people[key].name + ' ile aranı düzelttin.');
  return true;
}
/** 1 grateful, 2 angry, 0 neither. Feelings count first, then how the last match ended. */
export const grudge = (i: number) => (tie(rivals[i]) ? (tie(rivals[i]) > 0 ? 1 : 2) : (s.fates?.[i] ?? 0));
const price = (t: number, i: number) => Math.ceil((gear[t][i][2] * (100 - discount() - 2 * tie(smith(t)))) / 100);
function record(message: string) {
  s.log.unshift(s.day + '. gün · ' + message);
  s.log.length = Math.min(40, s.log.length);
}
function gain(n: number) {
  s.xp += n;
  let levels = 0;
  while (s.xp >= levelNeed()) {
    s.xp -= levelNeed();
    s.level++;
    s.points += 2;
    s.hp += 5;
    levels++;
  }
  if (levels) record('Seviye ' + s.level + ' oldun. ' + levels * 2 + ' özellik puanı kazandın.');
  return levels;
}
function rival() {
  const i = s.rank % 6,
    [name, title, hp, atk, pattern, quote] = foes[i],
    k = league() - 1;
  return {
    i,
    name,
    title,
    hp: hp + 145 * k,
    // A rival shown off to the stands comes back angry.
    atk: Math.round((atk + 14 * k) * (grudge(i) === 2 ? 1.1 : 1)),
    pattern,
    quote,
    gate: gatePay(),
    crowd: audience(),
    gold: 55 + gatePay() + 20 * i + 40 * k + (s.style ? 20 : 0),
    xp: 60 + 10 * i + 20 * k,
  };
}
export const fightCost = 2;
function begin(term = 0) {
  if (s.energy < fightCost || !s.hp || s.fight || !offers(s.day, s.rank).includes(term)) return;
  const r = rival();
  s.energy -= fightCost;
  s.fight = {
    hp: r.hp,
    turn: 1,
    cast: false,
    focus: 3 + Number(s.bonds[2] === 3) + support(),
    words: 'Sıra sende. Hamleni seç.',
    used: false,
    // A rival who was spared starts with care, and so does one who fears the name.
    poise: [fullPoise, grudge(r.i) === 1 || feared(s.love) ? fullPoise - 1 : fullPoise],
    crowd: knows(darling) ? 2 : 0,
    plate: term === unarmoured ? 0 : maxPlate(),
    ...(term && { term }),
  };
}
const poise = () => s.fight?.poise ?? [fullPoise, fullPoise];
/** Every move the rival may make next. Depends only on completed turns. */
function pool() {
  const f = s.fight!,
    r = rival();
  if (r.i === 2 && (f.cracks ?? 0) >= 2) return 'lhl';
  const habits = r.i === 5 && f.hp * 2 <= r.hp ? hurtFollowUps : followUps[r.i];
  return habits?.[f.previous ?? ''] ?? (f.previous === 'g' ? r.pattern.replaceAll('g', '') : r.pattern);
}
/** What the player's notes say about the coming turn. They grow in fights, and faster with Titus. */
function note() {
  const f = s.fight!,
    i = s.rank % 6;
  if (f.stagger) return 'Dengesi bozuk. Bu tur vuramaz.';
  const level = Math.min(2, (s.known?.[i] ?? 0) + Number(f.turn > 4) + Number(knows(eye)));
  return tendency(pool(), f.previous, level, i === 4 && f.turn % 3 === 0);
}
function learn(i: number, amount: number) {
  s.known ??= Array(6).fill(0);
  s.known[i] = Math.min(2, s.known[i] + amount);
}
/** Once a fight the roaring stands lift the player. With full focus they fill the purse, so nothing is wasted. */
function cheer() {
  const f = s.fight!;
  if (f.boon || f.crowd !== fullCrowd) return;
  const gain = Math.min(2, 5 - f.focus);
  f.boon = gain ? 'focus' : 'gold';
  f.focus += gain;
  return gain ? '+' + gain + ' odak' : 'Kazanırsan +%25 altın';
}
/** Decide what happens to the beaten rival. Returns false when there is nothing to decide. */
export const mercy = 5,
  applause = 5;
/** Every deed goes through here, so a new name is always written down. */
function sway(v: number) {
  const before = side(s.love);
  s.love += v;
  if (side(s.love) !== before) record('Halk artık sana “' + publicMood() + '” diyor.');
}
/** What waits at the door in the morning. */
export function dawn() {
  const gift = morning(s.love);
  s.gold += gift.gold;
  s.salve += gift.salve + Number(s.bonds[0] === 3);
  return [
    s.bonds[0] === 3 ? 'Livia’dan +1 merhem' : '',
    gift.salve ? 'Kapında +1 merhem' : '',
    gift.gold ? '+' + gift.gold + ' altın haraç' : '',
  ].filter(Boolean);
}
function judge(i: number) {
  const r = s.result;
  if (r?.fate !== 'ask') return false;
  const foe = (s.rank - 1) % 6;
  r.fate = i ? 'show' : 'spare';
  const agreed = r.fate === r.wish;
  // Respect is always good and scorn always evil. The stands reward whoever plays to them.
  sway(i ? -mercy : mercy);
  if (agreed) {
    s.fame += applause;
    r.fame += applause;
  }
  if (i) {
    s.gold += 10;
    r.gold += 10;
  }
  s.fates ??= Array(6).fill(0);
  s.fates[foe] = i ? 2 : 1;
  touch({ [rivals[foe]]: i ? -1 : 1 });
  record(r.r.name + (i ? ' tribüne gösterildi.' : ' elinden tutulup kaldırıldı.'));
  save();
  return true;
}
function incoming(p: string) {
  const { i, atk: strength } = rival(),
    f = s.fight;
  let atk = strength * fury(f?.term ?? 0, f?.turn ?? 1, true);
  if (i === 1 && p === 'h') atk *= 1 - 0.1 * (f?.tired ?? 0);
  if (i === 3 && p === 'l' && f && poise()[1] === fullPoise) atk *= 1.2;
  return p === 'g' || p === 's'
    ? 0
    : p === 'p'
      ? Math.ceil(atk * 0.8)
      : Math.max(1, Math.ceil(atk * (p === 'h' ? 1.85 : 1)) - (f?.term === unarmoured ? 0 : armor()));
}
// The menu only gets base values. Resolve the opponent's move after validation.
// Unknown moves leave a hole, so an index always means the same move.
function options(plan = ''): (Move | undefined)[] {
  const f = s.fight,
    weapon = s.gear[0],
    open = !!f?.stagger,
    // The curved blade flows from one quick cut into the next.
    flow = (f?.last === 0 ? ({ 1: 1.2, 5: 1.3 }[weapon] ?? 1) : 1) * (knows(opener) && f?.turn === 1 ? 1.5 : 1);
  const a = power() * fury(f?.term ?? 0, 1, false),
    attack = plan ? incoming(plan) : 0;
  const heavy = plan === 'h',
    guard = plan === 'g',
    fast = plan === 'l' || plan === 'p';
  const heavyHit = Math.ceil(a * (open ? (knows(headsman) ? 3.25 : 2.6) : guard ? 2.25 : fast ? 0.6 : 1.85)) + s.stat[3] * 4;
  const list: (Move | undefined)[] = [
    ['Hızlı vur', 0, Math.ceil(guard ? a * 0.22 : a * flow), 1, fast ? Math.ceil(attack * 0.22) : attack, 0],
    [open ? 'Bitirici' : 'Ağır vur', open ? finisherCost : 3, heavyHit, 0, attack, 3],
    [
      'Savuştur',
      0,
      heavy ? Math.ceil(a * 1.2 * ({ 2: 1.35, 6: 1.5 }[weapon] ?? 1)) + 2 * s.stat[3] : 0,
      2,
      heavy ? 0 : knows(wall) ? Math.ceil(attack * 0.7) : attack,
      4,
    ],
    ['Merhem', 0, 0, 1, attack, 1],
    s.stat[7] ? ['Ay Işığı', 2, 15 + 5 * s.stat[7], 0, attack, 13] : undefined,
    knows(bash) ? ['Kalkan darbesi', 2, Math.ceil(a * 0.6), 0, Math.ceil(attack / 2), 4] : undefined,
    knows(whirl) ? ['Kasırga', 3, Math.ceil(a * 1.4), 0, attack, 0] : undefined,
    knows(sand) ? ['Kum savur', 0, 0, 0, Math.ceil(attack * 0.4), 14] : undefined,
  ];
  while (!list.at(-1)) list.pop();
  return list;
}
function resolveTurn(index: number, random = Math.random) {
  const f = s.fight,
    r = rival(),
    choice = options()[index];
  if (
    !choice ||
    (index === 4 && f.cast) ||
    (index === 5 && !s.gear[5]) ||
    (index === 7 && f.sand) ||
    f.focus < choice[1] ||
    (index === 3 && (!s.salve || s.hp >= maxHp() || f.used))
  )
    return;
  const moves = pool();
  // Honour moves already committed in older mid-fight saves.
  const plan = f.stagger ? 's' : (f.plan ?? moves[Math.floor(random() * moves.length)]);
  const m = options(plan)[index];
  const critical = m[2] > 0 && random() * 100 < crit() + (knows(scent) && f.hp * 10 <= r.hp * 3 ? 20 : 0);
  const hit = Math.min(f.hp, Math.floor(m[2] * (critical ? 1.5 : 1)));
  let healed = 0;
  // Balance, fatigue and the crowd move on completed exchanges only.
  const [own, other] = poise(),
    { foe, hero } = shaken(index, plan, s.gear[0], critical);
  let broke: number | undefined;
  let left = Math.max(0, other - foe),
    kept = Math.max(0, own - hero);
  if (plan === 'g' && !foe) left = Math.min(fullPoise, left + 1);
  const finisher = plan === 's' && index === 1;
  if (plan === 's') left = fullPoise;
  else if (!left) broke = 1;
  if (!kept) broke ??= 0;
  f.stagger = broke === 1;
  if (r.i === 1 && plan !== 's') f.tired = plan === 'g' ? 0 : Math.min(3, (f.tired ?? 0) + Number(plan === 'h'));
  const cracked = r.i === 2 && index === 1 && plan === 'g' && (f.cracks ?? 0) < 2;
  if (cracked) f.cracks = (f.cracks ?? 0) + 1;
  f.crowd = excitement(f.crowd ?? 0, index, f.last, foe > 0 || finisher);
  if (index !== 3) f.last = index;
  if (index === 3) {
    s.salve--;
    healed = Math.min(45, maxHp() - s.hp);
    s.hp += healed;
    f.used = true;
  }
  if (index === 7) f.sand = true;
  if (index === 4) {
    f.cast = true;
    healed = Math.min(8 + 4 * s.stat[7], maxHp() - s.hp);
    s.hp += healed;
  }
  f.hp -= hit;
  f.focus = Math.min(5, f.focus + m[3] - m[1]);
  let damage = f.hp > 0 ? Math.min(s.hp + plate(), m[4]) : 0;
  const stood = knows(stand) && !f.stood && damage === s.hp + plate();
  if (stood) {
    f.stood = true;
    damage--;
  }
  const soaked = Math.min(plate(), damage);
  f.plate = plate() - soaked;
  s.hp -= damage - soaked;
  // Losing the balance costs breath, not a turn.
  if (!kept) {
    kept = fullPoise;
    if (!knows(breath)) f.focus = Math.max(0, f.focus - 2);
  }
  f.poise = [kept, left];
  f.bare ??= [false, false];
  const worn = [s.gear[2], rivalOutfit(r.i).gear?.[2]];
  const bared = [s.hp <= maxHp() * helmetLoss && damage > soaked, f.hp <= r.hp * helmetLoss && hit].flatMap((blow, side) =>
    blow && worn[side] && !f.bare![side] ? [side] : [],
  );
  for (const side of bared) f.bare[side] = true;
  const msg = [
    f.hp ? r.name + ' ' + plans[plan] + '.' : '',
    critical ? 'Kritik!' : '',
    finisher ? 'Bitirici!' : index === 2 && hit ? 'Karşı saldırı!' : '',
    healed ? '+' + healed + ' can.' : '',
    hit ? hit + ' hasar verdin.' : '',
    f.hp ? (damage ? damage + ' hasar aldın' + (soaked ? ' (' + soaked + ' zırhtan).' : '.') : plan === 'g' || plan === 's' ? '' : 'Darbeyi engelledin.') : '',
    f.hp && cracked && f.cracks === 2 ? 'Kalkanı kırıldı!' : '',
    f.hp && s.hp && f.stagger ? 'Rakibin dengesi bozuldu!' : '',
    f.hp && s.hp && kept === fullPoise && own - hero <= 0 ? (knows(breath) ? 'Sendeledin ama soluğun yerinde.' : 'Dengen bozuldu, 2 odak kaybettin.') : '',
    stood ? 'Son siper! Ayakta kaldın.' : '',
  ]
    .filter(Boolean)
    .join(' ');
  f.words = msg;
  if (!s.hp || !f.hp) {
    const win = !f.hp,
      xp = win ? r.xp : 15,
      term = f.term ?? 0,
      paid = purse(term, r.gold * (f.boon === 'gold' ? 1.25 : 1), (r.i + 1) * 10, f.crowd),
      gold = win ? paid.gold : 10,
      fame = win ? paid.fame : 0;
    s.gold += gold;
    s.fame += fame;
    if (win) s.rank++;
    else {
      s.loss++;
      s.hp = 1;
    }
    const levels = gain(xp);
    record(
      win
        ? r.name + ' yenildi. +' + gold + ' altın, +' + fame + ' şöhret.'
        : r.name + ' karşısında yenildin.',
    );
    learn(r.i, 1);
    s.result = { win, xp, gold, fame, levels, boss: win && r.i === 5, r, turn: f.turn, msg };
    if (term) Object.assign(s.result, { term, ...(win && paid.dull && { dull: true }) });
    // A good fight earns the beaten one a second chance.
    if (win) Object.assign(s.result, { fate: 'ask', wish: f.crowd >= 3 ? 'spare' : 'show' });
    s.fight = null;
    s.meal = false;
    s.style = false;
  } else {
    f.turn++;
    if (plan !== 's') f.previous = plan;
    if (plan !== 's') {
      if (f.next) f.plan = f.next;
      else delete f.plan;
      delete f.next;
    }
  }
  const roar = s.fight ? cheer() : undefined;
  if (roar) s.fight.words += ' Tribün coştu! ' + roar + '.';
  save();
  return { cheer: roar, hit, damage, soaked, healed, critical, plan, broke, finisher, bared, stood };
}

gear.push(
  [
    ['Boş', 0, 0],
    ['Bronz miğfer', 10, 55],
    ['Komutan miğferi', 25, 175],
    ['Zeytin dalı miğferi', 42, 300],
    ['Güneş miğferi', 62, 480],
    ['Kartal miğferi', 86, 600],
    ['Buzul tacı', 114, 760],
    ['Olimpos tacı', 145, 980],
  ],
  [
    ['Boş', 0, 0],
    ['Deri bileklik', 1, 45],
    ['Yakut eldiven', 3, 165],
    ['Gümüş pençe', 5, 280],
    ['Altın kolluk', 7, 450],
    ['Sedef kolluk', 10, 570],
    ['Buzul kolluk', 13, 720],
    ['Herkül’ün kavrayışı', 16, 940],
  ],
  [
    ['Boş', 0, 0],
    ['Lejyon çizmesi', 3, 60],
    ['Kanatlı çizme', 8, 170],
    ['Ulak çizmesi', 11, 290],
    ['Zafer çizmesi', 14, 460],
    ['Bulut çizmesi', 17, 580],
    ['Buzul çizmesi', 20, 740],
    ['Merkür’ün adımı', 24, 960],
  ],
  [
    ['Boş', 0, 0],
    ['Tahta kalkan', 1, 65],
    ['Aslan kalkanı', 3, 190],
    ['Lejyon kalkanı', 5, 310],
    ['Güneş kalkanı', 7, 490],
    ['Senato kalkanı', 9, 610],
    ['Buzul kalkanı', 12, 780],
    ['Aegis', 15, 1000],
  ],
);
/** Bronze to gold is always on the shelf. Each finer metal waits for the next league. */
export const leagueOf = (level: number) => Math.max(1, level - 3);
/** The smiths keep their finest work from somebody they distrust. */
export const keptFrom = (slot: number) => {
  const own = tie(smith(slot));
  return own >= firm ? Infinity : Math.min(withheld(s.love), own <= -firm ? 7 : Infinity);
};
export const refused = (level: number, slot: number) => level >= keptFrom(slot);
export const onSale = (level: number, slot: number) => league() >= leagueOf(level) && !refused(level, slot);
const categories = ['Silah', 'Gövde', 'Miğfer', 'Bilek', 'Çizme', 'Kalkan'];
const effects = ['saldırı', 'savunma', 'can', 'saldırı', 'kritik', 'savunma'];
export const saves = openSave(gear.map((slot) => slot.length));
let s = saves.initial;
let notifyFailure: (() => void) | undefined;
export function onSaveFailure(handler: () => void) {
  notifyFailure = handler;
}
function save() {
  const previous = saves.issue;
  const written = saves.save(s);
  if (!written && previous !== saves.issue) queueMicrotask(() => notifyFailure?.());
  return written;
}
const val = (t: number) => gear[t][s.gear[t]][1];
const maxEnergy = () => 6 + s.stat[6];
const plungeCost = 20;
const plunged = () => s.plunge?.day === s.day;
/** The hour follows spent energy. Energy bought at the bath must not turn the clock back. */
const daylight = () => s.energy - (plunged() ? s.plunge!.energy : 0);
const isNight = () => s.late || daylight() <= 2;
const period = () => (isNight() ? 'Gece' : daylight() <= maxEnergy() - 2 ? 'İkindi' : 'Sabah');
const canPlunge = () => !plunged() && s.gold >= plungeCost && s.energy < maxEnergy();
/** Once a day the cold pool gives back up to 3 energy. */
function plunge() {
  if (!canPlunge()) return 0;
  const energy = Math.min(3, maxEnergy() - s.energy);
  s.gold -= plungeCost;
  s.energy += energy;
  s.plunge = { day: s.day, energy };
  return energy;
}
/** A fight keeps the hour in which it began, although its energy is spent at the start. */
const fightHour = (): Hour => {
  const before = daylight() + (s.fight || s.result ? fightCost : 0);
  return s.late || before <= 2 ? 'night' : before <= maxEnergy() - 2 ? 'evening' : 'day';
};
const publicMood = () => standing(s.love).name;
const goodwill = () => standing(s.love).deal;
const discount = () => (s.bonds[1] === 3 ? 20 : 0) + s.stat[5] * 3 + goodwill();
const audience = () => Math.min(8000, 80 + s.fame * 40);
const gatePay = () => Math.floor((audience() / 200) * infamy(s.love));
const support = () => Number(side(s.love) >= 2);
const seats = () => Math.ceil(((audience() - 80) * 100) / 7920);
const signed = (x: number) => (x > 0 ? '+' : '') + x;
const namesOf: Record<string, string> = {
  fame: 'şöhret',
  gold: 'altın',
  energy: 'enerji',
  salve: 'merhem',
  xp: 'TP',
};
const payoff = (r: Reward) =>
  Object.entries(r)
    .map(([k, v]) => (k === 'love' ? deed(v) : signed(v) + ' ' + namesOf[k]))
    .join(' · ');
/** What a choice takes at once. Gains and moral consequences stay hidden until it is made. */
const cost = (r: Reward) =>
  payoff(Object.fromEntries(Object.entries(r).filter(([k, v]) => v < 0 && ['gold', 'salve', 'energy'].includes(k))));
const possible = (r: Reward) =>
  Object.entries(r).every(([k, v]) => v >= 0 || k === 'love' || s[k as keyof Reward] + v >= 0);
/** Adds a choice's effect to the save. Returns true when it brings a new level. */
function applyReward(r: Reward) {
  let leveled = false;
  for (const [k, v] of Object.entries(r)) {
    if (k === 'xp') leveled = gain(v) > 0;
    else if (k === 'love') sway(v);
    else s[k as keyof Reward] += v;
  }
  return leveled;
}
/** What a regular spectator knows about the next rival. It never reads the current plan. */
function habit() {
  const i = s.rank % 6;
  const past: Record<string, string> = { l: 'Hızlı vurduktan', h: 'Ağır vurduktan', g: 'Gard aldıktan', p: 'Delici darbeden' };
  const next: Record<string, string> = { l: 'hızlı vurur', h: 'ağır vurur', g: 'gard alır', p: 'delici darbeye geçer' };
  if (!followUps[i])
    return i
      ? 'Ağır vurmayı sever, savuşturmaya hazır ol. Gard aldıktan sonra mutlaka saldırır.'
      : 'Hızlı ve ağır darbeyi karıştırır. Gard aldıktan sonra mutlaka saldırır.';
  return Object.entries(followUps[i])
    .map(([last, pool]) => {
      const count = (m: string) => pool.split(m).length;
      const usual = [...pool].reduce((a, b) => (count(b) > count(a) ? b : a));
      return past[last] + ' sonra çoğu kez ' + next[usual] + '.';
    })
    .slice(0, 2)
    .join(' ');
}

function resetSave() {
  s = newGame();
  save();
}
export {
  s,
  tie,
  audience,
  gatePay,
  signed,
  payoff,
  cost,
  possible,
  applyReward,
  habit,
  note,
  knows,
  perkPoints,
  study,
  forget,
  learn,
  poise,
  judge,
  publicMood,
  goodwill,
  support,
  gear,
  categories,
  levelNeed,
  power,
  armor,
  plate,
  maxPlate,
  maxHp,
  crit,
  maxEnergy,
  plunge,
  plunged,
  canPlunge,
  plungeCost,
  save,
  seats,
  isNight,
  record,
  price,
  effects,
  gain,
  period,
  fightHour,
  rival,
  val,
  friends,
  league,
  foes,
  discount,
  options,
  resolveTurn,
  begin,
  resetSave,
  newGame,
};
