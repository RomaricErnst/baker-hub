/** Round 114 (7): more pizzas than the dough already mixed: "Dough for 4: the 5th needs another dough." The made amounts
 *  stay; nothing is recorded or removed. Null while no pizza is beyond the dough. */
export function extraDoughLine(chosen: number, balls: number, fr: boolean): string | null {
  const extra = chosen - balls;
  if (!(extra > 0) || !(balls > 0)) return null;
  const en = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
  if (extra === 1) return fr ? `Pâte pour ${balls}\u00a0: la ${balls + 1}e demande une autre pâte, ou des pâtons plus petits.` : `Dough for ${balls}: the ${en(balls + 1)} needs another dough, or smaller balls.`;
  if (extra === 2) return fr ? `Pâte pour ${balls}\u00a0: la ${balls + 1}e et la ${balls + 2}e demandent une autre pâte, ou des pâtons plus petits.` : `Dough for ${balls}: the ${en(balls + 1)} and ${en(balls + 2)} need another dough, or smaller balls.`;
  return fr ? `Pâte pour ${balls}\u00a0: ${extra} pizzas demandent une autre pâte, ou des pâtons plus petits.` : `Dough for ${balls}: ${extra} pizzas need another dough, or smaller balls.`;
}
