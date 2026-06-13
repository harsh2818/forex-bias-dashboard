"""Fetch OHLC bars for backtesting (Yahoo Finance chart API)."""

import json
import urllib.parse
import urllib.request
from dataclasses import dataclass

YAHOO = "https://query1.finance.yahoo.com/v8/finance/chart/{symbol}"


@dataclass
class Bar:
    ts: int
    open: float
    high: float
    low: float
    close: float


def fetch_bars(symbol: str, interval: str = "15m", range_: str = "60d") -> list[Bar]:
    params = urllib.parse.urlencode({"interval": interval, "range": range_})
    url = f"{YAHOO.format(symbol=urllib.parse.quote(symbol))}?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "ForexBiasPro/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read())

    result = data.get("chart", {}).get("result")
    if not result:
        raise RuntimeError(f"No data for {symbol}")

    r = result[0]
    ts = r.get("timestamp") or []
    q = r["indicators"]["quote"][0]
    bars = []
    for i, t in enumerate(ts):
        o, h, l, c = q["open"][i], q["high"][i], q["low"][i], q["close"][i]
        if None in (o, h, l, c):
            continue
        bars.append(Bar(int(t), float(o), float(h), float(l), float(c)))
    return bars
