import urllib.request
import urllib.parse
import zipfile
import csv
import io
import json

# ==========================================
# CONFIGURATION
# ==========================================
TELEGRAM_TOKEN = "8864152576:AAFdDN2VoWn-O_j2FT5F1UanGT9NgaG1mLU"
CHAT_ID = "" # Leaves blank; the script will find it automatically!

CFTC_ZIP_URL = "https://www.cftc.gov/files/dea/history/fut_fin_txt_2026.zip"

CURRENCY_MAP = {
    "EURO FX - CHICAGO MERCANTILE EXCHANGE": "EUR",
    "BRITISH POUND - CHICAGO MERCANTILE EXCHANGE": "GBP",
    "JAPANESE YEN - CHICAGO MERCANTILE EXCHANGE": "JPY",
    "SWISS FRANC - CHICAGO MERCANTILE EXCHANGE": "CHF",
    "CANADIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE": "CAD",
    "AUSTRALIAN DOLLAR - CHICAGO MERCANTILE EXCHANGE": "AUD",
    "NEW ZEALAND DOLLAR - CHICAGO MERCANTILE EXCHANGE": "NZD",
}

def send_telegram_alert(message_text):
    global CHAT_ID
    if not CHAT_ID:
        # Fetch the chat ID from your recent messages
        url = f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/getUpdates"
        try:
            req = urllib.request.Request(url)
            resp = urllib.request.urlopen(req)
            data = json.loads(resp.read().decode('utf-8'))
            
            if len(data['result']) > 0:
                # Get the chat ID of the last person who messaged the bot
                CHAT_ID = data['result'][-1]['message']['chat']['id']
                print(f"Found your Telegram Chat ID: {CHAT_ID}")
            else:
                print("\n⚠️ TELEGRAM ERROR:")
                print("I don't know who to send the message to yet!")
                print("Please open Telegram, search for @DhruvilForex_bot, press START, and send it a message like 'hello'.")
                print("Then run this script again!\n")
                return
        except Exception as e:
            print(f"Error connecting to Telegram: {e}")
            return

    # Send the actual message
    send_url = f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/sendMessage"
    params = {
        'chat_id': CHAT_ID,
        'text': message_text,
        'parse_mode': 'HTML'
    }
    
    try:
        data = urllib.parse.urlencode(params).encode('utf-8')
        req = urllib.request.Request(send_url, data=data)
        urllib.request.urlopen(req)
        print("✅ Alert successfully sent to your phone!")
    except Exception as e:
        print(f"Failed to send Telegram message: {e}")

def fetch_cftc_zip():
    print("Downloading 2026 CFTC Data...")
    req = urllib.request.Request(CFTC_ZIP_URL, headers={'User-Agent': 'Mozilla/5.0'})
    
    try:
        response = urllib.request.urlopen(req)
        zip_data = response.read()
    except Exception as e:
        print(f"Error downloading ZIP: {e}")
        return

    print("Extracting and Parsing...")
    try:
        with zipfile.ZipFile(io.BytesIO(zip_data)) as z:
            filename = z.namelist()[0] 
            with z.open(filename) as f:
                lines = [line.decode('utf-8') for line in f.readlines()]
    except Exception as e:
        print(f"Error extracting ZIP: {e}")
        return

    reader = csv.reader(lines)
    header = next(reader)
    
    try:
        market_idx = header.index("Market_and_Exchange_Names")
        
        date_idx = None
        for col in ["Report_Date_as_MM_DD_YYYY", "Report_Date_as_YYYY_MM_DD", "As_of_Date_In_Form_YYMMDD"]:
            if col in header:
                date_idx = header.index(col)
                break
        
        lev_long_idx = header.index("Lev_Money_Positions_Long_All")
        lev_short_idx = header.index("Lev_Money_Positions_Short_All")
    except ValueError as e:
        print(f"Error finding columns: {e}")
        return

    dashboard_data = {}
    found_currencies = set()
    report_date = None

    for row in reader:
        if not row: continue
        
        market = row[market_idx].strip()
        if market in CURRENCY_MAP:
            currency = CURRENCY_MAP[market]
            
            if currency not in found_currencies:
                report_date = row[date_idx]
                lev_net = int(row[lev_long_idx]) - int(row[lev_short_idx])
                dashboard_data[currency] = lev_net
                found_currencies.add(currency)

    # Format the Telegram Message
    alert_text = f"🚨 <b>NEW COT DATA RELEASED</b> 🚨\n"
    alert_text += f"📅 Date: {report_date}\n\n"
    alert_text += "<b>Leverage Funds Net Positions:</b>\n"
    
    for cur, data in dashboard_data.items():
        net = data['net']
        icon = "🟢" if net > 0 else "🔴"
        alert_text += f"{icon} {cur}: {net:,}\n"

    alert_text += "\n<i>Time to check the Bias Dashboard!</i>"

    # Update data.js locally
    update_data_js(dashboard_data)

    print(alert_text.replace("<b>", "").replace("</b>", "").replace("<i>", "").replace("</i>", ""))
    send_telegram_alert(alert_text)

def update_data_js(dashboard_data):
    try:
        with open("data.js", "r", encoding="utf-8") as f:
            content = f.read()

        import re
        for cur, data in dashboard_data.items():
            # Regex to find EUR: { net: 123, ..., assetMgr: 456, ... }
            net_pattern = rf"({cur}:\s*{{[^}}]*?net:\s*)-?\d+(.*)"
            content = re.sub(net_pattern, rf"\g<1>{data['net']}\g<2>", content)
            
            am_pattern = rf"({cur}:\s*{{[^}}]*?assetMgr:\s*)-?\d+(.*)"
            content = re.sub(am_pattern, rf"\g<1>{data['assetMgr']}\g<2>", content)

        with open("data.js", "w", encoding="utf-8") as f:
            f.write(content)
        print("\n✅ Successfully updated data.js with new numbers!")
    except Exception as e:
        print(f"Failed to update data.js: {e}")

if __name__ == "__main__":
    fetch_cftc_zip()
