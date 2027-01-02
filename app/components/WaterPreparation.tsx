'use client';
import {useId, type CSSProperties} from 'react';
import { waterFeel, waterFeelWords } from '../utils/waterFeel';
import { displayTemp, displayWeight, displayWeightSplit, cToDisplay, inputTempToC, tempC, tempUnit, type UnitSystem } from '../utils/units';
const waterText: CSSProperties = {marginTop: 8, fontFamily: 'var(--font-ui)', fontSize: 16, lineHeight: 1.55, color: 'var(--char)'};
const disclosureStyle: CSSProperties = {minHeight: 44, padding: '10px 0', boxSizing: 'border-box', cursor: 'pointer', fontSize: 16, fontWeight: 600, lineHeight: 1.5};
const choiceLabelStyle: CSSProperties = {display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, padding: '8px 0', boxSizing: 'border-box', cursor: 'pointer'};
const choiceInputStyle: CSSProperties = {width: 20, height: 20, flexShrink: 0, margin: 0, accentColor: 'var(--terra)'};
export type WaterSource = 'room' | 'fridge' | 'tap' | 'measured';
export type WaterMethod = 'premelt' | 'direct';
export interface WaterSettingsProps {
  measuredWaterTemp?: number;
  onMeasuredWaterTempChange?: (value: number | undefined) => void;
  waterMethod?: WaterMethod;
  onWaterMethodChange?: (value: WaterMethod) => void;
  spiralIceConfirmed?: boolean;
  onSpiralIceConfirmedChange?: (value: boolean) => void;
}
interface Props extends WaterSettingsProps {
  readOnly?: boolean;
  waterGrams: number; targetTemp: number; kitchenTemp: number; fridgeTemp: number;
  locale: string; units?: UnitSystem; source?: WaterSource;
  onSourceChange?: (source: WaterSource) => void;
  idealWaterTemp?: number; targetDoughTemp?: number; achievedDoughTempC?: number;
  waterWasClamped?: boolean; directIceSupported?: boolean;
}
// Ice at 0°C; 79.8 is latent heat divided by water's specific heat.
// Direct mixing uses the unconstrained water-energy equivalent from the dough solver.
export function directIcePreparation(waterGrams: number, idealWaterTemp: number, sourceTemp: number) {
  if (![waterGrams,idealWaterTemp,sourceTemp].every(Number.isFinite) || waterGrams<=0 || sourceTemp<0) return null;
  const fraction=(sourceTemp-idealWaterTemp)/(79.8+sourceTemp);
  if (fraction<0 || fraction>1) return null;
  const total=Math.round(waterGrams),ice=Math.round(total*fraction);
  return {water:total-ice,ice};
}
export function waterPreparation(waterGrams: number, targetTemp: number, sourceTemp: number) {
  if (![waterGrams,targetTemp,sourceTemp].every(Number.isFinite) || waterGrams<=0 || targetTemp<0 || sourceTemp<0) return null;
  return directIcePreparation(waterGrams,Math.min(targetTemp,sourceTemp),sourceTemp);
}
/** Below this much ice the correction is a few grams of water: weighing ice for
 * it is not worth the step. The line then reads as one amount of cool water at
 * the target temperature; the ice method starts here. */
export const ICE_METHOD_MIN_G = 50;
/** Round 45 (6): below ICE_METHOD_MIN_G the ice was folded into "cool water", which the room-water line then gave as a
 *  fridge/room split; at 28 °C with a spiral that read "about 11°C: 200 g from the fridge + 59 g at room temperature"
 *  (41 g of ice). The split is exact only if the fridge water is at the fridge's own temperature: a jug put in hours
 *  before, while fridges run about 3–8 °C and door bottles warmer. Its error grows with the fridge's share of the water
 *  (each degree off in the fridge water is share × 1 °C in the mix), while ice is always at 0 °C and its cooling is
 *  fixed by its latent heat. So ice is kept whenever the fridge would have to supply more than a third of the water
 *  (a 3 °C error in the fridge water then stays within 1 °C), from ICE_SMALL_MIN_G (under half a cube is not weighed).
 *  The energy is the same either way: only how the water reaches its temperature changes, never the target. */
export const FRIDGE_SHARE_MAX = 1/3;
export const ICE_SMALL_MIN_G = 10;
export { WATER_FEEL_BANDS, waterFeel, waterFeelWords, type WaterFeel } from '../utils/waterFeel';
/** The water/ice split shown on the water line; shared so other instructions
 * (the yeast dilution) count the same liquid water. `cool` marks a small ice
 * correction folded into the water: all of it is liquid, cooled to the target. */
export function waterSplit({waterGrams,targetTemp,kitchenTemp,fridgeTemp,source='room',measuredWaterTemp,waterMethod='premelt',idealWaterTemp,directIceSupported=false}:{
  waterGrams:number; targetTemp:number; kitchenTemp:number; fridgeTemp:number; source?:WaterSource;
  measuredWaterTemp?:number; waterMethod?:WaterMethod; idealWaterTemp?:number; directIceSupported?:boolean;
}){
  const entered=source==='tap'||source==='measured';
  const starting=entered ? measuredWaterTemp : source==='room'?kitchenTemp:fridgeTemp;
  const direct=waterMethod==='direct'&&directIceSupported;
  const target=direct?idealWaterTemp:targetTemp;
  const split=starting!=null&&target!=null ? direct ? directIcePreparation(waterGrams,target,starting) : waterPreparation(waterGrams,target,starting) : null;
  if(!split) return null;
  // The fridge's share of the water if the correction were made with fridge water instead (Infinity when it cannot).
  const fridgeShare=starting!=null&&starting>fridgeTemp ? (starting-targetTemp)/(starting-fridgeTemp) : Infinity;
  const iceWorthIt=split.ice>=ICE_METHOD_MIN_G||(split.ice>=ICE_SMALL_MIN_G&&fridgeShare>FRIDGE_SHARE_MAX);
  return split.ice>0&&!iceWorthIt ? {water:split.water+split.ice,ice:0,cool:true} : {...split,cool:false};
}
/** The one water line on the recipe and on Start Dough: how to reach the temperature without
 *  a thermometer. help is true only when the preparation has steps worth a toggle (ice, or a
 *  water source the baker measured). Kneading equipment is never mentioned here: Simple assumes
 *  hand kneading, and Custom sets the equipment explicitly. */
export function waterGuideLine(args: Parameters<typeof waterSplit>[0] & { locale: string; units: UnitSystem; noScale?: { water: (g: number) => string; ice: (g: number) => string } }): { text: string; help: boolean } {
  const { waterGrams: grams, targetTemp, kitchenTemp, fridgeTemp, source = 'room', locale, units } = args;
  const fr = locale === 'fr';
  const split = waterSplit(args);
  const temp = displayTemp(targetTemp, units, locale);
  const w = (g: number) => displayWeight(g, units, locale);
  // Name what goes in the bowl: the liquid water as it comes, plus the ice. "At 6°C" beside a
  // fold-out reading 22°C described the same water twice (14 Nov 2026 audit).
  if (split && split.ice > 0) {
    const entered = source === 'tap' || source === 'measured';
    const liquid = entered && args.measuredWaterTemp != null
      ? (fr ? `d’eau à ${displayTemp(args.measuredWaterTemp, units, 'fr')}` : `water at ${displayTemp(args.measuredWaterTemp, units)}`)
      : source === 'fridge' ? (fr ? 'd’eau sortie du réfrigérateur' : 'water from the fridge') : (fr ? 'd’eau à température ambiante' : 'room-temperature water');
    // Without a scale (round 31, design pass B): the water in ml, the ice in cubes.
    if (args.noScale) return { text: `${args.noScale.water(split.water)} ${liquid} + ${args.noScale.ice(split.ice)}`, help: true };
    const [ice, water] = Math.abs(split.water + split.ice - grams) < 0.5 ? displayWeightSplit(grams, split.ice, units, locale) : [w(split.ice), w(split.water)];
    return { text: fr ? `${water} ${liquid} + ${ice} de glace` : `${water} ${liquid} + ${ice} ice`, help: true };
  }
  const feel = waterFeelWords(targetTemp, fr, kitchenTemp);
  if (source !== 'room') return { text: fr ? `${feel}, environ ${temp}` : `${feel}, about ${temp}`, help: true };
  if (targetTemp < kitchenTemp - 2 && kitchenTemp - fridgeTemp > 1) {
    const cold = Math.min(grams, Math.round(grams * (kitchenTemp - targetTemp) / (kitchenTemp - fridgeTemp) / 10) * 10);
    if (cold >= grams) return { text: fr ? `froide, sortie du réfrigérateur (environ ${temp})` : `cold, from the fridge (about ${temp})`, help: false };
    const [fridge, room] = args.noScale ? [args.noScale.water(cold), args.noScale.water(grams - cold)] /* round 155 (Hannah): cups here too */ : displayWeightSplit(grams, cold, units, locale);
    if (cold > 0) return { text: fr
      ? `environ ${temp} : ${fridge} sortis du réfrigérateur + ${room} à température ambiante`
      : `about ${temp}: ${fridge} from the fridge + ${room} at room temperature`, help: false };
  }
  // Round 38 (1): water warmer than the room is said by how it feels to the hand (`waterFeelWords`), never against
  // the room, which the baker cannot judge without a thermometer.
  // Round 114: the temperature first, so the line holds on one line under the amount ("21°C, room temperature" / « 21 °C, ambiante »).
  if (targetTemp > kitchenTemp + 2) return { text: `${temp}, ${feel}`, help: false };
  return { text: fr ? `${temp}, ambiante` : `${temp}, room temperature`, help: false };
}
/** "405 g of cool water, about 21°C" — one line for a small cooling correction; the feel word follows the water's
 *  temperature (round 38: "barely cool" / « à peine fraîche » from 27 °C, as the water line says). */
export function coolWaterLine(grams: number, targetTemp: number, units: UnitSystem, fr: boolean): string {
  const f = waterFeel(targetTemp);
  const adj = fr
    ? { cold: 'froide', cool: 'fraîche', barelyCool: 'à peine fraîche', lukewarm: 'tiède', warm: 'chaude' }[f]
    : { cold: 'cold', cool: 'cool', barelyCool: 'barely cool', lukewarm: 'lukewarm', warm: 'warm' }[f];
  return fr
    ? `${displayWeight(grams,units,'fr')} d’eau ${adj}, à environ ${displayTemp(targetTemp,units,'fr')}`
    : `${displayWeight(grams,units)} of ${adj} water, about ${displayTemp(targetTemp,units,fr?'fr':'en')}`;
}
export default function WaterPreparation({waterGrams,targetTemp,kitchenTemp,fridgeTemp,locale,units='metric',source='room',onSourceChange,
  measuredWaterTemp,onMeasuredWaterTempChange,waterMethod='premelt',onWaterMethodChange,
  idealWaterTemp,targetDoughTemp,achievedDoughTempC,waterWasClamped=false,directIceSupported=false,readOnly=false}:Props) {
  const fieldId=useId();
  const fr=locale==='fr', entered=source==='tap'||source==='measured';
  const starting=entered ? measuredWaterTemp : source==='room'?kitchenTemp:fridgeTemp;
  const direct=waterMethod==='direct'&&directIceSupported;
  const target=direct?idealWaterTemp:targetTemp;
  const split=waterSplit({waterGrams,targetTemp,kitchenTemp,fridgeTemp,source,measuredWaterTemp,waterMethod,idealWaterTemp,directIceSupported});
  const clamped=!direct&&idealWaterTemp!=null&&Math.abs(idealWaterTemp-targetTemp)>.1;
  // The solver's clipped-water result is useful only when this preparation
  // cannot use direct ice to hit the unconstrained target. Keep the residual
  // beside the recipe so the baker knows what to change, rather than leaving
  // a generic "unreachable" warning with no measured consequence.
  const thermalGap = Boolean(waterWasClamped && targetDoughTemp!=null && achievedDoughTempC!=null
    && Math.abs(achievedDoughTempC-targetDoughTemp)>.1 && (!direct || !split));
  const thermalGapText = thermalGap && targetDoughTemp!=null && achievedDoughTempC!=null
    ? (() => {
        const residualC=achievedDoughTempC-targetDoughTemp;
        const residual=units==='imperial' ? `${residualC>0?'+':''}${Math.round(residualC*9/5)} °F` : `${residualC>0?'+':''}${residualC.toFixed(1)} °C`;
        return fr
          ? `Température estimée après pétrissage : ${displayTemp(achievedDoughTempC,units,fr?'fr':'en')} au lieu de ${displayTemp(targetDoughTemp,units,fr?'fr':'en')} (${residual}).`
          : `Predicted after mixing: ${displayTemp(achievedDoughTempC,units,fr?'fr':'en')} vs ${displayTemp(targetDoughTemp,units,fr?'fr':'en')} target (${residual}).`;
      })()
    : null;
  const thermalAction = thermalGap && achievedDoughTempC!=null && targetDoughTemp!=null
    ? achievedDoughTempC>targetDoughTemp
      ? fr
        ? 'Refroidissez la farine avant le mélange ou utilisez la glace directe avec un pétrin compatible, puis contrôlez la pâte.'
        : 'Chill the flour before mixing or use direct ice with a compatible mixer, then check the dough.'
      : fr
        ? 'Réchauffez l’eau ou la farine avant le mélange, puis contrôlez la pâte.'
        : 'Warm the water or flour before mixing, then check the dough.'
    : null;
  const compatibilityNote=direct&&split&&split.ice>0?<small style={{display:'block',fontSize:14,color:'var(--smoke)'}}>{fr?'Vérifiez que votre pétrin accepte la glace.':'Check that your mixer allows ice.'}</small>:null;
  if (readOnly) return <div style={{...waterText, fontSize:14}}>
    {split ? <>
      {split.cool
        ? <div>{coolWaterLine(split.water,target!,units,fr)}</div>
        : <div>{displayWeight(split.water,units,locale)} {fr ? 'd’eau' : 'water'} · {displayTemp(split.ice > 0 || direct ? starting! : targetTemp,units,fr?'fr':'en')}</div>}
      {split.ice > 0 && <div>{displayWeight(split.ice,units,locale)} {fr ? 'de glace' : 'ice'}</div>}
      {!direct && split.ice > 0 && <div>{fr ? 'Après fonte complète' : 'After melting completely'} · {displayWeight(split.water + split.ice,units,fr?'fr':'en')} · {displayTemp(targetTemp,units,fr?'fr':'en')}</div>}
      {direct && split.ice > 0 && <div>{fr ? 'Glace ajoutée au pétrin' : 'Ice added in the mixer'}</div>}
      {compatibilityNote}
      {thermalGapText && <p>{thermalGapText}</p>}
      {thermalAction && <p>{thermalAction}</p>}
      {clamped && !thermalGap && <p>{fr ? 'Cible de pâte inaccessible avec cette préparation. Revoyez les réglages de la cuisine.' : 'This preparation cannot reach the dough target. Review kitchen settings.'}</p>}
    </> : <>{thermalGapText ? <><p>{thermalGapText}</p><p>{thermalAction}</p></> : <span>{fr ? 'Complétez la préparation de l’eau dans les réglages de la cuisine.' : 'Complete water preparation in kitchen settings.'}</span>}</>}
  </div>;
  return <div style={waterText}>
    {targetDoughTemp!=null&&<p style={{margin:'0 0 8px'}}>{fr?'Température de pâte visée':'Target dough temperature'} · <strong>{displayTemp(targetDoughTemp,units,fr?'fr':'en')}</strong></p>}
    {!readOnly && onSourceChange && <div role="group" aria-label={fr?'Source de l’eau':'Water source'} style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
      {(['room','fridge','tap','measured'] as const).map(key=><button key={key} type="button" aria-pressed={source===key} onClick={()=>onSourceChange(key)} style={{minHeight:44,padding:'9px 12px',fontFamily:'inherit',fontSize:16,lineHeight:1.4,cursor:'pointer',border:'1px solid var(--border)',borderRadius:8,background:source===key?'var(--terra)':'transparent',color:source===key?'white':'inherit'}}>{({room:fr?'Ambiante':'Room',fridge:fr?'Frigo':'Fridge',tap:fr?'Robinet':'Tap',measured:fr?'Mesurée':'Measured'})[key]}</button>)}
    </div>}
    {!readOnly&&entered&&onMeasuredWaterTempChange&&<label style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:10,marginBottom:12}}>{fr?'Température de l’eau':'Water temperature'} ({tempUnit(units)}) <input aria-label={`${fr?'Température de l’eau':'Water temperature'} (${tempUnit(units)})`} type="number" min={units==='imperial'?32:0} max={units==='imperial'?140:60} step={units==='imperial'?1:0.5} value={measuredWaterTemp==null?'':units==='imperial'?cToDisplay(measuredWaterTemp,units):measuredWaterTemp} onChange={e=>onMeasuredWaterTempChange(e.target.value===''?undefined:inputTempToC(Number(e.target.value),units))} style={{width:96,minHeight:44,padding:'8px 10px',border:'1px solid var(--border)',borderRadius:8,background:'var(--paper)',color:'var(--char)',fontFamily:'inherit',fontSize:16}} /></label>}
    {!readOnly&&directIceSupported&&onWaterMethodChange&&<details style={{marginBottom:8}}><summary style={disclosureStyle}>{fr?'Méthode de refroidissement':'Cooling method'}</summary>
      <label style={choiceLabelStyle}><input style={choiceInputStyle} type="radio" name={fieldId} checked={!direct} onChange={()=>onWaterMethodChange('premelt')} />{fr?'Eau préparée séparément':'Prepare water separately'}</label>
      <label style={choiceLabelStyle}><input style={choiceInputStyle} type="radio" name={fieldId} checked={direct} onChange={()=>onWaterMethodChange('direct')} />{fr?'Glace dans le pétrin à spirale':'Ice in spiral mixer'}</label>

    </details>}
    <strong style={{display:'block',margin:'12px 0 8px'}}>{starting==null ? (fr?'Saisissez la température pour calculer la glace.':'Enter the water temperature to calculate ice.') : !split ? (fr?'Cible inaccessible avec cette eau et cette méthode.':'Target cannot be reached with this water and method.') : split.cool ? coolWaterLine(split.water,target!,units,fr) : split.ice>0 ? (fr ? `${displayWeight(split.water,units,'fr')} d’eau + ${displayWeight(split.ice,units,'fr')} de glace` : `${displayWeight(split.water,units)} water + ${displayWeight(split.ice,units)} ice`) : `${displayWeight(split.water,units,locale)} ${fr?'d’eau':'water'}${!direct?` · ${displayTemp(targetTemp,units,fr?'fr':'en')}`:''}`}</strong>
    {/* Round 63 (item 7): the how-to says once that the ice counts toward the recipe's water (it replaced the sentence's second half). */}
    {split&&<div>{split.cool ? (fr?'Refroidissez l’eau à la température indiquée, par exemple avec de l’eau du réfrigérateur.':'Cool the water to the temperature shown, for example with water from the fridge.') : direct ? (fr?'Ajoutez l’eau et la glace, puis commencez à pétrir. La glace fond pendant le pétrissage et fait partie de l’eau de la recette.':'Add the water and ice, then start mixing. The ice melts during mixing and is part of the recipe’s water.') : split.ice>0 ? <span data-watch-box style={{display:'block',margin:'6px 0',padding:'8px 12px',borderRadius:12,background:'var(--cream)',border:'1px solid var(--border)',color:'var(--char)'}}>{fr?'Remuez la glace dans l’eau jusqu’à fonte complète : la glace fait partie de l’eau de la recette.':'Stir the ice into the water until melted: the ice is part of the recipe’s water.'}</span> : starting!=null&&starting<targetTemp ? (fr?'Réchauffez l’eau à la température indiquée.':'Warm the water to the temperature shown.') : null}</div>}
    {compatibilityNote}
    {thermalGapText&&<div>{thermalGapText}</div>}
    {thermalAction&&<div>{thermalAction}</div>}
    {clamped&&!thermalGap&&<div>{fr?'Cette eau seule ne permet pas d’atteindre la température de pâte visée.':'This water alone cannot reach the target dough temperature.'}</div>}
    <details style={{marginTop:12,fontSize:14,color:'var(--smoke)'}}><summary style={disclosureStyle}>{fr?'Températures et hypothèses':'Temperatures & assumptions'}</summary>
      <div>{starting!=null?`${entered?(fr?'Température saisie':'Entered temperature'):(fr?'Eau estimée':'Estimated water')}: ${displayTemp(starting,units,fr?'fr':'en')}. `:''}{!direct?`${fr?'Eau préparée':'Prepared water'}: ${displayTemp(targetTemp,units,fr?'fr':'en')}.`:''}</div>
      <div>{fr?`Glace supposée à ${tempC(0,units,'fr')}. Vérifiez la pâte après pétrissage avec un thermomètre.`:`Assumes ice at ${tempC(0,units,'en')}. Check dough after mixing with a thermometer.`}</div>
      {direct&&<div>{fr?'Le calcul estime l’échauffement du pétrin ; vérifiez la température réelle de la pâte.':'The calculation estimates mixer heating; check the actual dough temperature.'}</div>}
      {!directIceSupported&&<div>{fr?'Glace directe non proposée pour ce matériel ou cette recette.':'Direct ice is not offered for this equipment or recipe.'}</div>}
      {(clamped||!split)&&<div>{fr?'Refroidissez la farine ou adaptez le pétrissage avant de recalculer.':'Chill the flour or adjust mixing before recalculating.'}</div>}
    </details>
  </div>;
}

/** Round 88 (owner, 21 Dec: "the Recipe says what, Preparation says how"; supersedes round 65's total + steps and round
 *  85's numbered actions): the Recipe's water row gives one grey line under its grams. With ice, the split, "339 g water +
 *  82 g ice" / « 339 g d’eau + 82 g de glace » (the parts add up to the total as shown, round 67 (12)); else the
 *  temperature alone, "At 19 °C" / « À 19 °C » (the grams are the row's own, never said twice). How to reach it is
 *  Preparation's (`iceMixWords`, the reserve's `holdBackWords`). Numbers unchanged: the split is `waterSplit`'s. */
export function waterRowLine(args: Parameters<typeof waterSplit>[0] & { locale: string; units: UnitSystem }): { text: string; ice: boolean } {
  const { waterGrams: grams, targetTemp, locale, units } = args;
  const fr = locale === 'fr';
  const split = waterSplit(args);
  if (split && split.ice > 0) {
    const [ice, water] = Math.abs(split.water + split.ice - grams) < 0.5 ? displayWeightSplit(grams, split.ice, units, locale) : [displayWeight(split.ice, units, locale), displayWeight(split.water, units, locale)];
    return { text: fr ? `${water} d’eau + ${ice} de glace` : `${water} water + ${ice} ice`, ice: true };
  }
  return { text: fr ? `À ${displayTemp(targetTemp, units, locale)}` : `At ${displayTemp(targetTemp, units, locale)}`, ice: false };
}
/** Round 88 (owner): the ice, said once, on Preparation's mixing step. With a stand or spiral mixer the ice goes in with
 *  the water and melts as the dough mixes; by hand (or unknown) it is stirred into the water until gone. No minutes: a
 *  lumped melt model (stirred water, 15–25 g cubes, h 300–1,000 W/m²K) gives 6–25 min for 82 g of ice in 339 g of water
 *  at 28 °C, never 2–3 min, so the time claim was dropped. The melting heat is in the DDT balance either way. */
export function iceMixWords(mixerType: string | undefined, fr: boolean): string {
  return mixerType === 'stand' || mixerType === 'spiral'
    ? (fr ? 'Ajoutez la glace avec l’eau\u00a0; elle fond pendant le pétrissage.' : 'Add the ice with the water; it melts as it mixes.')
    : (fr ? 'Remuez la glace dans l’eau jusqu’à ce qu’elle ait fondu.' : 'Stir the ice into the water until it is gone.');
}
/** Round 88 (owner): the reserve on the step where the water goes in, "Hold back 15 g; add it only if the dough holds." */
/** Round 113 (p3, F3): "350 g water + 45 g ice", then "Hold back 45 g": two different 45 g. Beside ice, the reserve says
 *  it is the water ("Keep 45 g of the water aside, not the ice"). */
/** Round 115 (A1): `forYeast` when the yeast is stirred into some of it: that part always goes in. */
/** Round 117 (Thomas, 31 °C): by hand the ice is already gone ("Stir until the ice is gone"), so "not the ice" could not
 *  be followed: some of that chilled water is kept ('melted'). */
export function holdBackWords(kept: string, fr: boolean, withIce: boolean | 'melted' = false, forYeast = false): string {
  if (withIce === 'melted') {
    const lead = fr ? `Gardez ${kept} de cette eau de côté` : `Keep ${kept} of this water aside`;
    if (forYeast) return fr ? `${lead}\u00a0: un peu pour la levure, le reste seulement si la pâte tient.` : `${lead}: a little for the yeast, the rest only if the dough holds.`;
    return fr ? `${lead}\u00a0; ajoutez-les seulement si la pâte tient.` : `${lead}; add it only if the dough holds.`;
  }
  if (forYeast) {
    const lead = fr ? `Gardez ${kept} ${withIce ? 'd’eau de côté, pas la glace' : 'de l’eau de côté'}` : withIce ? `Keep ${kept} of the water aside, not the ice` : `Hold back ${kept} of the water`;
    return fr ? `${lead}\u00a0: un peu pour la levure, le reste seulement si la pâte tient.` : `${lead}: a little for the yeast, the rest only if the dough holds.`;
  }
  if (withIce) return fr ? `Gardez ${kept} d’eau de côté, pas la glace\u00a0; ajoutez-les seulement si la pâte tient.` : `Keep ${kept} of the water aside, not the ice; add it only if the dough holds.`;
  return fr ? `Gardez ${kept} de l’eau de côté\u00a0; ajoutez-les seulement si la pâte tient.` : `Hold back ${kept} of the water; add it only if the dough holds.`;
}
