/**
 * FinSight AI - Gold price outlook (Module 4)
 *
 * Wraps the ML service's ARIMA forecast (GET /forecast/gold). The forecast turns into an
 * annual growth rate to the goal's target date, so the deterministic savings maths in
 * savingsCalc.js can treat gold like any other vehicle. Plans use the CAUTIOUS rate (the
 * 80% interval's lower bound): gold is volatile, so the plan should still work if prices
 * come in at the low end. Returns null when the service or model is unavailable.
 *
 * Today's price (Nov 24): the model's data are monthly averages that end some months ago, so the
 * forecast is re-anchored on today's Kijang Emas price from Bank Negara: the path from this month
 * on is scaled so it starts at today's price, and the growth rates are measured from today. When
 * BNM cannot be reached the forecast is returned as the model gives it (today: null).
 */

const { mlGet } = require('./mlClient');
const { bnmGet } = require('./bnmApi');

const CACHE_TTL_MS = 60 * 60 * 1000; // the model is static; an hour avoids refitting per request
const GRAMS_PER_TROY_OUNCE = 31.1035;
const cache = new Map();
const round2 = (x) => Math.round(x * 100) / 100;

/**
 * Today's Kijang Emas price per gram (BNM's official gold bullion coin, 999.9 fine), or null.
 * buying = what BNM pays for the coin, selling = what a buyer pays; mid is used for planning
 * because it sits closest to the market price the model was trained on.
 */
async function getGoldToday() {
  const d = await bnmGet('/kijang-emas');
  const buy = Number(d?.one_oz?.buying);
  const sell = Number(d?.one_oz?.selling);
  if (!(buy > 0) || !(sell > 0)) return null;
  const perGram = (x) => round2(x / GRAMS_PER_TROY_OUNCE);
  return {
    date: d.effective_date || null,
    month: (d.effective_date || '').slice(0, 7),
    buying: perGram(buy),
    selling: perGram(sell),
    price: perGram((buy + sell) / 2),
    source: 'Bank Negara Malaysia, Kijang Emas 1 oz price (per gram = ÷ 31.1035)',
  };
}

const monthsApart = (a, b) => {
  const [ay, am] = a.split('-').map(Number);
  const [by, bm] = b.split('-').map(Number);
  return (by - ay) * 12 + (bm - am);
};
const annualRate = (to, from, months) => (months > 0 && from > 0 ? round2(((to / from) ** (12 / months) - 1) * 100) : 0);

/** The model's outlook moved to start at today's price. Pure, so it is unit-tested. */
function anchorOutlook(outlook, today) {
  if (!outlook || !today || !Array.isArray(outlook.path) || !today.month) return { ...outlook, today: today || null };
  const start = outlook.path.find((p) => p.month >= today.month);
  if (!start || !(start.median > 0)) return { ...outlook, today };
  const ratio = today.price / start.median;
  const scale = (p) => ({
    ...p,
    median: round2(p.median * ratio),
    lower80: round2(p.lower80 * ratio),
    upper80: round2(p.upper80 * ratio),
    lower95: round2(p.lower95 * ratio),
    upper95: round2(p.upper95 * ratio),
  });
  const path = outlook.path.filter((p) => p.month >= start.month).map(scale);
  path[0] = { ...path[0], median: today.price };
  const end = path[path.length - 1];
  const months = Math.max(1, monthsApart(start.month, end.month));
  return {
    ...outlook,
    path,
    price: { median: end.median, lower80: end.lower80, upper80: end.upper80, lower95: end.lower95, upper95: end.upper95 },
    annual_rate_pct: {
      expected: annualRate(end.median, today.price, months),
      cautious: annualRate(end.lower80, today.price, months),
      optimistic: annualRate(end.upper80, today.price, months),
    },
    today,
    anchored: true,
  };
}

async function getGoldOutlook(months) {
  const key = Math.max(1, Math.round(months));
  let data;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    data = hit.data;
  } else {
    try {
      data = await mlGet(`/forecast/gold?months=${key}`, { timeoutMs: 3000 });
      cache.set(key, { at: Date.now(), data });
    } catch (err) {
      console.warn('[Gold] forecast unavailable, using placeholder rate:', err.message);
      return null;
    }
  }
  return anchorOutlook(data, await getGoldToday());
}

/** Planning rate for gold over `months`: { ratePct, rates, source, note }. */
async function goldPlanningRate(months, fallbackRatePct) {
  const outlook = await getGoldOutlook(months);
  if (!outlook) {
    return {
      ratePct: fallbackRatePct,
      rates: null,
      source: 'placeholder',
      note: 'Placeholder rate. The gold price forecast service is offline.',
    };
  }
  const r = outlook.annual_rate_pct;
  const from = outlook.today ? ` from today's Kijang Emas price (RM ${outlook.today.price.toFixed(2)}/g)` : '';
  return {
    ratePct: r.cautious,
    rates: r,
    source: 'arima',
    note: `Planned at the cautious forecast rate (${r.cautious}% a year${from}), the low end of the ARIMA model's 80% range. Expected: ${r.expected}%, optimistic: ${r.optimistic}%. Gold prices can fall.`,
  };
}

module.exports = { getGoldOutlook, goldPlanningRate, getGoldToday, anchorOutlook };
