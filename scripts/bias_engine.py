"""Compute multi-timeframe bias scores and pair recommendations."""

CENTRAL_BANKS = [
    {"bank": "Federal Reserve", "currency": "USD", "rate": 5.25, "stance": "neutral", "next": "Next FOMC", "inflation": 3.4, "gdp": 2.8, "unemployment": 3.9, "color": "#3b82f6"},
    {"bank": "ECB", "currency": "EUR", "rate": 3.50, "stance": "dovish", "next": "Next ECB", "inflation": 2.4, "gdp": 0.6, "unemployment": 6.5, "color": "#6366f1"},
    {"bank": "Bank of England", "currency": "GBP", "rate": 5.00, "stance": "neutral", "next": "Next BOE", "inflation": 3.2, "gdp": 0.7, "unemployment": 4.3, "color": "#a855f7"},
    {"bank": "Bank of Japan", "currency": "JPY", "rate": 0.50, "stance": "hawkish", "next": "Next BOJ", "inflation": 2.8, "gdp": 1.1, "unemployment": 2.5, "color": "#ef4444"},
    {"bank": "SNB", "currency": "CHF", "rate": 1.50, "stance": "dovish", "next": "Next SNB", "inflation": 1.0, "gdp": 0.5, "unemployment": 2.5, "color": "#14b8a6"},
    {"bank": "Bank of Canada", "currency": "CAD", "rate": 4.75, "stance": "dovish", "next": "Next BOC", "inflation": 2.9, "gdp": 1.2, "unemployment": 6.2, "color": "#f97316"},
    {"bank": "RBA", "currency": "AUD", "rate": 4.10, "stance": "neutral", "next": "Next RBA", "inflation": 3.6, "gdp": 1.5, "unemployment": 4.1, "color": "#22c55e"},
    {"bank": "RBNZ", "currency": "NZD", "rate": 5.25, "stance": "dovish", "next": "Next RBNZ", "inflation": 4.0, "gdp": 0.2, "unemployment": 4.4, "color": "#eab308"},
]

FX_PAIR_MAP = {
    "EUR": "eurusd", "GBP": "gbpusd", "JPY": "usdjpy",
    "CHF": "usdchf", "CAD": "usdcad", "AUD": "audusd", "NZD": "nzdusd",
}


def _clamp_score(v: float) -> int:
    return max(-2, min(2, round(v)))


def _momentum_score(series: list[float]) -> int:
    if len(series) < 5:
        return 0
    short = series[-1] - series[-3]
    medium = series[-1] - series[-5]
    score = 0
    if short > 0:
        score += 1
    elif short < 0:
        score -= 1
    if medium > 0:
        score += 1
    elif medium < 0:
        score -= 1
    return _clamp_score(score / 2)


def _cot_bias(cot: dict) -> tuple[int, str]:
    idx = cot.get("cotIndex", 50)
    net = cot.get("net", 0)
    chg = cot.get("chg", 0)
    if idx >= 85:
        sig = "extreme long"
        score = 1
    elif idx >= 65 and net > 0:
        sig = "bull"
        score = 2 if chg > 0 else 1
    elif idx <= 15:
        sig = "extreme short"
        score = -1
    elif idx <= 35 and net < 0:
        sig = "bear"
        score = -2 if chg < 0 else -1
    else:
        sig = "neutral"
        score = 1 if chg > 0 else -1 if chg < 0 else 0
    return score, sig


def _macro_score(cur: str, banks: list[dict]) -> tuple[float, list[str]]:
    usd = next(b for b in banks if b["currency"] == "USD")
    cb = next((b for b in banks if b["currency"] == cur), None)
    if not cb or cur == "USD":
        spread = 0
        drivers = ["Benchmark currency", "Global reserve status"]
        base = 7.5
    else:
        spread = cb["rate"] - usd["rate"]
        drivers = []
        if spread > 0.5:
            drivers.append(f"Rate +{spread:.2f}% vs USD")
        elif spread < -0.5:
            drivers.append(f"Rate {spread:.2f}% vs USD")
        if cb["inflation"] > cb.get("target", 2.5) + 0.5:
            drivers.append("Above-target inflation")
        if cb["gdp"] < 1:
            drivers.append("Weak GDP growth")
        base = 5.0 + spread * 0.4 + (1 if cb["stance"] == "hawkish" else -0.5 if cb["stance"] == "dovish" else 0)

    return round(max(1, min(10, base)), 1), drivers[:3]


def compute_bias(cot_data: dict, market_data: dict) -> dict:
    cot = cot_data.get("cot", {})
    fx = market_data.get("fx", {})
    banks = CENTRAL_BANKS
    bias = {}

    for cb in banks:
        cur = cb["currency"]
        cot_row = cot.get(cur, {}) if cur != "USD" else {}
        fx_key = FX_PAIR_MAP.get(cur)
        series = fx.get(fx_key, {}).get("series", []) if fx_key else market_data.get("metrics", {}).get("dxy", {}).get("series", [])

        if cur == "USD":
            inv_series = [-x for x in (market_data.get("intermarket", {}).get("goldUsd", {}).get("dxy", []) or [])]
            daily = _momentum_score(inv_series) if inv_series else 0
        elif cur in ("JPY", "CHF", "CAD"):
            daily = -_momentum_score(series)
        else:
            daily = _momentum_score(series)

        cot_score, cot_sig = _cot_bias(cot_row) if cot_row else (0, "n/a")
        macro, drivers = _macro_score(cur, banks)

        if cot_row:
            drivers = drivers + [f"COT index {cot_row.get('cotIndex', 50)}", f"Lev funds {cot_row.get('signal', 'neutral')}"]
        drivers = list(dict.fromkeys(drivers))[:3]

        weekly = _clamp_score(cot_score * 0.6 + daily * 0.4)
        short_term = _clamp_score(cot_score * 0.5 + (1 if macro > 6 else -1 if macro < 4 else 0))
        long_term = _clamp_score((macro - 5) / 2)

        bias[cur] = {
            "daily": daily,
            "weekly": weekly,
            "shortTerm": short_term,
            "longTerm": long_term,
            "cotSignal": cot_sig if cur != "USD" else "inverse pairs",
            "macroScore": macro,
            "drivers": drivers,
        }

    return bias


def _pair_price(base: str, quote: str, fx: dict) -> float | None:
    def rate(cur: str) -> float | None:
        key = FX_PAIR_MAP.get(cur)
        if not key or key not in fx:
            return None
        return fx[key].get("value")

    b, q = rate(base), rate(quote)
    if base == "USD" and q:
        return 1 / q if q else None
    if quote == "USD" and b:
        return b
    if b and q:
        return b / q
    return None


def _atr_levels(series: list[float], direction: str) -> tuple[str, str, str]:
    if len(series) < 5:
        return "—", "—", "—"
    price = series[-1]
    atr = sum(abs(series[i] - series[i - 1]) for i in range(-5, 0)) / 5
    if direction == "long":
        return f"{price:.4f}", f"{price - atr * 1.5:.4f}", f"{price + atr * 3:.4f}"
    return f"{price:.4f}", f"{price + atr * 1.5:.4f}", f"{price - atr * 3:.4f}"


def compute_pair_recommendations(bias: dict, cot: dict, fx: dict, tf: str) -> list[dict]:
    majors = ["USD", "EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "NZD"]
    tf_key = {"daily": "daily", "weekly": "weekly", "shortterm": "shortTerm", "longterm": "longTerm"}[tf]
    candidates = []

    for i, base in enumerate(majors):
        for quote in majors[i + 1:]:
            if base == quote:
                continue
            b_score = bias[base][tf_key]
            q_score = bias[quote][tf_key]
            diff = b_score - q_score
            if abs(diff) < 1:
                continue
            direction = "long" if diff > 0 else "short"
            pair = f"{base}/{quote}" if direction == "long" else f"{quote}/{base}"
            long_cur, short_cur = (base, quote) if direction == "long" else (quote, base)

            confs = []
            if cot.get(long_cur):
                confs.append(f"{long_cur} COT {cot[long_cur].get('signal', 'neutral')}")
            if cot.get(short_cur):
                confs.append(f"{short_cur} COT {cot[short_cur].get('signal', 'neutral')}")
            confs.append(f"{long_cur} {tf_key} bias +{bias[long_cur][tf_key]}")
            confs.append(f"Macro score {bias[long_cur]['macroScore']}/10")

            score = min(100, 50 + abs(diff) * 15 + abs(bias[long_cur]["macroScore"] - bias[short_cur]["macroScore"]) * 3)
            if cot.get(long_cur, {}).get("cotIndex", 50) > 70:
                score += 5
            if cot.get(short_cur, {}).get("cotIndex", 50) < 30:
                score += 5

            series_key = FX_PAIR_MAP.get(long_cur if quote == "USD" else quote if base == "USD" else long_cur)
            series = fx.get(series_key, {}).get("series", [])
            entry, sl, tp = _atr_levels(series, direction)

            candidates.append({
                "pair": pair,
                "dir": direction,
                "score": round(min(100, score)),
                "entry": entry,
                "sl": sl,
                "tp": tp,
                "confs": confs[:4],
            })

    candidates.sort(key=lambda x: x["score"], reverse=True)
    return candidates[:5]


def build_cme_from_cot(cot: dict) -> list[dict]:
    pair_map = [
        ("EUR/USD", "EUR"), ("GBP/USD", "GBP"), ("USD/JPY", "JPY"),
        ("USD/CHF", "CHF"), ("USD/CAD", "CAD"), ("AUD/USD", "AUD"), ("NZD/USD", "NZD"),
    ]
    out = []
    for pair, cur in pair_map:
        c = cot.get(cur, {})
        oi = c.get("oi", 100000)
        chg = c.get("chg", 0)
        pcr = round(0.85 + (0.05 if c.get("net", 0) < 0 else -0.05), 2)
        out.append({
            "pair": pair,
            "oi": oi,
            "oiChg": chg * 10,
            "vol": int(oi * 0.55),
            "pcr": pcr,
            "maxPain": 0,
        })
    return out
