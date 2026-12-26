'use client';
// The Bake Line (round 43): one drawing of the bake at three zooms, from one model (`buildBakeLine` in
// app/utils/bakeLine.ts, the arrays the rows and the calendar read).
//  - BakeLineList: Your plan. The rows stay the real list; a 12 px rail beside them (aria-hidden) says where the
//    dough is (room bread-l, fridge cream with a smoke edge, out of the fridge bread-l with a dashed gold edge,
//    oven terra), long spells compressed with a break mark and their length in words, busy times hatched and named,
//    the starter's ready band on a thin second lane. Round 56 (owner): no summary sentence before the rows (it said
//    the rows again); a screen reader reads the rows and the spells' and busy times' words between them, the rail hidden.
//  - BakeLineMini: a 24 px horizontal line (the clash sheet's options, on one shared scale; home rows).
//  - BakeLineBar: the bake-day bar's line, with Now and tappable dots that open their step.
// Owner guardrails: no curve, no axis, no dragging, durations in words, no step count on a busy band, no red.
import React, { useEffect, useRef, useState } from 'react';
import { horizontalLine, type BakeLineModel, type LineRow, type LinePart, type LineSpellKind } from '../utils/bakeLine';
import { formatClock, enDateTag } from '../utils/units';

export const RAIL_X = 10, RAIL_W = 12, LANE_X = 1, GUTTER = 30;
export const HATCH = 'repeating-linear-gradient(135deg, rgba(224,216,204,0.9) 0 2px, transparent 2px 8px)';
/** Round 48 (8): work (and other busy times) hatched upright and lighter, so sleep and work read apart on every line. */
export const HATCH_WORK = 'repeating-linear-gradient(90deg, rgba(196,186,170,0.55) 0 1px, transparent 1px 7px)';

function railStyle(kind: LineSpellKind | null): React.CSSProperties {
  switch (kind) {
    case 'room': return { background: 'var(--bread-l)', borderLeft: '1px solid var(--bread)', borderRight: '1px solid var(--bread)' };
    case 'fridge': return { background: 'var(--cream)', borderLeft: '1px solid var(--smoke)', borderRight: '1px solid var(--smoke)' };
    case 'out': return { background: 'var(--bread-l)', borderLeft: '1px dashed var(--gold)', borderRight: '1px dashed var(--gold)' };
    case 'oven': return { background: 'var(--terra)' };
    default: return {};
  }
}
export const Rail = ({ kind, top = 0, bottom = 0 }: { kind: LineSpellKind | null; top?: number | string; bottom?: number | string }) =>
  kind ? <span data-line-rail={kind} style={{ position: 'absolute', left: RAIL_X, width: RAIL_W, top, bottom, boxSizing: 'border-box', ...railStyle(kind) }} /> : null;

/** The dot of a row: a step, a quick tick, the preheat's ring, the bake; a gold ring when its step is in busy time;
 *  a check once ticked (ticks never move Now). Starter steps sit on the starter lane. */
export function Dot({ row, done }: { row: LineRow; done: boolean }) {
  const starter = row.dot === 'starter';
  const size = row.dot === 'quick' ? 8 : 12;
  const cx = starter ? LANE_X + 2 : RAIL_X + RAIL_W / 2;
  const fill = done ? 'var(--sage)' : row.dot === 'preheat' ? 'var(--warm)' : starter ? 'var(--sage)' : 'var(--char)';
  return <span data-line-dot={row.key} data-line-busy={row.busy || undefined} data-line-done={done || undefined}
    style={{ position: 'absolute', left: cx - size / 2, top: 15 - size / 2, width: size, height: size, borderRadius: '50%', background: fill, boxSizing: 'border-box',
      border: row.dot === 'preheat' ? '2px solid var(--char)' : '2px solid var(--warm)',
      boxShadow: row.busy ? '0 0 0 3px var(--gold)' : undefined, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 8, lineHeight: 1 }}>
    {done ? '✓' : null}</span>;
}

export function Part({ part, fr }: { part: LinePart; fr: boolean }) {
  void fr;
  const text = part.spellLabel || part.busyLabel;
  return <div data-line-part={part.spell ?? ''} data-line-busy-part={part.busy ? '' : undefined}
    data-line-busy-kind={part.busy ? part.busy.kind ?? 'work' : undefined}
    style={{ position: 'relative', display: 'flex', minHeight: part.spellLabel && part.busyLabel ? Math.max(part.height, 92) : part.height, background: part.busy && !part.shades?.length ? (part.busy.kind === 'sleep' ? HATCH : HATCH_WORK) : undefined, borderRadius: part.busy ? 6 : undefined }}>
    {/* Round 50 (7): a merged long wait keeps each busy time's shading inside it, by its kind (sleep, work). */}
    {part.shades?.map((x, i) => <span key={`s${i}`} aria-hidden="true" data-line-shade={x.kind ?? 'work'} style={{ position: 'absolute', left: 0, right: 0, top: `${x.from * 100}%`, height: `${Math.max(0, x.to - x.from) * 100}%`, background: x.kind === 'sleep' ? HATCH : HATCH_WORK, borderRadius: 4, pointerEvents: 'none' }} />)}
    <span aria-hidden="true" style={{ position: 'relative', flex: `0 0 ${GUTTER}px` }}>
      <Rail kind={part.spell} />
      {part.starter.map((s, i) => <span key={i} data-line-starter={s.kind} style={{ position: 'absolute', top: `${s.from * 100}%`, bottom: `${(1 - s.to) * 100}%`,
        left: s.kind === 'ready' ? LANE_X - 1 : LANE_X + 1, width: s.kind === 'ready' ? 6 : 2, borderRadius: 3,
        background: s.kind === 'ready' ? 'rgba(107,122,90,0.45)' : 'var(--sage)' }} />)}
      {/* Round 52 (P2, Edinburgh): no unexplained marks on the rail: the folds' short ticks and the "//" of a shortened
          spell are gone (the folds are a row, and a long spell says its length in words). */}
    </span>
    {text && <span style={{ position: 'relative', alignSelf: part.broken ? 'flex-start' : 'center', padding: part.broken ? '8px 0 16px 4px' : '6px 0 6px 4px', display: 'flex', flexDirection: 'column', gap: part.spellLabel && part.busyLabel ? 10 : 2 }}>
      {part.spellLabel && <span data-line-spell-label style={{ fontSize: 15, fontWeight: 600, color: 'var(--char)', fontVariantNumeric: 'tabular-nums' }}>{part.spellLabel}</span>}
      {/* Round 44: one dark line, as readable as the spells ("Asleep until 7:00am · nothing to do until 3:30pm"). */}
      {part.busyLabel && <span data-line-busy-label style={{ fontSize: 15, fontWeight: 500, color: 'var(--char)' }}>{part.busyLabel}{part.busyNote && <span data-line-busy-note> · {part.busyNote}</span>}</span>}
    </span>}
  </div>;
}

/** Your plan as the line. `renderRow` draws the row's own content (time, label, notes, the time button); `after`
 *  adds list items under a row (an editor, a note); `before` adds an item before it (round 7's strip, if any). */
export function BakeLineList({ model, fr, renderRow, after, before, done }: {
  model: BakeLineModel; fr: boolean;
  renderRow: (row: LineRow) => React.ReactNode;
  after?: (row: LineRow) => React.ReactNode; before?: (row: LineRow) => React.ReactNode;
  done?: ReadonlySet<string>;
}) {
  const days: { day: string; rows: { row: LineRow; i: number }[] }[] = [];
  model.rows.forEach((row, i) => { const last = days[days.length - 1]; if (last && last.day === row.day) last.rows.push({ row, i }); else days.push({ day: row.day, rows: [{ row, i }] }); });
  const kindBefore = (i: number): LineSpellKind | null => {
    const gap = i > 0 ? model.gaps[i - 1] : null;
    return gap?.parts.length ? gap.parts[gap.parts.length - 1].spell : null;
  };
  return <div data-bake-line>
    {days.map(d => <div key={d.day}>
      <div style={{ display: 'flex', alignItems: 'stretch' }}>
        <span aria-hidden="true" style={{ position: 'relative', flex: `0 0 ${GUTTER}px` }}><Rail kind={kindBefore(d.rows[0].i)} /></span>
        <p style={{ margin: 0, padding: '10px 0 4px', fontSize: 14, fontWeight: 700, color: 'var(--char)', flex: 1, borderBottom: '1px solid var(--border)' }}>{d.day}</p>
      </div>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>{d.rows.map(({ row, i }) => {
        const gap = model.gaps[i] ?? (row.bake ? model.tail : null);
        return <React.Fragment key={row.key}>
          {before?.(row)}
          <li data-line-row={row.key} data-plan-bake={row.bake || undefined} data-plan-start={row.own || undefined} style={{ listStyle: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'stretch', background: row.inBusy ? HATCH : undefined }}>
              <span aria-hidden="true" style={{ position: 'relative', flex: `0 0 ${GUTTER}px`, minHeight: 30 }}>
                <Rail kind={kindBefore(i)} top={0} bottom="calc(100% - 15px)" />
                <Rail kind={row.spell} top={15} bottom={0} />
                {row.starterLane && <span data-line-starter={row.starterLane} style={{ position: 'absolute', top: i > 0 && model.rows[i - 1].starterLane ? 0 : 15, bottom: 0, left: row.starterLane === 'ready' ? LANE_X - 1 : LANE_X + 1, width: row.starterLane === 'ready' ? 6 : 2, borderRadius: 3, background: row.starterLane === 'ready' ? 'rgba(107,122,90,0.45)' : 'var(--sage)' }} />}
                <Dot row={row} done={!!done && row.keys.some(k => done.has(k))} />
              </span>
              <div style={{ flex: 1, minWidth: 0, padding: '5px 0' }}>
                {renderRow(row)}
                {row.starterReady && <p data-line-ready data-band-from={model.starterBand?.from} data-band-to={model.starterBand?.to} data-mix-ms={+row.at} style={{ margin: '2px 0 0', fontSize: 14, color: 'var(--sage-text)', fontWeight: 600 }}>{row.starterReady}</p>}
              </div>
            </div>
          </li>
          {after?.(row)}
          {gap && gap.parts.length > 0 && <li aria-hidden={gap.parts.some(p => p.spellLabel || p.busyLabel) ? undefined : true} data-line-gap style={{ listStyle: 'none' }}>{gap.parts.map((p, k) => <Part key={k} part={p} fr={fr} />)}</li>}
        </React.Fragment>;
      })}</ol>
    </div>)}
  </div>;
}

/** Round 55: the text size on screen against the strip's 12 px (1.4 at text 140 %), read from the element itself. */
function fontScale(el: HTMLElement | null): number {
  if (!el || typeof getComputedStyle === 'undefined') return 1;
  return Math.max(1, (parseFloat(getComputedStyle(el).fontSize) || 16) / 16);
}
function useWidth(initial: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(entries => { const w = Math.round(entries[0]?.contentRect.width ?? 0); if (w > 0) setWidth(w); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

const SEG: Record<LineSpellKind, { fill: string; stroke?: string; dash?: string }> = {
  room: { fill: 'var(--bread-l)', stroke: 'var(--bread)' }, fridge: { fill: 'var(--cream)', stroke: 'var(--smoke)' },
  out: { fill: 'var(--bread-l)', stroke: 'var(--gold)', dash: '3 2' }, oven: { fill: 'var(--terra)' },
};

function LineSvg({ line, height, ring, done, selected }: { line: ReturnType<typeof horizontalLine>; height: number; ring: boolean; done?: ReadonlySet<string>; selected?: string | null }) {
  const pad = ring ? 9 : 5, W = line.width, mid = height / 2;
  const x = (v: number) => pad + v * (W - 2 * pad) / W;
  return <svg width={W} height={height} viewBox={`0 0 ${W} ${height}`} aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
    <defs><pattern id="bh-line-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="6" fill="var(--border)" /></pattern>
      <pattern id="bh-line-hatch-work" width="5" height="6" patternUnits="userSpaceOnUse"><rect width="1" height="6" fill="var(--smoke)" opacity="0.45" /></pattern></defs>
    {line.busy.map((b, i) => <rect key={`b${i}`} data-line-busy-span={b.kind} x={x(b.x0)} y={0} width={Math.max(1, x(b.x1) - x(b.x0))} height={height} fill={b.kind === 'sleep' ? 'url(#bh-line-hatch)' : 'url(#bh-line-hatch-work)'} />)}
    {line.band && <rect data-line-band x={x(line.band.x0)} y={height - 3} width={Math.max(2, x(line.band.x1) - x(line.band.x0))} height={3} rx={1.5} fill="var(--sage)" opacity={0.6} />}
    {/* A plan known only by its steps (home's saved snapshot): one neutral line under them. */}
    {!line.segments.length && line.dots.length > 1 && <line data-line-base x1={x(line.dots[0].x)} x2={x(line.dots[line.dots.length - 1].x)} y1={mid} y2={mid} stroke="var(--smoke)" strokeWidth={2} strokeLinecap="round" />}
    {line.segments.map((s, i) => { const st = SEG[s.kind]; return <rect key={`s${i}`} data-line-seg={s.kind} x={x(s.x0)} y={mid - 4} width={Math.max(1, x(s.x1) - x(s.x0))} height={8} rx={s.kind === 'oven' ? 4 : 2}
      fill={st.fill} stroke={st.stroke} strokeWidth={st.stroke ? 1 : 0} strokeDasharray={st.dash} />; })}
    {line.folds.map((f, i) => <line key={`f${i}`} x1={x(f)} x2={x(f)} y1={mid - 5} y2={mid + 5} stroke="var(--char)" strokeWidth={1.5} />)}
    {line.breaks.map((b, i) => <g key={`k${i}`} stroke="var(--smoke)" strokeWidth={1.5}><line x1={x(b) - 3} x2={x(b) + 1} y1={mid + 6} y2={mid - 6} /><line x1={x(b) + 1} x2={x(b) + 5} y1={mid + 6} y2={mid - 6} /></g>)}
    {line.dots.map(d => { const isDone = !!done?.has(d.key); const r = ring ? 6 : d.dot === 'quick' ? 2.5 : 3.5;
      return <g key={d.key} data-line-dot={d.key} data-line-busy={d.busy || undefined}>
        {d.busy && <circle cx={x(d.x)} cy={mid} r={r + 3} fill="none" stroke="var(--gold)" strokeWidth={2} />}
        <circle cx={x(d.x)} cy={mid} r={r} fill={isDone ? 'var(--sage)' : ring ? 'var(--warm)' : d.dot === 'preheat' ? 'var(--warm)' : d.dot === 'starter' ? 'var(--sage)' : 'var(--char)'}
          stroke={selected === d.key ? 'var(--terra)' : 'var(--char)'} strokeWidth={ring ? (selected === d.key ? 2.5 : 1.5) : d.dot === 'preheat' ? 1.5 : 0} />
        {ring && !isDone && d.dot !== 'preheat' && <circle cx={x(d.x)} cy={mid} r={2.5} fill="var(--char)" />}
        {isDone && <path d={`M${x(d.x) - 2.5} ${mid} l1.8 1.8 l3.2 -3.6`} fill="none" stroke="#fff" strokeWidth={1.5} />}
      </g>; })}
    {line.now !== null && <g data-line-now><line x1={x(line.now)} x2={x(line.now)} y1={-2} y2={height + 2} stroke="var(--char)" strokeWidth={2} /></g>}
  </svg>;
}

/** A 24 px line. `scale` puts several lines on one time scale (the clash sheet's options). */
export function BakeLineMini({ model, scale, compress = false, now, label, blocks, done, merge = false }: {
  /** Ticked steps (a check on their dot). */
  done?: ReadonlySet<string>;
  /** Merge markers closer than 12 px (home rows). */
  merge?: boolean;
  model: BakeLineModel; scale?: { from: number; to: number }; compress?: boolean; now?: number; label?: string;
  /** Busy times drawn across the whole (shared) scale. */
  blocks?: readonly { from: Date; to: Date; label?: string }[];
}) {
  const [ref, width] = useWidth(240);
  const raw = horizontalLine(model, { width, from: scale?.from, to: scale?.to, compress, now, blocks });
  const line = merge ? { ...raw, dots: clusterDots(raw.dots, v => v, 12).map(c => ({ ...c.first, x: c.x, busy: c.busy })) } : raw;
  return <div ref={ref} data-bake-line-mini aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label} style={{ width: '100%', height: 24 }}>
    <LineSvg line={line} height={24} ring={false} done={done} />
  </div>;
}

/** The bake-day bar's line: Now, compressed spells, and dots with a visible ring that open their step. The label of
 *  the tapped dot shows under the line (one at a time, so labels never overlap). The rows and Go to stay the
 *  accessible way; the line is aria-hidden. */
/** Markers closer than their 44 px target are one marker with a count (round 44: the first three crowded into
 *  overlapping circles at 320 px). Exported for tests. */
export function clusterDots<D extends { key: string; x: number; busy: boolean; at: number }>(dots: D[], px: (x: number) => number, gap = 44) {
  const out: { keys: string[]; first: D; x: number; busy: boolean; at: number }[] = [];
  for (const d of [...dots].sort((a, b) => a.x - b.x)) {
    const last = out[out.length - 1];
    if (last && px(d.x) - px(last.x) < gap) { last.keys.push(d.key); last.busy = last.busy || d.busy; }
    else out.push({ keys: [d.key], first: d, x: d.x, busy: d.busy, at: d.at });
  }
  return out;
}

/** The bake-day bar's line: Now, compressed spells, markers (merged under 44 px, with a count) and one caption,
 *  "Next: Take the dough out of the fridge · 3:30pm", that opens that step. A tap anywhere on the line opens the step
 *  of the nearest marker (round 44: taps between the 44 px targets did nothing). The rows and Go to stay the
 *  accessible way; the drawing is aria-hidden, the caption is a real button. */
export function BakeLineBar({ model, now, done, onStep, locale, current, caption, countdown }: {
  /** Round 44: the countdown to the next step ("5 h 30"), a small label at the Now mark, above the line (the dot
   *  labels are the caption below it). */
  countdown?: string | null;
  model: BakeLineModel; now: number; done?: ReadonlySet<string>; onStep?: (key: string) => void; locale: string; current?: string | null;
  /** The bar's next step in words; tapping it opens that step. */
  caption?: { text: string; key: string | null } | null;
}) {
  const [ref, width] = useWidth(300);
  const [picked, setPicked] = useState<string | null>(null);
  const line = horizontalLine(model, { width, compress: true, now });
  const pad = 9, x = (v: number) => pad + v * (width - 2 * pad) / width;
  const clusters = clusterDots(line.dots, x);
  // The drawing shows one marker per cluster (its first step), the count inside when it holds several.
  const shown = { ...line, dots: clusters.map(c => ({ ...c.first, x: c.x, busy: c.busy })) };
  const count = new Map(clusters.filter(c => c.keys.length > 1).map(c => [c.first.key, c.keys.length]));
  const allDone = (c: typeof clusters[number]) => !!done && c.keys.every(k => done.has(k));
  const doneShown = new Set(clusters.filter(allDone).map(c => c.first.key));
  const cluster = clusters.find(c => c.keys.includes(picked ?? current ?? '')) ?? null;
  // A cluster opens its first step not done yet (else its first).
  const target = (c: typeof clusters[number]) => c.keys.find(k => !done?.has(k)) ?? c.keys[0];
  const tapAt = (clientX: number, box: DOMRect) => {
    if (!clusters.length) return;
    const px = clientX - box.left;
    const c = clusters.reduce((best, k) => Math.abs(x(k.x) - px) < Math.abs(x(best.x) - px) ? k : best, clusters[0]);
    const key = target(c);
    setPicked(key); onStep?.(key);
  };
  const pickedRow = picked ? line.dots.find(d => d.key === picked) : null;
  const text = pickedRow && picked !== caption?.key ? `${pickedRow.label} · ${formatClock(new Date(pickedRow.at), locale)}` : caption?.text ?? '';
  const textKey = pickedRow && picked !== caption?.key ? picked : caption?.key ?? null;
  const nowPx = line.now !== null ? x(line.now) : null;
  const cdW = countdown ? countdown.length * 6.6 + 4 : 0;
  return <div ref={ref} data-bake-line-bar style={{ position: 'relative', width: '100%', paddingTop: countdown && nowPx !== null ? 18 : 6 }}>
    {countdown && nowPx !== null && <span aria-hidden="true" data-line-countdown style={{ position: 'absolute', top: 0, left: Math.min(Math.max(0, nowPx - cdW / 2), Math.max(0, width - cdW)),
      fontSize: 12, lineHeight: '14px', color: 'var(--ash)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{countdown}</span>}
    <div aria-hidden="true" data-line-hit style={{ position: 'relative', height: 28, cursor: 'pointer', touchAction: 'manipulation' }}
      onClick={e => tapAt(e.clientX, e.currentTarget.getBoundingClientRect())}>
      <LineSvgCounted line={shown} done={doneShown} selected={cluster?.first.key ?? null} count={count} />
      {clusters.map(c => <span key={c.first.key} data-line-dot-button={c.first.key} data-line-dot-keys={c.keys.join(' ')}
        style={{ position: 'absolute', left: x(c.x) - 22, top: -8, width: 44, height: 44 }} />)}
    </div>
    {text && <button type="button" data-line-caption onClick={() => { if (textKey) { setPicked(textKey); onStep?.(textKey); } }}
      style={{ display: 'block', width: '100%', minHeight: 32, margin: '2px 0 0', padding: '4px 0', border: 0, background: 'transparent', font: 'inherit',
        fontSize: 14, color: 'var(--ash)', textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: textKey ? 'pointer' : 'default' }}>{text}</button>}
  </div>;
}

function LineSvgCounted({ line, done, selected, count }: { line: ReturnType<typeof horizontalLine>; done: ReadonlySet<string>; selected: string | null; count: Map<string, number> }) {
  const height = 28, pad = 9, W = line.width, mid = height / 2;
  const x = (v: number) => pad + v * (W - 2 * pad) / W;
  return <div style={{ position: 'relative' }}>
    <LineSvg line={{ ...line, dots: line.dots.filter(d => !count.has(d.key)) }} height={height} ring done={done} selected={selected} />
    <svg width={W} height={height} viewBox={`0 0 ${W} ${height}`} aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }}>
      {line.dots.filter(d => count.has(d.key)).map(d => <g key={d.key} data-line-dot={d.key} data-line-count={count.get(d.key)} data-line-busy={d.busy || undefined}>
        {d.busy && <circle cx={x(d.x)} cy={mid} r={12} fill="none" stroke="var(--gold)" strokeWidth={2} />}
        <circle cx={x(d.x)} cy={mid} r={9} fill={done.has(d.key) ? 'var(--sage)' : 'var(--char)'} stroke={selected === d.key ? 'var(--terra)' : 'var(--warm)'} strokeWidth={selected === d.key ? 2.5 : 1.5} />
        <text x={x(d.x)} y={mid + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#fff">{count.get(d.key)}</text>
      </g>)}
    </svg>
  </div>;
}

// ── Round 46 (C): the bake-day bar's strip ───────────────────────────────────────────────────────────────
// The dough's places in words ("Poolish 11 h 45 · Fridge 10 h 15 · Out 2 h 15 · Oven"), a Now tick and the time
// left to the next step ("2 h 15 left"). No step dots and no counts: steps live in Preparation. Aria-hidden: the
// bar's sentence carries it for screen readers.
export interface StripSegment { key: string; kind: LineSpellKind; place: string; from: number; to: number; label: string }

const STRIP_WORD: Record<LineSpellKind, [string, string]> = { room: ['Ambiante', 'Room'], fridge: ['Frigo', 'Fridge'], out: ['Hors frigo', 'Out'], oven: ['Four', 'Oven'] };

/** The strip's segments: the preferment as one ("Poolish 11 h 45"), then each place of the dough; the oven last. */
export function stripSegments(model: BakeLineModel, locale: string): StripSegment[] {
  const fr = locale.startsWith('fr');
  const segs: StripSegment[] = [];
  const pref = model.spells.filter(s => s.preferment);
  if (pref.length) {
    const from = Math.min(...pref.map(s => s.from)), to = Math.max(...pref.map(s => s.to));
    const name = (pref.find(s => s.label)?.label ?? '').split(' · ')[0] || (fr ? 'Préferment' : 'Preferment');
    segs.push({ key: 'pref', kind: 'room', place: 'pref', from, to, label: `${name} ${durationWords(to - from, locale)}` });
  }
  // Round 55 (Montréal: an unnamed "2 h 30"): the first room spell after the mix is the bulk, « Pointage ».
  const word = (kind: LineSpellKind, first: boolean) => kind === 'room' && first ? (fr ? 'Pointage' : 'Bulk') : STRIP_WORD[kind][fr ? 0 : 1];
  model.spells.filter(s => !s.preferment).forEach((s, i) => {
    const last = segs[segs.length - 1];
    const firstRoom = s.kind === 'room' && !segs.some(x => x.place !== 'pref');
    if (last && last.place === s.kind && last.to === s.from) { last.to = s.to; last.label = `${last.label.replace(/\s\d.*$/, '')} ${durationWords(last.to - last.from, locale)}`; return; }
    segs.push({ key: `s${i}`, kind: s.kind, place: s.kind, from: s.from, to: s.to, label: s.kind === 'oven' ? '' : `${word(s.kind, firstRoom)} ${durationWords(s.to - s.from, locale)}` });
  });
  // The oven closes the strip even when the bake's length is not known.
  if (!segs.some(s => s.kind === 'oven')) { const bake = model.rows.find(r => r.bake); if (bake) segs.push({ key: 'oven', kind: 'oven', place: 'oven', from: +bake.at, to: +bake.at + 60000, label: '' }); }
  // Round 61 (item 9, Dana: "Bulk 11 h 15" over a day whose row says "rest 5 h" after shaping): a room spell that holds
  // the shaping is two segments, the bulk before it and the shaped dough after it (« Pointage », « Apprêt »).
  const shapeRow = model.rows.find(r => r.keys.some(k => /^divide/.test(k)));
  const shapeAt = shapeRow ? +shapeRow.at : NaN;
  const i = Number.isFinite(shapeAt) ? segs.findIndex(s => s.kind === 'room' && s.place !== 'pref' && shapeAt - s.from >= 15 * 60000 && s.to - shapeAt >= 15 * 60000) : -1;
  if (i >= 0) {
    const s = segs[i];
    // Round 65 (P4): the words give the rows' lengths, from the end of mixing and from the end of shaping.
    const bulkFrom = model.mixEnd && model.mixEnd > s.from && model.mixEnd < shapeAt ? model.mixEnd : s.from;
    const shapedFrom = model.shapeEnd && model.shapeEnd > shapeAt && model.shapeEnd < s.to ? model.shapeEnd : shapeAt;
    const bulk = { ...s, to: shapeAt, label: `${s.label.replace(/\s\d.*$/, '')} ${durationWords(shapeAt - bulkFrom, locale)}` };
    const shaped: StripSegment = { key: `${s.key}-shaped`, kind: 'room', place: 'shaped', from: shapeAt, to: s.to, label: `${fr ? 'Apprêt' : 'Shaped'} ${durationWords(s.to - shapedFrom, locale)}` };
    segs.splice(i, 1, bulk, shaped);
  }
  // The oven has its word too ("Oven" / « Four »), the first to give way when the strip is narrow.
  for (const s of segs) if (s.kind === 'oven' && !s.label) s.label = fr ? 'Four' : 'Oven';
  return segs.filter(s => s.to > s.from);
}
function durationWords(ms: number, locale: string): string {
  // Round 108 ("Bulk 1 h 46", « Pointage 1 h 54 » after a start recorded off the quarter, beside quarter-hour times
  // everywhere else): a spell of a quarter hour or more reads on the quarter.
  if (ms >= 15 * 60000) ms = Math.round(ms / 900000) * 900000;
  const h = Math.floor(ms / 3600000), m = Math.round((ms % 3600000) / 60000);
  const nb = ' ';
  if (!h) return `${m}${nb}min`;
  return m ? `${h}${nb}h${nb}${String(m).padStart(2, '0')}` : `${h}${nb}h`;
}
/** Round 46 (C): hide the strip when the dough goes to fewer than two places besides the oven and the bake is 12 h or less. */
export function stripShown(model: BakeLineModel): boolean {
  // Round 55 (Bangkok: the same-day loaf had no strip): every plan with a place for the dough shows it.
  return stripSegments(model, 'en').some(s => s.kind !== 'oven');
}

/** Widths: every labelled segment gets room for its words, the rest of the width goes by the square root of its length. */
/** Round 61 (item 9): `keep` is the segment the Now tick is in: it keeps its words longest (Julien saw "Out" vanish while the
 *  dough was out of the fridge). */
export function stripLayout(segs: StripSegment[], width: number, labelPx: (label: string) => number, keep = -1): { x0: number; x1: number; showLabel: boolean; short?: string }[] {
  const ovenW = 14;
  // Round 48 (7): every segment keeps a word: its label, else its length alone ("2 h 45"), else nothing (the shortest
  // segments give way first, to their length before their label).
  // The preferment keeps its name ("Poolish"), the dough's places their length.
  // Round 55 (Montréal, Sydney): a segment too narrow for its words keeps its place word ("Bulk", "Out"), never a bare
  // length ("2 h" read as a time to wait, "oom" was a clipped "Room").
  const dur = segs.map(s => s.place === 'pref' ? s.label.split(' ')[0] : s.label.replace(/\s\d.*$/, ''));
  // Round 52 (P2, testers in Edinburgh, Nantes, Singapore): every segment says its place where it can ("Room 2 h 45",
  // "Fridge 7 h 30"; a bare "2 h 45" or an unnamed fridge spell was unclear), and proportion is kept as order: a longer
  // spell is never narrower than a shorter one (Nantes read "3 h" wider than "5 h"). Each segment starts with its full
  // label; while the words do not fit, the shortest spell gives way first (to its length, then to nothing), fridge spells
  // last; the room left is shared in proportion to time, which keeps the order.
  {
    const len = segs.map(s => s.kind === 'oven' ? 0 : Math.max(0, s.to - s.from));
    const level: number[] = segs.map(s => !s.label ? 0 : 2);
    const need = (i: number) => segs[i].kind === 'oven' ? (level[i] === 2 ? Math.max(ovenW, labelPx(segs[i].label) + 10) : ovenW) : level[i] === 2 ? labelPx(segs[i].label) + 12 : level[i] === 1 ? labelPx(dur[i]) + 10 : 8;
    const ordered = (w: number[]) => {
      const out = w.slice();
      const idx = segs.map((_, i) => i).filter(i => segs[i].kind !== 'oven').sort((p, q) => len[p] - len[q]);
      let max = 0;
      for (const i of idx) { out[i] = Math.max(out[i], max); max = out[i]; }
      return out;
    };
    for (let guard = 0; guard < segs.length * 2 + 1; guard++) {
      const w = ordered(segs.map((_, i) => need(i)));
      const total = w.reduce((x, y) => x + y, 0);
      if (total <= width) {
        const spare = width - total, sumLen = len.reduce((x, y) => x + y, 0) || 1;
        const fin = w.map((v, i) => segs[i].kind === 'oven' ? v : v + spare * len[i] / sumLen);
        let x = 0;
        return segs.map((s, i) => { const r = { x0: x, x1: x + fin[i], showLabel: level[i] === 2, ...(level[i] === 1 ? { short: dur[i] } : {}) }; x += fin[i]; return r; });
      }
      const rank = (i: number) => segs[i].kind === 'oven' ? 0 : i === keep ? 3 : segs[i].kind === 'fridge' ? 2 : 1;
      const pick = segs.map((_, i) => i).filter(i => level[i] > 0)
        .sort((p, q) => rank(p) - rank(q) || level[q] - level[p] || len[p] - len[q])[0];
      if (pick === undefined) break;
      level[pick] = segs[pick].kind === 'oven' ? 0 : level[pick] - 1;
    }
  }
  const mode = segs.map(s => s.kind === 'oven' || !s.label ? 'none' : 'label') as ('label' | 'short' | 'none')[]; // the oven's word only in the first pass
  const need = (i: number) => segs[i].kind === 'oven' ? ovenW : mode[i] === 'label' ? labelPx(segs[i].label) + 12 : mode[i] === 'short' ? labelPx(dur[i]) + 10 : 6;
  const total = () => segs.reduce((a, _, i) => a + need(i), 0);
  const order = segs.map((s, i) => i).filter(i => segs[i].label).sort((a, b) => (segs[a].to - segs[a].from) - (segs[b].to - segs[b].from));
  for (const i of order) { if (total() <= width) break; mode[i] = 'short'; }
  for (const i of order) { if (total() <= width) break; mode[i] = 'none'; }
  const base = segs.map((_, i) => need(i));
  const spare = Math.max(0, width - base.reduce((a, b) => a + b, 0));
  const weight = segs.map(s => s.kind === 'oven' ? 0 : Math.sqrt(Math.max(0, s.to - s.from) / 3600000));
  const wsum = weight.reduce((a, b) => a + b, 0) || 1;
  let x = 0;
  return segs.map((s, i) => { const w = base[i] + spare * weight[i] / wsum;
    const r = { x0: x, x1: x + w, showLabel: mode[i] === 'label', ...(mode[i] === 'short' ? { short: dur[i] } : {}) }; x += w; return r; });
}

/** Round 113 (p3, p7): the segment the dough is in keeps its word only while that costs no other: a 15-minute shaping kept
 *  "Shaped 15 min", every longer spell had to be at least as wide, and the whole strip went blank. */
export function stripLayoutFor(segs: StripSegment[], width: number, labelPx: (label: string) => number, current: number) {
  const words = (layout: ReturnType<typeof stripLayout>) => layout.filter(l => l.showLabel || l.short).length;
  const kept = stripLayout(segs, width, labelPx, current), plain = stripLayout(segs, width, labelPx);
  return words(kept) >= words(plain) ? kept : plain;
}

export function BakeLineStrip({ model, now, left, until, due, mixed, mixedAt, locale }: { model: BakeLineModel; now: number; left?: string | null; until?: string | null; due?: boolean; mixed?: boolean; /** Round 61 (item 8): a mix recorded with its time: when it finished. */ mixedAt?: number | null; locale: string }) {
  const [ref, width] = useWidth(300);
  const fr = locale.startsWith('fr');
  const segs = stripSegments(model, locale);
  if (!segs.length) return null;
  // Round 55 (Sydney, text at 140 %): words are measured at the text size on screen, so a label that does not fit drops
  // instead of being clipped, and the countdown keeps its own line.
  const scale = fontScale(ref.current);
  const layout = stripLayoutFor(segs, width, label => label.length * 6.5 * scale, segs.findIndex(s => s.kind !== 'oven' && s.from <= now && now < s.to));
  const at = (t: number) => {
    const i = segs.findIndex(s => s.from <= t && t < s.to);
    if (i < 0) return t < segs[0].from ? 0 : width;
    const s = segs[i], L = layout[i];
    return L.x0 + (L.x1 - L.x0) * (t - s.from) / (s.to - s.from);
  };
  // Round 52 (P2, Singapore): before the dough's first place (the starter's run-up, the strip starts at the mix) the Now
  // tick stands just outside the strip's left end, never on its first segment.
  const before = now < segs[0].from && now >= model.from;
  const nowX = before ? 0 : now >= model.from && now <= model.to ? at(now) : null;
  // Round 48 (7): "Now · 5 h 15 until shaping" above the bar, clear of the segments' words: what the countdown counts to.
  // Round 50 (9): "Now" is said once on screen (the bar and Preparation say it): the tick's label is the countdown alone.
  // Round 113 (p3, p5): the step, then its time, as in French: "Shape the balls in 45 min" ("45 min until shape the balls").
  // Round 52 (1): a step due now reads "fold 1 now" / « Rabat 1 maintenant » (never "0 min until fold 1").
  const leftText = nowX !== null && due && until ? (fr ? `${until.charAt(0).toUpperCase()}${until.slice(1)} maintenant` : `${until} now`)
    : nowX !== null && left ? (until ? `${until.charAt(0).toUpperCase()}${until.slice(1)} ${fr ? 'dans' : 'in'} ${left}` : (fr ? `encore ${left}` : `${left} left`)) : null;
  const lw = leftText ? leftText.length * 6.6 * scale : 0;
  const day = (ms: number) => new Date(ms).toLocaleDateString(fr ? 'fr-FR' : enDateTag(), { weekday: 'short' });
  // Round 48 (7): the left end is the dough's own start ("Mixed Sat 7:00am", or the preferment's), never a starter feed
  // days before it.
  const first = segs[0];
  // Round 52 (P2): "Mix Fri 6:00pm" / « Pétrissage ven. 18h00 » until the mix is recorded ("Mixed" read as a fact before it).
  const startWord = first.place === 'pref' ? first.label.split(' ')[0] : mixed ? (fr ? 'Pétrie' : 'Mixed') : (fr ? 'Pétrissage' : 'Mix');
  const startAt = first.place !== 'pref' && mixed && mixedAt ? mixedAt : first.from;
  const start = `${startWord} ${day(startAt)} ${formatClock(new Date(startAt), locale)}`;
  const bakeRow = model.rows.find(r => r.bake);
  const bakeAt = bakeRow ? +bakeRow.at : model.to;
  const end = `${fr ? 'Cuisson' : 'Bake'} ${day(bakeAt)} ${formatClock(new Date(bakeAt), locale)}`;
  return <div ref={ref} data-bake-strip aria-hidden="true" style={{ position: 'relative', width: '100%', paddingTop: leftText && nowX !== null ? Math.ceil(18 * scale) : 6 }}>
    {leftText && nowX !== null && <span data-strip-left style={{ position: 'absolute', top: 0, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', left: Math.min(Math.max(0, nowX - lw / 2), Math.max(0, width - lw)), fontSize: 12, lineHeight: '14px', color: 'var(--ash)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{leftText}</span>}
    <div style={{ position: 'relative', height: Math.max(26, Math.ceil(18 * scale) + 8), display: 'flex', borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)', boxSizing: 'border-box' }}>
      {segs.map((s, i) => { const L = layout[i]; const st = SEG[s.kind];
        // Round 50 (9): the Now tick never covers a word: the word moves to the side of the segment away from the tick,
        // else its short form, else none.
        const word = L.showLabel ? s.label : L.short ?? '';
        let shown = word, justify: 'center' | 'flex-start' | 'flex-end' = 'center';
        if (word && nowX !== null && nowX > L.x0 && nowX < L.x1) {
          const lw = word.length * 6.5 * scale, c = (L.x0 + L.x1) / 2;
          if (Math.abs(nowX - c) < lw / 2 + 4) {
            const leftRoom = nowX - L.x0 - 6, rightRoom = L.x1 - nowX - 6;
            const fit = (t: string) => t.length * 6.5 * scale;
            const alt = L.short ?? (s.place === 'pref' ? s.label.split(' ')[0] : s.label.replace(/\s\d.*$/, ''));
            if (leftRoom >= lw) justify = 'flex-start'; else if (rightRoom >= lw) justify = 'flex-end';
            else if (alt && leftRoom >= fit(alt)) { shown = alt; justify = 'flex-start'; } else if (alt && rightRoom >= fit(alt)) { shown = alt; justify = 'flex-end'; }
            else shown = '';
          }
        }
        return <span key={s.key} data-strip-seg={s.place} style={{ flex: `0 0 ${Math.max(0, L.x1 - L.x0)}px`, background: s.kind === 'oven' ? 'var(--terra)' : s.place === 'pref' ? 'var(--border)' : st.fill,
          backgroundImage: s.kind === 'out' ? 'repeating-linear-gradient(90deg, transparent 0 6px, rgba(156,130,72,0.35) 6px 7px)' : undefined,
          display: 'flex', alignItems: 'center', justifyContent: justify, padding: justify === 'center' ? undefined : '0 4px', overflow: 'hidden', whiteSpace: 'nowrap', fontSize: 12, fontWeight: 600, color: s.kind === 'oven' ? '#fff' : 'var(--char)' /* round 108: "Oven" read dark on the brown segment */, fontVariantNumeric: 'tabular-nums',
          borderLeft: i > 0 ? '1px solid var(--warm)' : undefined }}>{shown}</span>; })}
    </div>
    {nowX !== null && <span data-strip-now data-strip-now-before={before || undefined} style={{ position: 'absolute', left: before ? -5 : nowX - 1, top: leftText ? Math.ceil(15 * scale) : 3, width: 2, height: 32, background: 'var(--char)', borderRadius: 1 }} />}
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 4, fontSize: 12, color: 'var(--ash)', whiteSpace: 'nowrap' }}>
      <span data-strip-start>{start}</span><span data-strip-end>{end}</span>
    </div>
  </div>;
}
