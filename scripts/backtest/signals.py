"""Shared signal detection for backtest + paper trading."""

from dataclasses import dataclass
from datetime import datetime, timezone

from xau_smc_strategy import (
    Params,
    Trade,
    _atr,
    _bullish_fvg,
    _find_bos_long,
    _find_sweep_long,
    _in_session,
    _swing_highs,
    _swing_lows,
    htf_bullish,
)


@dataclass
class Signal:
    bar_index: int
    entry: float
    sl: float
    tp: float
    impulse_low: float
    impulse_high: float
    time: str


def paper_params() -> Params:
    """Tuned filters for paper phase — HTF + London/NY + loss discipline."""
    return Params(
        session_utc=((7, 16), (13, 21)),
        htf_required=True,
        max_consecutive_losses=2,
        max_losses_per_day=2,
        pause_bars_after_losses=64,
    )


def baseline_params() -> Params:
    """Original looser backtest for comparison."""
    return Params(
        session_utc=((7, 16), (13, 21)),
        htf_required=False,
        max_consecutive_losses=999,
        max_losses_per_day=999,
        pause_bars_after_losses=0,
    )


def detect_signal_at(bars, i: int, p: Params, bars_1h, swing_lows, swing_highs) -> Signal | None:
    if not _in_session(bars[i].ts, p.session_utc):
        return None
    if p.htf_required and not htf_bullish(bars, i, bars_1h):
        return None

    atr = _atr(bars, i, p.atr_period)
    sweep_at = _find_sweep_long(bars, swing_lows, i, atr, p)
    if sweep_at is None:
        return None

    bos_i = _find_bos_long(bars, swing_highs, i + 1, i + 1 + p.bos_lookforward, sweep_at)
    if bos_i is None:
        return None

    impulse_low = min(bars[k].low for k in range(sweep_at, bos_i + 1))
    impulse_high = max(bars[k].high for k in range(sweep_at, min(bos_i + 8, len(bars))))
    rng = impulse_high - impulse_low
    if rng < p.min_impulse_atr * atr:
        return None

    if not any(
        _bullish_fvg(bars, j, p.fvg_min_atr * atr)
        for j in range(bos_i, min(bos_i + 8, len(bars)))
    ):
        return None

    entry = impulse_high - 0.618 * rng
    sl = impulse_low - p.sl_atr_buffer * atr
    tp = impulse_high + 0.272 * rng
    risk, reward = entry - sl, tp - entry
    if risk <= 0 or reward / risk < 1.5:
        return None

    return Signal(
        bar_index=bos_i,
        entry=round(entry, 2),
        sl=round(sl, 2),
        tp=round(tp, 2),
        impulse_low=round(impulse_low, 2),
        impulse_high=round(impulse_high, 2),
        time=datetime.fromtimestamp(bars[bos_i].ts, tz=timezone.utc).strftime("%Y-%m-%d %H:%M"),
    )


def scan_recent_signals(bars, p: Params, bars_1h, lookback: int = 30) -> list[Signal]:
    swing_lows = _swing_lows(bars, p.swing_left, p.swing_right)
    swing_highs = _swing_highs(bars, p.swing_left, p.swing_right)
    start = max(p.swing_left + p.atr_period + 5, len(bars) - lookback)
    found: list[Signal] = []
    seen = set()
    for i in range(start, len(bars)):
        sig = detect_signal_at(bars, i, p, bars_1h, swing_lows, swing_highs)
        if sig and sig.time not in seen:
            seen.add(sig.time)
            found.append(sig)
    return found
