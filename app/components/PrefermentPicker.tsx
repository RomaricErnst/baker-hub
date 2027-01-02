'use client';
import { PREFERMENT_TYPES, isLevainStyle, type PrefermentType } from '../data';
import { useTranslations, useLocale } from 'next-intl';
import DecisionList from './DecisionList';
import React, { useEffect, useRef, useState } from 'react';
import { markPageBack } from '../lib/pageBack';

interface PrefermentPickerProps {
  // null means the step has not been settled yet — nothing is highlighted and
  // the follow-on pills stay hidden, because a code default that looks chosen
  // is exactly what the preset rule exists to stop.
  selected: PrefermentType | null;
  directOnly?: boolean;
  onSelect: (type: PrefermentType) => void;
  flourPct?: number;
  onFlourPctChange?: (pct: number | undefined) => void;
  suggestedFlourPct?: number;
  /** Round 59: the style's range for the share (prefermentFlourPctFor), and its one guidance line (else the steps). */
  flourPctMin?: number;
  flourPctMax?: number;
  flourPctGuide?: string;
  /** Round 159: why the share stops under the style's own range. */
  flourPctCap?: string;
  totalFlourGrams?: number;
  styleKey?: string;
  hideTypes?: PrefermentType[];
  kitchenTemp?: number;
  yeastType?: string;
  chooseMethod?: boolean;
  /** Extra controls shown inside the selected option's panel (e.g. poolish storage). */
  selectedExtra?: Partial<Record<PrefermentType, React.ReactNode>>;
  /** Where the preferment ferments, in words ("we choose for your timing"), shown with Change (round 42, 6). */
  storageSummary?: Partial<Record<PrefermentType, string>>;
  /** Round 51 (1): why the ticked method is preselected ("As last time", "Fits your timing"). */
  selectedTag?: string | null;
  /** Round 57 (3): one quiet line under a biga whose flour is light for it, with the poolish as the way. */
  bigaNote?: string | null;
  /** Round 138 (owner): "Not enough time for a good poolish" and what fits, first inside the chosen card (it sat under the last
   *  card, behind the bottom bar). */
  tooClose?: React.ReactNode;
}

export default function PrefermentPicker({
  selected, onSelect, flourPct, onFlourPctChange, suggestedFlourPct = 20, flourPctMin = 10, flourPctMax = 60, flourPctGuide, flourPctCap, directOnly = false,
  styleKey, hideTypes = [], kitchenTemp, yeastType, chooseMethod = false, selectedExtra, storageSummary, selectedTag, bigaNote, tooClose,
}: PrefermentPickerProps) {
  const t = useTranslations('preferment');
  const fr = useLocale() === 'fr';
  const committedPct = flourPct ?? suggestedFlourPct;
  const [pctDraft, setPctDraft] = useState(String(committedPct));
  useEffect(() => { setPctDraft(String(committedPct)); }, [committedPct, selected]);
  // Round 42 (6): the computed values read quietly; Adjust opens the flour share, Change the storage.
  const [pctOpen, setPctOpen] = useState(false);
  const [storageOpen, setStorageOpen] = useState(false);
  const quiet: React.CSSProperties = { minHeight: 44, padding: '10px 4px', border: 0, background: 'transparent', font: 'inherit', fontSize: 15, color: 'var(--terra)', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' };
  // After a tap only: when the message does not fit above the bottom bar, the chosen card moves up under the header, at once.
  const root = useRef<HTMLDivElement>(null), tapped = useRef(0), shown = !!tooClose;
  useEffect(() => {
    const box = root.current?.querySelector<HTMLElement>('[data-preferment-too-close]'), card = box?.closest<HTMLElement>('[data-pref-card]');
    if (!shown || !box || !card || Date.now() - tapped.current > 15000) return;
    tapped.current = 0;
    const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bh-bottom-bar')) || 80;
    if (box.getBoundingClientRect().bottom > window.innerHeight - bar) card.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [shown, selected]);
  // A way tapped inside the message takes the message with it: focus goes to the card now chosen.
  const refocus = () => { tapped.current = Date.now(); window.setTimeout(() => { if (document.activeElement === document.body) root.current?.querySelector<HTMLElement>('[data-pref-card][data-chosen] button')?.focus({ preventScroll: true }); }, 300); };
  function commitPct() {
    const value = Number(pctDraft);
    if (pctDraft.trim() !== '' && Number.isFinite(value)) {
      const bounded = Math.max(flourPctMin, Math.min(flourPctMax, Math.round(value)));
      setPctDraft(String(bounded));
      if (bounded !== committedPct) onFlourPctChange?.(bounded);
    } else setPctDraft(String(committedPct));
  }

  const ALL_OPTIONS = [
    { id: 'none',    image: '/images/approved/preferment/direct.webp',  title: t('none.title'),    tagline: t('none.tagline') },
    { id: 'poolish', image: '/images/approved/preferment/poolish.webp', title: t('poolish.title'), tagline: t('poolish.tagline') },
    { id: 'biga',    image: '/images/approved/preferment/biga.webp',    title: t('biga.title'),    tagline: t('biga.tagline') },
    { id: 'levain',  image: '/images/approved/leavening-v2/starter.webp',    title: t('levain.title'),  tagline: t('levain.tagline') },
  ];

  const options = ALL_OPTIONS
    .filter(o => !hideTypes.includes(o.id as PrefermentType))
    .filter(o => o.id !== 'levain' || chooseMethod || yeastType === 'sourdough')
    .map(o => {
      const pData = PREFERMENT_TYPES[o.id as PrefermentType] as { bestFor?: string[] };
      // A yeasted style chosen by the baker is not steered towards a starter.
      const isRecommended = o.id !== 'none' && (o.id !== 'levain' || isLevainStyle(styleKey)) && styleKey && pData?.bestFor?.includes(styleKey);
      return { ...o, badge: isRecommended && !(shown && o.id === selected) ? t('recommended') : undefined };
    });

  // Collapsing to a summary made sense when this picker shared a card with
  // others. On its own page it hides the alternatives behind a CHANGE link and
  // turns a one-tap decision into three — and the page already has a title, so
  // the summary was the second thing repeating what the header said.
  return (
    <div ref={root}>
      <div>
          {/* No heading here: the step page above already says "Preferment
              method". Two titles, one question. */}
          {directOnly && <p style={{ fontSize: 13, color: 'var(--smoke)' }}>{fr ? 'Cette recette enrichie est actuellement prévue sans préferment.' : 'This enriched recipe currently supports the direct method only.'}</p>}
          <div style={{ display: 'grid', gap: 12 }}>
            {options.map(option => <div key={option.id} data-pref-card={option.id} data-chosen={selected === option.id || undefined} style={{ scrollMarginTop: 100 }}>
              <DecisionList layout="lateral" options={[option]} disabledIds={directOnly && option.id !== 'none' ? [option.id] : []} selectedId={selected ?? ''} selectedTag={selectedTag} onSelect={id => { tapped.current = Date.now(); onSelect(id as PrefermentType); }} />
              {!directOnly && selected === option.id && selected !== 'none' && selected !== 'levain' && onFlourPctChange && (
                <div style={{ padding: '12px 14px', border: '1px solid var(--border)', borderTop: 0, borderRadius: '0 0 12px 12px', background: 'var(--warm)' }}>
                  {tooClose && <div onClick={refocus}>{tooClose}</div>}
                  <p data-pref-flour-line style={{ margin: 0, fontSize: 15, color: 'var(--char)' }}>
                    {fr ? `Farine dans ${selected === 'biga' ? 'la biga' : 'le poolish'} ` : `Flour in the ${selected} `}<strong>{fr ? `${committedPct}\u202f%` : `${committedPct}%`}</strong>{' · '}
                    <button type="button" data-pref-adjust aria-expanded={pctOpen} aria-label={fr ? `Régler la farine dans ${selected === 'biga' ? 'la biga' : 'le poolish'}` : `Adjust the flour in the ${selected}`} onClick={() => setPctOpen(v => !v)} style={quiet}>{fr ? 'Régler' : 'Adjust'}</button>
                  </p>
                  {<div data-pref-pct-panel hidden={!pctOpen}>
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, fontSize: 13 }}>
                    {fr ? 'Farine du préferment' : 'Flour in the preferment'}
                    <span><input type="number" min={flourPctMin} max={flourPctMax} step={1} value={pctDraft} onChange={e => setPctDraft(e.target.value)} onBlur={commitPct} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} style={{ width: 72, minHeight: 44, border: '1px solid var(--border)', borderRadius: 8, padding: 8 }} /> %</span>
                  </label>
                  <input type="range" aria-label={fr ? 'Part de farine en préferment' : 'Prefermented flour share'} min={flourPctMin} max={flourPctMax} step={1} value={flourPct ?? suggestedFlourPct} onChange={e => { setPctDraft(e.target.value); onFlourPctChange(Number(e.target.value)); }} style={{ width: '100%', minHeight: 44, accentColor: 'var(--terra)' }} />
                  {flourPctCap && <p data-pref-cap style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--ash)' }}>{flourPctCap}</p>}
                  <details style={{ marginTop: 8, fontSize: 13 }}>
                    <summary style={{ minHeight: 44, cursor: 'pointer' }}>{fr ? 'M’aider à choisir' : 'Help me choose'}</summary>
                    {/* Round 59: a style with its own guidance (the contemporary poolish) says it in one line. */}
                    {flourPctGuide ? <p data-pref-pct-guide>{flourPctGuide}</p> : <ul>
                      <li>{fr ? `${suggestedFlourPct} % : commencez ici pour un premier essai.` : `${suggestedFlourPct}%: start here for your first attempt.`}</li>
                      <li>{selected === 'biga'
                        ? (fr ? '10 % : moins de biga ferme à incorporer, pour vous familiariser avec cette méthode.' : '10%: less stiff biga to incorporate while you get familiar with the method.')
                        : (fr ? '10 % : moins de poolish à préparer, pour apprendre à reconnaître sa maturité.' : '10%: less poolish to prepare while you learn to recognise its maturity.')}</li>
                      <li>{selected === 'biga'
                        ? (fr ? '30 % : essayez lorsque vous maîtrisez la maturité de la biga et son incorporation homogène.' : '30%: try once you can recognise ripe biga and incorporate it evenly.')
                        : (fr ? '30 % : davantage de farine mûrit à l’avance ; essayez lorsque vous reconnaissez un poolish prêt.' : '30%: more flour matures ahead; try once you can recognise a ripe poolish.')}</li>
                    </ul>}
                    <p>{fr ? 'Augmentez progressivement ; plus n’est pas forcément mieux.' : 'Increase gradually; more is not always better.'}</p>
                    {/* Round 74: the guide to both preferments, a public page; Back returns to this step. */}
                    <p style={{ margin: 0 }}><a data-preferment-guide href={fr ? '/fr/biga-and-poolish' : '/biga-and-poolish'} onClick={() => markPageBack()} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, color: 'var(--terra)', textDecoration: 'underline', textUnderlineOffset: 3 }}>{fr ? 'Biga et poolish, en détail →' : 'Biga and poolish, in full →'}</a></p>
                  </details>
                  {flourPct !== undefined && flourPct !== suggestedFlourPct && <button type="button" onClick={() => onFlourPctChange(undefined)} style={{ minHeight: 44, background: 'transparent', border: 0, color: 'var(--terra)', textDecoration: 'underline', cursor: 'pointer' }}>{fr ? 'Revenir à la suggestion' : 'Reset to suggestion'}</button>}
                  </div>}
                  {selected === 'biga' && bigaNote && <p data-biga-flour-note style={{ margin: '0 0 4px', fontSize: 15, color: 'var(--ash)' }}>
                    {bigaNote}{' '}<button type="button" data-biga-use-poolish onClick={() => onSelect('poolish')} style={quiet}>{fr ? 'Choisir le poolish' : 'Use a poolish'}</button>
                  </p>}
                  {storageSummary?.[option.id as PrefermentType] && <p data-pref-storage-line style={{ margin: '4px 0 0', fontSize: 15, color: 'var(--char)' }}>
                    {fr ? `Où ${selected === 'biga' ? 'elle' : 'il'} fermente : ` : 'Where it ferments: '}<span style={{ whiteSpace: 'nowrap' }}><strong>{storageSummary[option.id as PrefermentType]}</strong>{' · '}
                    <button type="button" data-pref-storage-change aria-expanded={storageOpen} aria-label={fr ? `Changer où ${selected === 'biga' ? 'la biga' : 'le poolish'} fermente` : `Change where the ${selected} ferments`} onClick={() => setStorageOpen(v => !v)} style={quiet}>{fr ? 'Changer' : 'Change'}</button></span>
                  </p>}
                  {selectedExtra?.[option.id as PrefermentType] && <div data-pref-storage-panel hidden={!storageOpen && !!storageSummary?.[option.id as PrefermentType]}>{selectedExtra[option.id as PrefermentType]}</div>}
                </div>
              )}
            </div>)}
          </div>
      </div>

    </div>
  );
}
