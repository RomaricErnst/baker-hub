// Round 114 (one thing to do at a time): a step that is due has "Step done" in the bottom bar, and only that; any other
// page has the next step there, named with its time. Reading on past a due step goes through "All steps", as a baker does.
const NEXT = '.bh-direct-bar [data-step-next]';
exports.NEXT = NEXT;
/** Opens the page after the one on screen, whatever the bar shows; records nothing. */
exports.nextStep = async page => {
  const next = page.locator(NEXT).first();
  if (await next.isVisible()) { await next.tap(); await page.waitForTimeout(250); return; }
  // Round 150: after "Step done" on a flour and water that rest, the bar names the yeast and salt: the row after this one.
  let n = await next.count() ? await next.getAttribute('data-step-next') : null;
  await page.locator('[data-all-steps]:visible').first().tap();
  if (n === null) n = await page.locator('[data-all-steps-sheet] [data-sheet-row]').evaluateAll(rows => { const i = rows.findIndex(r => r.hasAttribute('aria-current') || r.querySelector('[data-sheet-reading]')); return rows[i + 1].getAttribute('data-sheet-row'); });
  await page.locator(`[data-all-steps-sheet] [data-sheet-row="${n}"]`).tap();
  await page.waitForTimeout(250); // the page's controls render after it opens
};
/** The bar's next step: its name, and its time (or Now) under it. */
exports.nextIs = async (page, expect, name, line) => {
  const next = page.locator(`${NEXT}, .bh-direct-bar [data-direct-oven]`).first(); // Preparation's last page: the oven's first step
  await expect(next.locator('.bh-step-cta-name')).toContainText(name);
  if (line !== undefined) await expect(next.locator('.bh-step-cta-line')).toContainText(line);
};
/** Opens Preparation from "Your bake". Round 114: before the plan starts the Recipe's brown button is the next thing to
 *  settle (the Pizza menu, then the Shopping list); Preparation is one tap away in the bar's sheet, as every section. */
exports.openPreparation = async (page, fr) => {
  const trigger = page.locator('.bh-bake-navigator-trigger:visible').first();
  if (await trigger.getAttribute('aria-expanded') !== 'true') await trigger.tap();
  await page.getByRole('navigation', { name: fr ? 'Votre fournée' : 'Your bake', exact: true }).getByRole('button', { name: fr ? /^Préparation/ : /^Preparation/ }).first().tap();
  await page.locator('section[data-direct-step]:visible').first().waitFor({ timeout: 20000 });
};
/** From Preparation's last page on to the oven's first step: the bar's button, or its row in "All steps" while the last
 *  page still holds "Step done". */
exports.toOven = async page => {
  const oven = page.locator('.bh-direct-bar [data-direct-oven]').first();
  if (await oven.isVisible()) { await oven.tap(); return; }
  await page.locator('[data-all-steps]:visible').first().tap();
  await page.locator('[data-all-steps-sheet] [data-sheet-row]').filter({ hasText: /Preheat|Heat the|Préchauffer|Chauffer/ }).first().tap();
};
