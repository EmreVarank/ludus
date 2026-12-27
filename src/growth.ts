import { cinemaMarkup } from './cinema';
import type { PersonKey } from './people';
import { firm } from './ties';
import { place, shunned, side, steps } from './karma';
import {
  s,
  tie,
  audience,
  gatePay,
  publicMood,
  goodwill,
  gear,
  categories,
  levelNeed,
  power,
  armor,
  maxPlate,
  maxHp,
  crit,
  maxEnergy,
  save,
  seats,
  perkPoints,
  isNight,
} from './rules';
import { icon, fig, meter, btn, active, town, openPanel, armorTab } from './game';
import { item, spriteArt } from './identity';
import { art } from './art';
const skillList: [string, string, number, number][] = [
  ['Güç', 'Her vuruşa +2 temel saldırı', 0, 999],
  ['Canlılık', '+15 azami can', 1, 999],
  ['Çeviklik', '+5 puan kritik ihtimali', 2, 10],
  ['Saldırı', 'Ağır vuruşa +4, karşı saldırıya +2', 3, 999],
  ['Savunma', 'Delici olmayan darbeye −1 hasar', 4, 999],
  ['Karizma', 'Ekipmanda %3 indirim, vardiyada +2 altın', 10, 10],
  ['Dayanıklılık', 'Güne +1 enerjiyle başla', 14, 6],
  ['Büyü', 'Ay Işığı açılır. Her puan +5 hasar, +4 iyileşme', 13, 15],
];
let pending = Array(8).fill(0);
const leftPoints = () => s.points - pending.reduce((x, y) => x + y, 0);
function reputation() {
  return (
    '<div class="reputation"><section>' +
    icon(13) +
    '<div><b>' +
    s.fame +
    ' şöhret</b><small>' +
    audience().toLocaleString('tr-TR') +
    ' seyirci · Zaferde +' +
    gatePay() +
    ' altın</small></div></section><section>' +
    karma() +
    '</section></div>'
  );
}
const bargain = (deal: number) => (deal > 0 ? 'Esnaftan %' + deal + ' indirim' : deal < 0 ? 'Esnaftan %' + -deal + ' zam' : '');
/** The bar between evil and good. */
export function karma() {
  const way = side(s.love);
  return (
    '<div class="karma' +
    (way ? (way > 0 ? ' good' : ' evil') : '') +
    '"><b>' +
    publicMood() +
    '</b><small>' +
    (s.love ? (s.love > 0 ? 'İyilik ' : 'Kötülük ') + Math.abs(s.love) : 'Ne iyi ne kötü') +
    (goodwill() ? ' · ' + (goodwill() > 0 ? '%' + goodwill() + ' indirim' : '%' + -goodwill() + ' zam') : '') +
    '</small><i class="scale" aria-hidden="true"><i style="left:' +
    place(s.love).toFixed(1) +
    '%"></i></i></div>'
  );
}
/** Every step of the line and what it brings, with the player's own place marked. */
export function ladder() {
  const now = side(s.love);
  return (
    '<ol class="karma-steps">' +
    steps
      .toReversed()
      .map((one) => {
        const inherited = one.side < 0 ? steps.filter((o) => o.side > one.side && o.side < 0) : steps.filter((o) => o.side < one.side && o.side > 0);
        // A harsher refusal or a larger purse replaces the milder one.
        const kept = inherited.flatMap((o) => o.perks).filter((p) => !/satılmaz|kapı parası/.test(p));
        return (
          '<li class="' +
          (one.side > 0 ? 'good' : one.side < 0 ? 'evil' : '') +
          (one.side === now ? ' here' : '') +
          '"><b>' +
          one.name +
          '</b><em>' +
          (one.side ? one.from + ' ' + (one.side > 0 ? 'iyilik' : 'kötülük') : 'Başlangıç') +
          '</em><small>' +
          ([bargain(one.deal), ...one.perks, ...kept].filter(Boolean).join(' · ') || 'Herkes seni tartıyor.') +
          '</small></li>'
        );
      })
      .join('') +
    '</ol>'
  );
}
function paperDoll() {
  const slot = (t: number) =>
    '<button class="wear" data-do="' +
    (s.gear[t] || !t ? 'bag' : 'tab:' + t) +
    '" title="' +
    gear[t][s.gear[t]][0] +
    '">' +
    (t > 0 && !s.gear[t] ? '<i>+</i>' : equipment(t, s.gear[t])) +
    '<small>' +
    categories[t] +
    '</small></button>';
  return (
    '<div class="paper"><div>' +
    [2, 1, 4].map(slot).join('') +
    '</div><div class="doll">' +
    fig(Math.min(2, s.hair)) +
    '</div><div>' +
    [0, 3, 5].map(slot).join('') +
    '</div></div>'
  );
}
function sheet() {
  const free = leftPoints(),
    used = s.points - free;
  return (
    '<div class="sheet"><section class="glad">' +
    paperDoll() +
    meter(s.xp, levelNeed(), 'xp', 'Tecrübe') +
    '<small>Tecrübe · Seviye ' +
    s.level +
    '</small><div class="combatStats"><b>' +
    power() +
    ' saldırı</b><b>' +
    armor() +
    ' savunma</b><b>' +
    maxPlate() +
    ' zırh</b><b>' +
    maxHp() +
    ' can</b><b>%' +
    crit() +
    ' kritik</b></div>' +
    btn('Görünümü düzenle', 'edit', false, 'quiet') +
    '</section>' +
    '<section class="abilities"><div class="points"><strong>Özellikler</strong><b>' +
    free +
    ' puan</b></div>' +
    skillList
      .map(
        ([name, effect, ic, limit], i) =>
          '<div class="ability">' +
          icon(ic) +
          '<div><strong>' +
          name +
          '</strong><small>' +
          effect +
          '</small></div>' +
          '<button data-do="less:' +
          i +
          '" aria-label="' +
          name +
          ' azalt" ' +
          (!pending[i] ? 'disabled' : '') +
          '>−</button><b class="' +
          (pending[i] ? 'pos' : '') +
          '">' +
          (s.stat[i] + pending[i]) +
          '</b>' +
          '<button data-do="more:' +
          i +
          '" aria-label="' +
          name +
          ' artır" ' +
          (!free || s.stat[i] + pending[i] >= limit ? 'disabled' : '') +
          '>+</button></div>',
      )
      .join('') +
    (used
      ? '<footer>' +
        btn('Geri al', 'undo', false, 'quiet') +
        btn('Uygula · ' + used + ' puan', 'confirmStats') +
        '</footer>'
      : '<small>' +
        (s.points ? 'Puanları dağıt, ardından uygula.' : 'Her seviye 2 özellik puanı verir.') +
        '</small>') +
    '</section></div>' +
    reputation() +
    '<footer>' +
    btn('Çanta', 'bag') +
    btn('Dövüş yolları' + (perkPoints() ? ' · ' + perkPoints() : ''), 'paths') +
    btn('Talim Alanı', 'train') +
    '</footer>'
  );
}
function assign(a: string, i: number) {
  if (active !== 'hero') return;
  if (a === 'more' && leftPoints() > 0 && s.stat[i] + pending[i] < skillList[i][3]) pending[i]++;
  if (a === 'less' && pending[i]) pending[i]--;
  if (a === 'undo') pending.fill(0);
  if (a === 'confirmStats') {
    const old = maxHp(),
      energyBefore = maxEnergy();
    s.points = leftPoints();
    s.stat = s.stat.map((v, i) => v + pending[i]);
    pending.fill(0);
    s.hp += maxHp() - old;
    s.energy += maxEnergy() - energyBefore;
    save();
    town();
  }
  openPanel('hero', true);
}
function equipment(t: number, i: number) {
  if (i > (t < 2 ? 4 : 2)) {
    const x = t * 240,
      y = (i - 3) * 240;
    return '<span class="item">' + spriteArt([x, y, x + 240, y + 240], art.finery, 1440, 1200) + '</span>';
  }
  if (t < 2) return item(i + 5 * t);
  if (!i) return '';
  let x = (t - 2) * 443.5,
    y = (i - 1) * 443.5;
  return '<span class="item">' + spriteArt([x, y, x + 443.5, y + 443.5], art.relics, 1774, 887) + '</span>';
}
function tabs() {
  return (
    '<div class="armorTabs">' +
    categories
      .slice(1)
      .map(
        (n, k) =>
          '<button class="tile ' +
          (armorTab === k + 1 ? 'selected' : '') +
          '" data-do="tab:' +
          (k + 1) +
          '">' +
          equipment(k + 1, s.gear[k + 1] || 1) +
          n +
          '</button>',
      )
      .join('') +
    '</div>'
  );
}
function crowdArt() {
  const p = seats(),
    left = 31 - Math.min(31, p * 0.31);
  return (
    '<div class="stands" aria-hidden="true"><div style="clip-path:inset(0 ' +
    left +
    '% 0 ' +
    left +
    '%);opacity:' +
    (p ? 1 : 0) +
    '"></div></div>'
  );
}
const venues: Record<string, [number, string, string]> = {
  tavern: [0, 'Livia', 'Yolcular limandan yeni geldi. Bir tabak daha koyayım mı?'],
  barber: [1, 'Milo', 'Tribünün en arka sırasından bile seni tanısınlar.'],
  bath: [2, 'Flora', 'Sıcak su hazır. Yaralarına da biraz lavanta iyi gelir.'],
  train: [3, 'Titus', 'Gözün hedefte, nefesin sakin. Yayı aceleyle bırakma.'],
  weapon: [4, 'Bruno', 'Avucuna oturan bir kabza bazen çelikten önemlidir.'],
  armor: [5, 'Rufus', 'Tam vaktinde geldin. Şu parçayı bir dene bakalım.'],
};
function storefront(id: string, revisit: boolean) {
  const [, n, line] = venues[id];
  const own = tie(n.toLowerCase() as PersonKey);
  let quote = line;
  if (own <= -firm) quote = 'Yüzün var da mı geldin? Bana yaptığını unutmadım.';
  else if (own < 0) quote = 'Sana kırgınım. Yine de tezgâhım açık.';
  else if (own >= firm) quote = s.name + ', dostum! Ne konuşurlarsa konuşsunlar, ben seni bilirim.';
  else if (shunned(s.love)) quote = 'Ne alacaksan al, çabuk ol. Seninle görünmek istemiyorum.';
  else if (side(s.love) < 0) quote = 'Meydan senin yaptıklarını konuşuyor. Sana güvenmem için zaman lazım.';
  else if (side(s.love) >= 2) quote = s.name + '! Mahallenin kapısı sana her zaman açık.';
  else if (s.fame >= 80) quote = 'Dışarıdaki kalabalığı duydun mu? Hepsi seni görmek için geldi!';
  else if (id === 'tavern' && isNight()) quote = 'Gecenin son sofrasını kurduk. Sana da yer var.';
  return (
    '<section class="storefront">' +
    cinemaMarkup(id, n) +
    '<div class="greet"><b>' +
    n +
    '</b><span>“' +
    quote +
    '”</span></div></section>'
  );
}

export { sheet, equipment, reputation, venues, pending, tabs, paperDoll, storefront, crowdArt, assign };
