'use client';
import {STATUS_ANSWER,STATUS_BUTTON,statusTime} from './BakeStartStatus';
import {useState} from 'react';
import {RECORDED_ON_PLAN_MS} from '../utils/bakeExecution';
export default function StarterFeedStatus({fr,plannedAt,onFed,onNotYet}:{fr:boolean;plannedAt:number;onFed:(at:number)=>void;onNotYet:()=>void}) {
 const [editing,setEditing]=useState(false),[time,setTime]=useState('');
 // The clock when the question is shown (it is keyed by its feed, so it opens afresh for each one).
 const [now]=useState(()=>Date.now());
 const actual=+new Date(time),valid=!!time&&Number.isFinite(actual)&&actual<=now;
 const label=statusTime(plannedAt,now,fr);
 const late=now-plannedAt>RECORDED_ON_PLAN_MS;
 // Round 53: "Done just now" is recorded on the 5-minute grid its label shows (as "Different time?" opens).
 const five=Math.floor(now/300000)*300000;
 return <section className="bh-start-status" aria-label={fr?'Rafraîchi du levain':'Starter feeding'}>
  <p><strong>{fr?'Avez-vous rafraîchi le levain ?':'Have you fed the starter?'}</strong></p>
  <div className="bh-start-actions">{late
   // More than 15 minutes late: "I forgot to tick" or "I fed it late"; two plain answers (round 26, owner B1.2).
   ?<><button type="button" data-late-planned style={STATUS_BUTTON} onClick={()=>onFed(plannedAt)}>{fr?`Fait ${new Date(plannedAt).toDateString()===new Date(now).toDateString()?'à':'le'} ${label} (comme prévu)`:`Done at ${label} (as planned)`}</button><button type="button" data-late-now style={STATUS_BUTTON} onClick={()=>onFed(Math.min(Date.now(),five))}>{fr?`Fait à l’instant · ${statusTime(five,now,fr)}`:`Done just now · ${statusTime(five,now,fr)}`}</button></>
   :<button type="button" style={STATUS_ANSWER} onClick={()=>onFed(plannedAt)}>{/* FR "Oui, à 8h30" the same day, "Oui, le ven. 27 nov. · 22h00" another day, as the mix prompt (18 Nov 2026 retention round 4). */}{fr?(new Date(plannedAt).toDateString()===new Date(now).toDateString()?'Oui, à':'Oui, le'):'Yes, at'} {label}</button>}<button type="button" style={STATUS_BUTTON} onClick={onNotYet}>{fr?'Pas encore · Actualiser le plan':'Not yet · Update plan'}</button></div>
  <button type="button" className="bh-start-link" onClick={()=>{
   // The field opens on now, to 5 minutes (round 23): a feed done a little late is usually one edit away (18 Nov 2026 retention).
   if(!editing&&!time){const d=new Date(Math.floor(Date.now()/300000)*300000);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());setTime(d.toISOString().slice(0,16));}
   setEditing(!editing);}}>{fr?'À une autre heure ?':'Different time?'}</button>
  {editing&&<div className="bh-start-actions"><label>{fr?'Heure du rafraîchi':'Feeding time'}<input type="datetime-local" value={time} onChange={e=>setTime(e.target.value)}/></label><button type="button" style={STATUS_BUTTON} disabled={!valid} onClick={()=>onFed(actual)}>{fr?'Enregistrer':'Set time'}</button></div>}
 </section>;
}
