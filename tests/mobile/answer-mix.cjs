// Round 111 (owner decision, 24 Dec 2026): Home keeps asking "Did you mix the dough?" until the baker ANSWERS, and until
// then Home's card and the bar name no later step and never say "Rising" (CLAUDE.md, round 104 (5)). A spec that walks a
// bake by the clock without recording its mix is no longer following the clock: it sits on that question. Such a spec
// answers once, the way a baker does, then goes on as before. Nothing here seeds storage: every answer is a tap.

/** True while Home's card asks about the mix. */
exports.mixAsked = page => page.locator('[data-home-primary][data-live-ask="mix"], [data-home-primary] [data-home-aside]').first().isVisible().catch(() => false);

/** Round 126: once a later step is due the question is a small line on its page: go to the page that asks. */
exports.toMixQuestion = async page => {
  const aside = page.locator('[data-mix-aside]').filter({ visible: true }).first(), asks = page.locator('[data-late-not-yet]').filter({ visible: true }).first();
  await aside.or(asks).first().waitFor({ timeout: 20000 });
  if (await aside.isVisible()) await aside.tap();
};

/** On Home: the card that asks → the mix page → "Done at … (as planned)" → Home again (the card then names the step the
 *  clock is on). Does nothing, and returns false, when Home is not asking. */
exports.answerMixFromHome = async (page, timeout = 20000) => {
  // A test about the question itself keeps it: `page.keepMixQuestion = true` before it enters the bake.
  if (page.keepMixQuestion) return false;
  // Home's card first (the callers are about to tap it): the question is read once it is on screen.
  await page.locator('[data-home-primary], [data-home-more][data-live-setup]').first().waitFor({ timeout }).catch(() => {});
  // Round 112 (C3): once the mix is late too, Home asks about a poolish or biga never recorded first; then about the mix.
  if (await page.locator('[data-home-primary][data-live-ask="poolish"], [data-home-primary][data-live-ask="biga"]').first().isVisible().catch(() => false) && await mixLate(page)) {
    await page.locator('[data-home-primary]').first().tap();
    if (!await answerPrefOnStep(page, timeout)) return false;
    await page.locator('[data-logo-home]').first().tap();
    // Round 118 (4): Home asks once the mix's own time and 15 minutes have passed; before that its card is the mix, whose
    // page takes the answer.
    await page.locator('[data-home-primary]').first().waitFor({ timeout });
  } else if (!await exports.mixAsked(page)) return false;
  await page.locator('[data-home-primary]').first().tap();
  await exports.answerMixOnStep(page, timeout);
  await page.locator('[data-logo-home]').first().tap();
  await page.locator('[data-home-primary]').first().waitFor({ timeout });
  return true;
};

/** The stored bake's Start Dough is more than 15 minutes past. */
const mixLate = page => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('bh_session_v1') || 'null'); return !!s?.startTime && Date.now() - s.startTime > 15 * 60000; });
/** On the poolish's or biga's own page: "Done at … (as planned)". False when it is not on screen. */
async function answerPrefOnStep(page, timeout = 20000) {
  const planned = page.locator('[data-late-question]').filter({ visible: true, hasText: /made the (?:poolish|biga)|préparé (?:le poolish|la biga)/ }).locator('[data-late-planned]').first();
  try { await planned.waitFor({ timeout }); } catch { return false; }
  await planned.tap();
  await planned.waitFor({ state: 'detached', timeout }).catch(() => {});
  return true;
}

/** In the guide, on the mix page (where an arrival lands while the question is open): "Done at … (as planned)". Returns
 *  false when the page on screen does not ask. */
exports.answerMixOnStep = async (page, timeout = 20000) => {
  // The mix's own question only (a late poolish or feed asks with the same controls).
  const planned = page.locator('[data-late-question]').filter({ visible: true, hasText: /(?:mixed|started) the dough|(?:pétri|commencé) la pâte/ }).locator('[data-late-planned]').first();
  // A poolish or biga never recorded is asked about first on the mix page (round 110, 2.3): "Yes", then the mix's question.
  const pref = page.locator('[data-pref-ask-yes]').filter({ visible: true }).first();
  // Round 126: once a later step is due, that step opens, with the question as a small line to its page (a poolish's first).
  const aside = page.locator('[data-mix-aside]').filter({ visible: true }).first();
  try { await planned.or(pref).or(aside).first().waitFor({ timeout }); } catch { return false; }
  for (let i = 0; i < 2 && await aside.isVisible().catch(() => false); i++) { await aside.tap(); await answerPrefOnStep(page, 700); }
  try { await planned.or(pref).first().waitFor({ timeout }); } catch { return false; }
  if (await pref.isVisible().catch(() => false)) { await pref.tap(); try { await planned.waitFor({ timeout }); } catch { return false; } }
  await planned.tap();
  await page.locator('[data-late-question]').filter({ visible: true }).first().waitFor({ state: 'detached', timeout }).catch(() => {});
  return true;
};

/** In the guide (a reload, a return, or a Home card that could not know the mix: a bake saved before Home read it): when
 *  the mix's question is open (`data-mix-unanswered` on its step) she goes to it (it is on screen, or the row marked Now
 *  in "All steps"), answers, and the app is reloaded: a fresh arrival, which opens the step that is due as when the app is
 *  reopened. Returns false when nothing asks (after two seconds). */
exports.answerMixInGuide = async (page, { timeout = 20000 } = {}) => {
  if (page.keepMixQuestion) return false;
  // The guide marks the mix a moment after it opens (its steps report their times first).
  await page.locator('[data-mix-unanswered]').first().waitFor({ state: 'attached', timeout: 2000 }).catch(() => {});
  if (!await page.locator('[data-mix-unanswered]').count()) return false;
  let asked = await exports.answerMixOnStep(page, 1500);
  if (!asked) {
    const toNow = async () => {
      await page.locator('[data-all-steps]').filter({ visible: true }).first().tap();
      await page.locator('[data-all-steps-sheet] [data-sheet-now]').first().tap();
    };
    // Round 112 (C3): the mark is on a poolish or biga never recorded first, then on the mix.
    let pref = await answerPrefOnStep(page, 500);
    if (!pref) { await toNow(); pref = await answerPrefOnStep(page, 1000); }
    if (pref) await toNow();
    asked = await exports.answerMixOnStep(page, timeout);
  }
  if (!asked) return false;
  await page.reload();
  await page.locator('.bh-bake-navigator-trigger').first().waitFor({ timeout });
  await page.waitForTimeout(600);
  return true;
};
