import { Arrow } from '../Chevron';
import { extraDoughLine } from '../../utils/extraDough';
// One line under the Shopping list title: what the toppings cover, with a way to choose the rest
// (14 Nov 2026 audit: "Plan toppings for the other 2 separately" read as an instruction).
/** Picks beyond the dough balls, trimmed from the last chosen (round 28, H2: "Remove 2 pizzas"). */
export function trimPicks(qtys: Record<string, number>, planned: number): Record<string, number> {
  const next = {...qtys};
  let extra = Object.values(next).reduce((sum, n) => sum + Math.max(0, n), 0) - planned;
  for (const id of Object.keys(next).reverse()) {
    if (extra <= 0) break;
    const take = Math.min(extra, Math.max(0, next[id]));
    next[id] -= take; extra -= take;
    if (next[id] <= 0) delete next[id];
  }
  return next;
}
/** Round 114: one row, "3 of 4 pizzas chosen →", that opens the pizza menu; more pizzas than dough says so with its fix. */
export default function SelectionCoverage({selected,planned,locale,onChoose,onRemoveExtra,doughMixed=false}:{selected:number;planned:number;locale:string;onChoose?:()=>void;onRemoveExtra?:()=>void;doughMixed?:boolean}) {
  const fr = locale === 'fr';
  if (selected > planned) return <p data-testid="selection-coverage" style={{fontSize:15,lineHeight:1.5,color:'var(--ash)',margin:'4px 0 12px'}}>
    {(doughMixed ? extraDoughLine(selected,planned,fr) : null) ?? (fr ? `Garnitures pour ${selected} pizzas\u00a0: plus que ${planned === 1 ? 'le pâton prévu' : `les ${planned} pâtons prévus`}.` : `Toppings for ${selected} pizzas: more than your ${planned === 1 ? 'one dough ball' : `${planned} dough balls`}.`)}
    {onRemoveExtra && <>{' '}<button type="button" data-remove-extra className="bh-act" style={{fontSize:'inherit',margin:'-12px 0'}} onClick={onRemoveExtra}>{fr ? `Retirer ${selected-planned} pizza${selected-planned>1?'s':''}` : `Remove ${selected-planned} pizza${selected-planned>1?'s':''}`}</button></>}
  </p>;
  const text = selected === 0 ? (onChoose ? (fr ? 'Ajouter des garnitures' : 'Add toppings') : fr ? 'Pâte uniquement' : 'Dough ingredients only') : fr ? `${selected} pizza${selected>1?'s':''} sur ${planned}` : `${selected} of ${planned} pizza${planned===1?'':'s'} chosen`;
  return onChoose
    ? <button type="button" data-testid="selection-coverage" data-choose-pizzas className="bh-act bh-coverage" onClick={onChoose} aria-label={fr ? `${text} · Carte des pizzas` : `${text} · Pizza menu`}><span>{text}</span><Arrow/></button>
    : <p data-testid="selection-coverage" style={{fontSize:15,color:'var(--ash)',margin:'4px 0 12px'}}>{text}</p>;
}
