/** Three ways to fight, four steps each. A point comes with every second level. No page and no save in here. */
export interface Perk {
  name: string;
  text: string;
  /** Opens a new move in the arena. */
  move?: boolean;
}
export interface Path {
  name: string;
  motto: string;
  color: string;
  icon: number;
  perks: Perk[];
}
export const paths: Path[] = [
  {
    name: 'Kalkan yolu',
    motto: 'Bekle, dayan, devir.',
    color: '#2b5f86',
    icon: 4,
    perks: [
      { name: 'Taş duvar', text: 'Savuşturma, hızlı ve delici darbenin hasarını da %30 azaltır.' },
      { name: 'Kalkan darbesi', text: 'Gelen hasarı yarıya indirir, dengeyi iki kademe sarsar. Kalkan ister.', move: true },
      { name: 'Usta kayışı', text: 'Zırh barın %25 daha dolu.' },
      { name: 'Son siper', text: 'Dövüşte bir kez, ölümcül darbeden 1 canla kurtulursun.' },
    ],
  },
  {
    name: 'Kılıç yolu',
    motto: 'İlk vuran, son vuran.',
    color: '#97281d',
    icon: 0,
    perks: [
      { name: 'Açılış kesiği', text: 'İlk turdaki hızlı vuruş %50 daha sert.' },
      { name: 'Kasırga', text: 'Rakip ne yaparsa yapsın aynı hasarı verir.', move: true },
      { name: 'Cellat', text: 'Bitirici %25 daha sert.' },
      { name: 'Kan kokusu', text: 'Rakibin canı %30’un altındayken kritik ihtimali +20 puan.' },
    ],
  },
  {
    name: 'Kum yolu',
    motto: 'Kural mı? Hangi kural?',
    color: '#9a641c',
    icon: 14,
    perks: [
      { name: 'Kum savur', text: 'Dövüşte bir kez, rakibin o turki darbesini %60 zayıflatır ve dengesini sarsar.', move: true },
      { name: 'Keskin göz', text: 'Rakip notları bir kademe önden başlar.' },
      { name: 'Halkın çocuğu', text: 'Tribün dövüşe 2 coşkuyla başlar.' },
      { name: 'İkinci nefes', text: 'Dengen bozulunca odak kaybetmezsin.' },
    ],
  },
];
export const steps = 4;
export const [wall, bash, strap, stand, opener, whirl, headsman, scent, sand, eye, darling, breath] = Array(12).keys();
export const forgetCost = 60;
/** Points earned so far. Old saves get theirs from the level they already have. */
export const earned = (level: number) => Math.floor(level / 2);
/** A step opens only after the one before it on the same path. */
export const reachable = (perks: readonly number[], id: number) =>
  id >= 0 && id < paths.length * steps && !perks.includes(id) && (id % steps === 0 || perks.includes(id - 1));
/** Every learned step stands on the one below it and was paid for. */
export function sound(perks: readonly number[], level: number) {
  return (
    perks.length <= earned(level) &&
    new Set(perks).size === perks.length &&
    perks.every((id) => Number.isInteger(id) && id >= 0 && id < paths.length * steps && (id % steps === 0 || perks.includes(id - 1)))
  );
}
