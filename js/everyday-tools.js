(function () {
  var lib = window.QTEveryday;
  var root = document.querySelector("[data-everyday]");
  if (!lib || !root) return;
  var id = root.getAttribute("data-everyday");
  var UI = window.QTToolUI;

  function status(msg, kind) {
    var el = document.getElementById("status");
    if (UI) UI.setStatus(el, msg, kind || "idle");
    else if (el) {
      el.textContent = msg || "";
      el.className = "status" + (kind && kind !== "idle" ? " status-" + kind : "");
    }
  }

  function downloadBlob(blob, name) {
    if (UI) return UI.downloadBlob(blob, name);
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function val(elId) {
    var el = document.getElementById(elId);
    return el ? el.value : "";
  }

  function setVal(elId, v) {
    var el = document.getElementById(elId);
    if (el) el.value = v;
  }

  function num(elId, fallback) {
    var n = Number(val(elId));
    return Number.isFinite(n) ? n : fallback;
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function readWeightUnit() {
    var radio = document.querySelector('input[name="wunit"]:checked');
    if (radio) return radio.value;
    return val("wunit") || "kg";
  }

  function loadImageFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error("Choose an image."));
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Could not read that image."));
      };
      img.src = url;
    });
  }

  function canvasPoint(canvas, e) {
    var r = canvas.getBoundingClientRect();
    var src = e.touches && e.touches[0] ? e.touches[0] : e;
    return {
      x: (src.clientX - r.left) * (canvas.width / r.width),
      y: (src.clientY - r.top) * (canvas.height / r.height)
    };
  }

  function storeGet(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function storeSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function bindTextRun(fn) {
    var run = document.getElementById("run");
    if (!run) return;
    run.addEventListener("click", function () {
      var out = fn(val("in"));
      setVal("out", out);
    });
  }

  function initExtractor() {
    bindTextRun(function (text) {
      var res = lib.extractActivation(text);
      status(res.count ? ("Found " + res.count + " item" + (res.count === 1 ? "" : "s") + ".") : "No codes, coupons or links found.", res.count ? "ok" : "idle");
      return res.text;
    });
  }

  function initAutoCorrect() {
    function apply() {
      var out = lib.smartAutoCorrect(val("in"));
      setVal("out", out);
      status("Punctuation spacing cleaned.", "ok");
      return out;
    }
    var input = document.getElementById("in");
    if (input) input.addEventListener("input", function () { setVal("out", lib.smartAutoCorrect(val("in"))); });
    bindTextRun(apply);
  }

  function initParagraphs() {
    function apply() {
      var n = num("per", 4);
      var out = lib.formatParagraphs(val("in"), { sentencesPerParagraph: n });
      setVal("out", out);
      var count = out ? out.split(/\n\s*\n/).length : 0;
      status(count ? (count + " paragraph" + (count === 1 ? "" : "s") + ".") : "Paste some text first.", count ? "ok" : "idle");
      return out;
    }
    var per = document.getElementById("per");
    if (per) per.addEventListener("change", apply);
    bindTextRun(apply);
  }

  function initBanner() {
    var file = document.getElementById("file");
    var canvas = document.getElementById("preview");
    var current = null;
    var panel = document.getElementById("drop-panel") || root.querySelector(".panel");

    function platform() {
      var el = document.querySelector('input[name="platform"]:checked');
      return (el && el.value) || "facebook";
    }

    function render() {
      if (!current || !canvas) return;
      var spec = lib.BANNERS[platform()];
      var fx = num("focusX", 50) / 100;
      var fy = num("focusY", 50) / 100;
      var rect = lib.coverSourceRect(current.naturalWidth, current.naturalHeight, spec.w, spec.h, fx, fy);
      canvas.width = spec.w;
      canvas.height = spec.h;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#111";
      ctx.fillRect(0, 0, spec.w, spec.h);
      ctx.drawImage(current, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, spec.w, spec.h);
      status(spec.label + ". Ready to download.", "ok");
    }

    function onFile(f) {
      loadImageFile(f).then(function (img) {
        current = img;
        render();
      }).catch(function (err) {
        status(err.message || "Could not read that image.", "error");
      });
    }

    if (file) file.addEventListener("change", function () {
      if (file.files && file.files[0]) onFile(file.files[0]);
    });
    if (UI && panel) UI.bindDropZone(panel, function (files) {
      if (files && files[0]) onFile(files[0]);
    });
    document.querySelectorAll('input[name="platform"], #focusX, #focusY').forEach(function (el) {
      el.addEventListener("input", render);
      el.addEventListener("change", render);
    });
    var run = document.getElementById("run");
    if (run) run.addEventListener("click", function () {
      if (!current) return status("Choose an image first.", "error");
      render();
      canvas.toBlob(function (blob) {
        if (!blob) return status("Could not export the banner.", "error");
        downloadBlob(blob, platform() + "-banner.png");
        status("Downloaded " + platform() + " banner.", "ok");
      }, "image/png");
    });
  }

  function initGrid() {
    var file = document.getElementById("file");
    var tilesEl = document.getElementById("tiles");
    var blobs = [];
    var panel = document.getElementById("drop-panel") || root.querySelector(".panel");

    function mode() {
      var el = document.querySelector('input[name="grid"]:checked');
      return (el && el.value) || "3x3";
    }

    function renderTiles(list) {
      tilesEl.innerHTML = "";
      list.forEach(function (item, i) {
        var fig = document.createElement("figure");
        fig.className = "tile-card";
        var img = document.createElement("img");
        img.alt = "Tile " + (i + 1);
        img.src = URL.createObjectURL(item.blob);
        var cap = document.createElement("figcaption");
        cap.textContent = item.name + " — upload this one " + (item.postOrder);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-ghost";
        btn.textContent = "Download";
        btn.addEventListener("click", function () { downloadBlob(item.blob, item.name); });
        fig.appendChild(img);
        fig.appendChild(cap);
        fig.appendChild(btn);
        tilesEl.appendChild(fig);
      });
    }

    function split(img) {
      var g = mode();
      var cols = 3;
      var rows = g === "3x1" ? 1 : 3;
      var side;
      var destW;
      var destH;
      if (rows === 1) {
        side = Math.min(img.naturalHeight, Math.floor(img.naturalWidth / 3));
        destW = side * 3;
        destH = side;
      } else {
        side = Math.min(img.naturalWidth, img.naturalHeight);
        destW = side;
        destH = side;
      }
      var cover = lib.coverSourceRect(img.naturalWidth, img.naturalHeight, destW, destH, 0.5, 0.5);
      var src = document.createElement("canvas");
      src.width = destW;
      src.height = destH;
      src.getContext("2d").drawImage(img, cover.sx, cover.sy, cover.sw, cover.sh, 0, 0, destW, destH);
      var tiles = lib.gridTiles(destW, destH, cols, rows);
      var order = lib.instagramPostOrder(tiles);
      var jobs = tiles.map(function (tile, i) {
        return new Promise(function (resolve) {
          var c = document.createElement("canvas");
          c.width = tile.w;
          c.height = tile.h;
          c.getContext("2d").drawImage(src, tile.x, tile.y, tile.w, tile.h, 0, 0, tile.w, tile.h);
          c.toBlob(function (blob) {
            var postAt = order.findIndex(function (t) { return t.index === tile.index; }) + 1;
            resolve({
              blob: blob,
              name: "ig-" + (i + 1) + ".png",
              postOrder: postAt === 1 ? "first (left/top of feed)" : ("#" + postAt)
            });
          }, "image/png");
        });
      });
      Promise.all(jobs).then(function (list) {
        blobs = list.filter(function (x) { return x && x.blob; });
        renderTiles(blobs);
        status(blobs.length + " tiles ready. Instagram shows a row from left to right, newest first — download in reverse if you post one by one.", "ok");
      });
    }

    function onFile(f) {
      loadImageFile(f).then(split).catch(function (err) {
        status(err.message || "Could not read that image.", "error");
      });
    }

    if (file) file.addEventListener("change", function () {
      if (file.files && file.files[0]) onFile(file.files[0]);
    });
    if (UI && panel) UI.bindDropZone(panel, function (files) {
      if (files && files[0]) onFile(files[0]);
    });
    document.querySelectorAll('input[name="grid"]').forEach(function (el) {
      el.addEventListener("change", function () {
        if (file.files && file.files[0]) onFile(file.files[0]);
      });
    });
    var run = document.getElementById("run");
    if (run) run.addEventListener("click", function () {
      if (!blobs.length) return status("Choose an image first.", "error");
      if (window.JSZip) {
        var zip = new window.JSZip();
        blobs.forEach(function (item) { zip.file(item.name, item.blob); });
        zip.generateAsync({ type: "blob" }).then(function (blob) {
          downloadBlob(blob, "instagram-grid.zip");
          status("Downloaded zip of " + blobs.length + " tiles.", "ok");
        });
      } else {
        blobs.forEach(function (item) { downloadBlob(item.blob, item.name); });
        status("Downloaded " + blobs.length + " tiles.", "ok");
      }
    });
  }

  function initKitchen() {
    var units = ["tsp", "tbsp", "cup", "ml", "l", "floz", "g", "kg", "oz", "lb"];
    function fillSelect(el) {
      if (!el || el.options.length) return;
      units.forEach(function (u) {
        var o = document.createElement("option");
        o.value = u;
        o.textContent = u;
        el.appendChild(o);
      });
    }
    fillSelect(document.getElementById("fromUnit"));
    fillSelect(document.getElementById("toUnit"));
    var fromUnit = document.getElementById("fromUnit");
    var toUnit = document.getElementById("toUnit");
    if (fromUnit) fromUnit.value = "cup";
    if (toUnit) toUnit.value = "ml";

    function convert() {
      var res = lib.convertCooking(val("amount"), val("fromUnit"), val("toUnit"), val("ingredient"));
      if (res.error) {
        setVal("out", res.error);
        status(res.error, "error");
        return;
      }
      var line = val("amount") + " " + val("fromUnit") + " = " + res.text;
      if (res.usedDensity && res.ingredient) line += " (" + res.ingredient + ")";
      setVal("out", line);
      status("Converted in your browser.", "ok");
    }

    function scale() {
      var res = lib.scaleRecipe(val("recipe"), val("fromServ"), val("toServ"));
      if (res.error) {
        setVal("recipeOut", res.error);
        status(res.error, "error");
        return;
      }
      setVal("recipeOut", res.text);
      status("Scaled by " + (Math.round(res.factor * 100) / 100) + "x.", "ok");
    }

    var run = document.getElementById("run");
    if (run) run.addEventListener("click", convert);
    var scaleBtn = document.getElementById("scale");
    if (scaleBtn) scaleBtn.addEventListener("click", scale);
    ["amount", "fromUnit", "toUnit", "ingredient"].forEach(function (fid) {
      var el = document.getElementById(fid);
      if (el) el.addEventListener("change", convert);
    });
  }

  function initBaby() {
    function run() {
      var res = lib.babySize(val("ageMo"), val("weight"), readWeightUnit());
      if (res.error) {
        setVal("out", res.error);
        status(res.error, "error");
        return;
      }
      var text = "Diaper: " + res.diaper + " (" + res.diaperRange + ")\nClothes: " + res.clothes + "\nAlso consider: " + res.alts.join(", ") + "\n" + res.note;
      setVal("out", text);
      var d = document.getElementById("diaperOut");
      var c = document.getElementById("clothesOut");
      if (d) d.textContent = res.diaper;
      if (c) c.textContent = res.clothes;
      status("Estimate only — brands differ.", "ok");
    }
    var btn = document.getElementById("run");
    if (btn) btn.addEventListener("click", run);
    ["ageMo", "weight"].forEach(function (fid) {
      var el = document.getElementById(fid);
      if (el) el.addEventListener("input", run);
      if (el) el.addEventListener("change", run);
    });
    document.querySelectorAll('input[name="wunit"]').forEach(function (el) {
      el.addEventListener("change", run);
    });
    run();
  }

  function todayKey() {
    var d = new Date();
    return "qt-water-" + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function initWater() {
    var grid = document.getElementById("glasses");
    var checked = storeGet(todayKey(), []);

    function paint(info) {
      if (!grid) return;
      grid.innerHTML = "";
      for (var i = 0; i < info.glasses; i++) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "glass-btn" + (checked[i] ? " is-on" : "");
        btn.setAttribute("aria-pressed", checked[i] ? "true" : "false");
        btn.textContent = checked[i] ? "Done" : (i + 1);
        btn.addEventListener("click", function (idx) {
          return function () {
            checked[idx] = !checked[idx];
            storeSet(todayKey(), checked);
            paint(info);
          };
        }(i));
        grid.appendChild(btn);
      }
      var done = checked.filter(Boolean).length;
      var drank = done * info.glassMl;
      setVal("out", info.liters + " L recommended (" + info.ml + " ml, " + info.glasses + " x " + info.glassMl + " ml). Today: " + drank + " ml.");
      status(done + " / " + info.glasses + " glasses today.", "ok");
    }

    function calc() {
      var res = lib.waterIntake(val("weight"), val("wunit"), val("activity"), val("glassMl"));
      if (res.error) {
        status(res.error, "error");
        return;
      }
      if (!Array.isArray(checked) || checked.length !== res.glasses) {
        var next = [];
        for (var i = 0; i < res.glasses; i++) next[i] = !!(checked && checked[i]);
        checked = next;
      }
      paint(res);
    }

    var run = document.getElementById("run");
    if (run) run.addEventListener("click", calc);
    ["weight", "wunit", "activity", "glassMl"].forEach(function (fid) {
      var el = document.getElementById(fid);
      if (el) el.addEventListener("change", calc);
    });
    calc();
  }

  function initBudget() {
    var state = storeGet("qt-budget", { budget: 100, items: [] });
    var list = document.getElementById("items");

    function save() { storeSet("qt-budget", state); }

    function render() {
      var res = lib.budgetRemaining(state.budget, state.items);
      if (list) {
        list.innerHTML = "";
        state.items.forEach(function (item, i) {
          var row = document.createElement("div");
          row.className = "file-row";
          var meta = document.createElement("div");
          meta.className = "file-meta";
          meta.textContent = (item.label || "Item") + " — " + Number(item.amount).toFixed(2);
          var rm = document.createElement("button");
          rm.type = "button";
          rm.className = "btn btn-ghost";
          rm.textContent = "Remove";
          rm.addEventListener("click", function () {
            state.items.splice(i, 1);
            save();
            render();
          });
          row.appendChild(meta);
          row.appendChild(rm);
          list.appendChild(row);
        });
      }
      var bar = document.getElementById("barFill");
      if (bar) {
        bar.style.width = res.pct + "%";
        bar.className = "bar-fill" + (res.over ? " is-over" : "");
      }
      setVal("budget", state.budget);
      var remain = document.getElementById("remain");
      if (remain) remain.textContent = (res.over ? "Over by " : "Left: ") + Math.abs(res.remaining).toFixed(2);
      setVal("out", "Budget " + res.budget.toFixed(2) + " · Spent " + res.spent.toFixed(2) + " · Remaining " + res.remaining.toFixed(2));
      status(res.over ? "Over budget." : "Updated.", res.over ? "error" : "ok");
    }

    var budget = document.getElementById("budget");
    if (budget) {
      budget.value = state.budget;
      budget.addEventListener("change", function () {
        state.budget = Number(budget.value) || 0;
        save();
        render();
      });
    }
    var add = document.getElementById("add");
    if (add) add.addEventListener("click", function () {
      var amount = Number(val("cost"));
      if (!Number.isFinite(amount) || amount === 0) return status("Enter a cost.", "error");
      state.items.push({ label: val("label") || "Item", amount: amount });
      setVal("cost", "");
      setVal("label", "");
      save();
      render();
    });
    var clear = document.getElementById("clearItems");
    if (clear) clear.addEventListener("click", function () {
      state.items = [];
      save();
      render();
    });
    render();
  }

  function emptyMeals() {
    var plan = {};
    lib.DAYS.forEach(function (d) {
      plan[d] = {};
      lib.MEALS.forEach(function (m) { plan[d][m] = ""; });
    });
    return plan;
  }

  function initMeals() {
    var table = document.getElementById("mealTable");
    var extra = document.getElementById("extraGrocery");
    var groc = document.getElementById("grocery");
    var state = storeGet("qt-meals", { plan: emptyMeals(), extra: "" });
    if (!state.plan) state.plan = emptyMeals();

    function collect() {
      if (!table) return;
      table.querySelectorAll("textarea[data-day]").forEach(function (el) {
        var day = el.getAttribute("data-day");
        var meal = el.getAttribute("data-meal");
        if (!state.plan[day]) state.plan[day] = {};
        state.plan[day][meal] = el.value;
      });
      state.extra = extra ? extra.value : "";
    }

    function groceryText() {
      collect();
      var items = lib.groceryFromMeals(state.plan);
      String(state.extra || "").split(/[\n,]+/).forEach(function (part) {
        var name = part.trim();
        if (!name) return;
        if (items.every(function (x) { return x.toLowerCase() !== name.toLowerCase(); })) items.push(name);
      });
      return items;
    }

    function renderGrocery() {
      var items = groceryText();
      if (groc) groc.value = items.map(function (x) { return "- " + x; }).join("\n");
      setVal("out", items.join("\n"));
      storeSet("qt-meals", state);
      status(items.length ? (items.length + " grocery items.") : "Add meals to build a list.", items.length ? "ok" : "idle");
    }

    if (table) {
      var thead = "<tr><th></th>" + lib.DAYS.map(function (d) { return "<th>" + d + "</th>"; }).join("") + "</tr>";
      var body = lib.MEALS.map(function (meal) {
        var cells = lib.DAYS.map(function (day) {
          var v = (state.plan[day] && state.plan[day][meal]) || "";
          return "<td><textarea data-day=\"" + day + "\" data-meal=\"" + meal + "\" rows=\"2\">" + escapeHtml(v) + "</textarea></td>";
        }).join("");
        return "<tr><th>" + meal + "</th>" + cells + "</tr>";
      }).join("");
      table.innerHTML = "<thead>" + thead + "</thead><tbody>" + body + "</tbody>";
      table.addEventListener("input", renderGrocery);
    }
    if (extra) {
      extra.value = state.extra || "";
      extra.addEventListener("input", renderGrocery);
    }
    var run = document.getElementById("run");
    if (run) run.addEventListener("click", function () {
      renderGrocery();
      window.print();
    });
    renderGrocery();
  }

  var PALETTE = ["#0d7377", "#b45309", "#7c3aed", "#be123c", "#1d4ed8", "#15803d", "#0f766e", "#c2410c"];

  function initStudy() {
    var hours = [];
    for (var h = 8; h <= 20; h++) hours.push((h < 10 ? "0" : "") + h + ":00");
    var state = storeGet("qt-study", { cells: {}, subject: "Math", color: PALETTE[0] });
    var grid = document.getElementById("studyGrid");
    var subj = document.getElementById("subject");
    var color = document.getElementById("color");
    if (subj) subj.value = state.subject || "Math";
    if (color) color.value = state.color || PALETTE[0];

    function key(day, hour) { return day + "|" + hour; }

    function render() {
      if (!grid) return;
      var html = "<tr><th>Time</th>" + lib.DAYS.map(function (d) { return "<th>" + d + "</th>"; }).join("") + "</tr>";
      hours.forEach(function (hour) {
        html += "<tr><th>" + hour + "</th>";
        lib.DAYS.forEach(function (day) {
          var cell = state.cells[key(day, hour)];
          var label = cell ? escapeHtml(cell.subject) : "";
          var bg = cell && /^#[0-9a-fA-F]{6}$/.test(cell.color) ? cell.color : "transparent";
          html += "<td><button type=\"button\" class=\"slot-btn\" data-day=\"" + day + "\" data-hour=\"" + hour + "\" style=\"background:" + bg + "\">" + (label || "+") + "</button></td>";
        });
        html += "</tr>";
      });
      grid.innerHTML = html;
    }

    if (grid) grid.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-day]");
      if (!btn) return;
      var k = key(btn.getAttribute("data-day"), btn.getAttribute("data-hour"));
      var subject = subj ? subj.value.trim() : "Study";
      var col = color ? color.value : PALETTE[0];
      if (state.cells[k] && state.cells[k].subject === subject) delete state.cells[k];
      else state.cells[k] = { subject: subject || "Study", color: col };
      state.subject = subject;
      state.color = col;
      storeSet("qt-study", state);
      render();
      status("Click a slot to add or remove it. Print when ready.", "ok");
    });
    var run = document.getElementById("run");
    if (run) run.addEventListener("click", function () { window.print(); });
    var clear = document.getElementById("clearStudy");
    if (clear) clear.addEventListener("click", function () {
      state.cells = {};
      storeSet("qt-study", state);
      render();
    });
    render();
  }

  function initBlur() {
    var file = document.getElementById("file");
    var canvas = document.getElementById("preview");
    var img = null;
    var rects = [];
    var drag = null;
    var panel = document.getElementById("drop-panel") || root.querySelector(".panel");

    function mode() {
      var el = document.querySelector('input[name="censor"]:checked');
      return (el && el.value) || "pixelate";
    }

    function redraw() {
      if (!img || !canvas) return;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      var ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      var m = mode();
      if (rects.length) {
        if (m === "pixelate") {
          var shot = ctx.getImageData(0, 0, canvas.width, canvas.height);
          rects.forEach(function (r) {
            lib.pixelateImageData(shot.data, canvas.width, canvas.height, r, 18);
          });
          ctx.putImageData(shot, 0, 0);
        } else {
          ctx.fillStyle = m === "white" ? "#ffffff" : "#111111";
          rects.forEach(function (r) { ctx.fillRect(r.x, r.y, r.w, r.h); });
        }
      }
      if (drag) {
        ctx.strokeStyle = "#0d7377";
        ctx.lineWidth = Math.max(2, canvas.width / 400);
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(drag.x, drag.y, drag.w, drag.h);
        ctx.setLineDash([]);
      }
    }

    function onFile(f) {
      loadImageFile(f).then(function (image) {
        img = image;
        rects = [];
        redraw();
        status("Drag on the photo to cover faces or numbers. Nothing leaves this device.", "ok");
      }).catch(function (err) {
        status(err.message || "Could not read that image.", "error");
      });
    }

    if (file) file.addEventListener("change", function () {
      if (file.files && file.files[0]) onFile(file.files[0]);
    });
    if (UI && panel) UI.bindDropZone(panel, function (files) {
      if (files && files[0]) onFile(files[0]);
    });

    function down(e) {
      if (!img) return;
      e.preventDefault();
      var p = canvasPoint(canvas, e);
      drag = { x: p.x, y: p.y, w: 0, h: 0, x0: p.x, y0: p.y };
    }
    function move(e) {
      if (!drag) return;
      e.preventDefault();
      var p = canvasPoint(canvas, e);
      drag.x = Math.min(drag.x0, p.x);
      drag.y = Math.min(drag.y0, p.y);
      drag.w = Math.abs(p.x - drag.x0);
      drag.h = Math.abs(p.y - drag.y0);
      redraw();
    }
    function up() {
      if (!drag) return;
      if (drag.w > 4 && drag.h > 4) rects.push({ x: drag.x, y: drag.y, w: drag.w, h: drag.h });
      drag = null;
      redraw();
    }
    if (canvas) {
      canvas.addEventListener("mousedown", down);
      canvas.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
      canvas.addEventListener("touchstart", down, { passive: false });
      canvas.addEventListener("touchmove", move, { passive: false });
      window.addEventListener("touchend", up);
    }
    document.querySelectorAll('input[name="censor"]').forEach(function (el) {
      el.addEventListener("change", redraw);
    });
    var undo = document.getElementById("undo");
    if (undo) undo.addEventListener("click", function () {
      rects.pop();
      redraw();
    });
    var clear = document.getElementById("clearBlur");
    if (clear) clear.addEventListener("click", function () {
      rects = [];
      redraw();
    });
    var run = document.getElementById("run");
    if (run) run.addEventListener("click", function () {
      if (!img) return status("Choose a photo first.", "error");
      redraw();
      canvas.toBlob(function (blob) {
        if (!blob) return status("Could not export.", "error");
        downloadBlob(blob, "redacted.png");
        status("Downloaded redacted image. Original never left this browser.", "ok");
      }, "image/png");
    });
  }

  var inits = {
    "activation-code-extractor": initExtractor,
    "smart-auto-correct": initAutoCorrect,
    "paragraph-formatter": initParagraphs,
    "social-banner-resizer": initBanner,
    "instagram-grid-splitter": initGrid,
    "kitchen-recipe-converter": initKitchen,
    "baby-size-calculator": initBaby,
    "water-intake-tracker": initWater,
    "quick-budgeter": initBudget,
    "meal-planner": initMeals,
    "study-timetable": initStudy,
    "face-info-blur": initBlur
  };

  if (inits[id]) inits[id]();
})();
