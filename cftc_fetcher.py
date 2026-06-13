#!/usr/bin/env python3
"""Fetch COT, rebuild dashboard data, optionally notify Telegram."""

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main():
    print("Rebuilding dashboard data...")
    subprocess.run([sys.executable, str(ROOT / "scripts" / "build_data.py")], check=True, cwd=str(ROOT))

    try:
        sys.path.insert(0, str(ROOT / "scripts"))
        import json
        from telegram_notify import format_cot_alert, send_telegram

        data = json.loads((ROOT / "data.json").read_text())
        msg = format_cot_alert(data["cot"], data["meta"]["cotReportDate"])
        send_telegram(msg)
    except Exception as e:
        print(f"Telegram notification skipped: {e}")

    print("Done.")


if __name__ == "__main__":
    main()
