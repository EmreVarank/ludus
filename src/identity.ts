import { s, record, save, gear, price, effects, onSale, leagueOf, league } from './rules';
import { tierOf } from './tiers';
import { plating, traits } from './tactics';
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
import { featureOptions, normalizeFeatures, playerOutfit, tones, tints } from './appearance';
import { preview } from './arena/preview.js';
import type { Features } from './model';
import { equipment } from './growth';

const archetypes: [string, string, number][] = [
  ['Saldırgan', '+2 saldırı', 0],
  ['Muhafız', '+15 can', 4],
  ['Avcı', '+%5 kritik', 2],
];
const names = ['Cassius', 'Valeria', 'Marcus', 'Aelia'];
const startingHair = [0,1,3,2];
const hairNames = names.map(() => ['Kısa', 'Topuz', 'Örgü', 'Kazıtılmış']);
let page = 0,
  rotation = 0;
let draft: {
  features: Features;
  look: number;
  hair: number;
  origin: number;
  name: string;
  old: boolean;
} | null = null;
function customize(old = false) {
  page = rotation = 0;
  draft = {
    features: { ...s.features },
    look: s.look,
    hair: s.hair,
    origin: s.origin ?? 0,
    name: s.name,
    old,
  };
  if (panel.open) {
    panel.close();
    document.body.append(notice);
  }
  clearTravel();
  creator();
}
function creator() {
  const { look, hair, origin, name, old, features } = draft;
  const scroll = world.querySelector('.forgeHero')?.scrollTop || 0;
  const focus = (document.activeElement as HTMLElement)?.dataset.do;
  const row = (key: keyof Features, label: string, colors?: string[]) => {
    const choices = featureOptions[key];
    return (
      '<h3>' +
      label +
      (colors ? ' · ' + choices[features[key]] : '') +
      '</h3><div class="tiles ' +
      (colors ? 'swatches' : '') +
      '">' +
      choices
        .map((v, i) =>
          field(
            colors
              ? '<span style="background:' + colors[i] + '"><span class="sr">' + v + '</span></span>'
              : v,
            key + ':' + i,
            i === features[key],
          ),
        )
        .join('') +
      '</div>'
    );
  };
  world.className = 'creation' + (page === 1 ? ' closeup' : '');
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
    '<section class="displayHero"><div class="modelFrame">' +
    fig(Math.min(hair, 2), look) +
    '</div>' +
    '<footer class="turn-model"><button data-do="turn:-1" aria-label="Sola döndür">‹</button><button data-do="turn:0">Önden</button><button data-do="turn:1" aria-label="Sağa döndür">›</button></footer></section>' +
    '<div class="createBox"><section class="forgeHero"><div class="flourish"><span>◆</span></div>' +
    '<h1>' +
    (old ? 'Gladyatörü düzenle' : 'Gladyatörünü yarat') +
    '</h1>' +
    '<label for="charName">Arena adı</label><div class="nameEdit"><input id="charName" maxlength="14" value="' +
    name +
    '" autocomplete="off" spellcheck="false" placeholder="İsim gir">' +
    '<button class="dice" data-do="random" title="Rastgele karakter" aria-label="Rastgele karakter"><svg width="28" height="28" viewBox="0 0 32 32" fill="currentColor"><g transform="rotate(15 16 16)"><rect x="4" y="4" width="24" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="10" r="2"/><circle cx="22" cy="10" r="2"/><circle cx="16" cy="16" r="2"/><circle cx="10" cy="22" r="2"/><circle cx="22" cy="22" r="2"/></g></svg></button></div>' +
    '<div class="creator-tabs">' +
    ['Kimlik', 'Yüz ve saç', 'Beden'].map((tab, i) => field(tab, 'page:' + i, i === page)).join('') +
    '</div>' +
    (page === 1
      ? row('face', 'Yüz hattı') +
        '<h3>Saç modeli</h3><div class="tiles cuts">' +
        hairNames[look].map((n, i) => field(n, 'style:' + i, i === hair)).join('') +
        '</div>' +
        row('tint', 'Saç rengi', tints) +
        row('beard', 'Sakal')
      : page === 2
        ? row('height', 'Boy') +
          row('build', 'Vücut yapısı') +
          row('tone', 'Ten rengi', tones) +
          '<small class="body-note">Güç ve canlılık arttıkça kasların ve gövden gelişir. Buradaki seçimler savaş puanlarını değiştirmez.</small>'
        : '<h3>Başlangıç görünümü</h3><div class="faces">' +
          names
            .map((n, i) =>
              field(
                '<span class="face">' +
                  fig(Math.min(hair, 2), i) +
                  '</span><span class="face-name">' +
                  n +
                  '</span>',
                'look:' + i,
                i === look,
              ),
            )
            .join('') +
          '</div>' +
          (old && s.origin != null
            ? '<p class="oldclass">' + archetypes[origin][0] + ' · ' + archetypes[origin][1] + '</p>'
            : '<h3>Dövüş tarzı</h3><div class="classes">' +
              archetypes
                .map(([n, b, p], i) =>
                  field(icon(p) + '<b>' + n + '</b><small>' + b + '</small>', 'role:' + i, i === origin),
                )
                .join('') +
              '</div>')) +
    '<footer>' +
    (old ? btn('Vazgeç', 'discard', false, 'quiet') : '') +
    btn((old ? 'Kaydet' : 'Şehre gir') + ' ' + icon(7), 'create', false, 'gilt') +
    '</footer>' +
    (old ? '' : '<button type="button" class="import-save" data-do="import-save">Yedekten yükle</button>') +
    '</section></div>';
  const view = playerOutfit(s, draft);
  view.gear[2] = 0;
  preview(
    world.querySelector('.modelFrame'),
    view,
    page === 1 ? 'face' : 'body',
    rotation,
    !s.calm && !matchMedia('(prefers-reduced-motion:reduce)').matches,
  );
  world.querySelectorAll('.faces .face').forEach((el, i) => {
    const variant = playerOutfit(s, { look: i, hair: startingHair[i], features: normalizeFeatures(undefined, i) });
    variant.gear[2] = 0;
    preview(el, variant, 'icon');
  });
  world.querySelector('.forgeHero').scrollTop = scroll;
  if (focus) world.querySelector<HTMLElement>('[data-do="' + focus + '"]')?.focus({ preventScroll: true });
}
function choose(a: string, i: number) {
  const input = $('charName');
  draft.name = input.value.replace(/[^\p{L} ]/gu, '').slice(0, 14);
  if (Object.hasOwn(featureOptions, a)) {
    draft.features[a as keyof Features] = i;
    return creator();
  }
  switch (a) {
    case 'page':
      page = i;
      rotation = 0;
      break;
    case 'turn':
      rotation = i ? rotation + (i * Math.PI) / 5 : -(page === 1 ? 0.14 : 0.34);
      break;
    case 'look':
      draft.features = normalizeFeatures({ height: draft.features.height, build: draft.features.build }, i);
      draft.hair = startingHair[i];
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
      draft.hair = rand(4);
      for (const k of Object.keys(featureOptions) as (keyof Features)[])
        draft.features[k] = rand(featureOptions[k].length);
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
      s.features = { ...draft.features };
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
          diff = v - gear[t][now][1],
          tier = tierOf(i);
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
          (tier ? '<em class="metal" style="--metal:' + tier.metal + '">' + tier.name + ' · ' + i + '. seviye</em>' : '') +
          '<small>+' +
          v +
          ' ' +
          effects[t] +
          (t === 4 ? ' puan' : '') +
          (diff
            ? ' <b class="' + (diff > 0 ? 'pos' : 'neg') + '">(' + (diff > 0 ? '+' : '') + diff + ')</b>'
            : '') +
          '</small>' +
          (plating[t][i] ? '<small class="trait">+' + plating[t][i] + ' zırh</small>' : '') +
          (!t && traits[i] ? '<small class="trait">' + traits[i] + '</small>' : '') +
          btn(
            current ? 'Kuşanıldı' : own ? 'Kuşan' : onSale(i, t) ? coins(cost) + ' Satın al' : league() < leagueOf(i) ? leagueOf(i) + '. ligde açılır' : 'Sana satmıyor',
            'equip:' + t + ':' + i,
            current || (!own && (s.gold < cost || !onSale(i, t))),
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
