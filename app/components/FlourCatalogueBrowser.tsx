'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {useLocale} from 'next-intl';
import {markPageBack} from '../lib/pageBack';
import {FLOUR_DB,FLOUR_PHOTO_PROVENANCE,publishedW,migrateFlourBlend,type FlourEntry} from '@/lib/flourDatabase';
import {FLOUR_DATA,ALL_STYLES,type FlourKey,type FlourBlend,type WSource} from '../data';
import {percentRange,formatPercent,shoppingPlace,usEnglish} from '../utils/units';
import FitLine from './FitLine';
import {type DurationChip,type DurationAsk,claimsPlan,durationEvidence,durationBadge,durationGroupTitle,durationNoMatch,durationShowAll,durationChipLabel,durationDetailLines} from '../utils/durationEvidence';

export function flourTypeLabel(type:string,fr:boolean){
 const labels:Record<string,[string,string]>={all_purpose:['All-purpose','Tout usage'],bread:['Bread flour','Farine de pain'],bread_flour:['Bread flour','Farine de pain'],french:['French wheat flour','Farine de blé française'],french_wheat_flour:['French wheat flour','Farine de blé française'],wheat:['Wheat','Blé'],whole_spelt:['Whole spelt','Épeautre complet'],whole_wheat:['Whole wheat','Blé complet'],wholemeal:['Whole wheat','Blé complet'],high_gluten:['High-gluten','Farine de force'],pastry:['Pastry','Pâtisserie'],rye:['Rye','Seigle'],semolina:['Semolina','Semoule'],spelt:['Spelt','Épeautre'],'t45_blend':['T45 blend','Mélange T45']};
 const label=labels[type.toLowerCase().replace(/\s+/g,'_')];return label?label[fr?1:0]:/^t\d+$/i.test(type)?type.toUpperCase():type;
}
export function flourBehaviour(entry:FlourEntry):FlourKey {
 const key=entry.type.toLowerCase().replace(/\s+/g,'_');
 const types:Record<string,FlourKey>={bread:'bread',t65:'bread',t55:'allpurpose',t45:'allpurpose',t45_blend:'allpurpose',t80:'bread',t85:'wholemeal',t110:'wholemeal',t150:'wholemeal',high_gluten:'manitoba',all_purpose:'allpurpose',allpurpose:'allpurpose',wholemeal:'wholemeal',whole_wheat:'wholemeal',whole_spelt:'wholemeal',rye:'rye',semolina:'semolina',manitoba:'manitoba',pastry:'allpurpose'};
 // Round 59 (owner): T85 (Cairnspring Trailblazer, a high-extraction flour with bran and germ) reads as the engine's
 // high-extraction class, wholemeal (as T110), not bread flour: the engine has no lighter wholemeal type.
 // Italian 00/0/1 and other unmapped types are pizza 00 (Round 57, owner: W never changes hydration, so a
 // published W of 270+ no longer switches the tile to strong 00, whose type adds 2 points of water). A published W
 // sets the fermentation tolerance itself (publishedW → flourTolerance in data.ts).
 return types[key]||'pizza00';
}
/** The W the engine reads for a catalogue product: its published W (a range's middle), else the catalogue's figure,
 *  else its type's. */
export function flourEngineW(entry:FlourEntry){return publishedW(entry)??entry.w??FLOUR_DATA[flourBehaviour(entry)].w;}
/** A catalogue product's W source: 'exact' when its mill (or a named specialist) publishes it, else 'typical'. */
export function catalogueWSource(entry:FlourEntry):'exact'|'typical'{return publishedW(entry)!=null?'exact':'typical';}
/** Round 57 (O3): a saved blend re-reads each catalogue product it names with today's rules (tile by the flour's type,
 *  the mill's published W as stated), so a bake reopened after the rule changed plans as a new one would. A W the baker
 *  typed or the scanner read ('manual', 'photo') and a manual flour are the baker's and stay. */
export function withCatalogueRules<B extends FlourBlend>(input:B):B{
 // Round 89: a product folded into another (Caputo Cuoco → Caputo Saccorosso) is read as the kept one first.
 const blend=migrateFlourBlend(input);
 const plain=(t:string)=>t.replace(/[’‘]/g,"'").trim();
 const find=(name?:string)=>name?FLOUR_DB.find(f=>plain(`${f.brand} ${f.name}`)===plain(name)):undefined;
 const manual=blend as B&{manualFlour1?:unknown;manualFlour2?:unknown;manualFlour3?:unknown};
 const kept=(src?:WSource)=>src==='manual'||src==='photo';
 let next:B=blend;
 const e1=!manual.manualFlour1&&!kept(blend.w1Source)?find(blend.brandProduct):undefined;
 if(e1){const w=flourEngineW(e1);next={...next,flour1:flourBehaviour(e1),w1:w,wOverride:w,w1Source:catalogueWSource(e1)};}
 const e2=blend.flour2&&!manual.manualFlour2&&!kept(blend.w2Source)?find(blend.customFlour2Name):undefined;
 if(e2)next={...next,flour2:flourBehaviour(e2),w2:flourEngineW(e2),w2Source:catalogueWSource(e2)};
 const e3=blend.flour3&&!manual.manualFlour3&&!kept(blend.w3Source)?find(blend.customFlour3Name):undefined;
 if(e3)next={...next,flour3:flourBehaviour(e3),w3:flourEngineW(e3),w3Source:catalogueWSource(e3)};
 return next;
}
const normal=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[_-]/g,' ').replace(/[’‘]/g,"'");
// Round 108 (Kenji: "Allinson / Allinson's, Marriage's / Marriages, Molini Pivetti / Pivetti …" as separate filter
// options): one option per mill, under the mill's own name.
const BRAND_ALIASES:Record<string,string>={'Allinson':"Allinson's",'Marriages':"Marriage's",'Pivetti':'Molini Pivetti','Mulino Casillo':'Molino Casillo','Mulino Rossetto':'Molino Rossetto','Nisshin':'Nisshin Seifun'};
const brandOption=(brand:string)=>{const name=brand.replace(/[’‘]/g,"'").trim();return BRAND_ALIASES[name]??name;};
export const flourTypeOption=(type:string)=>normal(flourTypeLabel(type,false)).replace(/\s+/g,'_');
/** Round 37 (16): a search for a gluten-free flour ("gluten free", "sans gluten", "celiac", "coeliac", « cœliaque »,
 *  or "gluten" alone) is answered with one kind line, never with high-gluten flours. */
export function glutenFreeQuery(query:string){const q=normal(query).replace(/[œ]/g,'oe').trim();return /\b(celiac|coeliac|coeliaque|celiaque|coeliaques|celiaques)\b/.test(q)||/\bgluten\b/.test(q)&&(/\b(free|sans|without|no|gf)\b/.test(q)||q==='gluten');}
/** Round 58 (FB gap 2): a search in the baker's own words. French and English names of a kind of flour ("farine à pain",
 *  "farine de force", "gruau", "complète", "bise", "tout usage") find the flours of that kind; "farine", "flour" and small
 *  words are not needed to match. */
const SEARCH_STOP=new Set(['farine','farines','flour','flours','de','du','des','d','a','au','la','le','l','les','type','pour','for','the','of']);
const KIND_WORDS:Record<string,string>={pizza00:'pizza 00 italienne italian',bread:'pain bread boulangere boulanger strong',allpurpose:'tout usage menage all purpose plain patisserie',wholemeal:'complete complet integrale whole wheat wholemeal bise',rye:'seigle rye',semolina:'semoule semola ble dur durum',manitoba:'force forte manitoba strong gruau high gluten'};
const STRONG_NAME=/\b(strong|very strong|gruau|forte?|manitoba|high gluten|high protein|power|all trumps|kyrol|lancelot)\b/;
/** Round 90 (2): a French or Italian type is one word, however it is typed: "T 65", "t-65", "type 65" read as "t65", and
 *  "tipo 00" / "type 00" as "00". */
export function joinFlourTypes(text:string){return text.replace(/\b(?:t|type)\s+(45|55|65|80|85|110|150)\b/g,'t$1').replace(/\b(?:type|tipo)\s+(0{1,2})\b/g,'$1');}
/** A type token ("t65", "00", "0") matches a whole word only: "65" of "365" or "00" of "1000" never answers it. */
const TYPE_TOKEN=/^(t\d{2,3}|0{1,2})$/;
export function queryTokens(query:string){const tokens=joinFlourTypes(normal(query).replace(/[œ]/g,'oe')).split(/\s+/).filter(Boolean);const kept=tokens.filter(t=>!SEARCH_STOP.has(t));return kept.length?kept:tokens;}
export function tokenIn(text:string,token:string){return TYPE_TOKEN.test(token)?new RegExp(`(^|[^a-z0-9])${token}($|[^a-z0-9])`).test(text):text.includes(token);}
export function flourSearchText(entry:FlourEntry){const aliases:Record<string,string>={rye:'seigle',wholemeal:'whole wheat complete integrale',bread:'pain bread flour',all_purpose:'all purpose tout usage',spelt:'epeautre',semolina:'semoule semola'};const name=normal([entry.brand,entry.name,entry.manufacturerType||''].join(' '));const kind=flourBehaviour(entry);return joinFlourTypes(normal([entry.brand,entry.name,...(entry.aliases??[]),entry.type,entry.manufacturerType||'',aliases[entry.type]||'',KIND_WORDS[kind]||'',STRONG_NAME.test(name)?'force forte strong':'',/^t\d+$/i.test(entry.type)&&+entry.type.slice(1)>=80&&+entry.type.slice(1)<110?'bise':''].join(' ')));}
export function matchesFlour(entry:FlourEntry,query:string){const text=flourSearchText(entry);return queryTokens(query).every(token=>tokenIn(text,token));}
/** Round 90 (1): one of the baker's own flours that is not a catalogue product as such (a blend, a flour typed by hand, a
 *  product with the baker's own W): found by its own words or by any of its products' words, token by token. */
/** Round 90 (1): the saved flours a search or a filter adds to the catalogue's rows: every match that is not already a
 *  listed product's row (that row carries it); a brand, type or country filter passes when one of its products does. */
export function savedResults<R extends {entryId?:string;searchText:string;entries:FlourEntry[]}>(saved:R[],query:string,listedIds:Set<string>,passes:((f:FlourEntry)=>boolean)|null):R[]{
 return saved.filter(r=>!(r.entryId&&listedIds.has(r.entryId))&&(!query.trim()||matchesSaved(r,query))&&(!passes||r.entries.some(passes)));
}
export function matchesSaved(row:{searchText:string;entries:FlourEntry[]},query:string){const own=joinFlourTypes(normal(row.searchText));const texts=row.entries.map(flourSearchText);return queryTokens(query).every(token=>tokenIn(own,token)||texts.some(t=>tokenIn(t,token)));}
export function flourNumbers(f:FlourEntry,fr:boolean){
 const p=f.proteinSpec;let protein:string;
 const num=(v:number)=>fr?String(v).replace('.',','):String(v);
 const pc=(v:number)=>fr?`${num(v)}\u202f%`:`${v}%`;
 if(p?.operator==='range'&&p.min!=null&&p.max!=null)protein=fr?`${num(p.min)}–${num(p.max)}\u202f%`:`${p.min}–${p.max}%`;
 else if(p?.value!=null)protein=`${p.operator==='min'?'≥ ':p.operator==='max'?'≤ ':''}${pc(p.value)}`;
 else if(f.proteinRange)protein=fr?`${num(f.proteinRange[0])}–${num(f.proteinRange[1])}\u202f%`:`${f.proteinRange[0]}–${f.proteinRange[1]}%`;
 else protein=f.protein==null?(fr?'non publiées':'not published'):`${f.proteinPublished?'':'~'}${pc(f.protein)}`;
 const strength=f.wRange?`W ${f.wRangePublished?'':'~'}${f.wRange[0]}–${f.wRange[1]}`:f.w==null?(fr?'Force non publiée':'Strength not published'):`W ${f.wPublished?'':'~'}${f.w}`;
 return `${strength} · ${fr?'Protéines':'Protein'} ${protein}`;
}
/** Round 58 (FB gap 2): the water a mill gives for its flour, only when the mill (or a specialist) publishes it: its
 *  suggested range, else the water of its own recipe, else its measured absorption. A catalogue estimate is never
 *  shown (it read "62–68 %" beside a 60 % recipe for Nuvola). When the recipe's water sits outside a published range,
 *  one line says both, in place of the range. */
export function flourWaterDetail(f:FlourEntry,fr:boolean,recipeHydration?:number|null):{text:string;outside?:boolean}|null{
 const tier=(k:string)=>{const t=f.sourcing?.[k]?.tier;return t==='mill'||t==='specialist';};
 const loc=fr?'fr':'en',pc=(v:number)=>formatPercent(v,loc);
 const range=(r:[number,number])=>r[0]===r[1]?pc(r[0]):percentRange(r[0],r[1],loc);
 const pub=f.hydration&&f.hydrationPublished&&tier('hydration')?f.hydration:null;
 const recipe=f.millRecipeHydration&&tier('millRecipeHydration')?f.millRecipeHydration as [number,number]:null;
 const ref=pub??recipe;
 if(ref){
  if(typeof recipeHydration==='number'&&(recipeHydration<ref[0]-0.5||recipeHydration>ref[1]+0.5))
   return {outside:true,text:fr?`Votre recette : ${pc(recipeHydration)} d’eau (style, four, cuisine) ; ${pub?'le moulin conseille':'la recette du moulin'} ${range(ref)}.`:`Your recipe: ${pc(recipeHydration)} water (style, oven, kitchen); ${pub?'the mill suggests':'the mill’s recipe'} ${range(ref)}.`};
  return {text:pub?(fr?`Eau conseillée · ${range(pub)}`:`Suggested water · ${range(pub)}`):(fr?`Recette du moulin · ${range(recipe!)} d’eau`:`Mill’s recipe · ${range(recipe!)} water`)};
 }
 if(typeof f.absorptionPct==='number'&&tier('absorptionPct')){const r=f.absorptionRange as [number,number]|undefined;return {text:fr?`Absorption · ${r?range(r):pc(f.absorptionPct)}`:`Absorption · ${r?range(r):pc(f.absorptionPct)}`};}
 return null;
}
/** Round 73 (5): where a figure in Details comes from, from the catalogue's own evidence (`sourcing[field]`): the mill's
 *  page or sheet ("Manufacturer specification"), a named specialist source ("Published reference"), each with the
 *  site and the month it was checked where recorded; anything else is the type's typical value, an estimate. Nothing
 *  is added that the catalogue does not hold. */
const FILE_HOST=/(^|\.)(cloudfront\.net|amazonaws\.com|azureedge\.net|akamaized\.net|googleusercontent\.com|storage\.googleapis\.com|cdn\.shopify\.com|shopifycdn\.com|windows\.net)$|^cdn\d*\.|^(static|assets|media|files)\./i;
export type FigureSource={kind:'mill'|'specialist'|'importer'|'retailer'|'estimate';label:string;site?:string;url?:string;checked?:string};
export function figureSource(f:FlourEntry,field:string,fr:boolean):FigureSource{
 const src=f.sourcing?.[field];
 // Round 89: an importer's or a retailer's hours name their origin on their own line; the note gives only the site.
 const seller=src?.tier==='importer'||src?.tier==='retailer';
 if(!src||(src.tier!=='mill'&&src.tier!=='specialist'&&!seller))return {kind:'estimate',label:fr?'Valeur type pour cette farine (estimation)':'Typical for this flour type (estimate)'};
 const url=src.sources?.find(u=>/^https?:\/\//.test(u));
 let site:string|undefined;try{site=url?new URL(url).hostname.replace(/^www\./,''):undefined;}catch{site=undefined;}
 // Round 107 (Kenji: a source shown as "d23qcdj3t76mte.cloudfront.net" reads as no source): a file host is not a name;
 // the mill's own sheet is named by the mill, any other by nothing (the link still opens it).
 if(site&&FILE_HOST.test(site))site=src.tier==='mill'?f.brand:undefined;
 const d=src.checked&&/^\d{4}-\d{2}/.test(src.checked)?new Date(`${src.checked.slice(0,7)}-15T12:00:00Z`):null;
 // The app's own month names (formatTime's table), never Intl's: WebKit wrote "Sep 2026" where Chromium wrote "Sept 2026".
 const checked=d?`${(fr?['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.']:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'])[d.getUTCMonth()]} ${d.getUTCFullYear()}`:undefined;
 const label=seller?'':src.tier==='mill'?(src.via==='distributor'?(fr?'Fiche du moulin, via son distributeur':'Mill’s sheet, via its distributor'):(fr?'Spécification du fabricant':'Manufacturer specification')):(fr?'Référence publiée':'Published reference');
 return {kind:src.tier as FigureSource['kind'],label,site,url,checked};
}
/** The field a figure is read from: a W range or a single W; protein as one field. */
export function strengthField(f:FlourEntry){return f.wRange?'wRange':'w';}
/** The field `flourWaterDetail` shows, for its provenance. */
export function flourWaterField(f:FlourEntry):string|null{
 const tier=(k:string)=>{const t=f.sourcing?.[k]?.tier;return t==='mill'||t==='specialist';};
 if(f.hydration&&f.hydrationPublished&&tier('hydration'))return 'hydration';
 if(f.millRecipeHydration&&tier('millRecipeHydration'))return 'millRecipeHydration';
 if(typeof f.absorptionPct==='number'&&tier('absorptionPct'))return 'absorptionPct';
 return null;
}
function SourceNote({src,fr}:{src:FigureSource;fr:boolean}){
 // Round 110 (1.7): a figure whose site is not named (a seller's file host) still names its source: the link reads
 // "Source" (the line began ", checked Dec 2026").
 const name=src.site??(src.url?'Source':undefined);
 return <span data-figure-source={src.kind} style={{display:'block',fontSize:13,color:'var(--smoke)'}}>{src.label}{name?<>{src.label?' · ':''}{src.url?<a href={src.url} target="_blank" rel="noreferrer" style={{color:'inherit'}}>{name}</a>:name}</>:null}{src.checked?(src.label||name?(fr?`, vérifié ${src.checked}`:`, checked ${src.checked}`):(fr?`Vérifié ${src.checked}`:`Checked ${src.checked}`)):''}</span>;
}
/** Round 46 (A): the W the catalogue reads for the rise bands (a published range's middle, else the W shown). */
export function catalogueW(f:FlourEntry):number|null{return f.wRange?Math.round((f.wRange[0]+f.wRange[1])/2):f.w??null;}
/** Round 86 (D): one Details control and its sheet, on a catalogue row and on the selected card alike. The sheet's
 *  brown button chooses the flour; on the selected card (`current`) it shows only once an exact W is typed. Opening and
 *  closing Details never selects. */
export function FlourDetailsButton({entry,onChoose,onChooseW,recipeHydration,current=false}:{entry:FlourEntry;onChoose:()=>void;onChooseW?:(w:number)=>void;recipeHydration?:number|null;current?:boolean}){
 const provenance=(FLOUR_PHOTO_PROVENANCE as Record<string,{source?:string;credit?:{author:string;license:string;licenseUrl:string;sourceUrl:string};modifications?:string}>)[entry.id];
 const fr=useLocale()==='fr',dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),[open,setOpen]=useState(false);
 // Round 52 (P2, Nantes): a baker who knows this flour's W types it here; it is then the flour's stated W.
 const [typedW,setTypedW]=useState('');
 const exactW=/^\d{2,3}$/.test(typedW.trim())&&+typedW>=100&&+typedW<=450?+typedW:null;
 // Round 90: `shown` follows the open dialog, so a line that measures its own width (FitLine) mounts once it has one.
 const [shown,setShown]=useState(false);
 useEffect(()=>{if(open)dialog.current?.showModal();else if(dialog.current?.open)dialog.current.close();const id=requestAnimationFrame(()=>setShown(open));return ()=>cancelAnimationFrame(id);},[open]);
 return <>
 <button ref={trigger} type="button" data-flour-details aria-haspopup="dialog" onClick={()=>setOpen(true)} style={{flexShrink:0,minHeight:44,minWidth:64,padding:'8px 4px 8px 10px',border:0,background:'transparent',color:'var(--terra)',fontSize:15,cursor:'pointer',fontFamily:'var(--font-ui)'}} aria-label={`${fr?'Photo et détails':'Photo and details'} · ${entry.brand} ${entry.name}`}>{fr?'Détails':'Details'}</button>
 <dialog ref={dialog} onClose={()=>{setOpen(false);trigger.current?.focus({preventScroll:true});}} style={{margin:'auto',width:'min(92vw,460px)',maxHeight:'85dvh',padding:24,border:'1px solid var(--border)',borderRadius:18,background:'var(--warm)',color:'var(--char)'}} aria-label={`${entry.brand} ${entry.name}`}>
 <button type="button" onClick={()=>setOpen(false)} style={{float:'right',minHeight:44}}>{fr?'Fermer':'Close'}</button><h2>{entry.brand} {entry.name}</h2>
 {entry.bagImage&&<img src={entry.bagImage} alt={`${entry.brand} ${entry.name}`} width={240} height={280} loading="lazy" decoding="async" style={{objectFit:'contain',display:'block',margin:'12px auto',maxWidth:'100%'}}/>}
 {/* Round 73 (5): each figure with where it comes from. */}
 <dl data-flour-figures style={{margin:'0 0 12px',display:'grid',gap:8}}>{(()=>{const [strength,protein]=flourNumbers(entry,fr).split(' · ');return <>
  <div><dt style={{fontWeight:600}}>{strength}</dt><dd style={{margin:0}}>{entry.w==null&&!entry.wRange?<span style={{display:'block',fontSize:13,color:'var(--smoke)'}}>{fr?`Le calcul utilisera une estimation de type W ~${flourEngineW(entry)}, pas une mesure de cette farine.`:`The calculation will use a type estimate W ~${flourEngineW(entry)}, not a measurement of this flour.`}</span>:<SourceNote src={figureSource(entry,strengthField(entry),fr)} fr={fr}/>}</dd></div>
  <div><dt style={{fontWeight:600}}>{protein}</dt><dd style={{margin:0}}>{entry.protein==null&&!entry.proteinRange&&!entry.proteinSpec?null:<SourceNote src={figureSource(entry,'protein',fr)} fr={fr}/>}</dd></div></>;})()}</dl><p>{entry.manufacturerType||flourTypeLabel(entry.type,fr)} · {new Intl.DisplayNames([fr?'fr':'en'],{type:'region'}).of(entry.country.toUpperCase())}</p>{entry.specificationNote&&shown&&(()=>{const n=entry.specificationNote,full=fr?n.fr:n.en,short=fr?n.frShort:n.enShort;/* Round 90: a note with a short form stays one line (Saccorosso's other names at 320 px). */return short?<FitLine data-spec-note="" variants={[full,short]} spoken={full}/>:<p data-spec-note="">{full}</p>;})()}
 {/* Round 87: how long it holds, from the catalogue's evidence only (published hours with their source, else the estimate
     from W named as one, the mill's own conflicting words, or nothing known). */}
 {open&&durationDetailLines(entry,fr?'fr':'en').map(l=><p key={l.kind} data-flour-rise={l.kind} style={{margin:'0 0 8px'}}>{l.text}{l.field&&<SourceNote src={figureSource(entry,l.field,fr)} fr={fr}/>}</p>)}
 {(()=>{const line=flourWaterDetail(entry,fr,recipeHydration);const field=flourWaterField(entry);return line&&<p data-flour-water-detail={line.outside?'outside':'range'}>{line.text}{field&&<SourceNote src={figureSource(entry,field,fr)} fr={fr}/>}</p>;})()}
 {/* Round 74: how the catalogue's figures are sourced, a public page; Back returns to this sheet's step. */}
 <p style={{margin:'0 0 8px',fontSize:13}}><a data-flour-guide href={fr?'/fr/flour-guide':'/flour-guide'} onClick={()=>markPageBack()} style={{display:'inline-flex',alignItems:'center',minHeight:44,color:'var(--terra)',textDecoration:'underline',textUnderlineOffset:3}}>{fr?'D’où viennent ces chiffres →':'Where these figures come from →'}</a></p>
 {onChooseW&&<label data-exact-w style={{display:'block',margin:'0 0 12px',fontSize:15}}>{fr?'W exact (si vous le connaissez)':'Exact W (if known)'}<input type="text" inputMode="numeric" value={typedW} onChange={e=>setTypedW(e.target.value)} placeholder={fr?'ex. 300':'e.g. 300'} aria-label={fr?'W exact de cette farine':'Exact W of this flour'} style={{display:'block',width:'100%',minHeight:44,marginTop:4,padding:'8px 10px',border:'1px solid var(--border)',borderRadius:8,background:'var(--card, #fff)',font:'inherit'}}/></label>}
 {(!current||(exactW&&onChooseW))&&<button type="button" onClick={()=>{setOpen(false);if(exactW&&onChooseW)onChooseW(exactW);else onChoose();}} style={{width:'100%',minHeight:48,background:'var(--terra)',color:'white',border:0,borderRadius:10}}>{exactW&&onChooseW?(fr?`Utiliser avec W ${exactW}`:`Use with W ${exactW}`):entry.w==null?(fr?'Utiliser avec l’estimation':'Use with type estimate'):(fr?'Utiliser cette farine':'Use this flour')}</button>}
 {provenance?.credit&&<p style={{fontSize:11,marginTop:12,color:'var(--smoke)'}}><a href={provenance.credit.sourceUrl} target="_blank" rel="noreferrer">{provenance.credit.author}</a> · <a href={provenance.credit.licenseUrl} target="_blank" rel="noreferrer">{provenance.credit.license}</a><br/>{fr?'Image redimensionnée et convertie en WebP.':'Image resized and converted to WebP.'}</p>}
 </dialog></>;
}
/** The pack photo column (round 86, D): a fixed 48 px column, the pack contained, never cropped; no placeholder. */
export function PackPhoto({entry}:{entry:FlourEntry}){
 return <span aria-hidden style={{width:48,flexShrink:0,display:'flex',justifyContent:'center',alignSelf:'center'}}>{entry.bagImage?<img src={entry.bagImage} alt="" loading="lazy" width={48} height={64} style={{objectFit:'contain',width:48,height:64}}/>:null}</span>;
}
/** Round 87: an hours range ("12–24 h") never breaks across lines; the text itself is unchanged. */
function keepHours(text:string){return text.split(/(\d+(?:–\d+)?\u00a0h(?:\u00a0\d+)?)/).map((part,i)=>i%2?<span key={i} style={{whiteSpace:'nowrap'}}>{part}</span>:part);}
/** A catalogue row (round 86, D): one quiet list with 1 px dividers, a fixed photo column, the name in 16 px semibold
 *  (it wraps: "Super" stays visible), the figures in 14 px and an equal 44 px Details target. The flour selected for
 *  this bake, when a search finds it, says "Selected" and is pressed. */
export function FlourProductButton({entry,onChoose,onChooseW,selected=false,onChange,changeLabel,fit,fitLess=false,fitKind,swatch,onRemove,removeLabel,recipeHydration,history}:{entry:FlourEntry;onChoose:()=>void;onChooseW?:(w:number)=>void;selected?:boolean;history?:string[]|null;onChange?:()=>void;changeLabel?:string;fit?:string|null;fitLess?:boolean;fitKind?:string;swatch?:string;onRemove?:()=>void;removeLabel?:string;recipeHydration?:number|null}){
 const fr=useLocale()==='fr';
 return <div data-flour-row data-selected={selected?'true':undefined} style={{borderBottom:'1px solid var(--border)',display:'flex',flexWrap:'wrap',alignItems:'center'}}>
 <button type="button" aria-pressed={selected} onClick={onChoose} style={{flex:1,minWidth:0,display:'flex',alignItems:'center',gap:12,textAlign:'left',padding:'10px 0',minHeight:76,border:0,background:'transparent',color:'var(--char)',cursor:'pointer',fontFamily:'var(--font-ui)'}}>
 {swatch&&<span aria-hidden style={{width:12,height:12,borderRadius:3,background:swatch,flexShrink:0,alignSelf:'flex-start',marginTop:5}}/>}<PackPhoto entry={entry}/><span style={{flex:1,minWidth:0}}><strong style={{display:'block',fontSize:16,fontWeight:600,lineHeight:1.3}}>{entry.brand} {entry.name}</strong><span style={{display:'block',marginTop:3,fontSize:14,color:'var(--smoke)'}}>{flourNumbers(entry,fr)}</span>{selected&&<span data-flour-row-selected style={{display:'block',marginTop:3,fontSize:14,fontWeight:600,color:'var(--sage-text)'}}>{fr?'Sélectionnée':'Selected'}</span>}{history&&!selected&&<HistoryLine variants={history}/>}{fit&&!selected&&<span data-flour-fit data-fit-kind={fitKind} style={{display:'block',marginTop:3,fontSize:14,color:fitLess?'var(--ash)':'var(--sage-text)'}}>{keepHours(fit)}</span>}</span></button>
 <FlourDetailsButton entry={entry} onChoose={onChoose} onChooseW={onChooseW} recipeHydration={recipeHydration}/>
 {(onChange||onRemove)&&<div style={{width:'100%',display:'flex',flexWrap:'wrap',gap:'0 20px',marginTop:-6}}>{onChange&&<button type="button" data-flour-change onClick={onChange} style={{minHeight:44,padding:'8px 0',border:0,background:'transparent',color:'var(--terra)',fontSize:14,fontWeight:600,textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{changeLabel}</button>}{onRemove&&<button type="button" data-flour-remove onClick={onRemove} style={{minHeight:44,padding:'8px 0',border:0,background:'transparent',color:'var(--ash)',fontSize:14,textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{removeLabel}</button>}</div>}
 </div>;
}
/** Round 90 (1): one of the baker's own flours, offered in the list (no longer as cards above the search). `entryId` when it
 *  is exactly a catalogue product (that product's row then carries its history); else it is a row of its own. */
export type SavedFlourRow={key:string;name:string;sub:string|null;history:string[]|null;entryId?:string;entries:FlourEntry[];searchText:string;selected:boolean;onPick:()=>void};
/** A saved flour's history in its row, one line: "Last time · Sat 12 Dec", else without the weekday. */
function HistoryLine({variants}:{variants:string[]}){return <FitLine as="span" data-flour-row-history="" style={{marginTop:3,fontSize:14,color:'var(--ash)'}} variants={variants} spoken={variants[0]}/>;}
function SavedRow({row,fr}:{row:SavedFlourRow;fr:boolean}){
 const photo=row.entries.length===1?row.entries[0]:undefined;
 return <div data-flour-row data-flour-saved={row.key} data-selected={row.selected?'true':undefined} style={{borderBottom:'1px solid var(--border)'}}>
 <button type="button" aria-pressed={row.selected} onClick={row.onPick} style={{width:'100%',display:'flex',alignItems:'center',gap:12,textAlign:'left',padding:'10px 0',minHeight:76,border:0,background:'transparent',color:'var(--char)',cursor:'pointer',fontFamily:'var(--font-ui)'}}>
 {photo?<PackPhoto entry={photo}/>:<span aria-hidden style={{width:48,flexShrink:0}}/>}<span style={{flex:1,minWidth:0}}><strong style={{display:'block',fontSize:16,fontWeight:600,lineHeight:1.3}}>{row.name}</strong>{row.sub&&<span style={{display:'block',marginTop:3,fontSize:14,color:'var(--smoke)'}}>{row.sub}</span>}{row.selected?<span data-flour-row-selected style={{display:'block',marginTop:3,fontSize:14,fontWeight:600,color:'var(--sage-text)'}}>{fr?'Sélectionnée':'Selected'}</span>:row.history&&<HistoryLine variants={row.history}/>}</span></button>
 </div>;
}
export default function FlourCatalogueBrowser({onChoose,onChooseW,recommendedIds,onGeneric,onScan,styleKey,blendMode=false,riseChips=false,band:bandProp,onBandChange,planColdH=null,planColdHWith,planPreferment=null,selectedName,selectedId,hasSelection=false,heading,recipeHydration,saved=[]}:{hasSelection?:boolean;planColdHWith?:(f:FlourEntry)=>number|null;planPreferment?:'poolish'|'biga'|null;saved?:SavedFlourRow[];riseChips?:boolean;blendMode?:boolean;onChoose:(f:FlourEntry)=>void;recommendedIds:string[];onGeneric:()=>void;onScan:()=>void;styleKey?:string;band?:DurationChip|null;onBandChange?:(b:DurationChip|null)=>void;planColdH?:number|null;selectedName?:string;selectedId?:string;heading?:string;recipeHydration?:number|null;onChooseW?:(f:FlourEntry,w:number)=>void}){
 // Round 86 (D): the selected bag is one product, by id (Nuvola Super stays distinct from Nuvola); a name alone (an
 // older caller) is read as that product's id.
 const selId=selectedId??(selectedName?FLOUR_DB.find(f=>`${f.brand} ${f.name}`===selectedName)?.id:undefined);
 // Round 87 (owner C): one judge for the group a card sits in and its tag (`durationEvidence`): under a duration chip, that
 // chip's window; else, once a recipe exists, the plan's dough in the fridge (its own hours, never the preferment's).
 // Green only for the product's own published cold hours; a W read through the mill ladder is an estimate, never green.
 // The flour already chosen above has no tag here (said once, on its card).
 const askFor=():DurationAsk|null=>band?{chip:band}:planColdH!=null?{coldH:planColdH,preferment:planPreferment}:null;
 const fitOf=(f:FlourEntry):{text:string;less?:boolean;kind?:string}|null=>{
  if(!riseChips||(selId&&f.id===selId))return null;
  const ask=askFor();
  if(ask){const ev=durationEvidence(f,ask),after='coldH' in ask&&claimsPlan(ev.kind)?planColdHWith?.(f)??null:null,b=durationBadge(ev,ask,locale,after);if(b)return {text:b.text,less:!b.green,kind:ev.kind};}
  // Round 59 (owner): for the contemporary Neapolitan, a flour its mill names for it (Caputo Nuvola: "contemporary
  // pizza"; GMI Pizza Moderna; Grassi H16…) or an Italian type 0 reads "Fits this style": a style statement, never beside
  // a duration chip. Round 86 (D): not where the list's heading already names the style.
  if(!band&&styleKey==='contemporary'&&!headingNamesStyle&&(((f.usesPublished as string[]|undefined)??[]).includes('contemporary')||f.type==='0'))return {text:locale==='fr'?'Adaptée à ce style':'Fits this style',kind:'style'};
  return null;
 };
 const fr=useLocale()==='fr',[query,setQuery]=useState(''),[brand,setBrand]=useState(''),[type,setType]=useState(''),[country,setCountry]=useState('');const firstLimit=Math.min(riseChips?6:4,recommendedIds.filter(id=>FLOUR_DB.some(f=>f.id===id&&f.brand!=='Generic'&&f.bagImage&&f.id!==selId)).length)||4;const [limitSet,setLimit]=useState<number|null>(null),limit=limitSet??firstLimit;const [bandState,setBandState]=useState<DurationChip|null>(bandProp??null);const band=bandProp!==undefined?bandProp:bandState;const setBand=(b:DurationChip|null)=>{setBandState(b);setRelaxed(false);onBandChange?.(b);};const [relaxed,setRelaxed]=useState(false);const locale=fr?'fr':'en';
 const [filtersOpen,setFiltersOpen]=useState(false);
 // Round 138: a flour picked from a search ends the search (it showed twice, under "2 results").
 const [pickedId,setPickedId]=useState(selId);if(pickedId!==selId){setPickedId(selId);if(selId&&query){setQuery('');setLimit(null);}}
 const listTitleRef=useRef<HTMLDivElement>(null);const groupsRef=useRef<HTMLDivElement>(null);
 const catalog=FLOUR_DB.filter(f=>f.brand!=='Generic'&&(!!f.bagImage||!!f.addedRound)) /* rounds 58 and 141: research additions have no photo yet */,filtersActive=!!(brand||type||country||band),active=!!query||filtersActive;
 // Round 90 (1, supersedes round 65's "not listed again"): the baker's own flours sit in the list. At rest, up to two of
 // them come first (one row per product), then the usual suggestions without those products; the selected bag is the
 // card above. A search or a filter reads the whole catalogue and every saved flour: a saved product is its catalogue
 // row, with its history; a blend, a hand-typed flour or the baker's own W is a row of its own. Nothing is dropped.
 const savedById=new Map(saved.filter(r=>r.entryId).map(r=>[r.entryId!,r] as const));
 const resting=!active?saved.filter(r=>!r.selected).filter((r,i,all)=>all.findIndex(o=>(o.entryId??o.key)===(r.entryId??r.key))===i).slice(0,2):[];
 const restingIds=new Set(resting.map(r=>r.entryId).filter(Boolean));
 const ordered=orderFlourCatalogue(catalog,recommendedIds,readerFlourCountry()).filter(f=>active||(f.id!==selId&&!restingIds.has(f.id)));
 const noGluten=glutenFreeQuery(query);
 const passes=(f:FlourEntry)=>(!brand||brandOption(f.brand)===brand)&&(!type||flourTypeOption(f.type)===type)&&(!country||f.country===country);
 const filtered=noGluten?[]:ordered.filter(f=>matchesFlour(f,query)&&passes(f)); // round 87 (owner C): a duration chip orders and groups, it never hides (below)
 const listedIds=new Set(catalog.map(f=>f.id));
 const savedFound=noGluten||!active?[]:savedResults(saved,query,listedIds,brand||type||country?passes:null);
 // Round 87: under a chip, the products published for its window first; the others one quiet row away, in two groups.
 const grouped=!!band&&riseChips&&!noGluten&&filtered.length+savedFound.length>0;
 const groups=grouped?(()=>{const g:{published:FlourEntry[];estimated:FlourEntry[];unknown:FlourEntry[]}={published:[],estimated:[],unknown:[]};for(const f of filtered)g[durationEvidence(f,{chip:band!}).group].push(f);return g;})():null;
 const visible = blendMode && recommendedIds.length>0 && !active && limit<=4 ? filtered.filter(f=>recommendedIds.includes(f.id)) : filtered;
 /* Round 146 (Paolo, Claire: a T130 rye as third choice for a Neapolitan): at rest, the style's own suggestions only. */const own=!active&&limit===firstLimit?visible.filter(f=>recommendedIds.includes(f.id)):[],list=(own.length?own:visible).slice(0,limit),style=ALL_STYLES[styleKey as keyof typeof ALL_STYLES],styleLabel=style?(fr?style.nameFr:style.name):'';
 const field={width:'100%',fontSize:16,minHeight:44,height:44,border:'1px solid var(--border)',borderRadius:8,background:'white',padding:8,color:'var(--char)'};
 const link:CSSProperties={flexShrink:0,minHeight:44,padding:'8px 0 8px 12px',border:0,background:'transparent',color:'var(--terra)',fontSize:15,cursor:'pointer',fontFamily:'var(--font-ui)',whiteSpace:'nowrap'};
 const clearFilters=()=>{setBrand('');setType('');setCountry('');setBand(null);setRelaxed(false);setLimit(query?15:null);};
 const controls=<>
 {riseChips&&<div data-rise-chips role="group" aria-labelledby="bh-rise-title" style={{marginBottom:12}}>
 <p id="bh-rise-title" style={{fontSize:14,fontWeight:600,margin:'4px 0 8px',color:'var(--char)'}}>{fr?'Combien de temps au frigo\u00a0?':'How long in the fridge?'}</p>
 {/* Round 55 (owner): the rise is the first filter, folded with the others; nothing is chosen for the baker (the plan's
     band is no longer outlined: each card's tag says how it sits beside the plan). */}
 <div data-rise-row style={{display:'flex',flexWrap:'nowrap',gap:6}}>{(['overnight','days'] as DurationChip[]).map(b=><button key={b} type="button" data-rise-chip={b} aria-pressed={band===b} onClick={()=>{setBand(band===b?null:b);setLimit(band===b?(query?15:null):15);}} style={{flex:'0 1 auto',minWidth:0,minHeight:44,padding:'10px 9px',borderRadius:20,whiteSpace:'nowrap',border:band===b?'1.5px solid var(--terra)':'1px solid var(--border)',background:band===b?'var(--cream)':'var(--warm)',color:'var(--char)',fontSize:14,cursor:'pointer',fontFamily:'var(--font-ui)'}}>{durationChipLabel(b,locale)}</button>)}</div>
 {band&&<p data-rise-note style={{fontSize:14,lineHeight:1.45,margin:'8px 0 0',color:'var(--ash)'}}>{fr?'Les farines dont le moulin donne une durée passent en premier.':'Products whose mill gives hours for this come first.'}</p>}
 </div>}

 <div role="group" aria-label={fr?'Filtres':'Filters'} style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8}}>{[{label:fr?'Marque':'Brand',value:brand,set:setBrand,values:catalog.map(f=>brandOption(f.brand))},{label:'Type',value:type,set:setType,values:catalog.map(f=>flourTypeOption(f.type))},{label:fr?'Pays':'Country',value:country,set:setCountry,values:catalog.map(f=>f.country)}].map(d=><label key={d.label} style={{fontSize:14,fontWeight:d.value?600:400}}>{d.label}<select value={d.value} style={{...field,marginTop:4,borderColor:d.value?'var(--terra)':'var(--border)',background:d.value?'#f4ecdf':'white'}} onChange={e=>{d.set(e.target.value);setLimit(15);}}><option value="">{fr?'Tous':'All'}</option>{/* Round 108: sorted by the name shown, case ignored ("ASDA" came before "Aashirvaad", Germany before Finland). */}{[...new Set(d.values)].map(v=>({v,name:d.label===(fr?'Pays':'Country')?new Intl.DisplayNames([fr?'fr':'en'],{type:'region'}).of(v.toUpperCase())||v:d.label==='Type'?flourTypeLabel(v,fr):v})).sort((x,y)=>d.label==='Type'?(x.v<y.v?-1:x.v>y.v?1:0):x.name.localeCompare(y.name,fr?'fr':'en',{sensitivity:'base'})).map(({v,name})=><option key={v} value={v}>{name}</option>)}</select></label>)}</div>
 {filtersActive&&<button type="button" data-filters-clear onClick={clearFilters} style={{minHeight:44,marginTop:8,padding:'8px 0',border:0,background:'transparent',color:'var(--terra)',fontSize:15,textDecoration:'underline',textUnderlineOffset:3,cursor:'pointer'}}>{fr?'Effacer les filtres':'Clear filters'}</button>}
 </>;
 // Round 86 (D): the list's heading. Before any selection it names the style (so no card repeats "Fits this style");
 // beside a selected bag it reads "Other popular flours"; a search or a filter counts its results.
 const suggestionsTitle=blendMode&&recommendedIds.length>0&&limit<=4?'Suggestions':limit>firstLimit&&!active?(fr?'Catalogue':usEnglish('Catalogue','en')):(selId||hasSelection)?(fr?'Autres farines courantes':'Other popular flours'):(fr?`Choix courants${styleLabel?' · '+styleLabel:' pour ce style'}`:`Common choices${styleLabel?' · '+styleLabel:' for this style'}`);
 const headingNamesStyle=!active&&!selId&&!hasSelection&&!!styleLabel&&!(blendMode&&recommendedIds.length>0&&limit<=4)&&limit<=firstLimit;
 const found=filtered.length+savedFound.length;
 const listTitle=noGluten?(fr?'Sans gluten':'Gluten-free'):active?`${found} ${found===1?(fr?'résultat':'result'):(fr?'résultats':'results')}`:suggestionsTitle;
 // "View all" expands in place (the flour page); "Show fewer" folds back to the same suggestions, the heading in view.
 const expanded=!grouped&&riseChips&&limit>=filtered.length&&filtered.length>(active?15:firstLimit)&&limit>(active?15:firstLimit);
 const collapse=()=>{setLimit(active?15:null);requestAnimationFrame(()=>listTitleRef.current?.scrollIntoView({block:'nearest',behavior:'instant'}));};
 const viewAll=riseChips&&list.length<filtered.length?<button type="button" data-flour-show-all onClick={()=>setLimit(filtered.length)} style={link}>{fr?'Tout voir ›':'View all ›'}</button>:expanded?<button type="button" data-flour-show-fewer onClick={collapse} style={link}>{fr?'Voir moins':'Show fewer'}</button>:null;
 const row=(f:FlourEntry)=>{const fit=fitOf(f),mine=savedById.get(f.id);return <FlourProductButton entry={f} selected={!!selId&&f.id===selId||!!mine?.selected} history={mine?.history} onChoose={mine&&!mine.selected?mine.onPick:()=>onChoose(f)} onChooseW={onChooseW?w=>onChooseW(f,w):undefined} fit={fit?.text??null} fitLess={!!fit?.less} fitKind={fit?.kind} recipeHydration={recipeHydration}/>;};
 const groupHead={fontSize:16,fontWeight:600,margin:'10px 0',minWidth:0};
 // Round 87 (owner C): "Published for a night in the fridge (4)" and its rows; "Show all T65 results (20)" opens the
 // estimated and unknown groups (brand, type, country and the search kept: only the duration is relaxed).
 const durationGroups=()=>{if(!groups||!band)return null;const n=groups.published.length,rest=groups.estimated.length+groups.unknown.length+savedFound.length;
  // Round 90 (1): a saved blend or hand-typed flour has no published hours: it sits with the unknown ones, first.
  const count=(g:'estimated'|'unknown')=>groups[g].length+(g==='unknown'?savedFound.length:0);
  const title=(g:'published'|'estimated'|'unknown',k:number)=>[durationGroupTitle(g,band,k,locale),durationGroupTitle(g,band,k,locale,true)];
  const sub=(g:'estimated'|'unknown')=>count(g)?<div key={g} data-duration-group={g}><div style={{marginTop:8}}><FitLine as="span" style={groupHead} variants={title(g,count(g))} spoken={title(g,count(g))[0]}/></div><div style={{borderTop:'1px solid var(--border)'}}>{g==='unknown'&&savedFound.map(r=><div key={r.key}><SavedRow row={r} fr={fr}/></div>)}{groups[g].map(f=><div key={f.id}>{row(f)}</div>)}</div></div>:null;
  return <div ref={groupsRef} data-flour-results data-duration-results={band}>
  <div data-duration-group="published" style={{borderTop:'1px solid var(--border)',margin:'8px 0 0'}}>
   {n?<h3 data-catalogue-title style={{margin:0}}><FitLine as="span" style={groupHead} variants={title('published',n)} spoken={title('published',n)[0]}/></h3>
    :<p data-duration-none style={{fontSize:15,fontWeight:600,margin:'10px 0',color:'var(--char)'}}>{durationNoMatch(band,locale)}</p>}
   {n>0&&<div style={{borderTop:'1px solid var(--border)'}}>{groups.published.map(f=><div key={f.id}>{row(f)}</div>)}</div>}
  </div>
  {rest>0&&!relaxed&&<button type="button" data-duration-show-all onClick={()=>setRelaxed(true)} style={{...link,display:'block',width:'100%',textAlign:'left',padding:'8px 0',minHeight:44}}><FitLine as="span" variants={durationShowAll(query,found,locale)} spoken={durationShowAll(query,found,locale)[0]}/></button>}
  {relaxed&&<>{sub('estimated')}{sub('unknown')}<button type="button" data-duration-show-fewer onClick={()=>{setRelaxed(false);requestAnimationFrame(()=>groupsRef.current?.scrollIntoView({block:'nearest',behavior:'instant'}));}} style={{...link,display:'block',margin:'4px 0 0 auto'}}>{fr?'Voir moins':'Show fewer'}</button></>}
 </div>;};
 return <div>
 {/* Round 86 (D): the heading says what a pick does (Choose / Change flour / Replace blend / Add a second flour), with
     the scan beside it and the hand entry beside the filters: one route each, no buttons under the list. */}
 <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,margin:'0 0 4px'}}>
  {heading?<h3 id={blendMode?undefined:'bh-flour-search-title'} data-flour-search-title style={{fontSize:17,fontWeight:600,margin:0,color:'var(--char)',minWidth:0}}>{heading}</h3>:<span/>}
  <button type="button" data-flour-scan onClick={onScan} style={link}>{fr?'Scanner mon sac':'Scan my bag'}</button>
 </div>
 <input type="search" value={query} aria-label={blendMode?(fr?'Rechercher une farine':'Search flours'):(fr?'Rechercher une marque, un produit ou un type':'Search a brand, product or flour type')} onChange={e=>{setQuery(e.target.value);setRelaxed(false);setLimit(e.target.value?15:null);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} placeholder={fr?'Marque, produit ou type de farine':'Brand, product or flour type'} style={{...field,display:'block'}}/>
 <div style={{position:'relative',margin:'4px 0 0'}}>
 {/* Round 88 (owner): Filters start closed, always (they had opened on some returns); a filter in use keeps them open,
     so what narrows the list stays in view. */}
 <details data-flour-filters open={filtersOpen||filtersActive} onToggle={e=>setFiltersOpen(e.currentTarget.open)}>
 <summary className="bh-chevron" style={{minHeight:44,padding:'10px 0',paddingRight:150,cursor:'pointer',color:'var(--terra)',overflowWrap:'anywhere'}}>{fr?'Filtres':'Filters'}{[band?durationChipLabel(band,locale):'',brand,type?flourTypeLabel(type,fr):'',country?new Intl.DisplayNames([fr?'fr':'en'],{type:'region'}).of(country.toUpperCase()):''].filter(Boolean).map(value=>` · ${value}`).join('')}</summary>
 {controls}
 </details>
 <button type="button" data-flour-manual onClick={onGeneric} style={{...link,position:'absolute',top:0,right:0}}>{fr?'Par type ou W':'By type or W'}</button>
 </div>
 {/* An empty result says it once, below ("No matching flour"), not also as "0 results". */}
 <div ref={listTitleRef} hidden={active&&!noGluten&&!found||grouped} style={{display:active&&!noGluten&&!found||grouped?'none':'flex',alignItems:'center',justifyContent:'space-between',gap:8,borderTop:'1px solid var(--border)',margin:'8px 0 0',paddingTop:4}}>
  <h3 data-catalogue-title style={{fontSize:16,fontWeight:600,margin:'10px 0',minWidth:0}}>{listTitle}</h3>{viewAll}
 </div>
 {groups?durationGroups():<div data-flour-results style={{borderTop:list.length||resting.length||savedFound.length?'1px solid var(--border)':undefined}}>
 {[...resting,...savedFound].map(r=>{const f=r.entryId?catalog.find(e=>e.id===r.entryId):undefined;return <div key={r.key}>{f?row(f):<SavedRow row={r} fr={fr}/>}</div>;})}
 {list.map(f=><div key={f.id}>{blendMode && !active && limit<=4 && recommendedIds.length>0 && <h4 style={{fontSize:14,fontWeight:600,margin:'16px 0 8px'}}>{/^0{1,2}$/.test(f.type)?`Type ${f.type}`:flourTypeLabel(f.type,fr)}</h4>}{row(f)}</div>)}
 </div>}
 {noGluten?<p data-gluten-free>{fr?'Baker Hub ne propose pas encore de pâtes sans gluten.':'Baker Hub doesn’t make gluten-free doughs yet.'}</p>:!list.length&&!savedFound.length&&!resting.length&&(!blendMode||active)&&<div data-flour-none>
  {/* Round 86 (D): one useful answer: what to try, then the one thing to undo (the hand entry is beside the search). */}
  <p style={{fontSize:18,fontWeight:600,margin:'4px 0 6px',fontFamily:'var(--font-display)'}}>{fr?'Aucune farine trouvée':'No matching flour'}</p>
  <p style={{margin:'0 0 10px',fontSize:15,lineHeight:1.45,color:'var(--ash)'}}>{filtersActive?(fr?'Essayez un nom plus court, retirez un filtre, ou saisissez les valeurs imprimées sur votre sac.':'Try a shorter name, clear a filter, or enter the details printed on your bag.'):(fr?'Essayez un nom plus court, ou saisissez les valeurs imprimées sur votre sac.':'Try a shorter name, or enter the details printed on your bag.')}</p>
  <div style={{display:'flex',flexWrap:'wrap',gap:10}}>
  {!!query&&<button type="button" data-flour-clear-search onClick={()=>{setQuery('');setLimit(null);}} style={{minHeight:44,padding:'10px 16px',border:'1px solid var(--border)',borderRadius:12,fontSize:15,background:'var(--warm)',color:'var(--terra)',cursor:'pointer'}}>{fr?'Effacer la recherche':'Clear search'}</button>}
  {filtersActive&&<button type="button" data-filters-clear-none onClick={clearFilters} style={{minHeight:44,padding:'10px 16px',border:'1px solid var(--border)',borderRadius:12,fontSize:15,background:'var(--warm)',color:'var(--terra)',cursor:'pointer'}}>{fr?'Effacer les filtres':'Clear filters'}</button>}
  </div></div>}
 {/* Round 51 (2): the blend editor keeps its steps of 15; the flour page's "View all" sits on the list's heading. */}
 {!riseChips&&list.length<filtered.length&&<button type="button" onClick={()=>setLimit(limit+15)} style={{minHeight:44,width:'100%',border:'1px solid var(--border)',borderRadius:9,marginTop:12}}>{fr?'Afficher plus de farines':'Show more flours'}</button>}
 {expanded&&list.length>8&&<button type="button" data-flour-show-fewer-end onClick={collapse} style={{...link,display:'block',margin:'4px 0 0 auto'}}>{fr?'Voir moins':'Show fewer'}</button>}
 </div>;
}
/** Round 61 (item 19: French flours for a Chicago reader, US brands first for a Melbourne one): with the reader's country,
 *  the suggestions keep their place, and within the suggestions and within the rest the reader's own flours come first,
 *  then Italian ones (pizza flours sold everywhere), then the others, each group in the catalogue's order. */
export function orderFlourCatalogue(catalog:FlourEntry[],recommendedIds:string[],readerCountry?:string|null){
 const rank=new Map(recommendedIds.map((id,index)=>[id,index]));
 const home=(f:FlourEntry)=>!readerCountry?0:f.country===readerCountry?0:f.country==='it'?1:2;
 return [...catalog].sort((a,b)=>Number(!rank.has(a.id))-Number(!rank.has(b.id))||home(a)-home(b)||(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity));
}
const READER_COUNTRY:Record<string,string>={us:'us',uk:'uk',australia:'au',france:'fr',canada:'ca',singapore:'sg',vietnam:'vn',thailand:'th'};
/** The flour catalogue's country code for the reader's place (menu choice, else the browser's region); null when none. */
export function readerFlourCountry():string|null{try{return READER_COUNTRY[shoppingPlace()]??null;}catch{return null;}}
