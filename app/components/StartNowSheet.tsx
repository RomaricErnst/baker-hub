'use client';

import { NEXT_CTA, SECONDARY_CTA } from '../lib/navButtons';

/** Round 72 (1): "I'm starting now" on a preview's first step, when the plan cannot simply take the start. The clash
 *  sheet's look (`bh-decision-sheet`): what starting now means, then the choices; nothing is recorded until one is chosen.
 *  `revised`: the plan that starts now (shown before it is applied). `early`: too early for this bake: keep the plan, or
 *  find a bake time that starts now (offered only when one exists). */
export default function StartNowSheet({ title, line, primary, secondary, onClose }: {
  title: string; line: string;
  primary: { label: string; onClick: () => void; data: string };
  secondary?: { label: string; onClick: () => void; data: string } | null;
  onClose: () => void;
}) {
  return <div className="bh-decision-sheet" data-start-now-sheet style={{position:'fixed',inset:0,zIndex:1000,background:'rgba(43,36,32,0.42)',display:'flex',alignItems:'flex-end',justifyContent:'center'}}
    onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
    <div role="dialog" aria-modal="true" aria-labelledby="bh-start-now-title" onKeyDown={event=>{if(event.key==='Escape')onClose();}}
      style={{width:'100%',maxWidth:560,maxHeight:'85vh',overflowY:'auto',background:'var(--cream)',borderRadius:'18px 18px 0 0',padding:'18px 16px calc(18px + env(safe-area-inset-bottom, 0px))',boxShadow:'0 -4px 24px rgba(43,36,32,0.18)'}}>
      <h2 id="bh-start-now-title" style={{margin:'0 0 4px',fontSize:19,fontWeight:700,color:'var(--char)'}}>{title}</h2>
      <p data-start-now-line style={{margin:'0 0 14px',fontSize:15,lineHeight:1.5,color:'var(--char)'}}>{line}</p>
      <div style={{display:'grid',gap:10}}>
        <button type="button" {...{[primary.data]:''}} autoFocus onClick={primary.onClick} style={{...NEXT_CTA,width:'100%'}}>{primary.label}</button>
        {secondary && <button type="button" {...{[secondary.data]:''}} onClick={secondary.onClick} style={{...SECONDARY_CTA,width:'100%'}}>{secondary.label}</button>}
      </div>
    </div>
  </div>;
}
