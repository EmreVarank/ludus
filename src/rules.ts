import { normalizeFeatures } from './appearance.ts';
import type { GameSave, Move } from './model';

const saveKey = 'ludus-1';
function newGame(): GameSave {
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
let s = newGame(),
  offline = false;
try {
  const data = localStorage.getItem(saveKey);
  if (data) {
    const old = JSON.parse(data);
    s = { ...newGame(), edition: 0, points: 0, created: true, ...old };
    s.features = normalizeFeatures(old.features, s.look, s.hair);
  }
} catch {
  offline = true;
}
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(s));
  } catch {
    offline = true;
  }
}
const gear: [string, number, number][][] = [
  [
    ['Acemi kılıcı', 0, 0],
    ['Bronz pala', 3, 65],
    ['Çelik gladius', 6, 155],
    ['Kartal dişi', 10, 310],
    ['Güneşin öfkesi', 15, 510],
  ],
  [
    ['Deri kayış', 0, 0],
    ['Bronz omuzluk', 2, 55],
    ['Zincir gömlek', 4, 140],
    ['Lejyon zırhı', 7, 255],
    ['Aslan zırhı', 10, 425],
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
  ['Boran', 'Dağ kıran', 96, 17, 'hhllg', 'Çekiç gibi vururum. Kalkanını hazırla.'],
  ['Darius', 'Mavi duvar', 127, 20, 'glghl', 'Sabırsızsan kaybettin bile.'],
  ['Selene', 'Yel mızrağı', 162, 23, 'llhgl', 'Kalabalığın sesini duyuyor musun?'],
  ['Umbra', 'Gece gölgesi', 197, 27, 'phglp', 'Gölgeden gelen darbeyi zırh durdurmaz.'],
  ['Aurelius', 'Altın aslan', 248, 31, 'hplgh', 'Tacımı istiyorsan önce diz çöktür beni.'],
];
const plans: Record<string, string> = {
  l: 'hızlı vurdu',
  h: 'ağır vurdu',
  g: 'savunma yaptı',
  p: 'delici darbe indirdi',
};
const levelNeed = () => 60 + 10 * (s.level - 1);
const league = () => Math.floor(s.rank / 6) + 1;
const maxHp = () => 100 + val(2) + s.stat[1] * 15 + (s.level - 1) * 5;
const power = () => 14 + val(3) + s.stat[0] * 2 + gear[0][s.gear[0]][1] + (s.meal ? 3 : 0);
const armor = () => val(1) + val(5) + s.stat[4];
const crit = () => 5 + s.stat[2] * 5 + val(4);
const price = (t: number, i: number) => Math.ceil((gear[t][i][2] * (100 - discount())) / 100);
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
    atk: atk + 14 * k,
    pattern,
    quote,
    gate: gatePay(),
    crowd: audience(),
    gold: 55 + gatePay() + 20 * i + 40 * k + (s.style ? 20 : 0),
    xp: 60 + 10 * i + 20 * k,
  };
}
function begin() {
  if (s.energy < 2 || !s.hp || s.fight) return;
  const r = rival();
  s.energy -= 2;
  s.fight = {
    hp: r.hp,
    turn: 1,
    cast: false,
    focus: 3 + Number(s.bonds[2] === 3) + support(),
    words: 'Sıra sende. Hamleni seç.',
    used: false,
  };
}
function incoming(p: string) {
  const atk = rival().atk;
  return p === 'g'
    ? 0
    : p === 'p'
      ? Math.ceil(atk * 0.8)
      : Math.max(1, Math.ceil(atk * (p === 'h' ? 1.85 : 1)) - armor());
}
// The menu only gets base values. Resolve the opponent's move after validation.
function options(plan = ''): Move[] {
  const a = power(),
    attack = plan ? incoming(plan) : 0;
  const heavy = plan === 'h',
    guard = plan === 'g';
  return [
    ['Hızlı vur', 0, guard ? Math.ceil(a * 0.22) : a, 1, attack, 0],
    ['Ağır vur', 3, Math.ceil(a * (guard ? 2.25 : 1.85)) + s.stat[3] * 4, 0, attack, 3],
    [
      'Savuştur',
      0,
      heavy ? Math.ceil(a * 1.2) + 2 * s.stat[3] : 0,
      2,
      heavy ? 0 : Math.floor(attack * 0.28),
      4,
    ],
    ['Merhem', 0, 0, 1, attack, 1],
    ...(s.stat[7] ? [['Ay Işığı', 2, 15 + 5 * s.stat[7], 0, attack, 13] as Move] : []),
  ];
}
function resolveTurn(index: number) {
  const f = s.fight,
    r = rival(),
    choice = options()[index];
  if (
    !choice ||
    (index === 4 && f.cast) ||
    f.focus < choice[1] ||
    (index === 3 && (!s.salve || s.hp >= maxHp() || f.used))
  )
    return;
  const pool = f.previous === 'g' ? r.pattern.replaceAll('g', '') : r.pattern;
  // Honour moves already committed in older mid-fight saves.
  const plan = f.plan ?? pool[Math.floor(Math.random() * pool.length)];
  const m = options(plan)[index];
  const critical = m[2] > 0 && Math.random() * 100 < crit();
  const hit = Math.min(f.hp, Math.floor(m[2] * (critical ? 1.5 : 1)));
  let healed = 0;
  if (index === 3) {
    s.salve--;
    healed = Math.min(45, maxHp() - s.hp);
    s.hp += healed;
    f.used = true;
  }
  if (index === 4) {
    f.cast = true;
    healed = Math.min(8 + 4 * s.stat[7], maxHp() - s.hp);
    s.hp += healed;
  }
  f.hp -= hit;
  f.focus = Math.min(5, f.focus + m[3] - m[1]);
  const damage = f.hp > 0 ? Math.min(s.hp, m[4]) : 0;
  s.hp -= damage;
  const msg = [
    f.hp ? r.name + ' ' + plans[plan] + '.' : '',
    critical ? 'Kritik!' : '',
    index === 2 && hit ? 'Karşı saldırı!' : '',
    healed ? '+' + healed + ' can.' : '',
    hit ? hit + ' hasar verdin.' : '',
    f.hp ? (damage ? damage + ' hasar aldın.' : plan === 'g' ? '' : 'Darbeyi engelledin.') : '',
  ]
    .filter(Boolean)
    .join(' ');
  f.words = msg;
  if (!s.hp || !f.hp) {
    const win = !f.hp,
      xp = win ? r.xp : 15,
      gold = win ? r.gold : 10,
      fame = win ? (r.i + 1) * 10 : 0;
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
    s.result = { win, xp, gold, fame, levels, boss: win && r.i === 5, r, turn: f.turn, msg };
    s.fight = null;
    s.meal = false;
    s.style = false;
  } else {
    f.turn++;
    f.previous = plan;
    if (f.next) f.plan = f.next;
    else delete f.plan;
    delete f.next;
  }
  save();
  return { hit, damage, healed, critical, plan };
}

// Older characters get the same six starting points as new ones.
gear.push(
  [
    ['Boş', 0, 0],
    ['Bronz miğfer', 10, 55],
    ['Komutan miğferi', 25, 175],
  ],
  [
    ['Boş', 0, 0],
    ['Deri bileklik', 1, 45],
    ['Yakut eldiven', 3, 165],
  ],
  [
    ['Boş', 0, 0],
    ['Lejyon çizmesi', 3, 60],
    ['Kanatlı çizme', 8, 170],
  ],
  [
    ['Boş', 0, 0],
    ['Tahta kalkan', 1, 65],
    ['Aslan kalkanı', 3, 190],
  ],
);
const categories = ['Silah', 'Gövde', 'Miğfer', 'Bilek', 'Çizme', 'Kalkan'];
const effects = ['saldırı', 'savunma', 'can', 'saldırı', 'kritik', 'savunma'];
function upgrade() {
  if (!s.edition) {
    s.points += 6;
    s.edition = 3;
  }
  while (s.stat.length < 8) s.stat.push(0);
  while (s.gear.length < 6) s.gear.push(0);
  while (s.owned.length < 6) s.owned.push([0]);
}
upgrade();
const val = (t: number) => gear[t][s.gear[t]][1];
const maxEnergy = () => 6 + s.stat[6];
const isNight = () => s.late || s.energy <= 2;
const period = () => (isNight() ? 'Gece' : s.energy <= maxEnergy() - 2 ? 'İkindi' : 'Sabah');
const publicMood = () =>
  s.love >= 20 ? 'Halkın kahramanı' : s.love >= 8 ? 'Sevilen' : s.love <= -8 ? 'Güvenilmez' : 'Yeni yüz';
const goodwill = () => (s.love >= 20 ? 10 : s.love >= 8 ? 5 : s.love <= -8 ? -8 : 0);
const discount = () => (s.bonds[1] === 3 ? 20 : 0) + s.stat[5] * 3 + goodwill();
const audience = () => Math.min(8000, 80 + s.fame * 40);
const gatePay = () => Math.floor(audience() / 200);
const support = () => (s.love >= 15 ? 1 : 0);
const seats = () => Math.ceil(((audience() - 80) * 100) / 7920);
const signed = (x: number) => (x > 0 ? '+' : '') + x;

function resetSave() {
  s = newGame();
  save();
}
export {
  s,
  audience,
  gatePay,
  signed,
  publicMood,
  goodwill,
  support,
  gear,
  categories,
  levelNeed,
  power,
  armor,
  maxHp,
  crit,
  maxEnergy,
  save,
  seats,
  isNight,
  record,
  price,
  effects,
  gain,
  period,
  rival,
  val,
  friends,
  league,
  foes,
  discount,
  offline,
  options,
  resolveTurn,
  begin,
  resetSave,
  newGame,
};
