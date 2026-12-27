import { seal } from './seal.ts';
import { stopTrip, livingTown, startWalk, trip, warmTown } from './plaza';
import {
  s,
  isNight,
  maxHp,
  maxEnergy,
  period,
  fightHour,
  rival,
  friends,
  league,
  foes,
  categories,
  gear,
  discount,
  power,
  armor,
  plate,
  maxPlate,
  levelNeed,
  saves,
  onSaveFailure,
  audience,
  options,
  resolveTurn,
  save,
  begin,
  price,
  onSale,
  record,
  resetSave,
  note,
  poise,
  judge,
  mercy,
  applause,
  dawn,
  refused,
  keptFrom,
  tie,
  fee,
  amend,
  canAmend,
  amendsCost,
  grudge,
  plunge,
  plunged,
  canPlunge,
  plungeCost,
  perkPoints,
  study,
  forget,
} from './rules';
import { fullCrowd, fullPoise, quirks } from './tactics';
import { feared, shunned, toTrust } from './karma';
import { people, type PersonKey } from './people';
import { feeling, firm, known, meaning, smith } from './ties';
import { tierOf } from './tiers';
import { ink, stamp } from './stamp';
import { entrance, skipEntrance } from './entrance';
import { spriteArt, rack, item, hairNames, customize, draft, choose } from './identity';
import { art, arenas } from './art';
import { encounter, square, decide } from './stories';
import { equipment, venues, pending, karma, ladder, reputation, sheet, tabs, paperDoll, storefront, crowdArt, assign } from './growth';
import { offer, desk, guild, grade, displayDesk, pay, wages, playShift, jobAct } from './guild';
import { presentScene } from './cinema';
import { mealPrice } from './tavern/patrons';
import {
  answerGuest,
  enterTavern,
  guestPanel,
  inTavern,
  leaveTavern,
  liviaLine,
  refreshTavern,
  approach,
} from './tavern/visit';
import { startBattle, playTurn } from './battle';
import { warmLive } from './arena/live';
import { offers, purse, terms } from './terms';
import { forgetCost, paths, reachable, steps } from './paths';
import type { Move } from './model';
import { bindMusic, musicRow, musicScene, startMusic, toggleMusic } from './music/player';
import { playerOutfit, rivalOutfit } from './appearance';
import { prepareBodies } from './arena/bodies.js';
import { afterPortraits, preview } from './arena/preview.js';
import './game.css';
import './hud.css';
import { savePanelOpen, transfer, warnSave } from './save-panel';
import './identity.css';

const $ = <K extends string>(id: K) =>
    document.getElementById(id) as K extends 'life' | 'battlefx'
      ? HTMLCanvasElement
      : K extends 'panel'
        ? HTMLDialogElement
        : K extends 'newname' | 'charName'
          ? HTMLInputElement
          : HTMLElement,
  world = $('world'),
  panel = $('panel');
const notice = $('notice');
let armorTab = 1;
function clearTravel() {
  leaveTavern();
  active = '';
  stopTrip();
}
let uproar = '';
function finishBattle() {
  locked = false;
  const f = s.fight;
  if (!f || s.result) return render();
  // Keep the live region, focused button, scenery and canvas nodes mounted.
  world.querySelector('.duelHUD > b').textContent = 'Tur ' + f.turn;
  world.querySelectorAll('.focus:not(.poise) i').forEach((gem, i) => gem.classList.toggle('lit', i < f.focus));
  world.querySelector('.report').textContent = f.words;
  tactics();
  const choices = options();
  world.querySelectorAll<HTMLButtonElement>('.moves .move').forEach((button) => {
    const i = Number(button.dataset.do.split(':')[1]);
    button.disabled = moveDisabled(i, choices[i][1]);
    // The icon of an item is a span too. The label is always last.
    button.lastElementChild.innerHTML = moveLabel(choices[i], i);
    button.classList.toggle('finisher', i === 1 && !!f.stagger);
  });
  world.classList.remove('busy');
  if (uproar) stamp(world, 'Tribün coştu!', { sub: uproar, kind: 'crowd', seconds: 1.9, calm: s.calm });
  uproar = '';
}
const pips = (n: number, full: number) =>
  Array.from({ length: full }, (_, i) => '<i class="' + (i < n ? 'lit' : '') + '"></i>').join('');
/** Balance, notes and the mood of the stands. None of them reads the rival's coming move. */
function tactics() {
  const f = s.fight,
    balance = poise();
  world.querySelectorAll('.poise').forEach((el, side) => {
    el.innerHTML = 'Denge ' + pips(f.stagger && side ? 0 : balance[side], fullPoise);
    el.classList.toggle('broken', !!(f.stagger && side));
  });
  world.querySelector('.note').textContent = note();
  world.querySelector('.crowd').innerHTML = 'Coşku ' + pips(f.crowd ?? 0, fullCrowd);
}
function moveLabel([n, c, hit, plus]: Move, i: number) {
  const f = s.fight;
  if (i > 4) {
    const text =
      i === 5
        ? s.gear[5]
          ? hit + ' hasar · darbe yarıya iner'
          : 'Kalkan ister'
        : i === 6
          ? 'Her durumda ' + hit + ' hasar'
          : f.sand
            ? 'Kullanıldı'
            : 'Darbesi %60 zayıflar';
    return n + '<small>' + text + (c ? ' · −' + c + ' odak' : '') + '</small>';
  }
  const effect =
    i === 4
      ? f.cast
        ? 'Kullanıldı'
        : hit + ' hasar · +' + (8 + s.stat[7] * 4) + ' can · −2 odak'
      : i === 3
        ? f.used
          ? 'Kullanıldı'
          : '+45 can'
        : (i === 2 ? (f.stagger ? 'Soluklan' : 'Ağır darbeye karşı') : (f.stagger ? 'Hasar ' : 'Temel hasar ') + hit) +
          ' · ' +
          (c ? '−' + c : '+' + plus) +
          ' odak';
  return n + (i === 3 ? ' × ' + s.salve : '') + '<small>' + effect + '</small>';
}
function moveDisabled(i: number, cost: number) {
  const f = s.fight;
  return f.focus < cost || (i === 4 && f.cast) || (i === 5 && !s.gear[5]) || (i === 7 && f.sand) || (i === 3 && (f.used || !s.salve || s.hp === maxHp()));
}
/** Three standards side by side. A path is climbed from the bottom up. */
function ways() {
  const known = s.perks ?? [];
  return (
    '<div class="ways">' +
    paths
      .map(
        (p, k) =>
          '<section style="--cloth:' +
          p.color +
          '"><h3>' +
          icon(p.icon) +
          p.name +
          '</h3><p>' +
          p.motto +
          '</p><ol>' +
          p.perks
            .map((perk, t) => {
              const id = k * steps + t,
                has = known.includes(id),
                open = reachable(known, id);
              return (
                '<li><button data-do="study:' +
                id +
                '" class="' +
                (has ? 'has' : open ? 'open' : '') +
                '"' +
                (has || !open || !perkPoints() ? ' disabled' : '') +
                '><b>' +
                perk.name +
                (perk.move ? '<i>Yeni hamle</i>' : '') +
                '</b><small>' +
                perk.text +
                '</small></button></li>'
              );
            })
            .join('') +
          '</ol></section>',
      )
      .join('') +
    '</div><footer>' +
    btn('Gladyatör', 'hero', false, 'quiet') +
    (known.length ? btn('Baştan başla · ' + coins(forgetCost), 'forget', s.gold < forgetCost, 'quiet') : '') +
    '</footer>'
  );
}
/** Three banners: the terms of the match and what each one pays. */
let term = 0;
function contracts(gold: number, fame: number) {
  const list = offers(s.day, s.rank);
  if (!list.includes(term)) term = 0;
  return (
    '<div class="contracts" role="radiogroup" aria-label="Maçın kuralı">' +
    list
      .map((i) => {
        const t = terms[i],
          paid = purse(i, gold, fame, fullCrowd);
        return (
          '<button role="radio" aria-checked="' +
          (i === term) +
          '" data-do="term:' +
          i +
          '" style="--cloth:' +
          t.color +
          '"><span><b>' +
          t.name +
          '</b><em>' +
          t.rule +
          '</em><span class="pay">' +
          coins(paid.gold) +
          icon(13) +
          paid.fame +
          '</span></span></button>'
        );
      })
      .join('') +
    '</div>'
  );
}
let active = '',
  locked = true, // until the first screen is up
  timer: number,
  selectedHair = 0;
const icon = (i: number | 'moon') =>
  i === 'moon'
    ? '<i class="moon" aria-hidden="true">☾</i>'
    : '<i aria-hidden="true" class="icon i' +
      i +
      '" style="--ix:' +
      ((i % 4) * 100) / 3 +
      '%;--iy:' +
      (Math.floor(i / 4) * 100) / 3 +
      '%"></i>';
function fig(i: number, look = s.look) {
  return spriteArt(spriteBox(i, look), i < 3 && look > 0 ? art.skins : art.fighters, 1254, 1254);
}
function spriteBox(i: number, look = s.look) {
  if (i < 3 && look > 0) {
    const box = [
      [
        [10, 0, 396, 416],
        [427, 0, 806, 416],
        [829, 0, 1202, 416],
      ],
      [
        [4, 418, 394, 838],
        [414, 402, 800, 839],
        [820, 405, 1208, 838],
      ],
      [
        [0, 838, 397, 1254],
        [405, 817, 797, 1254],
        [814, 820, 1206, 1254],
      ],
    ][look - 1][i];
    return box;
  }
  const box = [
    [31, 11, 389, 416],
    [444, 1, 813, 417],
    [860, 0, 1226, 415],
    [17, 418, 371, 815],
    [403, 418, 824, 815],
    [842, 418, 1252, 805],
    [10, 821, 381, 1253],
    [405, 822, 800, 1250],
    [801, 807, 1253, 1253],
  ][i];
  return box;
}
const mug = (i: number) => '<span class="mug" style="--face:' + i * 50 + '%"></span>';
const btn = (text: string, act: string, disabled = false, cls = '') =>
  '<button class="btn ' +
  cls +
  '" data-do="' +
  act +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  text +
  '</button>';
const coins = (n: number) => icon(12) + n;
const meter = (value: number, max: number, type = 'red', label = 'Can') =>
  '<div class="bar ' +
  type +
  '" aria-label="' +
  label +
  ' ' +
  value +
  ' / ' +
  max +
  '"><div style="width:' +
  Math.min(100, (value / max) * 100) +
  '%"></div><b>' +
  value +
  ' / ' +
  max +
  '</b></div>';
const energy = (n: number) => '<b class="bolt">ϟ</b> ' + n;
const row = (pic: string, title: string, desc: string, action = '') =>
  '<div class="row">' +
  pic +
  '<div class="info"><strong>' +
  title +
  '</strong><small>' +
  desc +
  '</small></div>' +
  action +
  '</div>';
const places: [string, string, number, number][] = [
  ['arena', 'Arena', 50, 21],
  ['bath', 'Hamam', 19.5, 33],
  ['train', 'Talim Alanı', 81, 34],
  ['weapon', 'Demirci', 15.5, 56.5],
  ['armor', 'Zırhçı', 30, 78],
  ['tavern', 'Taverna', 84, 56.5],
  ['barber', 'Berber', 69.5, 78],
];
const navigation = [
  ['city', 'Şehir'],
  ['hero', 'Gladyatör'],
  ['bag', 'Çanta'],
  ['jobs', 'Meslekler'],
  ['social', 'Dostlar'],
  ['book', 'Günlük'],
];
places.push(['square', 'Meydan', 62.4, 51.8]);
const badge = (i: number | 'moon', text: string | number, act: string, t: string) =>
  '<button title="' +
  t +
  '" aria-label="' +
  t +
  ' ' +
  text +
  '" class="badge" data-do="' +
  act +
  '">' +
  icon(i) +
  text +
  '</button>';
/** Names the metals a distrusted buyer cannot get and the way back. */
const refusal = (t: number) =>
  people[smith(t)].name +
  ' ' +
  tierOf(keptFrom(t)).name.toLocaleLowerCase('tr') +
  (keptFrom(t) < 7 ? ' ve üstü parçaları' : ' parçaları') +
  ' sana satmıyor. ' +
  // A personal grudge is mended in person, a bad name in the city.
  (tie(smith(t)) <= -firm
    ? 'Sana küs. ' + mend(smith(t))
    : toTrust(s.love) + ' iyilik puanı daha kazanırsan fikri değişir.');
function town() {
  // Inside the tavern, only the signs over the room change.
  if (inTavern()) return refreshTavern();
  musicScene(isNight() ? 'night' : 'city');
  world.className = 'town' + (isNight() ? ' night' : period() === 'İkindi' ? ' evening' : '') + (s.calm ? ' calm' : '') + (s.love >= 8 ? ' good' : s.love <= -8 ? ' evil' : '');
  world.innerHTML =
    '<div class="map"><canvas aria-hidden="true" id="life"></canvas>' +
    places
      .map(
        ([id, name, x, y], i) =>
          '<button style="left:' +
          x +
          '%;top:' +
          y +
          '%" class="place ' +
          id +
          '" data-do="visit:' +
          i +
          '"><span class="sign">' +
          icon(i) +
          '<span><b>' +
          name +
          '</b><small><em>' +
          (venues[id]?.[1] ?? league() + '. Lig') +
          '</em></small></span></span></button>',
      )
      .join('') +
    '</div>' +
    '<header><button aria-label="Gladyatör bilgileri" data-do="hero" class="profile"><span class="portrait">' +
    fig(Math.min(s.hair, 2)) +
    '</span><span class="lvl">' +
    s.level +
    '</span><span class="name">' +
    s.name +
    '</span>' +
    meter(s.hp, maxHp()) +
    meter(s.energy, maxEnergy(), 'blue', 'Enerji') +
    '</button>' +
    '<div class="resources">' +
    badge(isNight() ? 'moon' : 14, s.day + '. Gün · ' + period(), 'sleep', 'Günü bitir') +
    badge(12, s.gold, 'bag', 'Altın') +
    badge(13, s.fame, 'book', 'Şöhret') +
    badge(15, '', 'settings', 'Ayarlar') +
    '</div></header>' +
    '<nav>' +
    navigation
      .map(
        ([id, name], i) =>
          '<button class="' +
          (i === 0 ? 'current' : '') +
          '" data-do="' +
          id +
          '">' +
          icon([7, 8, 9, 3, 10, 11][i]) +
          name +
          (i === 3 && s.shift ? '<em>!</em>' : i === 1 && s.points ? '<em>' + s.points + '</em>' : '') +
          '</button>',
      )
      .join('') +
    '</nav>';
  const spot = world.querySelector<HTMLElement>('.square');
  if (s.met === s.day) spot.remove?.();
  else if (spot) {
    spot.innerHTML = seal();
    // What waits there stays a surprise until it is opened.
    spot.setAttribute?.('aria-label', 'Meydanda bir olay var');
  }
  preview(world.querySelector('.portrait'), playerOutfit(s), 'icon');
  livingTown();
}
function message(m: string) {
  clearTimeout(timer);
  $('notice').textContent = m;
  $('notice').className = 'show';
  timer = setTimeout(() => ($('notice').className = ''), 2600);
}
function openPanel(id: string, keep = false) {
  stopTrip();
  // The tavern is a room to walk in. Without WebGL 2 its counter opens as a panel.
  if (id === 'tavern' && enterTavern()) return;
  const scroll = keep ? panel.querySelector('article')?.scrollTop || 0 : 0;
  const returning = id === active;
  const lastFilm = returning && venues[id] ? panel.querySelector<HTMLElement>('.director') : null;
  if (id === 'hero' && !returning) pending.fill(0);
  active = id;
  let head = '',
    lead = '',
    html = '',
    logo = 7;
  const r = rival();
  const low = (n = 1) => s.energy < n;
  const restHint = (n = 1) =>
    low(n) ? '<footer>Enerjin azaldı. ' + btn('Günü bitir', 'sleep') + '</footer>' : '';
  const stock = rack;
  const summary =
    '<aside>' +
    coins(s.gold) +
    '<span>' +
    energy(s.energy) +
    '/' +
    maxEnergy() +
    '</span><span>Can ' +
    s.hp +
    '/' +
    maxHp() +
    '</span></aside>';
  const friendRow = (p: (typeof friends)[number], i: number) =>
    row(
      mug(i),
      p.name + ' ' + hearts(i),
      s.bonds[i] === 3 ? p.bonus : tie(friendKeys[i]) < 0 ? 'Sana kırgın.' : shunned(s.love) ? 'Seninle görünmekten çekiniyor.' : p.job,
      btn(s.bonds[i] === 3 ? 'Dostum' : 'Konuş', 'talk:' + i),
    );
  panel.className = ['jobs', 'desk', 'pay', 'armor', 'weapon', 'bag'].includes(id) ? 'wide ' + id : '';
  switch (id) {
    case 'square':
      head = encounter()[0];
      logo = encounter()[2];
      lead = 'Meydan · ' + s.day + '. gün';
      html = square();
      break;
    case 'aftermath':
      head = 'Meydanda bugün';
      logo = 10;
      lead = s.day + '. gün';
      html =
        '<p class="quote">' +
        s.news.outcome +
        '</p><h3>' +
        s.news.change +
        '</h3>' +
        (s.news.felt ? '<p class="tie-change">' + s.news.felt + '</p>' : '') +
        (s.news.leveled ? '<p>Seviye atladın!</p>' : '') +
        reputation() +
        (s.follow ? '<small>Yarın meydana uğra. Biri seni bekliyor.</small>' : '') +
        btn('Şehre dön', 'city');
      break;
    case 'jobs':
      head = 'Meslekler';
      logo = 3;
      lead = 'Her vardiya 2 enerji harcar.';
      html = s.shift
        ? '<h3>Yarım kalan etkinlik</h3>' + offer(s.shift.type)
        : [0, 1, 2].map(offer).join('') +
          '<small>Her üç vardiyada bir terfi edersin. Ustalaştıkça taban ücretin artar.</small>';
      break;
    case 'desk': {
      const k = s.shift?.type ?? desk;
      head = guild[k][0];
      logo = guild[k][3];
      lead = k === 3 ? 'Talim Alanı' : grade(k) + ' · ' + s.jobs[k] + ' vardiya';
      html = displayDesk();
      break;
    }
    case 'pay':
      head = pay.t === 3 ? 'Talim bitti' : 'Vardiya bitti';
      logo = 13;
      lead = guild[pay.t][0];
      html = wages();
      break;
    case 'arena':
      head = 'Arena';
      logo = 0;
      lead = league() + '. Lig &nbsp; ◆ &nbsp; ' + (r.i + 1) + '. karşılaşma';
      panel.className = 'bill';
      html =
        '<div class="bout">' +
        reputation() +
        '<div class="ladder">' +
        foes
          .map(
            (q, i) =>
              '<div class="' +
              (i === r.i ? 'chosen' : i < r.i ? 'done' : '') +
              '">' +
              '<span class="rival-view">' +
              fig(i + 3) +
              '</span><small>' +
              (i < r.i ? '✓ ' : '') +
              q[0] +
              '</small></div>',
          )
          .join('') +
        '</div>' +
        contracts(r.gold, (r.i + 1) * 10) +
        '<footer>' +
        (s.hp < maxHp() * 0.55 ? '<span>Canın düşük.</span>' + btn('Hamama git', 'bath', false, 'quiet') : '') +
        // Without the energy for a match the way forward is a night's sleep.
        (low(2) ? '<span>Enerjin azaldı.</span>' + btn('Günü bitir', 'sleep', false, 'primary') : btn('Dövüşe başla &nbsp; ' + energy(2), 'begin', false, 'primary')) +
        '</footer>' +
        '</div>' +
        '<div class="duelintro"><div class="reverse">' +
        fig(r.i + 3) +
        '</div><div><h2>' +
        r.name +
        '</h2><b>' +
        r.title +
        '</b><p>“' +
        r.quote +
        '”</p><p>' +
        quirks[r.i] +
        ['', ' Sana minnet duyuyor, dengesi eksik başlar.', ' Sana öfkeli, %10 sert vurur.'][
          grudge(r.i)
        ] +
        (feared(s.love) && grudge(r.i) !== 1 ? ' Adından korkuyor, dengesi eksik başlar.' : '') +
        '</p><strong>' +
        r.hp +
        ' can · ' +
        r.atk +
        ' saldırı</strong></div></div>';
      break;
    case 'hero':
      head = s.name;
      logo = 8;
      lead =
        'Seviye ' +
        s.level +
        ' · ' +
        ['Çaylak', 'Dövüşçü', 'Savaşçı', 'Kıdemli', 'Usta', 'Efsane', 'Şampiyon'][Math.min(6, s.rank)];
      panel.className = 'character';
      html = sheet();
      break;
    case 'rename':
      head = 'Gladyatörün adı';
      logo = 8;
      html =
        '<form><input id="newname" required maxlength="14" aria-label="İsim" value="' +
        s.name +
        '">' +
        btn('Kaydet', 'name') +
        '</form><p>En fazla 14 harf kullan.</p>';
      break;
    case 'weapon':
    case 'armor': {
      const t = id === 'armor' ? armorTab : 0;
      head = t ? 'Zırhçı' : 'Demirci';
      logo = t ? 4 : 3;
      lead = categories[t] + ' · ' + gear[t][s.gear[t]][0];
      html =
        (t ? tabs() : '') +
        '<small>' +
        (discount() > 0
          ? 'Toplam indirim %' + discount()
          : discount() < 0
            ? 'Esnaf zammı %' + -discount()
            : 'Bruno ile dostluk %20 indirim sağlar.') +
        (tie(smith(t)) ? ' · ' + people[smith(t)].name + ' sana ' + meaning(smith(t), tie(smith(t))).split(',')[0] : '') +
        '</small>' +
        (refused(7, t) ? '<p class="refusal">' + refusal(t) + '</p>' : '') +
        stock(t) +
        (t ? '' : offer(0)) +
        btn('Çantayı aç', 'bag', false, 'quiet');
      break;
    }
    case 'bag':
      head = 'Çanta';
      logo = 9;
      lead = power() + ' saldırı · ' + armor() + ' savunma · ' + maxPlate() + ' zırh';
      html =
        paperDoll() +
        gear.map((g, k) => (k < 2 || s.owned[k].length > 1 ? stock(k, true) : '')).join('') +
        row(
          item(10),
          'Merhem × ' + s.salve,
          '45 can yeniler. Dövüşte bir kez kullanılır.',
          btn('Kullan', 'use', !s.salve || s.hp >= maxHp()),
        ) +
        (s.meal ? row(item(11), 'Tok', 'Sonraki dövüşte +3 saldırı.') : '') +
        (s.style ? row(icon(6), 'Yeni tarz', 'Sonraki dövüşü kazanırsan +20 altın.') : '') +
        '<footer>' +
        btn('Demirci', 'weapon') +
        btn('Zırhçı', 'armor') +
        btn('Hamam', 'bath') +
        '</footer>';
      break;
    case 'barber':
      head = 'Berber';
      logo = 6;
      lead = 'Usta Milo’nun dükkânı';
      html =
        '<div class="hair">' +
        hairNames[s.look]
          .map(
            (n, i) =>
              '<button data-do="try:' +
              i +
              '" class="' +
              (selectedHair === i ? 'chosen' : '') +
              '">' +
              '<span class="hair-view">' +
              fig(Math.min(i, 2)) +
              '</span>' +
              n +
              '</button>',
          )
          .join('') +
        '</div><p>Yeni tarzın seyircinin ilgisini çeker. Önündeki maçı kazanırsan 20 altın fazladan alırsın. Bonus birikmez.</p>' +
        btn(
          selectedHair === s.hair ? 'Mevcut tarzın' : 'Saçını değiştir &nbsp; ' + coins(fee('milo', 15)),
          'hair',
          s.gold < fee('milo', 15) || selectedHair === s.hair,
          'primary',
        );
      break;
    case 'train':
      head = 'Talim Alanı';
      logo = 2;
      lead = 'Seviye ' + s.level + ' · Tecrübe';
      html =
        meter(s.xp, levelNeed(), 'xp', 'Tecrübe') +
        offer(3) +
        '<p>Her seviye sana 2 özellik puanı ve 5 can verir.</p>' +
        btn('Gladyatör · ' + s.points + ' puan', 'hero') +
        btn('Dövüş yolları · ' + perkPoints() + ' adım', 'paths') +
        restHint(2);
      break;
    case 'paths':
      head = 'Dövüş yolları';
      logo = 0;
      lead = perkPoints() ? perkPoints() + ' yeni adım atabilirsin' : 'Sıradaki adım ' + (s.level + 2 - (s.level % 2)) + '. seviyede';
      panel.className = 'waysPanel';
      html = ways();
      break;
    case 'bath':
      head = 'Hamam';
      logo = 1;
      lead = 'Şifalı sular';
      html =
        row(
          icon(1),
          'Kaplıca',
          'Canın tamamen yenilenir.',
          btn(coins(fee('flora', 12)), 'heal', s.hp >= maxHp() || s.gold < fee('flora', 12)),
        ) +
        row(
          '<b class="bolt">ϟ</b>',
          'Soğuk havuz',
          'Günde bir kez en fazla 3 enerji verir.',
          btn(plunged() ? 'Yarın yine gel' : coins(plungeCost), 'plunge', !canPlunge()),
        ) +
        row(item(10), 'Merhem', 'Çantana eklenir. 45 can yeniler.', btn(coins(fee('flora', 18)), 'buySalve', s.gold < fee('flora', 18))) +
        row(icon(14), 'Geceyi geçir', 'Yeni güne tam can ve enerjiyle başla.', btn('Ücretsiz', 'sleep')) +
        offer(2);
      break;
    case 'sleep':
      head = 'Günü bitir';
      logo = 14;
      lead = s.day + '. gün';
      html =
        '<p>Dinlenip sabah tam can ve ' +
        maxEnergy() +
        ' enerjiyle uyanırsın. Kalan enerji yarına taşınmaz. Eşyaların ve dövüş bonusların sende kalır.</p>' +
        btn('Uyu ve yeni güne başla', 'rest', false, 'primary') +
        (!isNight() ? btn('Geceye geç · enerji harcamaz', 'night', false, 'quiet') : '');
      break;
    case 'guest': {
      const talk = guestPanel();
      panel.className = 'speech';
      head = talk.head;
      lead = talk.lead;
      logo = 10;
      html = talk.html + (s.energy ? '' : restHint());
      break;
    }
    case 'livia':
    case 'tavern':
    case 'social':
      const tav = id !== 'social',
        room = id === 'livia';
      head = room ? 'Livia' : tav ? 'Taverna' : 'Dostlar';
      logo = tav ? 5 : 10;
      lead = tav ? 'Kızıl Amfora' : 'Kentteki bağların';
      if (room) panel.className = 'speech counter';
      html =
        (room ? '<p class="quote">“' + liviaLine() + '”</p>' : '') +
        (tav
          ? row(
              item(11),
              'Savaşçı sofrası',
              'Bir dövüş boyunca +3 saldırı.',
              btn(s.meal ? 'Toksun' : coins(mealPrice()), 'eat', s.meal || s.gold < mealPrice()),
            )
          : '') +
        (room ? friendRow(friends[0], 0) : friends.map(friendRow).join('')) +
        (tav ? offer(1) : '') +
        (room
          ? ''
          : '<p>Her gün kişi başına bir sohbet edebilirsin. Üç kalpte kalıcı dostluk avantajı açılır.</p>') +
        (tav ? '' : acquaintances()) +
        (!tav ? btn(inTavern() ? 'Salona dön' : 'Tavernaya git', 'tavern') : '') +
        restHint();
      break;
    case 'talk': {
      let i = person,
        p = friends[i],
        n = s.bonds[i],
        today = s.chats[i] === s.day,
        done = n === 3,
        hurt = !done && tie(friendKeys[i]) < 0,
        away = hurt || (!done && shunned(s.love));
      head = p.name;
      lead = p.job;
      logo = 10;
      html =
        '<div class="chat">' +
        mug(i) +
        '<strong>' +
        hearts(i) +
        '</strong></div><p class="quote">“' +
        (away
          ? hurt
            ? 'Bana yaptığını unutmadım. Önce onu konuşalım.'
            : 'Yaptıklarını herkes duydu. Şu sıralar seninle görünemem. Önce adını düzelt.'
          : today || done
            ? p.story[n - 1][2]
            : p.story[n][0]) +
        '”</p>' +
        (done
          ? ''
          : away
          ? hurt ? mend(friendKeys[i]) : '<p>' + toTrust(s.love) + ' iyilik puanı daha kazanırsan seninle yeniden konuşur.</p>'
          : today
            ? '<p>Bugün konuştunuz. Yarın yine uğra.</p>'
            : btn(p.story[n][1] + ' &nbsp; ' + energy(1), 'chat:' + i, low(), 'primary')) +
        '<p>' +
        (done ? 'Dostluk bonusu etkin' : 'Üç kalpte açılır') +
        ' · ' +
        p.bonus +
        '</p><footer>' +
        (inTavern() && !i ? btn('Geri', 'livia', false, 'quiet') : btn('Taverna', 'tavern', false, 'quiet')) +
        ((today && !done) || low() ? btn('Günü bitir', 'sleep') : '') +
        '</footer>';
      break;
    }
    case 'book':
      head = 'Günlük';
      logo = 11;
      lead = s.rank + ' galibiyet · ' + s.loss + ' mağlubiyet · ' + s.fame + ' şöhret';
      html =
        reputation() +
        row(icon(13), league() + '. Lig · ' + r.i + '/6', 'Sıradaki rakip ' + r.name, btn('Arena', 'arena')) +
        '<h3>Görevler</h3>' +
        (
          [
            ['Kumda ilk iz', 'Bir dövüş kazan.', s.rank >= 1, 30],
            ['Yeni bir yüz', 'Berberde tarzını değiştir.', !!s.cut, 25],
            ['Sağlam bağlar', 'Kentte bir dost edin.', s.bonds.includes(3), 75],
          ] as [string, string, boolean, number][]
        )
          .map(([n, d, ok, c], i) =>
            row(
              icon(11),
              n,
              d,
              btn(s.favor[i] ? 'Alındı' : coins(c) + (ok ? ' Al' : ''), 'claim:' + i, !ok || !!s.favor[i]),
            ),
          )
          .join('') +
        '<h3>Halkın gözünde</h3>' +
        ladder() +
        '<h3>Geçmiş</h3>' +
        s.log.map((l) => '<p class="entry">' + l + '</p>').join('');
      break;
    case 'settings':
      head = 'Ayarlar';
      logo = 15;
      lead = 'Ludus · Arenanın Yükseleni';
      html =
        '<p>' +
        (saves.issue
          ? 'Otomatik kayıt durdu. Ayrılmadan önce ilerlemeni dışa aktar.'
          : 'Oyun bu tarayıcıya her hamleden sonra kaydedilir.') +
        '</p><div class="save-actions">' +
        btn('Dışa aktar', 'export-save') +
        btn('İçe aktar', 'import-save', false, 'quiet') +
        '</div>' +
        row(icon(0), 'Nasıl oynanır?', 'Dövüş, ekonomi ve dostluklar', btn('Rehber', 'help')) +
        musicRow() +
        row(
          icon(15),
          'Az hareket',
          'Şehir ve dövüş hareketlerini azaltır.',
          btn(s.calm ? 'Açık' : 'Kapalı', 'motion'),
        ) +
        row(icon(8), s.name, 'Gladyatörün adını değiştir.', btn('Düzenle', 'rename')) +
        btn('Yeni oyun', 'reset', false, 'quiet');
      break;
    case 'reset':
      head = 'Yeni oyun';
      html =
        '<p>Mevcut gladyatörün ve tüm ilerlemen kalıcı olarak silinecek.</p><footer>' +
        btn('Vazgeç', 'settings') +
        btn('Sil ve başla', 'wipe', false, 'danger') +
        '</footer>';
      break;
    case 'help':
      head = 'Oyun rehberi';
      logo = 11;
      html =
        '<h3>Şampiyon ol</h3><p>Her ligde altı rakibi sırayla yen. Mesleklerde altın kazan. Talim alanında ok atarak tecrübe (TP) kazan. Seviye atladığında Gladyatör ekranında puanlarını dağıt.</p><h3>Rakibini oku</h3><p>Rakibin hamlesini tur bitince görürsün. Son hamlesini hatırla, her dövüşçünün alışkanlıkları farklıdır. Hızlı ve delici darbelere hızlı vuruşla karşılık vererek daha az hasar alırsın. Bu darbeler ağır vuruşunu zayıflatır. Delici darbe zırhı yok sayar. Savuşturma yalnızca ağır darbeyi durdurur ve karşı saldırı sağlar. Rakip gard alırsa 3 odakla ağır vurup savunmasını kırabilirsin. Her kritik vuruş %50 fazla hasar verir. Büyüye puan verirsen Ay Işığı açılır. Dövüşte bir kez 2 odakla hem hasar verir hem iyileşirsin.</p><h3>Kentte yaşa</h3><p>Tavernada dost edin, berberde tarz değiştir. Günlükte görev ödüllerini al. Enerjin azalınca güneşe dokunup ücretsiz uyu. Yenilirsen ekipmanlarını kaybetmezsin.</p>' +
        btn('Şehre dön', 'city');
      break;
  }
  if (venues[id]) {
    panel.className = 'inside ' + id;
    html = storefront(id, returning) + '<div class="wares">' + html + '</div>';
  }
  panel.innerHTML =
    '<header>' +
    icon(logo) +
    '<div><h1 id="title">' +
    head +
    '</h1>' +
    (lead ? '<small>' + lead + '</small>' : '') +
    '</div><button aria-label="Kapat" data-do="city" class="close">×</button></header>' +
    summary +
    '<article>' +
    html +
    '</article>';
  if (!panel.open) panel.showModal();
  if (id === 'settings') bindMusic();
  if (id === 'hero' || id === 'bag') {
    const angle = keep ? Number(panel.dataset.angle || 0) : 0;
    panel.dataset.angle = String(angle);
    const hero = id === 'hero' ? { ...s, stat: s.stat.map((value, i) => value + pending[i]) } : s;
    preview(
      panel.querySelector('.doll'),
      playerOutfit(hero),
      'wardrobe',
      angle,
      !s.calm && !matchMedia('(prefers-reduced-motion:reduce)').matches,
    );
  }
  if (id === 'arena') {
    // The styles would ask for these pictures only when the fight opens.
    for (const url of arenas[fightHour()]) new Image().src = url;
    preview(panel.querySelector('.duelintro .reverse'), rivalOutfit(r.i), 'mini');
    panel.querySelectorAll('.ladder .rival-view').forEach((host, i) => {
      preview(host, rivalOutfit(i), 'mini');
    });
    // Build the fight while the card is read, so entering the arena does not stall.
    afterPortraits(() => panel.open && panel.querySelector('.duelintro') && warmLive(r.i));
  }
  if (id === 'barber')
    panel.querySelectorAll('.hair-view').forEach((el, hair) => {
      const view = playerOutfit(s, { ...s, hair });
      view.gear[2] = 0;
      preview(el, view, 'icon');
    });
  if (venues[id]) presentScene(id, panel, lastFilm, s.calm);
  panel.querySelector('article').scrollTop = scroll;
  panel.append($('notice') || notice);
  if (id === 'desk') playShift();
  if (id === 'rename') $('newname').select();
}
let person = 0;
const friendKeys: PersonKey[] = ['livia', 'bruno', 'titus'];
const mend = (key: PersonKey) =>
  btn(s.amends === s.day ? 'Yarın dene' : 'Gönlünü al ' + coins(amendsCost), 'amend:' + key, !canAmend(key), 'quiet');
/** Everyone the player has helped or wronged. */
function acquaintances() {
  const list = known(s.ties);
  return (
    '<h3>Seni unutmayanlar</h3>' +
    (list.length
      ? list
          .map(([key, n]) =>
            '<div class="row tie ' + (n > 0 ? 'warm' : 'cold') + '"><b class="mark">' + (n > 0 ? '+' : '−') + Math.abs(n) + '</b>' +
            '<div class="info"><strong>' + people[key].name + '</strong> <em>' + feeling(n) + '</em><small>' +
            people[key].job + ' · ' + meaning(key, n) + '</small></div>' +
            (n < 0 && people[key].group !== 'rival' ? mend(key) : '') + '</div>',
          )
          .join('')
      : '<p>Henüz kimseye iyiliğin ya da kötülüğün dokunmadı.</p>')
  );
}
function hearts(i: number) {
  return (
    '<span class="hearts">' +
    '♥'.repeat(s.bonds[i]) +
    '<span>' +
    '♡'.repeat(3 - s.bonds[i]) +
    '</span></span>'
  );
}

function dismissPanel() {
  panel.querySelector('video')?.pause();
  document.body.append(notice);
  panel.close();
  active = '';
}
function close() {
  dismissPanel();
  town();
}
function arena() {
  leaveTavern();
  musicScene('arena');
  const f = s.fight,
    r = rival();
  world.className = 'fight ' + fightHour() + (s.stat[7] ? ' withSpell' : '') + (s.calm ? ' calm' : '');
  world.innerHTML =
    crowdArt() +
    '<div class="duelHUD"><section><div class="vital">' +
    meter(s.hp, maxHp()) +
    '<strong>' +
    s.name +
    '</strong></div>' +
    (maxPlate() ? meter(plate(), maxPlate(), 'plate', 'Zırh') : '') +
    '<div class="focus">Odak ' +
    Array.from({ length: 5 }, (_, i) => '<i class="' + (i < f.focus ? 'lit' : '') + '"></i>').join('') +
    '</div><div class="focus poise"></div></section><b>Tur ' +
    f.turn +
    '</b><section><div class="vital">' +
    meter(f.hp, r.hp) +
    '<strong>' +
    r.name +
    '</strong></div><div class="focus poise"></div><div class="note" title="' +
    quirks[r.i] +
    '"></div></section></div>' +
    '<div class="tip"><strong>' +
    audience().toLocaleString('tr-TR') +
    ' seyirci</strong><span class="focus crowd"></span>' +
    (f.term ? '<small class="term">' + terms[f.term].name + '</small>' : '') +
    '</div>' +
    '<canvas id="battlefx" aria-hidden="true"></canvas>' +
    '<footer class="actions"><div class="report" aria-live="polite">' +
    f.words +
    '</div><div class="moves' +
    (options().filter(Boolean).length > 5 ? ' many' : '') +
    '">' +
    options()
      .map((choice, idx) => {
        if (!choice) return '';
        const [, c, , , , i] = choice;
        return btn(
          (idx === 3 ? item(10) : idx === 0 ? equipment(0, s.gear[0]) : icon(i)) +
            '<span>' +
            moveLabel(choice, idx) +
            '</span>',
          'move:' + idx,
          moveDisabled(idx, c),
          'move' + (idx === 1 && f.stagger ? ' finisher' : ''),
        );
      })
      .join('') +
    '</div></footer>';
  for (const bar of world.querySelectorAll<HTMLElement>('.duelHUD .bar'))
    bar.style.setProperty('--fill', bar.querySelector('div').style.width);
  tactics();
  startBattle();
}
const verdict = (i: number, name: string, effect: string, wished: boolean) =>
  btn(
    '<span>' + name + '<small>' + effect + (wished ? ' · +' + applause + ' şöhret' : '') + '</small></span>',
    'fate:' + i,
    false,
    i ? 'scorn' : 'respect',
  );
function result(judged = false) {
  musicScene(isNight() ? 'night' : 'city');
  const { win, xp, gold, fame, levels, boss, r, turn, msg, fate, wish, term: deal, dull } = s.result;
  world.className = 'fight end ' + fightHour() + (s.calm ? ' calm' : '');
  const prize = (pic: number, count: number, name: string) =>
    count ? '<li>' + icon(pic) + '<b>+' + count + '</b><small>' + name + '</small></li>' : '';
  world.innerHTML =
    // The word is struck once. Judging the beaten one leaves it where it is.
    '<section class="outcome ' +
    (boss ? 'crowned' : win ? 'won' : 'lost') +
    (judged ? ' settled' : '') +
    '">' +
    ink +
    '<div class="rod">' +
    icon(win ? 13 : 8) +
    '</div><h1><span>' +
    (boss ? 'Lig şampiyonu!' : win ? 'Zafer!' : 'Yenilgi') +
    '</span></h1><p class="against"><strong>' +
    r.name +
    '</strong><span>' +
    turn +
    ' tur' +
    (deal ? ' · ' + terms[deal].name : '') +
    '</span></p>' +
    // Once the rival is judged the last blows are old news.
    (judged ? '' : '<p class="last-turn">' + msg + (dull ? ' Tribün sıkıldı, kesenin yarısı gitti.' : '') + '</p>') +
    '<ul class="prizes">' +
    prize(12, gold, 'Altın') +
    prize(13, fame, 'Şöhret') +
    prize(0, xp, 'Tecrübe') +
    '</ul>' +
    (levels ? '<p class="level">Seviye ' + s.level + ' oldun. +' + levels * 2 + ' puan!</p>' : '') +
    (fate
      ? '<p class="verdict">' +
        (fate === 'ask'
          ? r.name +
            ' parmağını kaldırdı, teslim oluyor. ' +
            (wish === 'spare' ? 'Tribün ona saygı göstermeni istiyor.' : 'Tribün onu aşağılamanı istiyor.')
          : fate === 'spare'
            ? r.name + ' uzattığın eli tuttu. Bunu unutmayacak.'
            : r.name + ' tribünün kahkahaları arasında çıktı. Bunu unutmayacak.') +
        (fate === 'ask' ? '' : ' <span class="tie-change">' + r.name + (fate === 'spare' ? ' +1' : ' −1') + '</span>') +
        '</p>' +
        karma()
      : '') +
    (fate === 'ask'
      ? ''
      : '<p class="next">' +
        (boss
          ? 'Altın tacı kazandın. ' + league() + '. lig seni bekliyor!'
          : win
            ? 'Sıradaki rakip ' + rival().name + '.'
            : 'Hamamda dinlenip yeniden dene.') +
        '</p>') +
    '<footer>' +
    (fate === 'ask'
      ? verdict(0, 'Saygı göster', '+' + mercy + ' iyilik', wish === 'spare') +
        verdict(1, 'Aşağıla', '+' + mercy + ' kötülük · +10 altın', wish === 'show') +
        '</footer></section>'
      : btn('Şehre dön', 'finish:0') +
        btn(win ? 'Gladyatör' : 'Hamam', 'finish:' + (win ? 1 : 2), false, 'quiet') +
        '</footer></section>');
}
function move(i: number) {
  const fx = resolveTurn(i);
  if (!fx) return;
  locked = true;
  uproar = fx.cheer ?? '';
  playTurn(i, fx.plan, fx);
}
function render() {
  if (!s.created) return customize();
  if (s.result) result();
  else if (s.fight) arena();
  else town();
}
function act(input: string) {
  if (locked || transfer(input)) return;
  const [a, v, w] = input.split(':'),
    i = Number(v),
    j = Number(w);
  if (draft) return choose(a, i);

  if (s.fight) {
    if (a === 'move') move(i);
    return;
  }
  if (s.result) {
    if (a === 'fate' && judge(i)) result(true);
    if (a !== 'finish' || s.result.fate === 'ask') return;
    s.result = null;
    save();
    town();
    if (i) openPanel(i === 1 ? 'hero' : 'bath');
    return;
  }
  if (a === 'visit') {
    if (i === 4) armorTab = 1;
    if (i === 6) selectedHair = s.hair;
    return startWalk(i);
  }
  if (['more', 'less', 'undo', 'confirmStats'].includes(a)) return assign(a, i);
  if (a === 'tab') {
    armorTab = i;
    return openPanel('armor', true);
  }
  if (a === 'armor') armorTab = 1;
  if (a === 'edit') return customize(true);
  if (['desk', 'jobs', 'startShift', 'strike', 'pour', 'empty', 'serve', 'shoot', 'miss', 'aim'].includes(a))
    return jobAct(a, i);
  let msg = '',
    to = active;
  switch (a) {
    case 'approach':
      return approach(i);
    case 'answer':
      return answerGuest(i);
    case 'leave':
      leaveTavern();
      return town();
    case 'event':
      return decide(i);
    case 'night':
      s.late = true;
      to = '';
      break;
    case 'city':
      return close();
    case 'study':
      if (!study(i)) return;
      msg = paths[Math.floor(i / steps)].perks[i % steps].name + ' öğrenildi';
      to = 'paths';
      break;
    case 'forget':
      if (!forget()) return;
      msg = 'Titus seni baştan çalıştırdı';
      to = 'paths';
      break;
    case 'term':
      term = i;
      openPanel('arena', true);
      panel.querySelector<HTMLElement>('[data-do="term:' + i + '"]')?.focus();
      return;
    case 'begin':
      dismissPanel();
      begin(term);
      term = 0;
      save();
      render();
      if (s.fight && !s.calm && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        locked = true;
        entrance(world, () => (locked = false));
      }
      return;
    case 'rest':
      leaveTavern();
      s.day++;
      s.late = false;
      s.hp = maxHp();
      s.energy = maxEnergy();
      to = '';
      msg = [s.day + '. gün başladı', ...dawn()].join(' · ');
      break;
    case 'heal':
      s.hp = maxHp();
      s.gold -= fee('flora', 12);
      msg = 'Canın yenilendi.';
      break;
    case 'plunge': {
      const gained = plunge();
      if (!gained) return;
      msg = '+' + gained + ' enerji. Soğuk su seni kendine getirdi.';
      break;
    }
    case 'buySalve':
      s.salve++;
      s.gold -= fee('flora', 18);
      msg = 'Çantanda ' + s.salve + ' merhem var.';
      break;
    case 'use':
      s.salve--;
      s.hp = Math.min(s.hp + 45, maxHp());
      msg = 'Merhem kullandın.';
      break;
    case 'eat':
      if (s.meal || s.gold < mealPrice()) return;
      s.gold -= mealPrice();
      s.meal = true;
      msg = 'Sonraki dövüşte +3 saldırı';
      break;
    case 'equip': {
      if (!s.owned[i].includes(j) && (s.gold < price(i, j) || !onSale(j, i))) return;
      if (!s.owned[i].includes(j)) {
        s.gold -= price(i, j);
        s.owned[i].push(j);
        record(gear[i][j][0] + ' aldın.');
      }
      s.gear[i] = j;
      s.hp = Math.min(maxHp(), s.hp);
      msg = !j && i >= 2 ? categories[i] + ' yuvası boşaltıldı.' : gear[i][j][0] + ' kuşanıldı.';
      break;
    }
    case 'barber':
      selectedHair = s.hair;
      return openPanel(a);
    case 'try':
      selectedHair = i;
      break;
    case 'hair':
      s.gold -= fee('milo', 15);
      s.hair = selectedHair;
      s.style = true;
      s.cut = true;
      msg = 'Yeni tarzın · ' + hairNames[s.look][s.hair];
      record(msg);
      break;
    case 'talk':
      person = i;
      return openPanel(a);
    case 'chat':
      if (s.chats[i] === s.day || s.bonds[i] === 3 || !s.energy || shunned(s.love) || tie(friendKeys[i]) < 0) return;
      s.energy--;
      s.chats[i] = s.day;
      s.bonds[i]++;
      record(friends[i].name + (s.bonds[i] === 3 ? ' artık dostun!' : ' ile sohbet ettin.'));
      break;
    case 'amend':
      if (!amend(v as PersonKey)) return;
      msg = people[v as PersonKey].name + ' ile aranı düzelttin.';
      break;
    case 'claim':
      if (s.favor[i]) return;
      s.favor[i] = 1;
      s.gold += [30, 25, 75][i];
      msg = 'Ödül alındı.';
      break;
    case 'motion':
      s.calm = !s.calm;
      break;
    case 'name': {
      const n = $('newname').value.trim();
      if (!/^[\p{L} ]{1,14}$/u.test(n)) return message('Yalnızca harf ve boşluk kullan.');
      s.name = n;
      to = 'hero';
      break;
    }
    case 'wipe':
      resetSave();
      stopTrip(true);
      return customize();
    default:
      return openPanel(a);
  }
  save();
  if (to) {
    town();
    openPanel(to, to === active);
  } else close();
  if (msg) message(msg);
}
document.addEventListener('click', (event) => {
  startMusic();
  const b = (event.target as Element).closest<HTMLButtonElement>('[data-do]');
  if (b && !b.disabled) {
    event.preventDefault();
    act(b.dataset.do);
  } else if (event.target === panel) {
    let r = panel.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      close();
  }
});
panel.addEventListener('cancel', (e) => {
  e.preventDefault();
  close();
});
panel.addEventListener('submit', (e) => {
  e.preventDefault();
  act('name');
});
document.addEventListener('keydown', (e) => {
  if (savePanelOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (
    e.key.toLowerCase() === 'm' &&
    !(e.target as Element).matches('input:not([type=range]),textarea,[contenteditable]')
  ) {
    if (!e.repeat) message(toggleMusic());
    return;
  }
  if (!e.repeat) startMusic();
  if (!e.repeat && skipEntrance()) return e.preventDefault();
  if (draft) {
    if (e.key === 'Enter' && (e.target as Element).id === 'charName') act('create');
    if (e.key === 'Escape' && draft.old) act('discard');
    return;
  }
  // The keys follow the buttons from left to right.
  if (s.fight && /^[1-8]$/.test(e.key) && !e.repeat) {
    const button = world.querySelectorAll<HTMLElement>('.moves .move')[Number(e.key) - 1];
    if (button) act(button.dataset.do);
  }
  if (e.key === 'Escape' && !panel.open && trip === null && !s.fight && !s.result) {
    e.preventDefault();
    openPanel('settings');
  }
});
onSaveFailure(warnSave);
prepareBodies().catch(error => console.warn('2D çizime geçildi.', error)).finally(() => {
  locked = false;
  render();
  if (!s.created) afterPortraits(warmTown);
  warnSave();
});

export {
  row,
  badge,
  message,
  icon,
  fig,
  meter,
  btn,
  active,
  town,
  openPanel,
  armorTab,
  panel,
  notice,
  clearTravel,
  world,
  $,
  coins,
  energy,
  places,
  spriteBox,
  finishBattle,
};
import './cinema.css';
