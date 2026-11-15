import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('Atelier dataset defines all 16 handcrafted creations, 7 highlights, 24 lookbook posts, and 5 Calm Corner posts', () => {
  const content = fs.readFileSync(path.join(rootDir, 'src', 'data', 'atelierData.ts'), 'utf8');

  const productIds = [...content.matchAll(/code:\s*'PRL-\d+'/g)];
  assert.equal(productIds.length, 16, 'Expected 16 curated Pearlie Handcrafted products (PRL-001..PRL-016)');

  const highlightUrls = [...content.matchAll(/stories\/highlights\/\d+/g)];
  assert.equal(highlightUrls.length, 7, 'Expected 7 story highlights from @_pearlie.dreamy');

  const lookbookShortcodes = [...content.matchAll(/shortcode:\s*'[A-Za-z0-9_-]+'/g)];
  assert.ok(lookbookShortcodes.length >= 29, 'Expected at least 29 Instagram shortcodes (24 Pearlie + 5 Calm Corner)');
});

test('All referenced ./images/* assets exist on disk and are non-empty', () => {
  const dataContent = fs.readFileSync(path.join(rootDir, 'src', 'data', 'atelierData.ts'), 'utf8');
  const refs = [...dataContent.matchAll(/\.\/images\/([a-zA-Z0-9_.-]+\.(?:jpg|webp|png))/g)].map((m) => m[1]);
  assert.ok(refs.length > 40, 'Should reference at least 40 image paths');

  for (const filename of new Set(refs)) {
    const filePath = path.join(rootDir, 'public', 'images', filename);
    assert.ok(fs.existsSync(filePath), `Expected public/images/${filename} to exist`);
    assert.ok(fs.statSync(filePath).size > 100, `Expected public/images/${filename} to be non-empty`);
  }
});

test('Multilingual keys (en, fr, es, ar) are present across product titles', () => {
  const dataContent = fs.readFileSync(path.join(rootDir, 'src', 'data', 'atelierData.ts'), 'utf8');
  assert.ok(dataContent.includes("export type Language = 'en' | 'fr' | 'es' | 'ar';"));

  // Every product defines Spanish title, subtitle, description & materials (16 products)
  const productSection = dataContent.slice(
    dataContent.indexOf('export const PEARLIE_PRODUCTS'),
    dataContent.indexOf('export const ALL_PEARLIE_POSTS')
  );
  const esLines = [...productSection.matchAll(/^\s{6}es:\s/gm)];
  assert.equal(esLines.length, 16 * 4, 'Expected es title/subtitle/description/materials for each of 16 products');

  // Calm Corner posts define Spanish title & soul note
  const calmSection = dataContent.slice(dataContent.indexOf('export const CALM_CORNER_POSTS'), dataContent.indexOf('export const SOUL_AFFIRMATIONS'));
  assert.equal([...calmSection.matchAll(/^\s{6}es:\s/gm)].length, 5 * 2, 'Expected es title & soulNote for 5 Calm Corner posts');

  assert.ok(/SOUL_AFFIRMATIONS[\s\S]*\n  es: \[/.test(dataContent), 'Expected Spanish soul affirmations');
  assert.ok(dataContent.includes('https://wa.me/message/HYSIBOQVMTCAE1'));
  assert.ok(dataContent.includes('https://www.instagram.com/_pearlie.dreamy/'));
  assert.ok(dataContent.includes('https://www.instagram.com/__little.calmcorner/'));
  assert.ok(dataContent.includes('https://www.instagram.com/ihsane__ft/'));
});

test('Morocco delivery estimator computes city rates, transit days, free threshold, and carrier tracking', async () => {
  const { estimateMoroccoDelivery, lookupCarrierTracking } = await import('../src/lib/moroccoShipping.ts');

  const oujda = estimateMoroccoDelivery('Oujda', 200);
  assert.equal(oujda.rateMAD, 20);
  assert.equal(oujda.etaMinDays, 1);

  const casa = estimateMoroccoDelivery('Casablanca', 350);
  assert.equal(casa.rateMAD, 35);
  assert.equal(casa.etaMaxDays, 3);

  const agadirFree = estimateMoroccoDelivery('Agadir', 520);
  assert.equal(agadirFree.rateMAD, 0);

  const amanaOk = lookupCarrierTracking('amana', 'am123456789ma');
  assert.equal(amanaOk.valid, true);
  assert.equal(amanaOk.normalizedCode, 'AM123456789MA');
  assert.ok(amanaOk.trackingUrl.includes('amana.ma'));

  const amanaBad = lookupCarrierTracking('amana', '123');
  assert.equal(amanaBad.valid, false);
});

test('Soft Life & Study Planner PDF generator outputs a valid single-page PDF 1.4 buffer', async () => {
  const { buildSoftPlannerPdfBytes, DEFAULT_PLANNER_DAYS } = await import('../src/lib/plannerPdf.ts');

  const bytes = buildSoftPlannerPdfBytes({
    weekLabel: 'Finals Calm Week',
    themeName: 'Elarielle Lavender',
    priorities: ['Finish linear algebra', 'Drink 2L water', 'Stretch before bed'],
    affirmation: 'You are doing better than you think.',
    days: DEFAULT_PLANNER_DAYS,
  });

  const text = new TextDecoder().decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4\n'), 'Should start with PDF 1.4 magic header');
  assert.ok(text.includes('Soft Life & Study Planner'), 'Should contain title');
  assert.ok(text.includes('Finals Calm Week'), 'Should include custom week label');
  assert.ok(text.trimEnd().endsWith('%%EOF'), 'Should end cleanly with %%EOF');
});

test('Studio Admin catalog helpers verify SHA-256 passkey, override MAD prices, and create draft items', async () => {
  const {
    verifyStudioPasskey,
    createProductFromDraft,
    mergeCatalogWithOverrides,
    exportProductAsTypeScript,
  } = await import('../src/lib/studioCatalog.ts');

  assert.equal(await verifyStudioPasskey('pearlie-atelier-ihsane'), true);
  assert.equal(await verifyStudioPasskey('wrong-passkey'), false);

  const draft = createProductFromDraft({
    code: 'PRL-099',
    titleEn: 'Rose Quartz Bow Mini',
    titleFr: 'Mini Noeud Quartz Rose',
    titleAr: 'ميني فيونكة كوارتز',
    subtitleEn: 'Limited Drop',
    category: 'keychains',
    collectionTag: 'Rose Capsule',
    priceMAD: 165,
    beadCount: 220,
    craftHours: 4,
    dimensions: '9 × 7 cm',
    imageDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB',
    descriptionEn: 'Soft rose pearl keychain.',
  });

  const { PEARLIE_PRODUCTS } = await import('../src/data/atelierData.ts');
  const merged = mergeCatalogWithOverrides(PEARLIE_PRODUCTS, {
    priceOverridesMAD: { [draft.id]: 190 },
    customProducts: [draft],
  });
  assert.ok(merged.length >= 17);
  assert.equal(merged[0].code, 'PRL-099');
  assert.ok(exportProductAsTypeScript(draft).includes('PRL-099'));
});
