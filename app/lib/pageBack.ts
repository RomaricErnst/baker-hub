// Back from a public page (About, How Baker Hub calculates, the guides, Privacy, Terms).
/** Set when About, Privacy or Terms is opened from inside the app, so its Back returns to the
 *  very screen the baker left (history back, the bake intact) instead of reloading home. */
const PAGE_BACK_KEY = 'bh_page_back';
export function markPageBack() { try { sessionStorage.setItem(PAGE_BACK_KEY, '1'); } catch { /* storage blocked: the link goes home */ } }
/** Back from About/Privacy/Terms: opened from inside the app, history back to the very screen (and
 *  bake) the baker left; opened directly (a shared link, a new tab), the link itself goes home.
 *  The mark stays for the tab (sessionStorage), so About → Privacy → Back → Back also unwinds
 *  to the app, and the system back gesture does the same through the history Next's links push. */
export function pageBackClick(e: { preventDefault(): void }) {
  try {
    if (sessionStorage.getItem(PAGE_BACK_KEY) === '1' && window.history.length > 1) {
      e.preventDefault(); window.history.back();
    }
  } catch { /* fall through to the link */ }
}
