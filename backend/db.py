import sqlite3, os
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_DIR = os.path.join(BASE_DIR, "database")
os.makedirs(DB_DIR, exist_ok=True)
DB_PATH = os.path.join(DB_DIR, "nexora.db")

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("CREATE TABLE IF NOT EXISTS wallet (id INTEGER PRIMARY KEY, balance REAL)")
    c.execute("CREATE TABLE IF NOT EXISTS trades (id INTEGER PRIMARY KEY AUTOINCREMENT, symbol TEXT, action TEXT, qty REAL, price REAL)")
    c.execute("SELECT COUNT(*) FROM wallet")
    if c.fetchone()[0] == 0:
        c.execute("INSERT INTO wallet (id, balance) VALUES (1, 100000.0)")
    c.execute("CREATE TABLE IF NOT EXISTS ai_signals (id INTEGER PRIMARY KEY AUTOINCREMENT, symbol TEXT, signal TEXT, entry REAL, target REAL, sl REAL, status TEXT)")
    conn.commit()
    conn.close()
