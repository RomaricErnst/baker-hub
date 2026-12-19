'use client';
import Image from 'next/image';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import {fillPictureHeight,shouldRefit,FILL_MAX_WIDTH,HOME_STRIP_MIN,HOME_STRIP_MIN_COMPACT,HOME_STRIP_CAP} from '../utils/fillHeight';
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
 // Round 80 (owner): on a phone the two photo strips take the height the screen has left, never an empty band. Measured
 // from the space actually left (visual viewport − where the block starts − what follows it − the block's content at
 // today's strip height), split equally, clamped to [today's size, about 180 px]. Re-measured only on mount, a width
 // change, a height change over 100 px (never Safari's toolbar collapsing while scrolling) and when content above or
 // inside changes (a Resume card or bake rows appearing, the fonts arriving).
 const gridRef=useRef<HTMLDivElement>(null);
 const [strip,setStrip]=useState<number|null>(null);
 const min=compact?HOME_STRIP_MIN_COMPACT:HOME_STRIP_MIN;
 useLayoutEffect(()=>{
  const grid=gridRef.current;if(!grid)return;
  const fill=grid.closest('[data-home-fill]') as HTMLElement|null;
  const content=grid.parentElement;
  if(!fill||!content)return;
  let ref:{w:number;h:number}|null=null;
  const size=()=>({w:window.innerWidth,h:Math.round(window.visualViewport?.height??window.innerHeight)});
  // What the page keeps below the cards: their own margin, then the margin and padding of each ancestor nothing visible follows.
  const trailing=()=>{
   let t=parseFloat(getComputedStyle(grid).marginBottom)||0;
   let child:HTMLElement=fill;
   const lastShown=(el:HTMLElement)=>{for(let n=el.nextElementSibling;n;n=n.nextElementSibling)if(n.tagName!=='SCRIPT'&&n.getBoundingClientRect().height>0)return false;return true;};
   for(let i=0;i<4;i++){const p=child.parentElement;if(!p||p===document.body||!lastShown(child))break;t+=(parseFloat(getComputedStyle(child).marginBottom)||0)+(parseFloat(getComputedStyle(p).paddingBottom)||0);child=p;}
   return t;
  };
  const measure=()=>{
   if(!ref)return;
   if(ref.w>FILL_MAX_WIDTH){setStrip(null);fill.removeAttribute('data-filled');return;}
   const strips=grid.querySelectorAll<HTMLElement>('.bh-opening-foods');
   if(!strips.length)return;
   const current=strips[0].getBoundingClientRect().height;
   const first=content.firstElementChild as HTMLElement|null;
   const top=(first??grid).getBoundingClientRect().top;
   const contentH=grid.getBoundingClientRect().bottom-top;
   const next=fillPictureHeight({viewportH:ref.h,blockTop:fill.getBoundingClientRect().top+window.scrollY,bottomMargin:trailing(),contentH,current,count:strips.length,min,cap:HOME_STRIP_CAP});
   // Grown strips fill the block, so the title sits right under what is above it (no centring band).
   if(next>min)fill.setAttribute('data-filled','');else fill.removeAttribute('data-filled');
   setStrip(prev=>prev===next?prev:next);
  };
  const refit=()=>{const s=size();if(shouldRefit(ref,s)){ref=s;measure();}};
  refit();
  window.addEventListener('resize',refit);
  window.visualViewport?.addEventListener('resize',refit);
  // Content above (a Resume card, bake rows) or inside (fonts) changing moves or resizes the block: same viewport, new fit.
  let lastTop=NaN,lastH=NaN;
  const ro=new ResizeObserver(()=>{const r=fill.getBoundingClientRect();const t=r.top+window.scrollY;const h=content.getBoundingClientRect().height;if(Math.abs(t-lastTop)<1&&Math.abs(h-lastH)<1)return;lastTop=t;lastH=h;measure();});
  ro.observe(document.body);ro.observe(content);
  document.fonts?.ready.then(measure).catch(()=>{});
  return()=>{window.removeEventListener('resize',refit);window.visualViewport?.removeEventListener('resize',refit);ro.disconnect();fill.removeAttribute('data-filled');};
 },[min]);
 const choices=[
  {type:'pizza' as BakeType,title:'Pizza',description:fr?'Ronde, en plaque ou en moule.':'Round, tray or pan.',images:['/images/approved/opening-v2/pizza.webp','/images/approved/pizza-style/new-york-whole-v3.webp','/images/approved/pizza-style/roman-teglia-potato.webp']},
  {type:'bread' as BakeType,title:fr?'Pain & repas':'Bread & meals',description:fr?'Pains, sandwichs et wraps.':'Loaves, sandwiches & wraps.',images:['/images/approved/opening-v2/bread.webp','/images/approved/sandwich/pita-poulet-cru-citron.webp','/images/approved/sandwich/laffa-falafel-houmous.webp']},
 ];
 return <div ref={gridRef} className="bake-kind-grid" data-strip-h={strip??undefined} style={{display:'grid',gap:10,marginBottom:16,...(strip?{'--bh-strip-h':`${strip}px`}:{})} as CSSProperties}>{choices.map(choice=> <button key={choice.type} className="bh-opening-choice" type="button" data-early-family={choice.type} onClick={()=>onSelect(choice.type)} aria-labelledby={`opening-title-${choice.type}`} aria-describedby={`opening-description-${choice.type}`}>
  {/* Round 67 (05): the name and its arrow above the photos, a shallower crop and one short line, so both cards show
      within the first 480 px at 320 px wide. */}
  <strong style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 16px 6px',fontSize:22}}><span id={`opening-title-${choice.type}`}>{choice.title}</span><span aria-hidden="true">→</span></strong>
  <div className={`bh-opening-foods${compact?' is-compact':''}`} aria-hidden="true">{choice.images.map((src,index)=><span key={src}><Image src={src} alt="" fill sizes="(max-width:600px) 60vw, 300px" priority={index===0}/></span>)}</div>
  <span id={`opening-description-${choice.type}`} style={{display:'block',padding:'6px 16px 8px',fontSize:15,lineHeight:1.45,color:'var(--ash)'}}>{choice.description}</span>
 </button>)}</div>;
}
