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
export default function SelectionCoverage({selected,planned,locale,onChoose,onRemoveExtra}:{selected:number;planned:number;locale:string;onChoose?:()=>void;onRemoveExtra?:()=>void}) {
  const fr = locale === 'fr';
  const missing = Math.max(0, planned-selected);
  const link = (text:string) => onChoose
    ? <button type="button" data-choose-pizzas onClick={onChoose} style={{font:'inherit',color:'var(--terra)',background:'none',border:0,padding:'12px 0',margin:'-12px 0',textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{text}</button>
    : null;
  return <p data-testid="selection-coverage" style={{fontFamily:'var(--font-ui)',fontSize:14,lineHeight:1.5,color:'var(--ash)',margin:'4px 0 12px'}}>
    {selected === 0
      ? <>{fr ? 'Pâte uniquement' : 'Dough ingredients only'}{onChoose && <> · {link(fr ? 'Ajouter des garnitures' : 'Add toppings')}</>}</>
      : selected > planned
      ? <>{fr ? `Garnitures pour ${selected} pizzas : plus que ${planned === 1 ? 'le pâton prévu' : `les ${planned} pâtons prévus`}.` : `Toppings for ${selected} pizzas: more than your ${planned === 1 ? 'one dough ball' : `${planned} dough balls`}.`}
        {onRemoveExtra && <>{' '}<button type="button" data-remove-extra onClick={onRemoveExtra} style={{font:'inherit',color:'var(--terra)',background:'none',border:0,padding:'12px 0',margin:'-12px 0',minHeight:44,textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{fr ? `Retirer ${selected-planned} pizza${selected-planned>1?'s':''}` : `Remove ${selected-planned} pizza${selected-planned>1?'s':''}`}</button></>}</>
      : missing > 0
      ? <>{fr ? `Garnitures pour ${selected===1?'votre pizza choisie':`vos ${selected} pizzas choisies`}` : `Toppings for your ${selected===1?'chosen pizza':`${selected} chosen pizzas`}`}{' · '}{link(fr ? `Choisir ${missing===1?'la dernière':`les ${missing} autres`}` : `Choose the other ${missing}`) ?? (fr ? `${missing} à choisir` : `${missing} still to choose`)}</>
      : <>{/* Round 70 (10): one pizza is singular ("Toppings for your 1 pizzas"). */}{fr ? (planned === 1 ? 'Garnitures pour votre pizza' : `Garnitures pour vos ${planned} pizzas`) : (planned === 1 ? 'Toppings for your pizza' : `Toppings for your ${planned} pizzas`)}{onChoose && <> · {link(fr ? 'Modifier' : 'Change')}</>}</>}
  </p>;
}
