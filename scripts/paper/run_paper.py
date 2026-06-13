#!/usr/bin/env python3
"""Paper trading — scan XAUUSD, manage virtual positions, update Strategy Lab."""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts" / "backtest"))

from data_loader import fetch_bars
from signals import paper_params, scan_recent_signals

PAPER_FILE = ROOT / "strategies" / "paper_trades.json"
REGISTRY = ROOT / "strategies" / "registry.json"
STRATEGY_ID = "smc-sweep-bos-fvg-fib"


def _pips(entry: float, exit_: float, spread: float = 0.40) -> float:
    return round((exit_ - entry - spread) / 0.10, 1)


def _load_paper() -> dict:
    if PAPER_FILE.exists():
        return json.loads(PAPER_FILE.read_text())
    return {
        "updatedAt": None,
        "strategyId": STRATEGY_ID,
        "openTrades": [],
        "closedTrades": [],
        "log": [],
    }


def _update_open_trades(paper: dict, last_bar) -> None:
    still_open = []
    for t in paper["openTrades"]:
        hit_sl = last_bar.low <= t["sl"]
        hit_tp = last_bar.high >= t["tp"]
        if hit_sl or hit_tp:
            exit_p = t["sl"] if hit_sl else t["tp"]
            pnl = _pips(t["entry"], exit_p)
            t["status"] = "closed"
            t["exit"] = round(exit_p, 2)
            t["closedAt"] = datetime.fromtimestamp(last_bar.ts, tz=timezone.utc).strftime("%Y-%m-%d %H:%M")
            t["pnlPips"] = pnl
            t["result"] = "win" if pnl > 0 else "loss"
            paper["closedTrades"].append(t)
            paper["log"].append(f"{t['closedAt']} CLOSED {t['result']} {pnl:+.1f} pips @ {t['entry']}")
            print(f"  Closed: {t['result']} {pnl:+.1f} pips (entry {t['entry']})")
        else:
            t["markPrice"] = round(last_bar.close, 2)
            t["unrealizedPips"] = _pips(t["entry"], last_bar.close)
            still_open.append(t)
    paper["openTrades"] = still_open


def _maybe_add_signal(paper: dict, signals, bars) -> None:
    if paper["openTrades"] or not signals:
        return
    last = bars[-1]
    sig = signals[-1]
    if sig.bar_index < len(bars) - 12:
        return
    sig_key = f"{sig.time}_{sig.entry}"
    known = {t.get("signalKey") for t in paper["closedTrades"] + paper["openTrades"]}
    if sig_key in known:
        return
    if not (last.low <= sig.entry <= last.high):
        print(f"  Pending setup @ {sig.entry} (SL {sig.sl} TP {sig.tp}) — waiting for fill")
        return

    trade = {
        "signalKey": sig_key,
        "strategy": STRATEGY_ID,
        "pair": "XAUUSD",
        "openedAt": datetime.fromtimestamp(last.ts, tz=timezone.utc).strftime("%Y-%m-%d %H:%M"),
        "dir": "long",
        "entry": sig.entry,
        "sl": sig.sl,
        "tp": sig.tp,
        "status": "open",
        "pnlPips": None,
    }
    paper["openTrades"].append(trade)
    paper["log"].append(f"{trade['openedAt']} OPEN long @ {sig.entry} SL {sig.sl} TP {sig.tp}")
    print(f"  NEW paper trade: LONG @ {sig.entry} | SL {sig.sl} | TP {sig.tp}")


def _sync_registry(paper: dict) -> None:
    if not REGISTRY.exists():
        return
    data = json.loads(REGISTRY.read_text())
    for st in data["strategies"]:
        if st["id"] != STRATEGY_ID:
            continue
        closed = paper["closedTrades"]
        pnl = sum(t.get("pnlPips") or 0 for t in closed)
        st["status"] = "paper"
        st["paper"] = {
            "startedAt": st.get("paper", {}).get("startedAt", datetime.now(timezone.utc).strftime("%Y-%m-%d")),
            "trades": len(closed),
            "pnlPips": round(pnl, 1),
            "openTrades": paper["openTrades"],
            "closedTrades": closed[-20:],
            "lastScan": paper["updatedAt"],
        }
    REGISTRY.write_text(json.dumps(data, indent=2), encoding="utf-8")


def main():
    print("Paper trading scan — XAUUSD SMC (tuned filters, virtual only)")
    p = paper_params()
    bars = fetch_bars("GC=F", "15m", "60d")
    bars_1h = fetch_bars("GC=F", "1h", "730d")
    last = bars[-1]
    print(f"  Gold last: {last.close:.2f} @ {datetime.fromtimestamp(last.ts, tz=timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}")

    paper = _load_paper()
    _update_open_trades(paper, last)

    signals = scan_recent_signals(bars, p, bars_1h, lookback=40)
    _maybe_add_signal(paper, signals, bars)

    paper["updatedAt"] = datetime.now(timezone.utc).isoformat()
    PAPER_FILE.write_text(json.dumps(paper, indent=2), encoding="utf-8")
    _sync_registry(paper)

    open_n = len(paper["openTrades"])
    closed_n = len(paper["closedTrades"])
    pnl = sum(t.get("pnlPips") or 0 for t in paper["closedTrades"])
    print(f"  Open: {open_n} | Closed: {closed_n} | Virtual P&L: {pnl:+.1f} pips")
    print(f"  Wrote {PAPER_FILE}")


if __name__ == "__main__":
    main()
