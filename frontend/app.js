let curSym = "RELIANCE.NS", curTf = "5m", curPrice = 0, lastC = [];

function go(idx) {
  document.querySelectorAll(".tab").forEach((t, i) => t.classList.toggle("active", i === idx));
  document.querySelectorAll(".nbtn").forEach((b, i) => b.classList.toggle("active", i === idx));
  if (idx === 1 && lastC.length) setTimeout(() => draw(lastC), 50);
}

function toggleBroker() {
  document.getElementById("apiKeyInp").style.display = document.getElementById("tMode").value === "REAL" ? "block" : "none";
}

function setTf(tf, el) {
  curTf = tf;
  document.querySelectorAll(".tf-btn").forEach(b => b.classList.remove("active"));
  el.classList.add("active");
  pick(curSym, false);
}

function searchSym() {
  let v = document.getElementById("sInp").value.trim().toUpperCase().replace(/\s+/g, "");
  if (v && !v.includes(".") && !v.includes("-") && !v.startsWith("^") && !v.includes("=")) v += ".NS";
  if (v) pick(v, true);
}

function draw(candles) {
  const cv = document.getElementById("chart");
  if (!cv || !cv.offsetWidth) return;
  const ctx = cv.getContext("2d");
  cv.width = cv.offsetWidth * 2; cv.height = 420;
  ctx.clearRect(0, 0, cv.width, cv.height);
  const d = candles.slice(-50);
  if (!d.length) return;
  const mn = Math.min(...d.map(x => x.low)), mx = Math.max(...d.map(x => x.high)), rng = (mx - mn) || 1;
  const w = cv.width / d.length;
  d.forEach((k, i) => {
    const x = i * w + w / 2;
    const yH = 400 - ((k.high - mn) / rng) * 380, yL = 400 - ((k.low - mn) / rng) * 380;
    const yO = 400 - ((k.open - mn) / rng) * 380, yC = 400 - ((k.close - mn) / rng) * 380;
    ctx.strokeStyle = k.close >= k.open ? "#22c55e" : "#ef4444";
    ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, yH); ctx.lineTo(x, yL); ctx.stroke();
    ctx.fillRect(i * w + 2, Math.min(yO, yC), Math.max(w - 4, 3), Math.max(Math.abs(yC - yO), 3));
  });
}

async function pick(sym, sw = true) {
  curSym = sym;
  if (sw) go(1);
  try {
    const d = await (await fetch(`/api/analyze/${encodeURIComponent(sym)}?tf=${curTf}`)).json();
    if (d.status !== "success") { alert(d.message || "सिम्बॉल सापडला नाही!"); return; }
    curPrice = d.price; lastC = d.candles;
    document.getElementById("cSym").innerText = `${d.symbol} (${curTf})`;
    document.getElementById("oSym").innerText = d.symbol;
    document.getElementById("aiSymLbl").innerText = `${d.symbol} [${curTf}]`;
    document.getElementById("cPrice").innerText = `${d.price} (${d.change_pct}%)`;
    document.getElementById("oPrice").innerText = d.price;
    document.getElementById("cPat").innerText = d.indicators.Pattern;
    document.getElementById("iRsi").innerText = `${d.indicators.RSI_14} / ${d.indicators.Stoch_K}`;
    document.getElementById("iMacd").innerText = `${d.indicators.MACD} / ${d.indicators.VWAP_20}`;
    document.getElementById("iEma").innerText = `${d.indicators.EMA_20} / ${d.indicators.EMA_50}`;
    document.getElementById("iSr").innerText = `${d.indicators.Support} / ${d.indicators.Resistance}`;
    document.getElementById("aiSig").innerText = d.ai.signal;
    document.getElementById("aiVotes").innerText = `Conf: ${d.ai.confidence} | ${d.ai.votes}`;
    document.getElementById("aiReasons").innerHTML = d.ai.reasons.map(r => `<li>${r}</li>`).join("");
  let easyBox = document.getElementById("easyDecisionBox");
  if (!easyBox) {
    easyBox = document.createElement("div");
    easyBox.id = "easyDecisionBox";
    easyBox.style = "margin:12px 0;padding:14px;border-radius:12px;border:2px solid #334155;background:#0f172a;text-align:center;";
    const anchor = document.getElementById("aiReasons").parentElement;
    anchor.parentElement.insertBefore(easyBox, anchor);
  }
  const sig = (d.ai.signal || "").toUpperCase();
  const isBuy = sig.includes("BUY");
  const isSell = sig.includes("SELL");
  const boxColor = isBuy ? "#16a34a" : (isSell ? "#dc2626" : "#d97706");
  const mainTitle = isBuy ? "🟢 आत्ता खरेदी करणे फायदेशीर (BUY)" : (isSell ? "🔴 आत्ता विक्री करणे योग्य (SELL)" : "🟡 सध्या थांबा / वाट पहा (WAIT)");
  easyBox.style.borderColor = boxColor;
  easyBox.innerHTML = `
    <div style="font-size:18px;font-weight:800;color:${boxColor};margin-bottom:6px;">${mainTitle}</div>
    <div style="font-size:14px;color:#e2e8f0;margin-bottom:10px;">
      सध्याचा भाव: <b>₹${d.price}</b> | खरेदी भाव: <b>₹${d.ai.entry}</b><br>
      नफा टार्गेट: <b style="color:#4ade80;">₹${d.ai.target1} / ₹${d.ai.target2}</b> | स्टॉप-लॉस: <b style="color:#f87171;">₹${d.ai.sl}</b>
    </div>
    <div style="display:flex;gap:10px;justify-content:center;">
      <button onclick="trade('BUY')" style="flex:1;padding:12px;font-size:16px;font-weight:bold;background:#16a34a;color:#fff;border:none;border-radius:8px;cursor:pointer;">🟢 आत्ता खरेदी (BUY)</button>
      <button onclick="trade('SELL')" style="flex:1;padding:12px;font-size:16px;font-weight:bold;background:#dc2626;color:#fff;border:none;border-radius:8px;cursor:pointer;">🔴 आत्ता विक्री (SELL)</button>
    </div>
  `;
    if (d.indicators && document.getElementById("allIndBox")) {
    document.getElementById("allIndBox").innerHTML = Object.entries(d.indicators).map(e =>
      `<div class="stat"><div class="lbl">${e.at(0)}</div><div class="num">${e.at(1)}</div></div>`
    ).join("");
  }
  if (d.backtest) {
    document.getElementById("bWr").innerText = d.backtest.win_rate || "0%";
    document.getElementById("bNr").innerText = d.backtest.net_return || "0%";
    document.getElementById("bSig").innerText = d.backtest.total_trades || 0;
    document.getElementById("bWl").innerText = `${d.backtest.wins || 0}W / ${d.backtest.losses || 0}L`;
  }
  if (false) {
    document.getElementById("bNr").innerText = d.backtest.net_return;
    document.getElementById("bSig").innerText = d.backtest.total_trades;
    document.getElementById("bWl").innerText = `${d.backtest.wins}W / ${d.backtest.losses}L`;
    document.getElementById("allIndBox").innerHTML = Object.entries(d.indicators).map(([k, v]) =>
      `<div class="stat"><div class="lbl">${k}</div><div class="num">${v}</div></div>`
    ).join("");
    }
  draw(d.candles);
  } catch (e) {}
}

async function loadW() {
  try {
    const list = await (await fetch("/api/watchlist?t=" + Date.now())).json();
    document.getElementById("wList").innerHTML = list.map(i =>
      `<div class="wcard" onclick="pick('${i.symbol}', true)">
        <div><b>${i.name}</b> <span style="font-size:11px;background:#1f2937;padding:2px 6px;border-radius:4px">${i.type}</span><div style="font-size:12px;color:#94a3b8">${i.symbol}</div></div>
        <div style="text-align:right"><div style="font-weight:800">${i.price}</div><div style="font-size:12px;color:${i.change >= 0 ? '#34d399' : '#f87171'}">${i.change >= 0 ? '+' : ''}${i.change}%</div></div>
      </div>`
    ).join("");
  } catch (e) {}
}

async function loadP() {
  try {
    const p = await (await fetch("/api/portfolio")).json();
    document.getElementById("wBal").innerText = `₹${Number(p.balance).toLocaleString("en-IN")}`;
    document.getElementById("oBook").innerHTML = p.trades.length ? p.trades.map(t =>
      `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #1f2937">
        <span style="color:${t.action === 'BUY' ? '#34d399' : '#f87171'}"><b>${t.action}</b> ${t.symbol} (x${t.qty})</span>
        <span>@${t.price}</span>
      </div>`
    ).join("") : "No orders";
  } catch (e) {}
}

async function trade(action) {
  const mode = document.getElementById("tMode").value;
  const qty = document.getElementById("oQty").value || 1;
  const api_key = document.getElementById("apiKeyInp").value;
  const r = await (await fetch("/api/trade", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode, symbol: curSym, action, qty, price: curPrice, api_key })
  })).json();
  if (r.status === "error") alert(r.message);
  else if (r.message) alert(r.message);
  loadP();
}

loadW(); pick("RELIANCE.NS", false); loadP();
let busy=false; setInterval(async () => { if(busy) return; busy=true; try { await loadW(); await pick(curSym, false); } finally { busy=false; } }, 25000);
