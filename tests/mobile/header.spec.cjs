const { test, expect } = require('../../.ci-tools/node_modules/@playwright/test');
const navV2 = process.env.BAKER_NAV_V2 !== '0';

async function capture(page, testInfo, name) {
  const path = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path, fullPage: true });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

async function verifyHeader(page, testInfo, state) {
  const header = page.locator('header.bh-header');
  await expect(header).toBeVisible();
  // The whole inset wrapper must be opaque, not just its header child.
  await expect.poll(()=>page.locator('.bh-header-stack').evaluate(el=>{
    const color=getComputedStyle(el).backgroundColor;
    return color!=='transparent'&&color!=='rgba(0, 0, 0, 0)';
  })).toBe(true);
  await expect(header).toHaveCSS('height', '56px');
  await expect(header.locator('.bh-wordmark')).toHaveCSS('font-size', '24px');
  // Save appears once there is a recipe; before that the header carries Menu only.
  const withSave = await header.locator('.bh-header-save').count() > 0;
  for (const className of withSave ? ['.bh-header-menu', '.bh-header-save'] : ['.bh-header-menu']) {
    await expect(header.locator(className)).toHaveCSS('font-size', '16px');
    await expect(header.locator(className)).toHaveCSS('font-weight', '500');
  }
  if (withSave) await expect(header.locator('.bh-header-save')).toHaveCSS('border-top-width', '1px');
  const geometry = await header.evaluate(el => {
    const rect = node => {
      const r = node.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    const mark = el.querySelector('.bh-wordmark');
    const range = document.createRange();
    range.selectNodeContents(mark);
    const r = range.getBoundingClientRect();
    return {
      viewport: innerWidth,
      pageWidth: document.documentElement.scrollWidth,
      header: rect(el),
      items: [
        ...Array.from(el.querySelectorAll('button')).map(node => ({ text: node.textContent.trim(), ...rect(node), button: true })),
        { text: mark.textContent, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height, button: false },
      ].sort((a, b) => a.left - b.left),
    };
  });
  expect(geometry.pageWidth, 'no horizontal overflow').toBeLessThanOrEqual(geometry.viewport);
  for (let i = 0; i < geometry.items.length; i++) {
    const item = geometry.items[i];
    expect(item.left, item.text).toBeGreaterThanOrEqual(0);
    expect(item.right, item.text).toBeLessThanOrEqual(geometry.viewport);
    expect(item.top, item.text).toBeGreaterThanOrEqual(geometry.header.top);
    expect(item.bottom, item.text).toBeLessThanOrEqual(geometry.header.bottom);
    if (item.button) {
      expect(item.width, item.text).toBeGreaterThanOrEqual(44);
      expect(item.height, item.text).toBeGreaterThanOrEqual(44);
    }
    if (i) expect(item.left, `${geometry.items[i - 1].text} overlaps ${item.text}`).toBeGreaterThanOrEqual(geometry.items[i - 1].right);
  }
  await testInfo.attach(`${state}-geometry`, { body: JSON.stringify(geometry, null, 2), contentType: 'application/json' });
  await capture(page, testInfo, state);
}

for (const locale of ['fr', 'en']) {
  test(`${locale}: iPhone header, touch menu, local save and language`, async ({ page }, testInfo) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Block real external service writes; anonymous auth is stubbed explicitly.
    await page.route('http://127.0.0.1:54321/**', route => route.fulfill({
      status: 401, contentType: 'application/json',
      body: JSON.stringify({ code: 'session_not_found', message: 'Anonymous UI test' }),
    }));
    const fr = locale === 'fr';
    await page.goto(fr ? '/fr' : '/');
    await page.evaluate(() => document.fonts.ready);
    await page.getByRole('button', { name: 'Pizza', exact: true }).tap();
    await expect(page.getByRole('heading', { name: navV2 ? (fr ? 'Quel style de pizza ?' : 'Which pizza style?') : (fr ? 'Comment définir votre recette ?' : 'How would you like to set up your recipe?'), exact: true })).toBeVisible();
    await verifyHeader(page, testInfo, `${locale}-unsaved`);

    const menu = page.locator('.bh-header-menu');
    const dialog = page.getByRole('dialog', { name: 'Menu', exact: true });
    await menu.tap();
    await expect(dialog).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    const box = await dialog.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
    await capture(page, testInfo, `${locale}-menu`);
    await dialog.getByRole('button', { name: fr ? 'Fermer' : 'Close', exact: true }).tap();
    await expect(dialog).toBeHidden();
    // Safari does not focus buttons on a touch tap. Exercise restoration
    // from a genuine keyboard-focused trigger, separately from touch closing.
    await menu.focus();
    await menu.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(menu).toBeFocused();

    await expect(page.locator('.bh-header-save')).toHaveCount(0);
    // Create a recipe: Save then appears in the header.
    await page.getByRole('button', { name: fr ? 'Napolitaine classique' : 'Classic Neapolitan', exact: true }).tap();
    await page.locator('.bh-style-confirm').getByRole('button', { name: /^(Quantity|Quantité) →$/ }).tap();
    const quantity = page.getByLabel(fr ? 'Nombre de pizzas' : 'Number of pizzas', { exact: true });
    await quantity.fill('4'); await quantity.blur();
    await page.locator('.bh-step-actions:visible').locator('[data-bh-forward]:visible').tap();
    if (await page.locator('[data-kitchen-slider]:visible').count()) await page.locator('.bh-batch-actions:visible [data-bh-forward]:visible').tap();
    const value = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 2); d.setHours(19, 0, 0, 0); return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); });
    const bakeDate = page.getByLabel(fr ? 'Date et heure de cuisson' : 'Bake date and time', { exact: true });
    await bakeDate.fill(value); await bakeDate.blur();
    // Seven in the evening two days ahead is past the longest plan when the test runs in the
    // morning: the app then offers suggested times, and the first one is taken.
    const generate = page.getByRole('button', { name: fr ? 'Générer ma recette' : 'Generate my recipe', exact: true });
    const suggested = page.locator('.bh-target-presets button').first();
    await expect(generate.or(suggested)).toBeVisible();
    if (!(await generate.isVisible())) await suggested.tap();
    await generate.tap();
    await expect(page.locator('.bh-header-save')).toBeVisible();
    await page.locator('.bh-header-save').tap();
    await expect(page.locator('.bh-header-save')).toHaveText(fr ? 'Enregistrer' : 'Save');
    await expect(page.locator('.bh-header-save')).toHaveAttribute('aria-disabled', 'false');
    await expect(page.locator('.bh-header-save')).toHaveAttribute('aria-label', fr ? 'Enregistré sur cet appareil. Enregistrer dans mon compte' : 'Saved on this device. Save to my account');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(fr ? 'Compte' : 'Account', { exact: true })).toBeVisible();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bh_session_v1')));
    expect(saved.version).toBe(1);
    expect(saved.bakeType).toBe('pizza');
    await dialog.getByRole('button', { name: fr ? 'Fermer' : 'Close', exact: true }).tap();
    await verifyHeader(page, testInfo, `${locale}-saved`);

    await menu.tap();
    await dialog.getByRole('button', { name: fr ? 'Langue et unités' : 'Language & units', exact: true }).tap();
    await dialog.getByRole('combobox', { name: fr ? 'Langue' : 'Language', exact: true }).selectOption({ label: fr ? 'English' : 'Français' });
    // The recipe stays open in the other language.
    await expect(page.getByRole('heading', { level: 1, name: fr ? 'Classic Neapolitan' : 'Napolitaine classique', exact: true }) /* round 68 (owner, item 08): the style names the bake, in the language switched to */).toBeVisible();
    await expect(dialog).toBeHidden();
    await verifyHeader(page, testInfo, `${locale}-switched-language`);
    expect(errors, 'uncaught application errors').toEqual([]);
  });
}
