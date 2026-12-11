// CopyReel — Privacy-Safe Copy Listener
(() => {
  if (window.__crCaptureInjected) return;
  window.__crCaptureInjected = true;

  function grabSelectedText() {
    const ae = document.activeElement;
    if (ae && ae.tagName === "INPUT" && ae.type === "password") return "";
    if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA")) {
      return ae.value.substring(ae.selectionStart || 0, ae.selectionEnd || 0);
    }
    return window.getSelection()?.toString() || "";
  }

  function onCopy() {
    const txt = grabSelectedText().trim();
    if (txt.length >= 1) {
      chrome.runtime.sendMessage({ type: "NEW_CLIP", text: txt }).catch(() => {});
    }
  }

  document.addEventListener("copy", onCopy, { passive: true, capture: true });
  document.addEventListener("cut", onCopy, { passive: true, capture: true });
})();
