'use client';
import Image from 'next/image';
import {useEffect} from 'react';
import type {BakeType} from '../data';
interface Props {fr:boolean;onSelect:(type:BakeType)=>void;compact?:boolean;}
/** Two actions. The food examples are illustrative, never extra menu items. */
export default function OpeningChoices({fr,onSelect,compact=false}:Props){
 // A tap kept before the page was ready (round 26, H1: the layout's early-tap script) is the first thing done.
 useEffect(()=>{
  const w=window as unknown as {__bhReady?:boolean;__bhEarlyFamily?:string|null};
  w.__bhReady=true;
  const early=w.__bhEarlyFamily;w.__bhEarlyFamily=null;
  document.querySelectorAll('[data-early-pressed]').forEach(el=>el.removeAttribute('data-early-pressed'));
  // The replayed tap is marked on the page (data-early-tap) so a test can tell it from a tap after hydration.
  if(early==='pizza'||early==='bread'){document.documentElement.dataset.earlyTap=early;onSelect(early as BakeType);}
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 const choices=[
  {type:'pizza' as BakeType,title:'Pizza',description:fr?'Ronde, en plaque ou en moule.':'Round, tray or pan.',images:['/images/approved/opening-v2/pizza.webp','/images/approved/pizza-style/new-york-whole-v3.webp','/images/approved/pizza-style/roman-teglia-potato.webp']},
  {type:'bread' as BakeType,title:fr?'Pain & repas':'Bread & meals',description:fr?'Pains, sandwichs et wraps.':'Loaves, sandwiches & wraps.',images:['/images/approved/opening-v2/bread.webp','/images/approved/sandwich/pita-poulet-cru-citron.webp','/images/approved/sandwich/laffa-falafel-houmous.webp']},
 ];
 return <div className="bake-kind-grid" style={{display:'grid',gap:10,marginBottom:16}}>{choices.map(choice=> <button key={choice.type} className="bh-opening-choice" type="button" data-early-family={choice.type} onClick={()=>onSelect(choice.type)} aria-labelledby={`opening-title-${choice.type}`} aria-describedby={`opening-description-${choice.type}`}>
  {/* Round 67 (05): the name and its arrow above the photos, a shallower crop and one short line, so both cards show
      within the first 480 px at 320 px wide. */}
  <strong style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 16px 6px',fontSize:22}}><span id={`opening-title-${choice.type}`}>{choice.title}</span><span aria-hidden="true">→</span></strong>
  <div className={`bh-opening-foods${compact?' is-compact':''}`} aria-hidden="true">{choice.images.map((src,index)=><span key={src}><Image src={src} alt="" fill sizes="(max-width:600px) 60vw, 300px" priority={index===0}/></span>)}</div>
  <span id={`opening-description-${choice.type}`} style={{display:'block',padding:'6px 16px 8px',fontSize:15,lineHeight:1.45,color:'var(--ash)'}}>{choice.description}</span>
 </button>)}</div>;
}
