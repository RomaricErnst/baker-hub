// Round 94 (owner design "A clear way back into the bake", 21 Dec 2026): home's way back into a bake. A bake with a recipe
// is the brown card (it opens its next step in Preparation); a draft is "Continue planning" (it resumes where it was left).
// Main's single "Resume →" / "View ingredients →" card is gone; specs that tapped it tap these.
exports.HOME_RESUME = '[data-home-primary], [data-home-row="draft"]';
/** Taps home's way back into the bake, then opens the Recipe (main's "View ingredients →" landed there; the card opens
 *  the next step in Preparation). `root` is the page. */
exports.resumeToRecipe = async (page, timeout = 20000) => {
  await page.locator(exports.HOME_RESUME).first().tap({ timeout });
  const trigger = page.locator('.bh-bake-navigator-trigger').first();
  await trigger.waitFor({ timeout });
  await page.waitForTimeout(600);
  if (await page.locator('[data-recipe-plan]:visible').count()) return;
  if (await trigger.getAttribute('aria-expanded') !== 'true') await trigger.tap();
  await page.getByRole('navigation', { name: /^(Your bake|Votre fournée)$/ }).getByRole('button', { name: /^(Recipe|Recette)/ }).first().tap();
  await page.locator('[data-recipe-plan]:visible').first().waitFor({ timeout });
};
/** Opens one bake from home: its card or row when home shows one, else through My bakes (main listed every bake as a
 *  row; round 94 counts the plans beyond 12 h behind "My bakes · N more scheduled"). */
exports.openBakeFromHome = async (page, id, fr, timeout = 20000) => {
  const own = page.locator(`[data-live-bake="${id}"]`), any = page.locator(exports.HOME_RESUME).first();
  await own.or(any).first().waitFor({ timeout });
  if (await own.count()) { await own.first().tap(); return; }
  await page.getByRole('button', { name: 'Menu', exact: true }).tap();
  await page.getByRole('button', { name: fr ? 'Mes fournées' : 'My bakes', exact: true }).tap();
  await page.locator(`#bakerhub-menu [data-journal-entry="${id}"]`).tap();
  await page.getByRole('dialog').getByRole('button', { name: fr ? 'Ouvrir ma fournée' : 'Open my bake', exact: true }).tap();
};
