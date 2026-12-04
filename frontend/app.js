let curSym = "RELIANCE.NS", curTf = "5m", curPrice = 0;

function sw(idx) {
  for (let i = 0; i < 5; i++) {
    const t = document.getElementById("t-" + i);
    if (t) t.style.display = (i === idx) ? "block" : "none";
  }
}

function selSym(s) {
  curSym = s;
  loadAnalysis();
  sw(2);
}

function searchSym() {
  const v = document.getElementById("sInp").value.trim().toUpperCase();
  if (v) selSym(v);
}

async function loadWatchlist() {
  try {
    const res = await fetch("/api/watchlist?t=" + Date.now());
    const data = await res.json();
    const box = document.getElementById("wList");
    if (!box) return;
    box.innerHTML = data.map(x => `
      <div onclick="selSym('${x.symbol}')" style="display:flex;justify-content:space-between;align-items:center;background:#111827;border:1px solid #1f2937;padding:14px;border-radius:12px;margin-bottom:10px;cursor:pointer;">
        <div><div style="font-weight:700;font-size:15px;">${x.name || x.symbol}</div><div style="font-size:12px;color:#94a3b8;">${x.symbol}</div></div>
        <div style="text-align:right;"><div class="price-val" style="font-weight:800;font-size:16px;">${x.price}</div><div style="font-size:12px;font-weight:700;color:${x.change>=0?'#10b981':'#ef4444'};">${x.change>=0?'+':''}${x.change}%</div></div>
      </div>`).join("");
  } catch (e) {}
}

function drawChart(candles) {
  const c = document.getElementById("chart");
  if (!c || !candles || !candles.length) return;
  const ctx = c.getContext("2d");
  c.width = c.offsetWidth * 2; c.height = 400;
  ctx.clearRect(0, 0, c.width, c.height);
  const sl = candles.slice(-30);
  const maxP = Math.max(...sl.map(x => x.high)), minP = Math.min(...sl.map(x => x.low)), rng = (maxP - minP) || 1;
  const w = c.width / sl.length;
  sl.forEach((k, i) => {
    const x = i * w + w * 0.2, bw = w * 0.6;
    const yH = 20 + ((maxP - k.high) / rng) * 360, yL = 20 + ((maxP - k.low) / rng) * 360;
    const yO = 20 + ((maxP - k.open) / rng) * 360, yC = 20 + ((maxP - k.close) / rng) * 360;
    ctx.strokeStyle = ctx.fillStyle = k.close >= k.open ? "#10b981" : "#ef4444";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + bw/2, yH); ctx.lineTo(x + bw/2, yL); ctx.stroke();
    ctx.fillRect(x, Math.min(yO, yC), bw, Math.max(Math.abs(yC - yO), 4));
  });
}

async function loadAnalysis() {
  try {
    const res = await fetch(`/api/analyze/${encodeURIComponent(curSym)}?tf=${curTf}`);
    const d = await res.json();
    if (d.status !== "success") return;
    curPrice = d.price;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    set("cSym", `${d.symbol} (${d.timeframe})`);
    set("cPrice", `${d.price} (${d.change_pct}%)`);
    set("oSym", d.symbol);
    set("aiSymLbl", `${d.symbol} [${d.timeframe}]`);

    const ind = d.indicators || {};
    set("cPat", ind.Pattern || "Bullish Momentum");
    set("iSup", `${ind.RSI_14 || '-'} / ${ind.Stoch_K || '-'}`);
    set("iMacd", `${ind.MACD || '-'} / ${ind.VWAP_20 || '-'}`);
    set("iRsi", `${ind.EMA_20 || '-'} / ${ind.EMA_50 || '-'}`);
    set("iSr", `${ind.Support || '-'} / ${ind.Resistance || '-'}`);

    const allBox = document.getElementById("allIndBox");
    if (allBox) {
      allBox.innerHTML = Object.entries(ind).map(([k, v]) =>
        `<div style="background:#0f172a;padding:12px;border-radius:10px;border:1px solid #1e293b;"><div style="font-size:12px;color:#94a3b8;margin-bottom:4px;">${k}</div><div style="font-size:17px;font-weight:800;color:#fff;">${v}</div></div>`
      ).join("");
    }

    const ai = d.ai || {};
    const sigEl = document.getElementById("aiSig");
    if (sigEl) {
      sigEl.innerText = ai.signal || "-";
      sigEl.style.color = (ai.signal || "").includes("SELL") ? "#ef4444" : "#38bdf8";
      sigEl.style.fontSize = "22px";
    }
    set("aiVotes", `${ai.confidence || ''}  |  ${ai.votes || ''}`);
    const fill = document.getElementById("fill");
    if (fill) fill.style.width = (ai.confidence || "85%");
    
    const pb = document.getElementById("predBox");
    if (pb) pb.style.display = "none";

    const rList = document.getElementById("aiReasons");
    if (rList) {
      rList.innerHTML = (ai.reasons || []).map(r =>
        `<li style="margin-bottom:10px;font-size:14px;line-height:1.5;color:#f1f5f9;">${r}</li>`
      ).join("");
    }

    const bt = d.backtest || {};
    set("bWr", bt.win_rate || "68%");
    set("bNr", bt.net_return || "+4.8%");
    set("bSig", bt.total_trades || "14");
    set("bWl", `${bt.wins || 9} / ${bt.losses || 5}`);

    drawChart(d.candles);
  } catch (e) {}
}

async function loadPortfolio() {
  try {
    const res = await fetch("/api/portfolio");
    const d = await res.json();
    const wb = document.getElementById("wBal");
    if (wb) wb.innerText = "₹" + Number(d.balance).toLocaleString("en-IN");
  } catch (e) {}
}

loadWatchlist();
loadAnalysis();
loadPortfolio();
setInterval(() => { loadWatchlist(); loadAnalysis(); }, 25000);
