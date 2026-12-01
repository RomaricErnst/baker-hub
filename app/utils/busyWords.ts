// Busy times in words (round 31, design pass A2: "Busy times: universal"). The engine still reads the stored labels
// (' night' for sleep, 'Work · ' for weekday daytimes: E1, S1, D4, isNightBlock and the starter strip depend on them);
// only what the baker reads changes, and it never calls a time "work".

/** A clock time the short way: "11pm", "7:30am" / « 23h », « 7h30 ». */
export function shortClock(hhmm: string, fr: boolean): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (fr) return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  const hour = h % 12 || 12, ap = h < 12 ? 'am' : 'pm';
  return m ? `${hour}:${String(m).padStart(2, '0')}${ap}` : `${hour}${ap}`;
}
/** "11pm–7am" / « 23h00–7h00 » (rows) or « 23h–7h » (the folded summary). */
export function hoursRange(from: string, to: string, fr: boolean, compact = false): string {
  if (fr && !compact) {
    const full = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h}h${String(m).padStart(2, '0')}`; };
    return `${full(from)}–${full(to)}`;
  }
  return `${shortClock(from, fr)}–${shortClock(to, fr)}`;
}

/** The two preset rows' names. */
export const ASLEEP = { en: 'Asleep', fr: 'Je dors' };
export const WEEKDAY_DAYTIMES = { en: 'Weekday daytimes', fr: 'En semaine, en journée' };

/** The folded one-line summary on later bakes: "Asleep 11pm–7am · Weekday daytimes 9am–6pm" /
 *  « Sommeil 23h–7h · En semaine 9h–18h »; "Change" follows it as its own control. */
export function busySummary(o: { sleep?: { from: string; to: string } | null; work?: { from: string; to: string } | null; own?: string[]; fr: boolean }): string {
  const parts: string[] = [];
  if (o.sleep) parts.push(`${o.fr ? 'Sommeil' : 'Asleep'} ${hoursRange(o.sleep.from, o.sleep.to, o.fr, true)}`);
  if (o.work) parts.push(`${o.fr ? 'En semaine' : 'Weekday daytimes'} ${hoursRange(o.work.from, o.work.to, o.fr, true)}`);
  for (const name of o.own ?? []) if (name) parts.push(name);
  return parts.length ? parts.join(' · ') : (o.fr ? 'Aucun moment réservé' : 'No times set aside');
}

export type BusyKind = 'sleep' | 'weekday' | 'other-bake' | 'named' | 'unnamed';
export function busyKind(label: string): BusyKind {
  if (label.endsWith(' night')) return 'sleep';
  if (label.startsWith('Work · ')) return 'weekday';
  if (/ · (?:other bake|autre fournée)$/.test(label)) return 'other-bake';
  return label.trim() ? 'named' : 'unnamed';
}

/** What follows a step that falls in busy time, as the design's clash table says it. `plural` for "fall".
 *  Sleep: "while you're asleep"; weekday: "in your weekday daytime (9am–6pm)"; a named time: "during “School run”";
 *  an unnamed one-off: "in the time you set aside (Sat 2:00–5:00pm)"; another bake: "during your other bake, X";
 *  mixed: "when you can't get to the dough". */
export function busyWhen(o: { labels: string[]; fr: boolean; workHours?: { from: string; to: string }; spanText?: string }): string {
  const { fr } = o;
  const labels = [...new Set(o.labels)];
  const kinds = new Set(labels.map(busyKind));
  if (kinds.size === 1) {
    const kind = [...kinds][0];
    if (kind === 'sleep') return fr ? 'pendant votre sommeil' : 'while you’re asleep';
    if (kind === 'weekday') {
      const range = o.workHours ? ` (${hoursRange(o.workHours.from, o.workHours.to, fr, true)})` : '';
      return fr ? `en semaine, dans votre journée${range}` : `in your weekday daytime${range}`;
    }
    if (labels.length === 1) {
      const label = labels[0];
      if (kind === 'other-bake') { const name = label.replace(/ · (?:other bake|autre fournée)$/, ''); return fr ? `pendant votre autre fournée, ${name}` : `during your other bake, ${name}`; }
      if (kind === 'named') return fr ? `pendant « ${label} »` : `during “${label}”`;
      return fr ? `dans le moment que vous avez réservé${o.spanText ? ` (${o.spanText})` : ''}` : `in the time you set aside${o.spanText ? ` (${o.spanText})` : ''}`;
    }
  }
  return fr ? 'quand vous ne pouvez pas vous occuper de la pâte' : 'when you can’t get to the dough';
}

/** The shading label of a busy time in the timeline and the starter strip: "asleep", "weekday daytime" or its own name. */
export function busyShadeLabel(label: string, fr: boolean): string {
  const kind = busyKind(label);
  if (kind === 'sleep') return fr ? 'sommeil' : 'asleep';
  if (kind === 'weekday') return fr ? 'en journée' : 'weekday daytime';
  if (kind === 'other-bake') return label.replace(/ · (?:other bake|autre fournée)$/, '');
  return label.trim() || (fr ? 'moment réservé' : 'time set aside');
}
