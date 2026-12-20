(function () {
  var mount = document.getElementById("new-tools");
  if (!mount || !window.QTCatalog) return;
  var catalog = window.QTCatalog;
  var cats = catalog.categories;
  var i18n = window.QTi18n;
  var chips = {
    text: "Text",
    images: "Images",
    developer: "Dev",
    calculators: "Calc",
    files: "Files",
    creative: "Creative",
    productivity: "Daily",
    audio: "Audio",
    security: "Security"
  };

  var core = document.getElementById("tools");
  if (core) core.hidden = true;

  cats.forEach(function (cat) {
    var tools = catalog.all.filter(function (t) { return t.category === cat.id; });
    if (!tools.length) return;
    var section = document.createElement("section");
    section.className = "container cat-block";
    section.id = "cat-" + cat.id;
    var h = document.createElement("h2");
    h.className = "section-title";
    var catLabel = i18n ? i18n.categoryLabel(cat.id, cat.label) : cat.label;
    h.textContent = catLabel + " (" + tools.length + ")";
    var grid = document.createElement("div");
    grid.className = "grid";
    tools.forEach(function (tool) {
      var copy = i18n ? i18n.toolCopy(tool) : tool;
      var savePrefix = i18n ? i18n.t("save") : "Save ";
      var a = document.createElement("a");
      a.className = "card";
      a.href = catalog.toolUrl(tool.id);
      a.setAttribute("data-id", tool.id);
      a.setAttribute("data-name", copy.name);
      a.setAttribute("data-tags", tool.tags);
      a.innerHTML =
        '<button class="icon-btn" type="button" data-fav="' + tool.id + '" aria-pressed="false" aria-label="' + savePrefix + copy.name + '">★</button>' +
        '<span class="chip">' + (i18n ? i18n.chipLabel(cat.id, chips[cat.id]) : (chips[cat.id] || cat.label)) + "</span>" +
        "<h2>" + copy.name + "</h2>" +
        "<p>" + copy.desc + "</p>";
      grid.appendChild(a);
    });
    section.appendChild(h);
    section.appendChild(grid);
    mount.appendChild(section);
  });

  var jump = document.getElementById("cat-jump");
  if (jump) {
    jump.innerHTML = "";
    cats.forEach(function (cat) {
      var count = catalog.all.filter(function (t) { return t.category === cat.id; }).length;
      if (!count) return;
      var a = document.createElement("a");
      a.className = "chip cat-link";
      a.href = "#cat-" + cat.id;
      a.textContent = i18n ? i18n.categoryLabel(cat.id, cat.label) : cat.label;
      jump.appendChild(a);
    });
  }

  document.dispatchEvent(new Event("qt-dashboard-ready"));
})();
