const test = require('node:test');
const assert = require('node:assert/strict');
const { toRinggit } = require('../src/services/exchangeRates');
const { anchorOutlook } = require('../src/services/goldForecast');
const { ZAKAT_BODIES, STATES } = require('../src/data/zakatBodies');

test('travel: foreign amount × rate × (1 + buffer); ringgit lines unchanged', () => {
  // 10,000 baht at RM 0.1300 per baht with a 5% buffer = RM 1,365.00
  assert.equal(toRinggit({ amount: 10000, currency: 'THB', ratePerUnit: 0.13, bufferPct: 5 }), 1365);
  assert.equal(toRinggit({ amount: 50000, currency: 'JPY', ratePerUnit: 0.0291, bufferPct: 0 }), 1455);
  assert.equal(toRinggit({ amount: 1200, currency: 'MYR', ratePerUnit: 99, bufferPct: 10 }), 1200);
  assert.equal(toRinggit({ amount: -5, currency: 'SGD', ratePerUnit: 3.4, bufferPct: 5 }), 0);
  assert.throws(() => toRinggit({ amount: 100, currency: 'TRY', ratePerUnit: null }), /Enter the rate yourself/);
});

test('gold: the forecast is moved to start at today’s price, growth measured from today', () => {
  const outlook = {
    last_actual: { month: '2026-09', price: 565.05 },
    path: [
      { month: '2026-10', median: 570, lower80: 550, upper80: 590, lower95: 540, upper95: 600 },
      { month: '2026-11', median: 575, lower80: 545, upper80: 605, lower95: 530, upper95: 620 },
      { month: '2027-11', median: 637.5, lower80: 560, upper80: 720, lower95: 520, upper95: 780 },
    ],
    annual_rate_pct: { expected: 9, cautious: 1, optimistic: 20 },
  };
  const today = { month: '2026-11', date: '2026-11-24', price: 500, buying: 490, selling: 510 };
  const a = anchorOutlook(outlook, today);
  assert.equal(a.anchored, true);
  assert.equal(a.path.length, 2); // months before today are dropped
  assert.equal(a.path[0].median, 500);
  const ratio = 500 / 575;
  assert.equal(a.price.median, Math.round(637.5 * ratio * 100) / 100);
  // Growth over 12 months from today equals the model's growth from its own value for this month
  assert.equal(a.annual_rate_pct.expected, Math.round((637.5 / 575 - 1) * 10000) / 100);
  assert.ok(a.annual_rate_pct.cautious < a.annual_rate_pct.expected);
  // Without today's price the model's outlook is returned as it was
  assert.equal(anchorOutlook(outlook, null).path.length, 3);
  assert.equal(anchorOutlook(outlook, null).today, null);
});

test('zakat bodies: every state and federal territory, links are https', () => {
  assert.equal(STATES.length, 16);
  for (const b of Object.values(ZAKAT_BODIES)) {
    assert.ok(b.body.length > 3);
    if (b.url) assert.match(b.url, /^https:\/\//);
  }
});
