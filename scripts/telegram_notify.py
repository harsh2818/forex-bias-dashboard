"""Optional Telegram notifications for COT releases."""

import json
import os
import urllib.parse
import urllib.request


def send_telegram(message: str) -> bool:
    token = os.environ.get("TELEGRAM_TOKEN", "")
    chat_id = os.environ.get("TELEGRAM_CHAT_ID", "")

    if not token:
        print("Telegram skipped: set TELEGRAM_TOKEN in environment")
        return False

    chat_ids = set()
    if chat_id:
        chat_ids.add(chat_id)
    else:
        url = f"https://api.telegram.org/bot{token}/getUpdates"
        try:
            req = urllib.request.Request(url)
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode())
            for result in data.get("result", []):
                if "message" in result:
                    chat_ids.add(result["message"]["chat"]["id"])
        except Exception as e:
            print(f"Telegram getUpdates failed: {e}")
            return False

    if not chat_ids:
        print("No Telegram subscribers found")
        return False

    send_url = f"https://api.telegram.org/bot{token}/sendMessage"
    ok = True
    for cid in chat_ids:
        params = urllib.parse.urlencode({"chat_id": cid, "text": message, "parse_mode": "HTML"}).encode()
        try:
            req = urllib.request.Request(send_url, data=params)
            urllib.request.urlopen(req, timeout=15)
            print(f"Telegram sent to {cid}")
        except Exception as e:
            print(f"Telegram failed for {cid}: {e}")
            ok = False
    return ok


def format_cot_alert(cot: dict, report_date: str) -> str:
    lines = [f"🚨 <b>NEW COT DATA</b> 🚨", f"📅 {report_date}", "", "<b>Leverage Funds Net:</b>"]
    for cur, d in sorted(cot.items()):
        icon = "🟢" if d["net"] > 0 else "🔴"
        lines.append(f"{icon} {cur}: {d['net']:,} ({d['chg']:+,})")
    lines.append("\n<i>ForexBias Pro dashboard updated.</i>")
    return "\n".join(lines)
