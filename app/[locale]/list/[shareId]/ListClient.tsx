'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { createClient } from '@/app/lib/supabase/client';
import { shopQty } from '@/app/utils/shopAmount';

type Locale = { en: string; fr: string };

type SharedItem = {
  id: string;
  name: Locale;
  category: string;
  totalAmount?: number;
  unit?: string;
  forPizzas?: string[];
  /** What to buy for it: "250 g before draining". */
  note?: string;
};

type DoughItem = {
  tickKey?: string;
  name: string;
  amount: string;
};

type ShareRow = {
  id: string;
  title: string | null;
  items: SharedItem[];
  dough_items: DoughItem[];
  checked: Record<string, boolean>;
};

const SECTION_ORDER = ['veg', 'cheese', 'base', 'meat', 'seafood', 'sauce', 'finish', 'spice'];

const SECTION_LABELS: Record<string, Locale> = {
  veg:     { en: 'Produce',         fr: 'Fruits & Légumes' },
  cheese:  { en: 'Dairy & Chilled', fr: 'Crèmerie & Frais' },
  base:    { en: 'Dairy & Chilled', fr: 'Crèmerie & Frais' },
  meat:    { en: 'Deli & Meat',     fr: 'Charcuterie & Viande' },
  seafood: { en: 'Fish & Seafood',  fr: 'Poisson & Fruits de mer' },
  sauce:   { en: 'Sauce & Pantry',  fr: 'Sauces & Épicerie' },
  finish:  { en: 'Sauce & Pantry',  fr: 'Sauces & Épicerie' },
  spice:   { en: 'Sauce & Pantry',  fr: 'Sauces & Épicerie' },
};

/** Each line once, under its shelf (round 158: dairy came twice and the pantry three times, as several categories share a label). */
export function sharedSections(items: SharedItem[], l: 'en' | 'fr'): Array<{ label: string; items: SharedItem[] }> {
  const labels = [...new Set(SECTION_ORDER.map(cat => SECTION_LABELS[cat][l]))];
  const sections = labels.map(label => ({ label, items: items.filter(item => SECTION_LABELS[item.category]?.[l] === label) }));
  const other = items.filter(item => !SECTION_LABELS[item.category]);
  return [...sections, { label: l === 'fr' ? 'Autres' : 'Other', items: other }].filter(section => section.items.length > 0);
}

function formatQty(amount: number, unit: string, l: 'en' | 'fr'): string {
  // The same shop amounts as the list it was shared from (round 31, item 2): never a float.
  return shopQty(amount, unit, l);
}

export default function ListClient({ shareId }: { shareId: string }) {
  const locale = useLocale();
  const l = (locale === 'fr' ? 'fr' : 'en') as 'en' | 'fr';
  const [row, setRow] = useState<ShareRow | null>(null);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ok' | 'not_found'>('loading');

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    supabase
      .from('shopping_list_shares')
      .select('id, title, items, dough_items, checked')
      .eq('id', shareId)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) { setStatus('not_found'); return; }
        setRow(data as ShareRow);
        setStatus('ok');
      });

    const channel = supabase
      .channel(`shopping_list_shares:${shareId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'shopping_list_shares', filter: `id=eq.${shareId}` },
        (payload) => {
          if (!active) return;
          setRow(payload.new as ShareRow);
        }
      )
      .subscribe();

    return () => { active = false; supabase.removeChannel(channel); };
  }, [shareId]);

  // Round 158: one line is saved over what the list holds now, so two people ticking at once keep both ticks; a tick that
  // could not be saved goes back and says so.
  const toggle = useCallback(async (itemId: string, on: boolean) => {
    const set = (value: boolean) => setRow(prev => prev ? { ...prev, checked: { ...prev.checked, [itemId]: value } } : prev);
    set(on); setFailed(false);
    const supabase = createClient();
    const { data, error } = await supabase.from('shopping_list_shares').select('checked').eq('id', shareId).single();
    const saved = error || !data ? { error: true } : await supabase.from('shopping_list_shares').update({ checked: { ...(data.checked ?? {}), [itemId]: on } }).eq('id', shareId);
    if (saved.error) { set(!on); setFailed(true); }
  }, [shareId]);

  if (status === 'loading') {
    return (
      <div style={{ minHeight: '100dvh', background: '#F5F0E8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ color: 'var(--smoke)', fontFamily: 'var(--font-ui)', fontSize: '13px' }}>
          {l === 'fr' ? 'Chargement…' : 'Loading…'}
        </div>
      </div>
    );
  }

  if (status === 'not_found' || !row) {
    return (
      <div style={{ minHeight: '100dvh', background: '#F5F0E8', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px', textAlign: 'center' }}>
        <div style={{ fontFamily: 'var(--font-ui)', fontSize: '20px', color: '#1A1612', marginBottom: '8px' }}>
          {l === 'fr' ? 'Liste introuvable' : 'List not found'}
        </div>
        <div style={{ color: 'var(--smoke)', fontFamily: 'var(--font-ui)', fontSize: '13px' }}>
          {l === 'fr' ? "Ce lien n'est plus valide." : 'This link is no longer valid.'}
        </div>
      </div>
    );
  }

  const sections = sharedSections(row.items, l);

  const totalItems = row.items.length + row.dough_items.length;
  const checkedCount = row.items.filter((i) => row.checked[i.id]).length
    + row.dough_items.filter((item, idx) => row.checked[item.tickKey ?? 'dough_' + idx]).length;

  return (
    <div style={{ minHeight: '100dvh', background: '#F5F0E8', paddingBottom: '40px' }}>
      <div style={{ background: '#2B2420', padding: '20px 20px 16px', textAlign: 'center' }}>
        <div style={{ fontFamily: 'var(--font-ui)', fontSize: '20px', fontWeight: 700, color: '#F5F0E8' }}>
          Baker Hub
        </div>
        {row.title && (
          <div style={{ color: '#C8A878', fontSize: '13px', marginTop: '4px', fontFamily: 'var(--font-ui)' }}>
            {row.title}
          </div>
        )}
      </div>

      <div style={{ padding: '16px 16px 4px', textAlign: 'center' }}>
        <div style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)' }}>
          {checkedCount} / {totalItems} {l === 'fr' ? 'cochés' : 'checked'}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--smoke)', marginTop: '4px', fontFamily: 'var(--font-ui)' }}>
          {l === 'fr'
            ? 'Synchronisé en direct — visible par tous ceux qui ont ce lien.'
            : 'Synced live — visible to anyone with this link.'}
        </div>
        <div role="status" style={{ fontSize: '13px', color: 'var(--char)', marginTop: failed ? '6px' : 0, fontFamily: 'var(--font-ui)' }}>
          {failed ? (l === 'fr' ? 'Pas enregistré. Vérifiez la connexion, puis touchez à nouveau.' : 'Not saved. Check your connection, then tap again.') : ''}
        </div>
      </div>

      <div style={{ padding: '8px 16px' }}>
        {sections.map((section) => (
          <div key={section.label} style={{ marginBottom: '20px' }}>
            <div style={{
              fontSize: '11px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase',
              color: 'var(--smoke)', margin: '0 0 8px 4px', fontFamily: 'var(--font-ui)',
            }}>
              {section.label}
            </div>
            <div style={{ background: '#FDFBF7', borderRadius: '16px', border: '1px solid #E8E0D5', overflow: 'hidden' }}>
              {section.items.map((item, idx) => {
                const isChecked = !!row.checked[item.id];
                return (
                  <button
                    type="button" role="checkbox" aria-checked={isChecked}
                    key={item.id}
                    onClick={() => toggle(item.id, !isChecked)}
                    style={{
                      width: '100%', minHeight: '48px', border: 0, background: 'transparent', textAlign: 'left', font: 'inherit',
                      display: 'flex', alignItems: 'center', gap: '12px',
                      padding: '12px 16px',
                      borderTop: idx > 0 ? '1px solid #E8E0D5' : 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{
                      width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0,
                      border: isChecked ? 'none' : '1.5px solid #C8C0B8',
                      background: isChecked ? '#6B7A5A' : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {isChecked && (
                        <svg viewBox="0 0 12 12" width={11} height={11} fill="none" stroke="white" strokeWidth="2" strokeLinecap="round">
                          <path d="M2 6l3 3 5-5" />
                        </svg>
                      )}
                    </div>
                    <span style={{
                      flex: 1, fontSize: '14px', fontFamily: 'var(--font-ui)',
                      color: isChecked ? '#B0A89E' : '#2B2420',
                    }}>
                      {item.name[l] ?? item.name.en}
                      {item.note && <span style={{ display: 'block', fontSize: '13px', color: 'var(--smoke)' }}>{item.note}</span>}
                    </span>
                    {item.totalAmount != null && item.unit && (
                      <span style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)' }}>
                        {formatQty(item.totalAmount, item.unit, l)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {row.dough_items.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <div style={{
              fontSize: '11px', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase',
              color: 'var(--smoke)', margin: '0 0 8px 4px', fontFamily: 'var(--font-ui)',
            }}>
              {l === 'fr' ? 'Pour votre pâte' : 'For your dough'}
            </div>
            <div style={{ background: '#FDFBF7', borderRadius: '16px', border: '1px solid #E8E0D5', overflow: 'hidden' }}>
              {row.dough_items.map((item, idx) => {
                const itemId = item.tickKey ?? 'dough_' + idx;
                const isChecked = !!row.checked[itemId];
                return (
                  <button
                    type="button" role="checkbox" aria-checked={isChecked}
                    key={itemId}
                    onClick={() => toggle(itemId, !isChecked)}
                    style={{
                      width: '100%', minHeight: '48px', border: 0, background: 'transparent', textAlign: 'left', font: 'inherit',
                      display: 'flex', alignItems: 'center', gap: '12px',
                      padding: '12px 16px',
                      borderTop: idx > 0 ? '1px solid #E8E0D5' : 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{
                      width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0,
                      border: isChecked ? 'none' : '1.5px solid #C8C0B8',
                      background: isChecked ? '#6B7A5A' : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {isChecked && (
                        <svg viewBox="0 0 12 12" width={11} height={11} fill="none" stroke="white" strokeWidth="2" strokeLinecap="round">
                          <path d="M2 6l3 3 5-5" />
                        </svg>
                      )}
                    </div>
                    <span style={{
                      flex: 1, fontSize: '14px', fontFamily: 'var(--font-ui)',
                      color: isChecked ? '#B0A89E' : '#2B2420',
                    }}>
                      {item.name}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--smoke)', fontFamily: 'var(--font-ui)' }}>
                      {item.amount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div style={{ textAlign: 'center', fontSize: '11px', color: '#B0A89E', fontFamily: 'var(--font-ui)', marginTop: '8px' }}>
        bakerhub.app
      </div>
    </div>
  );
}
