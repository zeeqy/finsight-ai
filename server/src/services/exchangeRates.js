/**
 * FinSight AI - Exchange rates for Travel goals (Module 4).
 * Source: Bank Negara Malaysia daily rates against the ringgit (interbank, about 12 noon).
 * We plan with BNM's SELLING rate (the rate at which a bank sells the foreign currency to you),
 * because that is closest to what a traveller pays; money changers and card fees add more, so
 * plans also add a buffer the user chooses (default 5%). A currency BNM does not list can still
 * be planned with a rate the user enters.
 */

const { bnmGet } = require('./bnmApi');

const FX_CONFIG = {
  defaultBufferPct: 5,
  maxBufferPct: 50,
  source: 'Bank Negara Malaysia exchange rates (selling rate), api.bnm.gov.my',
};

const round2 = (x) => Math.round(x * 100) / 100;
const round6 = (x) => Math.round(x * 1e6) / 1e6;

/** { date, source, rates: { THB: rmPerUnit, ... } } or null when BNM has never answered. */
async function getRates() {
  const data = await bnmGet('/exchange-rate');
  if (!Array.isArray(data)) return null;
  const rates = {};
  let date = null;
  for (const row of data) {
    const code = String(row.currency_code || '').toUpperCase();
    const unit = Number(row.unit) || 1;
    const sell = Number(row.rate?.selling_rate);
    // SDR is the IMF's unit of account, not a currency anyone travels with
    if (!/^[A-Z]{3}$/.test(code) || code === 'SDR' || !(sell > 0)) continue;
    rates[code] = round6(sell / unit);
    if (row.rate?.date && (!date || row.rate.date > date)) date = row.rate.date;
  }
  return Object.keys(rates).length ? { date, source: FX_CONFIG.source, rates } : null;
}

/**
 * RM cost of one item: amount × rate × (1 + buffer). Pure, so it is unit-tested.
 * Ringgit items (currency MYR or none) are returned as they are, without a buffer.
 */
function toRinggit({ amount, currency, ratePerUnit, bufferPct = FX_CONFIG.defaultBufferPct }) {
  const a = Math.max(0, Number(amount) || 0);
  if (!currency || currency === 'MYR') return round2(a);
  if (!(ratePerUnit > 0)) throw new RangeError(`No exchange rate for ${currency}. Enter the rate yourself.`);
  return round2(a * ratePerUnit * (1 + bufferPct / 100));
}

module.exports = { FX_CONFIG, getRates, toRinggit };
