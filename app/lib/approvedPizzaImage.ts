import { PIZZA_STYLE_PHOTOS } from './pizzaStylePhotos';

// Approved catalogue photos use a consistent plate and framing. Round 59 (owner): a style may have its own photo of a
// pizza (public/pizzas/<id>--<style>.webp, brought in by scripts/import-photo-inbox.mjs and listed in the generated
// manifest, so no photo is asked for that does not exist); every other pizza keeps its one photo (<id>.webp).
const STYLE_SETS: Readonly<Record<string, ReadonlySet<string>>> = Object.fromEntries(
  Object.entries(PIZZA_STYLE_PHOTOS).map(([style, ids]) => [style, new Set(ids)]),
);

export function approvedPizzaImage(pizzaId: string, styleKey?: string | null): string {
  if (styleKey && STYLE_SETS[styleKey]?.has(pizzaId)) return `/pizzas/${pizzaId}--${styleKey}.webp`;
  return `/pizzas/${pizzaId}.webp`;
}
