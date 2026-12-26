'use client';
import { Tick } from './Chevron';
import { usEnglish } from '../utils/units';
import Image from 'next/image';
import {useLocale,useTranslations} from 'next-intl';
import {PIZZA_STYLES,BREAD_STYLES,type StyleKey,type BakeType} from '../data';
import {BREAD_GROUPS,BREAD_MEAL_EXAMPLES} from '../lib/breadNavigation';
import {bakeSandwichFamily} from '../lib/sandwich';
import {useState} from 'react';
import type React from 'react';
import {styleSpeedTag} from '../utils/styleSpeed';
interface StylePickerProps{bakeType:BakeType;selected:StyleKey|null;onSelect:(key:StyleKey)=>void;disabledIds?:string[];disabledNote?:string;
 /** Round 73 (6): shown under the selected card of this style (Classic Neapolitan's reference and adaptations). */
 selectedNote?:{key:string;node:React.ReactNode};}
export default function StylePicker({bakeType,selected,onSelect,disabledIds=[],disabledNote,selectedNote}:StylePickerProps){
 const fr=useLocale()==='fr',t=useTranslations('style');
 const bread=bakeType==='bread';
 // How long each bake takes (round 31, design C2): the engine's shortest plan at the last kitchen temperature, else 22 °C.
 const [lastKitchen]=useState<number|null>(()=>{try{const v=JSON.parse(localStorage.getItem('bh_last_equipment_v1')||'null')?.kitchenTemp;return Number.isFinite(v)?v:null;}catch{return null;}});
 const styles:Record<string,{name:string;nameFr?:string;desc:string;descFr?:string;image:string}>=bread?BREAD_STYLES:PIZZA_STYLES;
 function card(key:string){
  const s=styles[key];if(!s)return null;
  const disabled=disabledIds.includes(key),active=selected===key;
  const title=key==='laffa'?(fr?'Pain à wrap · Laffa':'Wrap bread · Laffa'):key==='piadina'?(fr?'Galette à garnir · Piadina':'Flatbread · Piadina'):!bread?t(`${key}.title`):(fr&&'nameFr' in s?s.nameFr:s.name);
  const description=usEnglish((key==='laffa'?(fr?'Grand pain souple à rouler autour de votre garniture.':'Large, soft bread to roll around your filling.'):key==='piadina'?(fr?'Galette italienne à garnir et plier comme un wrap.':'Italian flatbread to fill and fold like a wrap.'):!bread?t(`${key}.tagline`):(fr&&'descFr' in s?s.descFr:s.desc))??'',fr?'fr':'en'); // round 110 (4): "centre" for an American reader
  const family=bakeSandwichFamily(key);
  const meal=bread?BREAD_MEAL_EXAMPLES[key]:undefined;
  const speed=styleSpeedTag(key,{kitchenTemp:lastKitchen,fr});
  // Round 32 (9): a bread with no meal to go with it says nothing here ("Bread on its own" alone was a stray line).
  const use=bread?(family==='tartine'?(fr?'Pain seul · tartines':'Bread on its own · tartines'):family==='laffa'||family==='piadina'?(fr?'Pain seul · wraps':'Bread on its own · wraps'):family?(fr?'Pain seul · sandwichs':'Bread on its own · sandwiches'):null):null;
  // One photo per bread, chosen or not (round 31, item 10: the bread-and-meal photo pair on selection showed
  // avocado toast for a campagne).
  return <div key={key}><button className={`dough-style-card${bread?' bh-bread-style-card':''}`} type="button" aria-label={title} aria-describedby={speed?`bh-speed-${key}`:undefined} data-meal-src={meal?(meal.image??`/images/approved/sandwich/${meal.recipeId}.webp`):undefined} disabled={disabled} aria-pressed={active} onClick={()=>onSelect(key as StyleKey)}
   style={{display:'grid',alignItems:'center',gap:12,width:'100%',height:active&&selectedNote?.key===key?'auto':'100%',textAlign:'left',padding:12,border:active?'2px solid var(--terra)':'1px solid var(--border)',borderRadius:12,background:active?'var(--cream)':'var(--card)',color:'var(--char)',cursor:disabled?'not-allowed':'pointer',opacity:disabled?.55:1}}>
   {/* Round 67 (07): a bread card is a square thumbnail, the name, one sensory cue (the description's first sentence) and
       its timing; the selection tick sits in the photo's corner, so a chosen card does not grow. */}
   {bread?<span className="bh-bread-photos">
    <span className="bh-bread-photo"><span className="bh-bread-photo-frame"><Image src={s.image} alt="" fill sizes="96px" style={{objectFit:'cover',objectPosition:'center'}}/></span>{active&&<span data-style-tick aria-hidden="true" className="bh-bread-tick"><Tick size={16}/></span>}</span>
   </span>:<Image src={s.image} alt="" width={800} height={500} sizes="(max-width: 600px) 120px, 160px" loading="eager" style={{width:'100%',height:'auto',aspectRatio:'1',objectFit:'cover',background:'#f3ede3',borderRadius:8}}/>}
   <span className={bread?'bh-bread-card-copy':undefined} style={{minWidth:0}}>{bread&&<strong className="bh-bread-card-title" style={{display:'block',fontSize:16,lineHeight:1.3}}>{title}</strong>}{!bread&&<strong style={{display:'block',fontSize:16}}>{title}</strong>}{!bread&&active&&<span style={{display:'block',color:'var(--terra)',fontSize:12,fontWeight:600,marginTop:4}}><span aria-hidden="true">✓ </span>{fr?'Sélectionné':'Selected'}</span>}<span style={{display:'block',fontSize:bread?14:13,lineHeight:1.4,color:'var(--ash)',marginTop:bread?2:4}}>{bread?(description??'').replace(/^([^]+?[.!])\s[^]*$/,'$1'):description}</span>{speed&&<span data-speed-tag style={{display:'block',fontSize:12,fontWeight:600,color:'var(--gold-text)',marginTop:4}}><span aria-hidden="true">{speed.text}</span><span id={`bh-speed-${key}`} className="bh-visually-hidden">{speed.label}</span></span>}{!meal&&use&&<span style={{display:'block',fontSize:12,fontWeight:600,color:'var(--terra)',marginTop:6}}>{use}</span>}</span>
  </button>{disabled&&disabledNote&&<p style={{fontSize:12,color:'var(--smoke)',marginTop:4}}>{disabledNote}</p>}{active&&selectedNote?.key===key&&selectedNote.node}</div>;
 }
 if(!bread)return <div style={{display:'grid',gap:10}}>{Object.keys(styles).map(card)}</div>;
 return <div>
  <nav className="bh-bread-jumps" aria-label={fr?'Aller à un groupe de pains':'Jump to a bread group'}>{BREAD_GROUPS.map(item=><a key={item.id} href={`#bread-group-${item.id}`}>{/* The chips read as the headings they jump to (round 28). */fr?item.fr:item.en}</a>)}</nav>
  {BREAD_GROUPS.map(item=><section className="bh-bread-group" key={item.id} aria-labelledby={`bread-group-${item.id}`} style={{marginBottom:24}}><h3 className="bh-bread-group" id={`bread-group-${item.id}`} style={{fontSize:18,margin:'0 0 10px'}}>{fr?item.fr:item.en}</h3><div className="bh-bread-group-grid">{item.keys.map(card)}</div></section>)}
 </div>;
}

// Loads the style photos while the home page is open, with the same image props as the cards
// (so the same file is chosen), so the style page never shows empty frames that fill in
// one by one (16 Nov 2026: reported as a flash on first visit). Pizza's six and the bread
// photos above the fold only; low priority, so the home photos come first.
export function StylePhotoPreload(){
 const pizza=[...new Set(Object.values(PIZZA_STYLES).map(s=>s.image))];
 const bread=[...new Set((BREAD_GROUPS[0]?.keys??[]).map(k=>(BREAD_STYLES as Record<string,{image:string}>)[k]?.image).filter(Boolean))];
 return <div aria-hidden="true" style={{position:'absolute',width:1,height:1,overflow:'hidden',opacity:0,pointerEvents:'none',left:0,top:0}}>
  {pizza.map(src=><Image key={src} src={src} alt="" width={800} height={500} sizes="(max-width: 600px) 120px, 160px" loading="eager" fetchPriority="low"/>)}
  {bread.map(src=><span key={src} style={{position:'relative',display:'block',width:1,height:1}}><Image src={src} alt="" fill sizes="(max-width:700px) 50vw, 220px" loading="eager" fetchPriority="low"/></span>)}
 </div>;
}
