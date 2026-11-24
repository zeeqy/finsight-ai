"""
FinSight AI - keeps the gold forecast up to date by itself (Nov 24).

The ARIMA model was trained on World Bank gold (USD/oz) x FRED USD/MYR, which ends in Sep 2026 and
is published months late. Bank Negara Malaysia publishes the Kijang Emas price every working day
(public API, no key). Once a month has ended, this module:

  1. fetches that month's daily Kijang Emas prices and takes the average of buying and selling,
     per gram (1 oz = 31.1035 g);
  2. puts it on the training series' scale: Kijang Emas is a retail coin price, a few percent above
     the market price. The ratio is the median of (Kijang Emas / training series) over the last 12
     months both have (about 1.04);
  3. appends the month and refits the same ARIMA order with drift on log price.

The backtest metrics stay those of the original evaluation (they describe the method, which does not
change). Runs in a background thread at startup and once a day; any failure leaves the current
model in place. GOLD_AUTO_UPDATE=off turns it off. Fetched months are cached in data/bnm_gold_months.json.
"""

import json
import os
import threading
import time
import urllib.request
from datetime import date, datetime
from pathlib import Path

import numpy as np
import pandas as pd

BNM = os.environ.get("BNM_API_URL", "https://api.bnm.gov.my/public")
GRAMS_PER_OZ = 31.1035
CACHE = Path(__file__).parent / "data" / "bnm_gold_months.json"
CALIBRATION_MONTHS = 12


def _months_between(a: str, b: str):
    """Months after a up to and including b, as 'YYYY-MM'."""
    out = []
    y, m = map(int, a.split("-"))
    while True:
        m += 1
        if m > 12:
            y, m = y + 1, 1
        key = f"{y:04d}-{m:02d}"
        if key > b:
            return out
        out.append(key)


def _shift(month: str, n: int) -> str:
    y, m = map(int, month.split("-"))
    idx = y * 12 + (m - 1) + n
    return f"{idx // 12:04d}-{idx % 12 + 1:02d}"


def _load_cache() -> dict:
    try:
        return json.loads(CACHE.read_text())
    except Exception:
        return {}


def _save_cache(cache: dict):
    try:
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        CACHE.write_text(json.dumps(cache, indent=1, sort_keys=True))
    except Exception:
        pass  # read-only disk: fetch again next time


def bnm_month_average(month: str, cache: dict):
    """Average Kijang Emas mid price per gram for a month that has ended, or None."""
    if month in cache:
        return cache[month]
    y, m = month.split("-")
    req = urllib.request.Request(
        f"{BNM}/kijang-emas/year/{int(y)}/month/{int(m)}",
        headers={"Accept": "application/vnd.BNM.API.v1+json"},
    )
    with urllib.request.urlopen(req, timeout=10) as res:
        data = json.loads(res.read().decode("utf-8")).get("data") or []
    rows = data if isinstance(data, list) else [data]
    mids = [(r["one_oz"]["buying"] + r["one_oz"]["selling"]) / 2 / GRAMS_PER_OZ for r in rows if r.get("one_oz")]
    if not mids:
        return None
    value = round(float(np.mean(mids)), 4)
    cache[month] = value
    return value


def extend_bundle(bundle: dict, today: date | None = None):
    """A new bundle with every ended month since the training data, or None if nothing to add."""
    from statsmodels.tsa.arima.model import ARIMA

    today = today or date.today()
    last_full = _shift(f"{today:%Y-%m}", -1)
    base_last = bundle.get("base_last_month", bundle["last_month"])
    new_months = _months_between(base_last, last_full)
    if not new_months or new_months == bundle.get("bnm_months", []):
        return None

    cache = _load_cache()
    endog = np.asarray(bundle.get("base_endog", bundle["results"].model.endog)).ravel()
    index = pd.date_range(end=pd.Timestamp(f"{base_last}-01"), periods=len(endog), freq="MS")
    base = pd.Series(np.exp(endog), index=index)

    # Ratio of Kijang Emas to the training series over the months both have
    ratios = []
    for k in range(CALIBRATION_MONTHS):
        mo = _shift(base_last, -k)
        kv = bnm_month_average(mo, cache)
        tv = base.get(pd.Timestamp(f"{mo}-01"))
        if kv and tv:
            ratios.append(kv / float(tv))
    added = {}
    for mo in new_months:
        kv = bnm_month_average(mo, cache)
        if kv is None:
            break  # BNM has no data for it yet: stop at the gap
        added[mo] = kv
    _save_cache(cache)
    if not ratios or not added:
        return None
    ratio = float(np.median(ratios))

    extra = pd.Series(
        [v / ratio for v in added.values()],
        index=pd.DatetimeIndex([pd.Timestamp(f"{mo}-01") for mo in added], freq="MS"),
    )
    series = pd.concat([base, extra])
    series.index.freq = "MS"
    fitted = ARIMA(np.log(series), order=tuple(bundle["order"]), trend="t").fit()

    history = dict(bundle["history"])
    for mo, v in extra.items():
        history[f"{mo:%Y-%m}"] = round(float(v), 2)
    return {
        **bundle,
        "results": fitted,
        "last_month": f"{series.index[-1]:%Y-%m}",
        "last_price": float(series.iloc[-1]),
        "history": history,
        "base_last_month": base_last,
        "base_endog": endog,
        "bnm_months": list(added.keys()),
        "bnm_ratio": round(ratio, 4),
        "refitted_at": datetime.now().isoformat(timespec="seconds"),
    }


def start_background_updates(models: dict, interval_hours: float = 24):
    """Refreshes models['gold'] now and once a day, without blocking the service."""
    if os.environ.get("GOLD_AUTO_UPDATE", "on").lower() == "off" or "gold" not in models:
        return

    def loop():
        while True:
            try:
                updated = extend_bundle(models["gold"])
                if updated:
                    models["gold"] = updated
                    print(
                        f"[ML] gold model refitted with Bank Negara months {updated['bnm_months']} "
                        f"(Kijang Emas / training ratio {updated['bnm_ratio']}); data now to {updated['last_month']}"
                    )
            except Exception as exc:  # network down, BNM format change: keep the current model
                print(f"[ML] gold auto-update skipped: {exc}")
            time.sleep(interval_hours * 3600)

    threading.Thread(target=loop, name="gold-update", daemon=True).start()
