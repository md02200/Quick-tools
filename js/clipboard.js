(function (root) {
  function canWrite() {
    return !!(navigator.clipboard && navigator.clipboard.writeText);
  }

  function canRead() {
    return !!(navigator.clipboard && navigator.clipboard.readText);
  }

  function copy(text) {
    if (!canWrite()) return Promise.reject(new Error("Clipboard copy is not available."));
    return navigator.clipboard.writeText(String(text == null ? "" : text));
  }

  function paste() {
    if (!canRead()) return Promise.reject(new Error("Clipboard paste is not available."));
    return navigator.clipboard.readText();
  }

  function flash(btn, label) {
    if (!btn) return;
    var prev = btn.textContent;
    btn.textContent = label || "Copied";
    setTimeout(function () { btn.textContent = prev; }, 1400);
  }

  function bind(rootEl) {
    var scope = rootEl || document;
    scope.querySelectorAll("[data-copy-from]").forEach(function (btn) {
      if (btn.getAttribute("data-clip-bound")) return;
      btn.setAttribute("data-clip-bound", "1");
      btn.addEventListener("click", function () {
        var el = document.getElementById(btn.getAttribute("data-copy-from"));
        if (!el) return;
        copy(el.value || el.textContent || "").then(function () {
          flash(btn, "Copied");
        }).catch(function () {
          flash(btn, "Copy failed");
        });
      });
    });
    scope.querySelectorAll("[data-paste-to]").forEach(function (btn) {
      if (btn.getAttribute("data-clip-bound")) return;
      btn.setAttribute("data-clip-bound", "1");
      btn.addEventListener("click", function () {
        var el = document.getElementById(btn.getAttribute("data-paste-to"));
        if (!el) return;
        paste().then(function (text) {
          el.value = text;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          flash(btn, "Pasted");
        }).catch(function () {
          flash(btn, "Paste failed");
        });
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () { bind(document); });

  root.QTClipboard = {
    copy: copy,
    paste: paste,
    bind: bind,
    canWrite: canWrite,
    canRead: canRead
  };
})(typeof window !== "undefined" ? window : globalThis);
