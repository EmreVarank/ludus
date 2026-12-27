import { fee, s, save, gain, record, learn } from './rules';
import { icon, coins, btn, active, $, panel, energy, openPanel } from './game';
import { rand, item } from './identity';

const guild: [string, string, string, number][] = [
  ['Demirci', 'Kılıcı döv', 'Gösterge altın bölgedeyken çekici indir. Beş vuruş hakkın var.', 3],
  ['Hancı', 'Masaları hazırla', 'Üç masanın siparişlerini hazırla. Tezgâhtan istenen yiyeceklere dokun.', 5],
  ['Şifacı', 'Merhem hazırla', 'İki farklı ölçekle hedef miktarı tuttur. Üç karışımı tamamla.', 1],
  [
    'Okçuluk',
    'Hedef talimi',
    'Hedefe dokun veya merkezden ateş et. Beş okun var. Tam isabet daha çok tecrübe kazandırır.',
    2,
  ],
];
const tradeRank = (i: number) => Math.min(3, Math.floor(s.jobs[i] / 3));
const grade = (i: number) => ['Çırak', 'Kalfa', 'Usta', 'Üstat'][tradeRank(i)];
const shiftGold = (i: number) => 15 + tradeRank(i) * 6 + 2 * s.stat[5];
function offer(i: number) {
  const [title, action, , pic] = guild[i],
    activeJob = !!s.shift;
  const left = tradeRank(i) === 3 ? 'En yüksek rütbe' : 3 - (s.jobs[i] % 3) + ' vardiya sonra terfi';
  return (
    '<button class="offer scene v' +
    i +
    '" data-do="desk:' +
    i +
    '"><div>' +
    icon(pic) +
    '<span><strong>' +
    title +
    '</strong><small>' +
    (i < 3 ? grade(i) + ' · ' + left : action) +
    '</small></span><b>' +
    (activeJob && s.shift.type === i
      ? 'Devam et'
      : i === 3
        ? '15–45 TP'
        : coins(shiftGold(i)) + '–' + (shiftGold(i) + 15)) +
    '</b></div></button>'
  );
}
function makeShift(type: number) {
  if (s.shift || s.energy < 2 || (type === 3 && s.gold < fee('titus', 12))) return;
  s.energy -= 2;
  if (type === 3) s.gold -= fee('titus', 12);
  s.shift = {
    type,
    round: 0,
    score: 0,
    errors: 0,
    total: 0,
    feedback: '',
    orders: Array.from({ length: 3 }, (_, i) => Array.from({ length: 2 + i }, () => rand(4))),
    sizes: [
      [2, 3, 7],
      [3, 5, 11],
      [4, 7, 15],
      [3, 4, 10],
      [2, 5, 9],
      [3, 7, 13],
    ]
      .sort(() => 0.5 - Math.random())
      .slice(0, 3),
  };
  save();
}
function shiftArt(j: NonNullable<typeof s.shift>) {
  let i = j.type,
    r = j.round;
  const dots = (n: number) =>
    '<div class="pips">' +
    Array.from({ length: n }, (_, k) => '<i class="' + (k < r ? 'on' : '') + '"></i>').join('') +
    '</div>';
  let html = '<div class="scene workshop v' + i + '">';
  if (i === 0)
    html +=
      '<div class="ironbar"><div></div><b id="needle"></b></div><div class="craftmark">' +
      dots(5) +
      'İsabet ' +
      j.score +
      '/5</div></div>' +
      btn(icon(3) + ' Çekici indir', 'strike', false, 'primary');
  if (i === 1) {
    const order = j.orders[r];
    html +=
      '<div class="ticket"><b>Masa ' +
      (r + 1) +
      '</b>' +
      order.map((n) => item(11 + n)).join('') +
      '</div><div class="plates">' +
      order.map((_, k) => (k < j.total ? item(j.plate[k] + 11) : '<i></i>')).join('') +
      '</div></div>' +
      '<div class="ingredients">' +
      ['Tavuk', 'Ekmek', 'Üzüm', 'Şıra']
        .map(
          (name, k) => '<button class="tile" data-do="serve:' + k + '">' + item(k + 11) + name + '</button>',
        )
        .join('') +
      '</div>';
  }
  if (i === 2) {
    const [a, b, goal] = j.sizes[r];
    html +=
      '<div class="craftmark">' +
      dots(3) +
      'Tarif ' +
      (r + 1) +
      '</div><div class="vial"><div style="height:' +
      Math.floor((100 * j.total) / goal) +
      '%"></div><b>' +
      j.total +
      ' / ' +
      goal +
      '</b></div></div><footer class="scoops">' +
      [a, b].map((n) => btn(icon(1) + ' +' + n + ' ölçek', 'pour:' + n)).join('') +
      btn('Boşalt', 'empty', !j.total, 'quiet') +
      '</footer>';
  }
  if (i === 3) {
    html +=
      '<button class="range" data-do="miss" aria-label="Atış alanı"></button><div class="aim"></div><button aria-label="Hedef" id="target" data-do="shoot">' +
      icon(2) +
      '</button><div class="craftmark">' +
      dots(5) +
      'İsabet ' +
      j.score +
      '/5</div></div>' +
      btn('Merkezden ateş et', 'aim', false, 'primary');
  }
  return (
    html +
    '<div aria-live="polite" class="reply">' +
    (j.feedback || '') +
    '</div><small>' +
    guild[i][2] +
    '</small>'
  );
}
let shiftFrame = 0,
  cursorX = 0;
function playShift() {
  cancelAnimationFrame(shiftFrame);
  const j = s.shift;
  if (!j || active !== 'desk') return;
  let obj = $(j.type === 0 ? 'needle' : 'target');
  if (!obj) return;
  function tick(t: number) {
    if (!obj.isConnected || !panel.open) return;
    let t0 = t / (j.type === 0 ? 520 : 685);
    cursorX = s.calm ? 50 : 50 + 42 * Math.sin(t0 + j.round * 1.23);
    obj.style.left = cursorX + '%';
    if (j.type === 3) obj.style.top = (s.calm ? 50 : 52 + 15 * Math.cos(t0 * 1.77)) + '%';
    if (!s.calm) shiftFrame = requestAnimationFrame(tick);
  }
  tick(performance.now());
}
let desk = 0,
  pay: { t: number; gold: number; xp: number; level: number; up: boolean; detail: string } | null = null;
function displayDesk() {
  let t = s.shift ? s.shift.type : desk;
  const [, action, desc] = guild[t],
    practice = t === 3;
  if (s.shift) return shiftArt(s.shift);
  return (
    '<div class="scene workshop v' +
    t +
    '"><div class="craftmark">' +
    action +
    '</div></div>' +
    '<p>' +
    desc +
    '</p><div class="loot">' +
    (practice
      ? coins(fee('titus', 12)) + ' harca · 15–45 TP kazan'
      : coins(shiftGold(t)) + '–' + (shiftGold(t) + 15) + ' altın · 10 TP' + (t === 2 ? ' · 1 merhem' : '')) +
    '</div>' +
    btn(
      action + ' &nbsp; ' + energy(2),
      'startShift:' + t,
      s.energy < 2 || (practice && s.gold < fee('titus', 12)),
      'primary',
    ) +
    '<footer>' +
    btn('Meslekler', 'jobs', false, 'quiet') +
    (s.energy < 2 ? btn('Günü bitir', 'sleep') : practice && s.gold < fee('titus', 12) ? fee('titus', 12) + ' altın gerekli.' : '') +
    '</footer>'
  );
}
function jobAct(a: string, n: number) {
  if (a === 'jobs') return openPanel('jobs');
  if (a === 'desk') {
    desk = s.shift?.type ?? n;
    return openPanel('desk');
  }
  if (a === 'startShift') {
    makeShift(n);
    return openPanel('desk');
  }
  const j = s.shift;
  if (!j) return;
  const t = j.type;
  if ((t === 0 && a === 'strike') || (t === 3 && ['aim', 'shoot', 'miss'].includes(a))) {
    let hit = a === 'shoot' || (a !== 'miss' && Math.abs(cursorX - 50) <= (t === 0 ? 12 : 10));
    j.round++;
    j.score += Number(hit);
    j.feedback = hit ? (t === 0 ? 'Çelik şekil aldı!' : 'Tam isabet!') : 'Iskaladın.';
  } else if (t === 1 && a === 'serve') {
    let order = j.orders[j.round];
    if (!j.plate) j.plate = [];
    if (j.plate.filter((k) => k === n).length >= order.filter((k) => k === n).length) {
      j.errors++;
      j.feedback = 'Masada bu tabak istenmedi.';
    } else {
      j.plate.push(n);
      j.total++;
      j.feedback = 'Tabak hazır.';
      if (j.total === order.length) {
        j.round++;
        j.plate = [];
        j.total = 0;
        j.feedback = 'Sipariş teslim edildi!';
      }
    }
  } else if (t === 2 && (a === 'pour' || a === 'empty')) {
    let [x, y, goal] = j.sizes[j.round];
    if (a === 'pour' && n !== x && n !== y) return;
    if (a === 'empty') {
      j.total = 0;
      j.feedback = 'Kap boşaldı.';
    } else {
      j.total += n;
      j.feedback = 'Karışım hazırlanıyor.';
      if (j.total === goal) {
        j.round++;
        j.total = 0;
        j.feedback = 'Ölçü tam tuttu!';
      } else if (j.total > goal) {
        j.errors++;
        j.total = 0;
        j.feedback = 'Kap taştı. Tekrar dene.';
      }
    }
  } else return;
  if (j.round >= (t === 0 || t === 3 ? 5 : 3)) {
    const reward = t === 0 ? 3 * j.score : Math.max(0, 15 - j.errors * 3),
      gold = t === 3 ? 0 : shiftGold(t) + reward,
      xp = t === 3 ? 15 + j.score * 6 : 10;
    let old = grade(t);
    s.jobs[t]++;
    // Titus also explains how the next rival fights.
    if (t === 3) learn(s.rank % 6, 2);
    s.gold += gold;
    if (t === 2) s.salve++;
    const level = gain(xp);
    s.shift = null;
    pay = {
      t,
      gold,
      xp,
      level,
      up: t !== 3 && grade(t) !== old,
      detail:
        t === 0 || t === 3
          ? j.score + ' / 5 isabet'
          : (t === 1 ? '3 masa servis edildi' : '3 karışım hazır') + ' · ' + j.errors + ' hata',
    };
    record(guild[t][0] + ' · ' + pay.detail + ' · +' + gold + ' altın, +' + xp + ' TP');
    save();
    return openPanel('pay');
  }
  save();
  openPanel('desk', true);
  const area = panel.querySelector('.workshop');
  if (area?.animate && !s.calm)
    area.animate([{ filter: 'brightness(1.5)' }, { filter: 'brightness(1)' }], { duration: 285 });
}
function wages() {
  let { t, gold, xp, level, up, detail } = pay;
  return (
    '<div class="scene workshop v' +
    t +
    '"><div class="prize">' +
    (t === 2 ? item(10) : icon(t === 3 ? 2 : 12)) +
    '<strong>' +
    detail +
    '</strong></div></div><div class="loot">' +
    (gold ? coins(gold) : '') +
    '<span>+' +
    xp +
    ' TP</span>' +
    (t === 2 ? '<span>+1 merhem</span>' : '') +
    '</div>' +
    (up ? '<h3>Terfi ettin · ' + grade(t) + '</h3>' : '') +
    (level ? '<h3>Seviye ' + s.level + ' · +2 özellik puanı</h3>' : '') +
    '<footer>' +
    btn('Şehre dön', 'city', false, 'quiet') +
    btn(s.energy >= 2 ? 'Tekrar dene' : 'Günü bitir', s.energy >= 2 ? 'desk:' + t : 'sleep') +
    '</footer>'
  );
}

export { offer, desk, guild, grade, displayDesk, pay, wages, playShift, jobAct };
