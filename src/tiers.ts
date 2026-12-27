/** The metal of each equipment level. Every slot shares it, so a matching set reads as one level. */
export interface Tier {
  name: string;
  metal: string;
  /** Raised edges, rivets and emblems of the same metal, one step brighter. */
  trim: string;
  metalness: number;
  roughness: number;
}
export const tiers: Tier[] = [
  { name: 'Bronz', metal: '#a5602b', trim: '#d08a45', metalness: 0.55, roughness: 0.38 },
  { name: 'Demir', metal: '#565b66', trim: '#8a919e', metalness: 0.6, roughness: 0.46 },
  { name: 'Gümüş', metal: '#b4bdc8', trim: '#eef3f8', metalness: 0.5, roughness: 0.28 },
  { name: 'Altın', metal: '#dc9a24', trim: '#ffd777', metalness: 0.5, roughness: 0.27 },
  { name: 'Platin', metal: '#a9c4bf', trim: '#eafff8', metalness: 0.55, roughness: 0.2 },
  { name: 'Elmas', metal: '#58bde6', trim: '#d8f8ff', metalness: 0.35, roughness: 0.12 },
  { name: 'Tanrısal', metal: '#a3122f', trim: '#ffc94d', metalness: 0.6, roughness: 0.2 },
];
/** Index in a slot is its level. 0 is an empty slot or the plain starting kit. */
export const tierOf = (level: number): Tier | undefined => tiers[level - 1];
