/** Round 130 (Lena, Élise, Mei: the tin first named at shaping, "22 × 11 cm for 500–700 g" under a 1,000 g loaf): the tin a
 *  rich loaf needs, on the shopping list and in the shaping step. The step's own rule (22 × 11 cm holds 500–700 g) carried by
 *  volume: 30 × 11 cm holds about 1,000 g. Under 400 g a piece is a bun or a small mould: no tin is named. */
export const TIN_BREADS: readonly string[] = ['brioche', 'pain_mie', 'pain_seigle'];
export function loafTin(styleKey: string | null | undefined, pieceG: number, imperial = false): string | null {
  if (!styleKey || !TIN_BREADS.includes(styleKey) || !(pieceG >= 400) || pieceG > 1200) return null;
  // Round 150 (Sven: "Lay it in a greased tin", a tin no page had named): a rye dough is dense and fills two thirds of its tin,
  // so the same tin takes more of it: about 1,000 g in 22 × 11 cm, 700 g in 20 × 10 cm.
  if (styleKey === 'pain_seigle') return pieceG > 800 ? (imperial ? '8½ × 4½ in' : '22 × 11 cm') : imperial ? '8 × 4 in' : '20 × 10 cm';
  return pieceG > 750 ? (imperial ? '12 × 4½ in' : '30 × 11 cm') : imperial ? '8½ × 4½ in' : '22 × 11 cm';
}
/** The shaping step's tin for this loaf's weight, in the baker's units (round 136, Yuki: "22 × 4 ⅜ in": only the second figure
 *  had been converted). */
export function withLoafTin(line: string, styleKey: string | null | undefined, pieceG: number, imperial = false): string {
  const tin = loafTin(styleKey, pieceG, imperial);
  if (tin && (imperial || tin !== '22 × 11 cm')) line = line.replace(/22 × 11 cm (for|pour) 500(?:–| à )700 g/, tin);
  return imperial ? line.replace('22 × 11 cm', '8½ × 4½ in') : line;
}
/** Round 154 (Amélie: a 500 g brioche told to wait until 1 cm below the rim of a tin that 650 g fills so): the same rise in the same
 *  tin stands about a quarter lower with a quarter less dough. */
export const smallLoafRim = (line: string, styleKey: string | null | undefined, pieceG: number): string =>
  !styleKey || !TIN_BREADS.includes(styleKey) || !(pieceG >= 400 && pieceG < 600) ? line
    : line.replace('about 1 cm below the rim', 'about 2 to 3 cm below the rim').replace('environ 1 cm sous le bord', 'environ 2 à 3 cm sous le bord').replace('environ 1 cm du bord', 'environ 2 à 3 cm du bord');
/** Round 154 (Ken: "Cover the tray; let the dough become bubbly" as it goes into the oven): on the oven's page the sign is a state. */
export const atTheOven = (line: string): string => line
  .replace(/^Cover the tray; let the dough become /, 'The dough is ').replace(/^Cover; wait until it is /, 'It is ').replace(/^Cover until the rolls are /, 'The rolls are ').replace(/^Keep covered until visibly puffy/, 'It is visibly puffy')
  .replace(/^Couvrez la plaque\s*; attendez une pâte /, 'La pâte est ').replace(/^Couvrez\s*; attendez qu’elle arrive à (.*?) et qu’une légère empreinte revienne/, 'Elle arrive à $1 et une légère empreinte revient').replace(/^Couvrez\s*; attendez qu’elle arrive /, 'Elle arrive ')
  .replace(/^Couvrez jusqu’à des pains bien gonflés/, 'Les pains sont bien gonflés').replace(/^Gardez couvert jusqu’à une pâte visiblement gonflée/, 'La pâte est visiblement gonflée');
