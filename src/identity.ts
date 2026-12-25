import { s, record, save, gear, price, effects } from './rules';
import {
  panel,
  notice,
  clearTravel,
  world,
  icon,
  fig,
  btn,
  $,
  town,
  message,
  openPanel,
  coins,
} from './game';
import { art } from './art';
import { equipment } from './growth';

const archetypes: [string, string, number][] = [
  ['Saldırgan', '+2 saldırı', 0],
  ['Muhafız', '+15 can', 4],
  ['Avcı', '+%5 kritik', 2],
];
const names = ['Cassius', 'Valeria', 'Marcus', 'Aelia'];
const hairNames = [
  ['Kısa dalga', 'Topuz', 'Kızıl yele'],
  ['Kısa dalga', 'At kuyruğu', 'Kızıl örgü'],
  ['Kısa bukle', 'Topuz', 'Kızıl yele'],
  ['Kısa dalga', 'Topuz', 'Kızıl yele'],
];
let draft: { look: number; hair: number; origin: number; name: string; old: boolean } | null = null;
function customize(old = false) {
  draft = { look: s.look, hair: s.hair, origin: s.origin ?? 0, name: s.name, old };
  if (panel.open) {
    panel.close();
    document.body.append(notice);
  }
  clearTravel();
  creator();
}
function creator() {
  const { look, hair, origin, name, old } = draft;
  world.className = 'creation';
  const field = (text: string, data: string, on: boolean) =>
    '<button class="tile ' +
    (on ? 'selected' : '') +
    '" aria-pressed="' +
    on +
    '" data-do="' +
    data +
    '">' +
    text +
    '</button>';
  world.innerHTML =
    '<div class="crest">' +
    icon(8) +
    '<div>LUDUS<small>ARENANIN YÜKSELENİ</small></div></div>' +
    '<section class="displayHero"><div>' +
    fig(hair, look) +
    '</div></section>' +
    '<div class="createBox"><section class="forgeHero"><div class="flourish"><span>◆</span></div>' +
    '<h1>' +
    (old ? 'Gladyatörü düzenle' : 'Gladyatörünü yarat') +
    '</h1>' +
    '<label for="charName">Arena adı</label><div class="nameEdit"><input id="charName" maxlength="14" value="' +
    name +
    '" autocomplete="off" spellcheck="false" placeholder="İsim gir">' +
    '<button class="dice" data-do="random" title="Rastgele karakter" aria-label="Rastgele karakter"><svg width="28" height="28" viewBox="0 0 32 32" fill="currentColor"><g transform="rotate(15 16 16)"><rect x="4" y="4" width="24" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="10" r="2"/><circle cx="22" cy="10" r="2"/><circle cx="16" cy="16" r="2"/><circle cx="10" cy="22" r="2"/><circle cx="22" cy="22" r="2"/></g></svg></button></div>' +
    '<h3>Görünüm</h3><div class="faces">' +
    names
      .map((n, i) =>
        field(
          '<span class="face">' + fig(hair, i) + '</span><span class="sr">' + n + '</span>',
          'look:' + i,
          i === look,
        ),
      )
      .join('') +
    '</div>' +
    '<h3>Saç modeli</h3><div class="tiles">' +
    hairNames[look].map((n, i) => field(n, 'style:' + i, i === hair)).join('') +
    '</div>' +
    (old && s.origin != null
      ? '<p class="oldclass">' + archetypes[origin][0] + ' · ' + archetypes[origin][1] + '</p>'
      : '<h3>Dövüş tarzı</h3><div class="classes">' +
        archetypes
          .map(([n, b, p], i) =>
            field(icon(p) + '<b>' + n + '</b><small>' + b + '</small>', 'role:' + i, i === origin),
          )
          .join('') +
        '</div>') +
    '<footer>' +
    (old ? btn('Vazgeç', 'discard', false, 'quiet') : '') +
    btn((old ? 'Kaydet' : 'Şehre gir') + ' ' + icon(7), 'create', false, 'gilt') +
    '</footer></section></div>';
}
function choose(a: string, i: number) {
  const input = $('charName');
  draft.name = input.value.replace(/[^\p{L} ]/gu, '').slice(0, 14);
  switch (a) {
    case 'look':
      if (names.includes(draft.name)) draft.name = names[i];
      draft.look = i;
      break;
    case 'style':
      draft.hair = i;
      break;
    case 'role':
      if (s.origin == null) draft.origin = i;
      break;
    case 'random':
      draft.look = rand(4);
      draft.hair = rand(3);
      if (s.origin == null) draft.origin = rand(3);
      draft.name = [
        ['Cassius', 'Ares', 'Demir'],
        ['Valeria', 'Diana', 'Ada'],
        ['Marcus', 'Zeno', 'Atlas'],
        ['Aelia', 'Luna', 'Defne'],
      ][draft.look][rand(3)];
      break;
    case 'discard':
      draft = null;
      return town();
    case 'create':
      if (!draft.name.trim() || draft.name !== input.value) {
        input.focus();
        return message('Adın 1–14 harften oluşmalı.');
      }
      if (s.origin == null) {
        s.origin = draft.origin;
        s.stat[s.origin]++;
        if (s.origin === 1) s.hp += 15;
      }
      s.look = draft.look;
      s.hair = draft.hair;
      s.name = draft.name.trim();
      s.created = true;
      if (!draft.old)
        record(s.name + ' arenaya ' + archetypes[s.origin][0].toLocaleLowerCase('tr') + ' olarak katıldı.');
      const fresh = !draft.old;
      draft = null;
      save();
      town();
      if (fresh) openPanel('hero');
      return;
    default:
      return;
  }
  creator();
}
const rand = (n: number) => Math.floor(Math.random() * n);
function item(n: number) {
  const dims = [
    [49, 36, 337, 326],
    [367, 34, 644, 326],
    [665, 25, 963, 326],
    [980, 13, 1280, 326],
    [1294, 0, 1619, 326],
    [60, 343, 285, 628],
    [323, 338, 619, 626],
    [645, 344, 966, 628],
    [966, 345, 1277, 626],
    [1277, 339, 1619, 633],
    [0, 664, 308, 936],
    [321, 683, 646, 915],
    [650, 678, 954, 911],
    [972, 643, 1284, 943],
    [1322, 664, 1574, 925],
  ][n];
  return '<span class="item rarity' + (n % 5) + '">' + spriteArt(dims, art.items, 1620, 970) + '</span>';
}
function spriteArt([x, y, r, b]: number[], sheet: string, w: number, h: number) {
  return (
    '<svg class="sprite" aria-hidden="true" viewBox="0 0 ' +
    (r - x) +
    ' ' +
    (b - y) +
    '"><svg width="' +
    (r - x) +
    '" height="' +
    (b - y) +
    '" overflow="hidden"><image x="-' +
    x +
    '" y="-' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" href="' +
    sheet +
    '"/></svg></svg>'
  );
}
function rack(t: number, bag = false) {
  let now = s.gear[t];
  return (
    '<div class="rack ' +
    (bag ? 'stored' : '') +
    '">' +
    gear[t]
      .map(([name, v], i) => {
        const current = now === i,
          own = s.owned[t].includes(i),
          cost = price(t, i),
          diff = v - gear[t][now][1];
        if ((bag && !own) || (!bag && !i)) return '';
        return (
          '<section class="goods tier' +
          i +
          (current ? ' equipped' : '') +
          '">' +
          equipment(t, i) +
          '<strong>' +
          name +
          '</strong>' +
          '<small>+' +
          v +
          ' ' +
          effects[t] +
          (t === 4 ? ' puan' : '') +
          (diff
            ? ' <b class="' + (diff > 0 ? 'pos' : 'neg') + '">(' + (diff > 0 ? '+' : '') + diff + ')</b>'
            : '') +
          '</small>' +
          btn(
            current ? 'Kuşanıldı' : own ? 'Kuşan' : coins(cost) + ' Satın al',
            'equip:' + t + ':' + i,
            current || (!own && s.gold < cost),
            current ? 'quiet' : '',
          ) +
          '</section>'
        );
      })
      .join('') +
    '</div>'
  );
}

export { item, spriteArt, rand, rack, hairNames, customize, draft, choose };
