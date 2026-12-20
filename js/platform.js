(function () {
  var THEME_KEY = "qt-theme";
  var FAV_KEY = "qt-favorites";

  function getFavs() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function setFavs(list) {
    localStorage.setItem(FAV_KEY, JSON.stringify(list));
    document.dispatchEvent(new CustomEvent("qt-favorites"));
  }

  function applyTheme(theme) {
    var next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", next === "dark" ? "true" : "false");
      btn.title = next === "dark" ? "Switch to light mode" : "Switch to dark mode";
    });
  }

  var saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light") applyTheme(saved);

  document.addEventListener("click", function (e) {
    var themeBtn = e.target.closest("[data-theme-toggle]");
    if (themeBtn) {
      var current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(current === "dark" ? "light" : "dark");
      return;
    }
    var favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      e.preventDefault();
      e.stopPropagation();
      var id = favBtn.getAttribute("data-fav");
      if (!id) return;
      var favs = getFavs();
      var idx = favs.indexOf(id);
      if (idx === -1) favs.push(id);
      else favs.splice(idx, 1);
      setFavs(favs);
      syncFavButtons();
    }
  });

  function syncFavButtons() {
    var favs = getFavs();
    document.querySelectorAll("[data-fav]").forEach(function (btn) {
      var on = favs.indexOf(btn.getAttribute("data-fav")) !== -1;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    renderFavorites();
  }

  function renderFavorites() {
    var grid = document.getElementById("favorites-grid");
    var wrap = document.getElementById("favorites-wrap");
    if (!grid || !wrap) return;
    var favs = getFavs();
    var extra = document.querySelectorAll("#new-tools .card[data-id]");
    var cards = Array.prototype.slice.call(extra.length ? extra : document.querySelectorAll("#tools .card[data-id]"));
    grid.innerHTML = "";
    var count = 0;
    favs.forEach(function (id) {
      var source = cards.find(function (c) { return c.getAttribute("data-id") === id; });
      if (!source) return;
      grid.appendChild(source.cloneNode(true));
      count += 1;
    });
    wrap.hidden = count === 0;
  }

  function cardName(card) {
    return card.getAttribute("data-name") || ((card.querySelector("h2") || {}).textContent) || "";
  }

  function nameScore(name, q) {
    if (window.QTCatalog && window.QTCatalog.matchName) return window.QTCatalog.matchName(name, q);
    name = String(name || "").toLowerCase();
    q = String(q || "").toLowerCase().trim();
    if (!q) return 1;
    return name.indexOf(q) !== -1 ? 1 : 0;
  }

  var search = document.getElementById("tool-search");
  var empty = document.getElementById("search-empty");
  if (search) {
    function toolCards() {
      var extra = document.querySelectorAll("#new-tools .card[data-id]");
      return extra.length ? extra : document.querySelectorAll("#tools .card[data-id]");
    }
    function applySearch() {
      var raw = search.value;
      var q = String(raw || "").trim();
      var shown = 0;
      toolCards().forEach(function (card) {
        var match = nameScore(cardName(card), q) > 0;
        card.hidden = !match;
        card.classList.toggle("is-filtered-out", !match);
        if (match) shown += 1;
      });
      var favShown = 0;
      document.querySelectorAll("#favorites-grid .card[data-id]").forEach(function (card) {
        var match = nameScore(cardName(card), q) > 0;
        card.hidden = !match;
        card.classList.toggle("is-filtered-out", !match);
        if (match) favShown += 1;
      });
      var favWrap = document.getElementById("favorites-wrap");
      if (favWrap) {
        if (q) favWrap.hidden = favShown === 0;
        else favWrap.hidden = document.querySelectorAll("#favorites-grid .card[data-id]").length === 0;
      }
      document.querySelectorAll(".cat-block").forEach(function (block) {
        var any = false;
        block.querySelectorAll(".card[data-id]").forEach(function (card) {
          if (!card.hidden) any = true;
        });
        block.hidden = q !== "" && !any;
        block.classList.toggle("is-filtered-out", q !== "" && !any);
      });
      var catWrap = document.getElementById("categories");
      if (catWrap) catWrap.hidden = q !== "";
      var newTools = document.getElementById("new-tools");
      if (newTools) newTools.hidden = q !== "" && shown === 0;
      var noHits = q !== "" && shown === 0;
      document.body.classList.toggle("is-search-empty", noHits);
      if (empty) {
        empty.hidden = !noHits;
        empty.setAttribute("aria-hidden", noHits ? "false" : "true");
        var qEl = empty.querySelector("[data-search-empty-q]");
        if (qEl) qEl.textContent = raw.trim();
      }
    }
    search.addEventListener("input", applySearch);
    search.addEventListener("search", applySearch);
    document.addEventListener("qt-dashboard-ready", applySearch);
  }

  document.querySelectorAll("[data-lang-switch]").forEach(function (sel) {
    sel.addEventListener("change", function () {
      if (sel.value) window.location.href = sel.value;
    });
  });

  syncFavButtons();
  document.addEventListener("qt-dashboard-ready", syncFavButtons);
  window.QuickTools = {
    getFavs: getFavs,
    isFav: function (id) { return getFavs().indexOf(id) !== -1; }
  };
})();
