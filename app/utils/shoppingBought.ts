// Round 113 (p4 F3): with every line ticked, the shopping list, "Your bake" and the Recipe say so instead of a deadline.
// The pizza list keeps its ticks on this device; it notes when all of it is ticked, for what and with which ticks, so
// another quantity, menu or bake is never read as bought.
export const SHOP_TICKS_EVENT = 'bh-shop-ticks';

export function boughtWords(fr: boolean): string { return fr ? 'Tout est acheté' : 'Everything is bought'; }

/** What the list is for: the pizzas picked and the dough's lines as shown. */
export function shoppingSignature(qtys: Record<string, number>, dough: readonly { name: string; amount: string }[] | undefined): string {
  return JSON.stringify([Object.entries(qtys).filter(([, q]) => q > 0).sort(([a], [b]) => (a < b ? -1 : 1)), (dough ?? []).map(d => d.amount)]);
}

const key = (prefix: string) => `${prefix}_shop_bought_v1`;
export function noteBought(prefix: string, all: boolean, signature: string): void {
  try {
    if (all) localStorage.setItem(key(prefix), JSON.stringify({ signature, ticks: localStorage.getItem(`${prefix}_shop_ticks_v1`) }));
    else localStorage.removeItem(key(prefix));
    window.dispatchEvent(new Event(SHOP_TICKS_EVENT));
  } catch {}
}
export function isBought(prefix: string, signature: string): boolean {
  try {
    const saved = JSON.parse(localStorage.getItem(key(prefix)) ?? 'null') as { signature?: string; ticks?: string | null } | null;
    return !!saved && saved.signature === signature && !!saved.ticks && saved.ticks === localStorage.getItem(`${prefix}_shop_ticks_v1`);
  } catch { return false; }
}
