'use client';

/** Round 69 (04), round 72 (2): where a feed's starter goes, one row per dough then what stays in the jar
 *  ("9:00am loaves 120 g", "10:15am loaves 120 g", "Keep in the jar 168 g"). The one allocation list: the Recipe's
 *  starter card and Preparation's feed step show the same rows, so made = used + kept everywhere. */
export type StarterDestination = { label: string; grams: number; keep?: true };

export default function StarterDestinations({ dests, amount }: { dests: StarterDestination[]; amount: (grams: number) => string }) {
  return <div data-starter-amount style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) auto',columnGap:12,rowGap:2,fontSize:15,color:'var(--char)'}}>
    {dests.map(d => <div key={d.label} style={{display:'contents'}}><span data-starter-dest={d.keep ? 'keep' : 'dough'} style={{minWidth:0}}>{d.label}</span><span style={{fontWeight:600,fontVariantNumeric:'tabular-nums',textAlign:'right',whiteSpace:'nowrap'}}>{amount(d.grams)}</span></div>)}
  </div>;
}
