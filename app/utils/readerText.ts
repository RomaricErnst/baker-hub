// Round 107 (Megan, Columbus: "74°C" on the chicken, "dice 1–2cm", "buy about 240 g raw", "tinned", "coriander"): a
// topping note or card line written in metric, British English, for the baker reading it. French text and a metric
// reader's numbers are returned as written.
import { usEnglish, imperialRunningText, storedUnits, type UnitSystem } from './units';
import { guideWeightText } from './leanBreadBake';

export function readerText(text: string | undefined | null, locale: string, units: UnitSystem = storedUnits()): string {
  if (!text) return '';
  if (locale.startsWith('fr')) return text;
  let out = usEnglish(text, locale);
  if (units === 'imperial') out = guideWeightText(imperialRunningText(out), units, locale);
  return out;
}
