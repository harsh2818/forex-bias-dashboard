"""Fetch live market data via Yahoo Finance chart API (no API key)."""

import json
import urllib.parse
import urllib.request
from datetime import datetime, timezone

YAHOO_CHART = "https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?interval=1d&range=3mo"

SYMBOLS = {
    "dxy": "DX-Y.NYB",
    "vix": "^VIX",
    "gold": "GC=F",
    "crude": "CL=F",
    "us10y": "^TNX",
    "spx": "^GSPC",
    "eurusd": "EURUSD=X",
    "gbpusd": "GBPUSD=X",
    "usdjpy": "USDJPY=X",
    "usdchf": "USDCHF=X",
    "usdcad": "USDCAD=X",
    "audusd": "AUDUSD=X",
    "nzdusd": "NZDUSD=X",
}


def _fetch_series(symbol: str, range_: str = "3mo") -> list[tuple[int, float]]:
    url = YAHOO_CHART.format(symbol=urllib.parse.quote(symbol)).replace("range=3mo", f"range={range_}")
    req = urllib.request.Request(url, headers={"User-Agent": "ForexBiasPro/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read())

    result = data.get("chart", {}).get("result")
    if not result:
        return []

    timestamps = result[0].get("timestamp") or []
    closes = result[0]["indicators"]["quote"][0].get("close") or []
    out = []
    for ts, c in zip(timestamps, closes):
        if c is not None:
            out.append((ts, float(c)))
    return out


def _metric_from_series(series: list[tuple[int, float]], pct_decimals: int = 2) -> dict:
    if len(series) < 2:
        return {"value": 0, "change": 0, "pct": 0, "weekly": 0, "series": []}
    values = [v for _, v in series]
    value = values[-1]
    prev = values[-2]
    change = round(value - prev, pct_decimals)
    pct = round((change / prev) * 100, 2) if prev else 0
    week_ago = values[-6] if len(values) >= 6 else values[0]
    weekly = round(((value - week_ago) / week_ago) * 100, 2) if week_ago else 0
    return {
        "value": round(value, pct_decimals),
        "change": change,
        "pct": pct,
        "weekly": weekly,
        "series": values[-30:],
    }


def _pearson(a: list[float], b: list[float]) -> float:
    n = min(len(a), len(b))
    if n < 5:
        return 0.0
    a, b = a[-n:], b[-n:]
    ma, mb = sum(a) / n, sum(b) / n
    num = sum((x - ma) * (y - mb) for x, y in zip(a, b))
    da = sum((x - ma) ** 2 for x in a) ** 0.5
    db = sum((y - mb) ** 2 for y in b) ** 0.5
    return round(num / (da * db), 2) if da and db else 0.0


def fetch_market_data() -> dict:
    raw = {}
    for key, sym in SYMBOLS.items():
        try:
            raw[key] = _fetch_series(sym)
        except Exception as e:
            print(f"Warning: failed to fetch {key} ({sym}): {e}")
            raw[key] = []

    dxy = _metric_from_series(raw.get("dxy", []), 2)
    vix = _metric_from_series(raw.get("vix", []), 2)
    gold = _metric_from_series(raw.get("gold", []), 1)
    crude = _metric_from_series(raw.get("crude", []), 2)
    us10y = _metric_from_series(raw.get("us10y", []), 2)
    spx = _metric_from_series(raw.get("spx", []), 2)

    fx = {}
    for pair in ("eurusd", "gbpusd", "usdjpy", "usdchf", "usdcad", "audusd", "nzdusd"):
        fx[pair] = _metric_from_series(raw.get(pair, []), 4 if pair != "usdjpy" else 2)

    risk = 50
    if vix["value"]:
        if vix["value"] < 15:
            risk = 75
        elif vix["value"] < 20:
            risk = 65
        elif vix["value"] < 25:
            risk = 50
        elif vix["value"] < 30:
            risk = 35
        else:
            risk = 20
    if spx["pct"] > 0.5:
        risk = min(100, risk + 10)
    elif spx["pct"] < -0.5:
        risk = max(0, risk - 10)

    dxy_s = dxy["series"]
    gold_s = gold["series"]
    spx_s = spx["series"]
    crude_s = crude["series"]
    jpy_s = fx.get("usdjpy", {}).get("series", [])

    intermarket = {
        "goldUsd": {"gold": gold_s, "dxy": dxy_s},
        "spxJpy": {"spx": spx_s, "usdjpy": jpy_s},
        "oilCad": {"crude": crude_s, "usdcad": fx.get("usdcad", {}).get("series", [])},
        "bonds": {"us10y": us10y["series"], "tnx_proxy": us10y["series"]},
        "correlations": _build_correlations(fx, dxy_s, gold_s, crude_s, spx_s),
    }

    return {
        "metrics": {
            "dxy": {k: v for k, v in dxy.items() if k != "series"},
            "vix": {k: v for k, v in vix.items() if k != "series"},
            "gold": {k: v for k, v in gold.items() if k != "series"},
            "crude": {k: v for k, v in crude.items() if k != "series"},
            "us10y": {k: v for k, v in us10y.items() if k != "series"},
            "fedRate": 5.25,
            "riskSentiment": risk,
        },
        "fx": fx,
        "intermarket": intermarket,
        "fetchedAt": datetime.now(timezone.utc).isoformat(),
    }


def _build_correlations(fx, dxy_s, gold_s, crude_s, spx_s) -> list[dict]:
    pairs = [
        ("EUR/USD", fx.get("eurusd", {}).get("series", []), dxy_s, gold_s, crude_s, spx_s),
        ("USD/JPY", fx.get("usdjpy", {}).get("series", []), dxy_s, gold_s, crude_s, spx_s),
        ("USD/CAD", fx.get("usdcad", {}).get("series", []), dxy_s, gold_s, crude_s, spx_s),
        ("AUD/USD", fx.get("audusd", {}).get("series", []), dxy_s, gold_s, crude_s, spx_s),
    ]
    rows = []
    for name, series, dxy, gold, oil, spx in pairs:
        if len(series) < 10:
            continue
        rows.append({
            "pair": name,
            "dxy": _pearson(series, dxy),
            "gold": _pearson(series, gold),
            "oil": _pearson(series, oil),
            "spx": _pearson(series, spx),
        })
    return rows
