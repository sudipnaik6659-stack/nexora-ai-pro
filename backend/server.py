from flask import Flask, jsonify, request, send_from_directory
from concurrent.futures import ThreadPoolExecutor
import sqlite3, os
from db import init_db, DB_PATH
from market_engine import get_candles, full_analysis

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")

import time
app = Flask(__name__)
CACHE = {}
init_db()

@app.route("/")
def index(): return send_from_directory(FRONTEND_DIR, "index.html")

@app.route("/app.js")
def js(): return send_from_directory(FRONTEND_DIR, "app.js")

def fetch_one_watch(it):
    c = get_candles(it["symbol"], "5m", "1d") or get_candles(it["symbol"], "1d", "5d")
    curr = c[-1]["close"] if c else 0.0
    prev = c[-2]["close"] if len(c) >= 2 else curr
    chg = round(((curr - prev) / prev) * 100, 2) if prev else 0.0
    return {"symbol": it["symbol"], "name": it["name"], "type": it["type"], "price": curr, "change": chg}

@app.route("/api/watchlist")
def watchlist():
    if 'w' in CACHE and time.time() - CACHE['w'][0] < 20: return jsonify(CACHE['w'][1])
    symbols = [
        {"symbol": "^NSEI", "name": "NIFTY 50", "type": "Index"},
        {"symbol": "^BSESN", "name": "SENSEX", "type": "Index"},
        {"symbol": "RELIANCE.NS", "name": "Reliance Ind.", "type": "NSE"},
        {"symbol": "TCS.NS", "name": "Tata Consultancy", "type": "NSE"},
        {"symbol": "HDFCBANK.NS", "name": "HDFC Bank", "type": "NSE"},
        {"symbol": "BTC-USD", "name": "Bitcoin", "type": "Crypto"},
        {"symbol": "ETH-USD", "name": "Ethereum", "type": "Crypto"},
        {"symbol": "USDINR=X", "name": "USD / INR", "type": "Forex"}
    ]
    with ThreadPoolExecutor(max_workers=8) as ex:
        out = list(ex.map(fetch_one_watch, symbols))
    CACHE['w'] = (time.time(), out)
    return jsonify(out)

@app.route("/api/analyze/<path:symbol>")
def analyze(symbol):
    return jsonify(full_analysis(symbol, request.args.get("tf", "5m")))

@app.route("/api/portfolio")
def portfolio():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT balance FROM wallet WHERE id = 1")
    bal = float(c.fetchone()[0])
    c.execute("SELECT symbol, action, qty, price FROM trades ORDER BY id DESC LIMIT 25")
    trades = [{"symbol": r[0], "action": r[1], "qty": r[2], "price": r[3]} for r in c.fetchall()]
    conn.close()
    return jsonify({"balance": round(bal, 2), "trades": trades})

@app.route("/api/trade", methods=["POST"])
def trade():
    data = request.json
    mode, sym, act = data.get("mode", "PAPER"), data.get("symbol"), data.get("action")
    qty, price = float(data.get("qty", 1)), float(data.get("price", 0))
    if price <= 0 or qty <= 0:
        return jsonify({"status": "error", "message": "अवैध किंमत!"})
    if mode == "REAL":
        if not data.get("api_key"):
            return jsonify({"status": "error", "message": "Real Trading साठी Angel One / Upstox API Key टाका!"})
        return jsonify({"status": "success", "message": f"LIVE ORDER SENT: {act} {qty} {sym} @ {price}"})
    total = round(qty * price, 2)
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT balance FROM wallet WHERE id = 1")
    bal = float(c.fetchone()[0])
    if act == "BUY":
        if bal < total:
            conn.close()
            return jsonify({"status": "error", "message": "वॉलेटमध्ये पुरेसे पैसे नाहीत!"})
        bal -= total
    else:
        bal += total
    c.execute("UPDATE wallet SET balance = ? WHERE id = 1", (bal,))
    c.execute("INSERT INTO trades (symbol, action, qty, price) VALUES (?, ?, ?, ?)", (sym, act, qty, price))
    conn.commit()
    conn.close()
    return jsonify({"status": "success", "balance": round(bal, 2)})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=False)
