(function (root) {
  function trimList(arr) {
    var seen = {};
    var out = [];
    (arr || []).forEach(function (item) {
      var v = String(item || "").replace(/[),.;]+$/g, "").trim();
      if (!v) return;
      var key = v.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(v);
    });
    return out;
  }

  function extractActivation(text) {
    text = String(text || "");
    var urls = [];
    var urlRe = /\b(?:https?:\/\/|www\.)[^\s<>"'\]\[]+/gi;
    var m;
    while ((m = urlRe.exec(text))) urls.push(m[0]);

    var codes = [];
    var coupons = [];
    var labeled = /(?:activation(?:\s+code)?|promo(?:\s+code)?|coupon(?:\s+code)?|discount(?:\s+code)?|voucher|redeem(?:\s+code)?|gift\s+code|license(?:\s+key)?|product\s+key|cd[\s-]?key|serial(?:\s+key)?|code|key)\s*[:#=-]?\s*([A-Z0-9][A-Z0-9._-]{3,39})/gi;
    while ((m = labeled.exec(text))) {
      var raw = m[1];
      if (/coupon|promo|discount|voucher|save/i.test(m[0])) coupons.push(raw);
      else codes.push(raw);
    }

    var hyphen = /\b[A-Z0-9]{4,5}(?:-[A-Z0-9]{4,5}){1,4}\b/g;
    while ((m = hyphen.exec(text))) codes.push(m[0]);

    var spaced = /\b[A-Z0-9]{4,5}(?:\s+[A-Z0-9]{4,5}){2,4}\b/g;
    while ((m = spaced.exec(text))) codes.push(m[0].replace(/\s+/g, "-"));

    var couponish = /\b(?:SAVE|OFF|DEAL|PROMO|SALE|VIP)[A-Z0-9]{1,8}\b|\b[A-Z]{2,8}\d{2,4}\b|\b\d{1,2}%\s*OFF\b/gi;
    while ((m = couponish.exec(text))) coupons.push(m[0].toUpperCase());

    var skip = /^(HTTP|HTTPS|WWW|HTML|HTTP|COM|NET|ORG|CODE|KEY|SAVE|DEAL|PROMO|SALE|VIP|OFF)$/i;
    function keepCode(v) {
      if (!v || v.length < 4 || v.length > 48) return false;
      if (skip.test(v)) return false;
      if (/^www\./i.test(v) || /^https?:/i.test(v)) return false;
      if (/^\d{4,}$/.test(v) && v.length <= 6) return false;
      return /[A-Z]/i.test(v) && /[0-9]/.test(v) || /-/.test(v);
    }

    urls = trimList(urls);
    codes = trimList(codes).filter(keepCode);
    coupons = trimList(coupons).filter(function (v) {
      if (codes.some(function (c) { return c.toLowerCase() === v.toLowerCase(); })) return false;
      if (/^https?:/i.test(v) || /^www\./i.test(v)) return false;
      return v.length >= 4;
    });

    var lines = [];
    if (codes.length) {
      lines.push("ACTIVATION / LICENSE CODES");
      codes.forEach(function (c) { lines.push(c); });
      lines.push("");
    }
    if (coupons.length) {
      lines.push("DISCOUNT COUPONS");
      coupons.forEach(function (c) { lines.push(c); });
      lines.push("");
    }
    if (urls.length) {
      lines.push("LINKS");
      urls.forEach(function (c) { lines.push(c); });
      lines.push("");
    }
    var formatted = lines.join("\n").trim();
    if (!formatted) formatted = "No codes, coupons or links found.";
    return {
      urls: urls,
      codes: codes,
      coupons: coupons,
      text: formatted,
      count: codes.length + coupons.length + urls.length
    };
  }

  var PROTECT_RE = /(https?:\/\/[^\s]+|www\.[^\s]+|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\b\d+\.\d+\b|\.{2,}|\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|vs|etc|e\.g|i\.e)\.)/gi;

  function smartAutoCorrect(text) {
    text = String(text == null ? "" : text);
    var held = [];
    var src = text.replace(PROTECT_RE, function (m) {
      held.push(m);
      return "\u0000" + (held.length - 1) + "\u0000";
    });
    src = src.replace(/[ \t]+([,.;:!?])/g, "$1");
    src = src.replace(/([,.;:!?])(?!\s|$|[.,;:!?]|[\u0000])/g, "$1 ");
    src = src.replace(/([.!?])[ \t]+/g, "$1 ");
    src = src.replace(/[ \t]{2,}/g, " ");
    src = src.replace(/[ \t]+\n/g, "\n");
    src = src.replace(/\n[ \t]+/g, "\n");
    src = src.replace(/\( +/g, "(");
    src = src.replace(/ +\)/g, ")");
    src = src.replace(/\u0000(\d+)\u0000/g, function (_, i) { return held[Number(i)] || ""; });
    return src;
  }

  function splitSentences(text) {
    var src = String(text || "").trim();
    if (!src) return [];
    var parts = src.split(/([.!?]+)(?:\s+|$)/);
    var out = [];
    for (var i = 0; i < parts.length; i += 2) {
      var body = (parts[i] || "").trim();
      var mark = parts[i + 1] || "";
      if (!body && !mark) continue;
      out.push((body + mark).trim());
    }
    return out.filter(Boolean);
  }

  function formatParagraphs(text, opts) {
    opts = opts || {};
    var per = Math.max(1, Number(opts.sentencesPerParagraph) || 4);
    var src = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    var blocks = src.split(/\n\s*\n+/);
    var paras = blocks.map(function (block) {
      return block.replace(/[ \t]*\n[ \t]*/g, " ").replace(/[ \t]{2,}/g, " ").trim();
    }).filter(Boolean);

    if (paras.length <= 1) {
      var blob = paras[0] || src.replace(/\s+/g, " ").trim();
      if (!blob) return "";
      var sentences = splitSentences(blob);
      if (sentences.length > per) {
        paras = [];
        for (var i = 0; i < sentences.length; i += per) {
          paras.push(sentences.slice(i, i + per).join(" "));
        }
      } else {
        paras = [blob];
      }
    }
    return paras.join("\n\n");
  }

  var ML = {
    tsp: 4.92892,
    teaspoon: 4.92892,
    teaspoons: 4.92892,
    tbsp: 14.7868,
    tablespoon: 14.7868,
    tablespoons: 14.7868,
    cup: 240,
    cups: 240,
    floz: 29.5735,
    "fl oz": 29.5735,
    pint: 473.176,
    pints: 473.176,
    quart: 946.353,
    quarts: 946.353,
    gallon: 3785.41,
    gallons: 3785.41,
    ml: 1,
    milliliter: 1,
    milliliters: 1,
    l: 1000,
    liter: 1000,
    liters: 1000
  };

  var G = {
    g: 1,
    gram: 1,
    grams: 1,
    kg: 1000,
    kilogram: 1000,
    kilograms: 1000,
    oz: 28.3495,
    ounce: 28.3495,
    ounces: 28.3495,
    lb: 453.592,
    lbs: 453.592,
    pound: 453.592,
    pounds: 453.592
  };

  var DENSITY = {
    water: 1,
    milk: 1.03,
    flour: 0.53,
    sugar: 0.85,
    "brown sugar": 0.93,
    butter: 0.96,
    oil: 0.92,
    rice: 0.85,
    oats: 0.4,
    honey: 1.42,
    cocoa: 0.35,
    salt: 1.2,
    yogurt: 1.03,
    cream: 1.01
  };

  function normUnit(u) {
    u = String(u || "").trim().toLowerCase().replace(/\./g, "");
    if (u === "fl oz" || u === "floz" || u === "fluid ounce" || u === "fluid ounces") return "floz";
    if (u === "t") return "tsp";
    if (u === "T") return "tbsp";
    return u;
  }

  function unitKind(u) {
    u = normUnit(u);
    if (ML[u] != null) return "vol";
    if (G[u] != null) return "wt";
    return "";
  }

  function parseAmount(s) {
    s = String(s || "").trim();
    var mixed = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
    var frac = s.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (frac) return Number(frac[1]) / Number(frac[2]);
    var n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  function formatAmount(n) {
    if (!Number.isFinite(n)) return "";
    var sign = n < 0 ? "-" : "";
    n = Math.abs(n);
    var whole = Math.floor(n + 1e-9);
    var frac = n - whole;
    var parts = [
      [1, 1], [1, 8], [1, 4], [1, 3], [3, 8], [1, 2], [5, 8], [2, 3], [3, 4], [7, 8]
    ];
    var best = null;
    var bestDiff = 0.03;
    parts.forEach(function (p) {
      var v = p[0] / p[1];
      var d = Math.abs(frac - v);
      if (d < bestDiff) {
        bestDiff = d;
        best = p;
      }
    });
    if (best && best[0] === 1 && best[1] === 1) {
      return sign + String(whole + 1);
    }
    if (best && frac > 0.02) {
      return sign + (whole ? whole + " " : "") + best[0] + "/" + best[1];
    }
    if (Math.abs(n - Math.round(n)) < 0.02) return sign + String(Math.round(n));
    return sign + (Math.round(n * 100) / 100).toString();
  }

  function convertCooking(amount, from, to, ingredient) {
    var n = typeof amount === "number" ? amount : parseAmount(amount);
    from = normUnit(from);
    to = normUnit(to);
    if (!Number.isFinite(n)) return { error: "Enter a number." };
    if (!from || !to) return { error: "Choose units." };
    var kf = unitKind(from);
    var kt = unitKind(to);
    if (!kf || !kt) return { error: "Unknown unit." };
    var ml;
    var g;
    if (kf === "vol" && kt === "vol") {
      ml = n * ML[from];
      return { ok: true, value: ml / ML[to], text: formatAmount(ml / ML[to]) + " " + to };
    }
    if (kf === "wt" && kt === "wt") {
      g = n * G[from];
      return { ok: true, value: g / G[to], text: formatAmount(g / G[to]) + " " + to };
    }
    var ing = String(ingredient || "water").toLowerCase().trim();
    var dens = DENSITY[ing];
    if (dens == null) dens = DENSITY.water;
    if (kf === "vol") {
      ml = n * ML[from];
      g = ml * dens;
      return { ok: true, value: g / G[to], text: formatAmount(g / G[to]) + " " + to, usedDensity: dens, ingredient: ing };
    }
    g = n * G[from];
    ml = g / dens;
    return { ok: true, value: ml / ML[to], text: formatAmount(ml / ML[to]) + " " + to, usedDensity: dens, ingredient: ing };
  }

  var UNIT_ALT = "tsp|teaspoons?|tbsp|tablespoons?|cups?|ml|milliliters?|l|liters?|g|grams?|kg|kilograms?|oz|ounces?|lbs?|pounds?|fl\\s*oz|pints?|quarts?|gallons?";

  function scaleRecipe(text, fromServ, toServ) {
    var a = Number(fromServ);
    var b = Number(toServ);
    if (!Number.isFinite(a) || a <= 0) return { error: "Original servings must be greater than 0." };
    if (!Number.isFinite(b) || b <= 0) return { error: "New servings must be greater than 0." };
    var factor = b / a;
    var re = new RegExp("(\\d+\\s+\\d+\\s*/\\s*\\d+|\\d+\\s*/\\s*\\d+|\\d+(?:\\.\\d+)?)(\\s*)(" + UNIT_ALT + ")?\\b", "gi");
    var out = String(text || "").replace(re, function (full, num, sp, unit) {
      var n = parseAmount(num);
      if (!Number.isFinite(n)) return full;
      var scaled = n * factor;
      return formatAmount(scaled) + (sp || (unit ? " " : "")) + (unit || "");
    });
    return { ok: true, text: out, factor: factor };
  }

  var DIAPERS = [
    { size: "Newborn", minKg: 0, maxKg: 4.5, months: "0-1" },
    { size: "Size 1", minKg: 4, maxKg: 6, months: "1-4" },
    { size: "Size 2", minKg: 5, maxKg: 8, months: "3-8" },
    { size: "Size 3", minKg: 7, maxKg: 13, months: "5-12" },
    { size: "Size 4", minKg: 10, maxKg: 17, months: "8-24" },
    { size: "Size 5", minKg: 12, maxKg: 18, months: "12-36" },
    { size: "Size 6", minKg: 16, maxKg: 30, months: "24+" }
  ];

  var CLOTHES = [
    { size: "Newborn / Preemie", minMo: 0, maxMo: 1, minKg: 2, maxKg: 4.5 },
    { size: "0-3 months", minMo: 0, maxMo: 3, minKg: 3.5, maxKg: 6 },
    { size: "3-6 months", minMo: 3, maxMo: 6, minKg: 6, maxKg: 8 },
    { size: "6-9 months", minMo: 6, maxMo: 9, minKg: 7.5, maxKg: 9.5 },
    { size: "9-12 months", minMo: 9, maxMo: 12, minKg: 9, maxKg: 11 },
    { size: "12-18 months", minMo: 12, maxMo: 18, minKg: 10, maxKg: 12.5 },
    { size: "18-24 months", minMo: 18, maxMo: 24, minKg: 11.5, maxKg: 13.5 },
    { size: "2T", minMo: 24, maxMo: 36, minKg: 12, maxKg: 15 },
    { size: "3T", minMo: 36, maxMo: 48, minKg: 14, maxKg: 17 },
    { size: "4T", minMo: 48, maxMo: 60, minKg: 16, maxKg: 20 }
  ];

  function kgFromWeight(weight, unit) {
    var n = Number(weight);
    if (!Number.isFinite(n) || n <= 0) return NaN;
    unit = String(unit || "kg").toLowerCase();
    if (unit === "lb" || unit === "lbs") return n * 0.453592;
    return n;
  }

  function babySize(ageMonths, weight, unit) {
    var months = Number(ageMonths);
    var kg = kgFromWeight(weight, unit);
    if (!Number.isFinite(months) || months < 0) return { error: "Enter age in months." };
    if (!Number.isFinite(kg)) return { error: "Enter a valid weight." };
    var diapers = DIAPERS.filter(function (d) { return kg >= d.minKg && kg <= d.maxKg; });
    if (!diapers.length) {
      diapers = [kg < DIAPERS[0].maxKg ? DIAPERS[0] : DIAPERS[DIAPERS.length - 1]];
    }
    var clothes = CLOTHES.filter(function (c) {
      var ageOk = months >= c.minMo && months <= c.maxMo;
      var wtOk = kg >= c.minKg && kg <= c.maxKg;
      return ageOk || wtOk;
    });
    clothes.sort(function (a, b) {
      var aHit = (months >= a.minMo && months <= a.maxMo ? 1 : 0) + (kg >= a.minKg && kg <= a.maxKg ? 1 : 0);
      var bHit = (months >= b.minMo && months <= b.maxMo ? 1 : 0) + (kg >= b.minKg && kg <= b.maxKg ? 1 : 0);
      return bHit - aHit;
    });
    if (!clothes.length) clothes = [months >= 48 ? CLOTHES[CLOTHES.length - 1] : CLOTHES[0]];
    var pick = clothes[0];
    var diaper = diapers[0];
    return {
      ok: true,
      kg: Math.round(kg * 10) / 10,
      months: months,
      diaper: diaper.size,
      diaperRange: diaper.minKg + "-" + diaper.maxKg + " kg",
      clothes: pick.size,
      alts: clothes.slice(0, 3).map(function (c) { return c.size; }),
      note: "Brands vary. Use this as a starting point, not a medical or brand guarantee."
    };
  }

  var ACTIVITY = {
    sedentary: 30,
    light: 35,
    moderate: 40,
    active: 45
  };

  function waterIntake(weight, unit, activity, glassMl) {
    var kg = kgFromWeight(weight, unit);
    if (!Number.isFinite(kg)) return { error: "Enter a valid weight." };
    var mlPerKg = ACTIVITY[String(activity || "light")] || 35;
    var total = Math.round(kg * mlPerKg);
    glassMl = Number(glassMl) || 250;
    if (glassMl < 50) glassMl = 250;
    var glasses = Math.max(1, Math.ceil(total / glassMl));
    return {
      ok: true,
      ml: total,
      liters: Math.round((total / 1000) * 100) / 100,
      glasses: glasses,
      glassMl: glassMl,
      kg: Math.round(kg * 10) / 10
    };
  }

  function budgetRemaining(budget, expenses) {
    var cap = Number(budget);
    if (!Number.isFinite(cap) || cap < 0) return { error: "Set a budget of 0 or more." };
    var list = Array.isArray(expenses) ? expenses : [];
    var spent = 0;
    list.forEach(function (row) {
      var n = Number(row && row.amount);
      if (Number.isFinite(n)) spent += n;
    });
    var remaining = Math.round((cap - spent) * 100) / 100;
    spent = Math.round(spent * 100) / 100;
    return {
      ok: true,
      budget: cap,
      spent: spent,
      remaining: remaining,
      over: remaining < 0,
      pct: cap === 0 ? (spent > 0 ? 100 : 0) : Math.min(100, Math.max(0, (spent / cap) * 100))
    };
  }

  var BANNERS = {
    facebook: { w: 820, h: 312, label: "Facebook cover (820 x 312)" },
    twitter: { w: 1500, h: 500, label: "X / Twitter header (1500 x 500)" },
    linkedin: { w: 1584, h: 396, label: "LinkedIn banner (1584 x 396)" }
  };

  function coverSourceRect(srcW, srcH, destW, destH, focusX, focusY) {
    srcW = Number(srcW);
    srcH = Number(srcH);
    destW = Number(destW);
    destH = Number(destH);
    if (!(srcW > 0 && srcH > 0 && destW > 0 && destH > 0)) return { error: "Invalid size." };
    focusX = focusX == null ? 0.5 : Math.min(1, Math.max(0, Number(focusX)));
    focusY = focusY == null ? 0.5 : Math.min(1, Math.max(0, Number(focusY)));
    var srcRatio = srcW / srcH;
    var destRatio = destW / destH;
    var sw, sh, sx, sy;
    if (srcRatio > destRatio) {
      sh = srcH;
      sw = srcH * destRatio;
      sx = (srcW - sw) * focusX;
      sy = 0;
    } else {
      sw = srcW;
      sh = srcW / destRatio;
      sx = 0;
      sy = (srcH - sh) * focusY;
    }
    return { sx: sx, sy: sy, sw: sw, sh: sh, dw: destW, dh: destH };
  }

  function gridTiles(width, height, cols, rows) {
    cols = Math.max(1, Number(cols) || 1);
    rows = Math.max(1, Number(rows) || 1);
    width = Number(width);
    height = Number(height);
    if (!(width > 0 && height > 0)) return [];
    var tw = Math.floor(width / cols);
    var th = Math.floor(height / rows);
    var tiles = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        tiles.push({
          x: c * tw,
          y: r * th,
          w: tw,
          h: th,
          row: r,
          col: c,
          index: r * cols + c
        });
      }
    }
    return tiles;
  }

  function instagramPostOrder(tiles) {
    return (tiles || []).slice().reverse();
  }

  function clampRect(x, y, w, h, width, height) {
    x = Math.max(0, Math.floor(x));
    y = Math.max(0, Math.floor(y));
    w = Math.max(0, Math.floor(w));
    h = Math.max(0, Math.floor(h));
    if (x >= width || y >= height) return null;
    if (x + w > width) w = width - x;
    if (y + h > height) h = height - y;
    if (w <= 0 || h <= 0) return null;
    return { x: x, y: y, w: w, h: h };
  }

  function fillImageData(data, width, height, rect, r, g, b) {
    var box = clampRect(rect.x, rect.y, rect.w, rect.h, width, height);
    if (!box) return data;
    for (var yy = box.y; yy < box.y + box.h; yy++) {
      for (var xx = box.x; xx < box.x + box.w; xx++) {
        var i = (yy * width + xx) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
      }
    }
    return data;
  }

  function pixelateImageData(data, width, height, rect, blockSize) {
    var box = clampRect(rect.x, rect.y, rect.w, rect.h, width, height);
    if (!box) return data;
    blockSize = Math.max(4, Number(blockSize) || 16);
    for (var by = box.y; by < box.y + box.h; by += blockSize) {
      for (var bx = box.x; bx < box.x + box.w; bx += blockSize) {
        var bw = Math.min(blockSize, box.x + box.w - bx);
        var bh = Math.min(blockSize, box.y + box.h - by);
        var rs = 0, gs = 0, bs = 0, n = 0;
        var yy, xx, i;
        for (yy = by; yy < by + bh; yy++) {
          for (xx = bx; xx < bx + bw; xx++) {
            i = (yy * width + xx) * 4;
            rs += data[i];
            gs += data[i + 1];
            bs += data[i + 2];
            n++;
          }
        }
        if (!n) continue;
        rs = Math.round(rs / n);
        gs = Math.round(gs / n);
        bs = Math.round(bs / n);
        for (yy = by; yy < by + bh; yy++) {
          for (xx = bx; xx < bx + bw; xx++) {
            i = (yy * width + xx) * 4;
            data[i] = rs;
            data[i + 1] = gs;
            data[i + 2] = bs;
          }
        }
      }
    }
    return data;
  }

  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var MEALS = ["Breakfast", "Lunch", "Dinner", "Snack"];

  function groceryFromMeals(plan) {
    var seen = {};
    var items = [];
    DAYS.forEach(function (day) {
      MEALS.forEach(function (meal) {
        var v = plan && plan[day] && plan[day][meal];
        String(v || "").split(/[,;\n]+/).forEach(function (part) {
          var name = part.trim();
          if (!name) return;
          var key = name.toLowerCase();
          if (seen[key]) return;
          seen[key] = true;
          items.push(name);
        });
      });
    });
    return items;
  }

  root.QTEveryday = {
    extractActivation: extractActivation,
    smartAutoCorrect: smartAutoCorrect,
    formatParagraphs: formatParagraphs,
    splitSentences: splitSentences,
    parseAmount: parseAmount,
    formatAmount: formatAmount,
    convertCooking: convertCooking,
    scaleRecipe: scaleRecipe,
    babySize: babySize,
    waterIntake: waterIntake,
    budgetRemaining: budgetRemaining,
    BANNERS: BANNERS,
    DENSITY: DENSITY,
    DAYS: DAYS,
    MEALS: MEALS,
    coverSourceRect: coverSourceRect,
    gridTiles: gridTiles,
    instagramPostOrder: instagramPostOrder,
    pixelateImageData: pixelateImageData,
    fillImageData: fillImageData,
    groceryFromMeals: groceryFromMeals,
    ACTIVITY: ACTIVITY
  };
})(typeof window !== "undefined" ? window : globalThis);
