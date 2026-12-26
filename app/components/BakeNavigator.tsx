'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {BAKE_DESTINATIONS,type BakeDestination} from '../lib/bakeNavigation';
import FitLine from './FitLine';
import Chevron, {Arrow} from './Chevron';
const icons:Record<BakeDestination,string>={
  batch:'M4 9h16l-2 11H6L4 9Z M8 9l4-6 4 6 M9 13v3 M15 13v3',
  organisation:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6',
  recipe:'M5 3h14v18H5V3Z M8 7h8 M8 11h8 M8 15h5',
  shopping:'M5 7h14l2 14H3L5 7Z M8 7V5a4 4 0 0 1 8 0v2',
  protocol:'M3 5l2 2 3-4 M11 5h10 M3 12l2 2 3-4 M11 12h10 M3 19l2 2 3-4 M11 19h10',
  service:'M3 18h18 M5 15a7 7 0 0 1 14 0H5Z M12 6V4 M10 4h4 M2 21h20',
};
export function DestinationIcon({destination}:{destination:BakeDestination}){
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={icons[destination]} /></svg>;
}

/** One answer in My bake, as listed in the sheet. `group` splits Custom into The basics and Customize. */
export type BakeStepLink = {label:string; value?:string|null; disabled?:boolean; current?:boolean; group?:'basics'|'custom'; onChoose:()=>void};

// What each part of the bake is for, in a few words under its name.
const SUBTITLES:Record<string,{en:string;fr:string}> = {
  batch:{en:'Style, quantity, time',fr:'Style, quantité, heure'},
  recipe:{en:'Dough and timings',fr:'Pâte et horaires'},
  meal:{en:'Optional · choose toppings',fr:'Facultatif · choisir les garnitures'},
  fillings:{en:'Optional · choose fillings',fr:'Facultatif · choisir les garnitures'},
  shopping:{en:'What to buy',fr:'Ce qu’il faut acheter'},
  protocol:{en:'Mix, rise and shape',fr:'Pétrir, pointer, façonner'},
  service:{en:'Oven and service',fr:'Four et service'},
};

/*
 * One control for moving around a bake, in the page's one bar since round 114 (Home · this · Menu). Two lines: where you
 * are, then what the plan asks for ("Now: Start Dough", "Next: Fold 1 · 6:45pm", "Starts Sat 4:30pm"), the tally on the
 * Pizza menu, or the question on screen during setup. It opens the bake: its name, date and strip, then the journey from
 * your choices to the table. A ring marks where you are, what is behind you is ticked, and the parts that need a recipe
 * wait, greyed, until it exists. While My choices is the current part its answers are listed under it.
 */
/** The bar's second line. `when` never shortens; `sr` is the whole sentence for screen readers. */
export interface BarLine { text:string; when?:string; sr?:string; due?:boolean }
export default function BakeNavigator({active,fr,onChange,recipeMeal,shoppingStatus,contextLabel,stepLabel,steps,recipeReady=true,title,when,onChangeTime,bar,headline,bakeTimeSet=false,line,toppings,barInOven=false}:{
  /** The strip of the dough's places, at the top of the sheet once the plan has one. */
  line?:ReactNode;
  contextLabel?:string;active:BakeDestination;fr:boolean;onChange:(destination:BakeDestination)=>void;
  /** Round 83: `status` is the Pizza menu row's status from `menuStatus` (the Recipe's errand row reads the same words). */
  recipeMeal?:{label:string;recipeLabel?:string;pizza?:boolean;active:boolean;selected:boolean;/** The tick: every pizza chosen (3 of 4 is not done). */complete?:boolean;chosen?:string;status?:string[];onChoose:()=>void};
  /** Round 83: the Shopping list's status once the recipe exists (`shoppingStatus`, the same words as the Recipe's row). */
  shoppingStatus?:string[];
  /** The setup step on screen. */
  stepLabel?:string;
  /** My choices' answers, listed under it in the sheet while it is the current part. */
  steps?:BakeStepLink[];
  /** False until the recipe exists: Recipe, Shopping list, Preparation and Baking & serving wait. */
  recipeReady?:boolean;
  /** The sheet's heading and date once there is a plan, with the way to another bake time. */
  title?:string;when?:string;onChangeTime?:()=>void;
  /** The plan's line, and whether its step is the oven's: said under Preparation or Baking & serving in the sheet too. */
  bar?:BarLine;barInOven?:boolean;
  /** My choices in one line while it is the current part: "4 Neapolitan pizzas · Sun 22 Nov, 7:00pm" (the what alone before a bake time). */
  headline?:string;
  /** The bake time is set: a Recipe still to come waits for "Create my recipe", not for the bake time. */
  bakeTimeSet?:boolean;
  /** The toppings' own page, under Preparation: any time before the bake. */
  toppings?:{label:string;/** Its row in the sheet, where the choosing has the same short name (a bread's fillings). */row?:string;line:string;active:boolean;done:boolean;onChoose:()=>void};
}){
  const [open,setOpen]=useState(false);
  const trigger=useRef<HTMLButtonElement>(null);
  const sheet=useRef<HTMLDivElement>(null);
  // After a choice the new page takes focus (its title); only a plain close returns it to the bar.
  const navigated=useRef(false);
  const [openGroup,setOpenGroup]=useState<'basics'|'custom'|null>(null);
  // My bake's answers fold into one line so the whole journey fits the sheet (16 Nov 2026 review).
  const [choicesOpen,setChoicesOpen]=useState(false);
  const dragFrom=useRef<number|null>(null);
  useEffect(()=>setOpen(false),[active]);
  useEffect(()=>{
    if(!open)return;
    navigated.current=false;
    const previous=document.activeElement as HTMLElement|null;
    const overflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    sheet.current?.focus();
    const keydown=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){setOpen(false);return;}
      if(e.key!=='Tab')return;
      const items=Array.from(sheet.current?.querySelectorAll<HTMLElement>('button:not(:disabled)')??[]);
      const first=items[0],last=items[items.length-1];
      if(!first)return;
      if(e.shiftKey&&(document.activeElement===first||document.activeElement===sheet.current)){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    };
    document.addEventListener('keydown',keydown);
    return()=>{document.removeEventListener('keydown',keydown);document.body.style.overflow=overflow;if(!navigated.current&&previous?.isConnected)previous.focus({preventScroll:true});};
  },[open]);
  function choose(action:()=>void){navigated.current=true;setOpen(false);action();}

  const section = active === 'organisation' ? 'batch' : active;
  const name=(id:BakeDestination)=>{const d=BAKE_DESTINATIONS.find(item=>item.id===id)!;return fr?d.fr:d.en;};
  const currentName=active==='recipe'&&recipeMeal?.active?recipeMeal.label:toppings?.active?toppings.label:name(section);
  // The tally leads on the Pizza menu; the question on screen leads in setup, unless a step of the plan is due.
  const second:BarLine|null=recipeMeal?.active&&contextLabel?{text:contextLabel}:stepLabel&&!bar?.due?{text:stepLabel}:bar??(contextLabel?{text:contextLabel}:null);

  type Part={key:string;label:string;sub:string|string[];current:boolean;locked:boolean;optional?:boolean;done?:boolean;go:()=>void};
  const parts:Part[]=[
    {key:'batch',label:name('batch'),sub:fr?SUBTITLES.batch.fr:SUBTITLES.batch.en,current:section==='batch'&&!recipeMeal?.active,locked:false,done:recipeReady,go:()=>onChange('batch')},
    {key:'recipe',label:recipeMeal?.recipeLabel??name('recipe'),sub:fr?SUBTITLES.recipe.fr:SUBTITLES.recipe.en,current:section==='recipe'&&!recipeMeal?.active,locked:!recipeReady,done:recipeReady,go:()=>onChange('recipe')},
    // "Optional" only while nothing is picked (round 23, item 11); then what is picked ("3 of 4 chosen").
    ...(recipeMeal?[{key:'meal',label:recipeMeal.label,sub:recipeMeal.status??(recipeMeal.selected&&recipeMeal.chosen?recipeMeal.chosen:(recipeMeal.pizza===false?SUBTITLES.fillings:SUBTITLES.meal)[fr?'fr':'en']),current:recipeMeal.active,locked:false,optional:!recipeMeal.selected,done:recipeMeal.complete??recipeMeal.selected,go:recipeMeal.onChoose}]:[]),
    {key:'shopping',label:name('shopping'),sub:shoppingStatus??(fr?SUBTITLES.shopping.fr:SUBTITLES.shopping.en),current:section==='shopping',locked:!recipeReady,go:()=>onChange('shopping')},
    {key:'protocol',label:name('protocol'),sub:fr?SUBTITLES.protocol.fr:SUBTITLES.protocol.en,current:section==='protocol'&&!toppings?.active,locked:!recipeReady,go:()=>onChange('protocol')},
    ...(toppings?[{key:'toppings',label:toppings.row??toppings.label,sub:toppings.line,current:toppings.active,locked:!recipeReady,done:toppings.done,go:toppings.onChoose}]:[]),
    {key:'service',label:name('service'),sub:fr?SUBTITLES.service.fr:SUBTITLES.service.en,current:section==='service',locked:!recipeReady,go:()=>onChange('service')},
  ];
  const curIndex=parts.findIndex(p=>p.current);
  const lastDone=parts.reduce((last,part,index)=>!part.current&&part.done?index:last,-1);

  const stepRow=(step:BakeStepLink)=><button key={step.label} type="button" disabled={step.disabled} aria-current={step.current?'step':undefined}
    className={`bh-journey-step${step.current?' is-now':''}`} onClick={()=>choose(step.onChoose)}>
    <span className="bh-journey-step-text">
      <span className="bh-journey-step-label">{step.label}</span>
      <span className={`bh-journey-step-value${step.value?'':' is-todo'}`}>{step.current&&!step.value?(fr?'En cours':'Choosing now'):step.value||(fr?'À choisir':'To choose')}</span>
    </span>
    {!step.disabled&&<Arrow/>}
  </button>;
  const stepCard=()=>{
    if(!steps?.length)return null;
    if(!choicesOpen){
      // One headline line and See all (round 7, owner's option A): the sheet is a map of the journey,
      // not a second review screen; the bar already names the step, so no step label here.
      const answered=steps.filter(step=>step.value).map(step=>step.value).join(', ');
      const line=headline??answered;
      return <div className="bh-journey-headline">
        <p data-journey-headline className={line?undefined:'is-todo'}>{line||(fr?'À choisir':'To choose')}</p>
        <button type="button" className="bh-journey-choices" aria-expanded={false} onClick={()=>setChoicesOpen(true)}>{fr?'Tout voir':'See all'}<Chevron/></button>
      </div>;
    }
    if(!steps.some(step=>step.group==='custom'))return <div className="bh-journey-steps">{steps.map(stepRow)}</div>;
    const groups:[('basics'|'custom'),string][]=[['basics',fr?'Les bases':'The basics'],['custom',fr?'Personnaliser':'Customize']];
    const here=steps.find(step=>step.current)?.group??null;
    const shown=openGroup??here??'basics';
    return <div className="bh-journey-steps">{groups.map(([key,label])=>{
      const items=steps.filter(step=>(step.group??'basics')===key);
      if(!items.length)return null;
      const isOpen=shown===key;
      const answered=items.filter(step=>step.value).map(step=>step.value).join(', ');
      return <div key={key}>
        <button type="button" className={`bh-journey-group${isOpen?' is-open':''}`} aria-expanded={isOpen} onClick={()=>setOpenGroup(key)}>
          <span className="bh-journey-group-label">{label}</span>
          {!isOpen&&<span className={`bh-journey-group-value${answered?'':' is-todo'}`}>{answered||(fr?'À choisir':'To choose')}</span>}
          <Chevron up={isOpen}/>
        </button>
        {isOpen&&items.map(stepRow)}
      </div>;
    })}</div>;
  };

  return <>
    <button ref={trigger} type="button" className="bh-bar-button bh-bake-navigator bh-navigator-current bh-bake-navigator-trigger" aria-haspopup="dialog" aria-expanded={open} onClick={()=>{setOpenGroup(null);setChoicesOpen(false);setOpen(true);}}>
      <span className="bh-bar-section"><span className="bh-navigator-name">{currentName}</span><Chevron/></span>
      {second&&<>
        <span className="bh-bar-line" data-due={second.due||undefined} aria-hidden={second.sr?true:undefined}><span data-navigator-bake className="bh-navigator-bake">{second.text}</span>{second.when&&<span data-navigator-when className="bh-navigator-when">{` · ${second.when}`}</span>}</span>
        {second.sr&&<span data-navigator-sr className="bh-visually-hidden">{` · ${second.sr}`}</span>}</>}
      <span className="bh-visually-hidden">{fr?' · voir toute la fournée':' · see your whole bake'}</span>
    </button>
    {open&&createPortal(<>
      <div className="bh-journey-scrim" onClick={()=>setOpen(false)}/>
      <div ref={sheet} role="dialog" aria-modal="true" aria-label={fr?'Votre fournée':'Your bake'} tabIndex={-1} className="bh-journey-sheet"
        onTouchStart={e=>{dragFrom.current=(sheet.current?.scrollTop??0)<=0?e.touches[0].clientY:null;}}
        onTouchEnd={e=>{const from=dragFrom.current;dragFrom.current=null;if(from!==null&&e.changedTouches[0].clientY-from>70)setOpen(false);}}>
        {/* Pull down to close, like the other sheets; the scrim closes it too. */}
        <span aria-hidden="true" className="bh-journey-handle"/>
        <div className="bh-journey-head">
          <h2>{title??(fr?'Votre fournée':'Your bake')}</h2>
          <button type="button" className="bh-journey-done" onClick={()=>setOpen(false)}>{fr?'Fermer':'Close'}</button>
        </div>
        {when&&<p className="bh-journey-summary"><span>{when}</span>{onChangeTime&&<button type="button" className="bh-act" data-change-bake-time onClick={()=>choose(onChangeTime)}>{fr?'Changer l’heure':'Change bake time'}</button>}</p>}
        {line&&<div data-navigator-line>{line}</div>}
        <nav aria-label={fr?'Votre fournée':'Your bake'}>
          <ol className="bh-journey">
            {parts.map((part,index)=>{
              // A tick means done (choices made, recipe generated, pizzas chosen), not "earlier in the list".
              const done=!part.current&&!!part.done;
              const passed=!part.current&&curIndex>=0&&index<curIndex;
              return <li key={part.key} className={[part.current?'is-current':'',done?'is-done':'',passed?'is-passed':'',part.locked?'is-locked':'',part.key==='toppings'?'is-sub':'',index<lastDone?'is-line-full':'',index===lastDone&&index>0?'is-line-top':''].filter(Boolean).join(' ')}>
                <span aria-hidden="true" className="bh-journey-node"/>
                <button type="button" disabled={part.locked} aria-current={part.current?'page':undefined} aria-describedby={part.locked?`bh-journey-sub-${part.key}`:undefined} onClick={()=>choose(part.go)} className="bh-journey-part">
                  <span className="bh-journey-name"><span {...(part.key==='meal'||part.key==='toppings'?{}:{'data-destination-label':''})}>{part.label}</span>{part.current&&<span className="bh-visually-hidden">{fr?' · vous êtes ici':' · you are here'}</span>}</span>
                  {/* The headline under My choices says what the choices are; "Style, quantity, time" above it would repeat that. */}
                  {!(part.key==='batch'&&part.current&&steps?.length)&&<span aria-hidden="true" id={`bh-journey-sub-${part.key}`} className="bh-journey-sub">{part.locked?(part.key==='recipe'?(bakeTimeSet?(fr?'Prête quand vous créez votre recette':'Ready when you create your recipe'):(fr?'Prête dès l’heure de cuisson choisie':'Ready once you set the bake time')):(fr?'S’ouvre avec votre recette':'Opens with your recipe')):bar&&part.key===(barInOven?'service':'protocol')?`${bar.text}${bar.when?` · ${bar.when}`:''}`:Array.isArray(part.sub)?<FitLine key={part.sub.join('|')} as="span" wrapLast variants={part.sub}/>:part.sub}</span>}
                  {!part.current&&!part.locked&&<span className="bh-journey-go"><Arrow/></span>}
                </button>
                {part.key==='batch'&&part.current&&stepCard()}
              </li>;
            })}
          </ol>
        </nav>
      </div>
    </>,document.body)}
  </>;
}
