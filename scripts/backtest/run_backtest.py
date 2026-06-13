#!/usr/bin/env python3
"""Run baseline + tuned backtests and write comparison for Strategy Lab."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts" / "backtest"))

from data_loader import fetch_bars
from signals import baseline_params, paper_params
from xau_smc_strategy import run_backtest

SYMBOL = "GC=F"
OUTPUT = ROOT / "strategies" / "results" / "smc-sweep-bos-fvg-fib.json"
BASELINE_OUT = ROOT / "strategies" / "results" / "smc-sweep-bos-fvg-fib-baseline.json"
REGISTRY = ROOT / "strategies" / "registry.json"


def _print_row(label: str, s: dict):
    print(f"  {label:10} trades={s['totalTrades']:3}  WR={s['winRate']:5.1f}%  "
          f"net={s['netPips']:+8.1f}  PF={s['profitFactor']:.2f}  DD={s['maxDrawdownPips']:.0f}")


def main():
    print("Fetching XAUUSD 15m + 1h data...")
    bars = fetch_bars(SYMBOL, interval="15m", range_="60d")
    bars_1h = fetch_bars(SYMBOL, interval="1h", range_="730d")
    print(f"  Loaded {len(bars)} x 15m, {len(bars_1h)} x 1h bars\n")

    baseline = run_backtest(bars, baseline_params(), bars_1h)["summary"]
    tuned = run_backtest(bars, paper_params(), bars_1h)

    print("Comparison:")
    _print_row("Baseline", baseline)
    _print_row("Tuned", tuned["summary"])
    print()

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "summary": tuned["summary"],
        "meta": tuned.get("meta", {}),
        "comparison": {"baseline": baseline, "tuned": tuned["summary"]},
    }
    OUTPUT.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    BASELINE_OUT.write_text(json.dumps({"summary": baseline}, indent=2), encoding="utf-8")
    print(f"  Wrote {OUTPUT}")
    _update_registry(tuned["summary"], baseline)


def _update_registry(tuned: dict, baseline: dict):
    if not REGISTRY.exists():
        return
    data = json.loads(REGISTRY.read_text())
    for st in data["strategies"]:
        if st["id"] != "smc-sweep-bos-fvg-fib":
            continue
        st["status"] = "paper"
        st["pair"] = "XAUUSD"
        st["backtest"] = {
            **{k: tuned[k] for k in ("netPips", "winRate", "maxDrawdownPips", "profitFactor", "totalTrades", "period", "equity")},
            "baseline": {
                "netPips": baseline["netPips"],
                "winRate": baseline["winRate"],
                "profitFactor": baseline["profitFactor"],
                "totalTrades": baseline["totalTrades"],
            },
            "note": "Tuned = NY session + 1H EMA50 + 2-loss pause",
        }
        st["rules"] = [
            "INSTRUMENT: XAUUSD · 15-minute chart",
            "SESSION: London 07–16 UTC + NY 13–21 UTC",
            "HTF: 1H close above EMA50 required",
            "RISK: Pause ~16h after 2 consecutive losses; max 2 losses/day",
            "1. SWEEP: Swing low taken + close back above",
            "2. BOS: Body close above prior swing high within 6h",
            "3. FVG: Bullish gap ≥0.08×ATR in impulse",
            "4. IMPULSE: ≥1.0×ATR displacement",
            "5. FIB low→high · ENTRY: OTE at high − 0.618×range",
            "6. STOP: Below origin − 0.15×ATR · breakeven at 1R",
            "7. TARGET: 1.272 extension · spread $0.40",
        ]
        if not st.get("paper"):
            st["paper"] = {"startedAt": "2026-06-13", "trades": 0, "pnlPips": 0, "openTrades": [], "closedTrades": []}
    data["meta"]["updatedAt"] = tuned.get("period", "")
    REGISTRY.write_text(json.dumps(data, indent=2), encoding="utf-8")
    print("  Updated registry.json")


if __name__ == "__main__":
    main()
