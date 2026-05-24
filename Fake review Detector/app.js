/* ═══════════════════════════════════════════════════════════════
   ReviewGuard AI — app.js v5.0 (FULLY STANDALONE — NO BACKEND)
   All buttons work. Database works (in-memory).
   To use real backend: set CONFIG.USE_MOCK = false and run backend.py
═══════════════════════════════════════════════════════════════ */

/* ── CONFIG ──────────────────────────────────────────────────── */
const CONFIG = {
  API_BASE : "http://localhost:5000",
  API_KEY  : "rg_demo_key_change_me",
  USE_MOCK : true,   // true = works standalone, false = needs backend running
};

/* ── CLASSIFIER DATA ─────────────────────────────────────────── */
const CLASSIFIERS = [
  { name:"Logistic Regression", color:"#22d3ee",
    metrics:{ accuracy:93.5, precision:92.6, recall:94.6, f1_score:93.6 }},
  { name:"Naive Bayes",         color:"#a855f7",
    metrics:{ accuracy:89.2, precision:87.8, recall:91.1, f1_score:89.4 }},
  { name:"Random Forest",       color:"#22c55e",
    metrics:{ accuracy:91.7, precision:90.3, recall:93.2, f1_score:91.7 }},
];

/* ── STATE ───────────────────────────────────────────────────── */
let selectedClassifier = "Logistic Regression";
let lastReview         = "";
let mockDB             = [];
let mockIdCounter      = 1;
const chartInstances   = {};
let activeChartTab     = 0;

/* ── SAMPLE REVIEWS ──────────────────────────────────────────── */
const SAMPLES = {
  fake:    `OMG this product is ABSOLUTELY AMAZING!!! Best purchase I have ever made in my entire life!!! I love love love it so much!!! Everyone should buy this immediately!!! Changed my life completely!!! 5 stars 5 stars 5 stars!!! Will definitely buy again and again!!!`,
  genuine: `I've been using this blender for about 3 months now. It handles frozen fruit well but struggled a bit with whole ice cubes. The noise level is higher than I expected — my partner mentioned it from two rooms away. Build quality feels solid though, no wobble. Cleaning is straightforward with the self-clean mode. For the price point, I think it's fair value if you mostly make smoothies.`,
};

/* ═══ INIT ═══════════════════════════════════════════════════════
   Wait for DOM ready, then wire everything up.
══════════════════════════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
  initNav();
  renderClassifierCards();
  initClassifierTabs();
  loadDatabase();
  initScrollFade();
  initStatsAnimation();
});

/* ── NAV ─────────────────────────────────────────────────────── */
function initNav() {
  const nav = document.getElementById("nav");
  if (!nav) return;
  window.addEventListener("scroll", () =>
    nav.classList.toggle("scrolled", window.scrollY > 20));

  const hamburger  = document.getElementById("hamburger");
  const mobileMenu = document.getElementById("mobileMenu");
  if (hamburger && mobileMenu) {
    hamburger.addEventListener("click", () =>
      mobileMenu.classList.toggle("open"));
    mobileMenu.querySelectorAll("a").forEach(a =>
      a.addEventListener("click", () => mobileMenu.classList.remove("open")));
  }
}

/* ── CLASSIFIER TABS ─────────────────────────────────────────── */
function initClassifierTabs() {
  document.querySelectorAll(".clf-tab").forEach(btn => {
    btn.addEventListener("click", () => selectClassifier(btn));
  });
}

function selectClassifier(btn) {
  document.querySelectorAll(".clf-tab").forEach(t => t.classList.remove("active"));
  btn.classList.add("active");
  selectedClassifier = btn.dataset.clf;
}

/* ── SAMPLE LOADER ───────────────────────────────────────────── */
function loadSample(type) {
  const ta = document.getElementById("reviewInput");
  if (ta) ta.value = SAMPLES[type] || "";
}

/* ── MOCK IN-MEMORY DATABASE ─────────────────────────────────── */
function mockSaveToDB(review, result, category) {
  const entry = {
    id          : mockIdCounter++,
    review_text : review,
    label       : result.label,
    confidence  : result.confidence,
    flags       : JSON.stringify(result.flags),
    classifier  : result.classifier,
    latency_ms  : result.latency_ms,
    category    : category,
    created_at  : new Date().toISOString(),
  };
  mockDB.unshift(entry);
  return entry.id;
}

/* ── MOCK ML PREDICTION ──────────────────────────────────────── */
function getMockResponse(text, clf) {
  const t0      = performance.now();
  const words   = text.trim().split(/\s+/);
  const excl    = (text.match(/!/g) || []).length;
  const capsRatio = text.replace(/\s/g, "").split("").filter(
    c => c >= "A" && c <= "Z").length / Math.max(text.replace(/\s/g,"").length, 1);
  const hasRepeat    = /((\w+)\s+\2\s+\2)/i.test(text);
  const superlatives = (text.match(/\b(amazing|best|ever|love|perfect|absolutely|incredible|fantastic|greatest|wonderful)\b/gi) || []).length;
  const avgWordLen   = words.reduce((s, w) => s + w.length, 0) / Math.max(words.length, 1);

  let score = 0;
  const flags = [];

  if (excl > 5)            { score += 0.25; flags.push("Excessive punctuation (!!!)"); }
  if (capsRatio > 0.20)    { score += 0.20; flags.push("Excessive capitalisation"); }
  if (hasRepeat)           { score += 0.25; flags.push("Repetitive phrasing detected"); }
  if (superlatives > 3)    { score += 0.20; flags.push("Generic superlatives overuse"); }
  if (words.length < 20)   { score += 0.15; flags.push("Very short review"); }
  if (avgWordLen < 3.5)    { score += 0.10; flags.push("Overly simple vocabulary"); }

  // Classifier-specific variance (simulates different model behaviour)
  const variance = { "Logistic Regression": 0, "Naive Bayes": -0.04, "Random Forest": -0.02 };
  score = Math.max(0, score + (variance[clf] || 0));

  const isFake = score > 0.30;
  const conf   = isFake
    ? Math.min(0.50 + score * 0.50, 0.99)
    : Math.min(0.82 + (0.30 - score) * 0.50, 0.99);

  const genuineFlags = ["Specific details present", "Balanced sentiment", "Authentic language pattern", "Consistent narrative"];
  const latency = Math.round(performance.now() - t0 + 60 + Math.random() * 80);

  return {
    label      : isFake ? "FAKE" : "GENUINE",
    confidence : +conf.toFixed(4),
    flags      : (isFake ? flags : genuineFlags).slice(0, 4),
    latency_ms : latency,
    classifier : clf,
  };
}

/* ── ANALYZE REVIEW ──────────────────────────────────────────── */
async function analyzeReview() {
  const ta = document.getElementById("reviewInput");
  const text = ta ? ta.value.trim() : "";
  if (!text) { flashInput(); return; }
  lastReview = text;

  showLoading(true);
  hideResults();

  try {
    let data;
    const categoryEl = document.getElementById("categorySelect");
    const category   = categoryEl ? categoryEl.value : "General";

    if (CONFIG.USE_MOCK) {
      // Simulate async delay (feels realistic)
      await delay(700 + Math.random() * 400);
      data = getMockResponse(text, selectedClassifier);
      data.saved_id = mockSaveToDB(text, data, category);
    } else {
      const res = await fetch(`${CONFIG.API_BASE}/api/detect`, {
        method  : "POST",
        headers : {
          "Content-Type" : "application/json",
          "Authorization": `Bearer ${CONFIG.API_KEY}`,
        },
        body: JSON.stringify({ review: text, classifier: selectedClassifier, category }),
      });
      if (!res.ok) throw new Error(`Server error HTTP ${res.status} — is backend running?`);
      data = await res.json();
    }

    renderResult(data);
    showDbSaved(data.saved_id);
    await delay(300);
    loadDatabase();

  } catch (err) {
    const isNetErr = err.message.toLowerCase().includes("fetch") ||
                     err.message.toLowerCase().includes("failed") ||
                     err.message.toLowerCase().includes("network");
    showError(isNetErr
      ? "Cannot reach backend. Run: uvicorn backend:app --reload --port 5000  (or set USE_MOCK:true in app.js)"
      : (err.message || "Unknown error occurred"));
  } finally {
    showLoading(false);
  }
}

function flashInput() {
  const el = document.getElementById("reviewInput");
  if (!el) return;
  el.style.borderColor = "rgba(239,68,68,.7)";
  setTimeout(() => el.style.borderColor = "", 1500);
}

function retryAnalysis() {
  const ta = document.getElementById("reviewInput");
  if (ta) ta.value = lastReview;
  analyzeReview();
}

/* ── RENDER RESULT ───────────────────────────────────────────── */
function renderResult(data) {
  const isFake = data.label === "FAKE";

  const verdict = document.getElementById("resultVerdict");
  verdict.textContent  = data.label;
  verdict.className    = "result-verdict " + (isFake ? "fake" : "genuine");

  document.getElementById("resultConfidence").textContent =
    `${(data.confidence * 100).toFixed(1)}% confident`;
  document.getElementById("metaTime").textContent       = `${data.latency_ms}ms`;
  document.getElementById("metaClassifier").textContent = data.classifier;

  const flagsList = document.getElementById("flagsList");
  flagsList.innerHTML = "";
  (data.flags || []).forEach(f => {
    const pill = document.createElement("span");
    pill.className   = "flag-pill" + (isFake ? "" : " genuine");
    pill.textContent = f;
    flagsList.appendChild(pill);
  });

  document.getElementById("resultCard").classList.remove("hidden");

  // Animate confidence bar
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const fill = document.getElementById("confidenceFill");
    if (fill) fill.style.width = `${data.confidence * 100}%`;
  }));
}

/* ── UI HELPERS ──────────────────────────────────────────────── */
function showLoading(on) {
  const btn     = document.getElementById("analyzeBtn");
  const btnText = document.getElementById("btnText");
  const spinner = document.getElementById("btnSpinner");
  if (btn)     btn.disabled = on;
  if (btnText) btnText.classList.toggle("hidden", on);
  if (spinner) spinner.classList.toggle("hidden", !on);
}

function hideResults() {
  ["resultPlaceholder", "resultCard", "errorCard"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  });
  const fill = document.getElementById("confidenceFill");
  if (fill) fill.style.width = "0";
}

function showDbSaved(id) {
  const el  = document.getElementById("dbSaved");
  const msg = document.getElementById("dbSavedMsg");
  if (!el || !msg) return;
  msg.textContent = `✓ Saved to database (ID: ${id || "?"})`;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 4000);
}

function showError(msg) {
  const card = document.getElementById("errorCard");
  const msgEl = document.getElementById("errorMsg");
  if (msgEl) msgEl.textContent = msg;
  if (card) card.classList.remove("hidden");
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

function escHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ── CLASSIFIER COMPARISON CARDS ─────────────────────────────── */
function renderClassifierCards() {
  const grid = document.getElementById("clfCompareGrid");
  if (!grid) return;

  const metricColors = {
    accuracy  : "#22d3ee",
    precision : "#a855f7",
    recall    : "#22c55e",
    f1_score  : "#facc15",
  };

  grid.innerHTML = CLASSIFIERS.map(clf => `
    <div class="clf-card">
      <div class="clf-card-name">
        <span style="color:${clf.color}">●</span> ${clf.name}
      </div>
      ${Object.entries(clf.metrics).map(([key, val]) => `
        <div class="clf-metric">
          <span class="clf-metric-label">${key.replace("_"," ").replace(/\b\w/g, c => c.toUpperCase())}</span>
          <span class="clf-metric-val" style="color:${metricColors[key]}">${val}%</span>
        </div>
        <div class="clf-bar">
          <div class="clf-bar-fill" style="background:${metricColors[key]}" data-target="${val}"></div>
        </div>
      `).join("")}
    </div>
  `).join("");

  // Animate bars on scroll
  const obs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      document.querySelectorAll(".clf-bar-fill").forEach(el => {
        el.style.width = el.dataset.target + "%";
      });
      obs.disconnect();
    }
  }, { threshold: 0.2 });
  obs.observe(grid);
}

/* ── CHART MODAL ─────────────────────────────────────────────── */
function openChartModal() {
  const modal = document.getElementById("chartModal");
  if (!modal) return;
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
  renderSingleChart(activeChartTab);
}

function closeChartModal() {
  const modal = document.getElementById("chartModal");
  if (!modal) return;
  modal.classList.remove("open");
  document.body.style.overflow = "";
}

function closeChartIfOutside(e) {
  if (e.target === document.getElementById("chartModal")) closeChartModal();
}

function switchChartTab(idx, btn) {
  activeChartTab = idx;
  document.querySelectorAll(".clf-chart-tab").forEach(t => t.classList.remove("active"));
  if (btn) btn.classList.add("active");
  document.querySelectorAll(".chart-panel").forEach(p => p.classList.remove("active-panel"));
  const panel = document.getElementById("chartPanel" + idx);
  if (panel) panel.classList.add("active-panel");
  renderSingleChart(idx);
}

function renderSingleChart(idx) {
  const canvasId = "chart" + idx;
  const canvas   = document.getElementById(canvasId);
  if (!canvas) return;

  if (chartInstances[idx]) { chartInstances[idx].destroy(); delete chartInstances[idx]; }

  const METRICS      = ["Accuracy", "Precision", "Recall", "F1 Score"];
  const METRIC_KEYS  = ["accuracy", "precision", "recall", "f1_score"];
  const METRIC_COLORS = ["#22d3ee", "#a855f7", "#22c55e", "#facc15"];
  const ctx = canvas.getContext("2d");

  const baseOpts = {
    responsive: true, maintainAspectRatio: false,
    scales: {
      y: { min: 80, max: 100,
           ticks: { color: "rgba(240,240,255,.55)", callback: v => v + "%" },
           grid: { color: "rgba(255,255,255,.05)" } },
      x: { ticks: { color: "rgba(240,240,255,.7)" }, grid: { display: false } },
    },
    plugins: {
      legend: { labels: { color: "rgba(240,240,255,.85)", font: { family: "Syne", size: 12 } } },
      tooltip: { callbacks: { label: c => `${c.dataset.label}: ${c.parsed.y}%` } },
    },
    animation: { duration: 600 },
  };

  if (idx < 3) {
    // Single classifier chart
    const clf = CLASSIFIERS[idx];
    chartInstances[idx] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: METRICS,
        datasets: [{
          label           : clf.name,
          data            : METRIC_KEYS.map(k => clf.metrics[k]),
          backgroundColor : METRIC_COLORS.map(c => c + "44"),
          borderColor     : METRIC_COLORS,
          borderWidth     : 2,
          borderRadius    : 8,
        }],
      },
      options: {
        ...baseOpts,
        plugins: {
          ...baseOpts.plugins,
          legend  : { display: false },
          tooltip : { callbacks: { label: c => `${METRICS[c.dataIndex]}: ${c.parsed.y}%` } },
        },
      },
    });
  } else {
    // All classifiers grouped chart
    chartInstances[idx] = new Chart(ctx, {
      type: "bar",
      data: {
        labels  : METRICS,
        datasets: CLASSIFIERS.map(clf => ({
          label           : clf.name,
          data            : METRIC_KEYS.map(k => clf.metrics[k]),
          backgroundColor : clf.color + "44",
          borderColor     : clf.color,
          borderWidth     : 2,
          borderRadius    : 6,
        })),
      },
      options: baseOpts,
    });
  }
}

/* ── DATABASE PANEL ──────────────────────────────────────────── */
async function loadDatabase() {
  let predictions = [];
  let stats = { total: 0, fake: 0, genuine: 0 };

  if (CONFIG.USE_MOCK) {
    predictions  = mockDB;
    stats.total   = mockDB.length;
    stats.fake    = mockDB.filter(r => r.label === "FAKE").length;
    stats.genuine = mockDB.filter(r => r.label === "GENUINE").length;
  } else {
    try {
      const [predsRes, statsRes] = await Promise.all([
        fetch(`${CONFIG.API_BASE}/api/predictions`),
        fetch(`${CONFIG.API_BASE}/api/stats`),
      ]);
      predictions = await predsRes.json();
      stats       = await statsRes.json();
    } catch (e) {
      console.warn("Could not load DB from backend:", e);
      // Fallback to in-memory
      predictions  = mockDB;
      stats.total   = mockDB.length;
      stats.fake    = mockDB.filter(r => r.label === "FAKE").length;
      stats.genuine = mockDB.filter(r => r.label === "GENUINE").length;
    }
  }

  // Update stat pills
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set("statTotal",    stats.total);
  set("statFake",     stats.fake);
  set("statGenuine",  stats.genuine);
  set("statFakeRate", stats.total > 0 ? `${((stats.fake / stats.total) * 100).toFixed(1)}%` : "—");

  // Render table
  const tbody = document.getElementById("dbTableBody");
  if (!tbody) return;

  if (!predictions.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="db-empty">No predictions yet. Analyze a review above!</td></tr>`;
    return;
  }

  tbody.innerHTML = predictions.slice(0, 50).map((p, i) => `
    <tr>
      <td style="color:var(--text-faint);font-family:var(--font-mono);font-size:12px">${p.id || i + 1}</td>
      <td><span class="db-lbl ${p.label === 'FAKE' ? 'fake' : 'genuine'}">${p.label}</span></td>
      <td style="font-family:var(--font-mono);font-size:13px">${(p.confidence * 100).toFixed(1)}%</td>
      <td style="font-size:12px;color:var(--text-muted)">${p.classifier}</td>
      <td style="font-size:12px;color:var(--text-muted)">${p.category || "General"}</td>
      <td><div class="review-preview">${escHtml(p.review_text || "").slice(0, 80)}</div></td>
      <td style="font-family:var(--font-mono);font-size:11px;color:var(--text-faint)">${(p.created_at || "").slice(0, 16).replace("T", " ")}</td>
    </tr>
  `).join("");
}

/* ── CLEAR DATABASE ──────────────────────────────────────────── */
async function clearDatabase() {
  if (!confirm("Clear all predictions from the database?")) return;

  const btn = document.getElementById("clearBtn");
  if (btn) { btn.disabled = true; btn.textContent = "Clearing…"; }

  if (CONFIG.USE_MOCK) {
    mockDB = []; mockIdCounter = 1;
    await loadDatabase();
    showToast("✓ Database cleared", "success");
    if (btn) { btn.disabled = false; btn.textContent = "🗑 Clear All"; }
    return;
  }

  try {
    const res = await fetch(`${CONFIG.API_BASE}/api/predictions`, {
      method  : "DELETE",
      headers : { "Authorization": `Bearer ${CONFIG.API_KEY}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await loadDatabase();
    showToast("✓ All predictions cleared", "success");
  } catch (e) {
    showToast("Failed to clear: " + e.message, "error");
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = "🗑 Clear All"; }
  }
}

/* ── PDF / REPORT ────────────────────────────────────────────── */
async function downloadReport() {
  const btn = document.getElementById("reportBtn");

  if (CONFIG.USE_MOCK) {
    generateMockPDF();
    return;
  }

  if (btn) { btn.disabled = true; btn.textContent = "⏳ Generating…"; }
  try {
    const res = await fetch(`${CONFIG.API_BASE}/api/report/pdf`, {
      headers: { "Authorization": `Bearer ${CONFIG.API_KEY}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = "reviewguard_report.pdf"; a.click();
    URL.revokeObjectURL(url);
    showToast("✓ PDF downloaded!", "success");
  } catch (e) {
    showToast("Report failed: " + e.message, "error");
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = "📄 Generate Full Report"; }
  }
}

function generateMockPDF() {
  const stats = {
    total  : mockDB.length,
    fake   : mockDB.filter(r => r.label === "FAKE").length,
    genuine: mockDB.filter(r => r.label === "GENUINE").length,
  };
  const now      = new Date().toLocaleString();
  const fakeRate = stats.total > 0 ? ((stats.fake / stats.total) * 100).toFixed(1) + "%" : "—";
  const bestClf  = CLASSIFIERS.reduce((a, b) => a.metrics.accuracy > b.metrics.accuracy ? a : b);

  // Per-classifier usage from mockDB
  const usage = {};
  CLASSIFIERS.forEach(c => { usage[c.name] = { fake: 0, genuine: 0 }; });
  mockDB.forEach(p => {
    if (usage[p.classifier]) usage[p.classifier][p.label === "FAKE" ? "fake" : "genuine"]++;
  });

  const predRows = mockDB.slice(0, 50).map((p, i) => `
    <tr>
      <td style="color:#888;font-size:11px">${p.id}</td>
      <td style="color:${p.label === "FAKE" ? "#dc2626" : "#16a34a"};font-weight:700">${p.label}</td>
      <td>${(p.confidence * 100).toFixed(1)}%</td>
      <td>${escHtml(p.classifier)}</td>
      <td>${escHtml(p.category || "General")}</td>
      <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml((p.review_text || "").slice(0, 60))}…</td>
      <td style="font-size:11px;color:#888">${(p.created_at || "").slice(0, 16).replace("T", " ")}</td>
    </tr>
  `).join("");

  const clfRows = CLASSIFIERS.map(c => {
    const isBest = c.name === bestClf.name;
    const u      = usage[c.name] || { fake: 0, genuine: 0 };
    const used   = u.fake + u.genuine;
    return `<tr style="${isBest ? "background:#f5f0ff;" : ""}">
      <td><b>${c.name}</b>${isBest ? ' <span style="background:#7c3aed;color:#fff;font-size:10px;padding:2px 6px;border-radius:4px;margin-left:4px">BEST</span>' : ""}</td>
      <td style="font-weight:700;color:#0891b2">${c.metrics.accuracy}%</td>
      <td>${c.metrics.precision}%</td>
      <td>${c.metrics.recall}%</td>
      <td>${c.metrics.f1_score}%</td>
      <td style="color:#888">${used} (${u.fake}F / ${u.genuine}G)</td>
    </tr>`;
  }).join("");

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
  <title>ReviewGuard AI — Full Report</title>
  <style>
    *{box-sizing:border-box}
    body{font-family:'Segoe UI',Arial,sans-serif;margin:0;color:#111;font-size:13px}
    .header{background:linear-gradient(135deg,#7c3aed,#0891b2);color:#fff;padding:28px 36px}
    .header h1{margin:0 0 4px;font-size:22px}
    .header p{margin:0;opacity:.85;font-size:12px}
    .page{max-width:900px;margin:0 auto;padding:32px 36px}
    h2{color:#0891b2;font-size:13px;margin:24px 0 8px;border-bottom:2px solid #e5e7eb;padding-bottom:4px;text-transform:uppercase;letter-spacing:.05em}
    table{width:100%;border-collapse:collapse;margin-bottom:16px;font-size:12px}
    th{background:#7c3aed;color:#fff;padding:8px 10px;text-align:left;font-size:11px;text-transform:uppercase}
    td{padding:6px 10px;border-bottom:1px solid #f0f0f0}
    .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:20px}
    .kpi{border:1px solid #e5e7eb;border-radius:8px;padding:12px;text-align:center}
    .kpi .v{font-size:24px;font-weight:800;color:#7c3aed}
    .kpi .l{font-size:11px;color:#888;margin-top:4px}
    .footer{margin-top:32px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:11px;color:#aaa;text-align:center}
    @media print{body{font-size:12px}.page{padding:24px}}
  </style></head><body>
  <div class="header">
    <h1>◈ ReviewGuard AI — Complete Analysis Report</h1>
    <p>Generated: ${now} · ReviewGuard AI v5.0 · Fake Review Detection System</p>
  </div>
  <div class="page">
    <h2>Session Summary</h2>
    <div class="kpis">
      <div class="kpi"><div class="v">${stats.total}</div><div class="l">Total Analyses</div></div>
      <div class="kpi"><div class="v" style="color:#dc2626">${stats.fake}</div><div class="l">Fake Reviews</div></div>
      <div class="kpi"><div class="v" style="color:#16a34a">${stats.genuine}</div><div class="l">Genuine Reviews</div></div>
      <div class="kpi"><div class="v">${fakeRate}</div><div class="l">Fake Rate</div></div>
    </div>

    <h2>Classifier Performance</h2>
    <table>
      <thead><tr><th>Classifier</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1 Score</th><th>Session Uses</th></tr></thead>
      <tbody>${clfRows}</tbody>
    </table>

    <h2>Prediction Log (last ${Math.min(mockDB.length, 50)} of ${stats.total})</h2>
    ${mockDB.length === 0
      ? '<p style="color:#999;font-size:12px">No predictions yet in this session.</p>'
      : `<table>
          <thead><tr><th>#</th><th>Label</th><th>Confidence</th><th>Classifier</th><th>Category</th><th>Review Preview</th><th>Date & Time</th></tr></thead>
          <tbody>${predRows}</tbody>
        </table>`}

    <div class="footer">ReviewGuard AI v5.0 · Generated ${now}</div>
  </div>
  </body></html>`;

  const blob = new Blob([html], { type: "text/html" });
  const url  = URL.createObjectURL(blob);
  const win  = window.open(url, "_blank", "width=1050,height=780");
  if (win) {
    win.onload = () => {
      setTimeout(() => { win.print(); setTimeout(() => URL.revokeObjectURL(url), 2000); }, 600);
    };
  } else {
    // Fallback: direct download
    const a = document.createElement("a");
    a.href = url; a.download = "reviewguard_report.html"; a.click();
    showToast("Report downloaded as HTML (open in browser → Print → Save as PDF)", "success");
    return;
  }
  showToast("📄 Report opened — use Print → Save as PDF", "success");
}

/* ── TOAST ───────────────────────────────────────────────────── */
function showToast(msg, type = "success") {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.className   = `toast ${type} show`;
  setTimeout(() => t.classList.remove("show"), 4500);
}

/* ── STAT RINGS ANIMATION ────────────────────────────────────── */
function initStatsAnimation() {
  const statsSection = document.getElementById("stats");
  if (!statsSection) return;

  const rings = [
    { ring: "ring-accuracy",  val: "val-accuracy",  pct: 93.5 },
    { ring: "ring-precision", val: "val-precision", pct: 92.6 },
    { ring: "ring-recall",    val: "val-recall",    pct: 94.6 },
    { ring: "ring-f1",        val: "val-f1",        pct: 93.6 },
  ];
  const C = 2 * Math.PI * 34;
  let animated = false;

  new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !animated) {
      animated = true;
      rings.forEach(r => {
        const ringEl = document.getElementById(r.ring);
        const valEl  = document.getElementById(r.val);
        if (!ringEl || !valEl) return;
        ringEl.style.strokeDashoffset = C - (r.pct / 100) * C;
        let start = null;
        const step = ts => {
          if (!start) start = ts;
          const prog  = Math.min((ts - start) / 1500, 1);
          const eased = 1 - Math.pow(1 - prog, 3);
          valEl.textContent = (eased * r.pct).toFixed(1) + "%";
          if (prog < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }
  }, { threshold: 0.2 }).observe(statsSection);
}

/* ── SCROLL FADE ─────────────────────────────────────────────── */
function initScrollFade() {
  const els = document.querySelectorAll(".step-card, .stat-card, .demo-grid, .clf-card");
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity   = "1";
        e.target.style.transform = "translateY(0)";
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });
  els.forEach(el => {
    el.style.opacity    = "0";
    el.style.transform  = "translateY(24px)";
    el.style.transition = "opacity .6s ease, transform .6s ease";
    obs.observe(el);
  });
}
