'use client';
import Image from 'next/image';
import {useEffect} from 'react';
import {Arrow} from './Chevron';
import type {BakeType} from '../data';
interface Props {fr:boolean;onSelect:(type:BakeType)=>void;compact?:boolean;/** Links stand above the photos. */under?:boolean;}
/** Two actions. The food examples are illustrative, never extra menu items. */
export default function OpeningChoices({fr,onSelect,compact=false,under=false}:Props){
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
 // Round 114: one photo each. Round 145: on a first visit one above the other, the name on the photo; side by side under a bake.
 const choices=[
  {type:'pizza' as BakeType,title:'Pizza',image:'/images/approved/opening-v2/pizza.webp'},
  {type:'bread' as BakeType,title:fr?'Pain & repas':'Bread & meals',image:'/images/approved/opening-v2/bread.webp'},
 ];
 return <div className="bake-kind-grid" data-compact={compact||undefined} data-under={under||undefined}>{choices.map(choice=><button key={choice.type} className="bh-opening-choice" type="button" data-early-family={choice.type} onClick={()=>onSelect(choice.type)}>
  <span className="bh-photo bh-opening-photo" aria-hidden="true"><Image src={choice.image} alt="" fill sizes={compact?'(max-width:600px) 50vw, 320px':'(max-width:600px) 100vw, 360px'} priority={!compact}/></span>
  <span className="bh-opening-name"><span id={`opening-title-${choice.type}`}>{choice.title}</span><Arrow/></span>
 </button>)}</div>;
}
