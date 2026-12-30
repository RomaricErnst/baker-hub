import type { ReactNode } from 'react';
import { Tick } from './Chevron';

/** Round 114: one line to buy, on every shopping list: the tick, the name with its detail under it, the amount at the
 *  right. The whole row ticks, except its own links. A name's bracket ("00 pizza flour (Pizzeria type or equivalent)")
 *  and a pack's weight ("1 sachet (7 g)") read as the detail under them. */
export default function ShopRow({ name, title, detail, amount, amountNote, on, onToggle, more, noteHook, grew }: {
  name: string; title?: ReactNode; detail?: ReactNode; amount: string; amountNote?: ReactNode; on: boolean; onToggle: (on: boolean) => void; more?: ReactNode; noteHook?: string; grew?: ReactNode;
}) {
  const split = (text: string): [string, string | null] => { const m = text.match(/^(.+?)\s*\(([^()]+)\)$/); return m ? [m[1], m[2].charAt(0).toUpperCase() + m[2].slice(1)] : [text, null]; };
  const [main, aside] = title ? [name, null] : split(name);
  const [pack, weight] = split(amount);
  const hook = noteHook ? { [noteHook]: true } : {};
  return <div data-shop-row data-on={on || undefined} className="bh-shop-row" onClick={event => { if (!(event.target as HTMLElement).closest('button, a')) onToggle(!on); }}>
    <button type="button" className="bh-shopping-check" role="checkbox" aria-checked={on} aria-label={name} onClick={() => onToggle(!on)}>{on && <Tick size={16}/>}</button>
    <span className="bh-shop-name">
      <span>{title ?? main}</span>
      {aside && <span className="bh-shop-detail">{aside}</span>}
      {detail && <span data-shop-use {...hook} className="bh-shop-detail">{detail}</span>}
    </span>
    <span data-shop-buy className="bh-shop-amount">{pack}{grew}{weight && <span className="bh-shop-detail">{amount.match(/\(([^()]+)\)$/)![1]}</span>}{amountNote && <span className="bh-shop-detail">{amountNote}</span>}</span>
    {/* Round 134: where to find it is one chevron at the row's end ("Where to find it" stood under ten rows). */}
    <span className="bh-shop-more">{more}</span>
  </div>;
}
