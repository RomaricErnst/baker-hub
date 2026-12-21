// Round 57a: every published flour value carries its source.
const test = require('node:test');
const assert = require('node:assert');
const flours = require('../lib/flourCatalogue.json');

// Round 89 (owner decision 3): 'importer' and 'retailer' mark rise hours from a seller that cites no mill sheet.
const TIERS = new Set(['mill', 'specialist', 'provisional', 'importer', 'retailer']);
const url = s => typeof s === 'string' && /^https?:\/\/\S+$/.test(s);
const sourcesOf = e => {
  const v = e.verification || {};
  return [...(v.sources || []), v.source, e.source, e.sourceUrl].filter(Boolean);
};

test('every published flag has a source URL on record', () => {
  const missing = [];
  for (const e of flours) {
    for (const flag of ['wPublished', 'proteinPublished', 'hydrationPublished', 'wRangePublished', 'proteinRangePublished']) {
      if (e[flag] === true && !sourcesOf(e).some(url)) missing.push(`${e.id}.${flag}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('every sourced value has a tier, and mill or specialist values a source URL (and a check date when quoted)', () => {
  const bad = [];
  for (const e of flours) {
    for (const [field, r] of Object.entries(e.sourcing || {})) {
      if (!TIERS.has(r.tier)) { bad.push(`${e.id}.${field}: tier ${r.tier}`); continue; }
      if (r.tier === 'provisional') continue;
      if (!Array.isArray(r.sources) || !r.sources.length || !r.sources.every(url)) bad.push(`${e.id}.${field}: source`);
      // Values researched with a quote carry the day they were read; older verifications may predate dates.
      if (r.quote && !/^\d{4}-\d{2}-\d{2}$/.test(r.checked || '')) bad.push(`${e.id}.${field}: checked`);
      for (const o of r.other || []) if (!url(o.source) || !TIERS.has(o.tier)) bad.push(`${e.id}.${field}: other`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the new published fields exist only with a mill or specialist source', () => {
  const fields = ['plRange', 'absorptionPct', 'millRecipeHydration', 'riseRoomH', 'riseColdH', 'riseTotalH', 'usesPublished', 'preferments'];
  const bad = [];
  for (const e of flours) for (const f of fields) {
    if (e[f] === undefined) continue;
    const r = (e.sourcing || {})[f];
    // Round 89: rise hours may also be a seller's (importer/retailer), shown with that origin and never published.
    const seller = f.startsWith('rise') && ['importer', 'retailer'].includes(r?.tier);
    if (!r || (!['mill', 'specialist'].includes(r.tier) && !seller)) bad.push(`${e.id}.${f}`);
  }
  assert.deepEqual(bad, []);
});

test('ranges are ordered and plausible', () => {
  const bad = [];
  for (const e of flours) {
    for (const f of ['wRange', 'plRange', 'millRecipeHydration', 'riseRoomH', 'riseColdH', 'riseTotalH', 'proteinRange']) {
      const r = e[f];
      if (r === undefined) continue;
      if (!Array.isArray(r) || r.length !== 2 || !(r[0] <= r[1])) bad.push(`${e.id}.${f}`);
    }
    if (e.absorptionPct !== undefined && !(e.absorptionPct >= 45 && e.absorptionPct <= 80)) bad.push(`${e.id}.absorptionPct`);
    if (e.wRange && e.w != null && !(e.wRange[0] <= e.w && e.w <= e.wRange[1])) bad.push(`${e.id}.w outside wRange`);
  }
  assert.deepEqual(bad, []);
});

test('a mill-verified W range reads as published (no tilde in the catalogue)', () => {
  const bad = flours.filter(e => e.wRange && (e.verification?.fields || []).includes('wRange') && e.wRangePublished !== true).map(e => e.id);
  assert.deepEqual(bad, []);
});
