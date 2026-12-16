// Round 69 (review "Keep the baker's place", items 01–02): a place on a page, remembered by the element the baker
// tapped (or the first row under the bars) and found again after a detour, whatever the scroll height in between.
// An element is named by its first data attribute and its rank among the visible elements so named; the rows above
// it are kept too, so a recipe that changed meanwhile lands on the nearest row that survived.

export type AnchorRef = { sel: string; index: number; offset: number };
export type AnchorMemo = { refs: AnchorRef[]; scrollY: number };

const SKIP = /^data-(reading|keyboard|navigation|mobile|fit-level|early|testid)/;
/** Bars and sheets that sit over the page: a tap there is not a place on the page. */
const OVERLAY = '.bh-header-stack, .bh-bake-navigator, [role="dialog"], .bh-batch-actions, .bh-step-actions, [data-bottom-actions], nav[aria-label]';

const visible = (el: Element) => (el as HTMLElement).getClientRects().length > 0;

function selectorOf(el: Element): string | null {
  for (const attr of Array.from(el.attributes)) {
    if (!attr.name.startsWith('data-') || SKIP.test(attr.name)) continue;
    const v = attr.value;
    return v && v.length <= 40 && !/["\\\]\n]/.test(v) ? `[${attr.name}="${v}"]` : `[${attr.name}]`;
  }
  return null;
}

function refOf(el: Element, top: number): AnchorRef | null {
  const sel = selectorOf(el);
  if (!sel) return null;
  const index = Array.from(document.querySelectorAll(sel)).filter(visible).indexOf(el);
  return index < 0 ? null : { sel, index, offset: Math.round(el.getBoundingClientRect().top - top) };
}

/** The elements of `root` with a data attribute, in document order, visible and outside the bars. */
function namedRows(root: Element): Element[] {
  return Array.from(root.querySelectorAll('*')).filter(el => !el.closest(OVERLAY) && visible(el) && selectorOf(el) !== null);
}

/** The place of a tap on the page (`target`), or of the first row under the bars when the tap was on a bar. */
export function rememberPlace(target: Element | null, root: Element, barsBottom: number): AnchorMemo | null {
  const rows = namedRows(root);
  if (!rows.length) return null;
  let hit: Element | null = null;
  if (target && !target.closest(OVERLAY)) {
    for (let el: Element | null = target; el && el !== root; el = el.parentElement) if (rows.includes(el)) { hit = el; break; }
  }
  if (!hit) hit = rows.find(el => el.getBoundingClientRect().top >= barsBottom) ?? null;
  if (!hit) return null;
  const at = rows.indexOf(hit);
  // The tapped row first, then the rows above it, nearest first: one of them survives a changed recipe.
  const refs: AnchorRef[] = [];
  for (let i = at; i >= 0 && refs.length < 8; i--) { const ref = refOf(rows[i], barsBottom); if (ref && !refs.some(r => r.sel === ref.sel && r.index === ref.index)) refs.push(ref); }
  return refs.length ? { refs, scrollY: Math.round(window.scrollY) } : null;
}

/** The remembered element (or the nearest surviving row above it) and the offset to hold it at. */
export function findPlace(memo: AnchorMemo): { el: HTMLElement; offset: number } | null {
  for (const ref of memo.refs) {
    const el = Array.from(document.querySelectorAll<HTMLElement>(ref.sel)).filter(visible)[ref.index];
    if (el) return { el, offset: ref.offset };
  }
  return null;
}
