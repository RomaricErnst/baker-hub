'use client';
import {useLayoutEffect} from 'react';

/** A page transition owns scroll until the reader starts a new interaction.
 * Safari can finish dismissing its keyboard/toolbar after React has painted.
 * Reconcile those viewport changes, never use delayed scroll timers that can
 * pull a reader back after they have started scrolling or editing. */
/** Round 69: a place on the page found again by its element (a step opened from a named task, the Recipe row the baker
 *  left from), held at `offset` px below the bars while the page settles; `fallback` px when no element is found. */
export type PageAnchor={find:()=>{el:HTMLElement;offset:number}|null;fallback?:number};
/** The bottom of the sticky header and bake bar: what a landing sits under. */
export function pageBarsBottom(){
 return Math.max(0,document.querySelector('.bh-header-stack')?.getBoundingClientRect().bottom??0,document.querySelector('.bh-bake-navigator')?.getBoundingClientRect().bottom??0);
}
/** How long a landing is held while lists, images and fonts settle (no reader input meanwhile). */
const ANCHOR_SETTLE_MS=1500;
export function usePageTop(pageKey:string,takeReturn?:(pageKey:string)=>number|PageAnchor|null){
 useLayoutEffect(()=>{
  let interacted=false,settling=true,frame=0,secondFrame=0,anchorFrame=0;
  // Round 64: a page the reader comes back to (the Recipe, from Preparation's "Back to Recipe") opens where they left it.
  // Round 117: choices changed since the recipe: the page opens on the card that says so, never past it on a step.
  const back=document.querySelector('[data-stale-card]')?0:takeReturn?.(pageKey)??0;
  const anchor=typeof back==='object'?back:null;
  const anchorTop=()=>{
   if(!anchor)return null;
   const hit=anchor.find();
   if(!hit||!hit.el.getClientRects().length)return anchor.fallback??null;
   return Math.max(0,Math.round(hit.el.getBoundingClientRect().top+window.scrollY-pageBarsBottom()-hit.offset));
  };
  const target=typeof back==='number'?back:0;
  const viewport=window.visualViewport;
  const reset=()=>{if(interacted)return;const top=anchor?anchorTop():target;if(top!==null&&Math.abs(window.scrollY-top)>1)window.scrollTo({top,left:0,behavior:'instant'});};
  const stop=()=>{interacted=true;};
  const scroll=()=>{
   if(anchor||target>0||window.scrollY<=0||interacted)return;
   // Safari can restore a small offset after paint without emitting resize.
   // Repair an obscured arrival heading, not intentional/programmatic travel
   // further down the document (e.g. focusing a control below the fold).
   const header=document.querySelector('.bh-header-stack')?.getBoundingClientRect();
   const bar=document.querySelector('.bh-bake-navigator')?.getBoundingClientRect();
   const edge=Math.max(header?.bottom??0,bar?.bottom??0);
   const heading=Array.from(document.querySelectorAll<HTMLElement>('.bh-page-title')).find(el=>el.getClientRects().length>0);
   const bounds=heading?.getBoundingClientRect();
   // Round 114: the one-row header is about half as tall; the offsets repaired (up to about 120 px) are not.
   if(bounds&&window.scrollY<=Math.max(edge,120)&&bounds.top<edge&&bounds.bottom>0){reset();return;}
   settling=false;
  };
  const viewportChanged=()=>{if(!interacted){reset();cancelAnimationFrame(frame);frame=requestAnimationFrame(reset);}};
  const restore=()=>{interacted=false;if(document.activeElement instanceof HTMLElement)document.activeElement.blur();viewportChanged();};
  const previous=history.scrollRestoration;history.scrollRestoration='manual';
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  // Keyboard and screen-reader users continue from the new page's heading, not from the top of the document.
  const arrival=Array.from(document.querySelectorAll<HTMLElement>('.bh-page-title')).find(el=>el.getClientRects().length>0);
  if(arrival){arrival.tabIndex=-1;arrival.focus({preventScroll:true});}
  reset();
  frame=requestAnimationFrame(()=>{if(settling)reset();secondFrame=requestAnimationFrame(()=>{if(settling)reset();});});
  // Round 69: an anchored landing follows its element until the layout settles (the step opens, the recipe's rows
  // render), then lets go; any reader input ends it at once.
  if(anchor){const until=performance.now()+ANCHOR_SETTLE_MS;const follow=()=>{if(interacted||performance.now()>until)return;reset();anchorFrame=requestAnimationFrame(follow);};anchorFrame=requestAnimationFrame(follow);}
  window.addEventListener('pointerdown',stop,{passive:true});
  window.addEventListener('touchmove',stop,{passive:true});
  window.addEventListener('wheel',stop,{passive:true});
  window.addEventListener('keydown',stop);
  window.addEventListener('scroll',scroll,{passive:true});
  window.addEventListener('resize',viewportChanged,{passive:true});
  window.addEventListener('pageshow',restore);
  viewport?.addEventListener('resize',viewportChanged,{passive:true});
  viewport?.addEventListener('scroll',scroll,{passive:true});
  return()=>{cancelAnimationFrame(frame);cancelAnimationFrame(secondFrame);cancelAnimationFrame(anchorFrame);history.scrollRestoration=previous;
   window.removeEventListener('pointerdown',stop);window.removeEventListener('touchmove',stop);window.removeEventListener('wheel',stop);window.removeEventListener('keydown',stop);window.removeEventListener('scroll',scroll);window.removeEventListener('resize',viewportChanged);window.removeEventListener('pageshow',restore);viewport?.removeEventListener('resize',viewportChanged);viewport?.removeEventListener('scroll',scroll);
  };
 },[pageKey,takeReturn]);
}
