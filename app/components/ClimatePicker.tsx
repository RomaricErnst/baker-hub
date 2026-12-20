'use client';

import { type UnitSystem, cToDisplay, displayTemp, inputTempToC, tempC, tempUnit } from '../utils/units';
import { useState, type InputHTMLAttributes } from 'react';
import { useLocale } from 'next-intl';
import FitLine from './FitLine';

function TemperatureInput({ value, onCommit, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value'|'onChange'|'onBlur'|'onKeyDown'> & { value:number; onCommit:(value:number)=>void }) {
  const [draft,setDraft]=useState<string|null>(null);
  return <input {...props} value={draft ?? String(value)} onChange={e=>setDraft(e.target.value)} onBlur={()=>{
    if(draft!==null&&draft.trim()!==''&&Number.isFinite(Number(draft)))onCommit(Number(draft));
    setDraft(null);
  }} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}else if(e.key==='Escape'){e.preventDefault();setDraft(null);}}}/>;
}

interface ClimatePickerProps {
  kitchenTemp: number;
  humidity: string;
  fridgeTemp: number;
  mode: 'simple' | 'custom';
  units?: UnitSystem;
  /** The planning owner decides whether refrigeration is relevant. */
  showFridge?: boolean;
  hideKitchen?: boolean;
  /** Custom splits this picker: temperatures on the Kitchen step, flour storage on the Flour step. */
  part?: 'all' | 'temperatures' | 'flourStorage';
  /** Optional because the parent owns this planning choice. */
  flourInFridge?: boolean;
  onFlourInFridgeChange?: (value: boolean) => void;
  onChange: (kitchenTemp: number, humidity: string, fridgeTemp: number) => void;
}

const HUMIDITY_OPTIONS = [
  { value: 'dry', en: 'Dry', fr: 'Sec', range: '< 40%' },
  { value: 'normal', en: 'Normal / unknown', fr: 'Normale / inconnue', range: '40–65%' },
  { value: 'humid', en: 'Humid', fr: 'Humide', range: '65–80%' },
  { value: 'very-humid', en: 'Very humid', fr: 'Très humide', range: '> 80%' },
] as const;

/** Round 88 (owner): the storage row's words, fullest first (`FitLine` keeps it one line at 320 px): "Storage · Normal,
 *  room temperature" / « Stockage · normale, température ambiante »; "Storage · Humid, cold from the fridge". */
export function storageSummary(humidity: string, cold: boolean, fr: boolean): string[] {
  const hum = ({ dry: ['Dry', 'sec'], normal: ['Normal', 'normale'], humid: ['Humid', 'humide'], 'very-humid': ['Very humid', 'très humide'] } as Record<string, [string, string]>)[humidity] ?? ['Normal', 'normale'];
  const h = fr ? hum[1] : hum[0];
  const temp = fr ? (cold ? 'sortie du frigo' : 'température ambiante') : (cold ? 'cold from the fridge' : 'room temperature');
  const short = fr ? (cold ? 'du frigo' : 'ambiante') : (cold ? 'from the fridge' : 'room temp.');
  const label = fr ? 'Stockage' : 'Storage';
  return [`${label} · ${h}, ${temp}`, `${label} · ${h}, ${short}`, `${h.charAt(0).toUpperCase()}${h.slice(1)}, ${short}`];
}

function controlStyle(): React.CSSProperties {
  return {
    width: '100%', minHeight: 44, padding: '9px 10px', border: '1px solid var(--border)',
    borderRadius: 9, background: 'var(--paper)', color: 'var(--char)',
    fontFamily: 'var(--font-ui)', fontSize: 16,
  };
}

/**
 * The climate step deliberately stays small: two measured temperatures, and
 * humidity only in Custom mode. The latest prototype treats outdoor weather
 * lookup as an optional idea, not a setup dependency, so it does not compete
 * with the values that actually drive the schedule.
 */
export default function ClimatePicker({
  kitchenTemp, humidity, fridgeTemp, mode, units = 'metric', showFridge = true, hideKitchen = false,
  flourInFridge = false, onFlourInFridgeChange, onChange, part = 'all',
}: ClimatePickerProps) {
  const showTemperatures = part !== 'flourStorage';
  const showFlourStorage = part !== 'temperatures';
  const fr = useLocale() === 'fr';
  const kitchenMax = 38;
  const [editingKitchen,setEditingKitchen] = useState(false);

  function temperatureField(kind: 'kitchen' | 'fridge') {
    const value = kind === 'kitchen' ? kitchenTemp : fridgeTemp;
    const min = kind === 'kitchen' ? 15 : 1;
    const max = kind === 'kitchen' ? kitchenMax : 15;
    const label = kind === 'kitchen'
      ? (fr ? 'Température de la cuisine' : 'Kitchen temperature')
      : (fr ? 'Température du frigo' : 'Fridge temperature');
    const update = (next: number) => onChange(kind === 'kitchen' ? next : kitchenTemp, humidity, kind === 'fridge' ? next : fridgeTemp);
    return (
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginBottom: 8 }}>
          <label htmlFor={`climate-${kind}`} style={{ fontSize: 16, fontWeight: 650, color: 'var(--char)', fontFamily: 'var(--font-ui)' }}>
            {label}
          </label>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--char)', fontFamily: 'var(--font-ui)', fontWeight: 700 }}>
            <TemperatureInput
              id={`climate-${kind}`}
              type="number"
              min={cToDisplay(min, units)} max={cToDisplay(max, units)} step={1}
              value={cToDisplay(value, units)}
              aria-label={label}
              onCommit={value => {
                const next = inputTempToC(value, units);
                update(Math.min(max, Math.max(min, next)));
              }}
              style={{ ...controlStyle(), width: 88, minHeight: 44, padding: '6px 8px', textAlign: 'right' }}
            />
            {tempUnit(units)}
          </span>
        </div>
        <input
          type="range"
          min={cToDisplay(min, units)} max={cToDisplay(max, units)} step={1}
          value={cToDisplay(value, units)}
          aria-label={label}
          onChange={event => update(inputTempToC(Number(event.target.value), units))}
          style={{ width: '100%', accentColor: kind === 'fridge' ? '#6A7FA8' : 'var(--terra)', cursor: 'pointer', height: 44, margin: 0 }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 5, fontSize: 13, color: 'var(--smoke)', fontFamily: 'var(--font-ui)' }}>
          <span>{tempC(min, units, fr?'fr':'en')}</span><span>{tempC(max, units, fr?'fr':'en')}</span>
        </div>
        <p style={{ margin: '7px 0 0', fontSize: 14, color: 'var(--smoke)', lineHeight: 1.45 }}>
          {kind === 'kitchen'
            ? (fr ? 'Mesurez près de l’endroit où la pâte reposera.' : 'Measure near where the dough will rest.')
            : (fr ? 'Mesurez dans le réfrigérateur, près de la pâte.' : 'Measure inside the fridge, near the dough.')}
        </p>
        {kind === 'fridge' && fridgeTemp > 8 && (
          <p style={{ margin: '8px 0 0', padding: '8px 10px', background: '#EEF2FA', border: '1px solid #C4CDE0', borderRadius: 9, fontSize: 14, color: '#5A7090', lineHeight: 1.45 }}>
            {/* Round 63 (item 4): the reader's unit (it read "At 9 °C … than at 6 °C" under a °F slider). */}
            {fr ? <>Frigo à {displayTemp(fridgeTemp, units, 'fr')} : la fermentation restera plus active qu’à {tempC(6, units, 'fr')}.</> : <>At {displayTemp(fridgeTemp, units, 'en')}, fermentation stays more active than at {tempC(6, units, 'en')}.</>}
          </p>
        )}
      </section>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, fontSize: 16, lineHeight: 1.5, color: 'var(--char)', fontFamily: 'var(--font-ui)' }}>
      {showTemperatures && !hideKitchen && (mode === 'simple' ? <section>
        <p style={{margin:'0 0 8px',fontSize:16}}>{fr?`Il fait environ ${tempC(kitchenTemp,units,'fr')} là où la pâte repose ?`:`Is it about ${tempC(kitchenTemp,units)} where the dough rests?`}</p>
        <button type="button" aria-label={editingKitchen?(fr?'Fermer la température de la cuisine':'Close kitchen temperature'):(fr?'Modifier la température de la cuisine':'Change kitchen temperature')} aria-expanded={editingKitchen} aria-controls="climate-kitchen-editor" onClick={()=>setEditingKitchen(value=>!value)} style={{minHeight:44,padding:'8px 12px',border:'1px solid var(--border)',borderRadius:9,background:'var(--paper)',color:'var(--char)',fontSize:16,cursor:'pointer'}}>{editingKitchen?(fr?'Fermer':'Close'):(fr?'Modifier':'Edit')}</button>
        <div id="climate-kitchen-editor" hidden={!editingKitchen} style={{marginTop:editingKitchen?16:0}}>{temperatureField('kitchen')}</div>
      </section> : temperatureField('kitchen'))}
      {showTemperatures && showFridge && (mode === 'simple' ? <details>
        <summary style={{minHeight:44,cursor:'pointer',fontSize:16}}>{fr?'Frigo':'Fridge'} · {tempC(fridgeTemp,units,fr?'fr':'en')} — {fr?'Modifier':'Change'}</summary>
        {temperatureField('fridge')}
      </details> : temperatureField('fridge'))}

      {showFlourStorage && mode === 'custom' && (
        // Round 88 (owner, 21 Dec): the flour's storage is ONE row under the selected bag (it was two blocks at the bottom of
        // the page), "Storage · Normal, room temperature ›", its summary following the values ("Humid, cold from the
        // fridge"); it opens the same two settings in place. Values, keys and their effect on the recipe are unchanged.
        <details data-flour-storage className="bh-flour-storage">
          <summary data-flour-storage-row style={{ minHeight: 44, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 15, fontWeight: 600, color: 'var(--terra)' }}>
            <FitLine as="span" style={{ flex: 1, minWidth: 0 }} spoken={storageSummary(humidity, flourInFridge, fr)[0]} variants={storageSummary(humidity, flourInFridge, fr)} />
            <span aria-hidden className="bh-row-chevron bh-flour-storage-go" />
          </summary>
          <div style={{ display: 'grid', gap: 7, marginTop: 9 }}>
            {HUMIDITY_OPTIONS.map(option => {
              const active = humidity === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  // A name that does not depend on the disclosure's rendering (round 23: read as unnamed buttons).
                  aria-label={`${fr ? option.fr : option.en}, ${fr ? option.range.replace(/(\d)%/, '$1\u202f%') : option.range}`}
                  onClick={() => onChange(kitchenTemp, option.value, fridgeTemp)}
                  style={{ ...controlStyle(), minHeight: 44, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, border: `1.5px solid ${active ? 'var(--terra)' : 'var(--border)'}`, background: active ? 'var(--warm)' : 'var(--paper)', fontSize: 16, textAlign: 'left' }}
                >
                  <span>{fr ? option.fr : option.en}</span><span style={{ color: 'var(--smoke)' }}>{fr ? option.range.replace(/(\d)%/, '$1\u202f%') : option.range}</span>
                </button>
              );
            })}
          </div>
          <p style={{ margin: '8px 0 0', fontSize: 14, color: 'var(--smoke)', lineHeight: 1.45 }}>
            {fr ? 'Farine conservée hermétiquement : gardez « Normale ». Très humide : réduction estimée de l’hydratation jusqu’à 2 points, ajustable ensuite.' : 'Airtight flour storage: keep “Normal / unknown”. Very humid: an estimated hydration reduction of up to 2 percentage points, adjustable later.'}
          </p>
          {onFlourInFridgeChange && (
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minHeight: 44, margin: '12px 0 4px', cursor: 'pointer', fontSize: 16, lineHeight: 1.4 }}>
            <input type="checkbox" checked={flourInFridge} onChange={event => onFlourInFridgeChange(event.target.checked)} style={{ width: 20, height: 20, marginTop: 1, accentColor: 'var(--terra)' }} />
            <span><strong>{fr ? 'Farine froide au pétrissage' : 'Flour will be cold at mixing'}</strong><br /><span style={{ fontSize: 14, color: 'var(--smoke)' }}>{fr ? 'Pour une farine sortie du réfrigérateur.' : 'For flour used straight from the fridge.'}</span></span>
          </label>
          )}
        </details>
      )}
      {showFlourStorage && mode === 'simple' && humidity !== 'normal' && <p style={{margin:0,fontSize:14,color:'var(--smoke)'}}>
        {fr?'Humidité conservée':'Retained humidity'} : {HUMIDITY_OPTIONS.find(option=>option.value===humidity)?.[fr?'fr':'en'] ?? humidity}. {fr?'Modifiable en personnalisant votre fournée.':'You can change it when you customize your bake.'}
      </p>}

      {showFlourStorage && mode !== 'custom' && onFlourInFridgeChange && (
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minHeight: 44, cursor: 'pointer', fontSize: 16, lineHeight: 1.4 }}>
          <input type="checkbox" checked={flourInFridge} onChange={event => onFlourInFridgeChange(event.target.checked)} style={{ width: 20, height: 20, marginTop: 1, accentColor: 'var(--terra)' }} />
          <span><strong>{fr ? 'Farine froide au pétrissage' : 'Flour will be cold at mixing'}</strong><br /><span style={{ fontSize: 14, color: 'var(--smoke)' }}>{fr ? 'Pour une farine sortie du réfrigérateur.' : 'For flour used straight from the fridge.'}</span></span>
        </label>
      )}
    </div>
  );
}
