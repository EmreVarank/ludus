// Everyone who can remember the player. Saves refer to people by these keys, so never rename or remove one.
export interface Person {
  name: string;
  job: string;
  group: 'shop' | 'rival' | 'town';
}
const person = (name: string, job: string, group: Person['group']): Person => ({ name, job, group });
export const people = {
  livia: person('Livia', 'Hancı', 'shop'),
  bruno: person('Bruno', 'Usta demirci', 'shop'),
  titus: person('Titus', 'Eski şampiyon', 'shop'),
  rufus: person('Rufus', 'Zırhçı', 'shop'),
  milo: person('Milo', 'Berber', 'shop'),
  flora: person('Flora', 'Hamamcı', 'shop'),
  niko: person('Niko', 'Liman faresi', 'rival'),
  boran: person('Boran', 'Dağ kıran', 'rival'),
  darius: person('Darius', 'Mavi duvar', 'rival'),
  selene: person('Selene', 'Yel mızrağı', 'rival'),
  umbra: person('Umbra', 'Gece gölgesi', 'rival'),
  aurelius: person('Aurelius', 'Altın aslan', 'rival'),
  decimus: person('Decimus', 'Emekli lejyoner', 'town'),
  varro: person('Varro', 'Şarap tüccarı', 'town'),
  claudia: person('Claudia', 'Lir çalgıcısı', 'town'),
  kaeso: person('Kaeso', 'Acemi gladyatör', 'town'),
  marcus: person('Marcus', 'Bağcı', 'town'),
  fulvia: person('Fulvia', 'Baharat tüccarı', 'town'),
  drusus: person('Drusus', 'Zar oyuncusu', 'town'),
  gaius: person('Gaius', 'Balıkçı', 'town'),
  sabina: person('Sabina', 'Şifacı', 'town'),
  tullus: person('Tullus', 'Vergi memuru', 'town'),
  crispus: person('Crispus', 'Kumaş tüccarı', 'town'),
  linus: person('Linus', 'Demirci çırağı', 'town'),
  silvanus: person('Silvanus', 'Köylü', 'town'),
  corvus: person('Corvus', 'Bahisçi', 'town'),
  prisca: person('Prisca', 'Dokumacı', 'town'),
} satisfies Record<string, Person>;
export type PersonKey = keyof typeof people;
/** Who a choice helped (1) or wronged (-1). */
export type Touch = Partial<Record<PersonKey, 1 | -1>>;
