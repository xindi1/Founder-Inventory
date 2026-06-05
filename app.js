const STORAGE_KEY = "founder-inventory-assets-v3";
const THEME_KEY = "founder-inventory-theme-v3";
const EXPORT_KEY = "founder-inventory-last-export-v3";
const FOCUS_KEY = "founder-inventory-focus-v3";
const CACHE_BUST = "founder-inventory-v2026-06-05-3";

const statuses = ["Idea", "Prototype", "Working", "Deployed", "Commercialized", "Retired"];
const attentionStates = ["Focus", "Active", "Dormant", "Paused"];

const els = {
  snapshotLabel: document.getElementById("snapshotLabel"),
  localLabel: document.getElementById("localLabel"),
  actionCoverage: document.getElementById("actionCoverage"),
  totalAssets: document.getElementById("totalAssets"),
  activeAssets: document.getElementById("activeAssets"),
  dormantAssets: document.getElementById("dormantAssets"),
  highAssets: document.getElementById("highAssets"),
  inventoryStatus: document.getElementById("inventoryStatus"),
  inventoryNote: document.getElementById("inventoryNote"),
  coverageBar: document.getElementById("coverageBar"),
  focusCard: document.getElementById("focusCard"),
  form: document.getElementById("assetForm"),
  assetId: document.getElementById("assetId"),
  assetName: document.getElementById("assetName"),
  assetType: document.getElementById("assetType"),
  assetStatus: document.getElementById("assetStatus"),
  assetAttention: document.getElementById("assetAttention"),
  assetPotential: document.getElementById("assetPotential"),
  nextAction: document.getElementById("nextAction"),
  assetUrl: document.getElementById("assetUrl"),
  customer: document.getElementById("customer"),
  notes: document.getElementById("notes"),
  resetBtn: document.getElementById("resetBtn"),
  portfolioMeters: document.getElementById("portfolioMeters"),
  assetFilter: document.getElementById("assetFilter"),
  assetsList: document.getElementById("assetsList"),
  assetTemplate: document.getElementById("assetTemplate"),
  assetCountLabel: document.getElementById("assetCountLabel"),
  exportBtn: document.getElementById("exportBtn"),
  importFile: document.getElementById("importFile"),
  clearAllBtn: document.getElementById("clearAllBtn"),
  themeToggle: document.getElementById("themeToggle"),
  lastExportLabel: document.getElementById("lastExportLabel")
};

let assets = loadAssets();

initialize();

function initialize() {
  applyTheme();
  renderLastExport();
  renderAll();

  els.form.addEventListener("submit", handleSubmit);
  els.resetBtn.addEventListener("click", resetForm);
  els.assetFilter.addEventListener("change", renderAssets);
  els.exportBtn.addEventListener("click", exportData);
  els.importFile.addEventListener("change", importData);
  els.clearAllBtn.addEventListener("click", clearAll);
  els.themeToggle.addEventListener("click", toggleTheme);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js").then((registration) => registration.update()).catch(console.error);
    });
  }
}

function loadAssets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not load assets", error);
    return [];
  }
}

function saveAssets() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(assets));
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function createAsset(overrides = {}) {
  const now = new Date().toISOString();
  return {
    id: overrides.id || crypto.randomUUID(),
    name: (overrides.name ?? els.assetName.value).trim() || "Unnamed Asset",
    type: overrides.type || els.assetType.value,
    status: overrides.status || els.assetStatus.value,
    attention: overrides.attention || els.assetAttention.value,
    potential: overrides.potential || els.assetPotential.value,
    nextAction: (overrides.nextAction ?? els.nextAction.value).trim(),
    url: (overrides.url ?? els.assetUrl.value).trim(),
    customer: (overrides.customer ?? els.customer.value).trim(),
    notes: (overrides.notes ?? els.notes.value).trim(),
    createdAt: overrides.createdAt || now,
    updatedAt: now,
    lastTouched: overrides.lastTouched || todayKey()
  };
}

function handleSubmit(event) {
  event.preventDefault();
  const existingId = els.assetId.value || null;
  const existing = existingId ? assets.find(a => a.id === existingId) : null;
  const asset = createAsset({
    id: existingId || undefined,
    createdAt: existing?.createdAt,
    lastTouched: existing?.lastTouched || todayKey()
  });

  if (existingId) {
    assets = assets.map((item) => item.id === existingId ? asset : item);
    showToast("Asset updated.");
  } else {
    assets.unshift(asset);
    showToast("Asset saved.");
  }

  saveAssets();
  resetForm();
  renderAll();
}

function resetForm() {
  els.form.reset();
  els.assetId.value = "";
}

function summarize() {
  const total = assets.length;
  const active = assets.filter(a => ["Active", "Focus"].includes(a.attention)).length;
  const dormant = assets.filter(a => a.attention === "Dormant").length;
  const high = assets.filter(a => a.potential === "High").length;
  const withNext = assets.filter(a => (a.nextAction || "").trim()).length;
  const touchedThisWeek = assets.filter(a => daysSince(a.lastTouched) <= 7).length;
  const deployed = assets.filter(a => a.status === "Deployed").length;
  const commercialized = assets.filter(a => a.status === "Commercialized").length;
  return { total, active, dormant, high, withNext, touchedThisWeek, deployed, commercialized };
}

function daysSince(dateKey) {
  if (!dateKey) return 9999;
  const start = new Date(dateKey + "T00:00:00");
  const now = new Date();
  return Math.floor((now - start) / 86400000);
}

function renderAll() {
  renderSnapshot();
  renderFocus();
  renderMeters();
  renderAssets();
}

function renderSnapshot() {
  const s = summarize();
  const actionCoverage = s.total ? Math.round((s.withNext / s.total) * 100) : 0;

  els.snapshotLabel.textContent = `${s.total} ${s.total === 1 ? "asset" : "assets"}`;
  els.localLabel.textContent = `Last updated: ${todayKey()} · Stored on this device`;
  els.totalAssets.textContent = s.total;
  els.activeAssets.textContent = s.active;
  els.dormantAssets.textContent = s.dormant;
  els.highAssets.textContent = s.high;
  els.actionCoverage.textContent = `${actionCoverage}%`;
  els.coverageBar.style.width = `${actionCoverage}%`;

  if (s.total === 0) {
    els.inventoryStatus.textContent = "Empty";
    els.inventoryNote.textContent = "Start by adding the assets you can remember.";
  } else if (actionCoverage < 40) {
    els.inventoryStatus.textContent = "Needs Next Actions";
    els.inventoryNote.textContent = "Many assets do not yet have a concrete next action.";
  } else if (s.dormant > s.active) {
    els.inventoryStatus.textContent = "Dormant Heavy";
    els.inventoryNote.textContent = "More assets are dormant than active. That may be useful signal.";
  } else if (s.commercialized === 0 && s.total >= 5) {
    els.inventoryStatus.textContent = "Pre-Commercial";
    els.inventoryNote.textContent = "Inventory exists, but commercialization has not started yet.";
  } else {
    els.inventoryStatus.textContent = "Mapped";
    els.inventoryNote.textContent = "The asset portfolio has enough structure to guide founder behavior.";
  }
}

function renderFocus() {
  const focusId = localStorage.getItem(FOCUS_KEY);
  const focus = assets.find(a => a.id === focusId) || assets.find(a => a.attention === "Focus");
  if (!focus) {
    els.focusCard.className = "focus-card empty";
    els.focusCard.textContent = "No focus asset selected.";
    return;
  }
  els.focusCard.className = "focus-card";
  els.focusCard.innerHTML = `
    <strong>${escapeHTML(focus.name)}</strong>
    <span class="muted">${escapeHTML(focus.status)} · ${escapeHTML(focus.potential)} potential · last touched ${escapeHTML(focus.lastTouched || "—")}</span>
    <span><b>Next:</b> ${escapeHTML(focus.nextAction || "No next action set")}</span>
  `;
}

function renderMeters() {
  const s = summarize();
  const rows = [
    { key: "withNext", label: "Assets With Next Action", value: s.withNext, max: s.total, row: "active" },
    { key: "touched", label: "Touched This Week", value: s.touchedThisWeek, max: s.total, row: "focus" },
    { key: "active", label: "Active / Focus", value: s.active, max: s.total, row: "active" },
    { key: "dormant", label: "Dormant", value: s.dormant, max: s.total, row: "dormant" },
    { key: "high", label: "High Potential", value: s.high, max: s.total, row: "focus" },
    { key: "deployed", label: "Deployed", value: s.deployed, max: s.total, row: "paused" },
    { key: "commercialized", label: "Commercialized", value: s.commercialized, max: s.total, row: "active" }
  ];

  els.portfolioMeters.innerHTML = rows.map(row => {
    const pct = row.max ? Math.round((row.value / row.max) * 100) : 0;
    return `
      <div class="bar-row" data-row="${row.row}">
        <div class="bar-top"><strong>${escapeHTML(row.label)}</strong><span>${row.value} · ${pct}%</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      </div>
    `;
  }).join("");
}

function getFilteredAssets() {
  const f = els.assetFilter.value;
  let list = [...assets];
  if (f === "focus") list = list.filter(a => a.attention === "Focus" || a.id === localStorage.getItem(FOCUS_KEY));
  if (f === "active") list = list.filter(a => ["Active", "Focus"].includes(a.attention));
  if (f === "no-next") list = list.filter(a => !(a.nextAction || "").trim());
  if (f === "high") list = list.filter(a => a.potential === "High");
  if (f === "dormant") list = list.filter(a => a.attention === "Dormant");
  return list.sort((a,b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

function renderAssets() {
  const list = getFilteredAssets();
  els.assetsList.innerHTML = "";
  els.assetCountLabel.textContent = `${list.length} ${list.length === 1 ? "asset" : "assets"}${els.assetFilter.value === "all" ? "" : " shown"}`;

  if (!list.length) {
    els.assetsList.innerHTML = `<div class="empty">No assets for this view.</div>`;
    return;
  }

  list.forEach(asset => {
    const node = els.assetTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.attention = asset.attention || "Active";
    node.querySelector(".entry-title").textContent = asset.name;
    node.querySelector(".entry-meta").textContent = `${asset.type} · ${asset.status} · ${asset.attention} · ${asset.potential} potential`;
    const noteParts = [];
    if (asset.nextAction) noteParts.push(`Next: ${asset.nextAction}`);
    if (asset.customer) noteParts.push(`Customer: ${asset.customer}`);
    if (asset.notes) noteParts.push(asset.notes);
    node.querySelector(".entry-note").textContent = noteParts.join(" · ") || "No next action set.";
    node.querySelector(".score-pill").textContent = scoreAsset(asset);
    node.querySelector(".focus-asset").addEventListener("click", () => focusAsset(asset.id));
    node.querySelector(".touch-asset").addEventListener("click", () => touchAsset(asset.id));
    node.querySelector(".edit-asset").addEventListener("click", () => editAsset(asset.id));
    node.querySelector(".delete-asset").addEventListener("click", () => deleteAsset(asset.id));
    els.assetsList.appendChild(node);
  });
}

function scoreAsset(asset) {
  let score = 0;
  if (asset.status === "Deployed") score += 2;
  if (asset.status === "Commercialized") score += 4;
  if (asset.potential === "High") score += 2;
  if (asset.attention === "Focus") score += 2;
  if (asset.nextAction) score += 1;
  return score;
}

function focusAsset(id) {
  localStorage.setItem(FOCUS_KEY, id);
  assets = assets.map(a => a.id === id ? { ...a, attention: "Focus", updatedAt: new Date().toISOString(), lastTouched: todayKey() } : a);
  saveAssets();
  renderAll();
  showToast("Focus asset set.");
}

function touchAsset(id) {
  assets = assets.map(a => a.id === id ? { ...a, updatedAt: new Date().toISOString(), lastTouched: todayKey() } : a);
  saveAssets();
  renderAll();
  showToast("Asset touched.");
}

function editAsset(id) {
  const a = assets.find(x => x.id === id);
  if (!a) return;
  els.assetId.value = a.id;
  els.assetName.value = a.name || "";
  els.assetType.value = a.type || "Other";
  els.assetStatus.value = a.status || "Idea";
  els.assetAttention.value = a.attention || "Active";
  els.assetPotential.value = a.potential || "Unknown";
  els.nextAction.value = a.nextAction || "";
  els.assetUrl.value = a.url || "";
  els.customer.value = a.customer || "";
  els.notes.value = a.notes || "";
  document.querySelector(".quick-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteAsset(id) {
  const ok = confirm("Delete this asset from Founder Inventory?");
  if (!ok) return;
  assets = assets.filter(a => a.id !== id);
  if (localStorage.getItem(FOCUS_KEY) === id) localStorage.removeItem(FOCUS_KEY);
  saveAssets();
  renderAll();
  showToast("Asset deleted.");
}

function exportData() {
  const exportedAt = new Date().toISOString();
  const payload = {
    app: "Founder Inventory",
    version: CACHE_BUST,
    exportedAt,
    localDateAtExport: todayKey(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Local",
    focusAssetId: localStorage.getItem(FOCUS_KEY),
    assets
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `founder-inventory-export-${todayKey()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  localStorage.setItem(EXPORT_KEY, exportedAt);
  renderLastExport();
  showToast(`Exported ${assets.length} ${assets.length === 1 ? "asset" : "assets"}.`);
}

function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const importedAssets = Array.isArray(parsed) ? parsed : parsed.assets;
      if (!Array.isArray(importedAssets)) throw new Error("No assets array found.");
      const existingIds = new Set(assets.map(a => a.id));
      const added = [];
      importedAssets.forEach(item => {
        const normalized = normalizeImportedAsset(item);
        if (!existingIds.has(normalized.id)) {
          added.push(normalized);
          existingIds.add(normalized.id);
        }
      });
      assets = [...added, ...assets];
      saveAssets();
      renderAll();
      showToast(`Import complete. Added ${added.length} ${added.length === 1 ? "asset" : "assets"}.`);
    } catch (error) {
      showToast("Import failed. Check JSON format.");
      console.error(error);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function normalizeImportedAsset(a) {
  const now = new Date().toISOString();
  return {
    id: a.id || crypto.randomUUID(),
    name: a.name || "Unnamed Asset",
    type: a.type || a.category || "Other",
    status: statuses.includes(a.status) ? a.status : "Idea",
    attention: attentionStates.includes(a.attention) ? a.attention : "Active",
    potential: ["Unknown","Low","Medium","High"].includes(a.potential || a.revenue) ? (a.potential || a.revenue) : "Unknown",
    nextAction: a.nextAction || "",
    url: a.url || "",
    customer: a.customer || "",
    notes: a.notes || "",
    createdAt: a.createdAt || now,
    updatedAt: a.updatedAt || now,
    lastTouched: a.lastTouched || a.touched || todayKey()
  };
}

function clearAll() {
  const ok = confirm("Clear all Founder Inventory assets from this device?");
  if (!ok) return;
  assets = [];
  localStorage.removeItem(FOCUS_KEY);
  saveAssets();
  renderAll();
  showToast("All assets cleared.");
}

function applyTheme() {
  const theme = localStorage.getItem(THEME_KEY);
  document.body.classList.toggle("dark", theme === "dark");
  els.themeToggle.textContent = theme === "dark" ? "◐" : "☼";
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  els.themeToggle.textContent = isDark ? "◐" : "☼";
}

function renderLastExport() {
  const stamp = localStorage.getItem(EXPORT_KEY);
  els.lastExportLabel.textContent = stamp ? `Last export: ${stamp.slice(0,10)} ${stamp.slice(11,16)}` : "Last export: never";
}

function showToast(message) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2200);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;"
  }[char]));
}
