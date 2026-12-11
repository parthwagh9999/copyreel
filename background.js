// CopyReel — Local Clipboard Store
function classify(text) {
  const t = text.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(t)) return "color";
  if (/^https?:\/\/\S+$/i.test(t)) return "url";
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return "email";
  if (
    /[{}\[\];=>]/.test(t) &&
    (t.includes("\n") || /^(const|let|var|function|import|export|class|return|if|for|while|SELECT|INSERT|UPDATE|DELETE|<[a-z]+)/i.test(t) || /=>|\(\)\s*\{/.test(t))
  ) {
    return "code";
  }
  return "text";
}

async function backfillCaptureScripts() {
  try {
    const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
    for (const t of tabs) {
      if (!t.id || t.incognito) continue;
      try {
        await chrome.scripting.executeScript({
          target: { tabId: t.id },
          files: ["content/copy_capture.js"]
        });
      } catch {}
    }
  } catch {}
}

chrome.runtime.onInstalled.addListener(backfillCaptureScripts);
chrome.runtime.onStartup.addListener(backfillCaptureScripts);

let writeQueue = Promise.resolve();
function enqueueClip(text, srcUrl = "") {
  writeQueue = writeQueue.then(async () => {
    const { crClips = [], crPaused = false } = await chrome.storage.local.get(["crClips", "crPaused"]);
    if (crPaused) return { ok: false, paused: true };
    const clean = String(text || "").slice(0, 25000);
    if (!clean.trim()) return { ok: false };
    const existing = crClips.find((c) => c.text === clean);
    let next;
    if (existing) {
      existing.at = Date.now();
      if (srcUrl) existing.srcUrl = srcUrl;
      next = [existing, ...crClips.filter((c) => c.id !== existing.id)];
    } else {
      next = [{
        id: "c_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        text: clean,
        type: classify(clean),
        srcUrl,
        pinned: false,
        at: Date.now()
      }, ...crClips];
    }
    const pinned = next.filter((c) => c.pinned);
    const unpinned = next.filter((c) => !c.pinned).slice(0, 200);
    await chrome.storage.local.set({ crClips: [...pinned, ...unpinned] });
    return { ok: true };
  }).catch(() => ({ ok: false }));
  return writeQueue;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "NEW_CLIP" && msg.text) {
    if (sender.tab?.incognito) {
      sendResponse({ ok: false });
      return false;
    }
    enqueueClip(msg.text, msg.srcUrl || sender.tab?.url || "").then(sendResponse);
    return true;
  }
  return false;
});
