"""
XAUUSD SMC Strategy — Liquidity Sweep → BOS + FVG → Fib 0.618

Refined rules (long-only, fib low → high):
  0     = BOS origin (impulse low)
  1     = impulse high
  Entry = 0.618 retracement (limit)
  SL    = below 0 (origin − buffer)
  TP    = 1.272 extension (high + 0.272 × range) — profit mirror of reel −0.272
"""

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Literal

Side = Literal["long", "short"]


@dataclass
class Params:
    swing_left: int = 5
    swing_right: int = 5
    sweep_atr_mult: float = 0.25       # min penetration beyond swing
    min_impulse_atr: float = 1.0       # min impulse size
    bos_lookforward: int = 24          # bars after sweep to find BOS (~6h)
    entry_wait_bars: int = 20          # bars to wait for 0.618 fill
    max_hold_bars: int = 96            # max 24h on 15m
    atr_period: int = 14
    fvg_min_atr: float = 0.08          # min FVG gap as fraction of ATR
    sl_atr_buffer: float = 0.15        # SL buffer below origin
    spread: float = 0.40               # XAUUSD spread in price ($)
    session_utc: tuple[tuple[int, int], ...] = ((7, 16), (13, 21))
    htf_required: bool = True
    max_consecutive_losses: int = 2
    max_losses_per_day: int = 2
    pause_bars_after_losses: int = 64    # ~16h on 15m after hitting loss limit


@dataclass
class Trade:
    side: Side
    entry_time: str
    entry: float
    sl: float
    tp: float
    exit_time: str = ""
    exit: float = 0.0
    pips: float = 0.0
    result: str = ""
    dir: str = "long"


def _atr(bars, i, period: int) -> float:
    if i < period:
        return bars[i].high - bars[i].low
    trs = []
    for j in range(i - period + 1, i + 1):
        h, l = bars[j].high, bars[j].low
        pc = bars[j - 1].close if j > 0 else bars[j].open
        trs.append(max(h - l, abs(h - pc), abs(l - pc)))
    return sum(trs) / len(trs)


def _in_session(ts: int, sessions: tuple) -> bool:
    h = datetime.fromtimestamp(ts, tz=timezone.utc).hour
    return any(start <= h < end for start, end in sessions)


def _swing_lows(bars, left: int, right: int) -> dict[int, float]:
    out = {}
    for i in range(left, len(bars) - right):
        lv = bars[i].low
        if all(lv < bars[j].low for j in range(i - left, i)) and all(
            lv <= bars[j].low for j in range(i + 1, i + right + 1)
        ):
            out[i] = lv
    return out


def _swing_highs(bars, left: int, right: int) -> dict[int, float]:
    out = {}
    for i in range(left, len(bars) - right):
        hv = bars[i].high
        if all(hv > bars[j].high for j in range(i - left, i)) and all(
            hv >= bars[j].high for j in range(i + 1, i + right + 1)
        ):
            out[i] = hv
    return out


def _bullish_fvg(bars, i: int, min_gap: float) -> bool:
    if i < 2:
        return False
    gap = bars[i].low - bars[i - 2].high
    return gap >= min_gap


def _find_sweep_long(bars, swing_lows: dict, i: int, atr: float, p: Params) -> int | None:
    """Bearish liquidity sweep → setup for bullish reversal. Returns swing index."""
    keys = [k for k in swing_lows if k < i - 3]
    if not keys:
        return None
    s_idx = keys[-1]
    level = swing_lows[s_idx]
    pen = p.sweep_atr_mult * atr
    if bars[i].low < level - pen:
        # rejection: close back above level OR next 2 bars recover
        if bars[i].close > level or (i + 1 < len(bars) and bars[i + 1].close > level):
            return s_idx
    return None


def _find_bos_long(bars, swing_highs: dict, from_i: int, to_i: int, after: int) -> int | None:
    highs = [(k, v) for k, v in swing_highs.items() if after < k < from_i]
    if not highs:
        return None
    _, struct_high = highs[-1]
    for j in range(from_i, min(to_i, len(bars))):
        if bars[j].close > struct_high:
            return j
    return None


def ema(values: list[float], period: int) -> list[float]:
    if not values:
        return []
    k = 2 / (period + 1)
    out = [values[0]]
    for v in values[1:]:
        out.append(v * k + out[-1] * (1 - k))
    return out


def htf_bullish(bars_15m, i: int, bars_1h, ema_period: int = 50) -> bool:
    """15m bar i must align with 1h close above EMA50."""
    if not bars_1h:
        return True
    ts = bars_15m[i].ts
    h1 = [b for b in bars_1h if b.ts <= ts]
    if len(h1) < ema_period + 2:
        return True
    closes = [b.close for b in h1]
    e = ema(closes, ema_period)
    return closes[-1] > e[-1]


def run_backtest(bars, p: Params | None = None, bars_1h=None) -> dict:
    p = p or Params()
    swing_lows = _swing_lows(bars, p.swing_left, p.swing_right)
    swing_highs = _swing_highs(bars, p.swing_left, p.swing_right)

    trades: list[Trade] = []
    equity = [0.0]
    i = p.swing_left + p.atr_period + 5
    last_exit = -1
    consecutive_losses = 0
    pause_until = -1
    daily_losses: dict[str, int] = {}

    while i < len(bars) - p.max_hold_bars - 5:
        if i <= last_exit or i <= pause_until:
            i += 1
            continue
        if not _in_session(bars[i].ts, p.session_utc):
            i += 1
            continue
        if p.htf_required and not htf_bullish(bars, i, bars_1h):
            i += 1
            continue

        day = datetime.fromtimestamp(bars[i].ts, tz=timezone.utc).strftime("%Y-%m-%d")
        if daily_losses.get(day, 0) >= p.max_losses_per_day:
            i += 1
            continue

        atr = _atr(bars, i, p.atr_period)
        sweep_at = _find_sweep_long(bars, swing_lows, i, atr, p)
        if sweep_at is None:
            i += 1
            continue

        bos_i = _find_bos_long(bars, swing_highs, i + 1, i + 1 + p.bos_lookforward, sweep_at)
        if bos_i is None:
            i += 1
            continue

        # impulse leg: low from sweep area to high at/after BOS
        impulse_start = min(j for j in range(sweep_at, bos_i + 1) if bars[j].low == min(bars[k].low for k in range(sweep_at, bos_i + 1)))
        impulse_low = min(bars[k].low for k in range(impulse_start, bos_i + 1))
        impulse_high = max(bars[k].high for k in range(impulse_start, bos_i + 8))
        rng = impulse_high - impulse_low
        if rng < p.min_impulse_atr * atr:
            i += 1
            continue

        # FVG in impulse window
        fvg_ok = any(
            _bullish_fvg(bars, j, p.fvg_min_atr * atr)
            for j in range(bos_i, min(bos_i + 8, len(bars)))
        )
        if not fvg_ok:
            i += 1
            continue

        fib0 = impulse_low
        fib1 = impulse_high
        # OTE: 0.618 retracement from impulse HIGH ( = golden pocket on low→high fib )
        entry = fib1 - 0.618 * rng
        sl = fib0 - p.sl_atr_buffer * atr
        tp = fib1 + 0.272 * rng  # 1.272 extension above high

        risk = entry - sl
        reward = tp - entry
        if risk <= 0 or reward / risk < 1.5:
            i += 1
            continue

        # wait for limit fill
        filled = None
        for j in range(bos_i + 1, min(bos_i + 1 + p.entry_wait_bars, len(bars))):
            if bars[j].low <= entry <= bars[j].high:
                filled = j
                break
        if filled is None:
            i = bos_i + 1
            continue

        # simulate trade forward (move SL to breakeven after 1R)
        exit_price = entry
        exit_time = bars[filled].ts
        outcome = "open"
        be_active = False
        risk1 = entry - sl
        for j in range(filled + 1, min(filled + 1 + p.max_hold_bars, len(bars))):
            if not be_active and bars[j].high >= entry + risk1:
                sl = entry + p.spread / 2
                be_active = True
            if bars[j].low <= sl:
                exit_price = sl - p.spread / 2
                exit_time = bars[j].ts
                outcome = "loss"
                break
            if bars[j].high >= tp:
                exit_price = tp - p.spread / 2
                exit_time = bars[j].ts
                outcome = "win"
                break
        else:
            exit_price = bars[min(filled + p.max_hold_bars, len(bars) - 1)].close
            exit_time = bars[min(filled + p.max_hold_bars, len(bars) - 1)].ts
            outcome = "timeout"

        pnl = (exit_price - entry - p.spread) * 10  # ~$10 per $1 move per 0.1 lot proxy → pips in $0.10 units
        pnl_pips = round((exit_price - entry - p.spread) / 0.10, 1)  # 1 pip ≈ $0.10 on gold

        t = Trade(
            side="long",
            dir="long",
            entry_time=datetime.fromtimestamp(bars[filled].ts, tz=timezone.utc).strftime("%Y-%m-%d %H:%M"),
            entry=round(entry, 2),
            sl=round(sl, 2),
            tp=round(tp, 2),
            exit_time=datetime.fromtimestamp(exit_time, tz=timezone.utc).strftime("%Y-%m-%d %H:%M"),
            exit=round(exit_price, 2),
            pips=pnl_pips,
            result=outcome,
        )
        trades.append(t)
        equity.append(equity[-1] + pnl_pips)
        last_exit = filled + p.max_hold_bars

        if pnl_pips <= 0:
            consecutive_losses += 1
            daily_losses[day] = daily_losses.get(day, 0) + 1
            if consecutive_losses >= p.max_consecutive_losses:
                pause_until = last_exit + p.pause_bars_after_losses
                consecutive_losses = 0
        else:
            consecutive_losses = 0

        i = last_exit + 1

    meta = {
        "filters": {
            "htf_ema50": p.htf_required,
            "session": list(p.session_utc),
            "maxConsecutiveLosses": p.max_consecutive_losses,
            "maxLossesPerDay": p.max_losses_per_day,
        }
    }
    result = _summarize(trades, equity, bars)
    result["meta"] = meta
    return result


def _summarize(trades: list[Trade], equity: list[float], bars) -> dict:
    if not trades:
        return {
            "summary": {
                "totalTrades": 0, "winRate": 0, "netPips": 0, "profitFactor": 0,
                "maxDrawdownPips": 0, "avgRR": 0, "equity": [0], "monthlyReturns": [],
                "trades": [], "period": _period(bars), "note": "No setups found — relax filters or more data",
            }
        }

    wins = [t for t in trades if t.pips > 0]
    losses = [t for t in trades if t.pips <= 0]
    gross_win = sum(t.pips for t in wins) or 0
    gross_loss = abs(sum(t.pips for t in losses)) or 1
    pf = round(gross_win / gross_loss, 2)

    peak = 0
    dd = 0
    for e in equity:
        peak = max(peak, e)
        dd = max(dd, peak - e)

    return {
        "summary": {
            "totalTrades": len(trades),
            "winRate": round(100 * len(wins) / len(trades), 1),
            "netPips": round(sum(t.pips for t in trades), 1),
            "profitFactor": pf,
            "maxDrawdownPips": round(dd, 1),
            "avgRR": round(gross_win / max(len(wins), 1) / (gross_loss / max(len(losses), 1)), 2),
            "equity": [round(e, 1) for e in equity],
            "monthlyReturns": _monthly(trades),
            "trades": [
                {
                    "date": t.entry_time, "dir": t.dir, "entry": t.entry, "exit": t.exit,
                    "sl": t.sl, "tp": t.tp, "pips": t.pips, "result": t.result,
                }
                for t in trades
            ],
            "period": _period(bars),
        }
    }


def _period(bars) -> str:
    if not bars:
        return "—"
    a = datetime.fromtimestamp(bars[0].ts, tz=timezone.utc).strftime("%Y-%m-%d")
    b = datetime.fromtimestamp(bars[-1].ts, tz=timezone.utc).strftime("%Y-%m-%d")
    return f"{a} → {b}"


def _monthly(trades: list[Trade]) -> list[dict]:
    buckets: dict[str, float] = {}
    for t in trades:
        m = t.entry_time[:7]
        buckets[m] = buckets.get(m, 0) + t.pips
    return [{"month": k, "pips": round(v, 1)} for k, v in sorted(buckets.items())]
