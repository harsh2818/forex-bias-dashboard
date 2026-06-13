"""Fetch and parse CFTC disaggregated futures COT data."""

import csv
import io
import urllib.request
import zipfile
from datetime import datetime

CFTC_ZIP_URL = "https://www.cftc.gov/files/dea/history/fut_fin_txt_{year}.zip"

CURRENCY_MAP = {
    "EURO FX - CHICAGO MERCANTILE EXCHANGE": "EUR",
    "BRITISH POUND - CHICAGO MERCANTILE EXCHANGE": "GBP",
    "JAPANESE YEN - CHICAGO MERCANTILE EXCHANGE": "JPY",
    "SWISS FRANC - CHICAGO MERCANTILE EXCHANGE": "CHF",
    "CANADIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE": "CAD",
    "AUSTRALIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE": "AUD",
    "NEW ZEALAND DOLLAR - CHICAGO MERCANTILE EXCHANGE": "NZD",
}


def _download_cftc_csv(year: int) -> list[str]:
    url = CFTC_ZIP_URL.format(year=year)
    req = urllib.request.Request(url, headers={"User-Agent": "ForexBiasPro/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        zip_data = resp.read()
    with zipfile.ZipFile(io.BytesIO(zip_data)) as zf:
        name = zf.namelist()[0]
        with zf.open(name) as f:
            return [line.decode("utf-8") for line in f.readlines()]


def _parse_indices(header: list[str]) -> dict:
    def idx(name: str) -> int:
        return header.index(name)

    date_col = next(
        c for c in ("Report_Date_as_YYYY-MM-DD", "Report_Date_as_YYYY_MM_DD", "Report_Date_as_MM_DD_YYYY", "As_of_Date_In_Form_YYMMDD")
        if c in header
    )
    return {
        "market": idx("Market_and_Exchange_Names"),
        "date": idx(date_col),
        "lev_long": idx("Lev_Money_Positions_Long_All"),
        "lev_short": idx("Lev_Money_Positions_Short_All"),
        "am_long": idx("Asset_Mgr_Positions_Long_All"),
        "am_short": idx("Asset_Mgr_Positions_Short_All"),
        "dealer_long": idx("Dealer_Positions_Long_All"),
        "dealer_short": idx("Dealer_Positions_Short_All"),
        "oi": idx("Open_Interest_All"),
    }


def _percentile_rank(value: float, history: list[int]) -> int:
    if not history:
        return 50
    below = sum(1 for v in history if v < value)
    return round(100 * below / len(history))


def fetch_cot_data(year: int | None = None) -> dict:
    year = year or datetime.utcnow().year
    lines = _download_cftc_csv(year)
    reader = csv.reader(lines)
    header = next(reader)
    cols = _parse_indices(header)

    rows_by_currency: dict[str, list[dict]] = {c: [] for c in CURRENCY_MAP.values()}

    for row in reader:
        if not row or len(row) <= cols["market"]:
            continue
        market = row[cols["market"]].strip()
        if market not in CURRENCY_MAP:
            continue
        cur = CURRENCY_MAP[market]
        lev_net = int(row[cols["lev_long"]]) - int(row[cols["lev_short"]])
        am_net = int(row[cols["am_long"]]) - int(row[cols["am_short"]])
        comm_net = int(row[cols["dealer_long"]]) - int(row[cols["dealer_short"]])
        oi = int(row[cols["oi"]])
        rows_by_currency[cur].append({
            "date": row[cols["date"]],
            "net": lev_net,
            "chg": 0,
            "assetMgr": am_net,
            "comm": comm_net,
            "oi": oi,
        })

    cot: dict = {}
    history_labels: list[str] = []
    history_series: dict[str, list[int]] = {}

    for cur, rows in rows_by_currency.items():
        if not rows:
            continue
        rows.sort(key=lambda r: r["date"])
        for i in range(1, len(rows)):
            rows[i]["chg"] = rows[i]["net"] - rows[i - 1]["net"]

        latest = rows[-1]
        prev = rows[-2] if len(rows) > 1 else latest
        nets = [r["net"] for r in rows]
        cot_index = _percentile_rank(latest["net"], nets[-52:])

        if net := latest["net"]:
            strength = min(100, max(0, 50 + cot_index // 2 + (10 if latest["chg"] > 0 else -10 if latest["chg"] < 0 else 0)))
        else:
            strength = 50

        signal = "neutral"
        if cot_index >= 70 and latest["net"] > 0:
            signal = "bull"
        elif cot_index <= 30 and latest["net"] < 0:
            signal = "bear"
        elif latest["net"] > 0 and latest["chg"] > 0:
            signal = "bull"
        elif latest["net"] < 0 and latest["chg"] < 0:
            signal = "bear"

        cot[cur] = {
            "net": latest["net"],
            "chg": latest["chg"],
            "assetMgr": latest["assetMgr"],
            "comm": latest["comm"],
            "oi": latest["oi"],
            "cotIndex": cot_index,
            "signal": signal,
            "strength": strength,
            "reportDate": latest["date"],
        }

        tail = rows[-13:]
        if not history_labels:
            history_labels = [_fmt_date(r["date"]) for r in tail]
        history_series[cur] = [r["net"] for r in tail]

    return {
        "cot": cot,
        "cotHistory": {"labels": history_labels, **history_series},
        "reportDate": max((c["reportDate"] for c in cot.values()), default=""),
    }


def _fmt_date(raw: str) -> str:
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%y%m%d"):
        try:
            return datetime.strptime(raw.strip(), fmt).strftime("%b %d")
        except ValueError:
            continue
    return raw[:10]
