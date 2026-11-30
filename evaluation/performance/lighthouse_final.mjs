/**
 * Lighthouse for the final report (v1.0-report). Production build served by Express (:5070).
 *   Login page: navigation audit, mobile and desktop, 3 runs each, median by performance score.
 *   Home page: the JWT is held in memory only, so a reload signs the user out and a plain
 *   navigation audit cannot reach Home. Home is audited as a user flow instead:
 *   timespan (submit sign-in -> Home rendered: TBT, CLS, performance score) + snapshot of Home
 *   (accessibility, best practices). LCP/FCP do not exist in a timespan.
 * Needs Lighthouse 12 (npx cache) and Chrome. Demo account from server/scripts/seedDemo.js.
 *   LH_DIR=<folder holding node_modules/lighthouse> node evaluation/performance/lighthouse_final.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const LH_DIR = process.env.LH_DIR;
const imp = (m) => import(pathToFileURL(path.join(LH_DIR, 'node_modules', m)).href);
const lh = await imp('lighthouse/core/index.js');
const { launch } = await imp('chrome-launcher/dist/index.js');
const puppeteer = (await imp('puppeteer-core/lib/esm/puppeteer/puppeteer-core.js')).default;

const BASE = process.env.LH_URL || 'http://localhost:5070';
const EMAIL = 'haziq@example.com';
const PASSWORD = process.env.DEMO_PASSWORD || 'oyen-demo-2026';
const RUNS = 3;
const CATS = ['performance', 'accessibility', 'best-practices'];
const desktopConfig = (await import(pathToFileURL(path.join(LH_DIR, 'node_modules/lighthouse/core/config/desktop-config.js')).href)).default;

const sc = (lhr, c) => (lhr.categories[c] ? Math.round(lhr.categories[c].score * 100) : null);
const failed = (lhr, c) => (lhr.categories[c] ? lhr.categories[c].auditRefs.filter((r) => r.weight > 0 && lhr.audits[r.id]?.score !== null && lhr.audits[r.id]?.score < 1).map((r) => r.id) : null);
const pick = (lhr) => ({
  performance: sc(lhr, 'performance'),
  accessibility: sc(lhr, 'accessibility'),
  best_practices: sc(lhr, 'best-practices'),
  lcp_ms: lhr.audits['largest-contentful-paint']?.numericValue ?? null,
  fcp_ms: lhr.audits['first-contentful-paint']?.numericValue ?? null,
  si_ms: lhr.audits['speed-index']?.numericValue ?? null,
  tbt_ms: lhr.audits['total-blocking-time']?.numericValue ?? null,
  cls: lhr.audits['cumulative-layout-shift']?.numericValue ?? null,
  failed_a11y: failed(lhr, 'accessibility'),
  failed_bp: failed(lhr, 'best-practices'),
});
const median = (runs) => [...runs].sort((a, b) => a.performance - b.performance)[Math.floor(runs.length / 2)];

async function withBrowser(fn) {
  const chrome = await launch({ chromeFlags: ['--headless=new', '--no-first-run', '--disable-extensions'] });
  const browser = await puppeteer.connect({ browserURL: `http://127.0.0.1:${chrome.port}`, defaultViewport: null });
  try { return await fn(browser, chrome); } finally { await browser.disconnect(); chrome.kill(); }
}

async function loginRun(formFactor) {
  return withBrowser(async (_b, chrome) => {
    const flags = { port: chrome.port, output: 'json', onlyCategories: CATS, logLevel: 'error' };
    const r = formFactor === 'desktop' ? await lh.default(`${BASE}/`, flags, desktopConfig) : await lh.default(`${BASE}/`, flags);
    return pick(r.lhr);
  });
}

async function homeRun(formFactor) {
  return withBrowser(async (browser) => {
    const page = await browser.newPage();
    const config = formFactor === 'desktop' ? desktopConfig : undefined;
    const flow = await lh.startFlow(page, { config, flags: { onlyCategories: CATS, logLevel: 'error' } });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('input[type="password"]');
    await page.type('input[type="email"]', EMAIL);
    await page.type('input[type="password"]', PASSWORD);
    await flow.startTimespan({ name: 'Sign in to Home' });
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => /Good (morning|afternoon|evening)/.test(document.body.innerText), { timeout: 30000 });
    await new Promise((r) => setTimeout(r, 3000));
    await flow.endTimespan();
    await flow.snapshot({ name: 'Home' });
    const res = await flow.createFlowResult();
    const [span, snap] = res.steps.map((s) => s.lhr);
    const p = pick(span);
    const s = pick(snap);
    // performance from the timespan; accessibility and best practices from the snapshot of Home
    return { performance: p.performance, tbt_ms: p.tbt_ms, cls: p.cls, accessibility: s.accessibility, best_practices: s.best_practices, failed_a11y: s.failed_a11y, failed_bp: s.failed_bp };
  });
}

const out = { tool: 'Lighthouse ' + JSON.parse(fs.readFileSync(path.join(LH_DIR, 'node_modules/lighthouse/package.json'))).version, base: BASE, runs_each: RUNS, date: new Date().toISOString() };
for (const [name, fn] of [['login', loginRun], ['home', homeRun]]) {
  out[name] = {};
  for (const ff of ['mobile', 'desktop']) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await fn(ff));
    out[name][ff] = { median: median(runs), runs };
    console.log(name, ff, JSON.stringify(out[name][ff].median));
  }
}
const dest = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'results', 'lighthouse_final.json');
fs.writeFileSync(dest, JSON.stringify(out, null, 2));
console.log('Written to', dest);
