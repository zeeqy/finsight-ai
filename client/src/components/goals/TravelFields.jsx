import React from 'react';
import { Field, Notice } from '../ui/Controls';

/**
 * Travel goal: the trip's currency and the exchange buffer. Rates are Bank Negara's daily selling
 * rates (RM for 1 unit), loaded by the goal form from /api/goals/fx. A currency BNM does not list
 * is planned with a rate the user enters.
 */

// Places Malaysians travel to most, listed first; every other BNM currency follows
const POPULAR = ['THB', 'IDR', 'SGD', 'JPY', 'KRW', 'CNY', 'TWD', 'VND', 'SAR', 'AED', 'HKD', 'GBP', 'EUR', 'AUD', 'USD'];
export const OTHER = 'OTHER';

let names = null;
/** "Thai Baht" for THB, from the browser's own list, so no table of country names is needed. */
export function currencyName(code) {
  try {
    names = names || new Intl.DisplayNames(['en'], { type: 'currency' });
    return names.of(code) || code;
  } catch {
    return code;
  }
}

/** RM for a foreign amount: amount × rate × (1 + buffer). The server repeats this when saving. */
export function lineRinggit(amount, rate, bufferPct) {
  const a = parseFloat(amount) || 0;
  if (!(rate > 0)) return 0;
  return Math.round(a * rate * (1 + (parseFloat(bufferPct) || 0) / 100) * 100) / 100;
}

export const fmtRate = (r) => (r >= 0.1 ? r.toFixed(4) : r.toPrecision(3));

export default function TravelFields({ fx, trip, onChange, rate }) {
  const listed = fx?.currencies || [];
  const isListed = listed.some((c) => c.code === trip.currency);
  const popular = POPULAR.filter((c) => listed.some((x) => x.code === c));
  const rest = listed.map((c) => c.code).filter((c) => !POPULAR.includes(c));
  const selectValue = isListed ? trip.currency : OTHER;

  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Currency of the place you visit" className="col-span-2">
        <select
          value={selectValue}
          onChange={(e) => onChange({ ...trip, currency: e.target.value === OTHER ? '' : e.target.value })}
        >
          {popular.length > 0 && (
            <optgroup label="Popular with Malaysians">
              {popular.map((c) => (
                <option key={c} value={c}>
                  {currencyName(c)} ({c})
                </option>
              ))}
            </optgroup>
          )}
          {rest.length > 0 && (
            <optgroup label="Other currencies Bank Negara lists">
              {rest.map((c) => (
                <option key={c} value={c}>
                  {currencyName(c)} ({c})
                </option>
              ))}
            </optgroup>
          )}
          <option value={OTHER}>A currency not listed here</option>
        </select>
      </Field>

      {!isListed && (
        <>
          <Field label="Currency code" hint="Three letters, e.g. TRY for Turkey">
            <input
              value={trip.currency}
              maxLength={3}
              placeholder="TRY"
              onChange={(e) => onChange({ ...trip, currency: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })}
            />
          </Field>
          <Field label="RM for 1 unit" hint="From your bank or money changer">
            <input type="number" min="0" step="0.0001" value={trip.manualRate} onChange={(e) => onChange({ ...trip, manualRate: e.target.value })} />
          </Field>
        </>
      )}

      <Field label="Buffer for rate changes (%)" hint="Rates move before you travel, and money changers charge more.">
        <input type="number" min="0" max="50" step="1" value={trip.buffer} onChange={(e) => onChange({ ...trip, buffer: e.target.value })} />
      </Field>
      <div className="self-end pb-2 text-sm min-w-0">
        {rate > 0 && /^[A-Z]{3}$/.test(trip.currency) ? (
          <p className="num">
            1 {trip.currency} = RM {fmtRate(rate)}
            <span className="block t-note">{isListed ? `BNM selling rate, ${fx.date}` : 'Your rate'}</span>
          </p>
        ) : (
          <p className="t-note">Enter the rate to convert the trip costs.</p>
        )}
      </div>

      <div className="col-span-2">
        <Notice tone="warn" show={fx && !fx.available}>
          Bank Negara's rates could not be loaded just now. Pick "A currency not listed here" and enter the rate yourself, or try
          again later.
        </Notice>
        <p className="t-note">
          Lines marked with a currency code are entered in {trip.currency || 'the local currency'} and turned into ringgit at
          the rate above plus the buffer. Rates: Bank Negara Malaysia, updated each working day.
        </p>
      </div>
    </div>
  );
}
