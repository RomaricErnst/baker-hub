// Round 89 (owner decision 5): a product folded into another, by its old id, the name saved bakes carry and the kept
// product's id and name. Caputo Cuoco is Caputo Saccorosso (the same flour, W 300/320, 13 % protein on Caputo's own
// site). No JSON import here, so any module (the journal's recent flours included) can read it.
export const FLOUR_ID_ALIASES: Record<string, {id: string; name: string; keptName: string}> = {
  caputo_cuoco: {id: 'caputo_saccorosso', name: 'Caputo Cuoco', keptName: 'Caputo Saccorosso'},
};
const plainName = (name: string) => name.replace(/[’‘]/g, "'").trim().toLocaleLowerCase();
/** The kept product's name for a name a saved bake carries; any other name unchanged. */
export function migrateFlourName<T extends string | undefined>(name: T): T {
  if (!name) return name;
  const alias = Object.values(FLOUR_ID_ALIASES).find(a => plainName(a.name) === plainName(name));
  return (alias ? alias.keptName : name) as T;
}
/** A saved blend with every product name read through the aliases (the same object when none applies). */
export function migrateFlourBlend<B extends {brandProduct?: string; customFlour2Name?: string; customFlour3Name?: string}>(blend: B): B {
  const a = migrateFlourName(blend.brandProduct), b = migrateFlourName(blend.customFlour2Name), c = migrateFlourName(blend.customFlour3Name);
  if (a === blend.brandProduct && b === blend.customFlour2Name && c === blend.customFlour3Name) return blend;
  const next = {...blend};
  if (blend.brandProduct !== undefined) next.brandProduct = a;
  if (blend.customFlour2Name !== undefined) next.customFlour2Name = b;
  if (blend.customFlour3Name !== undefined) next.customFlour3Name = c;
  return next;
}
