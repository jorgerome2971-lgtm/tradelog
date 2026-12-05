import { useState, useMemo, useEffect } from "react";
import PatternLibrary from "./PatternLibrary";
import StudyLinks from "./StudyLinks";
import Firms from "./Firms";
import Omissions from "./Omissions";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const fmt = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", signDisplay: "exceptZero" }).format(n || 0);
const pct = (a, b) => b === 0 ? "—" : ((a / b) * 100).toFixed(1) + "%";

const C = {
  bg: "#0b0f17", panel: "#141a24", panel2: "#1d2430", border: "#2b333f",
  accent: "#a9c3e0", gold: "#c6cfdb", green: "#a9c3e0", red: "#8793a3",
  muted: "#566070", text: "#e9eef4", dim: "#8a94a3",
};

const PAIRS = ["EUR/USD","GBP/USD","USD/JPY","USD/CHF","AUD/USD","NZD/USD","USD/CAD","EUR/GBP","EUR/JPY","GBP/JPY","XAU/USD","US30","NAS100","SPX500","Other"];
const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday"];
const SESSIONS = ["London","New York","London/NY Overlap","Asia","Pre-market"];
const TIMEFRAMES = ["1m","5m","15m","30m","1H","4H","D"];
const EMOTIONS = ["Calm","Confident","Anxious","FOMO","Doubtful","Patient","Impulsive","Neutral"];
const CURRENCIES = ["USD","EUR","GBP","MXN"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Bebas+Neue&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { zoom: 1.15; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadein { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }
  .fadein { animation: fadein .2s ease; }
  @keyframes ccpulse { 0%,100% { opacity:1; } 50% { opacity:.3; } }
  @keyframes ccmarq { from { transform:translateX(0); } to { transform:translateX(-50%); } }
  ::-webkit-scrollbar { width: 4px; background: #0b0f17; }
  ::-webkit-scrollbar-thumb { background: #2b333f; border-radius: 4px; }
  input, select, textarea { outline: none; font-family: 'Inter', sans-serif; }
  body { font-family: 'Inter', sans-serif; }
  .tus-hamburger { display: none; }
  .tus-overlay { display: none; }
  @media (max-width: 820px) {
    html { zoom: 1; }
    .tus-sidebar { position: fixed; top: 0; left: 0; bottom: 0; z-index: 100; transform: translateX(-100%); transition: transform .25s ease; box-shadow: 0 0 40px rgba(0,0,0,.6); }
    .tus-sidebar.open { transform: translateX(0); }
    .tus-overlay.show { display: block; position: fixed; inset: 0; background: rgba(0,0,0,.55); z-index: 90; }
    .tus-hamburger { display: inline-flex !important; align-items: center; justify-content: center; }
    .tus-topbar { position: sticky; top: 0; z-index: 50; }
    .tus-content { padding-left: 16px !important; padding-right: 16px !important; padding-top: 16px !important; }
    .rgrid { grid-template-columns: 1fr !important; }
    .stat7 { grid-template-columns: 1fr 1fr !important; }
  }
`;

function Inp({ label, value, onChange, type = "text", placeholder = "" }) {
  return (
    <div style={{ marginBottom: 13 }}>
      <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>{label}</div>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif" }} />
    </div>
  );
}

function Sel({ label, value, onChange, options, placeholder = "—" }) {
  return (
    <div style={{ marginBottom: 13 }}>
      <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>{label}</div>
      <select value={value} onChange={e => onChange(e.target.value)}
        style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif" }}>
        <option value="">{placeholder}</option>
        {options.map(o => typeof o === "string"
          ? <option key={o} value={o}>{o}</option>
          : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function Btn({ children, onClick, color = C.accent, ghost = false, danger = false, full = false, disabled = false, small = false }) {
  const bg = danger ? C.red : ghost ? "transparent" : color;
  const col = danger ? "#fff" : ghost ? color : "#000";
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ padding: small ? "6px 12px" : "9px 18px", background: bg, color: col, border: ghost ? `1px solid ${color}44` : "none", borderRadius: 4, fontSize: small ? 10 : 11, fontWeight: 700, letterSpacing: 2, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1, width: full ? "100%" : "auto", fontFamily: "Inter, sans-serif" }}>
      {children}
    </button>
  );
}

// ============ COMPARTIR TARJETA COMO IMAGEN (para redes) ============
let _cap = null;
function loadCap() {
  if (typeof window !== "undefined" && window.html2canvas) return Promise.resolve(window.html2canvas);
  if (_cap) return _cap;
  _cap = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
    s.onload = () => resolve(window.html2canvas);
    s.onerror = () => { _cap = null; reject(new Error("lib")); };
    document.head.appendChild(s);
  });
  return _cap;
}

function _rr(ctx, x, y, w, h, r) {
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function shareCardNode(node, title) {
  if (!node) return;
  const h2c = await loadCap();
  const htmlEl = document.documentElement;
  const prevZoom = htmlEl.style.zoom;
  try {
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; await document.fonts.load("21px 'Bebas Neue'"); await document.fonts.load("16px 'Inter'"); } catch (e) {}
    }
    // Neutralize the app's html { zoom: 1.15 } so html2canvas geometry is correct, then capture the REAL on-screen card.
    htmlEl.style.zoom = "1";
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const shot = await h2c(node, {
      backgroundColor: "#0b0f17",
      scale: 2,
      useCORS: true,
      logging: false,
      ignoreElements: (el) => !!(el.getAttribute && el.getAttribute("data-noshare") !== null),
    });
    htmlEl.style.zoom = prevZoom;

    // Compose a branded frame around the captured card (Canvas = reliable everywhere).
    const s = 2, padS = 22 * s, padT = 22 * s, padB = 18 * s, gap = 14 * s, footH = 46 * s;
    const out = document.createElement("canvas");
    out.width = shot.width + padS * 2;
    out.height = shot.height + padT + gap + footH + padB;
    const ctx = out.getContext("2d");
    ctx.fillStyle = "#0b0f17"; ctx.fillRect(0, 0, out.width, out.height);
    // watermark
    ctx.save();
    ctx.translate(out.width / 2, out.height / 2);
    ctx.rotate(-22 * Math.PI / 180);
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = "#ffffff";
    ctx.font = `${Math.max(30, Math.round(shot.width * 0.085))}px 'Bebas Neue', sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("THE UNKNOWN SOFTWARE", 0, 0);
    ctx.restore();
    ctx.globalAlpha = 1;
    // card
    ctx.drawImage(shot, padS, padT);
    // footer — usa el logo real del faro (el mismo <img> de la app)
    const sepY = padT + shot.height + gap;
    ctx.strokeStyle = "#2b333f"; ctx.lineWidth = 1 * s;
    ctx.beginPath(); ctx.moveTo(padS, sepY); ctx.lineTo(out.width - padS, sepY); ctx.stroke();
    const ly = sepY + 11 * s;
    let logoImg = null;
    try {
      const el = document.querySelector('img[alt="The Unknown Software"]');
      if (el && el.src) logoImg = await new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = el.src; });
    } catch (e) {}
    let textX = padS;
    if (logoImg && logoImg.width) {
      const logoH = 36 * s, logoW = logoH * (logoImg.width / logoImg.height);
      ctx.drawImage(logoImg, padS, ly, logoW, logoH);
      textX = padS + logoW + 12 * s;
    } else {
      const ls = 30 * s;
      ctx.fillStyle = "#a9c3e0"; _rr(ctx, padS, ly, ls, ls, 7 * s); ctx.fill();
      ctx.fillStyle = "#0b0f17"; ctx.font = `${Math.round(22 * s)}px 'Bebas Neue', sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("T", padS + ls / 2, ly + ls / 2 + 1 * s);
      textX = padS + ls + 12 * s;
    }
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#e9eef4"; ctx.font = `${Math.round(17 * s)}px 'Bebas Neue', sans-serif`;
    ctx.fillText("THE UNKNOWN SOFTWARE", textX, ly + 16 * s);
    ctx.fillStyle = "#566070"; ctx.font = `${Math.round(10 * s)}px 'Inter', sans-serif`;
    ctx.fillText("FOREX TRADING JOURNAL", textX, ly + 30 * s);

    const dataUrl = out.toDataURL("image/png");
    const name = `TUS_${(title || "card").replace(/[^a-z0-9]+/gi, "_").slice(0, 40)}.png`;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "The Unknown Software" });
        return;
      }
    } catch (e) {}
    const a = document.createElement("a");
    a.href = dataUrl; a.download = name; a.click();
  } catch (e) {
    htmlEl.style.zoom = prevZoom;
    alert("No se pudo generar la imagen. Intenta de nuevo.");
  }
}

function ShareBtn({ title, top = 8, right = 8 }) {
  const [busy, setBusy] = useState(false);
  const onClick = async (e) => {
    e.stopPropagation();
    const card = e.currentTarget.closest("[data-shareable]");
    if (!card) return;
    setBusy(true);
    try { await shareCardNode(card, title); } catch (err) {} finally { setBusy(false); }
  };
  return (
    <button data-noshare onClick={onClick} title="Compartir como imagen"
      style={{ position: "absolute", top, right, zIndex: 6, width: 28, height: 28, borderRadius: 7, border: `1px solid ${C.border}`, background: "rgba(28,28,28,0.85)", color: busy ? C.gold : C.accent, cursor: busy ? "wait" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
    </button>
  );
}

function Tag({ children, color = C.dim }) {
  return <span style={{ fontSize: 9, padding: "2px 7px", background: C.border, borderRadius: 3, color, letterSpacing: 1 }}>{children}</span>;
}

function Empty({ text }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, padding: "80px 20px", color: C.muted }}>
      <div style={{ fontSize: 32, opacity: 0.3 }}>◈</div>
      <div style={{ fontSize: 11, letterSpacing: 2 }}>{text}</div>
    </div>
  );
}

function SLabel({ children }) {
  return <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 12 }}>{children}</div>;
}

function Modal({ title, onClose, children }) {
  return (
    <div onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, background: "#000000bb", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: 20 }}>
      <div onMouseDown={e => e.stopPropagation()} style={{ background: C.panel2, border: `1px solid ${C.border}`, borderRadius: 12, width: "min(580px,100%)", maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px 22px", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, letterSpacing: 3 }}>{title}</div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: C.muted, fontSize: 18, cursor: "pointer" }}>✕</button>
        </div>
        <div onMouseDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()} style={{ padding: "20px 22px", overflowY: "auto" }}>{children}</div>
      </div>
    </div>
  );
}

function NavIcon({ id }) {
  const p = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
    trades: <><polyline points="3 16 9 10 13 14 21 6" /><polyline points="15 6 21 6 21 12" /></>,
    patterns: <path d="M12 3 L21 12 L12 21 L3 12 Z" />,
    pairs: <><polyline points="7 5 3 9 7 13" /><path d="M3 9 H18" /><polyline points="17 11 21 15 17 19" /><path d="M21 15 H6" /></>,
    charts: <><line x1="6" y1="20" x2="6" y2="11" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="18" y1="20" x2="18" y2="14" /></>,
    backtest: <><path d="M9 3 h6" /><path d="M10 3 v5 L4.5 18 a1.4 1.4 0 0 0 1.2 2.1 h12.6 a1.4 1.4 0 0 0 1.2 -2.1 L15 8 V3" /><line x1="8" y1="14.5" x2="16" y2="14.5" /></>,
    rounds: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
    fiscal: <><path d="m14.5 12.5-8 8a2.12 2.12 0 1 1-3-3l8-8" /><path d="m16 16 6-6" /><path d="m8 8 6-6" /><path d="m9 7 8 8" /><path d="m21 11-8-8" /></>,
    agentes: <><rect x="4" y="4" width="16" height="16" rx="3" /><rect x="9" y="9" width="6" height="6" /><path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2" /></>,
    compass: <><circle cx="12" cy="12" r="9" /><polygon points="16 8 13.5 13.5 8 16 10.5 10.5" /></>,
    accounts: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7 V5.5 A2 2 0 0 1 10 3.5 h4 a2 2 0 0 1 2 2 V7" /></>,
    withdrawals: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><line x1="6" y1="12" x2="6" y2="12" /><line x1="18" y1="12" x2="18" y2="12" /></>,
    library: <><path d="M12 6 C10 4.3 6.5 4.3 4.5 5.2 V18.5 c2 -0.9 5.5 -0.9 7.5 0.8 c2 -1.7 5.5 -1.7 7.5 -0.8 V5.2 C17.5 4.3 14 4.3 12 6 Z" /><line x1="12" y1="6" x2="12" y2="19.3" /></>,
    links: <><path d="M10 13 a5 5 0 0 0 7 0 l2 -2 a5 5 0 0 0 -7 -7 l-1 1" /><path d="M14 11 a5 5 0 0 0 -7 0 l-2 2 a5 5 0 0 0 7 7 l1 -1" /></>,
    firms: <><path d="M4 21 V4.5 A1.5 1.5 0 0 1 5.5 3 h9 A1.5 1.5 0 0 1 16 4.5 V21" /><path d="M16 9 h3.5 A1.5 1.5 0 0 1 21 10.5 V21" /><line x1="2.5" y1="21" x2="21.5" y2="21" /><line x1="8" y1="7" x2="8" y2="7" /><line x1="12" y1="7" x2="12" y2="7" /><line x1="8" y1="11" x2="8" y2="11" /><line x1="12" y1="11" x2="12" y2="11" /><line x1="8" y1="15" x2="8" y2="15" /><line x1="12" y1="15" x2="12" y2="15" /></>,
    setupcheck: <><circle cx="11" cy="11" r="7" /><line x1="16.5" y1="16.5" x2="21" y2="21" /><polyline points="8 11 10.3 13.3 14.5 8.6" /></>,
    reflections: <><path d="M6 3 h9 l4 4 v13 a1 1 0 0 1 -1 1 H6 a1 1 0 0 1 -1 -1 V4 a1 1 0 0 1 1 -1 Z" /><path d="M15 3 v4 h4" /><line x1="9" y1="12" x2="16" y2="12" /><line x1="9" y1="16" x2="14" y2="16" /></>,
    omissions: <><path d="M2 12 C2 12 6 5 12 5 C18 5 22 12 22 12 C22 12 18 19 12 19 C6 19 2 12 2 12 Z" /><circle cx="12" cy="12" r="3" /></>,
  }[id];
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{p}</svg>;
}

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [trades, setTrades] = useState([]);
  const [patterns, setPatterns] = useState([]);
  const [pairs, setPairs] = useState([]);
  const [backtests, setBacktests] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [patternLib, setPatternLib] = useState([]);
  const [omissions, setOmissions] = useState([]);
  const [reflections, setReflections] = useState([]);
  const [roundTables, setRoundTables] = useState(null);
  const [modal, setModal] = useState(null);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState("");

  // ── SUPABASE CONFIG ───────────────────────────────────────────────────────
  const SUPA_URL = "https://ewbcjvjzravyclgcgtzk.supabase.co";
  const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV3YmNqdmp6cmF2eWNsZ2NndHprIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1MzQ4MTEsImV4cCI6MjA5MTExMDgxMX0.frkGQY3tWZu2FkzFI-HdPNhUEgkoMBGTc-7_OwrnpqY";
  const H = {"Content-Type": "application/json", apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}`, Prefer: "return=representation"};

  const dbGet = async (table) => {
    const r = await fetch(`${SUPA_URL}/rest/v1/${table}?order=created_at.asc`, {headers: H});
    return r.json();
  };
  const dbUpsert = async (table, rows) => {
    const r = await fetch(`${SUPA_URL}/rest/v1/${table}`, {method:"POST", headers:{...H, Prefer:"resolution=merge-duplicates,return=representation"}, body:JSON.stringify(rows)});
    return r.json();
  };
  const dbDelete = async (table, id) => {
    await fetch(`${SUPA_URL}/rest/v1/${table}?id=eq.${id}`, {method:"DELETE", headers:H});
  };

  // ── LOAD from Supabase ────────────────────────────────────────────────────
  const DEFAULT_ROUND_TABLES = {
    a: { name: "TABLE A", values: [500,800,500,500,500,500,500,500,500,500,500,500], results: Array(12).fill(null) },
    b: { name: "TABLE B", values: [500,500,1000,1000,500,500,500,500,500,500,500,500], results: Array(12).fill(null) },
    c: { name: "TABLE C", values: [500,1000,1500,2000,500,1500,1000,1000,500,500,2000,500], results: Array(12).fill(null) },
    d: { name: "TABLE D", values: [500,500,500,500,500,500,500,500,500,500,500,500], results: Array(12).fill(null) },
    e: { name: "TABLE E", values: [500,500,500,500,500,500,500,500,500,500,500,500], results: Array(12).fill(null) },
    f: { name: "TABLE F", values: [500,500,500,500,500,500,500,500,500,500,500,500], results: Array(12).fill(null) },
  };

  useEffect(() => {
    const load = async () => {
      try {
        const [a, t, p, pr, bt, wd, pl, rf, om] = await Promise.all([dbGet("accounts"), dbGet("trades"), dbGet("patterns"), dbGet("pairs"), dbGet("backtests").catch(() => []), dbGet("withdrawals").catch(() => []), dbGet("pattern_library").catch(() => []), dbGet("reflections").catch(() => []), dbGet("omissions").catch(() => [])]);
        if (Array.isArray(a)) setAccounts(a.map(r => ({id:r.id, name:r.name, broker:r.broker, size:r.size, currency:r.currency, maxDaily:r.max_daily, maxDrawdown:r.max_drawdown, myPct:r.my_pct||"", firmPct:r.firm_pct||""})));
        if (Array.isArray(t)) setTrades(t.map(r => ({id:r.id, accountId:r.account_id, date:r.date, day:r.day, time:r.time, session:r.session, pair:r.pair, type:r.type, patternId:r.pattern_id, timeframe:r.timeframe, result:r.result, pnl:parseFloat(r.pnl)||0, riskPct:r.risk_pct, riskAmount:r.risk_amount, emotion:r.emotion, entryLink:r.entry_link, exitLink:r.exit_link, entryNotes:r.entry_notes, exitNotes:r.exit_notes, mistakes:r.mistakes, conviction:r.conviction, rules:r.rules||[]})));
        if (Array.isArray(p)) setPatterns(p.map(r => ({id:r.id, name:r.name, timeframe:r.timeframe, session:r.session, pairs:r.pairs, description:r.description, rules:r.rules, confirmations:r.confirmations, imageLink:r.image_link})));
        if (Array.isArray(pr)) setPairs(pr.map(r => ({id:r.id, symbol:r.symbol, description:r.description||""})));
        if (Array.isArray(bt)) setBacktests(bt.map(r => ({id:r.id, date:r.date, pair:r.pair, type:r.type, patternId:r.pattern_id, timeframe:r.timeframe, result:r.result, pnl:parseFloat(r.pnl)||0, session:r.session, notes:r.notes||"", reason:r.reason||"", tvLink:r.tradingview_link||"", conviction:r.conviction, rules:r.rules||[]})));
        if (Array.isArray(wd)) setWithdrawals(wd.map(r => ({id:r.id, accountId:r.account_id, date:r.date, amount:parseFloat(r.amount)||0, myPct:r.my_pct||"", firmPct:r.firm_pct||"", notes:r.notes||""})));
        if (Array.isArray(pl)) setPatternLib(pl);
        if (Array.isArray(om)) setOmissions(om);
        if (Array.isArray(rf)) setReflections(rf.map(r => ({id:r.id, text:r.text, category:r.category||"", pair:r.pair||"", timeframe:r.timeframe||"", created_at:r.created_at})));
      } catch (e) { setSaveStatus("⚠ Connection error"); }
      try {
        const rt = await dbGet("round_tables").catch(() => []);
        const row = Array.isArray(rt) ? rt.find(x => x.id === "main") : null;
        if (row && row.data) {
          setRoundTables({ ...DEFAULT_ROUND_TABLES, ...row.data });
        } else {
          let local = {};
          try { const saved = localStorage.getItem("tradelog:roundtables"); local = saved ? JSON.parse(saved) : {}; } catch {}
          const merged = { ...DEFAULT_ROUND_TABLES, ...local };
          setRoundTables(merged);
          if (Object.keys(local).length) { try { await dbUpsert("round_tables", [{ id: "main", data: merged }]); } catch {} }
        }
      } catch { setRoundTables(DEFAULT_ROUND_TABLES); }
      setLoading(false);
    };
    load();
  }, []);

  // ── SAVE to Supabase ──────────────────────────────────────────────────────
  const saveAccounts = async (data) => {
    const prev = accounts;
    setAccounts(data);
    setSaveStatus("Saving...");
    try {
      const deleted = prev.filter(a => !data.find(d => d.id === a.id));
      await Promise.all(deleted.map(a => dbDelete("accounts", a.id)));
      if (data.length) await dbUpsert("accounts", data.map(a => ({id:a.id, name:a.name, broker:a.broker||null, size:a.size||null, currency:a.currency||"USD", max_daily:a.maxDaily||null, max_drawdown:a.maxDrawdown||null})));
      setSaveStatus("✓ Saved");
    } catch { setSaveStatus("⚠ Save error"); }
    setTimeout(() => setSaveStatus(""), 2000);
  };

  const saveTrades = async (data) => {
    const prev = trades;
    setTrades(data);
    setSaveStatus("Saving...");
    try {
      const deleted = prev.filter(t => !data.find(d => d.id === t.id));
      await Promise.all(deleted.map(t => dbDelete("trades", t.id)));
      if (data.length) await dbUpsert("trades", data.map(t => ({id:t.id, account_id:t.accountId||null, date:t.date||null, day:t.day||null, time:t.time||null, session:t.session||null, pair:t.pair||null, type:t.type||null, pattern_id:t.patternId||null, timeframe:t.timeframe||null, result:t.result||"pending", pnl:t.pnl||0, risk_pct:t.riskPct||null, risk_amount:t.riskAmount||null, emotion:t.emotion||null, entry_link:t.entryLink||null, exit_link:t.exitLink||null, entry_notes:t.entryNotes||null, exit_notes:t.exitNotes||null, mistakes:t.mistakes||null, conviction:t.conviction||null, rules:t.rules||[]})));
      setSaveStatus("✓ Saved");
    } catch { setSaveStatus("⚠ Save error"); }
    setTimeout(() => setSaveStatus(""), 2000);
  };

  const savePatterns = async (data) => {
    const prev = patterns;
    setPatterns(data);
    setSaveStatus("Saving...");
    try {
      const deleted = prev.filter(p => !data.find(d => d.id === p.id));
      await Promise.all(deleted.map(p => dbDelete("patterns", p.id)));
      if (data.length) await dbUpsert("patterns", data.map(p => ({id:p.id, name:p.name, timeframe:p.timeframe||null, session:p.session||null, pairs:p.pairs||null, description:p.description||null, rules:p.rules||null, confirmations:p.confirmations||null, image_link:p.imageLink||null})));
      setSaveStatus("✓ Saved");
    } catch { setSaveStatus("⚠ Save error"); }
    setTimeout(() => setSaveStatus(""), 2000);
  };

  const savePairs = async (data) => {
    const prev = pairs;
    setPairs(data);
    setSaveStatus("Saving...");
    try {
      const deleted = prev.filter(p => !data.find(d => d.id === p.id));
      await Promise.all(deleted.map(p => dbDelete("pairs", p.id)));
      if (data.length) await dbUpsert("pairs", data.map(p => ({id:p.id, symbol:p.symbol, description:p.description||""})));
      setSaveStatus("✓ Saved");
    } catch { setSaveStatus("⚠ Save error"); }
    setTimeout(() => setSaveStatus(""), 2000);
  };

  const saveBacktests = async (data) => {
    const prev = backtests;
    setBacktests(data);
    setSaveStatus("Saving...");
    try {
      const deleted = prev.filter(b => !data.find(d => d.id === b.id));
      await Promise.all(deleted.map(b => dbDelete("backtests", b.id)));
      if (data.length) await dbUpsert("backtests", data.map(b => ({id:b.id, date:b.date||null, pair:b.pair||null, type:b.type||null, pattern_id:b.patternId||null, timeframe:b.timeframe||null, result:b.result||"win", pnl:b.pnl||0, session:b.session||null, notes:b.notes||null, reason:b.reason||null, tradingview_link:b.tvLink||null, conviction:b.conviction||null, rules:b.rules||[]})));
      setSaveStatus("✓ Saved");
    } catch { setSaveStatus("⚠ Save error"); }
    setTimeout(() => setSaveStatus(""), 2000);
  };

  const saveWithdrawals = async (data) => {
    const prev = withdrawals; setWithdrawals(data); setSaveStatus("Saving...");
    try {
      const deleted = prev.filter(w => !data.find(d => d.id === w.id));
      await Promise.all(deleted.map(w => dbDelete("withdrawals", w.id)));
      if (data.length) await dbUpsert("withdrawals", data.map(w => ({id:w.id, account_id:w.accountId||null, date:w.date||null, amount:w.amount||0, my_pct:w.myPct||null, firm_pct:w.firmPct||null, notes:w.notes||null})));
      setSaveStatus("✓ Saved");
    } catch { setSaveStatus("⚠ Save error"); }
    setTimeout(() => setSaveStatus(""), 2000);
  };

  const saveReflections = async (data) => {
    const prev = reflections; setReflections(data); setSaveStatus("Saving...");
    try {
      const deleted = prev.filter(r => !data.find(d => d.id === r.id));
      await Promise.all(deleted.map(r => dbDelete("reflections", r.id)));
      if (data.length) await dbUpsert("reflections", data.map(r => ({ id:r.id, text:r.text, category:r.category||null, pair:r.pair||null, timeframe:r.timeframe||null, created_at:r.created_at||new Date().toISOString() })));
      setSaveStatus("✓ Saved");
    } catch { setSaveStatus("⚠ Save error"); }
    setTimeout(() => setSaveStatus(""), 2000);
  };

  const saveRoundTables = async (data) => {
    setRoundTables(data);
    setSaveStatus("Saving...");
    try { await dbUpsert("round_tables", [{ id: "main", data }]); setSaveStatus("✓ Saved"); }
    catch { setSaveStatus("⚠ Connection error"); }
  };

  const close = () => setModal(null);

  const stats = useMemo(() => {
    const wins = trades.filter(t => t.result === "win");
    const losses = trades.filter(t => t.result === "loss");
    const breakevens = trades.filter(t => t.result === "breakeven");
    const closed = trades.filter(t => t.result !== "pending");
    const totalPnl = trades.reduce((a, t) => a + (t.pnl || 0), 0);
    const totalWithdrawals = withdrawals.reduce((a, w) => a + (w.amount || 0), 0);
    const avgWin = wins.length ? wins.reduce((a, t) => a + t.pnl, 0) / wins.length : 0;
    const avgLoss = losses.length ? Math.abs(losses.reduce((a, t) => a + t.pnl, 0) / losses.length) : 0;
    const rr = avgLoss ? (avgWin / avgLoss).toFixed(2) : "—";
    return { totalPnl, totalWithdrawals, netPnl: totalPnl - totalWithdrawals, wins: wins.length, losses: losses.length, breakevens: breakevens.length, closed: closed.length, winrate: pct(wins.length, wins.length + losses.length), rr, avgWin, avgLoss, total: trades.length };
  }, [trades, withdrawals]);

  const acctName = id => (accounts.find(a => a.id === id) || {}).name || "—";
  const patName = id => (patterns.find(p => p.id === id) || {}).name || "—";

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", background: C.bg, flexDirection: "column", gap: 14, fontFamily: "Inter, sans-serif" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{ width: 40, height: 40, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin .9s linear infinite" }} />
      <div style={{ color: C.accent, fontSize: 11, letterSpacing: 3 }}>LOADING YOUR DATA...</div>
    </div>
  );

  const navItems = [
    { id: "dashboard", icon: "📊", label: "Dashboard" },
    { id: "trades", icon: "📈", label: "Trades" },
    { id: "patterns", icon: "🔷", label: "Patterns" },
    { id: "pairs", icon: "💱", label: "Pairs" },
    { id: "charts", icon: "📉", label: "Charts" },
    { id: "backtest", icon: "🔬", label: "Backtesting" },
    { id: "rounds", icon: "🥊", label: "Fight Rounds" },
    { id: "compass", icon: "🧭", label: "AI Compass" },
    { id: "setupcheck", icon: "🔦", label: "Setup Check" },
    { id: "agentes", icon: "⚖️", label: "AI Agents" },
    { id: "reflections", icon: "📝", label: "Reflections" },
    { id: "accounts", icon: "💼", label: "Accounts" },
    { id: "withdrawals", icon: "💸", label: "Withdrawals" },
    { id: "library", icon: "📚", label: "Patterns Library" },
    { id: "links", icon: "🔗", label: "Study Links" },
    { id: "firms", icon: "🏢", label: "My Firms" },
    { id: "omissions", icon: "🎣", label: "Omissions" },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "Inter, sans-serif" }}>
      <style>{css}</style>
      {menuOpen && <div className="tus-overlay show" onClick={() => setMenuOpen(false)} />}

      {/* SIDEBAR */}
      <aside className={"tus-sidebar" + (menuOpen ? " open" : "")} style={{ width: 230, background: C.panel, borderRight: `1px solid ${C.border}`, display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ padding: "22px 20px 18px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIoAAAB4CAYAAAAt3Wp2AAADbElEQVR4nO3cS1bbQBBGYTkn28gikp1kpeyCIZtgDRmTAfjQCD1K/XBX1X+/cWJs61Lqlmxuz/9+L8CZH7OfAGIgFJgQyobXl6e32c/BG0JZIZJtNxazn7Yi+fXn723Gc/GGifJhb5IwYd4RynIeA7EQijkC9VikQzk7+Ov1iXIssqGsD/reopVY3kmGshXJVgAscD/JhWKdJGf/Ri0WqVBqIrn/H/VYZEI5isR6wJVj4cosTH7OfgIz9JgCapf2JSbK6NODQjRfJkrLuRpx1BznqlNPtKC8PI/RRk7OoWuUKEFdvZQ/w+zdlYvFrOVN6HGwyp9T+3g9HmPv8TxzEYpFlOlUihKBRZhQrPYOzqiAMsVwRObKLNoQCkzSnXpKj1iv1Nwziih0KCNCaDnwZ88nckhfLuF7eyGedjCP4Pn9nzpRRodw9Mbff/bVbbflMWt5nkhDQ1GbCKPNDKkpFELwZWRIh6EQQi4tIUl8HgXtQm+PW7y+PL3tfU1jT7mgVZu2EqGM+H5OzSf6I+MSfgfZI1kWkVBGHkiFSJZFJBS0IxSYSCxme1M53ZQkJgpf+GrHRDmgHkeJUFaIYxuhLHVx9P7ahneyobTGoUYqFOKoJxHK1UCI4zuJUCyI45j851F6BZJ9QSs3UZgcdSRCIY526S/hE0kf6UNBH4QCE4k1ykjZdzt3hFJBJY4SoRgpxlFKHUrrjkc9jlLqUGq03BfKHJZ8KNxRtpENhTvK10iFQhz1UofCaaWf1KFYEcc52Uv49zh6RpI5OKmJsj6QmQ9sb+lDIYY+0oZCIH3JrlFwDaF0xCV87MocR4lQKqjEUSIUI8U4SilD4Utd/aUMpUWP+0MZAyOUhZuHFrKhEMc1UqEQR730oRBHHylDIY7++PsogwLJtvNJOVGOMDnqSIRCHO3ShkIcfaULhUDG4PMoMCEUmBDKINlOgYQCk1ShZPst9iRVKBiHUGBCKDAhFJhIh5LtDu9I8h8zgE3Yez1Rt8JRp5j0qQd2hPJgUSdhyFCivtmRhQwFj0coMGF7DBP322Ol9YjnrbPrU49SJN65DUUxEs+v2W0o8MVlKJ5/s0bz+tpdhgJ/2B7DhIkCk6nXUbyej72aeZ2FiQKTaaEwTa6b+Z4xUYKZFcuUUJgm8bA9hgmnHpgQCkz+Ayc4yBiyj/OJAAAAAElFTkSuQmCC" alt="The Unknown Software" style={{ width: 62, height: "auto", flexShrink: 0, display: "block" }} />
            <div>
              <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 22, letterSpacing: 2, lineHeight: 1.05 }}>THE UNKNOWN<br /><span style={{ color: C.accent }}>SOFTWARE</span></div>
              <div style={{ fontSize: 9, color: C.text, letterSpacing: 2, marginTop: 4, lineHeight: 1.5 }}>YOUR COACH TRADING JOURNAL</div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 9, color: C.text, letterSpacing: 3, padding: "16px 20px 6px" }}>MENU</div>
        {navItems.map(n => { const sel = tab === n.id; return (
          <button key={n.id} onClick={() => { setTab(n.id); setMenuOpen(false); }}
            style={{ display: "flex", alignItems: "center", gap: 11, margin: "2px 10px", padding: "11px 12px", background: sel ? C.accent : "transparent", border: "none", borderRadius: 8, color: sel ? C.bg : C.text, fontSize: 14, fontWeight: sel ? 700 : 500, letterSpacing: 0.3, cursor: "pointer", width: "calc(100% - 20px)", textAlign: "left" }}>
            <span style={{ display: "flex", width: 22, justifyContent: "center", flexShrink: 0, color: sel ? C.bg : C.accent }}><NavIcon id={n.id} /></span>{n.label}
          </button>
        ); })}

        <div style={{ marginTop: "auto", padding: 16, borderTop: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 9, color: C.text, letterSpacing: 3, marginBottom: 6 }}>TOTAL P&L</div>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 26, color: stats.netPnl >= 0 ? C.green : C.red }}>{fmt(stats.netPnl)}</div>
          <div style={{ fontSize: 10, color: C.text, marginTop: 4 }}>{stats.total} trades · {stats.winrate} WR</div>
          {stats.totalWithdrawals > 0 && <div style={{ fontSize: 10, color: C.gold, marginTop: 3 }}>💸 {fmt(stats.totalWithdrawals)} withdrawn</div>}
          {saveStatus && <div style={{ fontSize: 10, color: C.accent, marginTop: 10, letterSpacing: 1 }}>{saveStatus}</div>}
        </div>
      </aside>

      {/* MAIN */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div className="tus-topbar" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 26px", borderBottom: `1px solid ${C.border}`, background: C.panel, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <button className="tus-hamburger" onClick={() => setMenuOpen(true)} style={{ background: "transparent", border: "none", color: C.accent, fontSize: 24, cursor: "pointer", padding: 0, lineHeight: 1 }}>☰</button>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 20, letterSpacing: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {{ dashboard: "DASHBOARD", trades: "TRADE LOG", patterns: "PATTERNS", pairs: "MY PAIRS", charts: "CHARTS", backtest: "BACKTESTING", rounds: "FIGHT ROUNDS", compass: "AI COMPASS", setupcheck: "SETUP CHECK", agentes: "AI AGENTS", reflections: "REFLECTIONS", accounts: "ACCOUNTS", withdrawals: "WITHDRAWALS", library: "PATTERNS LIBRARY", links: "STUDY LINKS", firms: "MY FIRMS", omissions: "OMISSIONS" }[tab]}
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {tab === "accounts" && <Btn onClick={() => setModal({ type: "account" })}>+ Account</Btn>}
            {tab === "trades" && <Btn onClick={() => setModal({ type: "trade" })}>+ Trade</Btn>}
            {tab === "patterns" && <Btn onClick={() => setModal({ type: "pattern" })}>+ Pattern</Btn>}
            {tab === "pairs" && <Btn onClick={() => setModal({ type: "pair" })}>+ Pair</Btn>}
            {tab === "backtest" && <Btn onClick={() => setModal({ type: "backtest" })}>+ Backtest Trade</Btn>}
            {tab === "withdrawals" && <Btn onClick={() => setModal({ type: "withdrawal" })}>+ Withdrawal</Btn>}
            {tab === "dashboard" && <>
              <Btn ghost onClick={() => setModal({ type: "pattern" })} color={C.accent}>+ Pattern</Btn>
              <Btn onClick={() => setModal({ type: "trade" })}>+ Trade</Btn>
            </>}
          </div>
        </div>

        <div className="fadein tus-content" style={{ flex: 1, padding: "22px 26px", overflowY: "auto" }}>
          {tab === "dashboard" && <Dashboard trades={trades} stats={stats} accounts={accounts} withdrawals={withdrawals} backtests={backtests} omissions={omissions} acctName={acctName} patName={patName} onViewTrade={id => setModal({ type: "view-trade", id })} />}
          {tab === "trades" && <TradeLog trades={trades} acctName={acctName} patName={patName} onView={id => setModal({ type: "view-trade", id })} />}
          {tab === "patterns" && <PatternLog patterns={patterns} trades={trades} onView={id => setModal({ type: "view-pattern", id })} />}
          {tab === "compass" && <Compass trades={trades} stats={stats} patName={patName} backtests={backtests} patternLib={patternLib} omissions={omissions} aiResult={aiResult} setAiResult={setAiResult} aiLoading={aiLoading} setAiLoading={setAiLoading} />}
          {tab === "setupcheck" && <SetupCheck trades={trades} backtests={backtests} patternLib={patternLib} patName={patName} reflections={reflections} />}
          {tab === "agentes" && <Agentes trades={trades} backtests={backtests} omissions={omissions} />}
          {tab === "reflections" && <Reflections reflections={reflections} onSave={saveReflections} />}
          {tab === "pairs" && <PairsLog pairs={pairs} onEdit={id => setModal({ type: "pair", id })} />}
          {tab === "charts" && <Charts trades={trades} accounts={accounts} acctName={acctName} backtests={backtests} />}
          {tab === "backtest" && <BacktestLog backtests={backtests} trades={trades} patterns={patterns} patName={patName} pairs={pairs} onView={id => setModal({ type: "view-backtest", id })} />}
          {tab === "rounds" && roundTables && <FightRounds tables={roundTables} onSave={saveRoundTables} />}
          {tab === "accounts" && <AccountLog accounts={accounts} trades={trades} withdrawals={withdrawals} onEdit={id => setModal({ type: "account", id })} />}
          {tab === "withdrawals" && <WithdrawalLog withdrawals={withdrawals} accounts={accounts} acctName={acctName} trades={trades} onEdit={id => setModal({ type: "withdrawal", id })} />}
          {tab === "library" && <PatternLibrary supaUrl={SUPA_URL} supaKey={SUPA_KEY} />}
          {tab === "links" && <StudyLinks supaUrl={SUPA_URL} supaKey={SUPA_KEY} />}
          {tab === "firms" && <Firms supaUrl={SUPA_URL} supaKey={SUPA_KEY} />}
          {tab === "omissions" && <Omissions supaUrl={SUPA_URL} supaKey={SUPA_KEY} />}
        </div>
      </div>

      {/* MODALS */}
      {modal?.type === "account" && (
        <AccountModal
          account={modal.id ? accounts.find(a => a.id === modal.id) : null}
          onClose={close}
          onSave={acc => { saveAccounts(modal.id ? accounts.map(a => a.id === modal.id ? acc : a) : [...accounts, acc]); close(); }}
          onDelete={id => { saveAccounts(accounts.filter(a => a.id !== id)); close(); }}
        />
      )}
      {modal?.type === "trade" && (
        <TradeModal
          trade={modal.id ? trades.find(t => t.id === modal.id) : null}
          accounts={accounts} patterns={patterns} pairs={pairs} allTrades={trades} onClose={close}
          onSave={t => {
            if (modal.id) {
              // editing: t is a single object
              saveTrades(trades.map(x => x.id === modal.id ? t : x));
            } else {
              // new: t may be an array (multiple accounts)
              const newTrades = Array.isArray(t) ? t : [t];
              saveTrades([...trades, ...newTrades]);
            }
            close();
          }}
          onDelete={id => { saveTrades(trades.filter(t => t.id !== id)); close(); }}
        />
      )}
      {modal?.type === "pattern" && (
        <PatternModal
          pattern={modal.id ? patterns.find(p => p.id === modal.id) : null}
          onClose={close}
          onSave={p => { savePatterns(modal.id ? patterns.map(x => x.id === modal.id ? p : x) : [...patterns, p]); close(); }}
          onDelete={id => { savePatterns(patterns.filter(p => p.id !== id)); close(); }}
        />
      )}
      {modal?.type === "backtest" && (
        <BacktestModal
          backtest={modal.id ? backtests.find(b => b.id === modal.id) : null}
          patterns={patterns} pairs={pairs} onClose={close}
          onSave={b => { saveBacktests(modal.id ? backtests.map(x => x.id === modal.id ? b : x) : [...backtests, b]); close(); }}
          onDelete={id => { saveBacktests(backtests.filter(b => b.id !== id)); close(); }}
        />
      )}
      {modal?.type === "view-backtest" && (
        <BacktestViewModal backtest={backtests.find(b => b.id === modal.id)} patName={patName} trades={trades} patterns={patterns}
          onClose={close} onEdit={() => setModal({ type: "backtest", id: modal.id })} />
      )}
      {modal?.type === "withdrawal" && (
        <WithdrawalModal withdrawal={modal.id ? withdrawals.find(w => w.id === modal.id) : null} accounts={accounts} onClose={close}
          onSave={w => { saveWithdrawals(modal.id ? withdrawals.map(x => x.id === modal.id ? w : x) : [...withdrawals, w]); close(); }}
          onDelete={id => { saveWithdrawals(withdrawals.filter(w => w.id !== id)); close(); }} />
      )}
      {modal?.type === "pair" && (
        <PairModal
          pair={modal.id ? pairs.find(p => p.id === modal.id) : null}
          onClose={close}
          onSave={p => { savePairs(modal.id ? pairs.map(x => x.id === modal.id ? p : x) : [...pairs, p]); close(); }}
          onDelete={id => { savePairs(pairs.filter(p => p.id !== id)); close(); }}
        />
      )}
      {modal?.type === "view-trade" && (
        <TradeViewModal trade={trades.find(t => t.id === modal.id)} acctName={acctName} patName={patName}
          allTrades={trades} patterns={patterns}
          onClose={close} onEdit={() => setModal({ type: "trade", id: modal.id })} />
      )}
      {modal?.type === "view-pattern" && (
        <PatternViewModal pattern={patterns.find(p => p.id === modal.id)} trades={trades}
          onClose={close} onEdit={() => setModal({ type: "pattern", id: modal.id })} />
      )}
    </div>
  );
}

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
function Dashboard({ trades, stats, accounts, withdrawals, backtests, omissions, acctName, patName, onViewTrade }) {
  const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const p2 = n => String(n).padStart(2, "0");
  const clk = `${p2(now.getUTCHours())}:${p2(now.getUTCMinutes())}:${p2(now.getUTCSeconds())} UTC`;

  const cc = useMemo(() => {
    const wr = arr => { const w = arr.filter(t => t.result === "win").length, l = arr.filter(t => t.result === "loss").length; return (w + l) ? Math.round(w / (w + l) * 100) : null; };
    const closed = trades.filter(t => t.result === "win" || t.result === "loss");
    const seq = [...closed].sort((a, b) => ((a.date || "") + (a.time || "")).localeCompare((b.date || "") + (b.time || "")));
    let run = 0, peak = 0, maxDD = 0; const pts = [];
    seq.forEach(t => { run += t.pnl || 0; peak = Math.max(peak, run); maxDD = Math.max(maxDD, peak - run); pts.push(run); });
    let streak = 0, streakType = null;
    for (let i = seq.length - 1; i >= 0; i--) { if (streakType === null) { streakType = seq[i].result; streak = 1; } else if (seq[i].result === streakType) streak++; else break; }
    const rec = closed.filter(t => Array.isArray(t.rules) && t.rules.length);
    const avgRules = rec.length ? +(rec.reduce((a, t) => a + t.rules.length, 0) / rec.length).toFixed(1) : null;
    const perfect = rec.filter(t => t.rules.length === 8);
    const wr8 = wr(perfect), wrBroken = wr(rec.filter(t => t.rules.length < 8));
    const perfectRate = rec.length ? perfect.length / rec.length : 0;
    const calSrc = [...trades, ...(backtests || [])].filter(x => x.conviction != null && x.conviction !== "" && (x.result === "win" || x.result === "loss"));
    const calBuckets = [{ k: "conv 8-10", lo: 8, hi: 10, exp: 90 }, { k: "conv 6-7", lo: 6, hi: 7, exp: 70 }, { k: "conv 4-5", lo: 4, hi: 5, exp: 50 }].map(b => {
      const items = calSrc.filter(x => { const c = Number(x.conviction); return c >= b.lo && c <= b.hi; });
      return { ...b, n: items.length, pct: items.length ? Math.round(items.filter(x => x.result === "win").length / items.length * 100) : null };
    });
    const sumBy = key => { const m = {}; closed.forEach(t => { const v = t[key]; if (!v) return; m[v] = (m[v] || 0) + (t.pnl || 0); }); return m; };
    const bestPair = Object.entries(sumBy("pair")).sort((a, b) => b[1] - a[1])[0];
    const worstSess = Object.entries(sumBy("session")).sort((a, b) => a[1] - b[1])[0];
    const dayMap = {}; closed.forEach(t => { if (!t.day) return; (dayMap[t.day] = dayMap[t.day] || []).push(t); });
    const bestDay = Object.entries(dayMap).map(([d, arr]) => ({ d, wr: wr(arr), n: arr.length })).filter(x => x.n >= 3 && x.wr != null).sort((a, b) => b.wr - a.wr)[0];
    const brokenCount = {}; for (let r = 1; r <= 8; r++) brokenCount[r] = 0;
    rec.forEach(t => { for (let r = 1; r <= 8; r++) { if (!t.rules.includes(r)) brokenCount[r]++; } });
    const mostBroken = Object.entries(brokenCount).sort((a, b) => b[1] - a[1])[0];
    const oms = omissions || []; const taken = closed.length;
    const harvest = (taken + oms.length) > 0 ? Math.round(taken / (taken + oms.length) * 100) : null;
    const rrNum = (stats && stats.avgLoss) ? +(stats.avgWin / Math.abs(stats.avgLoss)).toFixed(2) : null;
    const clamp = x => Math.max(0.05, Math.min(1, x));
    const calScore = (() => { const b = calBuckets.filter(x => x.pct != null); if (!b.length) return 0.3; const gap = b.reduce((a, x) => a + Math.abs(x.pct - x.exp), 0) / b.length; return clamp(1 - gap / 40); })();
    const radar = { "Discipline": clamp((avgRules || 0) / 8), "Calibration": calScore, "R:R": clamp((rrNum || 0.5) / 3), "Consistency": clamp((wr(closed) || 0) / 100), "Harvest": clamp((harvest || 0) / 100), "Patience": clamp(perfectRate) };
    const accs = (accounts || []).map(a => {
      const apnl = trades.filter(t => t.accountId === a.id).reduce((s, t) => s + (t.pnl || 0), 0);
      const wd = (withdrawals || []).filter(w => w.accountId === a.id).reduce((s, w) => s + (w.amount || 0), 0);
      return { name: a.name, pnl: apnl, wd, net: apnl - wd };
    }).sort((x, y) => y.pnl - x.pnl).slice(0, 3);
    return { pts, netClosed: run, peak: Math.round(peak), maxDD: Math.round(maxDD), streak, streakType, avgRules, wr8, wrBroken, calBuckets, bestPair, worstSess, bestDay, mostBroken, harvest, rrNum, radar, accs, winrate: wr(closed), tape: [...closed].reverse().slice(0, 7) };
  }, [trades, backtests, omissions, accounts, withdrawals, stats]);

  const Dot = () => <span style={{ width: 7, height: 7, borderRadius: "50%", background: C.accent, boxShadow: `0 0 8px ${C.accent}`, display: "inline-block", animation: "ccpulse 1.6s infinite" }} />;
  const Lab = ({ children }) => <div style={{ fontFamily: mono, fontSize: 9, letterSpacing: 2, color: C.muted, marginBottom: 10 }}>{children}</div>;
  const panel = { background: C.panel, border: `1px solid ${C.border}`, borderRadius: 11, padding: "14px 15px" };

  // top status bar + kpis always visible
  const Bar = (
    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", border: `1px solid ${C.border}`, background: "#0e141dcc", borderRadius: 10, padding: "9px 13px", marginBottom: 12 }}>
      <span style={{ fontFamily: mono, fontSize: 9.5, letterSpacing: 1, color: C.accent, border: `1px solid ${C.accent}44`, borderRadius: 20, padding: "3px 9px" }}>// COMMAND CENTER</span>
      {cc.avgRules != null && <span style={{ fontFamily: mono, fontSize: 9.5, letterSpacing: 1, color: C.soft || C.dim, border: `1px solid ${C.border}`, borderRadius: 20, padding: "3px 9px" }}>DISCIPLINE: {cc.avgRules} / 8</span>}
      <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 7, fontFamily: mono, fontSize: 9.5, color: C.dim }}><Dot /> LIVE <span style={{ color: C.dim }}>{clk}</span></span>
    </div>
  );

  if (!trades.length) return (
    <div>{Bar}<Empty text="Log your first trade to light up the command center." /></div>
  );

  // equity geometry
  const EW = 600, EH = 140; const pts = cc.pts.length ? cc.pts : [0];
  const mn = Math.min(0, ...pts), mx = Math.max(0, ...pts), rng = (mx - mn) || 1;
  const xy = (v, i) => { const x = pts.length <= 1 ? EW / 2 : (i / (pts.length - 1)) * EW; const y = EH - ((v - mn) / rng) * EH; return [x, y]; };
  const eqPoly = pts.map((v, i) => xy(v, i).map(z => z.toFixed(1)).join(",")).join(" ");
  const [lx, lyy] = xy(pts[pts.length - 1], pts.length - 1);
  const zeroY = EH - ((0 - mn) / rng) * EH;
  const eqUp = cc.netClosed >= 0;

  // radar geometry
  const RAX = ["Discipline", "Calibration", "R:R", "Consistency", "Harvest", "Patience"];
  const rcx = 120, rcy = 120, RR = 84;
  const ang = i => (-90 + i * 60) * Math.PI / 180;
  const rp = (i, f) => [rcx + Math.cos(ang(i)) * RR * f, rcy + Math.sin(ang(i)) * RR * f];
  const ring = f => RAX.map((_, i) => rp(i, f).map(z => z.toFixed(1)).join(",")).join(" ");
  const dataPoly = RAX.map((k, i) => rp(i, cc.radar[k]).map(z => z.toFixed(1)).join(",")).join(" ");
  const lblPos = i => { const [x, y] = rp(i, 1.18); return { x: x.toFixed(1), y: (y + 3).toFixed(1), anchor: Math.abs(Math.cos(ang(i))) < 0.3 ? "middle" : (Math.cos(ang(i)) > 0 ? "start" : "end") }; };

  const RULES = typeof TRADE_RULES !== "undefined" ? TRADE_RULES : {};
  const marItems = [
    cc.bestPair && `BEST PAIR  ·  ${cc.bestPair[0]} ${fmt(cc.bestPair[1])}`,
    cc.worstSess && `WORST SESSION  ·  ${cc.worstSess[0]} ${fmt(cc.worstSess[1])}`,
    cc.bestDay && `BEST DAY  ·  ${cc.bestDay.d} ${cc.bestDay.wr}% WR`,
    cc.streakType && `STREAK  ·  ${cc.streakType === "win" ? "▲" : "▼"} ${cc.streak} ${cc.streakType === "win" ? "WINS" : "LOSSES"}`,
    cc.harvest != null && `HARVEST RATE  ·  ${cc.harvest}%`,
    (cc.mostBroken && cc.mostBroken[1] > 0) && `MOST BROKEN RULE  ·  ${RULES[Number(cc.mostBroken[0])] || ("R" + cc.mostBroken[0])}`,
  ].filter(Boolean);

  const kpis = [
    { k: "NET P&L", v: fmt(stats.netPnl), c: stats.netPnl >= 0 ? C.accent : C.red },
    { k: "WIN RATE", v: stats.winrate, c: C.text },
    { k: "AVG R:R", v: cc.rrNum != null ? cc.rrNum + "R" : "—", c: C.soft || C.text },
    { k: "TRADES", v: stats.total, c: C.text },
    { k: "STREAK", v: cc.streakType ? `${cc.streakType === "win" ? "▲" : "▼"} ${cc.streak}${cc.streakType === "win" ? "W" : "L"}` : "—", c: cc.streakType === "loss" ? C.red : C.accent },
    { k: "8/8 RULES", v: cc.wr8 != null ? cc.wr8 + "%" : "—", c: C.accent },
  ];

  return (
    <div>
      {Bar}

      <div className="stat7" style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 8, marginBottom: 12 }}>
        {kpis.map(s => (
          <div key={s.k} style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 9, padding: "9px 11px" }}>
            <div style={{ fontFamily: mono, fontSize: 8, letterSpacing: 1.5, color: C.muted, marginBottom: 5 }}>{s.k}</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 23, lineHeight: 1, color: s.c }}>{s.v}</div>
          </div>
        ))}
      </div>

      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 10 }}>
        {/* EQUITY */}
        <div style={{ ...panel, boxShadow: `0 0 18px ${C.accent}22` }}>
          <Lab><Dot /> EQUITY CURVE · CUMULATIVE P&L</Lab>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 34, color: eqUp ? C.accent : C.red, lineHeight: 1 }}>{fmt(cc.netClosed)}</div>
          <div style={{ fontFamily: mono, fontSize: 10, color: C.dim, marginTop: 2 }}>peak {fmt(cc.peak)} · max drawdown −{fmt(cc.maxDD).replace("-", "").replace("+", "")} · {cc.pts.length} trades</div>
          <svg viewBox={`0 0 ${EW} ${EH}`} preserveAspectRatio="none" style={{ width: "100%", height: 150, display: "block", marginTop: 6 }}>
            <defs><linearGradient id="ccEq" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.accent} stopOpacity="0.28" /><stop offset="100%" stopColor={C.accent} stopOpacity="0" /></linearGradient></defs>
            {mn < 0 && mx > 0 && <line x1="0" y1={zeroY} x2={EW} y2={zeroY} stroke={C.border} strokeWidth="1" strokeDasharray="3,4" />}
            {pts.length > 1 && <polygon fill="url(#ccEq)" points={`0,${EH} ${eqPoly} ${EW},${EH}`} />}
            {pts.length > 1 && <polyline fill="none" stroke={C.accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" points={eqPoly} style={{ filter: `drop-shadow(0 0 4px ${C.accent}66)` }} />}
            <circle cx={lx} cy={lyy} r="3.5" fill={C.accent} style={{ filter: `drop-shadow(0 0 5px ${C.accent})` }} />
          </svg>
        </div>

        {/* EDGE RADAR */}
        <div style={{ ...panel, boxShadow: `0 0 18px ${C.accent}22` }}>
          <Lab>◈ EDGE MAP · YOUR REAL EDGE</Lab>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <svg viewBox="-54 -4 348 252" style={{ width: "100%", maxWidth: 320 }}>
              <g fill="none" stroke={C.border} strokeWidth="1">
                <polygon points={ring(1)} /><polygon points={ring(0.66)} /><polygon points={ring(0.33)} />
              </g>
              <g stroke={C.border} strokeWidth="1">{RAX.map((_, i) => { const [x, y] = rp(i, 1); return <line key={i} x1={rcx} y1={rcy} x2={x.toFixed(1)} y2={y.toFixed(1)} />; })}</g>
              <polygon points={dataPoly} fill={`${C.accent}22`} stroke={C.accent} strokeWidth="2" style={{ filter: `drop-shadow(0 0 6px ${C.accent}66)` }} />
              {RAX.map((k, i) => { const [x, y] = rp(i, cc.radar[k]); return <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r="2.6" fill={C.accent} />; })}
              {RAX.map((k, i) => { const l = lblPos(i); return <text key={i} x={l.x} y={l.y} textAnchor={l.anchor} style={{ fontFamily: mono, fontSize: 8.5, fill: C.dim }}>{k.toUpperCase()}</text>; })}
            </svg>
          </div>
        </div>
      </div>

      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 10, marginTop: 10 }}>
        {/* EXECUTION TAPE */}
        <div style={panel}>
          <Lab>▸ EXECUTION TAPE · LATEST TRADES</Lab>
          <div style={{ fontFamily: mono, fontSize: 10.5 }}>
            {cc.tape.map((t, i) => {
              const win = t.result === "win";
              return (
                <div key={t.id || i} onClick={() => onViewTrade && onViewTrade(t.id)} style={{ display: "grid", gridTemplateColumns: "48px 1fr auto auto", gap: 8, alignItems: "center", padding: "6px 0", borderBottom: i < cc.tape.length - 1 ? `1px solid ${C.border}55` : "none", cursor: "pointer" }}>
                  <span style={{ fontSize: 8, letterSpacing: 1, borderRadius: 3, padding: "1px 5px", border: `1px solid ${win ? C.accent : C.red}55`, color: win ? C.accent : C.red, textAlign: "center" }}>{win ? "WIN" : "LOSS"}</span>
                  <span style={{ color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.pair} <span style={{ color: C.muted, fontSize: 9 }}>· {t.session || "—"}{Array.isArray(t.rules) && t.rules.length ? ` · ${t.rules.length}/8` : ""}</span></span>
                  <span style={{ color: win ? C.accent : C.red, fontSize: 9.5 }}>{t.conviction ? `conv ${t.conviction}` : ""}</span>
                  <span style={{ color: win ? C.accent : C.red, textAlign: "right" }}>{fmt(t.pnl)}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* DISCIPLINE + CALIBRATION */}
        <div style={panel}>
          <Lab>◉ DISCIPLINE & CALIBRATION</Lab>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="92" height="92" viewBox="0 0 92 92" style={{ flexShrink: 0 }}>
              <circle cx="46" cy="46" r="38" fill="none" stroke={C.border} strokeWidth="9" />
              <circle cx="46" cy="46" r="38" fill="none" stroke={C.accent} strokeWidth="9" strokeLinecap="round" strokeDasharray="238.8" strokeDashoffset={238.8 * (1 - (cc.avgRules || 0) / 8)} transform="rotate(-90 46 46)" style={{ filter: `drop-shadow(0 0 5px ${C.accent}66)` }} />
              <text x="46" y="44" textAnchor="middle" fontFamily="Bebas Neue, sans-serif" fontSize="24" fill={C.accent}>{cc.avgRules != null ? cc.avgRules : "—"}</text>
              <text x="46" y="58" textAnchor="middle" style={{ fontFamily: mono, fontSize: 8, fill: C.dim }}>/ 8 RULES</text>
            </svg>
            <div>
              <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 30, color: C.accent, lineHeight: 1 }}>{cc.wr8 != null ? cc.wr8 + "%" : "—"}</div>
              <div style={{ fontFamily: mono, fontSize: 9.5, color: C.dim, marginTop: 3 }}>win rate at 8/8 rules</div>
              {cc.wrBroken != null && <div style={{ fontFamily: mono, fontSize: 9.5, color: C.soft || C.dim, marginTop: 6 }}>vs {cc.wrBroken}% breaking one</div>}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 7, marginTop: 12 }}>
            {cc.calBuckets.map(b => (
              <div key={b.k} style={{ display: "flex", alignItems: "center", gap: 9, fontFamily: mono, fontSize: 10 }}>
                <span style={{ width: 54, color: C.text }}>{b.k}</span>
                <span style={{ flex: 1, height: 6, borderRadius: 3, background: C.bg, overflow: "hidden" }}><i style={{ display: "block", height: "100%", borderRadius: 3, width: `${b.pct || 0}%`, background: b.pct == null ? C.muted : (b.pct >= b.exp - 12 ? C.accent : C.red) }} /></span>
                <span style={{ width: 54, textAlign: "right", color: b.pct == null ? C.muted : C.text }}>{b.pct == null ? "—" : b.pct + "%"} <span style={{ color: C.muted }}>n{b.n}</span></span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ACCOUNTS */}
      {cc.accs.length > 0 && (
        <div style={{ ...panel, marginTop: 10 }}>
          <Lab>▦ PROP FIRM ACCOUNTS</Lab>
          <div className="rgrid" style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(3, cc.accs.length)},1fr)`, gap: 8 }}>
            {cc.accs.map((a, i) => (
              <div key={i} style={{ border: `1px solid ${C.border}`, background: C.panel2, borderRadius: 8, padding: "10px 11px" }}>
                <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 15, letterSpacing: 1 }}>{a.name}</div>
                <div style={{ fontFamily: mono, fontSize: 11, color: a.pnl >= 0 ? C.accent : C.red, marginTop: 3 }}>{fmt(a.pnl)} <span style={{ color: C.dim }}>P&L</span></div>
                <div style={{ fontFamily: mono, fontSize: 9, color: C.dim }}>withdrawn {fmt(a.wd)} · net {fmt(a.net)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MARQUEE */}
      {marItems.length > 0 && (
        <div style={{ margin: "10px 0 4px", border: `1px solid ${C.border}`, background: "#0e141dcc", borderRadius: 9, overflow: "hidden", whiteSpace: "nowrap" }}>
          <div style={{ display: "inline-block", padding: "8px 0", fontFamily: mono, fontSize: 10, color: C.dim, animation: "ccmarq 28s linear infinite" }}>
            {[...marItems, ...marItems].map((m, i) => <span key={i} style={{ margin: "0 22px" }}>{m}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}

function TradeRow({ t, acctName, patName, onClick, full = false }) {
  const meta = { win: { c: C.green, i: "▲" }, loss: { c: C.red, i: "▼" }, pending: { c: C.gold, i: "◌" }, breakeven: { c: C.muted, i: "─" } };
  const r = meta[t.result] || meta.pending;
  return (
    <div onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 10, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "11px 14px", marginBottom: 6, cursor: "pointer" }}>
      <div style={{ fontSize: 18, color: r.c, width: 20, textAlign: "center", flexShrink: 0 }}>{r.i}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {t.pair}
          <span style={{ fontSize: 9, padding: "1px 6px", borderRadius: 3, fontWeight: 700, background: t.type === "buy" ? "rgba(16,217,138,.15)" : "rgba(246,59,59,.15)", color: t.type === "buy" ? C.green : C.red, border: `1px solid ${t.type === "buy" ? C.green : C.red}44` }}>{(t.type || "").toUpperCase()}</span>
          {t.patternId && <Tag>{patName(t.patternId)}</Tag>}
        </div>
        <div style={{ fontSize: 10, color: C.dim, marginTop: 3 }}>
          {[t.date, t.time, t.day, full && t.session, acctName(t.accountId)].filter(Boolean).join(" · ")}
        </div>
      </div>
      {full && t.emotion && <Tag>{t.emotion}</Tag>}
      <div style={{ textAlign: "right", flexShrink: 0 }}>
        <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 16, color: (t.pnl || 0) >= 0 ? C.green : C.red }}>{fmt(t.pnl)}</div>
        {t.riskPct && <div style={{ fontSize: 10, color: C.dim }}>Risk: {t.riskPct}%</div>}
      </div>
      <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
        {t.entryLink && <a href={t.entryLink} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ fontSize: 10, padding: "3px 7px", background: "#071520", border: `1px solid ${C.accent}33`, color: C.accent, borderRadius: 3 }}>↗ Entry</a>}
        {t.exitLink && <a href={t.exitLink} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ fontSize: 10, padding: "3px 7px", background: "#071a10", border: `1px solid ${C.green}33`, color: C.green, borderRadius: 3 }}>↗ Exit</a>}
      </div>
    </div>
  );
}

function TradeLog({ trades, acctName, patName, onView }) {
  if (!trades.length) return <Empty text="No trades yet. Add your first one!" />;
  return <div>{[...trades].reverse().map(t => <TradeRow key={t.id} t={t} acctName={acctName} patName={patName} onClick={() => onView(t.id)} full />)}</div>;
}

function PatternLog({ patterns, trades, onView }) {
  if (!patterns.length) return <Empty text="No patterns yet. Document your setups!" />;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: 14 }}>
      {patterns.map(p => {
        const pt = trades.filter(t => t.patternId === p.id);
        const wins = pt.filter(t => t.result === "win").length;
        const pnl = pt.reduce((a, t) => a + (t.pnl || 0), 0);
        return (
          <div key={p.id} onClick={() => onView(p.id)} style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18, cursor: "pointer" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
              <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, letterSpacing: 2 }}>{p.name}</div>
              {p.timeframe && <span style={{ fontSize: 10, color: C.accent, background: `${C.accent}15`, padding: "2px 7px", borderRadius: 3 }}>{p.timeframe}</span>}
            </div>
            {p.description && <div style={{ fontSize: 11, color: C.dim, lineHeight: 1.7, marginBottom: 10 }}>{p.description}</div>}
            {p.rules && <pre style={{ fontSize: 11, color: C.text, lineHeight: 1.8, background: C.bg, padding: 10, borderRadius: 6, marginBottom: 10, whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{p.rules}</pre>}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {p.session && <Tag>{p.session}</Tag>}
              {pt.length > 0 && <Tag color={C.accent}>{wins}/{pt.length} wins · {fmt(pnl)}</Tag>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Compass({ trades, stats, patName, backtests, patternLib, omissions, aiResult, setAiResult, aiLoading, setAiLoading }) {
  backtests = backtests || [];
  patternLib = patternLib || [];
  omissions = omissions || [];
  const [question, setQuestion] = useState("");
  const [qAnswer, setQAnswer] = useState(null);
  const [asking, setAsking] = useState(false);
  const insights = [];
  if (trades.length >= 3) {
    if (stats.avgLoss > stats.avgWin * 1.5) insights.push("⚠️ Your average loss is 1.5x your average win. Tighten your stop or extend your target.");
    if (parseFloat(stats.winrate) > 60) insights.push("✅ Strong win rate (" + stats.winrate + "). Protect that edge.");
    if (parseFloat(stats.winrate) < 40) insights.push("🔴 Win rate is low (" + stats.winrate + "). Review your entry criteria.");
    if (parseFloat(stats.rr) > 0 && parseFloat(stats.rr) < 1) insights.push("📐 R:R is below 1:1. Look for better risk/reward setups.");
    if (parseFloat(stats.rr) >= 2) insights.push("📐 Excellent R:R of " + stats.rr + ":1. Keep that discipline.");
    const em = {};
    trades.forEach(t => { if (t.emotion) em[t.emotion] = (em[t.emotion] || 0) + (t.result === "loss" ? 1 : 0); });
    const worst = Object.entries(em).sort((a, b) => b[1] - a[1])[0];
    if (worst?.[1] > 0) insights.push(`🧠 You lose more when feeling "${worst[0]}". Consider pausing in that state.`);
    const dayMap = {};
    trades.forEach(t => { if (t.day) { if (!dayMap[t.day]) dayMap[t.day] = { w: 0, t: 0 }; dayMap[t.day].t++; if (t.result === "win") dayMap[t.day].w++; } });
    const best = Object.entries(dayMap).sort((a, b) => (b[1].w / b[1].t) - (a[1].w / a[1].t))[0];
    if (best) insights.push(`📅 Best day: ${best[0]} (${Math.round(best[1].w / best[1].t * 100)}% WR).`);
  }

  // --- library tallies (computed in JS so the AI reasons on hard numbers) ---
  const LIB_RULE_LABELS = { 1:"R1 3-touches", 2:"R2 triple-confirmation", 3:"R3 SL-structure", 4:"R4 TP-pattern-end", 5:"R5 risk", 6:"R6 spread-exception", 7:"R7 pattern-in-pullback", 8:"R8 pattern-size" };
  const libStats = (() => {
    const invalidByRule = {}, byPatternValid = {}, byPatternInvalid = {}, byPair = {};
    let valid = 0, invalid = 0;
    patternLib.forEach(e => {
      const isInvalid = e.verdict === "no_es";
      if (isInvalid) invalid++; else valid++;
      (e.rules || []).forEach(r => { if (isInvalid) invalidByRule[r] = (invalidByRule[r] || 0) + 1; });
      const pt = e.pattern_type || "unknown";
      if (isInvalid) byPatternInvalid[pt] = (byPatternInvalid[pt] || 0) + 1;
      else byPatternValid[pt] = (byPatternValid[pt] || 0) + 1;
      if (e.pair) { if (!byPair[e.pair]) byPair[e.pair] = { valid: 0, invalid: 0 }; byPair[e.pair][isInvalid ? "invalid" : "valid"]++; }
    });
    const topRule = Object.entries(invalidByRule).sort((a, b) => b[1] - a[1])[0];
    return { total: patternLib.length, valid, invalid, invalidByRule, byPatternValid, byPatternInvalid, byPair, topInvalidatingRule: topRule ? `R${topRule[0]} (${topRule[1]}x)` : "none yet" };
  })();

  const runAI = async () => {
    if (!trades.length && !backtests.length && !patternLib.length && !omissions.length) return;
    setAiLoading(true); setAiResult(null);

    // one small AI call, returns plain text (no fragile JSON parsing per call)
    const askAI = async (prompt, maxTokens = 450) => {
      const res = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: maxTokens, messages: [{ role: "user", content: prompt }] }) });
      if (!res.ok) throw new Error("status " + res.status);
      const data = await res.json();
      return (data.content || []).map(b => b.text || "").join("").trim();
    };

    // compact data payloads (kept small so each call finishes well under the timeout)
    const statsData = JSON.stringify({ total: trades.length, wins: stats.wins, losses: stats.losses, winrate: stats.winrate, avgWin: stats.avgWin.toFixed(2), avgLoss: stats.avgLoss.toFixed(2), rr: stats.rr, totalPnl: stats.totalPnl.toFixed(2) });
    const tradesData = JSON.stringify(trades.slice(-30).map(t => ({ pair: t.pair, type: t.type, pattern: patName(t.patternId), session: t.session, emotion: t.emotion || "-", result: t.result, pnl: t.pnl })));
    const btData = JSON.stringify(backtests.slice(-20).map(b => ({ pair: b.pair, pattern: patName(b.patternId), result: b.result, pnl: b.pnl, reason: (b.reason || "").slice(0, 100) })));
    const libData = JSON.stringify(patternLib.slice(-40).map(e => ({ pattern: e.pattern_type, pair: e.pair, verdict: e.verdict === "no_es" ? "INVALID" : "VALID", sub: e.sub_verdict, rules: e.rules, why: (e.description || "").slice(0, 120) })));
    const omData = JSON.stringify(omissions.slice(-40).map(e => ({ pattern: e.pattern_type, pair: e.pair, dir: e.direction, reason: e.reason, outcome: e.would_have, amount: e.amount, why: (e.description || "").slice(0, 100) })));
    const emo = {};
    trades.forEach(t => { const e = t.emotion || "unspecified"; if (!emo[e]) emo[e] = { w: 0, l: 0 }; if (t.result === "win") emo[e].w++; else if (t.result === "loss") emo[e].l++; });
    const emoData = JSON.stringify({ byEmotion: emo, winrate: stats.winrate });
    const overview = JSON.stringify({ trades: trades.length, backtests: backtests.length, libraryCases: patternLib.length, omissions: omissions.length, winrate: stats.winrate, rr: stats.rr, topInvalidatingRule: libStats.topInvalidatingRule });

    const base = "You are an expert forex trading coach. Reply in English, plain text only, no markdown, no preamble. ";

    const calls = {
      trades: trades.length ? askAI(base + "In 2-4 sentences, analyze these real trades. STATS: " + statsData + " TRADES: " + tradesData) : Promise.resolve("No real trades logged yet."),
      backtest: backtests.length ? askAI(base + "In 2-4 sentences, analyze this backtesting (setups studied, not taken live). DATA: " + btData) : Promise.resolve("No backtests logged yet."),
      library: patternLib.length ? askAI(base + "In 3-5 sentences analyze this pattern library. Call out which rule most often INVALIDATES a pattern, which pattern is most often invalid, and what separates VALID from INVALID. RULE LEGEND: " + JSON.stringify(LIB_RULE_LABELS) + " TALLIES: " + JSON.stringify(libStats) + " CASES: " + libData, 550) : Promise.resolve("No library cases yet."),
      omissions: omissions.length ? askAI(base + "In 3-5 sentences analyze the valid setups this trader SAW but did NOT take (their omissions / missed trades). Point out the reason they skip most, whether they are skipping winners (the cost of hesitation), and one concrete fix. Each case has reason, outcome (would_have win/loss), amount. DATA: " + omData) : Promise.resolve("No omissions logged yet."),
      psychology: (trades.length || patternLib.length) ? askAI(base + "In 3-5 sentences give a psychological read and concrete recommendations based on the trader's logged emotions and relationship to winning and losing, framed through Buddhism and Taoism: non-attachment to outcome (the trade does not define the person), impermanence/anicca (each result arises and passes), wu wei (not forcing, flowing with the market), and the Taoist farmer parable (a single result cannot be judged in isolation). Apply soberly and specifically to this data, no empty mysticism. DATA: " + emoData, 550) : Promise.resolve("Log trades with emotions to get a psychological read."),
      combined: askAI(base + "In 3-5 sentences, synthesize the trader's whole picture across real trades, backtesting, pattern library, and omissions (missed setups) into one coherent read. OVERVIEW: " + overview),
      oneThingToFocusOn: askAI(base + "In ONE sentence, state the single most important thing this trader should work on next. OVERVIEW: " + overview, 120),
    };

    try {
      const keys = Object.keys(calls);
      const settled = await Promise.all(keys.map(k => calls[k].catch(() => "(this section timed out — press AI Analysis again)")));
      const out = {};
      keys.forEach((k, i) => { out[k] = settled[i]; });
      setAiResult(out);
    } catch (e) { setAiResult({ error: true }); }
    setAiLoading(false);
  };

  const askQuestion = async () => {
    const q = question.trim();
    if (!q) return;
    setAsking(true); setQAnswer(null);
    try {
      const statsData = JSON.stringify({ total: trades.length, wins: stats.wins, losses: stats.losses, winrate: stats.winrate, avgWin: stats.avgWin.toFixed(2), avgLoss: stats.avgLoss.toFixed(2), rr: stats.rr, totalPnl: stats.totalPnl.toFixed(2) });
      const tradesData = JSON.stringify(trades.slice(-40).map(t => ({ pair: t.pair, type: t.type, pattern: patName(t.patternId), session: t.session, day: t.day, emotion: t.emotion || "-", result: t.result, pnl: t.pnl, rules: t.rules })));
      const btData = JSON.stringify(backtests.slice(-25).map(b => ({ pair: b.pair, pattern: patName(b.patternId), result: b.result, pnl: b.pnl })));
      const libData = JSON.stringify(patternLib.slice(-40).map(e => ({ pattern: e.pattern_type, pair: e.pair, verdict: e.verdict === "no_es" ? "INVALID" : "VALID", rules: e.rules })));
      const prompt = "You are an expert forex trading coach with full access to this trader's own logged data. Answer the trader's question directly, specifically and honestly, REPLYING IN THE SAME LANGUAGE THE TRADER USED IN THEIR QUESTION, plain text only, no markdown, no preamble. Base your answer ONLY on the data provided; if the data is insufficient, say so plainly. Keep it under 6 sentences unless the question truly needs more. STATS: " + statsData + " REAL_TRADES: " + tradesData + " BACKTESTS: " + btData + " LIBRARY: " + libData + " RULE_LEGEND: " + JSON.stringify(LIB_RULE_LABELS) + " QUESTION: " + q;
      const res = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: 700, messages: [{ role: "user", content: prompt }] }) });
      if (!res.ok) throw new Error("status " + res.status);
      const data = await res.json();
      setQAnswer((data.content || []).map(b => b.text || "").join("").trim() || "(no answer)");
    } catch (e) { setQAnswer("__ERROR__"); }
    setAsking(false);
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 22 }}>
        <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 44, color: C.accent }}>⊕</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 22, letterSpacing: 3 }}>YOUR TRADER'S COMPASS</div>
          <div style={{ fontSize: 10, color: C.muted, marginTop: 3 }}>{trades.length} trades · {backtests.length} backtests · {patternLib.length} library cases</div>
        </div>
        <Btn onClick={runAI} disabled={aiLoading || (!trades.length && !backtests.length && !patternLib.length)}>{aiLoading ? "Analyzing..." : "⊕ AI Analysis"}</Btn>
      </div>

      <SLabel>AUTO INSIGHTS</SLabel>
      {!insights.length
        ? <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "14px 16px", marginBottom: 20, color: C.dim, fontSize: 13 }}>Log at least 3 trades to generate insights.</div>
        : insights.map((ins, i) => (
          <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "13px 15px", marginBottom: 8 }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.accent, flexShrink: 0, marginTop: 6 }} />
            <div style={{ fontSize: 13, lineHeight: 1.7 }}>{ins}</div>
          </div>
        ))}

      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, margin: "18px 0 22px" }}>
        {[["WIN RATE", stats.winrate], ["AVG R:R", stats.rr !== "—" ? stats.rr + ":1" : "—"], ["AVG WIN", fmt(stats.avgWin)], ["AVG LOSS", fmt(stats.avgLoss)], ["WINNERS", stats.wins], ["LOSERS", stats.losses]].map(([l, v]) => (
          <div key={l} style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: "12px 14px" }}>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 6 }}>{l}</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, color: C.accent }}>{v}</div>
          </div>
        ))}
      </div>

      <SLabel>💬 ASK YOUR DATA</SLabel>
      <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: "15px 17px", marginBottom: 22 }}>
        <div style={{ fontSize: 12, color: C.dim, marginBottom: 10, lineHeight: 1.6 }}>Ask anything about your own trades, backtests and library — e.g. "Why do I lose on Tuesdays?", "What's my best setup?", "Which rule do I break most when losing?"</div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><MicButton onText={t => setQuestion(v => (v ? v + " " : "") + t)} /></div>
        <textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="Type your question..." rows={2}
          style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px", color: C.text, fontFamily: "Inter, sans-serif", fontSize: 13, resize: "vertical", marginBottom: 10 }} />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Btn onClick={askQuestion} disabled={asking || !question.trim()}>{asking ? "Thinking..." : "Ask"}</Btn>
        </div>
        {asking && (
          <div style={{ textAlign: "center", padding: "18px 0" }}>
            <div style={{ width: 28, height: 28, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin .9s linear infinite", margin: "0 auto" }} />
          </div>
        )}
        {qAnswer && !asking && (
          <div style={{ marginTop: 12, background: qAnswer === "__ERROR__" ? "transparent" : `${C.accent}0a`, border: `1px solid ${qAnswer === "__ERROR__" ? C.red : C.accent}44`, borderRadius: 8, padding: "13px 15px" }}>
            <div style={{ fontSize: 13, color: qAnswer === "__ERROR__" ? C.red : C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{qAnswer === "__ERROR__" ? "Could not get an answer. Try again." : qAnswer}</div>
          </div>
        )}
      </div>

      {aiLoading && (
        <div style={{ background: C.panel, border: `1px solid ${C.accent}33`, borderRadius: 10, padding: "32px 20px", textAlign: "center" }}>
          <div style={{ width: 36, height: 36, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin .9s linear infinite", margin: "0 auto 14px" }} />
          <div style={{ color: C.accent, fontSize: 12, letterSpacing: 2 }}>CLAUDE IS ANALYZING YOUR DATA...</div>
        </div>
      )}

      {aiResult && !aiLoading && (aiResult.error
        ? <div style={{ color: C.red, fontSize: 13, padding: 16 }}>Could not generate analysis. Try again.</div>
        : <div>
            <SLabel>⊕ AI DEEP ANALYSIS</SLabel>
            {[["📈 REAL TRADES", aiResult.trades, C.green], ["📊 BACKTESTING", aiResult.backtest, C.gold], ["📚 PATTERNS LIBRARY", aiResult.library, C.accent], ["🎣 OMISSIONS", aiResult.omissions, C.red]].map(([t, v, c]) => (
              <div key={t} style={{ background: C.panel, border: `1px solid ${C.border}`, borderLeft: `3px solid ${c}`, borderRadius: 10, padding: "15px 17px", marginBottom: 12 }}>
                <div style={{ fontSize: 9, color: c, letterSpacing: 2, marginBottom: 8 }}>{t}</div>
                <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{v}</div>
              </div>
            ))}
            <div style={{ background: `${C.accent}0a`, border: `1px solid ${C.accent}44`, borderRadius: 10, padding: "15px 17px", marginBottom: 12 }}>
              <div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 8 }}>🧭 COMBINED ANALYSIS</div>
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{aiResult.combined}</div>
            </div>
            <div style={{ background: `${C.gold}0a`, border: `1px solid ${C.gold}44`, borderRadius: 10, padding: "15px 17px", marginBottom: 12 }}>
              <div style={{ fontSize: 9, color: C.gold, letterSpacing: 2, marginBottom: 8 }}>🧘 PSYCHOLOGY · BUDDHISM &amp; TAOISM</div>
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{aiResult.psychology}</div>
            </div>
            <div style={{ background: `${C.accent}08`, border: `1px solid ${C.accent}55`, borderRadius: 10, padding: "15px 17px" }}>
              <div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 8 }}>#1 THING TO FOCUS ON</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: C.accent }}>{aiResult.oneThingToFocusOn}</div>
            </div>
          </div>
      )}
    </div>
  );
}

const SETUP_PATTERNS = [
  { value: "bull_flag", label: "Bull Flag" },
  { value: "bear_flag", label: "Bear Flag" },
  { value: "symmetrical_triangle", label: "Symmetrical Triangle" },
  { value: "expanding_triangle", label: "Expanding Triangle" },
  { value: "ascending_channel", label: "Ascending Channel" },
  { value: "descending_channel", label: "Descending Channel" },
  { value: "rising_wedge", label: "Rising Wedge" },
  { value: "falling_wedge", label: "Falling Wedge" },
  { value: "the_arc", label: "The Arc" },
];
const setupPatLabel = (v) => (SETUP_PATTERNS.find(p => p.value === v) || {}).label || v;
const setupLibV = (verdict, sub) => verdict === "no_es" ? { c: C.red, t: "INVALID" } : (sub === "casi_perfecto" ? { c: C.gold, t: "VALID · near" } : { c: C.green, t: "VALID" });

function MicButton({ onText, lang = "es-ES" }) {
  const [listening, setListening] = useState(false);
  const [recRef] = useState(() => ({ r: null }));
  const SR = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  if (!SR) return null;
  const toggle = () => {
    if (listening && recRef.r) { recRef.r.stop(); return; }
    const r = new SR(); r.lang = lang; r.continuous = true; r.interimResults = false;
    r.onresult = (e) => { let txt = ""; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) txt += e.results[i][0].transcript; } if (txt) onText(txt.trim()); };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    try { r.start(); recRef.r = r; setListening(true); } catch (err) { setListening(false); }
  };
  return (
    <button type="button" onClick={toggle} title="Dictar por voz" style={{ background: listening ? C.accent : C.bg, color: listening ? C.bg : C.accent, border: `1px solid ${C.accent}`, borderRadius: 8, padding: "7px 12px", cursor: "pointer", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 }}>
      {listening ? "● Recording…" : "🎤 Speak"}
    </button>
  );
}

const REFL_CATS = ["Technical", "Psychological", "General"];

function Reflections({ reflections, onSave }) {
  const [text, setText] = useState("");
  const [cat, setCat] = useState("Technical");
  const [pair, setPair] = useState("");
  const [tf, setTf] = useState("");
  const [q, setQ] = useState("");
  const [aiQ, setAiQ] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiRes, setAiRes] = useState(null);
  const [editId, setEditId] = useState(null);
  const [eText, setEText] = useState(""); const [eCat, setECat] = useState("Technical"); const [ePair, setEPair] = useState(""); const [eTf, setETf] = useState("");
  const add = () => {
    if (!text.trim()) return;
    onSave([...reflections, { id: uid(), text: text.trim(), category: cat, pair: pair.trim(), timeframe: tf, created_at: new Date().toISOString() }]);
    setText(""); setPair(""); setTf("");
  };
  const del = (id) => { if (confirm("Delete this reflection?")) onSave(reflections.filter(r => r.id !== id)); };
  const startEdit = (r) => { setEditId(r.id); setEText(r.text || ""); setECat(r.category || "Technical"); setEPair(r.pair || ""); setETf(r.timeframe || ""); };
  const cancelEdit = () => setEditId(null);
  const saveEdit = () => { if (!eText.trim()) return; onSave(reflections.map(r => r.id === editId ? { ...r, text: eText.trim(), category: eCat, pair: ePair.trim(), timeframe: eTf } : r)); setEditId(null); };
  const runAsk = async () => {
    const qq = aiQ.trim(); if (!qq || !reflections.length) return;
    setAiBusy(true); setAiRes(null);
    try {
      const data = reflections.map((r, i) => ({ i, text: (r.text || "").slice(0, 240), category: r.category, pair: r.pair, tf: r.timeframe, date: (r.created_at || "").slice(0, 10) }));
      const prompt = "You are helping a trader search and reason over THEIR OWN reflections (personal trading notes). Answer their question directly, WRITING THE ANSWER IN THE SAME LANGUAGE THE TRADER USED IN THEIR QUESTION, plain text, no markdown, no preamble. Reply ONLY with valid JSON (keys in English): {\"answer\":\"2-5 sentence answer synthesizing what they noted, in the trader's language\",\"matches\":[indices of the reflections most relevant to the question, most relevant first]}. If nothing fits, say so plainly and use an empty matches array. REFLECTIONS: " + JSON.stringify(data) + " QUESTION: " + qq;
      const r = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: 900, messages: [{ role: "user", content: prompt }] }) });
      if (!r.ok) throw new Error("s" + r.status);
      const d = await r.json();
      let txt = (d.content || []).map(b => b.text || "").join("").trim().replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(txt.substring(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
      parsed.matches = Array.isArray(parsed.matches) ? parsed.matches.filter(n => Number.isInteger(n) && n >= 0 && n < reflections.length) : [];
      setAiRes(parsed);
    } catch (e) { setAiRes("__ERROR__"); }
    setAiBusy(false);
  };
  const catColor = (c) => c === "Psychological" ? C.gold : c === "General" ? C.dim : C.accent;
  const list = [...reflections].reverse().filter(r => !q || (r.text || "").toLowerCase().includes(q.toLowerCase()) || (r.pair || "").toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={{ maxWidth: 760 }}>
      <div style={{ background: `${C.accent}0a`, border: `1px solid ${C.accent}44`, borderRadius: 10, padding: "12px 15px", marginBottom: 16, fontSize: 12, color: C.dim, lineHeight: 1.6 }}>
        📝 Your trading notebook — pure thoughts, no charts or links. Jot technical or psychological observations worth remembering. Setup Check reads these and flags any that fit the trade you're weighing.
      </div>
      <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: 16, marginBottom: 18 }}>
        <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
          <Sel label="TYPE" value={cat} onChange={setCat} options={REFL_CATS} placeholder="" />
          <div style={{ marginBottom: 13 }}>
            <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>PAIR (optional)</div>
            <input value={pair} onChange={e => setPair(e.target.value)} placeholder="e.g. GBP/NZD" style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif" }} />
          </div>
          <Sel label="TIMEFRAME (optional)" value={tf} onChange={setTf} options={TIMEFRAMES} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
          <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2 }}>YOUR REFLECTION</div>
          <MicButton onText={(t) => setText(v => (v ? v + " " : "") + t)} />
        </div>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={4} placeholder="e.g. When the 4H structure is much larger than the 1H pattern, the setup tends to fail — keep an eye on that..." style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "10px 12px", borderRadius: 6, fontSize: 13, fontFamily: "Inter, sans-serif", resize: "vertical", marginBottom: 12 }} />
        <Btn onClick={add} disabled={!text.trim()} full>+ Save reflection</Btn>
      </div>
      <div style={{ background: C.panel, border: `1px solid ${C.accent}44`, borderRadius: 10, padding: "14px 16px", marginBottom: 16 }}>
        <div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 8 }}>💬 ASK YOUR REFLECTIONS</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input value={aiQ} onChange={e => setAiQ(e.target.value)} onKeyDown={e => { if (e.key === "Enter") runAsk(); }} placeholder='e.g. "what have I noted about 4H structure?" or "my notes on discipline"' style={{ flex: 1, minWidth: 220, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px", color: C.text, fontFamily: "Inter, sans-serif", fontSize: 13 }} />
          <MicButton onText={t => setAiQ(v => (v ? v + " " : "") + t)} />
          <Btn onClick={runAsk} disabled={aiBusy || !aiQ.trim() || !reflections.length}>{aiBusy ? "Thinking..." : "Ask"}</Btn>
          {aiRes && !aiBusy && <Btn ghost onClick={() => { setAiRes(null); setAiQ(""); }}>Clear</Btn>}
        </div>
        {aiBusy && <div style={{ textAlign: "center", padding: "16px 0" }}><div style={{ width: 26, height: 26, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin .9s linear infinite", margin: "0 auto" }} /></div>}
        {aiRes && !aiBusy && (aiRes === "__ERROR__"
          ? <div style={{ color: C.red, fontSize: 13, marginTop: 10 }}>Could not search. Try again.</div>
          : <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: aiRes.matches.length ? 12 : 0 }}>{aiRes.answer}</div>
              {aiRes.matches.map(i => { const r = reflections[i]; if (!r) return null; return (
                <div key={r.id || i} style={{ background: C.bg, border: `1px solid ${C.border}`, borderLeft: `3px solid ${catColor(r.category)}`, borderRadius: 8, padding: "10px 13px", marginBottom: 6 }}>
                  <div style={{ display: "flex", gap: 8, marginBottom: 5, flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ fontSize: 9, letterSpacing: 1, color: catColor(r.category) }}>{(r.category || "NOTE").toUpperCase()}</span>
                    {r.pair && <span style={{ fontSize: 10, color: C.dim }}>{r.pair}</span>}
                    {r.timeframe && <span style={{ fontSize: 10, color: C.dim }}>· {r.timeframe}</span>}
                    <span style={{ fontSize: 10, color: C.muted, marginLeft: "auto" }}>{(r.created_at || "").slice(0, 10)}</span>
                  </div>
                  <div style={{ fontSize: 13, color: C.text, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{r.text}</div>
                </div>
              ); })}
            </div>)}
      </div>
      {reflections.length > 0 && (
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search your reflections..." style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 8, fontSize: 12, fontFamily: "Inter, sans-serif", marginBottom: 14 }} />
      )}
      {list.length === 0 ? <Empty text="No reflections yet. Write your first one above." />
        : list.map(r => editId === r.id ? (
          <div key={r.id} style={{ background: C.panel, border: `1px solid ${C.accent}66`, borderLeft: `3px solid ${catColor(eCat)}`, borderRadius: 10, padding: "14px 15px", marginBottom: 8 }}>
            <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
              <Sel label="TYPE" value={eCat} onChange={setECat} options={REFL_CATS} placeholder="" />
              <div style={{ marginBottom: 13 }}>
                <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>PAIR (optional)</div>
                <input value={ePair} onChange={e => setEPair(e.target.value)} placeholder="e.g. GBP/NZD" style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif" }} />
              </div>
              <Sel label="TIMEFRAME (optional)" value={eTf} onChange={setETf} options={TIMEFRAMES} />
            </div>
            <textarea value={eText} onChange={e => setEText(e.target.value)} rows={4} style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "10px 12px", borderRadius: 6, fontSize: 13, fontFamily: "Inter, sans-serif", resize: "vertical", marginBottom: 10 }} />
            <div style={{ display: "flex", gap: 8 }}><Btn onClick={saveEdit} disabled={!eText.trim()}>Save changes</Btn><Btn ghost onClick={cancelEdit}>Cancel</Btn></div>
          </div>
        ) : (
          <div key={r.id} style={{ background: C.panel, border: `1px solid ${C.border}`, borderLeft: `3px solid ${catColor(r.category)}`, borderRadius: 10, padding: "13px 15px", marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7, flexWrap: "wrap" }}>
              <span style={{ fontSize: 9, letterSpacing: 1, color: catColor(r.category), border: `1px solid ${catColor(r.category)}55`, borderRadius: 4, padding: "2px 7px" }}>{(r.category || "NOTE").toUpperCase()}</span>
              {r.pair && <span style={{ fontSize: 10, color: C.dim }}>{r.pair}</span>}
              {r.timeframe && <span style={{ fontSize: 10, color: C.dim }}>· {r.timeframe}</span>}
              <span style={{ fontSize: 10, color: C.muted, marginLeft: "auto" }}>{(r.created_at || "").slice(0, 10)}</span>
              <button onClick={() => startEdit(r)} title="Edit" style={{ background: "transparent", border: "none", color: C.accent, cursor: "pointer", fontSize: 13 }}>✎</button>
              <button onClick={() => del(r.id)} title="Delete" style={{ background: "transparent", border: "none", color: C.muted, cursor: "pointer", fontSize: 14 }}>✕</button>
            </div>
            <div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{r.text}</div>
          </div>
        ))}
    </div>
  );
}


function jac(a, b) {
  a = a || []; b = b || [];
  if (!a.length && !b.length) return 1;
  const B = new Set(b); let inter = 0; new Set(a).forEach(x => { if (B.has(x)) inter++; });
  const uni = new Set([...a, ...b]).size; return uni ? inter / uni : 0;
}
function setupSim(t, s) {
  const norm = x => (x || "").toString().trim().toLowerCase();
  let sc = 0;
  sc += 0.34 * (norm(t.pattern) === norm(s.pattern) ? 1 : 0);
  sc += 0.16 * (t.type === s.dirType ? 1 : 0);
  sc += 0.24 * jac(t.rules, s.rules);
  sc += 0.10 * (s.pair && t.pair === s.pair ? 1 : 0);
  sc += 0.08 * (s.tf && t.timeframe === s.tf ? 1 : 0);
  sc += 0.08 * (s.session && t.session === s.session ? 1 : 0);
  return sc;
}
function wilson(w, n) {
  if (!n) return [0, 0];
  const z = 1.96, p = w / n, den = 1 + z * z / n;
  const centre = (p + z * z / (2 * n)) / den;
  const half = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / den;
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}
function computeProb(cases, setup, baseRate) {
  if (!cases.length) return { n: 0, wins: 0, losses: 0, est: baseRate, low: 0, high: 1, conf: "very low", tier: "no data" };
  const scored = cases.map(c => ({ c, s: setupSim(c, setup) }));
  let T = 0.6, tier = "closely similar";
  let nb = scored.filter(o => o.s >= T);
  if (nb.length < 6) { T = 0.45; tier = "broadly similar"; nb = scored.filter(o => o.s >= T); }
  if (nb.length < 4) { T = 0.3; tier = "loosely similar"; nb = scored.filter(o => o.s >= T); }
  if (nb.length < 3) { nb = scored.filter(o => o.c.type === setup.dirType).map(o => ({ c: o.c, s: o.s })); tier = "same direction"; }
  const list = nb.map(o => o.c);
  const n = list.length, wins = list.filter(c => c.win).length, losses = n - wins;
  const k = 5;
  const est = n ? (wins + k * baseRate) / (n + k) : baseRate;
  const [low, high] = wilson(wins, n);
  const conf = n >= 25 ? "solid" : n >= 12 ? "medium" : n >= 5 ? "low" : "very low";
  return { n, wins, losses, est, low, high, conf, tier };
}

function SetupCheck({ trades, backtests, patternLib, patName, reflections }) {
  const [pair, setPair] = useState("");
  const [direction, setDirection] = useState("bear");
  const [ptype, setPtype] = useState("bull_flag");
  const [tf, setTf] = useState("1H");
  const [session, setSession] = useState("");
  const [rules, setRules] = useState([]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState(null);
  const toggle = (r) => setRules(p => p.includes(r) ? p.filter(x => x !== r) : [...p, r].sort((a, b) => a - b));
  const dirType = direction === "bull" ? "buy" : "sell";

  const rt = trades.filter(t => (!pair || t.pair === pair) && t.type === dirType);
  const rtW = rt.filter(t => t.result === "win").length, rtL = rt.filter(t => t.result === "loss").length;
  const bt = backtests.filter(b => (!pair || b.pair === pair) && b.type === dirType);
  const btW = bt.filter(b => b.result === "win").length, btL = bt.filter(b => b.result === "loss").length;
  const libSame = patternLib.filter(e => e.pattern_type === ptype);
  const libValid = libSame.filter(e => e.verdict !== "no_es").length, libInvalid = libSame.filter(e => e.verdict === "no_es").length;

  const setupObj = { pattern: setupPatLabel(ptype), dirType, pair: pair.trim(), tf, session, rules };
  const realCases = trades.filter(t => t.result === "win" || t.result === "loss").map(t => ({ pattern: patName(t.patternId), type: t.type, pair: t.pair, timeframe: t.timeframe, session: t.session, rules: t.rules, win: t.result === "win" }));
  const baseReal = realCases.length ? realCases.filter(c => c.win).length / realCases.length : 0.5;
  const prob = computeProb(realCases, setupObj, baseReal);
  const btCases = backtests.filter(b => b.result === "win" || b.result === "loss").map(b => ({ pattern: patName(b.patternId), type: b.type, pair: b.pair, timeframe: b.timeframe, session: b.session, rules: b.rules, win: b.result === "win" }));
  const baseBt = btCases.length ? btCases.filter(c => c.win).length / btCases.length : 0.5;
  const probBt = computeProb(btCases, setupObj, baseBt);
  const pct = Math.round(prob.est * 100);
  const probColor = prob.n < 4 ? C.muted : pct >= 55 ? C.green : pct >= 45 ? C.gold : C.red;

  const run = async () => {
    setLoading(true); setRes(null);
    try {
      const lib = patternLib.map((e, i) => ({ i, pattern: e.pattern_type, pair: e.pair, dir: e.direction, verdict: e.verdict === "no_es" ? "INVALID" : "VALID", sub: e.sub_verdict, rules: e.rules, why: (e.description || "").slice(0, 180) }));
      const realD = trades.slice(-40).map(t => ({ pair: t.pair, type: t.type, pattern: patName(t.patternId), result: t.result, pnl: t.pnl, rules: t.rules, emotion: t.emotion }));
      const btD = backtests.slice(-30).map(b => ({ pair: b.pair, type: b.type, pattern: patName(b.patternId), result: b.result, rules: b.rules }));
      const refl = (reflections || []).slice(-30).map(r => ({ text: (r.text || "").slice(0, 220), category: r.category, pair: r.pair, tf: r.timeframe }));
      const setup = { pair: pair || "unspecified", direction, pattern: setupPatLabel(ptype), timeframe: tf, session: session || "unspecified", rulesMet: rules, notes: notes || "none" };
      const stats = { realForThisPairDir: { wins: rtW, losses: rtL }, backtestForThisPairDir: { wins: btW, losses: btL }, libraryForThisPattern: { valid: libValid, invalid: libInvalid }, statisticalProbability: { estimatePct: pct, nSimilarRealTrades: prob.n, rangeLowPct: Math.round(prob.low * 100), rangeHighPct: Math.round(prob.high * 100), confidence: prob.conf } };
      const prompt = "You are an expert forex trading coach giving a SECOND OPINION on a setup the trader is considering RIGHT NOW, based ONLY on their own logged history. Be honest and specific; if the data is thin, say so plainly. This is decision-support, not a signal - the trader makes the final call. A STATISTICAL probability was already computed from their real trades and is in HARD_STATS.statisticalProbability; treat that number as the ground truth for probability, reference it in plain words, and never invent a different percentage. Reply ONLY with valid JSON, no markdown, no preamble, exactly this shape: {\"verdict\":\"short punchy label\",\"confidence\":\"strong|moderate|weak|mixed\",\"reasons\":[\"...\",\"...\"],\"rulesCheck\":\"one short paragraph on the 8 rules for this setup\",\"dataNote\":\"what their real trades + backtests + library say about this pattern/pair/direction, cite numbers\",\"similar\":[indices of the most similar LIBRARY cases, most relevant first],\"fromYourReflections\":\"if any of the trader's REFLECTIONS is relevant to THIS setup, quote or paraphrase it and note it came from their own reflections; otherwise empty string\"}. RULE_LEGEND: " + JSON.stringify(TRADE_RULES) + " SETUP_BEING_CONSIDERED: " + JSON.stringify(setup) + " HARD_STATS: " + JSON.stringify(stats) + " LIBRARY: " + JSON.stringify(lib) + " REFLECTIONS: " + JSON.stringify(refl) + " REAL_TRADES: " + JSON.stringify(realD) + " BACKTESTS: " + JSON.stringify(btD);
      const r = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: 1100, messages: [{ role: "user", content: prompt }] }) });
      if (!r.ok) throw new Error("s" + r.status);
      const d = await r.json();
      let txt = (d.content || []).map(b => b.text || "").join("").trim().replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(txt.substring(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
      parsed.similar = Array.isArray(parsed.similar) ? parsed.similar.filter(n => Number.isInteger(n) && n >= 0 && n < patternLib.length) : [];
      setRes(parsed);
    } catch (e) { setRes("__ERROR__"); }
    setLoading(false);
  };

  const confColor = (c) => c === "strong" ? C.green : c === "moderate" ? C.gold : c === "mixed" ? C.accent : C.red;

  return (
    <div style={{ maxWidth: 760 }}>
      <div style={{ background: `${C.accent}0a`, border: `1px solid ${C.accent}44`, borderRadius: 10, padding: "12px 15px", marginBottom: 16, fontSize: 12, color: C.dim, lineHeight: 1.6 }}>
        🔦 Describe a setup you're looking at right now. The AI gives a second opinion from YOUR OWN history — real trades, backtests and pattern library — and shows you similar cases. You make the call.
      </div>

      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div style={{ marginBottom: 13 }}>
          <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>PAIR</div>
          <input value={pair} onChange={e => setPair(e.target.value)} placeholder="e.g. GBP/NZD" style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif" }} />
        </div>
        <Sel label="DIRECTION" value={direction} onChange={setDirection} options={[{ value: "bull", label: "Bullish (Buy)" }, { value: "bear", label: "Bearish (Sell)" }]} placeholder="" />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Sel label="PATTERN" value={ptype} onChange={setPtype} options={SETUP_PATTERNS} placeholder="" />
        <Sel label="TIMEFRAME" value={tf} onChange={setTf} options={TIMEFRAMES} />
      </div>
      <Sel label="SESSION" value={session} onChange={setSession} options={SESSIONS} />

      <div style={{ marginTop: 6, marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 6 }}>WHICH OF THE 8 RULES DO YOU SEE IT MEETING?</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map(r => (
            <button key={r} onClick={() => toggle(r)} title={TRADE_RULES[r]} style={{ padding: "6px 12px", borderRadius: 4, cursor: "pointer", fontSize: 11, fontWeight: 700, fontFamily: "Inter, sans-serif", border: `1px solid ${rules.includes(r) ? C.accent : C.border}`, background: rules.includes(r) ? `${C.accent}22` : C.bg, color: rules.includes(r) ? C.accent : C.dim }}>R{r}</button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>WHAT ARE YOU SEEING? (describe it)</div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><MicButton onText={t => setNotes(v => (v ? v + " " : "") + t)} /></div>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="e.g. Triangle broke the line but hasn't broken the previous low yet; price pulling back into the pattern..." style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif", resize: "vertical" }} />
      </div>

      <div style={{ background: `${probColor}12`, border: `1px solid ${probColor}55`, borderRadius: 12, padding: "16px 18px", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 6 }}>📊 PROBABILITY FROM YOUR DATA</div>
            {prob.n < 4
              ? <div style={{ fontSize: 14, color: C.muted, lineHeight: 1.5, maxWidth: 430 }}>Not enough similar real trades yet ({prob.n}). Log more and this sharpens.{prob.n > 0 ? ` So far: ${prob.wins}W / ${prob.losses}L.` : ""}</div>
              : <><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 52, color: probColor, lineHeight: 1 }}>{pct}<span style={{ fontSize: 24 }}>%</span></div>
                  <div style={{ fontSize: 12, color: C.dim, marginTop: 4 }}>likely a winner · range {Math.round(prob.low * 100)}–{Math.round(prob.high * 100)}%</div></>}
          </div>
          <div style={{ textAlign: "right", minWidth: 130 }}>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 1 }}>BASED ON</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 22, color: C.text }}>{prob.n}</div>
            <div style={{ fontSize: 10, color: C.dim }}>similar real trades</div>
            <div style={{ fontSize: 10, color: probColor, marginTop: 4, letterSpacing: 1 }}>confidence: {prob.conf.toUpperCase()}</div>
          </div>
        </div>
        {probBt.n >= 3 && <div style={{ fontSize: 11, color: C.gold, marginTop: 10 }}>Backtests (hypothetical): {Math.round(probBt.est * 100)}% on {probBt.n} similar cases</div>}
        <div style={{ fontSize: 10, color: C.muted, marginTop: 10, lineHeight: 1.5, fontStyle: "italic" }}>Probability, not certainty — an edge over many trades, not a guarantee on this one. Similarity uses pattern, direction, rules, pair, timeframe &amp; session.</div>
      </div>

      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
        {[["REAL " + (pair || "·") + " " + dirType.toUpperCase(), rtW + "W / " + rtL + "L"], ["BACKTEST " + dirType.toUpperCase(), btW + "W / " + btL + "L"], [setupPatLabel(ptype).toUpperCase() + " · LIBRARY", libValid + " valid / " + libInvalid + " inv"]].map(([l, v]) => (
          <div key={l} style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "11px 12px" }}>
            <div style={{ fontSize: 8, color: C.muted, letterSpacing: 1, marginBottom: 6 }}>{l}</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, color: C.accent }}>{v}</div>
          </div>
        ))}
      </div>

      <Btn onClick={run} disabled={loading} full>{loading ? "Analyzing your history..." : "🔦 Analyze setup"}</Btn>

      {loading && (
        <div style={{ textAlign: "center", padding: "24px 0" }}>
          <div style={{ width: 32, height: 32, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin .9s linear infinite", margin: "0 auto" }} />
        </div>
      )}

      {res && !loading && (res === "__ERROR__"
        ? <div style={{ color: C.red, fontSize: 13, padding: 16 }}>Could not analyze. Try again.</div>
        : <div style={{ marginTop: 16 }}>
            <div style={{ background: `${confColor(res.confidence)}12`, border: `1px solid ${confColor(res.confidence)}66`, borderRadius: 10, padding: "15px 17px", marginBottom: 12 }}>
              <div style={{ fontSize: 9, color: confColor(res.confidence), letterSpacing: 2, marginBottom: 6 }}>VERDICT · {String(res.confidence || "").toUpperCase()} CONFIDENCE</div>
              <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 24, color: confColor(res.confidence) }}>{res.verdict}</div>
            </div>
            {res.dataNote && <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: "13px 15px", marginBottom: 12 }}><div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 6 }}>WHAT YOUR DATA SAYS</div><div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{res.dataNote}</div></div>}
            {Array.isArray(res.reasons) && res.reasons.length > 0 && (
              <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: "13px 15px", marginBottom: 12 }}>
                <div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 8 }}>REASONS</div>
                {res.reasons.map((r, i) => (<div key={i} style={{ display: "flex", gap: 10, marginBottom: 6 }}><div style={{ width: 6, height: 6, borderRadius: "50%", background: C.accent, flexShrink: 0, marginTop: 6 }} /><div style={{ fontSize: 13, lineHeight: 1.6 }}>{r}</div></div>))}
              </div>
            )}
            {res.rulesCheck && <div style={{ background: `${C.gold}0a`, border: `1px solid ${C.gold}33`, borderRadius: 10, padding: "13px 15px", marginBottom: 12 }}><div style={{ fontSize: 9, color: C.gold, letterSpacing: 2, marginBottom: 6 }}>8 RULES CHECK</div><div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{res.rulesCheck}</div></div>}
            {res.fromYourReflections && <div style={{ background: `${C.accent}0f`, border: `1px solid ${C.accent}55`, borderRadius: 10, padding: "13px 15px", marginBottom: 12 }}><div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 6 }}>📝 FROM YOUR REFLECTIONS</div><div style={{ fontSize: 13, color: C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{res.fromYourReflections}</div></div>}
            {res.similar && res.similar.length > 0 && (
              <div>
                <SLabel>SIMILAR CASES FROM YOUR LIBRARY</SLabel>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 12 }}>
                  {res.similar.map(i => { const e = patternLib[i]; if (!e) return null; const v = setupLibV(e.verdict, e.sub_verdict); return (
                    <a key={e.id || i} href={e.image_url || "#"} target="_blank" rel="noreferrer" style={{ textDecoration: "none", background: C.panel, border: `1px solid ${C.border}`, borderLeft: `3px solid ${v.c}`, borderRadius: 10, overflow: "hidden", display: "block" }}>
                      {e.image_url ? <img src={e.image_url} alt="" style={{ width: "100%", height: 120, objectFit: "cover", display: "block", background: C.bg }} /> : <div style={{ height: 120, background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, fontSize: 11 }}>no image</div>}
                      <div style={{ padding: "10px 12px" }}>
                        <div style={{ fontSize: 10, color: v.c, fontWeight: 700 }}>{v.t}</div>
                        <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 16, letterSpacing: 1, marginTop: 3, color: C.text }}>{setupPatLabel(e.pattern_type)}</div>
                        {e.direction && <div style={{ fontSize: 10, color: C.dim, marginTop: 1 }}>{e.direction}{e.pair ? ` · ${e.pair}` : ""}</div>}
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 8 }}>{(e.rules || []).map(r => <span key={r} style={{ fontSize: 10, padding: "1px 6px", borderRadius: 4, border: `1px solid ${C.border}`, color: C.accent }}>R{r}</span>)}</div>
                      </div>
                    </a>
                  ); })}
                </div>
              </div>
            )}
            <div style={{ fontSize: 11, color: C.muted, marginTop: 14, lineHeight: 1.6, fontStyle: "italic" }}>A second opinion from your own history — not a signal. You make the call.</div>
          </div>
      )}
    </div>
  );
}


function PairsLog({ pairs, onEdit }) {
  if (!pairs.length) return (
    <div>
      <Empty text="No pairs yet. Add the forex pairs you trade!" />
      <div style={{ textAlign: "center", marginTop: 16, fontSize: 11, color: C.muted, lineHeight: 1.8 }}>
        Examples: EUR/USD, GBP/USD, XAU/USD, US30, NAS100...
      </div>
    </div>
  );
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 12 }}>
      {pairs.map(p => (
        <div key={p.id} onClick={() => onEdit(p.id)}
          style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 18px", cursor: "pointer", transition: "border-color .15s" }}>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 22, letterSpacing: 3, color: C.accent, marginBottom: 6 }}>{p.symbol}</div>
          {p.description && <div style={{ fontSize: 11, color: C.dim, lineHeight: 1.6 }}>{p.description}</div>}
          <div style={{ fontSize: 9, color: C.muted, marginTop: 10, letterSpacing: 1 }}>✎ click to edit</div>
        </div>
      ))}
    </div>
  );
}

function PairModal({ pair, onClose, onSave, onDelete }) {
  const p = pair || {};
  const [symbol, setSymbol] = useState(p.symbol || "");
  const [description, setDescription] = useState(p.description || "");
  const save = () => {
    if (!symbol.trim()) return alert("Symbol required (e.g. EUR/USD)");
    onSave({ id: p.id || uid(), symbol: symbol.toUpperCase().trim(), description });
  };
  return (
    <Modal title={p.id ? "EDIT PAIR" : "NEW PAIR"} onClose={onClose}>
      <Inp label="SYMBOL" value={symbol} onChange={setSymbol} placeholder="e.g. EUR/USD, XAU/USD, US30" />
      <div style={{ marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>NOTES (optional)</div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><MicButton onText={t => setDescription(v => (v ? v + " " : "") + t)} /></div>
        <textarea value={description} onChange={e => setDescription(e.target.value)}
          placeholder="e.g. Best during London session, high volatility..."
          rows={3} style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif", resize: "vertical" }} />
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <Btn onClick={save} full>Save Pair</Btn>
        {p.id && <Btn danger onClick={() => { if (confirm("Delete this pair?")) onDelete(p.id); }}>Delete</Btn>}
      </div>
    </Modal>
  );
}

function AccountLog({ accounts, trades, withdrawals, onEdit }) {
  if (!accounts.length) return <Empty text="No accounts yet. Add your first funded account!" />;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: 14 }}>
      {accounts.map(acc => {
        const at = trades.filter(t => t.accountId === acc.id);
        const apnl = at.reduce((a, t) => a + (t.pnl || 0), 0);
        const withdrawn = withdrawals ? withdrawals.filter(w => w.accountId === acc.id).reduce((a, w) => a + (w.amount||0), 0) : 0;
        return (
          <div key={acc.id} onClick={() => onEdit(acc.id)} style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18, cursor: "pointer" }}>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, letterSpacing: 2, marginBottom: 3 }}>{acc.name}</div>
            <div style={{ fontSize: 10, color: C.dim, marginBottom: 12 }}>{acc.broker}{acc.size ? ` · $${Number(acc.size).toLocaleString()}` : ""}</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 24, color: apnl >= 0 ? C.green : C.red, marginBottom: 4 }}>{fmt(apnl)}</div>
            {withdrawn > 0 && <div style={{ fontSize: 11, color: C.gold, marginBottom: 4 }}>💸 {fmt(withdrawn)} withdrawn</div>}
            {withdrawn > 0 && <div style={{ fontSize: 11, color: (apnl - withdrawn) >= 0 ? C.green : C.red, marginBottom: 8 }}>Net: {fmt(apnl - withdrawn)}</div>}
            {(acc.myPct || acc.firmPct) && <div style={{ fontSize: 10, color: C.dim, marginBottom: 8 }}>My cut: {acc.myPct}% · Firm: {acc.firmPct}%</div>}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.muted }}><span>{at.length} trades</span><span>{acc.currency || "USD"}</span></div>
            <div style={{ fontSize: 9, color: C.muted, marginTop: 8, letterSpacing: 1 }}>✎ click to edit</div>
          </div>
        );
      })}
    </div>
  );
}

function AccountModal({ account, onClose, onSave, onDelete }) {
  const a = account || {};
  const [name, setName] = useState(a.name || "");
  const [broker, setBroker] = useState(a.broker || "");
  const [size, setSize] = useState(a.size || "");
  const [currency, setCurrency] = useState(a.currency || "USD");
  const [maxDaily, setMaxDaily] = useState(a.maxDaily || "");
  const [maxDrawdown, setMaxDrawdown] = useState(a.maxDrawdown || "");
  const [myPct, setMyPct] = useState(a.myPct || "");
  const [firmPct, setFirmPct] = useState(a.firmPct || "");
  const save = () => { if (!name.trim()) return alert("Account name required"); onSave({ id: a.id || uid(), name, broker, size, currency, maxDaily, maxDrawdown, myPct, firmPct }); };
  return (
    <Modal title={a.id ? "EDIT ACCOUNT" : "NEW ACCOUNT"} onClose={onClose}>
      <Inp label="ACCOUNT NAME" value={name} onChange={setName} placeholder="e.g. FTMO $10K Challenge" />
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Inp label="BROKER / FIRM" value={broker} onChange={setBroker} placeholder="FTMO, TopStep..." />
        <Inp label="ACCOUNT SIZE ($)" value={size} onChange={setSize} type="number" placeholder="10000" />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Sel label="CURRENCY" value={currency} onChange={setCurrency} options={CURRENCIES} />
        <Inp label="MAX DAILY LOSS %" value={maxDaily} onChange={setMaxDaily} type="number" placeholder="5" />
      </div>
      <Inp label="MAX DRAWDOWN %" value={maxDrawdown} onChange={setMaxDrawdown} type="number" placeholder="10" />
      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, marginTop: 4, marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.gold, letterSpacing: 2, marginBottom: 10 }}>💸 WITHDRAWAL SPLIT (default for this account)</div>
        <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Inp label="MY PERCENTAGE %" value={myPct} onChange={setMyPct} type="number" placeholder="80" />
          <Inp label="FIRM PERCENTAGE %" value={firmPct} onChange={setFirmPct} type="number" placeholder="20" />
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
        <Btn onClick={save} full>Save Account</Btn>
        {a.id && <Btn danger onClick={() => { if (confirm("Delete this account?")) onDelete(a.id); }}>Delete</Btn>}
      </div>
    </Modal>
  );
}

function TA({ label, value, onChange, placeholder, rows, color }) {
  return (
    <div style={{ marginBottom: 13 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
        <div style={{ fontSize: 9, color: color || C.dim, letterSpacing: 2 }}>{label}</div>
        <MicButton onText={t => onChange((value ? value + " " : "") + t)} />
      </div>
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows || 3}
        style={{ width: "100%", background: C.bg, border: `1px solid ${color ? color + "44" : C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif", resize: "vertical" }} />
    </div>
  );
}

const TRADE_RULES = {
  1: "R1 · 3 touches top & bottom (1H)",
  2: "R2 · Triple confirmation",
  3: "R3 · SL anchored to structure",
  4: "R4 · TP at pattern end",
  5: "R5 · Risk <= 1%",
  6: "R6 · Spread exception (max 1.7%)",
  7: "R7 · Pattern forms in the pullback",
  8: "R8 · Pattern size (medium/regular)",
};

function TradeModal({ trade, accounts, patterns, pairs, allTrades, onClose, onSave, onDelete }) {
  const t = trade || {};
  const [selectedAccountIds, setSelectedAccountIds] = useState(
    t.accountId ? [t.accountId] : (accounts[0] ? [accounts[0].id] : [])
  );
  const toggleAccount = (id) => {
    setSelectedAccountIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };
  const [date, setDate] = useState(t.date || new Date().toISOString().slice(0, 10));
  const [day, setDay] = useState(t.day || "");
  const [time, setTime] = useState(t.time || "");
  const [session, setSession] = useState(t.session || "");
  const [pair, setPair] = useState(t.pair || "EUR/USD");
  const [type, setType] = useState(t.type || "buy");
  const [patternId, setPatternId] = useState(t.patternId || "");
  const [timeframe, setTimeframe] = useState(t.timeframe || "");
  const [result, setResult] = useState(t.result || "pending");
  const [pnl, setPnl] = useState(t.pnl ?? "");
  const [riskPct, setRiskPct] = useState(t.riskPct || "");
  const [riskAmount, setRiskAmount] = useState(t.riskAmount || "");
  const [emotion, setEmotion] = useState(t.emotion || "");
  const [conviction, setConviction] = useState(t.conviction || "");
  const [entryLink, setEntryLink] = useState(t.entryLink || "");
  const [exitLink, setExitLink] = useState(t.exitLink || "");
  const [entryNotes, setEntryNotes] = useState(t.entryNotes || "");
  const [exitNotes, setExitNotes] = useState(t.exitNotes || "");
  const [mistakes, setMistakes] = useState(t.mistakes || "");
  const [rules, setRules] = useState(t.rules || []);
  const toggleRule = (r) => setRules(p => p.includes(r) ? p.filter(x => x !== r) : [...p, r].sort((a, b) => a - b));
  const [miniCoach, setMiniCoach] = useState(null);
  const [miniCoachLoading, setMiniCoachLoading] = useState(false);

  const patName = id => (patterns.find(p => p.id === id) || {}).name || "—";

  const handleResultChange = async (newResult) => {
    setResult(newResult);
    if (newResult === "win" || newResult === "loss" || newResult === "breakeven") {
      setMiniCoachLoading(true);
      setMiniCoach(null);
      const history = (allTrades || []).slice(-15).map(tr => ({
        pair: tr.pair, result: tr.result, pnl: tr.pnl,
        emotion: tr.emotion, pattern: patName(tr.patternId),
        entryNotes: tr.entryNotes || "", exitNotes: tr.exitNotes || "", mistakes: tr.mistakes || ""
      }));
      const patRules = patterns.map(p => ({ name: p.name, rules: p.rules }));
      const prompt = `You are a brief, direct forex trading coach. A trader just closed a trade as "${newResult}". Give them a short, punchy coaching message. Respond ONLY with valid JSON:
TRADE: ${JSON.stringify({ pair: pair || "—", type, pattern: patName(patternId), result: newResult, pnl: parseFloat(pnl)||0, emotion, entryNotes: entryNotes||"none", exitNotes: exitNotes||"none", mistakes: mistakes||"none" })}
PATTERN RULES: ${JSON.stringify(patRules)}
HISTORY: ${JSON.stringify(history)}
JSON: {"message":"2-3 sentences of direct coaching based on this result and their history","emoji":"one relevant emoji","tone":"positive|warning|neutral"}`;
      try {
        const res = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: 200, messages: [{ role: "user", content: prompt }] }) });
        const data = await res.json();
        const text = (data.content || []).map(b => b.text || "").join("");
        setMiniCoach(JSON.parse(text.replace(/```json|```/g, "").trim()));
      } catch { setMiniCoach(null); }
      setMiniCoachLoading(false);
    } else {
      setMiniCoach(null);
    }
  };

  const save = () => {
    if (!pair) return;
    if (!selectedAccountIds.length) return alert("Select at least one account");
    const base = { date, day, time, session, pair, type, patternId, timeframe, result, pnl: parseFloat(pnl) || 0, riskPct, riskAmount, emotion, conviction: conviction === "" ? null : Number(conviction), entryLink, exitLink, entryNotes, exitNotes, mistakes, rules };
    if (t.id) {
      // editing existing — update only this trade's account
      onSave({ ...base, id: t.id, accountId: selectedAccountIds[0] });
    } else {
      // new trade — create one per selected account
      onSave(selectedAccountIds.map(accId => ({ ...base, id: uid(), accountId: accId })));
    }
  };

  // TA is defined outside to prevent remount on re-render

  return (
    <Modal title={t.id ? "EDIT TRADE" : "NEW TRADE"} onClose={onClose}>
      <div style={{ marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 8 }}>ACCOUNTS — select one or more</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {accounts.map(a => (
            <div key={a.id} onClick={() => !t.id && toggleAccount(a.id)}
              style={{ padding: "7px 14px", borderRadius: 6, border: `1px solid ${selectedAccountIds.includes(a.id) ? C.accent : C.border}`, background: selectedAccountIds.includes(a.id) ? `${C.accent}15` : C.bg, color: selectedAccountIds.includes(a.id) ? C.accent : C.dim, fontSize: 12, cursor: t.id ? "default" : "pointer", transition: "all .15s", fontFamily: "Inter, sans-serif" }}>
              {selectedAccountIds.includes(a.id) ? "✓ " : ""}{a.name}
            </div>
          ))}
        </div>
        {!t.id && selectedAccountIds.length > 1 && (
          <div style={{ fontSize: 10, color: C.gold, marginTop: 6, letterSpacing: 1 }}>⚡ Will create {selectedAccountIds.length} trades — one per account</div>
        )}
      </div>
      <div style={{ marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>DATE</div>
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif" }} />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <Sel label="DAY" value={day} onChange={setDay} options={DAYS} />
        <Inp label="TIME" value={time} onChange={setTime} type="time" />
        <Sel label="SESSION" value={session} onChange={setSession} options={SESSIONS} />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div style={{ marginBottom: 13 }}>
          <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>PAIR</div>
          <select value={pair} onChange={e => setPair(e.target.value)}
            style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif" }}>
            <option value="">Select pair...</option>
            {pairs && pairs.length > 0
              ? pairs.map(p => <option key={p.id} value={p.symbol}>{p.symbol}</option>)
              : PAIRS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          {pairs && pairs.length === 0 && <div style={{ fontSize: 9, color: C.muted, marginTop: 4, letterSpacing: 1 }}>Add pairs in the Pairs section to customize this list</div>}
        </div>
        <Sel label="TYPE" value={type} onChange={setType} options={[{ value: "buy", label: "BUY (Long)" }, { value: "sell", label: "SELL (Short)" }]} placeholder="" />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Sel label="PATTERN USED" value={patternId} onChange={setPatternId} options={patterns.map(p => ({ value: p.id, label: p.name }))} placeholder="— No pattern —" />
        <Sel label="TIMEFRAME" value={timeframe} onChange={setTimeframe} options={TIMEFRAMES} />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Inp label="RISK $ AMOUNT" value={riskAmount} onChange={setRiskAmount} type="number" placeholder="0.00" />
        <Sel label="EMOTION AT ENTRY" value={emotion} onChange={setEmotion} options={EMOTIONS} />
        <Inp label="CONVICTION (1-10) — how sure BEFORE the result" value={conviction} onChange={setConviction} type="number" placeholder="1-10" />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Inp label="TRADINGVIEW ENTRY LINK" value={entryLink} onChange={setEntryLink} placeholder="https://..." />
        <Inp label="TRADINGVIEW EXIT LINK" value={exitLink} onChange={setExitLink} placeholder="https://..." />
      </div>

      {/* 8 RULES CHECKLIST */}
      <div style={{ background: `${C.gold}0a`, border: `1px solid ${C.gold}33`, borderRadius: 8, padding: "14px", marginBottom: 13 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontSize: 9, color: C.gold, letterSpacing: 3 }}>✓ THE 8 RULES — mark the ones you followed</div>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, color: rules.length === 8 ? C.green : rules.length >= 6 ? C.gold : C.red }}>{rules.length}/8</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {[1,2,3,4,5,6,7,8].map(r => (
            <button key={r} onClick={() => toggleRule(r)} title={TRADE_RULES[r]}
              style={{ padding: "6px 12px", borderRadius: 4, cursor: "pointer", fontSize: 11, fontWeight: 700, fontFamily: "Inter, sans-serif",
                       border: `1px solid ${rules.includes(r) ? C.gold : C.border}`,
                       background: rules.includes(r) ? `${C.gold}22` : C.bg,
                       color: rules.includes(r) ? C.gold : C.dim }}>
              R{r}
            </button>
          ))}
        </div>
      </div>

      {/* TWO NOTES BOXES */}
      <div style={{ background: `${C.accent}08`, border: `1px solid ${C.accent}22`, borderRadius: 8, padding: "14px", marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.accent, letterSpacing: 3, marginBottom: 10 }}>📝 TRADE NOTES</div>
        <TA label="ENTRY NOTES — What do you see? Why are you entering?" value={entryNotes} onChange={setEntryNotes}
          placeholder={"What pattern did you see?\nWhy does this setup make sense?\nWhat are you expecting to happen?"} rows={3} color={C.accent} />
        <TA label="EXIT NOTES — What happened? What did you observe?" value={exitNotes} onChange={setExitNotes}
          placeholder={"What happened after entry?\nDid price do what you expected?\nWhen/why did you exit?"} rows={3} color={C.green} />
        <TA label="MISTAKES / ERRORS — What went wrong? (write 'none' if no errors)" value={mistakes} onChange={setMistakes}
          placeholder={"Did you enter too early?\nDid you move your stop?\nDid you break a rule?\n→ Write 'none' if everything was correct."} rows={2} color={C.red} />
      </div>

      {/* RESULT + P&L + RISK */}
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <div style={{ marginBottom: 13 }}>
          <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>RESULT</div>
          <select value={result} onChange={e => handleResultChange(e.target.value)}
            style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif" }}>
            {["pending","win","loss","breakeven"].map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase()+r.slice(1)}</option>)}
          </select>
        </div>
        <Inp label="P&L (USD)" value={pnl} onChange={setPnl} type="number" placeholder="±0.00" />
        <Inp label="RISK %" value={riskPct} onChange={setRiskPct} type="number" placeholder="1" />
      </div>

      {/* MINI COACH */}
      {miniCoachLoading && (
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", background: C.bg, border: `1px solid ${C.accent}22`, borderRadius: 8, marginBottom: 13 }}>
          <div style={{ width: 16, height: 16, border: `2px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin .7s linear infinite", flexShrink: 0 }} />
          <div style={{ fontSize: 11, color: C.dim }}>AI coach reviewing your trade...</div>
        </div>
      )}
      {miniCoach && !miniCoachLoading && (
        <div style={{ padding: "12px 14px", background: miniCoach.tone === "positive" ? `${C.green}0a` : miniCoach.tone === "warning" ? `${C.red}0a` : C.bg, border: `1px solid ${miniCoach.tone === "positive" ? C.green : miniCoach.tone === "warning" ? C.red : C.border}33`, borderRadius: 8, marginBottom: 13 }}>
          <div style={{ fontSize: 9, color: miniCoach.tone === "positive" ? C.green : miniCoach.tone === "warning" ? C.red : C.muted, letterSpacing: 2, marginBottom: 6 }}>⊕ AI MINI COACH</div>
          <div style={{ fontSize: 12, lineHeight: 1.7, color: C.text }}>{miniCoach.emoji} {miniCoach.message}</div>
        </div>
      )}

      <div style={{ display: "flex", gap: 10 }}>
        <Btn onClick={save} full>Save Trade</Btn>
        {t.id && <Btn danger onClick={() => { if (confirm("Delete?")) onDelete(t.id); }}>Delete</Btn>}
      </div>
    </Modal>
  );
}

function PatternModal({ pattern, onClose, onSave, onDelete }) {
  const p = pattern || {};
  const [name, setName] = useState(p.name || "");
  const [timeframe, setTimeframe] = useState(p.timeframe || "");
  const [session, setSession] = useState(p.session || "");
  const [pairs, setPairs] = useState(p.pairs || "");
  const [description, setDescription] = useState(p.description || "");
  const [rules, setRules] = useState(p.rules || "");
  const [confirmations, setConfirmations] = useState(p.confirmations || "");
  const [imageLink, setImageLink] = useState(p.imageLink || "");
  const save = () => { if (!name.trim()) return alert("Name required"); onSave({ id: p.id || uid(), name, timeframe, session, pairs, description, rules, confirmations, imageLink }); };
  return (
    <Modal title={p.id ? "EDIT PATTERN" : "NEW PATTERN"} onClose={onClose}>
      <Inp label="PATTERN NAME" value={name} onChange={setName} placeholder="e.g. BOS Pullback 15m" />
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Sel label="TIMEFRAME" value={timeframe} onChange={setTimeframe} options={TIMEFRAMES} />
        <Sel label="BEST SESSION" value={session} onChange={setSession} options={SESSIONS} />
      </div>
      <Inp label="PAIRS (comma separated)" value={pairs} onChange={setPairs} placeholder="EUR/USD, GBP/USD..." />
      <div style={{ marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>DESCRIPTION</div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><MicButton onText={t => setDescription(v => (v ? v + " " : "") + t)} /></div>
        <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What conditions must be met?" rows={3}
          style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif", resize: "vertical" }} />
      </div>
      <div style={{ marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>ENTRY RULES</div>
        <textarea value={rules} onChange={e => setRules(e.target.value)} placeholder={"1. Price above EMA 20\n2. Structure break\n3. Candle confirmation..."} rows={5}
          style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif", resize: "vertical" }} />
      </div>
      <Inp label="CONFIRMATIONS NEEDED" value={confirmations} onChange={setConfirmations} placeholder="RSI + structure + volume" />
      <Inp label="REFERENCE CHART LINK" value={imageLink} onChange={setImageLink} placeholder="https://..." />
      <div style={{ display: "flex", gap: 10 }}>
        <Btn onClick={save} full>Save Pattern</Btn>
        {p.id && <Btn danger onClick={() => { if (confirm("Delete?")) onDelete(p.id); }}>Delete</Btn>}
      </div>
    </Modal>
  );
}

function TradeViewModal({ trade, acctName, patName, allTrades, patterns, onClose, onEdit }) {
  if (!trade) return null;
  const [aiFeedback, setAiFeedback] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const meta = { win: { c: C.green, i: "▲" }, loss: { c: C.red, i: "▼" }, pending: { c: C.gold, i: "◌" }, breakeven: { c: C.muted, i: "─" } };
  const r = meta[trade.result] || meta.pending;

  const det = (label, val) => (
    <div style={{ background: C.bg, borderRadius: 6, padding: "10px 12px" }}>
      <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 700 }}>{val || "—"}</div>
    </div>
  );

  const getAIFeedback = async () => {
    setAiLoading(true);
    setAiFeedback(null);
    // Build context from all previous trades and patterns
    const context = allTrades
      .filter(t => t.id !== trade.id)
      .slice(-20)
      .map(t => ({ pair: t.pair, type: t.type, pattern: patName(t.patternId), result: t.result, pnl: t.pnl, emotion: t.emotion, notes: t.notes || "", day: t.day, session: t.session }));
    const patternRules = patterns.map(p => ({ name: p.name, rules: p.rules, description: p.description }));
    const prompt = `You are an expert forex trading coach reviewing a specific trade. Analyze it deeply and give honest, specific feedback. Respond ONLY with valid JSON (no markdown):

THIS TRADE:
${JSON.stringify({ pair: trade.pair, type: trade.type, pattern: patName(trade.patternId), result: trade.result, pnl: trade.pnl, riskPct: trade.riskPct, emotion: trade.emotion, day: trade.day, time: trade.time, session: trade.session, entryNotes: trade.entryNotes || "none", exitNotes: trade.exitNotes || "none", mistakes: trade.mistakes || "none", entryLink: trade.entryLink ? "provided" : "none", exitLink: trade.exitLink ? "provided" : "none" })}

TRADER'S PATTERN RULES:
${JSON.stringify(patternRules)}

RECENT TRADE HISTORY (last 20):
${JSON.stringify(context)}

JSON format:
{
  "summary": "2-3 sentence honest assessment of this specific trade",
  "whatWentWell": ["point 1", "point 2"],
  "whatWentWrong": ["point 1", "point 2"],
  "ruleFollowed": true or false,
  "ruleAnalysis": "Did they follow their pattern rules? What was violated or respected?",
  "emotionImpact": "How did their emotion affect this trade?",
  "patternFromHistory": "What recurring pattern do you see in their history that relates to this trade?",
  "oneActionableTip": "The single most important thing to do differently next time"
}`;
    try {
      const res = await fetch("/.netlify/functions/claude", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: 1200, output_config: { effort: "low" }, messages: [{ role: "user", content: prompt }] })
      });
      const data = await res.json();
      const text = (data.content || []).map(b => b.text || "").join("");
      const clean = text.replace(/```json/g, "").replace(/```/g, "").trim();
      const jsonStart = clean.indexOf("{");
      const jsonEnd = clean.lastIndexOf("}");
      setAiFeedback(JSON.parse(clean.substring(jsonStart, jsonEnd + 1)));
    } catch (e) { setAiFeedback({ error: true }); }
    setAiLoading(false);
  };

  return (
    <Modal title={`${trade.pair} · ${(trade.type || "").toUpperCase()}`} onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
        <div style={{ fontSize: 32, color: r.c }}>{r.i}</div>
        <div>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 22, letterSpacing: 2 }}>{trade.pair}</div>
          <div style={{ fontSize: 11, color: C.dim }}>{[trade.date, trade.time, trade.day, acctName(trade.accountId)].filter(Boolean).join(" · ")}</div>
        </div>
        <div style={{ marginLeft: "auto", textAlign: "right" }}>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 26, color: (trade.pnl || 0) >= 0 ? C.green : C.red }}>{fmt(trade.pnl)}</div>
          {trade.riskPct && <div style={{ fontSize: 11, color: C.dim }}>Risk: {trade.riskPct}%</div>}
        </div>
      </div>

      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 14 }}>
        {det("RESULT", trade.result)}{det("PATTERN", patName(trade.patternId))}{det("TIMEFRAME", trade.timeframe)}
        {det("SESSION", trade.session)}{det("EMOTION", trade.emotion)}{det("RISK $", trade.riskAmount ? `$${trade.riskAmount}` : null)}
      </div>

      {(trade.rules || []).length > 0 && (
        <div style={{ background: `${C.gold}0a`, border: `1px solid ${C.gold}33`, borderRadius: 8, padding: "12px 14px", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div style={{ fontSize: 9, color: C.gold, letterSpacing: 2 }}>✓ RULES FOLLOWED</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 16, color: trade.rules.length === 8 ? C.green : trade.rules.length >= 6 ? C.gold : C.red }}>{trade.rules.length}/8</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {[1,2,3,4,5,6,7,8].map(r => (
              <span key={r} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 3, fontWeight: 700, border: `1px solid ${trade.rules.includes(r) ? C.gold : C.border}`, background: trade.rules.includes(r) ? `${C.gold}22` : "transparent", color: trade.rules.includes(r) ? C.gold : C.muted }}>R{r}</span>
            ))}
          </div>
        </div>
      )}

      {(trade.entryNotes || trade.exitNotes || trade.mistakes || trade.notes) && (
        <div style={{ marginBottom: 14 }}>
          {trade.entryNotes && <div style={{ background: `${C.accent}08`, border: `1px solid ${C.accent}22`, borderRadius: 8, padding: "12px 14px", marginBottom: 8 }}>
            <div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 5 }}>📝 ENTRY NOTES</div>
            <div style={{ fontSize: 12, lineHeight: 1.7, color: C.text }}>{trade.entryNotes}</div>
          </div>}
          {trade.exitNotes && <div style={{ background: `${C.green}08`, border: `1px solid ${C.green}22`, borderRadius: 8, padding: "12px 14px", marginBottom: 8 }}>
            <div style={{ fontSize: 9, color: C.green, letterSpacing: 2, marginBottom: 5 }}>📝 EXIT NOTES</div>
            <div style={{ fontSize: 12, lineHeight: 1.7, color: C.text }}>{trade.exitNotes}</div>
          </div>}
          {trade.mistakes && <div style={{ background: `${C.red}08`, border: `1px solid ${C.red}22`, borderRadius: 8, padding: "12px 14px", marginBottom: 8 }}>
            <div style={{ fontSize: 9, color: C.red, letterSpacing: 2, marginBottom: 5 }}>⚠️ MISTAKES / ERRORS</div>
            <div style={{ fontSize: 12, lineHeight: 1.7, color: C.text }}>{trade.mistakes}</div>
          </div>}
          {trade.notes && !trade.entryNotes && <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 8 }}>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 5 }}>NOTES</div>
            <div style={{ fontSize: 12, lineHeight: 1.7, color: C.text }}>{trade.notes}</div>
          </div>}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {trade.entryLink && <a href={trade.entryLink} target="_blank" rel="noreferrer" style={{ fontSize: 11, padding: "6px 12px", background: "#071520", border: `1px solid ${C.accent}33`, color: C.accent, borderRadius: 4 }}>↗ TV Entry</a>}
        {trade.exitLink && <a href={trade.exitLink} target="_blank" rel="noreferrer" style={{ fontSize: 11, padding: "6px 12px", background: "#071a10", border: `1px solid ${C.green}33`, color: C.green, borderRadius: 4 }}>↗ TV Exit</a>}
      </div>

      {/* AI FEEDBACK SECTION */}
      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ fontSize: 9, color: C.accent, letterSpacing: 3 }}>⊕ AI TRADE FEEDBACK</div>
          <Btn onClick={getAIFeedback} disabled={aiLoading} small ghost color={C.accent}>
            {aiLoading ? "Analyzing..." : aiFeedback ? "Refresh" : "Get AI Feedback"}
          </Btn>
        </div>

        {aiLoading && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px", background: C.bg, borderRadius: 8 }}>
            <div style={{ width: 20, height: 20, border: `2px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin .8s linear infinite", flexShrink: 0 }} />
            <div style={{ fontSize: 11, color: C.dim, letterSpacing: 1 }}>Claude is reviewing your trade and history...</div>
          </div>
        )}

        {aiFeedback && !aiLoading && (aiFeedback.error
          ? <div style={{ fontSize: 12, color: C.red, padding: 12, background: C.bg, borderRadius: 8 }}>Could not generate feedback. Try again.</div>
          : <div>
              <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 10 }}>
                <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 6 }}>SUMMARY</div>
                <div style={{ fontSize: 12, lineHeight: 1.7, color: C.text }}>{aiFeedback.summary}</div>
              </div>

              <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                <div style={{ background: "rgba(16,217,138,.06)", border: `1px solid ${C.green}22`, borderRadius: 8, padding: "12px 14px" }}>
                  <div style={{ fontSize: 9, color: C.green, letterSpacing: 2, marginBottom: 8 }}>✅ WHAT WENT WELL</div>
                  {(aiFeedback.whatWentWell || []).map((s, i) => <div key={i} style={{ fontSize: 11, color: C.text, lineHeight: 1.7, padding: "3px 0", display: "flex", gap: 6 }}><span style={{ color: C.green }}>▲</span>{s}</div>)}
                </div>
                <div style={{ background: "rgba(246,59,59,.06)", border: `1px solid ${C.red}22`, borderRadius: 8, padding: "12px 14px" }}>
                  <div style={{ fontSize: 9, color: C.red, letterSpacing: 2, marginBottom: 8 }}>⚠️ WHAT WENT WRONG</div>
                  {(aiFeedback.whatWentWrong || []).map((s, i) => <div key={i} style={{ fontSize: 11, color: C.text, lineHeight: 1.7, padding: "3px 0", display: "flex", gap: 6 }}><span style={{ color: C.red }}>▼</span>{s}</div>)}
                </div>
              </div>

              <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2 }}>PATTERN RULES</div>
                  <span style={{ fontSize: 10, padding: "2px 8px", borderRadius: 3, background: aiFeedback.ruleFollowed ? `${C.green}22` : `${C.red}22`, color: aiFeedback.ruleFollowed ? C.green : C.red }}>{aiFeedback.ruleFollowed ? "✓ Followed" : "✗ Violated"}</span>
                </div>
                <div style={{ fontSize: 12, lineHeight: 1.7, color: C.text }}>{aiFeedback.ruleAnalysis}</div>
              </div>

              <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 10 }}>
                <div style={{ fontSize: 9, color: C.gold, letterSpacing: 2, marginBottom: 6 }}>🧠 EMOTION IMPACT</div>
                <div style={{ fontSize: 12, lineHeight: 1.7, color: C.text }}>{aiFeedback.emotionImpact}</div>
              </div>

              {aiFeedback.patternFromHistory && (
                <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 10 }}>
                  <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 6 }}>📊 PATTERN FROM YOUR HISTORY</div>
                  <div style={{ fontSize: 12, lineHeight: 1.7, color: C.text }}>{aiFeedback.patternFromHistory}</div>
                </div>
              )}

              <div style={{ background: `${C.accent}08`, border: `1px solid ${C.accent}33`, borderRadius: 8, padding: "12px 14px" }}>
                <div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 6 }}>⊕ #1 TIP FOR NEXT TIME</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.accent, lineHeight: 1.6 }}>{aiFeedback.oneActionableTip}</div>
              </div>
            </div>
        )}

        {!aiFeedback && !aiLoading && (
          <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.7, padding: "10px 0" }}>
            Click "Get AI Feedback" to receive a personalized analysis of this trade based on your notes, patterns, and full trading history.
          </div>
        )}
      </div>

      <Btn onClick={onEdit} ghost color={C.accent} full>Edit Trade</Btn>
    </Modal>
  );
}

function WithdrawalLog({ withdrawals, accounts, acctName, trades, onEdit }) {
  const totalWithdrawn = withdrawals.reduce((a, w) => a + (w.amount || 0), 0);
  const grossPnl = trades.reduce((a, t) => a + (t.pnl || 0), 0);
  const acctWd = {};
  withdrawals.forEach(w => { if (!acctWd[w.accountId]) acctWd[w.accountId] = 0; acctWd[w.accountId] += w.amount || 0; });
  return (
    <div>
      <div data-shareable className="rgrid" style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginBottom: 22 }}>
        <ShareBtn title="withdrawals_summary" top={-4} right={-4} />
        {[{ label: "GROSS P&L", val: fmt(grossPnl), color: grossPnl >= 0 ? C.green : C.red }, { label: "TOTAL WITHDRAWN", val: fmt(totalWithdrawn), color: C.gold }, { label: "NET REMAINING", val: fmt(grossPnl - totalWithdrawn), color: (grossPnl - totalWithdrawn) >= 0 ? C.green : C.red }].map(s => (
          <div key={s.label} style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "13px 14px" }}>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 8 }}>{s.label}</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 22, color: s.color }}>{s.val}</div>
          </div>
        ))}
      </div>
      {Object.keys(acctWd).length > 0 && (
        <div style={{ marginBottom: 22 }}>
          <SLabel>BY ACCOUNT</SLabel>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 10 }}>
            {Object.entries(acctWd).map(([id, amt]) => {
              const acctPnl = trades.filter(t => t.accountId === id).reduce((a, t) => a + (t.pnl||0), 0);
              const acct = accounts.find(a => a.id === id) || {};
              return (
                <div key={id} data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "14px" }}>
                  <ShareBtn title={acctName(id)} />
                  <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 16, marginBottom: 4 }}>{acctName(id)}</div>
                  {acct.myPct && <div style={{ fontSize: 10, color: C.dim, marginBottom: 4 }}>My cut: {acct.myPct}% · Firm: {acct.firmPct}%</div>}
                  <div style={{ fontSize: 11, color: C.gold }}>Withdrawn: {fmt(amt)}</div>
                  <div style={{ fontSize: 11, color: C.green }}>Gross P&L: {fmt(acctPnl)}</div>
                  <div style={{ fontSize: 11, color: (acctPnl - amt) >= 0 ? C.green : C.red }}>Net: {fmt(acctPnl - amt)}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <SLabel>WITHDRAWAL HISTORY</SLabel>
      {!withdrawals.length ? <Empty text="No withdrawals yet. Add your first one!" /> :
        [...withdrawals].reverse().map(w => (
          <div key={w.id} data-shareable onClick={() => onEdit(w.id)} style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "12px 44px 12px 14px", marginBottom: 6, cursor: "pointer" }}>
            <ShareBtn title={acctName(w.accountId)} />
            <div style={{ fontSize: 20, color: C.gold }}>💸</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{acctName(w.accountId)}</div>
              <div style={{ fontSize: 10, color: C.dim, marginTop: 2 }}>{w.date}{w.notes ? ` · ${w.notes}` : ""}</div>
              {(w.myPct || w.firmPct) && <div style={{ fontSize: 10, color: C.dim }}>My {w.myPct}% · Firm {w.firmPct}%</div>}
            </div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 20, color: C.gold }}>{fmt(w.amount)}</div>
          </div>
        ))
      }
    </div>
  );
}

function WithdrawalModal({ withdrawal, accounts, onClose, onSave, onDelete }) {
  const w = withdrawal || {};
  const [accountId, setAccountId] = useState(w.accountId || (accounts[0]?.id || ""));
  const [date, setDate] = useState(w.date || new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState(w.amount || "");
  const [myPct, setMyPct] = useState(w.myPct || "");
  const [firmPct, setFirmPct] = useState(w.firmPct || "");
  const [notes, setNotes] = useState(w.notes || "");
  const selectedAcct = accounts.find(a => a.id === accountId);
  useEffect(() => {
    if (selectedAcct && !w.id) { if (selectedAcct.myPct) setMyPct(selectedAcct.myPct); if (selectedAcct.firmPct) setFirmPct(selectedAcct.firmPct); }
  }, [accountId]);
  const myAmt = amount && myPct ? (parseFloat(amount) * parseFloat(myPct) / 100).toFixed(2) : null;
  const firmAmt = amount && firmPct ? (parseFloat(amount) * parseFloat(firmPct) / 100).toFixed(2) : null;
  const save = () => { if (!amount) return; onSave({ id: w.id || uid(), accountId, date, amount: parseFloat(amount)||0, myPct, firmPct, notes }); };
  return (
    <Modal title={w.id ? "EDIT WITHDRAWAL" : "NEW WITHDRAWAL"} onClose={onClose}>
      <Sel label="ACCOUNT" value={accountId} onChange={setAccountId} options={accounts.map(a => ({ value: a.id, label: a.name }))} placeholder="Select..." />
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Inp label="DATE" value={date} onChange={setDate} type="date" />
        <Inp label="TOTAL AMOUNT ($)" value={amount} onChange={setAmount} type="number" placeholder="0.00" />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Inp label="MY PERCENTAGE %" value={myPct} onChange={setMyPct} type="number" placeholder="80" />
        <Inp label="FIRM PERCENTAGE %" value={firmPct} onChange={setFirmPct} type="number" placeholder="20" />
      </div>
      {(myAmt || firmAmt) && (
        <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: "12px 14px", marginBottom: 13 }}>
          <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 8 }}>BREAKDOWN</div>
          {myAmt && <div style={{ fontSize: 13, color: C.green, marginBottom: 4 }}>My share: <strong>{fmt(parseFloat(myAmt))}</strong></div>}
          {firmAmt && <div style={{ fontSize: 13, color: C.gold }}>Firm share: <strong>{fmt(parseFloat(firmAmt))}</strong></div>}
        </div>
      )}
      <div style={{ marginBottom: 13 }}><div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>NOTES (optional)</div><div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><MicButton onText={t => setNotes(v => (v ? v + " " : "") + t)} /></div>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Monthly withdrawal, payout #3..." rows={2} style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif", resize: "vertical" }} /></div>
      <div style={{ display: "flex", gap: 10 }}><Btn onClick={save} full>Save Withdrawal</Btn>{w.id && <Btn danger onClick={() => { if (confirm("Delete?")) onDelete(w.id); }}>Delete</Btn>}</div>
    </Modal>
  );
}

function FightRounds({ tables, onSave }) {
  const updateResult = (tableKey, roundIdx, result) => {
    const newTables = { ...tables };
    const newResults = [...newTables[tableKey].results];
    newResults[roundIdx] = newResults[roundIdx] === result ? null : result;
    newTables[tableKey] = { ...newTables[tableKey], results: newResults };
    onSave(newTables);
  };
  const updateValue = (tableKey, roundIdx, val) => {
    const newTables = { ...tables };
    const newValues = [...newTables[tableKey].values];
    newValues[roundIdx] = parseFloat(val) || 0;
    newTables[tableKey] = { ...newTables[tableKey], values: newValues };
    onSave(newTables);
  };
  const updateName = (tableKey, name) => {
    const newTables = { ...tables };
    newTables[tableKey] = { ...newTables[tableKey], name };
    onSave(newTables);
  };
  return (
    <div>
      <div style={{ background: `${C.gold}0a`, border: `1px solid ${C.gold}33`, borderRadius: 10, padding: "14px 18px", marginBottom: 22, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ fontSize: 28 }}>🥊</div>
        <div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, letterSpacing: 2, color: C.gold }}>FIGHT ROUNDS TRACKER</div><div style={{ fontSize: 11, color: C.dim, marginTop: 2 }}>Track your 12-round trading challenges. Click ✓ for win, ✗ for loss. Values are editable.</div></div>
      </div>
      {Object.entries(tables).map(([key, table]) => {
        const wins = table.results.filter(r => r === "win").length;
        const losses = table.results.filter(r => r === "loss").length;
        const totalValue = table.values.reduce((a, v) => a + v, 0);
        const wonValue = table.values.reduce((a, v, i) => a + (table.results[i] === "win" ? v : 0), 0);
        const lostValue = table.values.reduce((a, v, i) => a + (table.results[i] === "loss" ? v : 0), 0);
        return (
          <div key={key} data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: 20, marginBottom: 20 }}>
            <ShareBtn title={table.name || "fight_round"} />
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
              <input value={table.name} onChange={e => updateName(key, e.target.value)} style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 20, letterSpacing: 3, background: "transparent", border: "none", color: C.text, flex: 1, cursor: "text" }} />
              <div style={{ display: "flex", gap: 16, fontSize: 11, marginRight: 30 }}>
                <span style={{ color: C.green }}>{wins}W</span><span style={{ color: C.red }}>{losses}L</span><span style={{ color: C.dim }}>{12 - wins - losses} left</span>
              </div>
            </div>
            <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginBottom: 16 }}>
              {[{ label: "TOTAL VALUE", val: fmt(totalValue), color: C.text }, { label: "WON", val: fmt(wonValue), color: C.green }, { label: "LOST", val: fmt(lostValue), color: C.red }].map(s => (
                <div key={s.label} style={{ background: C.bg, borderRadius: 6, padding: "8px 12px" }}><div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 4 }}>{s.label}</div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 16, color: s.color }}>{s.val}</div></div>
              ))}
            </div>
            <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 8 }}>
              {table.values.map((val, i) => {
                const result = table.results[i];
                const borderColor = result === "win" ? C.green : result === "loss" ? C.red : C.border;
                const bgColor = result === "win" ? `${C.green}10` : result === "loss" ? `${C.red}10` : C.bg;
                return (
                  <div key={i} style={{ background: bgColor, border: `2px solid ${borderColor}`, borderRadius: 8, padding: "10px 8px", textAlign: "center" }}>
                    <div style={{ fontSize: 9, color: C.muted, letterSpacing: 1, marginBottom: 6 }}>RND {i + 1}</div>
                    <input type="number" value={val} onChange={e => updateValue(key, i, e.target.value)} style={{ width: "100%", background: "transparent", border: "none", color: C.text, fontSize: 13, fontWeight: 700, textAlign: "center", fontFamily: "Bebas Neue, sans-serif", marginBottom: 8 }} />
                    <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                      <button onClick={() => updateResult(key, i, "win")} style={{ width: 26, height: 26, borderRadius: 4, border: `1px solid ${C.green}44`, background: result === "win" ? C.green : "transparent", color: result === "win" ? "#000" : C.green, fontSize: 13, cursor: "pointer", fontWeight: 700 }}>✓</button>
                      <button onClick={() => updateResult(key, i, "loss")} style={{ width: 26, height: 26, borderRadius: 4, border: `1px solid ${C.red}44`, background: result === "loss" ? C.red : "transparent", color: result === "loss" ? "#fff" : C.red, fontSize: 13, cursor: "pointer", fontWeight: 700 }}>✗</button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: 14, height: 6, borderRadius: 4, overflow: "hidden", display: "flex", background: C.border }}>
              <div style={{ width: `${wins/12*100}%`, background: C.green, transition: "width .3s" }} />
              <div style={{ width: `${losses/12*100}%`, background: C.red, transition: "width .3s" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.dim, marginTop: 4 }}><span>Round 1</span><span>Round 12 🏆</span></div>
          </div>
        );
      })}
    </div>
  );
}

// ===== AGENTES IA — helpers compartidos =====
async function agentAsk(prompt, max = 900) {
  const res = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: max, messages: [{ role: "user", content: prompt }] }) });
  if (!res.ok) throw new Error("s" + res.status);
  const d = await res.json();
  return (d.content || []).map(x => x.text || "").join("").trim();
}
function agConf(n) { return n >= 20 ? { t: "SOLID", c: C.green } : n >= 8 ? { t: "INDICATIVE", c: C.gold } : { t: "LOW SAMPLE", c: C.red }; }
function AgPill({ n }) { const s = agConf(n); return <span style={{ fontSize: 8, letterSpacing: 1, color: s.c, border: `1px solid ${s.c}55`, borderRadius: 20, padding: "2px 7px", whiteSpace: "nowrap" }}>{s.t} · n={n}</span>; }
function AgHead({ icon, title, sub, color = C.gold }) {
  return (<div style={{ background: `${color}0a`, border: `1px solid ${color}33`, borderRadius: 10, padding: "14px 18px", display: "flex", alignItems: "center", gap: 14 }}><div style={{ fontSize: 28 }}>{icon}</div><div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, letterSpacing: 2, color }}>{title}</div><div style={{ fontSize: 11, color: C.dim, marginTop: 2 }}>{sub}</div></div></div>);
}
function AgRunBtn({ loading, onClick, idle, busy, color = C.gold }) {
  return (<button onClick={onClick} disabled={loading} style={{ width: "100%", padding: "13px", background: loading ? C.panel2 : color, color: loading ? color : "#000", border: "none", borderRadius: 8, fontSize: 12, fontWeight: 700, letterSpacing: 2, cursor: loading ? "wait" : "pointer", fontFamily: "Inter, sans-serif", marginTop: 4 }}>{loading ? busy : idle}</button>);
}
function AgCaso({ label, text, color = C.gold }) {
  if (!text) return null;
  return (<div style={{ marginTop: 14, background: C.panel, border: `1px solid ${color}44`, borderLeft: `3px solid ${color}`, borderRadius: 10, padding: "18px 20px" }}><div style={{ fontSize: 9, color, letterSpacing: 3, marginBottom: 12 }}>{label}</div><div style={{ fontSize: 13.5, color: C.text, lineHeight: 1.75, whiteSpace: "pre-wrap" }}>{text}</div><div style={{ fontSize: 10, color: C.muted, marginTop: 14, lineHeight: 1.5 }}>The agent only argues the data above — it makes up no figures. You have the final word.</div></div>);
}
const AG_CARD = { background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16 };
const AG_LAB = { fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 };

// ===== MOTOR AGÉNTICO (tool use + bucle multi-paso) =====
const AGENT_TOOLS = [
  { name: "overview", description: "Resumen general del trader: nº de trades, win/loss, win-rate, pnl neto, rango de fechas, cuántos tienen reglas/notas/convicción, nº de omisiones.", input_schema: { type: "object", properties: {}, required: [] } },
  { name: "segment", description: "Win-rate, pnl y nº por cada valor de una dimensión.", input_schema: { type: "object", properties: { dimension: { type: "string", enum: ["pair", "session", "day", "timeframe", "emotion", "conviction", "discipline"] } }, required: ["dimension"] } },
  { name: "rule_compliance", description: "Por cada regla 1-8: cuántas veces rota, y win-rate cuando se rompe vs cuando se respeta.", input_schema: { type: "object", properties: {}, required: [] } },
  { name: "sequences", description: "Efecto de rachas (tilt): win-rate y disciplina promedio en el trade siguiente a N pérdidas seguidas, vs base.", input_schema: { type: "object", properties: { after_losses: { type: "integer" } }, required: [] } },
  { name: "risk_behavior", description: "Ganancia vs pérdida promedio (rr), y tamaño/riesgo promedio tras una pérdida vs tras una ganancia (martingala).", input_schema: { type: "object", properties: {}, required: [] } },
  { name: "filter_trades", description: "Win-rate, pnl y nº de trades que cumplen un filtro combinado.", input_schema: { type: "object", properties: { pair: { type: "string" }, session: { type: "string" }, day: { type: "string" }, timeframe: { type: "string" }, emotion: { type: "string" }, result: { type: "string" }, min_conviction: { type: "number" }, max_conviction: { type: "number" }, rule_followed: { type: "integer" }, rule_broken: { type: "integer" } }, required: [] } },
  { name: "read_notes", description: "Devuelve las notas (entrada, salida, errores) y el resultado de hasta 25 trades que cumplen un filtro, para analizar el lenguaje.", input_schema: { type: "object", properties: { result: { type: "string" }, emotion: { type: "string" }, limit: { type: "integer" } }, required: [] } },
  { name: "omissions", description: "Estadísticas y muestra del libro de omisiones (setups vistos pero no tomados): harvest rate, ganadores dejados ir, dinero en la mesa, razones.", input_schema: { type: "object", properties: {}, required: [] } },
];

function runTool(name, input, D) {
  const wr = arr => { const w = arr.filter(t => t.result === "win").length, l = arr.filter(t => t.result === "loss").length; return (w + l) ? Math.round(w / (w + l) * 100) : null; };
  const pnl = arr => Math.round(arr.reduce((a, t) => a + (t.pnl || 0), 0));
  const trades = (D.trades || []);
  const closed = trades.filter(t => t.result === "win" || t.result === "loss");
  input = input || {};
  if (name === "overview") {
    const dates = closed.map(t => t.date).filter(Boolean).sort();
    return { total_trades: trades.length, closed: closed.length, wins: closed.filter(t => t.result === "win").length, losses: closed.filter(t => t.result === "loss").length, win_rate: wr(closed), net_pnl: pnl(closed), with_rules: closed.filter(t => Array.isArray(t.rules) && t.rules.length).length, with_notes: closed.filter(t => [t.entryNotes, t.exitNotes, t.mistakes].some(x => x && String(x).trim())).length, with_conviction: closed.filter(t => t.conviction != null && t.conviction !== "").length, omissions: (D.omissions || []).length, first_date: dates[0] || null, last_date: dates[dates.length - 1] || null };
  }
  if (name === "segment") {
    const fn = { pair: t => t.pair, session: t => t.session, day: t => t.day, timeframe: t => t.timeframe, emotion: t => t.emotion, conviction: t => (t.conviction == null || t.conviction === "") ? null : (Number(t.conviction) >= 8 ? "8-10" : Number(t.conviction) >= 6 ? "6-7" : Number(t.conviction) >= 4 ? "4-5" : "1-3"), discipline: t => !(Array.isArray(t.rules) && t.rules.length) ? null : (t.rules.length === 8 ? "8/8" : t.rules.length >= 6 ? "6-7/8" : "<=5/8") }[input.dimension];
    if (!fn) return { error: "dimension inválida" };
    const map = {}; closed.forEach(t => { const v = fn(t); if (v == null || v === "") return; (map[v] = map[v] || []).push(t); });
    return { dimension: input.dimension, groups: Object.entries(map).map(([v, arr]) => ({ value: v, n: arr.length, win_rate: wr(arr), pnl: pnl(arr) })).sort((a, b) => b.n - a.n) };
  }
  if (name === "rule_compliance") {
    const rec = closed.filter(t => Array.isArray(t.rules) && t.rules.length);
    const out = []; for (let r = 1; r <= 8; r++) { const broken = rec.filter(t => !t.rules.includes(r)); const foll = rec.filter(t => t.rules.includes(r)); out.push({ rule: r, text: TRADE_RULES[r], broken_n: broken.length, wr_when_broken: wr(broken), wr_when_followed: wr(foll) }); }
    return { recorded: rec.length, rules: out };
  }
  if (name === "sequences") {
    const k = input.after_losses || 2;
    const seq = [...closed].sort((a, b) => ((a.date || "") + (a.time || "")).localeCompare((b.date || "") + (b.time || "")));
    const after = []; for (let i = k; i < seq.length; i++) { let s = true; for (let j = 1; j <= k; j++) { if (seq[i - j].result !== "loss") { s = false; break; } } if (s) after.push(seq[i]); }
    const avgR = arr => { const w = arr.filter(t => Array.isArray(t.rules) && t.rules.length); return w.length ? +(w.reduce((a, t) => a + t.rules.length, 0) / w.length).toFixed(1) : null; };
    return { base_win_rate: wr(seq), after_losses: k, next_n: after.length, next_win_rate: wr(after), avg_discipline_overall: avgR(closed), avg_discipline_after: avgR(after) };
  }
  if (name === "risk_behavior") {
    const wins = closed.filter(t => t.result === "win"), losses = closed.filter(t => t.result === "loss");
    const avgWin = wins.length ? Math.round(wins.reduce((a, t) => a + (t.pnl || 0), 0) / wins.length) : null;
    const avgLoss = losses.length ? Math.round(Math.abs(losses.reduce((a, t) => a + (t.pnl || 0), 0)) / losses.length) : null;
    const riskOf = t => { const a = parseFloat(t.riskPct); if (!isNaN(a) && a > 0) return a; const b = parseFloat(t.riskAmount); if (!isNaN(b) && b > 0) return b; const c = Math.abs(t.pnl || 0); return c > 0 ? c : null; };
    const seq = [...closed].sort((a, b) => ((a.date || "") + (a.time || "")).localeCompare((b.date || "") + (b.time || "")));
    const al = [], aw = []; for (let i = 1; i < seq.length; i++) { const r = riskOf(seq[i]); if (r == null) continue; if (seq[i - 1].result === "loss") al.push(r); else if (seq[i - 1].result === "win") aw.push(r); }
    const avg = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : null;
    return { avg_win: avgWin, avg_loss: avgLoss, rr: (avgWin != null && avgLoss) ? +(avgWin / avgLoss).toFixed(2) : null, size_after_loss: avg(al), size_after_win: avg(aw), after_loss_n: al.length, after_win_n: aw.length };
  }
  if (name === "filter_trades") {
    let arr = closed.slice(); const f = input;
    if (f.pair) arr = arr.filter(t => t.pair === f.pair);
    if (f.session) arr = arr.filter(t => t.session === f.session);
    if (f.day) arr = arr.filter(t => t.day === f.day);
    if (f.timeframe) arr = arr.filter(t => t.timeframe === f.timeframe);
    if (f.emotion) arr = arr.filter(t => t.emotion === f.emotion);
    if (f.result) arr = arr.filter(t => t.result === f.result);
    if (f.min_conviction != null) arr = arr.filter(t => Number(t.conviction) >= f.min_conviction);
    if (f.max_conviction != null) arr = arr.filter(t => Number(t.conviction) <= f.max_conviction);
    if (f.rule_followed != null) arr = arr.filter(t => Array.isArray(t.rules) && t.rules.includes(Number(f.rule_followed)));
    if (f.rule_broken != null) arr = arr.filter(t => Array.isArray(t.rules) && t.rules.length && !t.rules.includes(Number(f.rule_broken)));
    return { n: arr.length, win_rate: wr(arr), pnl: pnl(arr) };
  }
  if (name === "read_notes") {
    let arr = closed.filter(t => [t.entryNotes, t.exitNotes, t.mistakes].some(x => x && String(x).trim()));
    if (input.result) arr = arr.filter(t => t.result === input.result);
    if (input.emotion) arr = arr.filter(t => t.emotion === input.emotion);
    const lim = Math.min(input.limit || 20, 25);
    return { n: arr.length, notes: arr.slice(-lim).map(t => ({ result: t.result, emotion: t.emotion || "-", entry: String(t.entryNotes || "").slice(0, 220), exit: String(t.exitNotes || "").slice(0, 220), mistake: String(t.mistakes || "").slice(0, 220) })) };
  }
  if (name === "omissions") {
    const oms = D.omissions || [];
    const rmap = {}; oms.forEach(o => { const r = o.reason || "otro"; rmap[r] = (rmap[r] || 0) + 1; });
    const taken = closed.length;
    return { total_omissions: oms.length, would_win: oms.filter(o => o.would_have === "win").length, would_loss: oms.filter(o => o.would_have === "loss").length, money_left: Math.round(oms.filter(o => o.would_have === "win").reduce((a, o) => a + (parseFloat(o.amount) || 0), 0)), harvest_rate: (taken + oms.length) > 0 ? Math.round(taken / (taken + oms.length) * 100) : null, reasons: rmap, sample: oms.slice(-20).map(o => ({ pattern: o.pattern_type, pair: o.pair, dir: o.direction, reason: o.reason, outcome: o.would_have, amount: o.amount })) };
  }
  return { error: "herramienta desconocida" };
}

function baseOverview(data) { try { return JSON.stringify(runTool("overview", {}, data)); } catch (e) { return "{}"; } }

function agentTask(role, labels, data, extra = "") {
  return `${role}

Tienes HERRAMIENTAS para investigar la data real del trader: overview, segment, rule_compliance, sequences, risk_behavior, filter_trades, read_notes, omissions. Trabaja como un investigador de verdad: explora primero, forma una hipótesis, PROFUNDIZA con más llamadas donde veas señal, y verifica siempre la muestra (n) antes de afirmar. Da varios pasos si hace falta. ${extra} Reglas: no inventes NINGÚN número — usa solo lo que devuelvan las herramientas; no afirmes con fuerza nada con n<8 y marca lo no confirmado; un patrón con pocos casos es ruido. Si no tuvieras herramientas disponibles, razona solo con el RESUMEN INICIAL. Cuando termines, responde en español, texto plano, sin markdown ni asteriscos, sin preámbulo, con estas etiquetas en líneas propias:
${labels}
RESUMEN INICIAL: ${baseOverview(data)}`;
}

async function runAgent(task, data, setTrace) {
  const messages = [{ role: "user", content: task }];
  const trace = [];
  for (let step = 0; step < 6; step++) {
    const res = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: 1100, tools: AGENT_TOOLS, messages }) });
    if (!res.ok) throw new Error("s" + res.status);
    const d = await res.json();
    messages.push({ role: "assistant", content: d.content || [] });
    const uses = (d.content || []).filter(b => b.type === "tool_use");
    if (d.stop_reason === "tool_use" && uses.length) {
      const results = [];
      for (const tu of uses) {
        trace.push({ name: tu.name, input: tu.input || {} });
        if (setTrace) setTrace([...trace]);
        let out; try { out = runTool(tu.name, tu.input || {}, data); } catch (e) { out = { error: String(e) }; }
        results.push({ type: "tool_result", tool_use_id: tu.id, content: JSON.stringify(out).slice(0, 6000) });
      }
      messages.push({ role: "user", content: results });
      continue;
    }
    return { text: (d.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim(), trace };
  }
  messages.push({ role: "user", content: "Concluye ahora con tu veredicto final en el formato pedido, basándote solo en lo que ya investigaste." });
  const res = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: 1100, messages }) });
  const d = await res.json();
  return { text: (d.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim(), trace };
}

function AgTrace({ trace, loading }) {
  if (!trace.length && !loading) return null;
  return (<div style={{ marginTop: 12, fontSize: 10, color: C.muted, lineHeight: 1.7 }}>
    <span style={{ color: C.dim, letterSpacing: 1 }}>🔍 HOW IT INVESTIGATED{loading ? " (in progress…)" : ` · ${trace.length} steps`}: </span>
    {trace.map((s, i) => <span key={i} style={{ color: C.text }}>{i > 0 ? " · " : ""}{s.name}{s.input && Object.keys(s.input).length ? `(${Object.values(s.input).join(",")})` : ""}</span>)}
    {loading && !trace.length && <span>starting…</span>}
  </div>);
}

function Confesor({ trades, omissions }) {
  const [loading, setLoading] = useState(false); const [caso, setCaso] = useState(null); const [err, setErr] = useState(false); const [trace, setTrace] = useState([]);
  const hasText = t => [t.entryNotes, t.exitNotes, t.mistakes].some(x => x && String(x).trim());
  const docs = trades.filter(t => (t.result === "win" || t.result === "loss") && hasText(t));
  const withMistakes = docs.filter(t => t.mistakes && String(t.mistakes).trim());
  const run = async () => {
    setLoading(true); setCaso(null); setErr(false); setTrace([]);
    try {
      const role = `Eres "El Confesor": un psicólogo de trading que lee las PALABRAS del trader (sus notas de entrada, salida y errores) para mostrarle patrones de lenguaje que no ve en sí mismo. Usa la herramienta read_notes (filtra por result win/loss y por emotion) para leer sus notas reales, y filter_trades o segment para medir cómo le va cuando aparece cada patrón. Busca racionalización, miedo, revancha, FOMO, exceso de confianza o duda.`;
      const labels = `EL PATRÓN: el patrón de lenguaje más revelador, cuántas veces aparece y cómo le va.\nSUS PALABRAS: 2-3 frases TEXTUALES suyas entre comillas (cópialas EXACTAS de las notas devueltas, no inventes).\nEL COSTO: qué le pasa a su resultado cuando aparece ese lenguaje.\nUNA VERDAD: una sola frase honesta que necesita escuchar.`;
      const data = { trades, omissions };
      const r = await runAgent(agentTask(role, labels, data, "No cites ninguna frase que no esté en las notas devueltas por read_notes."), data, setTrace);
      setCaso(r.text || "(sin respuesta)"); setTrace(r.trace);
    } catch { setErr(true); }
    setLoading(false);
  };
  const sub = `Reads your notes in cold blood to find the language that gives you away. ${docs.length} trades with notes.`;
  if (docs.length < 6) return (<div><AgHead icon="🕯️" title="THE CONFESSOR — YOUR OWN WORDS" sub={sub} color={C.accent} /><div style={{ ...AG_CARD, marginTop: 16, fontSize: 12.5, color: C.dim, lineHeight: 1.7 }}>The Confessor needs at least <b style={{ color: C.text }}>6 trades with written notes</b> (entry, exit or mistakes). You have <b style={{ color: C.text }}>{docs.length}</b>. The more you write on each trade — why you entered, what you felt, what you got wrong — the more it can read you.</div></div>);
  return (<div>
    <AgHead icon="🕯️" title="THE CONFESSOR — YOUR OWN WORDS" sub={sub} color={C.accent} />
    <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, margin: "16px 0 12px" }}>
      <div style={AG_CARD}><div style={AG_LAB}><span>🗒️ TRADES WITH NOTES</span></div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 30, color: C.text }}>{docs.length}</div><div style={{ fontSize: 10, color: C.dim }}>your raw material</div></div>
      <div style={AG_CARD}><div style={AG_LAB}><span>⚠️ TRADES WHERE YOU LOGGED MISTAKES</span></div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 30, color: C.gold }}>{withMistakes.length}</div><div style={{ fontSize: 10, color: C.dim }}>your self-honesty, measured</div></div>
    </div>
    <AgRunBtn loading={loading} onClick={run} idle="🕯️ LET THE CONFESSOR READ YOUR WORDS" busy="THE CONFESSOR IS READING YOUR NOTES…" color={C.accent} />
    <AgTrace trace={trace} loading={loading} />
    {err && <div style={{ marginTop: 12, fontSize: 12, color: C.red }}>Couldn't reach the Confessor. Try again.</div>}
    <AgCaso label="🕯️ THE CONFESSION" text={caso} color={C.accent} />
  </div>);
}

function Detective({ trades, omissions }) {
  const [loading, setLoading] = useState(false); const [caso, setCaso] = useState(null); const [err, setErr] = useState(false); const [trace, setTrace] = useState([]);
  const ev = useMemo(() => {
    const closed = trades.filter(t => t.result === "win" || t.result === "loss");
    const dims = {
      Pair: t => t.pair, Session: t => t.session, Day: t => t.day, Timeframe: t => t.timeframe, Emotion: t => t.emotion,
      Conviction: t => (t.conviction == null || t.conviction === "") ? null : (Number(t.conviction) >= 8 ? "conv 8-10" : Number(t.conviction) >= 6 ? "conv 6-7" : Number(t.conviction) >= 4 ? "conv 4-5" : "conv 1-3"),
      Discipline: t => !(Array.isArray(t.rules) && t.rules.length) ? null : (t.rules.length === 8 ? "8/8 rules" : t.rules.length >= 6 ? "6-7/8 rules" : "≤5/8 rules"),
    };
    const segs = [];
    Object.entries(dims).forEach(([dim, fn]) => {
      const map = {};
      closed.forEach(t => { const v = fn(t); if (v == null || v === "") return; (map[v] = map[v] || []).push(t); });
      Object.entries(map).forEach(([v, arr]) => { const w = arr.filter(t => t.result === "win").length; const n = arr.length; segs.push({ dim, v, n, wr: Math.round(w / n * 100), pnl: Math.round(arr.reduce((a, t) => a + (t.pnl || 0), 0)) }); });
    });
    const q = segs.filter(s => s.n >= 4);
    const edges = [...q].sort((a, b) => b.wr - a.wr || b.pnl - a.pnl).slice(0, 5);
    const leaks = [...q].sort((a, b) => a.wr - b.wr || a.pnl - b.pnl).slice(0, 5);
    return { closedN: closed.length, qN: q.length, edges, leaks, all: q };
  }, [trades]);
  const run = async () => {
    setLoading(true); setCaso(null); setErr(false); setTrace([]);
    try {
      const role = `Eres "El Detective": buscas las combinaciones ocultas donde el trader gana y pierde. Investiga con segment (por pair, session, day, timeframe, emotion, conviction, discipline) y luego CRUZA hipótesis con filter_trades combinando 2 filtros (ej. session + emotion) para confirmar o descartar. El ojo humano no ve 6 dimensiones a la vez; tú sí.`;
      const labels = `TU MEJOR TERRENO: dónde tienes ventaja real (con n y wr).\nTU PEOR FUGA: dónde se te va el dinero (con n y wr).\nHIPÓTESIS A VIGILAR: 1-2 combinaciones que PODRÍAN ser patrón pero necesitan más datos, marcadas como NO confirmadas.\nEL SIGUIENTE PASO: una acción concreta.`;
      const data = { trades, omissions };
      const r = await runAgent(agentTask(role, labels, data), data, setTrace);
      setCaso(r.text || "(sin respuesta)"); setTrace(r.trace);
    } catch { setErr(true); }
    setLoading(false);
  };
  const Row = ({ s, good }) => (<div style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: `1px solid ${C.border}` }}><div style={{ flex: 1, fontSize: 11, color: C.text }}><span style={{ color: C.muted }}>{s.dim}:</span> {s.v}</div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, color: good ? C.green : C.red, width: 46, textAlign: "right" }}>{s.wr}%</div><div style={{ fontSize: 9, color: C.muted, width: 34, textAlign: "right" }}>n={s.n}</div></div>);
  const sub = `Sees the combinations the eye can't reach. ${ev.closedN} closed trades, ${ev.qN} segments with sample.`;
  if (ev.qN < 3) return (<div><AgHead icon="🕵️" title="THE DETECTIVE — HIDDEN CORRELATIONS" sub={sub} color={C.accent} /><div style={{ ...AG_CARD, marginTop: 16, fontSize: 12.5, color: C.dim, lineHeight: 1.7 }}>The Detective needs volume so it doesn't invent smoke patterns. There aren't enough segments with at least 4 trades yet. Keep logging and come back — it's the most powerful, but the one that most easily lies with little data.</div></div>);
  return (<div>
    <AgHead icon="🕵️" title="THE DETECTIVE — HIDDEN CORRELATIONS" sub={sub} color={C.accent} />
    <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, margin: "16px 0 10px" }}>
      <div style={AG_CARD}><div style={AG_LAB}><span>✅ YOUR BEST GROUND</span></div>{ev.edges.map((s, i) => <Row key={i} s={s} good />)}</div>
      <div style={AG_CARD}><div style={AG_LAB}><span>🩸 YOUR LEAKS</span></div>{ev.leaks.map((s, i) => <Row key={i} s={s} />)}</div>
    </div>
    <div style={{ fontSize: 10, color: C.muted, marginBottom: 10, lineHeight: 1.5 }}>Only segments with n≥4. A high win-rate on a small n is still noise.</div>
    <AgRunBtn loading={loading} onClick={run} idle="🕵️ LET THE DETECTIVE MAP IT OUT" busy="THE DETECTIVE IS CROSSING THE DATA…" color={C.accent} />
    <AgTrace trace={trace} loading={loading} />
    {err && <div style={{ marginTop: 12, fontSize: 12, color: C.red }}>Couldn't reach the Detective. Try again.</div>}
    <AgCaso label="🕵️ THE DETECTIVE'S REPORT" text={caso} color={C.accent} />
  </div>);
}

function Abogado({ trades, omissions }) {
  const [loading, setLoading] = useState(false); const [caso, setCaso] = useState(null); const [err, setErr] = useState(false); const [trace, setTrace] = useState([]);
  const ev = useMemo(() => {
    const closed = trades.filter(t => t.result === "win" || t.result === "loss");
    const wins = closed.filter(t => t.result === "win");
    const losses = closed.filter(t => t.result === "loss");
    const avgWin = wins.length ? Math.round(wins.reduce((a, t) => a + (t.pnl || 0), 0) / wins.length) : null;
    const avgLoss = losses.length ? Math.round(Math.abs(losses.reduce((a, t) => a + (t.pnl || 0), 0)) / losses.length) : null;
    const rr = (avgWin != null && avgLoss) ? +(avgWin / avgLoss).toFixed(2) : null;
    const hi = closed.filter(t => t.conviction != null && t.conviction !== "" && Number(t.conviction) >= 8);
    const hiWR = hi.length ? Math.round(hi.filter(t => t.result === "win").length / hi.length * 100) : null;
    const riskOf = t => { const a = parseFloat(t.riskPct); if (!isNaN(a) && a > 0) return a; const b = parseFloat(t.riskAmount); if (!isNaN(b) && b > 0) return b; const c = Math.abs(t.pnl || 0); return c > 0 ? c : null; };
    const seq = [...closed].sort((a, b) => ((a.date || "") + (a.time || "")).localeCompare((b.date || "") + (b.time || "")));
    const afterLoss = [], afterWin = [];
    for (let i = 1; i < seq.length; i++) { const r = riskOf(seq[i]); if (r == null) continue; if (seq[i - 1].result === "loss") afterLoss.push(r); else if (seq[i - 1].result === "win") afterWin.push(r); }
    const avg = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : null;
    return { closedN: closed.length, winN: wins.length, lossN: losses.length, avgWin, avgLoss, rr, hiN: hi.length, hiWR, sizeAfterLoss: avg(afterLoss), sizeAfterWin: avg(afterWin), afterLossN: afterLoss.length, afterWinN: afterWin.length };
  }, [trades]);
  const run = async () => {
    setLoading(true); setCaso(null); setErr(false); setTrace([]);
    try {
      const role = `Eres "El Abogado del Diablo": retas las creencias del trader y le nombras falacias. Investiga con risk_behavior (rr = relación ganancia/pérdida promedio; y tamaño tras pérdida vs tras ganancia = martingala), segment('conviction') y filter_trades con min_conviction 8 para ver el win-rate en convicción alta (exceso de confianza). Compara lo que probablemente cree contra lo que dicen los datos.`;
      const labels = `LA CREENCIA QUE RETO: la más peligrosa según los datos.\nLA FALACIA: nómbrala (aversión a la pérdida, martingala, exceso de confianza...) con el número que la delata y su muestra.\nEL ESPEJO: qué dice la evidencia frente a lo que probablemente crees.\nUN CAMBIO: una regla concreta para contrarrestarla.`;
      const data = { trades, omissions };
      const r = await runAgent(agentTask(role, labels, data), data, setTrace);
      setCaso(r.text || "(sin respuesta)"); setTrace(r.trace);
    } catch { setErr(true); }
    setLoading(false);
  };
  const sub = `Challenges what you believe about yourself and hunts your fallacies. ${ev.closedN} trades on the table.`;
  if (ev.closedN < 8) return (<div><AgHead icon="😈" title="DEVIL'S ADVOCATE — BELIEFS & FALLACIES" sub={sub} color={C.accent} /><div style={{ ...AG_CARD, marginTop: 16, fontSize: 12.5, color: C.dim, lineHeight: 1.7 }}>Needs at least <b style={{ color: C.text }}>8 closed trades</b> to challenge your beliefs with a base. You have <b style={{ color: C.text }}>{ev.closedN}</b>. To get the most out of it, also log conviction (1-10) and risk on each trade.</div></div>);
  const St = ({ lab, val, color, note }) => (<div style={AG_CARD}><div style={AG_LAB}><span>{lab}</span></div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 24, color: color || C.text }}>{val}</div>{note && <div style={{ fontSize: 10, color: C.dim, marginTop: 3 }}>{note}</div>}</div>);
  return (<div>
    <AgHead icon="😈" title="DEVIL'S ADVOCATE — BELIEFS & FALLACIES" sub={sub} color={C.accent} />
    <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, margin: "16px 0 12px" }}>
      <St lab="AVG WIN vs LOSS" val={ev.rr == null ? "—" : ev.rr + "R"} color={ev.rr != null && ev.rr < 1 ? C.red : C.green} note={ev.avgWin != null ? `+${ev.avgWin} win · -${ev.avgLoss} loss` : "missing pnl data"} />
      <St lab="WR HIGH CONVICTION (8-10)" val={ev.hiWR == null ? "—" : ev.hiWR + "%"} color={ev.hiWR == null ? C.muted : ev.hiWR >= 75 ? C.green : C.red} note={ev.hiN ? `${ev.hiN} trades · expected ~90%` : "log conviction"} />
      <St lab="SIZE AFTER LOSS / WIN" val={ev.sizeAfterLoss == null || ev.sizeAfterWin == null ? "—" : `${ev.sizeAfterLoss} / ${ev.sizeAfterWin}`} color={ev.sizeAfterLoss != null && ev.sizeAfterWin != null && ev.sizeAfterLoss > ev.sizeAfterWin ? C.red : C.text} note={ev.afterLossN ? `${ev.afterLossN} after loss · ${ev.afterWinN} after win` : "missing data"} />
    </div>
    <AgRunBtn loading={loading} onClick={run} idle="😈 LET THE ADVOCATE CHALLENGE YOU" busy="THE ADVOCATE IS PREPARING ITS ARGUMENT…" color={C.accent} />
    <AgTrace trace={trace} loading={loading} />
    {err && <div style={{ marginTop: 12, fontSize: 12, color: C.red }}>Couldn't reach the Advocate. Try again.</div>}
    <AgCaso label="😈 THE ARGUMENT" text={caso} color={C.accent} />
  </div>);
}

function Cazador({ omissions, backtests, trades }) {
  const [loading, setLoading] = useState(false); const [caso, setCaso] = useState(null); const [err, setErr] = useState(false); const [trace, setTrace] = useState([]);
  const ev = useMemo(() => {
    const oms = Array.isArray(omissions) ? omissions : [];
    const n = oms.length;
    const wouldWin = oms.filter(o => o.would_have === "win").length;
    const wouldLoss = oms.filter(o => o.would_have === "loss").length;
    const leftTable = Math.round(oms.filter(o => o.would_have === "win").reduce((a, o) => a + (parseFloat(o.amount) || 0), 0));
    const rmap = {}; oms.forEach(o => { const r = o.reason || "otro"; rmap[r] = (rmap[r] || 0) + 1; });
    const topReason = Object.entries(rmap).sort((a, b) => b[1] - a[1])[0] || null;
    const taken = trades.filter(t => t.result === "win" || t.result === "loss").length;
    const harvest = (taken + n) > 0 ? Math.round(taken / (taken + n) * 100) : null;
    return { n, wouldWin, wouldLoss, leftTable, topReason, harvest, taken };
  }, [omissions, trades]);
  const run = async () => {
    setLoading(true); setCaso(null); setErr(false); setTrace([]);
    try {
      const role = `Eres "El Cazador": analista de la OPORTUNIDAD perdida. Usa la herramienta omissions para ver el libro de omisiones (setups vistos pero no tomados): harvest rate, ganadores dejados ir, dinero en la mesa, razones y muestra. Usa overview para comparar con lo que sí tomó. Muéstrale qué buenos setups deja pasar y cuánto le cuesta la duda.`;
      const labels = `LA CAZA PERDIDA: cuánto y qué tipo de setups deja pasar, con números.\nPOR QUÉ NO ENTRAS: la razón que más se repite.\nEL COSTO DE LA DUDA: si se salta ganadores, dilo con la cifra.\nA LA CAZA: una acción concreta para tomar los buenos que hoy deja ir.`;
      const data = { trades, omissions };
      const r = await runAgent(agentTask(role, labels, data), data, setTrace);
      setCaso(r.text || "(sin respuesta)"); setTrace(r.trace);
    } catch { setErr(true); }
    setLoading(false);
  };
  const sub = `Turns your defensive discipline into offense: which good setups you let slip. ${ev.n} omissions.`;
  if (ev.n < 4) return (<div><AgHead icon="🎯" title="THE HUNTER — MISSED OPPORTUNITY" sub={sub} color={C.accent} /><div style={{ ...AG_CARD, marginTop: 16, fontSize: 12.5, color: C.dim, lineHeight: 1.7 }}>The Hunter feeds on your <b style={{ color: C.text }}>omissions log</b>. You have <b style={{ color: C.text }}>{ev.n}</b>. Log the valid setups you see but don't take (Omissions tab) and it'll tell you how much your hesitation costs.</div></div>);
  const St = ({ lab, val, color, note }) => (<div style={AG_CARD}><div style={AG_LAB}><span>{lab}</span></div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 24, color: color || C.text }}>{val}</div>{note && <div style={{ fontSize: 10, color: C.dim, marginTop: 3 }}>{note}</div>}</div>);
  return (<div>
    <AgHead icon="🎯" title="THE HUNTER — MISSED OPPORTUNITY" sub={sub} color={C.accent} />
    <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, margin: "16px 0 12px" }}>
      <St lab="HARVEST RATE" val={ev.harvest == null ? "—" : ev.harvest + "%"} color={ev.harvest != null && ev.harvest >= 60 ? C.green : C.gold} note={`you took ${ev.taken} of ${ev.taken + ev.n} you saw`} />
      <St lab="WINNERS YOU LET GO" val={ev.wouldWin} color={C.red} note={`vs ${ev.wouldLoss} that would've lost`} />
      <St lab="MONEY ON THE TABLE" val={fmt(ev.leftTable)} color={C.gold} note="omissions that would've won" />
    </div>
    {ev.topReason && <div style={{ fontSize: 11, color: C.dim, marginBottom: 10 }}>Most common reason not to enter: <b style={{ color: C.text }}>{ev.topReason[0]}</b> ({ev.topReason[1]} times)</div>}
    <AgRunBtn loading={loading} onClick={run} idle="🎯 LET THE HUNTER TRACK YOUR OMISSIONS" busy="THE HUNTER IS ON THE TRAIL…" color={C.accent} />
    <AgTrace trace={trace} loading={loading} />
    {err && <div style={{ marginTop: 12, fontSize: 12, color: C.red }}>Couldn't reach the Hunter. Try again.</div>}
    <AgCaso label="🎯 THE TRAIL" text={caso} color={C.accent} />
  </div>);
}

function Agentes({ trades, backtests, omissions }) {
  const [sub, setSub] = useState("fiscal");
  const list = [
    { id: "fiscal", icon: "⚖️", name: "The Prosecutor", tag: "Discipline", c: C.accent },
    { id: "confesor", icon: "🕯️", name: "The Confessor", tag: "Your Language", c: C.accent },
    { id: "detective", icon: "🕵️", name: "The Detective", tag: "Correlations", c: C.accent },
    { id: "abogado", icon: "😈", name: "Devil's Advocate", tag: "Fallacies", c: C.accent },
    { id: "cazador", icon: "🎯", name: "The Hunter", tag: "Opportunity", c: C.accent },
  ];
  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
        {list.map(a => { const on = sub === a.id; return (
          <button key={a.id} onClick={() => setSub(a.id)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 13px", background: on ? a.c : C.panel, color: on ? "#000" : C.text, border: `1px solid ${on ? a.c : C.border}`, borderRadius: 8, cursor: "pointer", fontFamily: "Inter, sans-serif" }}>
            <span style={{ fontSize: 15 }}>{a.icon}</span>
            <span style={{ textAlign: "left", lineHeight: 1.1 }}><span style={{ display: "block", fontSize: 12, fontWeight: 700 }}>{a.name}</span><span style={{ display: "block", fontSize: 8.5, letterSpacing: 1, opacity: 0.7 }}>{a.tag.toUpperCase()}</span></span>
          </button>
        ); })}
      </div>
      {sub === "fiscal" && <Fiscal trades={trades} omissions={omissions} />}
      {sub === "confesor" && <Confesor trades={trades} omissions={omissions} />}
      {sub === "detective" && <Detective trades={trades} omissions={omissions} />}
      {sub === "abogado" && <Abogado trades={trades} omissions={omissions} />}
      {sub === "cazador" && <Cazador omissions={omissions} backtests={backtests} trades={trades} />}
    </div>
  );
}

function Fiscal({ trades, omissions }) {
  const [loading, setLoading] = useState(false);
  const [caso, setCaso] = useState(null);
  const [err, setErr] = useState(false);
  const [trace, setTrace] = useState([]);

  const ev = useMemo(() => {
    const wr = arr => { const w = arr.filter(t => t.result === "win").length; const l = arr.filter(t => t.result === "loss").length; return (w + l) ? Math.round(w / (w + l) * 100) : null; };
    const closed = trades.filter(t => t.result === "win" || t.result === "loss");
    const rec = closed.filter(t => Array.isArray(t.rules) && t.rules.length > 0);

    // A) regla más costosa
    const rules = [];
    for (let r = 1; r <= 8; r++) {
      const broken = rec.filter(t => !t.rules.includes(r));
      const followed = rec.filter(t => t.rules.includes(r));
      const bWR = wr(broken), fWR = wr(followed);
      const penalty = (bWR != null && fWR != null) ? fWR - bWR : null;
      rules.push({ r, text: TRADE_RULES[r], brokenN: broken.length, bWR, fWR, penalty });
    }
    const cand = rules.filter(x => x.brokenN >= 3 && x.penalty != null).sort((a, b) => (b.penalty * b.brokenN) - (a.penalty * a.brokenN));
    const worstRule = cand[0] || null;

    // B) disciplina vs varianza
    const perfect = rec.filter(t => t.rules.length === 8);
    const imperfect = rec.filter(t => t.rules.length < 8);
    const disc = { perfectN: perfect.length, perfectWR: wr(perfect), impN: imperfect.length, impWR: wr(imperfect) };

    // C) cascada de tilt (secuencia real)
    const seq = [...closed].sort((a, b) => ((a.date || "") + (a.time || "")).localeCompare((b.date || "") + (b.time || "")));
    const baseLoss = seq.length ? Math.round(seq.filter(t => t.result === "loss").length / seq.length * 100) : null;
    const post2L = [], after2LRules = [];
    for (let i = 2; i < seq.length; i++) {
      if (seq[i - 1].result === "loss" && seq[i - 2].result === "loss") {
        post2L.push(seq[i]);
        if (Array.isArray(seq[i].rules) && seq[i].rules.length) after2LRules.push(seq[i].rules.length);
      }
    }
    const post2Lloss = post2L.length ? Math.round(post2L.filter(t => t.result === "loss").length / post2L.length * 100) : null;
    const avgRules = rec.length ? +(rec.reduce((a, t) => a + t.rules.length, 0) / rec.length).toFixed(1) : null;
    const avgRulesPost = after2LRules.length ? +(after2LRules.reduce((a, v) => a + v, 0) / after2LRules.length).toFixed(1) : null;
    const tilt = { baseLoss, post2LN: post2L.length, post2Lloss, avgRules, avgRulesPost };

    // D) emoción más cara
    const emoMap = {};
    rec.forEach(t => { const e = t.emotion || "—"; (emoMap[e] = emoMap[e] || []).push(t); });
    const worstEmo = Object.entries(emoMap).map(([e, arr]) => ({ e, n: arr.length, wr: wr(arr) })).filter(x => x.n >= 4 && x.wr != null).sort((a, b) => a.wr - b.wr)[0] || null;

    return { closedN: closed.length, nRec: rec.length, overallWR: wr(closed), worstRule, disc, tilt, worstEmo };
  }, [trades]);

  const run = async () => {
    setLoading(true); setCaso(null); setErr(false); setTrace([]);
    try {
      const role = `Eres "El Fiscal": un fiscal implacable pero justo que enjuicia la DISCIPLINA del trader. Investiga su peor hábito de indisciplina con las herramientas: rule_compliance (qué regla le cuesta más), segment('discipline') (8/8 vs menos), sequences (cascada de tilt tras rachas de pérdidas) y filter_trades para verificar. Construye el caso paso a paso.`;
      const labels = `EL CASO: 2-3 frases con el patrón de indisciplina más fuerte y sus números.\nLA EVIDENCIA: 3 líneas con cifras exactas y su muestra (n).\nVEREDICTO: 1 frase honesta — ¿tus pérdidas son mala suerte o indisciplina?\nSENTENCIA: UNA sola corrección concreta para la próxima semana.`;
      const data = { trades, omissions };
      const r = await runAgent(agentTask(role, labels, data, "Directo, sin adular. Si la evidencia no alcanza para acusar, dilo."), data, setTrace);
      setCaso(r.text || "(sin respuesta)"); setTrace(r.trace);
    } catch { setErr(true); }
    setLoading(false);
  };

  const Pill = ({ n }) => {
    const s = n >= 20 ? { t: "SOLID", c: C.green } : n >= 8 ? { t: "INDICATIVE", c: C.gold } : { t: "LOW SAMPLE", c: C.red };
    return <span style={{ fontSize: 8, letterSpacing: 1, color: s.c, border: `1px solid ${s.c}55`, borderRadius: 20, padding: "2px 7px", whiteSpace: "nowrap" }}>{s.t} · n={n}</span>;
  };
  const Head = (
    <div style={{ background: `${C.accent}0a`, border: `1px solid ${C.accent}33`, borderRadius: 10, padding: "14px 18px", display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ fontSize: 28 }}>⚖️</div>
      <div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, letterSpacing: 2, color: C.accent }}>THE PROSECUTOR — DISCIPLINE ON TRIAL</div><div style={{ fontSize: 11, color: C.dim, marginTop: 2 }}>Builds the case against you using only your numbers — no flattery, no invention. {ev.nRec} trades with rules in evidence.</div></div>
    </div>
  );

  if (ev.nRec < 5) return (
    <div>{Head}
      <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 22, marginTop: 16, fontSize: 12.5, color: C.dim, lineHeight: 1.7 }}>
        The Prosecutor needs at least <b style={{ color: C.text }}>5 closed trades with their 8 rules marked</b> to build an honest case. You have <b style={{ color: C.text }}>{ev.nRec}</b>. Mark rules R1–R8 on your trades and come back. No evidence, no trial — that way it won't accuse you of patterns that are really just chance.
      </div>
    </div>
  );

  const cardS = { background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16 };
  const labS = { fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 };
  const wS = (v) => ({ fontFamily: "Bebas Neue, sans-serif", fontSize: 26, color: v == null ? C.muted : v >= 50 ? C.green : C.red });
  const { worstRule: wRule, disc, tilt, worstEmo } = ev;

  return (
    <div>{Head}
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 16, marginBottom: 12 }}>
        {/* regla más costosa */}
        <div style={cardS}>
          <div style={labS}><span>⚠️ COSTLIEST RULE</span>{wRule && <Pill n={wRule.brokenN} />}</div>
          {!wRule ? <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.6 }}>No rule broken enough to accuse you yet — either you're disciplined, or the sample is thin.</div>
            : <>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 8 }}>{wRule.text}</div>
              <div style={{ display: "flex", gap: 16 }}>
                <div><div style={{ fontSize: 9, color: C.red, letterSpacing: 1, marginBottom: 2 }}>YOU BREAK IT</div><div style={wS(wRule.bWR)}>{wRule.bWR == null ? "—" : wRule.bWR + "%"}</div></div>
                <div><div style={{ fontSize: 9, color: C.green, letterSpacing: 1, marginBottom: 2 }}>YOU FOLLOW IT</div><div style={wS(wRule.fWR)}>{wRule.fWR == null ? "—" : wRule.fWR + "%"}</div></div>
                <div><div style={{ fontSize: 9, color: C.dim, letterSpacing: 1, marginBottom: 2 }}>COSTS YOU</div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 26, color: C.gold }}>{wRule.penalty == null ? "—" : "-" + wRule.penalty + "pts"}</div></div>
              </div>
            </>}
        </div>
        {/* suerte o indisciplina */}
        <div style={cardS}>
          <div style={labS}><span>🎯 LUCK OR INDISCIPLINE?</span><Pill n={disc.perfectN + disc.impN} /></div>
          <div style={{ display: "flex", gap: 16 }}>
            <div><div style={{ fontSize: 9, color: C.green, letterSpacing: 1, marginBottom: 2 }}>8/8 RULES</div><div style={wS(disc.perfectWR)}>{disc.perfectWR == null ? "—" : disc.perfectWR + "%"}</div><div style={{ fontSize: 9, color: C.dim }}>{disc.perfectN} trades</div></div>
            <div><div style={{ fontSize: 9, color: C.red, letterSpacing: 1, marginBottom: 2 }}>UNDER 8/8</div><div style={wS(disc.impWR)}>{disc.impWR == null ? "—" : disc.impWR + "%"}</div><div style={{ fontSize: 9, color: C.dim }}>{disc.impN} trades</div></div>
          </div>
          <div style={{ fontSize: 10, color: C.muted, marginTop: 10, lineHeight: 1.5 }}>If 8/8 wins far more, your losses are indiscipline, not bad luck.</div>
        </div>
        {/* cascada de tilt */}
        <div style={cardS}>
          <div style={labS}><span>🩸 TILT CASCADE</span>{tilt.post2LN > 0 && <Pill n={tilt.post2LN} />}</div>
          {tilt.post2LN === 0 ? <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.6 }}>No streaks of 2 losses in a row to analyze yet. Good sign, or low sample.</div>
            : <>
              <div style={{ display: "flex", gap: 16 }}>
                <div><div style={{ fontSize: 9, color: C.dim, letterSpacing: 1, marginBottom: 2 }}>BASE LOSS %</div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 26, color: C.text }}>{tilt.baseLoss == null ? "—" : tilt.baseLoss + "%"}</div></div>
                <div><div style={{ fontSize: 9, color: C.red, letterSpacing: 1, marginBottom: 2 }}>AFTER 2 LOSSES</div><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 26, color: (tilt.post2Lloss != null && tilt.baseLoss != null && tilt.post2Lloss > tilt.baseLoss) ? C.red : C.text }}>{tilt.post2Lloss == null ? "—" : tilt.post2Lloss + "%"}</div></div>
              </div>
              {tilt.avgRulesPost != null && <div style={{ fontSize: 10, color: C.muted, marginTop: 10, lineHeight: 1.5 }}>Avg discipline: {tilt.avgRules}/8 · after 2 losses: <span style={{ color: tilt.avgRulesPost < tilt.avgRules ? C.red : C.text }}>{tilt.avgRulesPost}/8</span></div>}
            </>}
        </div>
        {/* emoción más cara */}
        <div style={cardS}>
          <div style={labS}><span>🧠 COSTLIEST EMOTION</span>{worstEmo && <Pill n={worstEmo.n} />}</div>
          {!worstEmo ? <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.6 }}>Log the emotion on your trades to find which one costs you most.</div>
            : <><div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 28, color: C.text }}>{worstEmo.e}</div><div style={{ fontSize: 12, color: worstEmo.wr < 50 ? C.red : C.green, marginTop: 2 }}>{worstEmo.wr}% win rate when you trade like this</div></>}
        </div>
      </div>

      <button onClick={run} disabled={loading} style={{ width: "100%", padding: "13px", background: loading ? C.panel2 : C.accent, color: loading ? C.accent : "#000", border: "none", borderRadius: 8, fontSize: 12, fontWeight: 700, letterSpacing: 2, cursor: loading ? "wait" : "pointer", fontFamily: "Inter, sans-serif" }}>
        {loading ? "THE PROSECUTOR IS REVIEWING THE FILE…" : "⚖️ LET THE PROSECUTOR MAKE THE CASE"}
      </button>

      <AgTrace trace={trace} loading={loading} />
      {err && <div style={{ marginTop: 12, fontSize: 12, color: C.red }}>Couldn't reach the Prosecutor. Try again.</div>}
      {caso && (
        <div style={{ marginTop: 14, background: C.panel, border: `1px solid ${C.accent}44`, borderLeft: `3px solid ${C.accent}`, borderRadius: 10, padding: "18px 20px" }}>
          <div style={{ fontSize: 9, color: C.accent, letterSpacing: 3, marginBottom: 12 }}>⚖️ THE PROSECUTOR'S CASE</div>
          <div style={{ fontSize: 13.5, color: C.text, lineHeight: 1.75, whiteSpace: "pre-wrap" }}>{caso}</div>
          <div style={{ fontSize: 10, color: C.muted, marginTop: 14, lineHeight: 1.5 }}>The Prosecutor only argues the numbers above — it makes up no figures. You have the final word.</div>
        </div>
      )}
    </div>
  );
}

function Charts({ trades, accounts, acctName, backtests }) {
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [selectedDay, setSelectedDay] = useState(null);
  const closed = trades.filter(t => t.result !== "pending");
  
  // Monthly P&L
  const monthlyMap = {};
  closed.forEach(t => {
    if (!t.date) return;
    const [y, m] = t.date.split("-");
    const key = `${y}-${m}`;
    if (!monthlyMap[key]) monthlyMap[key] = { pnl: 0, wins: 0, total: 0, year: parseInt(y), month: parseInt(m) - 1 };
    monthlyMap[key].pnl += t.pnl||0; monthlyMap[key].total++;
    if (t.result === "win") monthlyMap[key].wins++;
  });
  const topMonths = Object.entries(monthlyMap).sort((a, b) => b[1].pnl - a[1].pnl).slice(0, 5);

  // Calendar
  const calDayMap = {};
  closed.forEach(t => { if (!t.date) return; if (!calDayMap[t.date]) calDayMap[t.date] = { pnl: 0, trades: [] }; calDayMap[t.date].pnl += t.pnl||0; calDayMap[t.date].trades.push(t); });
  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const calCells = [];
  for (let i = 0; i < firstDay; i++) calCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calCells.push(d);
  const dayTrades = selectedDay ? (calDayMap[selectedDay] || { pnl: 0, trades: [] }) : null;
  const monthKey = `${calYear}-${String(calMonth + 1).padStart(2, "0")}`;
  let monthPnl = 0, monthTradesN = 0;
  Object.entries(calDayMap).forEach(([d, v]) => { if (d.startsWith(monthKey)) { monthPnl += v.pnl; monthTradesN += v.trades.length; } });

  // P&L cumulative over time
  const sortedTrades = [...closed].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  let running = 0;
  const pnlData = sortedTrades.map(t => { running += t.pnl || 0; return { date: t.date, pnl: running, trade: t.pair }; });

  // Win/Loss/Breakeven breakdown
  const wins = trades.filter(t => t.result === "win").length;
  const losses = trades.filter(t => t.result === "loss").length;
  const bes = trades.filter(t => t.result === "breakeven").length;
  const total = wins + losses + bes;

  // By pair
  const pairMap = {};
  closed.forEach(t => { if (!t.pair) return; if (!pairMap[t.pair]) pairMap[t.pair] = { pnl: 0, count: 0 }; pairMap[t.pair].pnl += t.pnl || 0; pairMap[t.pair].count++; });
  const topPairs = Object.entries(pairMap).sort((a, b) => Math.abs(b[1].pnl) - Math.abs(a[1].pnl)).slice(0, 6);

  // By session
  const sessionMap = {};
  closed.forEach(t => { if (!t.session) return; if (!sessionMap[t.session]) sessionMap[t.session] = { pnl: 0, wins: 0, total: 0 }; sessionMap[t.session].pnl += t.pnl || 0; sessionMap[t.session].total++; if (t.result === "win") sessionMap[t.session].wins++; });

  // By day
  const dayMap = {};
  closed.forEach(t => { if (!t.day) return; if (!dayMap[t.day]) dayMap[t.day] = { pnl: 0, wins: 0, total: 0 }; dayMap[t.day].pnl += t.pnl || 0; dayMap[t.day].total++; if (t.result === "win") dayMap[t.day].wins++; });

  // By account
  const acctMap = {};
  trades.forEach(t => { if (!t.accountId) return; if (!acctMap[t.accountId]) acctMap[t.accountId] = { pnl: 0, count: 0 }; acctMap[t.accountId].pnl += t.pnl || 0; acctMap[t.accountId].count++; });

  const Bar = ({ label, value, max, color, sub }) => {
    const w = max ? Math.abs(value / max) * 100 : 0;
    return (
      <div style={{ marginBottom: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
          <span style={{ color: C.text }}>{label}</span>
          <span style={{ color: value >= 0 ? C.green : C.red, fontWeight: 700 }}>{fmt(value)}{sub && <span style={{ color: C.dim, fontWeight: 400 }}> · {sub}</span>}</span>
        </div>
        <div style={{ background: C.border, borderRadius: 3, height: 6, overflow: "hidden" }}>
          <div style={{ width: `${Math.min(w, 100)}%`, height: "100%", background: value >= 0 ? C.green : C.red, borderRadius: 3 }} />
        </div>
      </div>
    );
  };

  if (!closed.length) return <Empty text="Log some trades to see your charts!" />;

  // Simple SVG line chart for cumulative P&L
  const chartW = 600, chartH = 160;
  const maxPnl = Math.max(...pnlData.map(d => d.pnl), 0);
  const minPnl = Math.min(...pnlData.map(d => d.pnl), 0);
  const range = maxPnl - minPnl || 1;
  const points = pnlData.map((d, i) => {
    const x = pnlData.length === 1 ? chartW / 2 : (i / (pnlData.length - 1)) * chartW;
    const y = chartH - ((d.pnl - minPnl) / range) * chartH;
    return `${x},${y}`;
  }).join(" ");
  const lastPnl = pnlData[pnlData.length - 1]?.pnl || 0;

  // --- RULE COMPLIANCE ANALYTICS (uses the X/8 saved per trade) ---
  const recorded = trades.filter(t => (t.rules || []).length > 0);
  const bucketOf = (n) => n === 8 ? "perfect" : n >= 6 ? "near" : "low";
  const buckets = { perfect: { w: 0, l: 0, label: "8 / 8", color: C.green }, near: { w: 0, l: 0, label: "6-7 / 8", color: C.gold }, low: { w: 0, l: 0, label: "5 / 8 or less", color: C.red } };
  recorded.forEach(t => { const b = buckets[bucketOf(t.rules.length)]; if (t.result === "win") b.w++; else if (t.result === "loss") b.l++; });
  const wr = (w, l) => (w + l) === 0 ? null : Math.round(w / (w + l) * 100);
  const brokenCount = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 };
  recorded.forEach(t => { for (let r = 1; r <= 8; r++) { if (!t.rules.includes(r)) brokenCount[r]++; } });
  const brokenSorted = Object.entries(brokenCount).map(([r, c]) => ({ r: Number(r), c })).sort((a, b) => b.c - a.c);
  const maxBroken = Math.max(...brokenSorted.map(x => x.c), 1);

  // --- CALIBRATION (does conviction 1-10 match reality) ---
  const calSrc = [...trades, ...(backtests || [])].filter(x => x.conviction != null && x.conviction !== "" && (x.result === "win" || x.result === "loss"));
  const calBuckets = [
    { key: "8-10", lo: 8, hi: 10, exp: 90 },
    { key: "6-7", lo: 6, hi: 7, exp: 70 },
    { key: "4-5", lo: 4, hi: 5, exp: 50 },
    { key: "1-3", lo: 1, hi: 3, exp: 25 },
  ].map(b => {
    const items = calSrc.filter(x => { const c = Number(x.conviction); return c >= b.lo && c <= b.hi; });
    const w = items.filter(x => x.result === "win").length;
    const n = items.length;
    const pct = n ? Math.round(w / n * 100) : null;
    let verdict = null, vcolor = C.dim;
    if (pct != null) {
      const diff = pct - b.exp;
      if (diff >= 13) { verdict = "Underconfident — your gut beats your number"; vcolor = C.green; }
      else if (diff <= -13) { verdict = "Overconfident — trust it less"; vcolor = C.red; }
      else { verdict = "Calibrated"; vcolor = C.gold; }
    }
    return { ...b, w, n, pct, verdict, vcolor };
  });
  const calTotal = calSrc.length;

  return (
    <div>
      {/* CALIBRATION */}
      <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18, marginBottom: 16 }}>
        <ShareBtn title="calibration" />
        <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 6 }}>🎯 CALIBRATION — does your conviction tell the truth?</div>
        <div style={{ fontSize: 11, color: C.dim, lineHeight: 1.5, marginBottom: 14 }}>When you feel 90% sure, do you win ~90%? Uses the conviction (1-10) on your real trades + backtests.</div>
        {calTotal === 0
          ? <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.6 }}>Log trades and backtests with a CONVICTION (1-10) at entry and mark their result. Once you have a few, this shows whether your confidence matches reality.</div>
          : <div>
              {calBuckets.map(b => (
                <div key={b.key} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ width: 54, fontFamily: "Bebas Neue, sans-serif", fontSize: 18, color: C.text }}>{b.key}</div>
                  <div style={{ width: 74, fontFamily: "Bebas Neue, sans-serif", fontSize: 20, color: b.pct == null ? C.muted : b.vcolor }}>{b.pct == null ? "—" : b.pct + "%"}</div>
                  <div style={{ width: 58, fontSize: 11, color: C.muted }}>{b.n ? `${b.w}/${b.n}` : "no data"}</div>
                  <div style={{ flex: 1, fontSize: 11, color: b.vcolor }}>{b.verdict || ""}</div>
                </div>
              ))}
              <div style={{ fontSize: 10, color: C.muted, marginTop: 10 }}>{calTotal} cases with conviction · "expected" ≈ conviction × 10</div>
            </div>}
      </div>

      {/* WIN RATE BY RULE COMPLIANCE */}
      <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18, marginBottom: 16 }}>
        <ShareBtn title="win_rate_by_rules" />
        <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 14 }}>🎯 WIN RATE BY RULE COMPLIANCE</div>
        {recorded.length === 0
          ? <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.6 }}>Mark the 8 rules on your trades to unlock this. It answers the key question: are your losses variance, or indiscipline?</div>
          : <>
            <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
              {["perfect", "near", "low"].map(k => { const b = buckets[k]; const rate = wr(b.w, b.l); return (
                <div key={k} style={{ background: C.bg, border: `1px solid ${b.color}33`, borderRadius: 8, padding: "14px 12px", textAlign: "center" }}>
                  <div style={{ fontSize: 9, color: b.color, letterSpacing: 2, marginBottom: 8 }}>{b.label}</div>
                  <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 32, color: b.color }}>{rate === null ? "—" : rate + "%"}</div>
                  <div style={{ fontSize: 10, color: C.dim, marginTop: 4 }}>{b.w}W / {b.l}L</div>
                </div> ); })}
            </div>
            <div style={{ fontSize: 10, color: C.muted, marginTop: 12, lineHeight: 1.6 }}>Based on {recorded.length} trades with rules recorded. If 8/8 wins far more than the rest, your losses are mostly indiscipline — not bad luck.</div>
          </>}
      </div>

      {/* MOST BROKEN RULES */}
      <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18, marginBottom: 16 }}>
        <ShareBtn title="most_broken_rules" />
        <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 14 }}>⚠️ MOST BROKEN RULES (real trades)</div>
        {recorded.length === 0
          ? <div style={{ fontSize: 12, color: C.dim }}>No rule data yet — mark the rules on your trades.</div>
          : brokenSorted.every(x => x.c === 0)
            ? <div style={{ fontSize: 12, color: C.green }}>Clean record — no rules broken in your recorded trades. ▲</div>
            : brokenSorted.map(({ r, c }) => (
              <div key={r} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 4 }}>
                  <span style={{ color: C.text }}>{TRADE_RULES[r]}</span>
                  <span style={{ color: c > 0 ? C.red : C.dim, fontWeight: 700 }}>{c} {c === 1 ? "time" : "times"}</span>
                </div>
                <div style={{ background: C.border, borderRadius: 3, height: 6, overflow: "hidden" }}>
                  <div style={{ width: `${c / maxBroken * 100}%`, height: "100%", background: C.red, borderRadius: 3 }} />
                </div>
              </div>
            ))}
      </div>

      {/* Cumulative P&L Chart */}
      <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18, marginBottom: 16 }}>
        <ShareBtn title="cumulative_pnl" />
        <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 14 }}>📈 CUMULATIVE P&L</div>
        <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 28, color: lastPnl >= 0 ? C.green : C.red, marginBottom: 12 }}>{fmt(lastPnl)}</div>
        <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: "100%", height: 120 }}>
          <defs>
            <linearGradient id="pnlGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lastPnl >= 0 ? C.green : C.red} stopOpacity="0.3"/>
              <stop offset="100%" stopColor={lastPnl >= 0 ? C.green : C.red} stopOpacity="0"/>
            </linearGradient>
          </defs>
          {minPnl < 0 && maxPnl > 0 && (
            <line x1="0" y1={chartH - ((0 - minPnl) / range) * chartH} x2={chartW} y2={chartH - ((0 - minPnl) / range) * chartH} stroke={C.border} strokeWidth="1" strokeDasharray="4,4"/>
          )}
          {pnlData.length > 1 && (
            <polyline points={points} fill="none" stroke={lastPnl >= 0 ? C.green : C.red} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
          )}
        </svg>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.dim, marginTop: 4 }}>
          <span>{pnlData[0]?.date || ""}</span>
          <span>{pnlData[pnlData.length-1]?.date || ""}</span>
        </div>
      </div>

      {/* Calendar */}
      <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18, marginBottom: 16 }}>
        <ShareBtn title="calendar" />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3 }}>📅 CALENDAR</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 19, letterSpacing: 1, color: monthTradesN === 0 ? C.muted : (monthPnl >= 0 ? C.green : C.red) }}>{fmt(monthPnl)} <span style={{ fontSize: 10, color: C.dim, fontFamily: "Inter, sans-serif", letterSpacing: 0 }}>· {monthTradesN} {monthTradesN === 1 ? "trade" : "trades"}</span></div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginRight: 30 }}>
            <button onClick={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(y => y-1); } else setCalMonth(m => m-1); setSelectedDay(null); }} style={{ background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "4px 10px", borderRadius: 4, cursor: "pointer" }}>‹</button>
            <span style={{ fontSize: 12, fontWeight: 700 }}>{MONTHS[calMonth]} {calYear}</span>
            <button onClick={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(y => y+1); } else setCalMonth(m => m+1); setSelectedDay(null); }} style={{ background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "4px 10px", borderRadius: 4, cursor: "pointer" }}>›</button>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4, marginBottom: 4 }}>
          {["Su","Mo","Tu","We","Th","Fr","Sa"].map(d => <div key={d} style={{ textAlign: "center", fontSize: 9, color: C.muted, padding: "4px 0" }}>{d}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
          {calCells.map((d, i) => {
            if (!d) return <div key={i} />;
            const dateStr = `${calYear}-${String(calMonth+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
            const data = calDayMap[dateStr];
            const isSelected = selectedDay === dateStr;
            const bg = data ? (data.pnl > 0 ? `${C.green}20` : data.pnl < 0 ? `${C.red}20` : `${C.muted}20`) : C.bg;
            const border = isSelected ? C.accent : data ? (data.pnl > 0 ? C.green : C.red) : C.border;
            return (
              <div key={i} onClick={() => setSelectedDay(isSelected ? null : dateStr)} style={{ background: bg, border: `1px solid ${border}44`, borderRadius: 6, padding: "6px 4px", textAlign: "center", cursor: data ? "pointer" : "default", minHeight: 44 }}>
                <div style={{ fontSize: 10, color: C.dim, marginBottom: 2 }}>{d}</div>
                {data && <div style={{ fontSize: 9, fontWeight: 700, color: data.pnl >= 0 ? C.green : C.red }}>{fmt(data.pnl)}</div>}
                {data && <div style={{ fontSize: 8, color: C.muted }}>{data.trades.length}t</div>}
              </div>
            );
          })}
        </div>
        {selectedDay && dayTrades && dayTrades.trades.length > 0 && (
          <div style={{ marginTop: 14, borderTop: `1px solid ${C.border}`, paddingTop: 14 }}>
            <div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 10 }}>TRADES ON {selectedDay}</div>
            {dayTrades.trades.map(t => (
              <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: C.bg, borderRadius: 6, padding: "8px 12px", marginBottom: 6 }}>
                <div><span style={{ fontWeight: 700, fontSize: 13 }}>{t.pair}</span><span style={{ fontSize: 10, color: C.dim, marginLeft: 8 }}>{t.time} · {t.session}</span></div>
                <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 16, color: (t.pnl||0) >= 0 ? C.green : C.red }}>{fmt(t.pnl)}</div>
              </div>
            ))}
            <div style={{ fontSize: 12, color: dayTrades.pnl >= 0 ? C.green : C.red, fontWeight: 700, marginTop: 8, textAlign: "right" }}>Day total: {fmt(dayTrades.pnl)}</div>
          </div>
        )}
      </div>

      {/* Best Months */}
      {topMonths.length > 0 && (
        <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18, marginBottom: 16 }}>
          <ShareBtn title="best_months" />
          <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 14 }}>🏆 BEST MONTHS HISTORICALLY</div>
          {topMonths.map(([key, d]) => (
            <div key={key} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
              <div style={{ width: 60, fontSize: 11, color: C.dim }}>{MONTHS[d.month]} {d.year}</div>
              <div style={{ flex: 1, background: C.border, borderRadius: 3, height: 8, overflow: "hidden" }}>
                <div style={{ width: `${Math.max(Math.abs(d.pnl) / Math.max(...topMonths.map(x => Math.abs(x[1].pnl))) * 100, 2)}%`, height: "100%", background: d.pnl >= 0 ? C.green : C.red, borderRadius: 3 }} />
              </div>
              <div style={{ width: 80, textAlign: "right", fontFamily: "Bebas Neue, sans-serif", fontSize: 16, color: d.pnl >= 0 ? C.green : C.red }}>{fmt(d.pnl)}</div>
              <div style={{ width: 60, textAlign: "right", fontSize: 10, color: C.dim }}>{d.wins}/{d.total} W</div>
            </div>
          ))}
        </div>
      )}

      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        {/* Win/Loss/BE Donut */}
        <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18 }}>
          <ShareBtn title="results_breakdown" />
          <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 14 }}>🎯 RESULTS BREAKDOWN</div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 14 }}>
            {[[wins, C.green, "WIN"], [losses, C.red, "LOSS"], [bes, C.muted, "BE"]].map(([n, c, l]) => (
              <div key={l} style={{ flex: 1, textAlign: "center", background: C.bg, borderRadius: 8, padding: "12px 6px", border: `1px solid ${c}33` }}>
                <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 26, color: c }}>{n}</div>
                <div style={{ fontSize: 9, color: c, letterSpacing: 2 }}>{l}</div>
                <div style={{ fontSize: 10, color: C.dim }}>{total ? Math.round(n/total*100) : 0}%</div>
              </div>
            ))}
          </div>
          {/* Bar */}
          <div style={{ height: 8, borderRadius: 4, overflow: "hidden", display: "flex" }}>
            {total > 0 && <>
              <div style={{ width: `${wins/total*100}%`, background: C.green }} />
              <div style={{ width: `${losses/total*100}%`, background: C.red }} />
              <div style={{ width: `${bes/total*100}%`, background: "#5a5a5a" }} />
            </>}
          </div>
        </div>

        {/* By Account */}
        <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18 }}>
          <ShareBtn title="by_account" />
          <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 14 }}>💼 BY ACCOUNT</div>
          {Object.entries(acctMap).map(([id, d]) => (
            <Bar key={id} label={acctName(id)} value={d.pnl} max={Math.max(...Object.values(acctMap).map(x => Math.abs(x.pnl)))} sub={`${d.count} trades`} />
          ))}
        </div>
      </div>

      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        {/* By Pair */}
        <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18 }}>
          <ShareBtn title="pnl_by_pair" />
          <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 14 }}>💱 P&L BY PAIR</div>
          {topPairs.map(([pair, d]) => (
            <Bar key={pair} label={pair} value={d.pnl} max={Math.max(...topPairs.map(x => Math.abs(x[1].pnl)))} sub={`${d.count} trades`} />
          ))}
        </div>

        {/* By Session */}
        <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18 }}>
          <ShareBtn title="pnl_by_session" />
          <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 14 }}>🕐 P&L BY SESSION</div>
          {Object.entries(sessionMap).sort((a,b) => b[1].pnl - a[1].pnl).map(([session, d]) => (
            <Bar key={session} label={session} value={d.pnl} max={Math.max(...Object.values(sessionMap).map(x => Math.abs(x.pnl)))} sub={`${d.wins}/${d.total} wins`} />
          ))}
        </div>
      </div>

      {/* By Day */}
      <div data-shareable style={{ position: "relative", background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: 18 }}>
        <ShareBtn title="pnl_by_day" />
        <div style={{ fontSize: 9, color: C.muted, letterSpacing: 3, marginBottom: 14 }}>📅 P&L BY DAY OF WEEK</div>
        <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10 }}>
          {["Monday","Tuesday","Wednesday","Thursday","Friday"].map(day => {
            const d = dayMap[day] || { pnl: 0, wins: 0, total: 0 };
            return (
              <div key={day} style={{ background: C.bg, borderRadius: 8, padding: "12px 10px", textAlign: "center", border: `1px solid ${d.pnl > 0 ? C.green + "33" : d.pnl < 0 ? C.red + "33" : C.border}` }}>
                <div style={{ fontSize: 9, color: C.dim, letterSpacing: 1, marginBottom: 6 }}>{day.slice(0,3).toUpperCase()}</div>
                <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 16, color: d.pnl >= 0 ? C.green : C.red }}>{fmt(d.pnl)}</div>
                <div style={{ fontSize: 10, color: C.dim, marginTop: 3 }}>{d.total} trades</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function BacktestLog({ backtests, trades, patterns, patName, pairs, onView }) {
  const [q, setQ] = useState("");
  const [asking, setAsking] = useState(false);
  const [ans, setAns] = useState(null);
  const askBT = async () => {
    const qq = q.trim(); if (!qq || !backtests.length) return;
    setAsking(true); setAns(null);
    try {
      const data = JSON.stringify(backtests.slice(-40).map(b => ({ date: b.date, pair: b.pair, type: b.type, pattern: patName(b.patternId), tf: b.timeframe, session: b.session, result: b.result, pnl: b.pnl, rules: b.rules, why: (b.reason||"").slice(0,160), notes: (b.notes||"").slice(0,160) })));
      const prompt = "You are an expert forex trading coach. Answer the trader's question about THEIR OWN backtests (setups they studied but did not trade live), directly and specifically, REPLYING IN THE SAME LANGUAGE THE TRADER USED IN THEIR QUESTION, plain text only, no markdown, no preamble. Base your answer ONLY on the backtest data provided; if insufficient, say so. Under 6 sentences unless truly needed. BACKTESTS: " + data + " QUESTION: " + qq;
      const res = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: 700, messages: [{ role: "user", content: prompt }] }) });
      if (!res.ok) throw new Error("s" + res.status);
      const d = await res.json();
      setAns((d.content || []).map(x => x.text || "").join("").trim() || "(no answer)");
    } catch { setAns("__ERROR__"); }
    setAsking(false);
  };
  if (!backtests.length) return (
    <div>
      <Empty text="No backtests yet. Add trades you analyzed but didn't take!" />
      <div style={{ textAlign: "center", marginTop: 12, fontSize: 11, color: C.dim, lineHeight: 1.8, maxWidth: 400, margin: "12px auto 0" }}>
        Record setups you identified but didn't trade. The AI will compare them with your real trades to find patterns.
      </div>
    </div>
  );

  const wins = backtests.filter(b => b.result === "win").length;
  const losses = backtests.filter(b => b.result === "loss").length;
  const totalPnl = backtests.reduce((a, b) => a + (b.pnl || 0), 0);
  const realPnl = trades.reduce((a, t) => a + (t.pnl || 0), 0);

  return (
    <div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 20 }}>
        {[
          { label: "BACKTEST P&L", val: fmt(totalPnl), color: totalPnl >= 0 ? C.green : C.red },
          { label: "REAL P&L", val: fmt(realPnl), color: realPnl >= 0 ? C.green : C.red },
          { label: "BT WIN RATE", val: backtests.length ? Math.round(wins/backtests.length*100)+"%" : "—" },
          { label: "MISSED TRADES", val: backtests.length },
        ].map(s => (
          <div key={s.label} style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "13px 14px" }}>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 8 }}>{s.label}</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 20, color: s.color || C.text }}>{s.val}</div>
          </div>
        ))}
      </div>
      <div style={{ background: C.panel, border: `1px solid ${C.accent}44`, borderRadius: 10, padding: "14px 16px", marginBottom: 18 }}>
        <div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 8 }}>💬 ASK ABOUT YOUR BACKTESTS</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === "Enter") askBT(); }} placeholder='e.g. "which pattern misses most?" or "what setups should I have taken?"' style={{ flex: 1, minWidth: 220, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, padding: "10px 12px", color: C.text, fontFamily: "Inter, sans-serif", fontSize: 13 }} />
          <MicButton onText={t => setQ(v => (v ? v + " " : "") + t)} />
          <Btn onClick={askBT} disabled={asking || !q.trim()}>{asking ? "Thinking..." : "Ask"}</Btn>
        </div>
        {asking && <div style={{ textAlign: "center", padding: "16px 0" }}><div style={{ width: 26, height: 26, border: `3px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin .9s linear infinite", margin: "0 auto" }} /></div>}
        {ans && !asking && <div style={{ marginTop: 12, background: ans === "__ERROR__" ? "transparent" : `${C.accent}0a`, border: `1px solid ${ans === "__ERROR__" ? C.red : C.accent}44`, borderRadius: 8, padding: "13px 15px" }}><div style={{ fontSize: 13, color: ans === "__ERROR__" ? C.red : C.text, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{ans === "__ERROR__" ? "Could not get an answer. Try again." : ans}</div></div>}
      </div>
      <div>{[...backtests].reverse().map(b => {
        const meta = { win: { c: C.green, i: "▲" }, loss: { c: C.red, i: "▼" }, breakeven: { c: C.muted, i: "─" } };
        const r = meta[b.result] || meta.win;
        return (
          <div key={b.id} onClick={() => onView(b.id)} style={{ display: "flex", alignItems: "center", gap: 10, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: "11px 14px", marginBottom: 6, cursor: "pointer", opacity: 0.85 }}>
            <div style={{ fontSize: 18, color: r.c, width: 20, textAlign: "center", flexShrink: 0 }}>{r.i}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                {b.pair}
                <span style={{ fontSize: 9, padding: "1px 6px", borderRadius: 3, background: `${C.gold}22`, color: C.gold, border: `1px solid ${C.gold}44` }}>BACKTEST</span>
                {b.patternId && <Tag>{patName(b.patternId)}</Tag>}
              </div>
              <div style={{ fontSize: 10, color: C.dim, marginTop: 3 }}>{[b.date, b.session, b.timeframe].filter(Boolean).join(" · ")}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 16, color: (b.pnl || 0) >= 0 ? C.green : C.red }}>{fmt(b.pnl)}</div>
            </div>
          </div>
        );
      })}</div>
    </div>
  );
}

function BacktestModal({ backtest, patterns, pairs, onClose, onSave, onDelete }) {
  const b = backtest || {};
  const [date, setDate] = useState(b.date || new Date().toISOString().slice(0, 10));
  const [pair, setPair] = useState(b.pair || "");
  const [type, setType] = useState(b.type || "buy");
  const [patternId, setPatternId] = useState(b.patternId || "");
  const [timeframe, setTimeframe] = useState(b.timeframe || "");
  const [session, setSession] = useState(b.session || "");
  const [result, setResult] = useState(b.result || "win");
  const [pnl, setPnl] = useState(b.pnl ?? "");
  const [notes, setNotes] = useState(b.notes || "");
  const [reason, setReason] = useState(b.reason || "");
  const [tvLink, setTvLink] = useState(b.tvLink || "");
  const [conviction, setConviction] = useState(b.conviction || "");
  const [rules, setRules] = useState(b.rules || []);
  const toggleRule = (r) => setRules(p => p.includes(r) ? p.filter(x => x !== r) : [...p, r].sort((a, b) => a - b));
  const save = () => { if (!pair) return; onSave({ id: b.id || uid(), date, pair, type, patternId, timeframe, session, result, pnl: parseFloat(pnl)||0, notes, reason, tvLink, conviction: conviction === "" ? null : Number(conviction), rules }); };
  return (
    <Modal title={b.id ? "EDIT BACKTEST" : "NEW BACKTEST TRADE"} onClose={onClose}>
      <div style={{ background: `${C.gold}0a`, border: `1px solid ${C.gold}33`, borderRadius: 6, padding: "10px 14px", marginBottom: 14, fontSize: 11, color: C.gold }}>
        📊 Record a setup you saw but didn't trade, or a trade you're analyzing in historical data.
      </div>
      <Inp label="DATE" value={date} onChange={setDate} type="date" />
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div style={{ marginBottom: 13 }}>
          <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>PAIR</div>
          <select value={pair} onChange={e => setPair(e.target.value)} style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif" }}>
            <option value="">Select pair...</option>
            {pairs.length > 0 ? pairs.map(p => <option key={p.id} value={p.symbol}>{p.symbol}</option>) : PAIRS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <Sel label="TYPE" value={type} onChange={setType} options={[{ value: "buy", label: "BUY (Long)" }, { value: "sell", label: "SELL (Short)" }]} placeholder="" />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Sel label="PATTERN" value={patternId} onChange={setPatternId} options={patterns.map(p => ({ value: p.id, label: p.name }))} placeholder="— No pattern —" />
        <Sel label="TIMEFRAME" value={timeframe} onChange={setTimeframe} options={TIMEFRAMES} />
      </div>
      <div className="rgrid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <Sel label="SESSION" value={session} onChange={setSession} options={SESSIONS} />
        <Sel label="HYPOTHETICAL RESULT" value={result} onChange={setResult} options={["win","loss","breakeven"]} placeholder="" />
        <Inp label="HYPOTHETICAL P&L" value={pnl} onChange={setPnl} type="number" placeholder="±0.00" />
      </div>
      <Inp label="CONVICTION (1-10) — how sure BEFORE seeing the result" value={conviction} onChange={setConviction} type="number" placeholder="1-10" />
      <div style={{ background: `${C.gold}0a`, border: `1px solid ${C.gold}33`, borderRadius: 8, padding: "14px", marginBottom: 13 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ fontSize: 9, color: C.gold, letterSpacing: 3 }}>✓ THE 8 RULES — mark the ones the setup met</div>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 18, color: rules.length === 8 ? C.green : rules.length >= 6 ? C.gold : C.red }}>{rules.length}/8</div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {[1,2,3,4,5,6,7,8].map(r => (
            <button key={r} onClick={() => toggleRule(r)} title={TRADE_RULES[r]}
              style={{ padding: "6px 12px", borderRadius: 4, cursor: "pointer", fontSize: 11, fontWeight: 700, fontFamily: "Inter, sans-serif",
                       border: `1px solid ${rules.includes(r) ? C.gold : C.border}`,
                       background: rules.includes(r) ? `${C.gold}22` : C.bg,
                       color: rules.includes(r) ? C.gold : C.dim }}>
              R{r}
            </button>
          ))}
        </div>
      </div>
      <div style={{ marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.gold, letterSpacing: 2, marginBottom: 5 }}>WHY DIDN'T YOU TAKE IT? (or what did you learn?)</div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><MicButton onText={t => setReason(v => (v ? v + " " : "") + t)} /></div>
        <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Was too late to enter? Didn't trust the setup? Missed the entry? What would you do differently?" rows={3} style={{ width: "100%", background: C.bg, border: `1px solid ${C.gold}44`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif", resize: "vertical" }} />
      </div>
      <div style={{ marginBottom: 13 }}>
        <div style={{ fontSize: 9, color: C.dim, letterSpacing: 2, marginBottom: 5 }}>ANALYSIS NOTES</div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><MicButton onText={t => setNotes(v => (v ? v + " " : "") + t)} /></div>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="What did you observe? What worked in theory?" rows={3} style={{ width: "100%", background: C.bg, border: `1px solid ${C.border}`, color: C.text, padding: "9px 12px", borderRadius: 6, fontSize: 12, fontFamily: "Inter, sans-serif", resize: "vertical" }} />
      </div>
      <Inp label="TRADINGVIEW LINK (optional)" value={tvLink} onChange={setTvLink} placeholder="https://..." />
      <div style={{ display: "flex", gap: 10 }}><Btn onClick={save} full>Save Backtest</Btn>{b.id && <Btn danger onClick={() => { if (confirm("Delete?")) onDelete(b.id); }}>Delete</Btn>}</div>
    </Modal>
  );
}

function BacktestViewModal({ backtest, patName, trades, patterns, onClose, onEdit }) {
  if (!backtest) return null;
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const meta = { win: { c: C.green, i: "▲" }, loss: { c: C.red, i: "▼" }, breakeven: { c: C.muted, i: "─" } };
  const r = meta[backtest.result] || meta.win;

  const getAI = async () => {
    setAiLoading(true); setAiAnalysis(null);
    const realTrades = trades.slice(-20).map(t => ({ pair: t.pair, result: t.result, pnl: t.pnl, pattern: patName(t.patternId), emotion: t.emotion, session: t.session }));
    const patRules = patterns.map(p => ({ name: p.name, rules: p.rules }));
    const prompt = `You are a forex trading coach analyzing a backtest/missed trade vs real trading history. Respond ONLY with valid JSON:
BACKTEST: ${JSON.stringify({ pair: backtest.pair, type: backtest.type, pattern: patName(backtest.patternId), result: backtest.result, pnl: backtest.pnl, session: backtest.session, reason: backtest.reason || "not specified", notes: backtest.notes || "none" })}
PATTERN RULES: ${JSON.stringify(patRules)}
REAL TRADES HISTORY: ${JSON.stringify(realTrades)}
JSON: {"setupQuality":"rate the setup quality 1-10 and explain","comparedToReal":"how does this compare to their real traded setups?","missedOpportunity":"was this a good setup they should have taken?","patternConsistency":"is this consistent with their winning patterns?","keyLesson":"the most important lesson from this analysis","recommendation":"should they focus on taking more setups like this?"}`;
    try {
      const res = await fetch("/.netlify/functions/claude", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-5-5", thinking: { type: "between_tools" }, max_tokens: 600, messages: [{ role: "user", content: prompt }] }) });
      const data = await res.json();
      const text = (data.content || []).map(b => b.text || "").join("");
      setAiAnalysis(JSON.parse(text.replace(/```json|```/g, "").trim()));
    } catch { setAiAnalysis({ error: true }); }
    setAiLoading(false);
  };

  return (
    <Modal title={`[BT] ${backtest.pair} · ${(backtest.type || "").toUpperCase()}`} onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
        <div style={{ fontSize: 32, color: r.c }}>{r.i}</div>
        <div>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 22, letterSpacing: 2 }}>{backtest.pair}</div>
          <div style={{ fontSize: 11, color: C.dim }}>{[backtest.date, backtest.session, backtest.timeframe].filter(Boolean).join(" · ")}</div>
        </div>
        <div style={{ marginLeft: "auto", textAlign: "right" }}>
          <span style={{ fontSize: 10, padding: "3px 10px", background: `${C.gold}22`, color: C.gold, border: `1px solid ${C.gold}44`, borderRadius: 4 }}>BACKTEST</span>
          <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 22, color: (backtest.pnl || 0) >= 0 ? C.green : C.red, marginTop: 4 }}>{fmt(backtest.pnl)}</div>
        </div>
      </div>
      {(backtest.rules || []).length > 0 && (
        <div style={{ background: `${C.gold}0a`, border: `1px solid ${C.gold}33`, borderRadius: 8, padding: "12px 14px", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div style={{ fontSize: 9, color: C.gold, letterSpacing: 2 }}>✓ RULES MET</div>
            <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 16, color: backtest.rules.length === 8 ? C.green : backtest.rules.length >= 6 ? C.gold : C.red }}>{backtest.rules.length}/8</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
            {[1,2,3,4,5,6,7,8].map(r => (
              <span key={r} style={{ fontSize: 10, padding: "2px 8px", borderRadius: 3, fontWeight: 700, border: `1px solid ${backtest.rules.includes(r) ? C.gold : C.border}`, background: backtest.rules.includes(r) ? `${C.gold}22` : "transparent", color: backtest.rules.includes(r) ? C.gold : C.muted }}>R{r}</span>
            ))}
          </div>
        </div>
      )}
      {backtest.reason && <div style={{ background: `${C.gold}08`, border: `1px solid ${C.gold}22`, borderRadius: 8, padding: "12px 14px", marginBottom: 10 }}><div style={{ fontSize: 9, color: C.gold, letterSpacing: 2, marginBottom: 5 }}>WHY NOT TAKEN / LESSON</div><div style={{ fontSize: 12, lineHeight: 1.7 }}>{backtest.reason}</div></div>}
      {backtest.notes && <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 14 }}><div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 5 }}>ANALYSIS NOTES</div><div style={{ fontSize: 12, lineHeight: 1.7 }}>{backtest.notes}</div></div>}
      {backtest.tvLink && <a href={backtest.tvLink} target="_blank" rel="noreferrer" style={{ display: "inline-block", fontSize: 11, padding: "7px 12px", background: "#071520", border: `1px solid ${C.accent}33`, color: C.accent, borderRadius: 4, textDecoration: "none", marginBottom: 14 }}>↗ Open in TradingView</a>}
      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{ fontSize: 9, color: C.accent, letterSpacing: 3 }}>⊕ AI COMPARISON ANALYSIS</div>
          <Btn onClick={getAI} disabled={aiLoading} small ghost color={C.accent}>{aiLoading ? "Analyzing..." : aiAnalysis ? "Refresh" : "Analyze vs Real Trades"}</Btn>
        </div>
        {aiLoading && <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 14, background: C.bg, borderRadius: 8 }}><div style={{ width: 20, height: 20, border: `2px solid ${C.border}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin .8s linear infinite" }} /><div style={{ fontSize: 11, color: C.dim }}>Comparing with your real trades...</div></div>}
        {aiAnalysis && !aiLoading && (aiAnalysis.error ? <div style={{ color: C.red, fontSize: 12, padding: 12 }}>Could not analyze. Try again.</div> : <div>
          <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 8 }}><div style={{ fontSize: 9, color: C.gold, letterSpacing: 2, marginBottom: 5 }}>SETUP QUALITY</div><div style={{ fontSize: 12, lineHeight: 1.7 }}>{aiAnalysis.setupQuality}</div></div>
          <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 8 }}><div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 5 }}>VS YOUR REAL TRADES</div><div style={{ fontSize: 12, lineHeight: 1.7 }}>{aiAnalysis.comparedToReal}</div></div>
          <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 8 }}><div style={{ fontSize: 9, color: C.green, letterSpacing: 2, marginBottom: 5 }}>MISSED OPPORTUNITY?</div><div style={{ fontSize: 12, lineHeight: 1.7 }}>{aiAnalysis.missedOpportunity}</div></div>
          <div style={{ background: `${C.accent}08`, border: `1px solid ${C.accent}33`, borderRadius: 8, padding: "12px 14px", marginBottom: 8 }}><div style={{ fontSize: 9, color: C.accent, letterSpacing: 2, marginBottom: 5 }}>KEY LESSON</div><div style={{ fontSize: 13, fontWeight: 700, color: C.accent, lineHeight: 1.6 }}>{aiAnalysis.keyLesson}</div></div>
          <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px" }}><div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 5 }}>RECOMMENDATION</div><div style={{ fontSize: 12, lineHeight: 1.7 }}>{aiAnalysis.recommendation}</div></div>
        </div>)}
        {!aiAnalysis && !aiLoading && <div style={{ fontSize: 11, color: C.muted, lineHeight: 1.7, padding: "10px 0" }}>Click "Analyze vs Real Trades" to compare this backtest with your actual trading performance.</div>}
      </div>
      <Btn onClick={onEdit} ghost color={C.accent} full>Edit Backtest</Btn>
    </Modal>
  );
}

function PatternViewModal({ pattern, trades, onClose, onEdit }) {
  if (!pattern) return null;
  const pt = trades.filter(t => t.patternId === pattern.id);
  const wins = pt.filter(t => t.result === "win").length;
  const pnl = pt.reduce((a, t) => a + (t.pnl || 0), 0);
  return (
    <Modal title={pattern.name} onClose={onClose}>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        {pattern.timeframe && <Tag color={C.accent}>{pattern.timeframe}</Tag>}
        {pattern.session && <Tag>{pattern.session}</Tag>}
      </div>
      {pattern.description && <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.7, marginBottom: 14 }}>{pattern.description}</div>}
      {pattern.rules && <pre style={{ fontSize: 11, color: C.text, lineHeight: 1.8, background: C.bg, padding: 12, borderRadius: 8, marginBottom: 14, whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{pattern.rules}</pre>}
      {pattern.confirmations && <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 5 }}>CONFIRMATIONS</div>
        <div style={{ fontSize: 12 }}>{pattern.confirmations}</div>
      </div>}
      {pt.length > 0 && <div style={{ background: C.bg, borderRadius: 8, padding: "12px 14px", marginBottom: 14 }}>
        <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 6 }}>PERFORMANCE</div>
        <div style={{ fontFamily: "Bebas Neue, sans-serif", fontSize: 22, color: pnl >= 0 ? C.green : C.red }}>{fmt(pnl)}</div>
        <div style={{ fontSize: 11, color: C.dim, marginTop: 3 }}>{wins}/{pt.length} wins · {Math.round(wins / pt.length * 100)}% WR</div>
      </div>}
      {pattern.imageLink && <a href={pattern.imageLink} target="_blank" rel="noreferrer" style={{ display: "block", textAlign: "center", padding: 10, background: `${C.accent}10`, border: `1px solid ${C.accent}33`, color: C.accent, borderRadius: 6, marginBottom: 14, fontSize: 12 }}>📎 View Reference Chart</a>}
      <Btn onClick={onEdit} ghost color={C.accent} full>Edit Pattern</Btn>
    </Modal>
  );
}
