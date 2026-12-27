import { shunned } from '../karma.ts';
import type { StoryChoice } from '../model';
import { fee, tie, touch, s, record, payoff, cost, possible, applyReward, habit, rival } from '../rules.ts';
import { firm, told } from '../ties.ts';
import type { PersonKey } from '../people.ts';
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
      ['Evine götür', { love: 5, xp: 8 }, 'Yol boyunca eski seferlerini anlattı.', { decimus: 1 }],
      ['Bir içki ısmarla', { gold: -4, fame: 6, love: 2 }, 'Adını bütün salona duyurdu.', { decimus: 1 }],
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
        ['Sözü ona bırak', { love: 5, xp: 6 }, 'Yıllar sonra ilk kez onu dinlediler.', { decimus: 1 }],
      ],
    ],
  },
  {
    name: 'Varro',
    job: 'Şarap tüccarı',
    chat: 'Bu şarabın üzümü Vezüv’ün eteğinden. Bu kez doğru söylüyorum.',
    open: [
      'Fıçılara yanlış bağın adını yazdım. Ağzını açmazsan sana da pay var.',
      ['Payını al', { gold: 16, love: -5 }, 'Livia fıçıya uzun uzun baktı.', { livia: -1, varro: 1 }],
      ['Doğrusunu yazdır', { love: 6 }, 'Homurdandı ama etiketleri değiştirdi.', { livia: 1 }],
    ],
    after: [
      [
        'Livia etiketi fark etti. Parasını geri vereceğim ama yarısına gücüm yetiyor.',
        ['Zararı paylaş', { gold: -10, love: 7 }, 'Livia parasını eksiksiz aldı, konu kapandı.', { livia: 1, varro: 1 }],
        ['Omuz silk', { love: -4 }, 'Payın sende kaldı. Varro adını ilk soran kişiye söyledi.', { livia: -1, varro: -1 }],
      ],
      [
        'Doğru etiketle daha çok sattım, inanır mısın? Bu senin hakkın.',
        ['Parayı kabul et', { gold: 24 }, 'Kesesini ilk kez gülerek açtı.'],
        ['Livia’ya fıçı bıraktır', { love: 8 }, 'O gece kimse içki parası ödemedi.', { livia: 1 }],
      ],
    ],
  },
  {
    name: 'Claudia',
    job: 'Lir çalgıcısı',
    chat: 'Kalabalık susunca iyi çaldığımı anlarım. Bu gece çok gürültülüler.',
    open: [
      'Yeni şarkımın son dizesi eksik. Arenaya çıkan insan ne hisseder?',
      ['Korkuyu anlat', { love: 5, xp: 6 }, 'Salon sustu. Kimse gülmedi.', { claudia: 1 }],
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
        ['Bu gece dinlen', { love: 5 }, 'Lirini duvara astı ve ilk kez dinleyici oldu.', { claudia: 1 }],
      ],
    ],
  },
  {
    name: 'Kaeso',
    job: 'Acemi gladyatör',
    chat: 'Bir gün senin gibi yürüyeceğim. Şimdilik kalkanı düz tutsam yeter.',
    open: [
      'Yarın ilk dövüşüm var. Ellerim titriyor, kılıcı bile tutamıyorum.',
      ['Nefesini çalıştır', { xp: 10, love: 4 }, 'Onuncu nefeste elleri durdu.', { kaeso: 1 }],
      ['Merhemini ver', { salve: -1, love: 9 }, 'Kavanozu göğsüne bastırdı.', { kaeso: 1 }],
    ],
    after: [
      [
        'Kazanamadım ama ayakta kaldım! Her darbeden önce nefesimi tuttum.',
        ['Birlikte çalış', { xp: 20 }, 'Akşama kadar kuklayı ikiye böldünüz.'],
        ['Adını duyur', { fame: 5, love: 5 }, 'Tribünde ilk kez biri onun adını bağırdı.', { kaeso: 1 }],
      ],
      [
        'Merhemin kolumu kurtardı. Bu benim ilk ücretim, yarısı senin.',
        ['Yarısını al', { gold: 20 }, 'Parayı iki eliyle uzattı.'],
        ['Kendine kalkan al', { love: 8, fame: 4 }, 'Yeni kalkanına senin işaretini boyattı.', { kaeso: 1 }],
      ],
    ],
  },
  {
    name: 'Marcus',
    job: 'Bağcı',
    chat: 'Yağmur gecikti. Asmalar da ben de gökyüzüne bakıyoruz.',
    open: [
      'Arabam şehir kapısında çamura saplandı. Üzümler sabaha kadar çürür.',
      ['Arabayı birlikte it', { xp: 10, love: 5 }, 'Tekerlek üçüncü denemede kurtuldu.', { marcus: 1 }],
      ['Üzümü ucuza al', { gold: 14, love: -4 }, 'Çürümeden sattın. Marcus boş arabayla döndü.', { marcus: -1 }],
    ],
    after: [
      [
        'Arabamı çamurdan çıkaran dostum! Hasattan sana da ayırdım.',
        ['Payını sat', { gold: 18 }, 'Pazarda bir saatte tükendi.'],
        ['Salona dağıt', { love: 7, fame: 4 }, 'Livia salkımları her masaya paylaştırdı.'],
      ],
      [
        'Üzümlerimi iki katına satmışsın. O arabada tohum param vardı.',
        ['Farkı geri ver', { gold: -14, love: 9 }, 'Parayı saymadan cebine koydu ve elini sıktı.', { marcus: 1 }],
        ['Pazarlık böyledir', { love: -6 }, 'Bardağını alıp başka masaya geçti.', { marcus: -1 }],
      ],
    ],
  },
  {
    name: 'Fulvia',
    job: 'Baharat tüccarı',
    chat: 'Kokuyu alıyor musun? Tarçın. Bir avucu senin kılıcından pahalı.',
    open: [
      'Şu kasayı limana indirecek biri lazım. İçinde ne olduğunu sorma.',
      ['Sormadan taşı', { gold: 22, love: -4 }, 'Liman bekçisi arkandan bir not aldı.', { fulvia: 1, tullus: -1 }],
      ['Kasayı açtır', { love: 5, fame: 3 }, 'Kaçak safran çıktı. Vergisini hemen ödedi.', { tullus: 1 }],
    ],
    after: [
      [
        'Bekçi seni soruyormuş. Yine de bir kasa daha var, aynı ücretle.',
        ['Bekçiye anlat', { gold: -8, love: 9 }, 'Cezayı ödedin, kaydın silindi.', { tullus: 1, fulvia: -1 }],
        ['Bir kasa daha taşı', { gold: 24, love: -8 }, 'Bu kez bekçi adını da yazdı.', { fulvia: 1, tullus: -1 }],
      ],
      [
        'Sayende dürüst bir işim oldu. Kokusu güzel, kazancı az.',
        ['Safranlı merhem al', { salve: 1 }, 'Rengi altın gibi, kokusu daha da iyi.'],
        ['Dükkânını öv', { love: 5, fame: 5 }, 'Ertesi sabah tezgâhının önü doluydu.', { fulvia: 1 }],
      ],
    ],
  },
  {
    name: 'Drusus',
    job: 'Zar oyuncusu',
    chat: 'Şans mı? Şans, parası bitmeyen adamın lafıdır.',
    open: [
      'Zarlarım hileli. Şu saf köylünün, Silvanus’un kesesini birlikte boşaltalım mı?',
      ['Ortak ol', { gold: 18, love: -6 }, 'Silvanus boş kesesine bakıp sessizce çıktı.', { drusus: 1, silvanus: -1 }],
      ['Zarları ateşe at', { love: 6, fame: 4 }, 'Kurşun eriyince herkes hileyi gördü.', { silvanus: 1 }],
    ],
    after: [
      [
        'Silvanus kardeşiyle geri gelmiş, kapıda bekliyorlar. Ne yapıyoruz?',
        ['Parayı geri ver', { gold: -16, love: 10 }, 'Silvanus parasını aldı, kardeşi yumruğunu indirdi.', { silvanus: 1 }],
        ['Arka kapıdan çık', { xp: 8, love: -5 }, 'İyi koştun ama sokak seni gördü.', { silvanus: -1 }],
      ],
      [
        'Zarsız kalınca iş buldum. Fırında un taşıyorum, sırtım ağrıyor ama uyuyorum.',
        ['Çuvallara omuz ver', { love: 4, xp: 8 }, 'Son çuvalı birlikte indirdiniz. Ekmeği hâlâ sıcaktı.', { drusus: 1 }],
        ['Hilesini alaya al', { fame: 14, love: -5 }, 'Bütün salon güldü. Drusus unlu önlüğünü toplayıp çıktı.', { drusus: -1 }],
      ],
    ],
  },
  {
    name: 'Gaius',
    job: 'Balıkçı',
    chat: 'Deniz bugün düz. Düz denizden korkarım, bir şey saklıyordur.',
    open: [
      'Ağım yırtıldı, gözlerim de iğneyi seçmiyor. Genç parmaklar lazım.',
      ['Ağı onar', { xp: 9, love: 5 }, 'Yirmi düğüm attın, on dokuzu tuttu.', { gaius: 1 }],
      ['Yeni ağ al', { gold: -12, love: 10 }, 'Yeni ağı omzuna aldı, konuşamadı.', { gaius: 1 }],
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
        ['Torununu öv', { love: 5, fame: 3 }, 'Yaşlı adam bütün gece gülümsedi.', { gaius: 1 }],
      ],
    ],
  },
  {
    name: 'Sabina',
    job: 'Şifacı',
    chat: 'Yaranı temiz suyla yıka. Gladyatörlerin yarısı bunu bilmez.',
    open: [
      'Ateşi çıkan bir çocuk için merhem arıyorum. Hamamda da kalmamış.',
      ['Merhemini ver', { salve: -1, love: 10 }, 'Teşekkür etmeden koştu. Haklıydı.', { sabina: 1 }],
      ['Flora’ya haber sal', { love: 3, fame: 2 }, 'Flora gece yarısı kapıyı çaldı.', { sabina: 1 }],
    ],
    after: [
      [
        'Merhem verdiğin çocuk bu sabah koşuyordu. Sana bir borcum var.',
        ['Yeni merhem iste', { salve: 2 }, 'İki kavanoz, ikisi de taze.'],
        ['Borcunu sil', { love: 6, fame: 5 }, 'Çocuğun annesi adını duayla anıyor.', { sabina: 1 }],
      ],
      [
        'Flora yetişti, çocuk iyi. Sen haber vermesen geç kalacaktım.',
        ['Tarifini öğren', { salve: 1 }, 'Balmumu, zeytinyağı ve biraz sabır.'],
        ['Gece nöbetini al', { xp: 12, love: 4 }, 'Sabaha karşı ateş tamamen düştü.', { sabina: 1 }],
      ],
    ],
  },
  {
    name: 'Tullus',
    job: 'Vergi memuru',
    chat: 'İnsanlar beni görünce susar. Alıştım, defterim konuşur.',
    open: [
      'Livia’nın defterinde üç fıçı eksik. Ne gördüğünü söylersen ödülün var.',
      ['Livia’yı ele ver', { gold: 20, love: -8 }, 'Livia cezayı ödedi. Artık sana pahalı satıyor.', { livia: -1, tullus: 1 }],
      ['Livia’ya kefil ol', { love: 6 }, 'Livia duydu. Sofrası sana artık daha ucuz.', { livia: 1 }],
    ],
    after: [
      [
        'İyi iş çıkardın. Livia’nın dosyası hâlâ bende. Listede sırada Bruno var.',
        ['Livia’nın cezasını öde', { gold: -10, love: 10 }, 'Livia parasını geri aldı ve seni affetti.', { livia: 1 }],
        ['Bruno’yu da söyle', { gold: 24, love: -10 }, 'Demirci ocağını o gün erken söndürdü.', { bruno: -1, tullus: 1 }],
      ],
      [
        'Kefilliğin doğru çıktı. Fıçıları ben yanlış saymışım.',
        ['Özrünü kabul et', { love: 3, fame: 5 }, 'Defterinden bir sayfa koparıp yaktı.', { tullus: 1 }],
        ['İçki ısmarlat', { fame: 9 }, 'Bir vergi memurunun ilk ısmarladığı içkiydi.'],
      ],
    ],
  },
  {
    name: 'Corvus',
    job: 'Bahisçi',
    chat: 'Herkes kahramanı sever. Ben oranı severim.',
    open: [
      'Kaeso yarın kuma çıkıyor. Kalkanının kayışını gevşet, kazancı bölüşelim.',
      ['Kayışı gevşet', { gold: 26, love: -8 }, 'Kayış ilk darbede koptu. Kaeso kumda kalkansız kaldı.', { kaeso: -1, corvus: 1 }],
      ['Kaeso’yu uyar', { love: 6, xp: 6 }, 'Kaeso kayışı iki kez bağladı. Corvus o gece kaybetti.', { kaeso: 1, corvus: -1 }],
    ],
    after: [
      [
        'Kaeso kopan kayışı elinden bırakmıyor, birinden şüpheleniyor. Benim aklımda yeni bir oyun var.',
        ['Kaeso’ya itiraf et', { gold: -18, love: 10 }, 'Yeni kalkanının parasını ödedin. Yüzüne ancak o zaman baktı.', { kaeso: 1 }],
        ['Yeni oyuna gir', { gold: 30, love: -9 }, 'Bu kez Boran’ın kılıcını körelttin. Corvus kesesini zor bağladı.', { boran: -1, corvus: 1 }],
      ],
      [
        'O gece her şeyimi kaybettim. Alacaklılar kapıda, kızım evde bekliyor. Haklıydın ama halim bu.',
        ['Borcuna yardım et', { gold: -14, love: 9 }, 'Bahis defterini ateşe attı. Sabah limanda iş aradı.', { corvus: 1 }],
        ['Alacaklılara yerini sat', { gold: 24, love: -7 }, 'Onu arka kapıda yakaladılar. Kızı bütün gece bekledi.', { corvus: -1 }],
      ],
    ],
  },
  {
    name: 'Prisca',
    job: 'Dokumacı',
    chat: 'Her düğümün bir ucu vardır. Sabırlı olan bulur.',
    open: [
      'Ev sahibim kirayı ikiye katladı. Beni çıkarsın diye kapıma adam arıyormuş, iyi de para veriyormuş.',
      ['Prisca’nın yanında dur', { love: 6, xp: 8 }, 'Ev sahibi seni görünce sesini alçalttı. Kira eskisi gibi kaldı.', { prisca: 1 }],
      ['O işi sen al', { gold: 26, love: -8 }, 'Kapıyı sen tuttun. Dokuma tezgâhı yağmurda kaldı.', { prisca: -1 }],
    ],
    after: [
      [
        'Sayende evim de tezgâhım da yerinde. Sana kalın bir pelerin dokudum.',
        ['Pelerini sat', { gold: 22 }, 'Pazarda ilk bakan aldı. Dikişine kimse kusur bulamadı.'],
        ['Üşüyen birine ver', { love: 7 }, 'Pelerin o gece köprünün altında birini sıcak tuttu.'],
      ],
      [
        'Kapımı tutan sendin. Tezgâhım çürüdü, şimdi Livia’nın ahırında uyuyorum.',
        ['Yeni tezgâh al', { gold: -20, love: 10 }, 'İlk dokuduğu kumaşı Livia’nın kapısına astı.', { prisca: 1 }],
        ['Haline gül', { fame: 12, love: -7 }, 'Birkaç sarhoş seninle güldü. Prisca başını çevirmedi.', { prisca: -1 }],
      ],
    ],
  },
];
const picks = (i: number) => s.tavern?.picks[i] ?? [];
const feels = (i: number) => tie(patrons[i].name.toLowerCase() as PersonKey);

/** Today's story of a guest, or null when there is only small talk. */
export function scene(i: number) {
  const made = picks(i);
  // Strangers keep away from a villain. Those who already know the hero still talk.
  if (!made.length && shunned(s.love) && patrons[i] && feels(i) <= 0) return null;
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
  const [label, effect, outcome, who] = tale[pick + 1] as StoryChoice;
  s.energy--;
  const leveled = applyReward(effect);
  touch(who);
  s.tavern ??= { picks: [], days: [] };
  while (s.tavern.picks.length <= i) {
    s.tavern.picks.push([]);
    s.tavern.days.push(0);
  }
  s.tavern.picks[i].push(pick);
  s.tavern.days[i] = s.day;
  record(patrons[i].name + ' · ' + label + ' · ' + outcome + ' ' + payoff(effect));
  return { outcome, change: payoff(effect), leveled, felt: told(who).join(' · ') };
}
/** Free small talk. The veteran shares only what every spectator can learn about the next rival. */
export function idle(i: number) {
  if (i === 0) return rival().name + ' için sana şunu söyleyeyim. ' + habit();
  if (feels(i) < 0) return 'Sana söyleyecek sözüm yok. Ne yaptığını biliyorsun.';
  if (feels(i) >= firm) return s.name + '! Gel, yanıma otur. Senin yerin hep hazır.';
  if (shunned(s.love)) return 'Benden uzak dur. Başımı belaya sokmak istemiyorum.';
  if (s.love <= -8) return 'Hakkında anlatılanları duydum. Bardağıma yakın durma.';
  if (s.fame >= 80 && i % 2) return s.name + '! Dün tribündeydim, hâlâ sesim kısık.';
  return patrons[i].chat;
}
const taxed = 9;
/** Livia remembers who stood by her when the tax collector came: 1 yes, -1 no. */
export function taxDay() {
  const [first, second] = picks(taxed);
  return first === 1 ? 1 : first === 0 && second !== 0 ? -1 : 0;
}
// Her feelings about it take or give the last coin.
export const mealPrice = () => fee('livia', [13, 10, 9][taxDay() + 1]);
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
