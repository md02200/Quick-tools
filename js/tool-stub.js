(function () {
  var root = document.querySelector("[data-tool]");
  if (!root) return;
  var type = root.getAttribute("data-tool");
  var out = document.getElementById("out");
  var input = document.getElementById("in");
  var file = document.getElementById("file");
  var run = document.getElementById("run");

  function setOut(v) {
    if (out) out.value = v;
  }

  if (type === "case") {
    document.querySelectorAll("[data-case]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var mode = btn.getAttribute("data-case");
        var t = input.value;
        if (mode === "upper") setOut(t.toUpperCase());
        if (mode === "lower") setOut(t.toLowerCase());
        if (mode === "title") setOut(t.replace(/\w\S*/g, function (w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }));
        if (mode === "sentence") setOut(t.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, function (c) { return c.toUpperCase(); }));
      });
    });
  }

  if (type === "password") {
    run.addEventListener("click", function () {
      var len = Math.max(8, Math.min(64, Number(document.getElementById("len").value) || 16));
      var sets = [];
      var lower = document.getElementById("opt-lower");
      var upper = document.getElementById("opt-upper");
      var nums = document.getElementById("opt-nums");
      var syms = document.getElementById("opt-syms");
      var useLower = !lower || lower.checked;
      var useUpper = !upper || upper.checked;
      var useNums = !nums || nums.checked;
      var useSyms = !syms || syms.checked;
      if (useLower) sets.push("abcdefghijkmnopqrstuvwxyz");
      if (useUpper) sets.push("ABCDEFGHJKLMNPQRSTUVWXYZ");
      if (useNums) sets.push("23456789");
      if (useSyms) sets.push("!@#$%^&*");
      if (!sets.length) {
        setOut("Select at least one character set.");
        return;
      }
      var chars = sets.join("");
      var arr = new Uint32Array(len);
      crypto.getRandomValues(arr);
      var out = [];
      for (var i = 0; i < len; i++) {
        if (i < sets.length) out.push(sets[i][arr[i] % sets[i].length]);
        else out.push(chars[arr[i] % chars.length]);
      }
      for (var j = out.length - 1; j > 0; j--) {
        var k = crypto.getRandomValues(new Uint32Array(1))[0] % (j + 1);
        var tmp = out[j];
        out[j] = out[k];
        out[k] = tmp;
      }
      setOut(out.join(""));
    });
  }

  if (type === "binary") {
    run.addEventListener("click", function () {
      var t = input.value;
      var bits = t.replace(/\s/g, "");
      if (/^[01\s]+$/.test(t.trim()) && bits.length % 8 === 0) {
        var bytes = new Uint8Array(bits.length / 8);
        for (var i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
        setOut(new TextDecoder().decode(bytes));
      } else {
        setOut(Array.from(new TextEncoder().encode(t)).map(function (b) {
          return b.toString(2).padStart(8, "0");
        }).join(" "));
      }
    });
  }

  if (type === "json") {
    function formatJson(pretty) {
      try {
        var data = JSON.parse(input.value);
        setOut(pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data));
      } catch (e) {
        setOut("Invalid JSON: " + e.message);
      }
    }
    run.addEventListener("click", function () { formatJson(true); });
    var minBtn = document.getElementById("min");
    if (minBtn) minBtn.addEventListener("click", function () { formatJson(false); });
  }

  if (type === "url") {
    document.getElementById("enc").addEventListener("click", function () { setOut(encodeURIComponent(input.value)); });
    document.getElementById("dec").addEventListener("click", function () {
      try { setOut(decodeURIComponent(input.value)); } catch (e) { setOut("Invalid encoding"); }
    });
  }

  if (type === "lorem") {
    var words = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua".split(" ");
    run.addEventListener("click", function () {
      var n = Math.max(1, Math.min(12, Number(document.getElementById("n").value) || 3));
      var paras = [];
      for (var p = 0; p < n; p++) {
        var line = [];
        for (var i = 0; i < 40; i++) line.push(words[i % words.length]);
        paras.push(line.join(" ") + ".");
      }
      setOut(paras.join("\n\n"));
    });
  }

  if (type === "hash") {
    run.addEventListener("click", async function () {
      var data = new TextEncoder().encode(input.value);
      var buf = await crypto.subtle.digest("SHA-256", data);
      setOut(Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join(""));
    });
  }

  if (type === "slug") {
    run.addEventListener("click", function () {
      setOut(input.value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
    });
  }

  if (type === "age") {
    run.addEventListener("click", function () {
      var d = document.getElementById("dob").value;
      if (!d) return setOut("Choose a date");
      var parts = d.split("-");
      var by = Number(parts[0]);
      var bm = Number(parts[1]);
      var bd = Number(parts[2]);
      if (!by || !bm || !bd) return setOut("Choose a valid date");
      var n = new Date();
      var ny = n.getFullYear();
      var nm = n.getMonth() + 1;
      var nd = n.getDate();
      var y = ny - by;
      var m = nm - bm;
      var day = nd - bd;
      if (day < 0) {
        m--;
        var prevM = nm - 1;
        var prevY = ny;
        if (prevM < 1) { prevM = 12; prevY -= 1; }
        var dim = new Date(prevY, prevM, 0).getDate();
        day = nd + (dim - Math.min(bd, dim));
      }
      if (m < 0) { y--; m += 12; }
      if (y < 0) return setOut("Date of birth cannot be in the future.");
      setOut(y + " years, " + m + " months, " + day + " days");
    });
  }

  if (type === "timestamp") {
    run.addEventListener("click", function () {
      var v = input.value.trim();
      if (/^\d+$/.test(v)) {
        var ms = v.length > 10 ? Number(v) : Number(v) * 1000;
        var date = new Date(ms);
        if (Number.isNaN(date.getTime())) return setOut("Invalid timestamp");
        setOut(date.toISOString());
      } else {
        var t = Date.parse(v || new Date().toISOString());
        if (Number.isNaN(t)) return setOut("Invalid date");
        setOut(String(Math.floor(t / 1000)));
      }
    });
  }

  if (type === "color") {
    var picker = document.getElementById("color");
    function paint() {
      var hex = picker.value;
      var r = parseInt(hex.slice(1, 3), 16);
      var g = parseInt(hex.slice(3, 5), 16);
      var b = parseInt(hex.slice(5, 7), 16);
      setOut("HEX " + hex + "\nRGB " + r + ", " + g + ", " + b + "\ncss: " + hex);
    }
    picker.addEventListener("input", paint);
    paint();
  }

  if (type === "unit") {
    run.addEventListener("click", function () {
      var v = Number(input.value);
      if (Number.isNaN(v)) return setOut("Enter a number");
      setOut(v + " kg = " + (v * 2.20462).toFixed(3) + " lb\n" + v + " km = " + (v * 0.621371).toFixed(3) + " mi\n" + v + " C = " + ((v * 9 / 5) + 32).toFixed(2) + " F");
    });
  }

  if (type === "diff") {
    run.addEventListener("click", function () {
      var a = document.getElementById("a").value.split("\n");
      var b = document.getElementById("b").value.split("\n");
      var max = Math.max(a.length, b.length);
      var lines = [];
      for (var i = 0; i < max; i++) {
        if (a[i] === b[i]) lines.push("  " + (a[i] || ""));
        else {
          if (a[i] != null) lines.push("- " + a[i]);
          if (b[i] != null) lines.push("+ " + b[i]);
        }
      }
      setOut(lines.join("\n"));
    });
  }

  if (type === "qr") {
    run.addEventListener("click", function () {
      var t = encodeURIComponent(input.value || "https://example.com");
      var img = document.getElementById("qrimg");
      img.src = "https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=" + t;
      img.hidden = false;
    });
  }

  if (file) {
    file.addEventListener("change", function () {
      var f = file.files[0];
      if (!f) return;
      setOut("Selected: " + f.name + " (" + Math.round(f.size / 1024) + " KB). Processing stays in your browser.");
    });
  }
})();
