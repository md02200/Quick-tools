(function () {
  function inInput(el) {
    if (!el) return false;
    var tag = (el.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
  }

  function ensurePalette() {
    if (document.getElementById("qt-palette")) return;
    var wrap = document.createElement("div");
    wrap.id = "qt-palette";
    wrap.className = "palette";
    wrap.hidden = true;
    var i18n = window.QTi18n;
    wrap.innerHTML =
      '<div class="palette-backdrop" data-palette-close></div>' +
      '<div class="palette-dialog" role="dialog" aria-modal="true" aria-label="' + (i18n ? i18n.t("paletteTitle") : "Search tools") + '">' +
       '<input id="qt-palette-input" class="palette-input" type="search" placeholder="' + (i18n ? i18n.t("palettePlaceholder") : "Search by tool name...") + '" autocomplete="off">' +
       '<ul id="qt-palette-list" class="palette-list" role="listbox"></ul>' +
       '<p class="palette-hint">' + (i18n ? i18n.t("paletteHint") : "Search by name. Enter opens a tool. Esc closes. Shortcut: Ctrl+Q") + "</p>" +
      "</div>";
    document.body.appendChild(wrap);
  }

  function openPalette() {
    ensurePalette();
    var wrap = document.getElementById("qt-palette");
    wrap.hidden = false;
    var input = document.getElementById("qt-palette-input");
    input.value = "";
    render("");
    setTimeout(function () { input.focus(); }, 0);
  }

  function closePalette() {
    var wrap = document.getElementById("qt-palette");
    if (wrap) wrap.hidden = true;
  }

  function render(q) {
    var catalog = window.QTCatalog;
    if (!catalog) return;
    var list = document.getElementById("qt-palette-list");
    if (!list) return;
    var hits = catalog.search(q, 12);
    list.innerHTML = "";
    var i18n = window.QTi18n;
    if (!hits.length) {
      var empty = document.createElement("li");
      empty.className = "palette-empty";
      empty.textContent = q && String(q).trim()
        ? (i18n ? i18n.t("paletteEmptyQ").replace("{q}", String(q).trim()) : ('No tool names match “' + String(q).trim() + '”.'))
        : (i18n ? i18n.t("paletteEmpty") : "No tool names match that search.");
      list.appendChild(empty);
      return;
    }
    hits.forEach(function (tool, i) {
      var copy = i18n ? i18n.toolCopy(tool) : tool;
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = catalog.toolUrl(tool.id);
      a.className = "palette-item" + (i === 0 ? " is-active" : "");
      a.setAttribute("role", "option");
      a.innerHTML = "<strong>" + copy.name + "</strong><span>" + copy.desc + "</span>";
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function move(delta) {
    var items = Array.prototype.slice.call(document.querySelectorAll(".palette-item"));
    if (!items.length) return;
    var idx = items.findIndex(function (el) { return el.classList.contains("is-active"); });
    if (idx === -1) idx = 0;
    items[idx].classList.remove("is-active");
    idx = (idx + delta + items.length) % items.length;
    items[idx].classList.add("is-active");
    items[idx].scrollIntoView({ block: "nearest" });
  }

  document.addEventListener("keydown", function (e) {
    var isMod = e.ctrlKey || e.metaKey;
    var isQ = String(e.key).toLowerCase() === "q" || e.code === "KeyQ";
    if (isMod && isQ && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      var wrap = document.getElementById("qt-palette");
      if (wrap && !wrap.hidden) closePalette();
      else openPalette();
      return;
    }
    var wrap = document.getElementById("qt-palette");
    if (!wrap || wrap.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closePalette();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Enter") {
      var active = document.querySelector(".palette-item.is-active");
      if (active) {
        e.preventDefault();
        window.location.href = active.getAttribute("href");
      }
    }
  }, true);

  document.addEventListener("input", function (e) {
    if (e.target && e.target.id === "qt-palette-input") render(e.target.value);
  });

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-palette-open]")) {
      e.preventDefault();
      openPalette();
      return;
    }
    if (e.target.closest("[data-palette-close]")) closePalette();
  });

  document.addEventListener("DOMContentLoaded", function () {
    ensurePalette();
    var header = document.querySelector(".header-actions");
    if (header && !header.querySelector("[data-palette-open]")) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "icon-btn palette-trigger";
      btn.setAttribute("data-palette-open", "");
      btn.setAttribute("aria-label", "Search tools");
      btn.title = "Search tools (Ctrl+Q)";
      btn.textContent = "Ctrl+Q";
      header.insertBefore(btn, header.firstChild);
    }
  });
})();
