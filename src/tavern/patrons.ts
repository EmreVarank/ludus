import { shunned } from '../karma.ts';
import type { StoryChoice } from '../model';
import { s, record, payoff, cost, possible, applyReward, habit, rival } from '../rules.ts';
import { seats } from './layout.ts';

type Tale = [text: string, first: StoryChoice, second: StoryChoice];
interface Patron {
  name: string;
  job: string;
  chat: string;
  open: Tale;
  /** The next meeting depends on the first answer. */
  after: [Tale, Tale];
}
// Saves refer to guests by position. Add new ones only at the end.
export const patrons: Patron[] = [
  {
    name: 'Decimus',
    job: 'Emekli lejyoner',
    chat: '',
    open: [
      'Otuz yıl lejyonda yürüdüm, dizlerim artık beni taşımıyor. Eve kadar bir kol lazım.',
      ['Evine götür', { love: 5, xp: 8 }, 'Yol boyunca eski seferlerini anlattı.'],
      ['Bir içki ısmarla', { gold: -4, fame: 6 }, 'Adını bütün salona duyurdu.'],
    ],
    after: [
      [
        'Beni eve götüren sendin! Sana lejyonun eski kalkan talimini göstereyim mi?',
        ['Göster usta', { xp: 22 }, 'Bastonuyla kalkanını üç kez yere düşürdü.'],
        ['Gençlere göster', { love: 6, fame: 3 }, 'Yarın avluda altı çırak onu bekliyor.'],
      ],
      [
        'Ismarladığın içkiyi unutmadım. Masadakiler seni soruyor, bir dövüşünü anlatsana.',
        ['Dövüşünü anlat', { fame: 12 }, 'Hikâyenin sonunda bardaklar havaya kalktı.'],
        ['Sözü ona bırak', { love: 5, xp: 6 }, 'Yıllar sonra ilk kez onu dinlediler.'],
      ],
    ],
  },
  {
    name: 'Varro',
    job: 'Şarap tüccarı',
    chat: 'Bu şarabın üzümü Vezüv’ün eteğinden. Bu kez doğru söylüyorum.',
    open: [
      'Fıçılara yanlış bağın adını yazdım. Ağzını açmazsan sana da pay var.',
      ['Payını al', { gold: 16, love: -5 }, 'Livia fıçıya uzun uzun baktı.'],
      ['Doğrusunu yazdır', { love: 6 }, 'Homurdandı ama etiketleri değiştirdi.'],
    ],
    after: [
      [
        'Livia etiketi fark etti. Zararı paylaşırsak adını hiç anmam.',
        ['Zararı paylaş', { gold: -10, love: 7 }, 'Livia fıçıyı sirke diye sattı, konu kapandı.'],
        ['Omuz silk', { love: -4 }, 'Adını ilk soran kişiye söyledi.'],
      ],
      [
        'Doğru etiketle daha çok sattım, inanır mısın? Bu senin hakkın.',
        ['Parayı kabul et', { gold: 24 }, 'Kesesini ilk kez gülerek açtı.'],
        ['Livia’ya fıçı bıraktır', { love: 8 }, 'O gece kimse içki parası ödemedi.'],
      ],
    ],
  },
  {
    name: 'Claudia',
    job: 'Lir çalgıcısı',
    chat: 'Kalabalık susunca iyi çaldığımı anlarım. Bu gece çok gürültülüler.',
    open: [
      'Yeni şarkımın son dizesi eksik. Arenaya çıkan insan ne hisseder?',
      ['Korkuyu anlat', { love: 5, xp: 6 }, 'Salon sustu. Kimse gülmedi.'],
      ['Zaferi anlat', { fame: 10 }, 'Nakaratı bütün masalar birlikte söyledi.'],
    ],
    after: [
      [
        'Korku şarkısı genç bir dövüşçüyü ağlattı. Senin için bir kavanoz merhem bıraktı.',
        ['Merhemi al', { salve: 1 }, 'Kapağına küçük bir lir çizilmiş.'],
        ['Ona geri yolla', { love: 6 }, 'Dövüşçü ilk maçına onunla çıktı.'],
      ],
      [
        'Zafer şarkın limanda söyleniyor. Kadehleri sen alırsan bir gece daha çalarım.',
        ['Kadehleri öde', { gold: -6, fame: 16 }, 'Sabah limanda adını ıslıkla çalıyorlardı.'],
        ['Bu gece dinlen', { love: 5 }, 'Lirini duvara astı ve ilk kez dinleyici oldu.'],
      ],
    ],
  },
  {
    name: 'Kaeso',
    job: 'Acemi gladyatör',
    chat: 'Bir gün senin gibi yürüyeceğim. Şimdilik kalkanı düz tutsam yeter.',
    open: [
      'Yarın ilk dövüşüm var. Ellerim titriyor, kılıcı bile tutamıyorum.',
      ['Nefesini çalıştır', { xp: 10, love: 4 }, 'Onuncu nefeste elleri durdu.'],
      ['Merhemini ver', { salve: -1, love: 9 }, 'Kavanozu göğsüne bastırdı.'],
    ],
    after: [
      [
        'Kazanamadım ama ayakta kaldım! Her darbeden önce nefesimi tuttum.',
        ['Birlikte çalış', { xp: 20 }, 'Akşama kadar kuklayı ikiye böldünüz.'],
        ['Adını duyur', { fame: 5, love: 5 }, 'Tribünde ilk kez biri onun adını bağırdı.'],
      ],
      [
        'Merhemin kolumu kurtardı. Bu benim ilk ücretim, yarısı senin.',
        ['Yarısını al', { gold: 20 }, 'Parayı iki eliyle uzattı.'],
        ['Kendine kalkan al', { love: 8, fame: 4 }, 'Yeni kalkanına senin işaretini boyattı.'],
      ],
    ],
  },
  {
    name: 'Marcus',
    job: 'Bağcı',
    chat: 'Yağmur gecikti. Asmalar da ben de gökyüzüne bakıyoruz.',
    open: [
      'Arabam şehir kapısında çamura saplandı. Üzümler sabaha kadar çürür.',
      ['Arabayı birlikte it', { xp: 10, love: 5 }, 'Tekerlek üçüncü denemede kurtuldu.'],
      ['Üzümü ucuza al', { gold: 14, love: -4 }, 'Çürümeden sattın. Marcus boş arabayla döndü.'],
    ],
    after: [
      [
        'Arabamı çamurdan çıkaran dostum! Hasattan sana da ayırdım.',
        ['Payını sat', { gold: 18 }, 'Pazarda bir saatte tükendi.'],
        ['Salona dağıt', { love: 7, fame: 4 }, 'Livia salkımları her masaya paylaştırdı.'],
      ],
      [
        'Üzümlerimi iki katına satmışsın. O arabada tohum param vardı.',
        ['Farkı geri ver', { gold: -14, love: 9 }, 'Parayı saymadan cebine koydu ve elini sıktı.'],
        ['Pazarlık böyledir', { love: -6 }, 'Bardağını alıp başka masaya geçti.'],
      ],
    ],
  },
  {
    name: 'Fulvia',
    job: 'Baharat tüccarı',
    chat: 'Kokuyu alıyor musun? Tarçın. Bir avucu senin kılıcından pahalı.',
    open: [
      'Şu kasayı limana indirecek biri lazım. İçinde ne olduğunu sorma.',
      ['Sormadan taşı', { gold: 22, love: -4 }, 'Liman bekçisi arkandan bir not aldı.'],
      ['Kasayı açtır', { love: 5, fame: 3 }, 'Kaçak safran çıktı. Vergisini hemen ödedi.'],
    ],
    after: [
      [
        'Bekçi seni soruyormuş. Yine de bir kasa daha var, aynı ücretle.',
        ['Bekçiye anlat', { gold: -8, love: 9 }, 'Cezayı ödedin, kaydın silindi.'],
        ['Bir kasa daha taşı', { gold: 24, love: -8 }, 'Bu kez bekçi adını da yazdı.'],
      ],
      [
        'Sayende dürüst bir işim oldu. Kokusu güzel, kazancı az.',
        ['Safranlı merhem al', { salve: 1 }, 'Rengi altın gibi, kokusu daha da iyi.'],
        ['Dükkânını öv', { love: 5, fame: 5 }, 'Ertesi sabah tezgâhının önü doluydu.'],
      ],
    ],
  },
  {
    name: 'Drusus',
    job: 'Zar oyuncusu',
    chat: 'Şans mı? Şans, parası bitmeyen adamın lafıdır.',
    open: [
      'Zarlarım hileli. Şu saf köylünün kesesini birlikte boşaltalım mı?',
      ['Ortak ol', { gold: 18, love: -6 }, 'Köylü boş kesesine bakıp sessizce çıktı.'],
      ['Zarları ateşe at', { love: 6, fame: 4 }, 'Kurşun eriyince herkes hileyi gördü.'],
    ],
    after: [
      [
        'Köylü kardeşiyle geri gelmiş, kapıda bekliyorlar. Ne yapıyoruz?',
        ['Parayı geri ver', { gold: -16, love: 10 }, 'Köylü paranı aldı, kardeşi yumruğunu indirdi.'],
        ['Arka kapıdan çık', { xp: 8, love: -5 }, 'İyi koştun ama sokak seni gördü.'],
      ],
      [
        'Zarsız kalınca iş buldum. Fırında un taşıyorum, sırtım ağrıyor ama uyuyorum.',
        ['Ekmeğini bölüş', { love: 4, xp: 8 }, 'İlk ekmeği hâlâ sıcaktı.'],
        ['Masalara tanıt', { fame: 8 }, 'Eski kurbanları bile elini sıktı.'],
      ],
    ],
  },
  {
    name: 'Gaius',
    job: 'Balıkçı',
    chat: 'Deniz bugün düz. Düz denizden korkarım, bir şey saklıyordur.',
    open: [
      'Ağım yırtıldı, gözlerim de iğneyi seçmiyor. Genç parmaklar lazım.',
      ['Ağı onar', { xp: 9, love: 5 }, 'Yirmi düğüm attın, on dokuzu tuttu.'],
      ['Yeni ağ al', { gold: -12, love: 10 }, 'Yeni ağı omzuna aldı, konuşamadı.'],
    ],
    after: [
      [
        'Onardığın ağ koca bir orkinos çekti! Tekneye zor sığdırdık.',
        ['Satışa ortak ol', { gold: 20 }, 'Balık pazarında gördükleri en büyük orkinostu.'],
        ['Mahalleyi doyur', { love: 8 }, 'O akşam bütün sokak balık koktu.'],
      ],
      [
        'Yeni ağla torunum da denize açıldı. Gel, bizimle kürek çek, kolların güçlensin.',
        ['Küreğe geç', { xp: 22 }, 'Ellerin su topladı, omuzların açıldı.'],
        ['Torununu öv', { love: 5, fame: 3 }, 'Yaşlı adam bütün gece gülümsedi.'],
      ],
    ],
  },
  {
    name: 'Sabina',
    job: 'Şifacı',
    chat: 'Yaranı temiz suyla yıka. Gladyatörlerin yarısı bunu bilmez.',
    open: [
      'Ateşi çıkan bir çocuk için merhem arıyorum. Hamamda da kalmamış.',
      ['Merhemini ver', { salve: -1, love: 10 }, 'Teşekkür etmeden koştu. Haklıydı.'],
      ['Flora’ya haber sal', { love: 3, fame: 2 }, 'Flora gece yarısı kapıyı çaldı.'],
    ],
    after: [
      [
        'Merhem verdiğin çocuk bu sabah koşuyordu. Sana bir borcum var.',
        ['Yeni merhem iste', { salve: 2 }, 'İki kavanoz, ikisi de taze.'],
        ['Borcunu sil', { love: 6, fame: 5 }, 'Çocuğun annesi adını duayla anıyor.'],
      ],
      [
        'Flora yetişti, çocuk iyi. Sen haber vermesen geç kalacaktım.',
        ['Tarifini öğren', { salve: 1 }, 'Balmumu, zeytinyağı ve biraz sabır.'],
        ['Gece nöbetini al', { xp: 12, love: 4 }, 'Sabaha karşı ateş tamamen düştü.'],
      ],
    ],
  },
  {
    name: 'Tullus',
    job: 'Vergi memuru',
    chat: 'İnsanlar beni görünce susar. Alıştım, defterim konuşur.',
    open: [
      'Livia’nın defterinde üç fıçı eksik. Ne gördüğünü söylersen ödülün var.',
      ['Livia’yı ele ver', { gold: 20, love: -8 }, 'Livia cezayı ödedi. Artık sana pahalı satıyor.'],
      ['Livia’ya kefil ol', { love: 6 }, 'Livia duydu. Sofrası sana artık daha ucuz.'],
    ],
    after: [
      [
        'İyi iş çıkardın. Livia’nın dosyası hâlâ bende. Listede sırada Bruno var.',
        ['Dosyayı kapat', { gold: -10, love: 10 }, 'Livia parasını geri aldı ve seni affetti.'],
        ['Bruno’yu da söyle', { gold: 24, love: -10 }, 'Demirci ocağını o gün erken söndürdü.'],
      ],
      [
        'Kefilliğin doğru çıktı. Fıçıları ben yanlış saymışım.',
        ['Özrünü kabul et', { love: 3, fame: 5 }, 'Defterinden bir sayfa koparıp yaktı.'],
        ['İçki ısmarlat', { fame: 9 }, 'Bir vergi memurunun ilk ısmarladığı içkiydi.'],
      ],
    ],
  },
];
const picks = (i: number) => s.tavern?.picks[i] ?? [];

/** Today's story of a guest, or null when there is only small talk. */
export function scene(i: number) {
  const made = picks(i);
  // Strangers keep away from a villain. Those who already know the hero still talk.
  if (!made.length && shunned(s.love)) return null;
  if (!patrons[i] || made.length > 1 || (made.length && s.tavern.days[i] >= s.day)) return null;
  const [text, ...choices] = made.length ? patrons[i].after[made[0]] : patrons[i].open;
  return {
    text,
    choices: (choices as StoryChoice[]).map(([label, effect]) => ({
      label,
      cost: cost({ ...effect, energy: -1 }),
      possible: s.energy > 0 && possible(effect),
    })),
  };
}
/** Applies an answer once. Returns what the guest says next. */
export function answer(i: number, pick: number) {
  const now = scene(i);
  if (!now?.choices[pick]?.possible) return null;
  const made = picks(i),
    tale = made.length ? patrons[i].after[made[0]] : patrons[i].open;
  const [label, effect, outcome] = tale[pick + 1] as StoryChoice;
  s.energy--;
  const leveled = applyReward(effect);
  s.tavern ??= { picks: [], days: [] };
  while (s.tavern.picks.length <= i) {
    s.tavern.picks.push([]);
    s.tavern.days.push(0);
  }
  s.tavern.picks[i].push(pick);
  s.tavern.days[i] = s.day;
  record(patrons[i].name + ' · ' + label + ' · ' + outcome + ' ' + payoff(effect));
  return { outcome, change: payoff(effect), leveled };
}
/** Free small talk. The veteran shares only what every spectator can learn about the next rival. */
export function idle(i: number) {
  if (i === 0) return rival().name + ' için sana şunu söyleyeyim. ' + habit();
  if (shunned(s.love)) return 'Benden uzak dur. Başımı belaya sokmak istemiyorum.';
  if (s.love <= -8) return 'Hakkında anlatılanları duydum. Bardağıma yakın durma.';
  if (s.fame >= 80 && i % 2) return s.name + '! Dün tribündeydim, hâlâ sesim kısık.';
  return patrons[i].chat;
}
const taxed = 9;
/** Livia remembers who stood by her when the tax collector came. */
export function mealPrice() {
  const [first, second] = picks(taxed);
  return first === 1 ? 8 : first === 0 && second !== 0 ? 14 : 10;
}
export interface Guest {
  patron: number;
  seat: number;
}
/** Fills the room at random. Guests who already sit keep their place. */
export function seatGuests(count: number, present: Guest[] = [], random = Math.random): Guest[] {
  const guests = present.slice();
  const draw = (total: number, taken: number[]) => {
    const free = Array.from({ length: total }, (_, i) => i).filter((i) => !taken.includes(i));
    return free[Math.floor(random() * free.length)];
  };
  while (guests.length < Math.min(count, patrons.length, seats.length))
    guests.push({
      patron: draw(patrons.length, guests.map((g) => g.patron)),
      seat: draw(seats.length, guests.map((g) => g.seat)),
    });
  return guests;
}
/** Everyone who comes today, in order of arrival. Leaving and coming back never reshuffles them. */
export function guestsOfDay(count: number): Guest[] {
  let seed = s.day * 7919 + 17;
  for (const letter of s.name) seed = (seed * 31 + letter.charCodeAt(0)) % 2147483647;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 4; i++) random();
  return seatGuests(count, [], random);
}
