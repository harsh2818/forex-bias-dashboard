#!/usr/bin/env python3
"""Build data.json — single source of truth for ForexBias Pro dashboard."""

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from bias_engine import (  # noqa: E402
    CENTRAL_BANKS,
    build_cme_from_cot,
    compute_bias,
    compute_pair_recommendations,
)
from cot_fetcher import fetch_cot_data  # noqa: E402
from market_fetcher import fetch_market_data  # noqa: E402

GEO_POLITICAL = [
    {"title": "US-China Trade Tensions", "risk": "high-risk", "impact": "AUD, NZD bearish | Safe havens JPY/CHF bid", "desc": "Tariff uncertainty dampens commodity demand and risk appetite."},
    {"title": "Middle East Conflict", "risk": "high-risk", "impact": "Oil spike risk | USD, CHF, Gold safe haven bid", "desc": "Geopolitical premium supports oil and safe-haven flows."},
    {"title": "BOJ Intervention Risk", "risk": "medium-risk", "impact": "JPY volatility — watch 160 on USD/JPY", "desc": "Ministry of Finance may intervene at extreme yen weakness."},
    {"title": "Eurozone Energy", "risk": "medium-risk", "impact": "EUR bearish on energy shock risk", "desc": "Energy dependency remains a structural EUR vulnerability."},
    {"title": "UK Fiscal Policy", "risk": "low-risk", "impact": "Mild GBP volatility on budget cycles", "desc": "Fiscal announcements can move gilt yields and GBP crosses."},
    {"title": "Canada Policy", "risk": "medium-risk", "impact": "CAD tied to oil and BOC guidance", "desc": "Oil price and rate path drive CAD sentiment."},
]

CME_RESOURCES = [
    {"name": "CME FX Futures Quotes", "desc": "Live quotes, settlements, and volume for all FX futures.", "url": "https://www.cmegroup.com/markets/fx.html"},
    {"name": "CME Direct", "desc": "Professional trading interface with real-time CME data.", "url": "https://www.cmedirect.com"},
    {"name": "COT Reports (CFTC)", "desc": "Weekly Commitments of Traders — disaggregated futures.", "url": "https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm"},
    {"name": "CME QuikStrike", "desc": "Options analytics, P&L calculator, scenario analysis.", "url": "https://www.cmegroup.com/tools-information/quikstrike.html"},
    {"name": "BIS Data Portal", "desc": "FX turnover and interbank statistics.", "url": "https://data.bis.org"},
]

OUTPUT = ROOT / "data.json"


def _macro_quick(banks: list, metrics: dict) -> list:
    usd = next(b for b in banks if b["currency"] == "USD")
    eur = next(b for b in banks if b["currency"] == "EUR")
    jpy = next(b for b in banks if b["currency"] == "JPY")
    return [
        {"label": "Fed-ECB Spread", "value": f"{eur['rate'] - usd['rate']:+.2f}%", "dir": "bull" if usd["rate"] > eur["rate"] else "bear", "note": "→ USD vs EUR carry"},
        {"label": "Fed-BOJ Spread", "value": f"{jpy['rate'] - usd['rate']:+.2f}%", "dir": "bull", "note": "→ USD/JPY carry differential"},
        {"label": "VIX", "value": str(metrics.get("vix", {}).get("value", "—")), "dir": "bull" if metrics.get("vix", {}).get("value", 20) < 20 else "bear", "note": "→ Risk sentiment gauge"},
        {"label": "DXY Weekly", "value": f"{metrics.get('dxy', {}).get('weekly', 0):+.2f}%", "dir": "bull" if metrics.get("dxy", {}).get("weekly", 0) > 0 else "bear", "note": "→ USD basket trend"},
        {"label": "US 10Y", "value": f"{metrics.get('us10y', {}).get('value', '—')}%", "dir": "bull" if metrics.get("us10y", {}).get("change", 0) > 0 else "bear", "note": "→ Yield-driven USD flows"},
        {"label": "Gold", "value": str(metrics.get("gold", {}).get("value", "—")), "dir": "bull" if metrics.get("gold", {}).get("change", 0) > 0 else "bear", "note": "→ Safe haven demand"},
    ]


def build() -> dict:
    print("Fetching CFTC COT data...")
    cot_data = fetch_cot_data()

    print("Fetching live market data...")
    market = fetch_market_data()

    print("Computing bias scores...")
    bias = compute_bias(cot_data, market)
    cot = cot_data["cot"]
    fx = market.get("fx", {})

    pair_recs = {
        tf: compute_pair_recommendations(bias, cot, fx, tf)
        for tf in ("daily", "weekly", "shortterm", "longterm")
    }

    cme = build_cme_from_cot(cot)
    for i, c in enumerate(cme):
        pair = c["pair"]
        key = {"EUR/USD": "eurusd", "GBP/USD": "gbpusd", "USD/JPY": "usdjpy",
               "USD/CHF": "usdchf", "USD/CAD": "usdcad", "AUD/USD": "audusd", "NZD/USD": "nzdusd"}.get(pair)
        if key and key in fx:
            c["maxPain"] = fx[key].get("value", 0)

    payload = {
        "meta": {
            "version": "2.0.0",
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "cotReportDate": cot_data.get("reportDate", ""),
            "sources": ["CFTC COT", "Yahoo Finance", "Computed Bias Engine"],
        },
        "metrics": market["metrics"],
        "cot": cot,
        "cotHistory": cot_data["cotHistory"],
        "centralBanks": CENTRAL_BANKS,
        "bias": bias,
        "pairRecs": pair_recs,
        "cme": cme,
        "geopolitical": GEO_POLITICAL,
        "events": _placeholder_events(),
        "cmeResources": CME_RESOURCES,
        "macroQuick": _macro_quick(CENTRAL_BANKS, market["metrics"]),
        "intermarket": market["intermarket"],
    }
    return payload


def _placeholder_events() -> list:
    """High-impact events template — replace with calendar API when key available."""
    return [
        {"day": "Mon", "time": "08:30 GMT", "title": "US Manufacturing PMI", "currency": "USD", "impact": "medium", "prev": "—", "forecast": "—"},
        {"day": "Tue", "time": "09:00 GMT", "title": "Eurozone CPI", "currency": "EUR", "impact": "high", "prev": "—", "forecast": "—"},
        {"day": "Wed", "time": "12:30 GMT", "title": "US CPI", "currency": "USD", "impact": "high", "prev": "—", "forecast": "—"},
        {"day": "Thu", "time": "12:15 GMT", "title": "ECB Rate Decision", "currency": "EUR", "impact": "high", "prev": "—", "forecast": "—"},
        {"day": "Fri", "time": "12:30 GMT", "title": "US NFP", "currency": "USD", "impact": "high", "prev": "—", "forecast": "—"},
    ]


def main():
    data = build()
    OUTPUT.write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(f"✅ Wrote {OUTPUT} ({OUTPUT.stat().st_size // 1024} KB)")
    print(f"   COT report date: {data['meta']['cotReportDate']}")
    print(f"   DXY: {data['metrics']['dxy']['value']} | VIX: {data['metrics']['vix']['value']}")


if __name__ == "__main__":
    main()
