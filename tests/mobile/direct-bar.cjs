// Round 114 (one thing to do at a time): a step that is due has "Step done" in the bottom bar, and only that; any other
// page has the next step there, named with its time. Reading on past a due step goes through "All steps", as a baker does.
const NEXT = '.bh-direct-bar [data-step-next]';
exports.NEXT = NEXT;
/** Opens the page after the one on screen, whatever the bar shows; records nothing. */
exports.nextStep = async page => {
  const next = page.locator(NEXT).first();
  if (await next.isVisible()) { await next.tap(); return; }
  const n = await next.getAttribute('data-step-next');
  await page.locator('[data-all-steps]:visible').first().tap();
  await page.locator(`[data-all-steps-sheet] [data-sheet-row="${n}"]`).tap();
};
/** The bar's next step: its name, and its time (or Now) under it. */
exports.nextIs = async (page, expect, name, line) => {
  const next = page.locator(NEXT).first();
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
