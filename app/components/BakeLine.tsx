'use client';
// The Bake Line (round 43): one drawing of the bake at three zooms, from one model (`buildBakeLine` in
// app/utils/bakeLine.ts, the arrays the rows and the calendar read).
//  - BakeLineList: Your plan. The rows stay the real list; a 12 px rail beside them (aria-hidden) says where the
//    dough is (room bread-l, fridge cream with a smoke edge, out of the fridge bread-l with a dashed gold edge,
//    oven terra), long spells compressed with a break mark and their length in words, busy times hatched and named,
//    the starter's ready band on a thin second lane. A visually hidden sentence leads.
//  - BakeLineMini: a 24 px horizontal line (the clash sheet's options, on one shared scale; home rows).
//  - BakeLineBar: the bake-day bar's line, with Now and tappable dots that open their step.
// Owner guardrails: no curve, no axis, no dragging, durations in words, no step count on a busy band, no red.
import React, { useEffect, useRef, useState } from 'react';
import { horizontalLine, type BakeLineModel, type LineRow, type LinePart, type LineSpellKind } from '../utils/bakeLine';
import { formatClock } from '../utils/units';

const RAIL_X = 10, RAIL_W = 12, LANE_X = 1, GUTTER = 30;
const HATCH = 'repeating-linear-gradient(135deg, rgba(224,216,204,0.9) 0 2px, transparent 2px 8px)';

function railStyle(kind: LineSpellKind | null): React.CSSProperties {
  switch (kind) {
    case 'room': return { background: 'var(--bread-l)', borderLeft: '1px solid var(--bread)', borderRight: '1px solid var(--bread)' };
    case 'fridge': return { background: 'var(--cream)', borderLeft: '1px solid var(--smoke)', borderRight: '1px solid var(--smoke)' };
    case 'out': return { background: 'var(--bread-l)', borderLeft: '1px dashed var(--gold)', borderRight: '1px dashed var(--gold)' };
    case 'oven': return { background: 'var(--terra)' };
    default: return {};
  }
}
const Rail = ({ kind, top = 0, bottom = 0 }: { kind: LineSpellKind | null; top?: number | string; bottom?: number | string }) =>
  kind ? <span data-line-rail={kind} style={{ position: 'absolute', left: RAIL_X, width: RAIL_W, top, bottom, boxSizing: 'border-box', ...railStyle(kind) }} /> : null;

/** The dot of a row: a step, a quick tick, the preheat's ring, the bake; a gold ring when its step is in busy time;
 *  a check once ticked (ticks never move Now). Starter steps sit on the starter lane. */
function Dot({ row, done }: { row: LineRow; done: boolean }) {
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

function Part({ part, fr }: { part: LinePart; fr: boolean }) {
  void fr;
  const text = part.spellLabel || part.busyLabel;
  return <div data-line-part={part.spell ?? ''} data-line-busy-part={part.busy ? '' : undefined}
    style={{ position: 'relative', display: 'flex', minHeight: part.height, background: part.busy ? HATCH : undefined, borderRadius: part.busy ? 6 : undefined }}>
    <span style={{ position: 'relative', flex: `0 0 ${GUTTER}px` }}>
      <Rail kind={part.spell} />
      {part.starter.map((s, i) => <span key={i} data-line-starter={s.kind} style={{ position: 'absolute', top: `${s.from * 100}%`, bottom: `${(1 - s.to) * 100}%`,
        left: s.kind === 'ready' ? LANE_X - 1 : LANE_X + 1, width: s.kind === 'ready' ? 6 : 2, borderRadius: 3,
        background: s.kind === 'ready' ? 'rgba(107,122,90,0.45)' : 'var(--sage)' }} />)}
      {part.folds.map((f, i) => <span key={`f${i}`} style={{ position: 'absolute', left: RAIL_X - 3, width: RAIL_W + 6, height: 2, top: `${f * 100}%`, background: 'var(--char)' }} />)}
      {part.broken && <span data-line-break style={{ position: 'absolute', left: RAIL_X - 5, width: RAIL_W + 10, top: text ? 'calc(100% - 9px)' : '50%', height: 6, marginTop: -3,
        borderTop: '2px solid var(--smoke)', borderBottom: '2px solid var(--smoke)', background: 'var(--warm)', transform: 'skewY(-20deg)' }} />}
    </span>
    {text && <span style={{ alignSelf: part.broken ? 'flex-start' : 'center', padding: part.broken ? '8px 0 16px 4px' : '6px 0 6px 4px', display: 'flex', flexDirection: 'column', gap: 2 }}>
      {part.spellLabel && <span data-line-spell-label style={{ fontSize: 15, fontWeight: 600, color: 'var(--char)', fontVariantNumeric: 'tabular-nums' }}>{part.spellLabel}</span>}
      {part.busyLabel && <span data-line-busy-label style={{ fontSize: 14, color: 'var(--ash)' }}>{part.busyLabel}</span>}
      {part.busyNote && <span data-line-busy-note style={{ fontSize: 15, color: 'var(--char)' }}>{part.busyNote}</span>}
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
    <p className="bh-visually-hidden" data-line-summary>{model.summary}</p>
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
          {gap && gap.parts.length > 0 && <li aria-hidden="true" data-line-gap style={{ listStyle: 'none' }}>{gap.parts.map((p, k) => <Part key={k} part={p} fr={fr} />)}</li>}
        </React.Fragment>;
      })}</ol>
    </div>)}
  </div>;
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
    <defs><pattern id="bh-line-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="6" fill="var(--border)" /></pattern></defs>
    {line.busy.map((b, i) => <rect key={`b${i}`} data-line-busy-span x={x(b.x0)} y={0} width={Math.max(1, x(b.x1) - x(b.x0))} height={height} fill="url(#bh-line-hatch)" />)}
    {line.band && <rect data-line-band x={x(line.band.x0)} y={height - 3} width={Math.max(2, x(line.band.x1) - x(line.band.x0))} height={3} rx={1.5} fill="var(--sage)" opacity={0.6} />}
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
export function BakeLineMini({ model, scale, compress = false, now, label, blocks }: {
  model: BakeLineModel; scale?: { from: number; to: number }; compress?: boolean; now?: number; label?: string;
  /** Busy times drawn across the whole (shared) scale. */
  blocks?: readonly { from: Date; to: Date; label?: string }[];
}) {
  const [ref, width] = useWidth(240);
  const line = horizontalLine(model, { width, from: scale?.from, to: scale?.to, compress, now, blocks });
  return <div ref={ref} data-bake-line-mini aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label} style={{ width: '100%', height: 24 }}>
    <LineSvg line={line} height={24} ring={false} />
  </div>;
}

/** The bake-day bar's line: Now, compressed spells, and dots with a visible ring that open their step. The label of
 *  the tapped dot shows under the line (one at a time, so labels never overlap). The rows and Go to stay the
 *  accessible way; the line is aria-hidden. */
export function BakeLineBar({ model, now, done, onStep, locale, current }: {
  model: BakeLineModel; now: number; done?: ReadonlySet<string>; onStep?: (key: string) => void; locale: string; current?: string | null;
}) {
  const [ref, width] = useWidth(300);
  const [picked, setPicked] = useState<string | null>(null);
  const line = horizontalLine(model, { width, compress: true, now });
  const pad = 9, x = (v: number) => pad + v * (width - 2 * pad) / width;
  const sel = line.dots.find(d => d.key === (picked ?? current ?? '')) ?? null;
  const labelText = sel ? `${sel.label} · ${formatClock(new Date(sel.at), locale)}` : '';
  const labelW = Math.min(width, labelText.length * 7.2 + 8);
  const labelLeft = sel ? Math.min(Math.max(0, x(sel.x) - labelW / 2), Math.max(0, width - labelW)) : 0;
  return <div ref={ref} data-bake-line-bar aria-hidden="true" style={{ position: 'relative', width: '100%', paddingTop: 6 }}>
    <div style={{ position: 'relative', height: 28 }}>
      <LineSvg line={line} height={28} ring done={done} selected={sel?.key ?? null} />
      {line.dots.map(d => <button key={d.key} type="button" tabIndex={-1} data-line-dot-button={d.key}
        onClick={() => { setPicked(d.key); onStep?.(d.key); }}
        style={{ position: 'absolute', left: x(d.x) - 22, top: -8, width: 44, height: 44, padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }} />)}
    </div>
    <div style={{ position: 'relative', height: sel ? 22 : 0, marginTop: 6 }}>
      {sel && <span data-line-dot-label style={{ position: 'absolute', left: labelLeft, maxWidth: width, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 13, color: 'var(--ash)' }}>{labelText}</span>}
    </div>
  </div>;
}
