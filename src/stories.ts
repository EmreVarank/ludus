import type { StoryChoice, Reward } from './model';
import { s, signed, gain, record, save } from './rules';
import { icon, active, town, openPanel } from './game';
import { reputation } from './growth';

const tales: [string, string, number, ...StoryChoice[]][] = [
  [
    'Kayıp kese',
    'Çeşmenin kenarında dolu bir kese buldun. Bir kumaş tüccarı telaşla tezgâhının altını arıyor.',
    12,
    ['Sahibini bul', { fame: 10, love: 6 }, 'Tüccar seni hanına davet etti.'],
    ['Keseyi sakla', { gold: 18, love: -5 }, 'Bir çırak parayı cebine koyduğunu gördü.'],
  ],
  [
    'Köprüdeki yük',
    'Tüccar, “Kesemi kurtardın. Şimdi şu kumaşları birlikte limana indirelim mi?” diye sesleniyor.',
    10,
    ['Kervana katıl', { gold: 32, energy: -1, love: 3 }, 'Yol boyunca bütün liman adını duydu.'],
    ['Ücreti yoksullara bırak', { love: 7, fame: 5 }, 'Pazarın çocuklarına kışlık kumaş dağıtıldı.'],
  ],
  [
    'Sessiz tanık',
    'Kese meselesini bilen çırak seni durdurdu. “O para annemin bir aylık emeğiydi.”',
    11,
    ['Parayı geri ver', { gold: -18, love: 7 }, 'Çırak başını salladı. Borç kapandı.'],
    ['Hiçbir şey söyleme', { love: -6 }, 'Esnaf sana sırtını döndü.'],
  ],
  [
    'Sakat rakip',
    'Çırak bir gladyatör bileğini burktu. Birazdan onunla aynı seçmelere gireceksin.',
    1,
    ['Merhemini paylaş', { salve: -1, love: 8, fame: 4 }, 'Rakibin iyileşti. Adını antrenörüne söyledi.'],
    ['Sıranı koru', { xp: 18, love: -2 }, 'Yalnız çalıştın. Tribünler sessiz kaldı.'],
  ],
  [
    'Kırık su kemeri',
    'Hamamın suyu kesildi. Bir grup mahalleli taşları kaldırmaya çalışıyor.',
    7,
    ['Kolları sıva', { energy: -1, love: 9, xp: 15 }, 'Sular yeniden akıyor. Flora yarın seni ağırlayacak.'],
    ['Ustaya haber ver', { fame: 4, love: 2 }, 'İş biraz uzadı ama kimse susuz kalmadı.'],
  ],
  [
    'Flora’nın teşekkürü',
    'Dün suyu taşıyanlara Flora bir hediye hazırlamış. Sıra sana geldi.',
    1,
    ['İki merhem al', { salve: 2 }, 'Merhemler çantanda.'],
    ['Mahalleye dağıt', { love: 7, fame: 12 }, 'Kapında çiçekler bırakılmış.'],
  ],
  [
    'Tribünde kavga',
    'İki taraftar grubu kimin şampiyon olacağını tartışıyor. Bir bardak yere düştü.',
    5,
    ['Araya gir', { love: 6, xp: 10 }, 'Tartışma masada bitti.'],
    ['Kalabalığı coştur', { fame: 20, love: -5 }, 'Tezahüratlar yükseldi. Livia kırılan masaları topluyor.'],
  ],
  [
    'Ozanın teklifi',
    'Bir ozan son düellonu anlatacak. Gerçekten yaşananı mı yazsın, yoksa seni tek darbede kazanan bir kahraman mı yapsın?',
    13,
    ['Gerçeği anlat', { love: 5, fame: 6 }, 'Rakibin bile şarkıyı beğendi.'],
    ['Efsaneyi seç', { fame: 24, love: -4 }, 'Şarkı limana ulaştı. Rakibin itiraz etti.'],
  ],
  [
    'Borç defteri',
    'Demircinin çırağı yanlış ölçtüğü metalin parasını ödeyemiyor.',
    3,
    ['Borcunu kapat', { gold: -15, love: 10 }, 'Çırak sana güzel bir haberle dönecek.'],
    ['Birlikte tamir et', { xp: 17, love: 2 }, 'Bir parça çeliğin daha ömrü uzadı.'],
  ],
  [
    'Çırağın ilk işi',
    'Çırak ilk siparişini tamamladı. Kazancını seninle paylaşmak istiyor.',
    3,
    ['Payını al', { gold: 36, love: 1 }, 'Borcun fazlasıyla ödendi.'],
    ['Kendi ocağını kursun', { love: 8, fame: 14 }, 'Yeni dükkânına senin adını verdi.'],
  ],
  [
    'Sahte bilet',
    'Bir satıcı tribünlere sahte biletle seyirci sokmak istiyor. Sessiz kalırsan sana da pay verecek.',
    11,
    ['Satıcıyı bildir', { love: 7, fame: 5 }, 'Aileler parasını geri aldı.'],
    ['Payını al', { gold: 42, love: -10 }, 'Kuyrukta kalanlar seni yuhaladı.'],
  ],
  [
    'Liman yarışı',
    'Kayıkçılar seni kürek yarışına çağırıyor. Karşı kıyıda kalabalık bekliyor.',
    14,
    ['Yarışa gir', { energy: -1, gold: 22, fame: 12 }, 'Son metrelerde öne geçtin.'],
    ['Gençleri çalıştır', { xp: 14, love: 4 }, 'Bir takım daha kuruldu.'],
  ],
  [
    'Sokak ziyafeti',
    'Fırıncı akşam herkese ekmek dağıtacak. Parası bütün mahalleye yetmiyor.',
    5,
    ['Sofrayı büyüt', { gold: -12, love: 9 }, 'Herkes karnını doyurdu.'],
    ['Ekmek dağıt', { xp: 10, love: 3 }, 'En yaşlılardan başladınız.'],
  ],
  [
    'Kayıp köpek',
    'Tasmada arenanın işareti var. Köpek zırhçıya doğru koşuyor.',
    8,
    ['Peşinden git', { love: 5, gold: 10 }, 'Rufus köpeğini bulduğu için çok mutlu.'],
    ['Muhafızları çağır', { fame: 8, xp: 8 }, 'Köpeğin çevresine koca bir ekip toplandı.'],
  ],
  [
    'Ustanın sınavı',
    'Titus, ağır vuruşları öğrenmek isteyen bir grup acemiye ders vermeni istedi.',
    2,
    ['Ders ver', { xp: 20, love: 4 }, 'Gençler öğrendiklerini seninle denedi.'],
    ['Gösteri düzenle', { gold: 17, fame: 11 }, 'Kalabalık bir düello daha istiyor.'],
  ],
  [
    'Yabancı hekim',
    'Gezgin bir hekim, otlarla dolu çantasını açtı. Eğitimi karşılığında bir gösteri istiyor.',
    1,
    ['Düello göster', { salve: 1, xp: 9 }, 'Yeni bir merhem tarifi öğrendin.'],
    ['Onu hamama götür', { love: 5, fame: 6 }, 'Hekim hastaları ziyaret etti.'],
  ],
];
const ordinary = [0, 3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15];
function todayStory() {
  if (s.follow && s.follow.day === s.day) return s.follow.id;
  return ordinary[(s.storyCount ?? s.day - 1) % ordinary.length];
}
function encounter() {
  return tales[todayStory()];
}
const namesOf: Record<string, string> = {
  fame: 'şöhret',
  love: 'sevgi',
  gold: 'altın',
  energy: 'enerji',
  salve: 'merhem',
  xp: 'TP',
};
const payoff = (r: Reward) =>
  Object.entries(r)
    .map(([k, v]) => signed(v) + ' ' + namesOf[k])
    .join(' · ');
const possible = (r: Reward) =>
  Object.entries(r).every(([k, v]) => v >= 0 || k === 'love' || s[k as keyof Reward] + v >= 0);
function square() {
  const [, story, pic, ...choices] = encounter();
  return (
    '<div class="postcard">' +
    icon(pic) +
    '</div><p class="quote">' +
    story +
    '</p><div class="tiles">' +
    choices
      .map(
        ([label, effect], i) =>
          '<button class="tile" data-do="event:' +
          i +
          '" ' +
          (possible(effect) ? '' : 'disabled') +
          '><strong>' +
          label +
          '</strong><small>' +
          payoff(effect) +
          '</small></button>',
      )
      .join('') +
    '</div>' +
    reputation()
  );
}
function decide(i: number) {
  if (s.met === s.day || active !== 'square') return;
  const id = todayStory(),
    choice = encounter()[3 + i] as StoryChoice;
  if (!choice || !possible(choice[1])) return;
  const [label, effect, outcome] = choice;
  if (s.follow?.day !== s.day) s.storyCount = (s.storyCount ?? s.day - 1) + 1;
  s.follow = null;
  const after = { 0: [1, 2], 4: [5], 8: [9] }[id]?.[i];
  if (after != null) s.follow = { day: s.day + 1, id: after };
  let leveled = false;
  for (let [k, v] of Object.entries(effect)) {
    if (k === 'xp') leveled = gain(v) > 0;
    else s[k as keyof Reward] += v;
  }
  s.met = s.day;
  s.news = { outcome, change: payoff(effect), leveled };
  record(tales[id][0] + ' · ' + label + ' · ' + outcome + ' ' + payoff(effect));
  save();
  town();
  openPanel('aftermath');
}

export { encounter, square, decide };
