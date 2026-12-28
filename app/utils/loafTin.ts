/** Round 130 (Lena, Élise, Mei: the tin first named at shaping, "22 × 11 cm for 500–700 g" under a 1,000 g loaf): the tin a
 *  rich loaf needs, on the shopping list and in the shaping step. The step's own rule (22 × 11 cm holds 500–700 g) carried by
 *  volume: 30 × 11 cm holds about 1,000 g. Under 400 g a piece is a bun or a small mould: no tin is named. */
export const TIN_BREADS: readonly string[] = ['brioche', 'pain_mie'];
export function loafTin(styleKey: string | null | undefined, pieceG: number, imperial = false): string | null {
  if (!styleKey || !TIN_BREADS.includes(styleKey) || !(pieceG >= 400) || pieceG > 1200) return null;
  return pieceG > 750 ? (imperial ? '12 × 4½ in' : '30 × 11 cm') : imperial ? '8½ × 4½ in' : '22 × 11 cm';
}
/** The shaping step's tin for this loaf's weight. */
export function withLoafTin(line: string, styleKey: string | null | undefined, pieceG: number): string {
  const tin = loafTin(styleKey, pieceG);
  return tin && tin !== '22 × 11 cm' ? line.replace(/22 × 11 cm (for|pour) 500(?:–| à )700 g/, tin) : line;
}
