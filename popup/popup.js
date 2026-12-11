const $ = (id) => document.getElementById(id);
let filter = "all";
let recentLimit = 40;
const selectedIds = new Set();
let pvClip = null;

let toastTimer = null;
function toast(m) {
  const t = $("toast");
  t.textContent = m;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1600);
}

function relTime(ts) {
  if (!ts) return "";
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function buildClipRow(c, crClips) {
  const row = document.createElement("div");
  row.className = "list-item";

  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.checked = selectedIds.has(c.id);
  cb.addEventListener("change", () => {
    if (cb.checked) selectedIds.add(c.id);
    else selectedIds.delete(c.id);
    $("mergeBtn").style.display = selectedIds.size >= 2 ? "inline-flex" : "none";
  });

  const body = document.createElement("div");
  body.className = "truncate";
  body.style.cssText = "flex:1;cursor:pointer;display:flex;flex-direction:column;gap:2px";

  const topLine = document.createElement("div");
  topLine.className = "truncate";
  topLine.style.cssText = "display:flex;align-items:center;gap:6px";
  if (c.type === "color") {
    const sw = document.createElement("span");
    sw.className = "swatch";
    sw.style.background = c.text;
    topLine.appendChild(sw);
  }
  const sp = document.createElement("span");
  sp.className = "truncate";
  sp.textContent = c.text.replace(/\s+/g, " ");
  topLine.appendChild(sp);

  const metaLine = document.createElement("div");
  metaLine.className = "truncate";
  metaLine.style.cssText = "font-size:10.5px;color:var(--muted);display:flex;gap:6px;align-items:center";
  const timeSpan = document.createElement("span");
  timeSpan.textContent = `${c.type} · ${relTime(c.at)}`;
  metaLine.appendChild(timeSpan);

  if (c.srcUrl && /^https?:/i.test(c.srcUrl)) {
    const srcLink = document.createElement("a");
    srcLink.href = "#";
    srcLink.style.cssText = "color:var(--primary);text-decoration:none";
    try { srcLink.textContent = new URL(c.srcUrl).hostname.replace(/^www\./, ""); } catch { srcLink.textContent = "source"; }
    srcLink.title = c.srcUrl;
    srcLink.addEventListener("click", (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      chrome.tabs.create({ url: c.srcUrl });
    });
    metaLine.appendChild(srcLink);
  }

  body.append(topLine, metaLine);
  body.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(c.text);
      toast("Copied plain text!");
    } catch {
      toast("Copy failed");
    }
  });

  const pvBtn = document.createElement("button");
  pvBtn.className = "btn btn-ghost";
  pvBtn.textContent = "👁";
  pvBtn.title = "View full clip";
  pvBtn.style.padding = "2px 5px";
  pvBtn.addEventListener("click", () => openPreviewModal(c));

  const pin = document.createElement("button");
  pin.className = "btn btn-ghost";
  pin.textContent = c.pinned ? "📌" : "○";
  pin.title = c.pinned ? "Unpin" : "Pin clip";
  pin.style.padding = "2px 5px";
  pin.addEventListener("click", async () => {
    c.pinned = !c.pinned;
    await chrome.storage.local.set({ crClips });
    render();
  });

  const del = document.createElement("button");
  del.className = "btn btn-ghost";
  del.textContent = "×";
  del.title = "Delete clip";
  del.style.padding = "2px 6px";
  del.addEventListener("click", async () => {
    selectedIds.delete(c.id);
    await chrome.storage.local.set({ crClips: crClips.filter((x) => x.id !== c.id) });
    render();
  });

  row.append(cb, body, pvBtn, pin, del);
  return row;
}

function openPreviewModal(c) {
  pvClip = c;
  $("pvType").textContent = `${(c.type || "text").toUpperCase()} Clip`;
  $("pvMeta").textContent = `${relTime(c.at)}${c.srcUrl ? ` · ${c.srcUrl}` : ""}`;
  $("pvBody").textContent = c.text;
  $("pvSourceBtn").style.display = (c.srcUrl && /^https?:/i.test(c.srcUrl)) ? "inline-flex" : "none";
  $("previewModal").classList.add("open");
}

$("closePvBtn").addEventListener("click", () => $("previewModal").classList.remove("open"));
$("previewModal").addEventListener("click", (e) => { if (e.target === $("previewModal")) $("previewModal").classList.remove("open"); });
$("pvSourceBtn").addEventListener("click", () => {
  if (pvClip?.srcUrl) chrome.tabs.create({ url: pvClip.srcUrl });
});
$("pvCopyBtn").addEventListener("click", async () => {
  if (!pvClip) return;
  try {
    await navigator.clipboard.writeText(pvClip.text);
    toast("Copied!");
  } catch {
    toast("Copy failed");
  }
});

async function render() {
  const { crClips = [], crPaused = false } = await chrome.storage.local.get(["crClips", "crPaused"]);
  $("pauseToggle").checked = Boolean(crPaused);
  $("statusMeta").textContent = crPaused
    ? `Paused · ${crClips.length} clips`
    : `${crClips.length} clip${crClips.length === 1 ? "" : "s"}`;

  const q = $("searchInp").value.trim().toLowerCase();
  document.querySelectorAll("#fGroup .seg-btn").forEach((b) => b.classList.toggle("active", b.dataset.f === filter));
  $("mergeBtn").style.display = selectedIds.size >= 2 ? "inline-flex" : "none";

  const matches = (c) => {
    if (filter === "pinned" && !c.pinned) return false;
    if (filter === "url" && c.type !== "url") return false;
    if (filter === "color" && c.type !== "color") return false;
    if (filter === "code" && c.type !== "code") return false;
    if (filter === "email" && c.type !== "email") return false;
    return !q || c.text.toLowerCase().includes(q) || (c.srcUrl || "").toLowerCase().includes(q);
  };

  const filtered = crClips.filter(matches);
  const pinnedItems = filtered.filter((c) => c.pinned).sort((a, b) => (b.at || 0) - (a.at || 0));
  const recentItems = filtered.filter((c) => !c.pinned).sort((a, b) => (b.at || 0) - (a.at || 0));

  const box = $("clipList");
  box.textContent = "";
  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Copy text in Chrome or click Capture Clipboard to see clips here.";
    box.appendChild(empty);
    return;
  }

  if (filter === "pinned") {
    pinnedItems.forEach((c) => box.appendChild(buildClipRow(c, crClips)));
    return;
  }

  if (pinnedItems.length && filter === "all") {
    const hdr = document.createElement("div");
    hdr.className = "cr-sec-hdr";
    hdr.textContent = `Pinned (${pinnedItems.length})`;
    box.appendChild(hdr);
    pinnedItems.forEach((c) => box.appendChild(buildClipRow(c, crClips)));
  }

  if (recentItems.length) {
    if (pinnedItems.length && filter === "all") {
      const hdr = document.createElement("div");
      hdr.className = "cr-sec-hdr";
      hdr.textContent = `Recent (${recentItems.length})`;
      box.appendChild(hdr);
    }
    recentItems.slice(0, recentLimit).forEach((c) => box.appendChild(buildClipRow(c, crClips)));
    if (recentItems.length > recentLimit) {
      const moreBtn = document.createElement("button");
      moreBtn.className = "btn btn-ghost";
      moreBtn.textContent = `Show more (${recentItems.length - recentLimit} left)`;
      moreBtn.addEventListener("click", () => {
        recentLimit += 40;
        render();
      });
      box.appendChild(moreBtn);
    }
  }
}

$("pauseToggle").addEventListener("change", async (e) => {
  await chrome.storage.local.set({ crPaused: e.target.checked });
  toast(e.target.checked ? "Recording paused" : "Recording resumed");
  render();
});

$("captureClipBtn").addEventListener("click", async () => {
  try {
    const txt = await navigator.clipboard.readText();
    if (!txt || !txt.trim()) return toast("Clipboard is empty");
    const res = await chrome.runtime.sendMessage({ type: "NEW_CLIP", text: txt.trim(), srcUrl: "" });
    if (res?.paused) toast("Recording is paused — unpause first");
    else toast("Captured from clipboard!");
    render();
  } catch {
    toast("Clipboard read denied — use + Add Clip");
  }
});

$("addClipToggleBtn").addEventListener("click", () => {
  const open = $("addClipCard").style.display === "flex";
  $("addClipCard").style.display = open ? "none" : "flex";
  if (!open) {
    $("manualClipInp").value = "";
    $("manualClipInp").focus();
  }
});
$("cancelManualBtn").addEventListener("click", () => { $("addClipCard").style.display = "none"; });
$("saveManualBtn").addEventListener("click", async () => {
  const txt = $("manualClipInp").value.trim();
  if (!txt) return toast("Enter some text first");
  await chrome.runtime.sendMessage({ type: "NEW_CLIP", text: txt, srcUrl: "" });
  $("addClipCard").style.display = "none";
  toast("Clip saved!");
  render();
});

$("mergeBtn").addEventListener("click", async () => {
  const { crClips = [] } = await chrome.storage.local.get("crClips");
  const merged = crClips.filter((c) => selectedIds.has(c.id)).map((c) => c.text).join("\n");
  try {
    await navigator.clipboard.writeText(merged);
    selectedIds.clear();
    toast("Copied merged clips!");
    render();
  } catch {
    toast("Copy failed");
  }
});

$("unpinAllBtn").addEventListener("click", async () => {
  const { crClips = [] } = await chrome.storage.local.get("crClips");
  crClips.forEach((c) => { c.pinned = false; });
  await chrome.storage.local.set({ crClips });
  toast("Unpinned all clips");
  render();
});

$("clearBtn").addEventListener("click", async () => {
  const { crClips = [] } = await chrome.storage.local.get("crClips");
  await chrome.storage.local.set({ crClips: crClips.filter((c) => c.pinned) });
  selectedIds.clear();
  toast("Cleared unpinned history");
  render();
});

let clearAllConfirm = false;
let clearAllTimer = null;
$("clearAllBtn").addEventListener("click", async () => {
  if (!clearAllConfirm) {
    clearAllConfirm = true;
    $("clearAllBtn").textContent = "Confirm?";
    clearTimeout(clearAllTimer);
    clearAllTimer = setTimeout(() => {
      clearAllConfirm = false;
      $("clearAllBtn").textContent = "Clear All";
    }, 3000);
    return;
  }
  clearAllConfirm = false;
  clearTimeout(clearAllTimer);
  $("clearAllBtn").textContent = "Clear All";
  selectedIds.clear();
  await chrome.storage.local.set({ crClips: [] });
  toast("All clipboard history cleared");
  render();
});

$("resetFilterBtn").addEventListener("click", () => {
  filter = "all";
  recentLimit = 40;
  $("searchInp").value = "";
  toast("Filters reset");
  render();
});

$("exportJsonBtn").addEventListener("click", async () => {
  const { crClips = [] } = await chrome.storage.local.get("crClips");
  const url = URL.createObjectURL(new Blob([JSON.stringify(crClips, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `copyreel-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Exported JSON!");
});

$("importJsonBtn").addEventListener("click", () => $("importFileInp").click());
$("importFileInp").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed)) return toast("Invalid JSON backup");
    const { crClips = [] } = await chrome.storage.local.get("crClips");
    const seen = new Set(crClips.map((c) => c.text));
    let added = 0;
    for (const item of parsed) {
      if (!item || typeof item.text !== "string" || seen.has(item.text)) continue;
      seen.add(item.text);
      crClips.push({
        id: String(item.id || `c_${Date.now()}_${added}`),
        text: item.text.slice(0, 25000),
        type: item.type || "text",
        srcUrl: String(item.srcUrl || ""),
        pinned: Boolean(item.pinned),
        at: Number(item.at) || Date.now()
      });
      added++;
    }
    await chrome.storage.local.set({ crClips });
    toast(`Imported ${added} clip${added === 1 ? "" : "s"}`);
    render();
  } catch {
    toast("Could not parse JSON");
  }
});

$("searchInp").addEventListener("input", render);
document.querySelectorAll("#fGroup .seg-btn").forEach((b) => b.addEventListener("click", () => {
  filter = b.dataset.f;
  render();
}));

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("previewModal").classList.remove("open");
});

chrome.storage.onChanged.addListener((ch, area) => {
  if (area === "local" && (ch.crClips || ch.crPaused)) render();
});

render();
