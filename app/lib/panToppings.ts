import type { Ingredient } from './toppingTypes';
/** Round 153 (owner, 2 Jan 2027): a 25 × 35 cm pan held 150 g of cheese and 112 g of tomato, a 30 cm pizza's amounts raised by
 *  half. Pan pizza is a thick crust with cheese to the edges. Cheese for one pan in print: Ooni 180 g, America's Test Kitchen
 *  283 g, Serious Eats (10 × 14 in, the same area) and King Arthur (9 × 13 in) 340 g; sauce 120 g (Ooni) to a cup of crushed
 *  tomatoes (ATK). So about 250 g of cheese in all, never less than a recipe already had, and the tomato raised in step. */
export const PAN_CHEESE_G = 250, PAN_TOMATO_G = 190;
const MELTING = ['fior_di_latte', 'mozzarella_lm', 'mozzarella_low_moisture', 'brick_cheese', 'cheddar_cheese'];
const TOMATO = ['san_marzano', 'marinara_sauce', 'tomato_sauce_cooked'];
const BURRATA_G = 125;
export function withPanAmounts(ingredients: Ingredient[]): Ingredient[] {
  const panG = (i: Ingredient) => !i.qtyPerPizza ? 0 : i.qtyPerPizza.unit === 'g' ? i.qtyPerPizza.amount * (i.qtyMultiplierByStyle?.pan ?? 1) : i.id === 'burrata' ? i.qtyPerPizza.amount * BURRATA_G : 0;
  const main = ingredients.find(i => MELTING.includes(i.id) && i.qtyPerPizza?.unit === 'g');
  const short = PAN_CHEESE_G - ingredients.filter(i => i.category === 'cheese' || i.id === 'ricotta').reduce((sum, i) => sum + panG(i), 0);
  const at = (i: Ingredient, grams: number): Ingredient => ({ ...i, qtyMultiplierByStyle: { ...i.qtyMultiplierByStyle, pan: grams / i.qtyPerPizza!.amount } });
  return ingredients.map(i => i === main && short > 0 ? at(i, Math.round((panG(i) + short) / 10) * 10)
    : TOMATO.includes(i.id) && i.qtyPerPizza?.unit === 'g' && panG(i) < PAN_TOMATO_G ? at(i, PAN_TOMATO_G) : i);
}
